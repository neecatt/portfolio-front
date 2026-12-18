import { MutableRefObject, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  NormalBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import type { MotionValue } from "framer-motion";
import type { TTheme } from "../../context/ThemeContext";
import { toMorse } from "../../content/morse";
import { fragmentShader, vertexShader } from "./shaders";

export type THeroPointer = {
  /** Pointer position in the canvas, in normalized device coordinates (-1..1). */
  x: number;
  y: number;
  /** A mouse over the canvas, or a finger on it. */
  inside: boolean;
  /** The last pointer was a finger or pen: it has no hover, so it can't rest. */
  touch: boolean;
};

/**
 * The hero's easter egg, a small puzzle:
 *  - idle: the normal cloud;
 *  - pulling: the pointer has rested on the core for a moment; a hint asks
 *    the visitor to hold still;
 *  - charged: the pointer rested on the core; gravity builds and the rim
 *    around the pointer pulses a word in Morse until it is typed;
 *  - open: solved; the cloud has collapsed into a black hole, or in Vice
 *    mode into a five-star wanted level that lights up star by star.
 */
export type TGravityPhase = "idle" | "pulling" | "charged" | "open";

export type TGravityState = {
  phase: TGravityPhase;
  /** Where to anchor the caption for this phase, in % of the canvas. */
  left: number;
  top: number;
};

type TPointCloudProps = {
  count: number;
  scrollProgress: MotionValue<number>;
  pointer: MutableRefObject<THeroPointer>;
  reduceMotion: boolean;
  /** Light: ink-dark points blended normally, since light adds nothing on paper. */
  scheme: TTheme;
  /** Set to true by the page once the puzzle is solved. */
  unlocked: MutableRefObject<boolean>;
  /** The word the rim pulses in Morse while charged. */
  answer: string;
  onGravityChange?: (state: TGravityState) => void;
};

/**
 * Point looks per theme: the cloud, the black hole's hot glow, an alpha gain
 * and the point size. On paper nothing glows, so points are denser and larger.
 */
const CLOUD_LOOKS = {
  dark: { cloud: "#64ffda", hot: "#fff1d6", opacity: 1, size: 13 },
  light: { cloud: "#00634f", hot: "#8a4f06", opacity: 1.7, size: 15 },
  vice: { cloud: "#ff3ea5", hot: "#ffc46e", opacity: 1, size: 13 },
};

/** Cloud radius in scene units (see buildGeometry). */
const CLOUD_RADIUS = 1.55;
/** The black hole's size relative to the cloud's scale. */
const HOLE_SCALE = 0.52;
/** Outer edge of the lensed halo, in black-hole units (see shaders.ts). */
const HALO_EDGE = 1.95;
/** Lower edge of the wanted stars, in the same units, with room for the caption. */
const STARS_EDGE = 0.95;
/** Stars lit per second once Vice's puzzle is solved. */
const STARS_PER_SECOND = 2.6;
/** Seconds the pointer must rest near the core to charge the puzzle. */
const DWELL_SECONDS = 3;
/** Once solved, resting this long reopens the black hole. */
const DWELL_SOLVED_SECONDS = 1;
/** Resting this long shows the "hold still" hint. */
const PULL_HINT_SECONDS = 0.9;
/** How far (NDC) the pointer may drift and still count as resting. */
const DWELL_DRIFT = 0.06;

/** Seconds per Morse unit while the rim plays the answer. */
const MORSE_UNIT = 0.16;

type TMorseStep = { on: boolean; units: number };

/** The answer as on/off steps in standard Morse timing (1-3-1, 3 between letters, 7 between repeats). */
const buildMorseSteps = (answer: string): TMorseStep[] =>
  toMorse(answer).flatMap((letter, letterIndex, letters) => [
    ...Array.from(letter).flatMap((symbol, symbolIndex) => [
      { on: true, units: symbol === "." ? 1 : 3 },
      ...(symbolIndex < letter.length - 1 ? [{ on: false, units: 1 }] : []),
    ]),
    { on: false, units: letterIndex < letters.length - 1 ? 3 : 7 },
  ]);

const morseOn = (steps: TMorseStep[], seconds: number) => {
  const total = steps.reduce((sum, step) => sum + step.units, 0);
  if (total === 0) return false;
  let units = (seconds / MORSE_UNIT) % total;
  for (const step of steps) {
    if (units < step.units) return step.on;
    units -= step.units;
  }
  return false;
};

const buildGeometry = (count: number): BufferGeometry => {
  const positions = new Float32Array(count * 3);
  const randoms = new Float32Array(count);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  // Fibonacci sphere: an even spread of points, then a little radial jitter.
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const ring = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;
    const radius = CLOUD_RADIUS + (Math.random() - 0.5) * 0.2;
    positions[i * 3] = Math.cos(theta) * ring * radius;
    positions[i * 3 + 1] = y * radius;
    positions[i * 3 + 2] = Math.sin(theta) * ring * radius;
    randoms[i] = Math.random();
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aRandom", new BufferAttribute(randoms, 1));
  return geometry;
};

const PointCloud = ({
  count,
  scrollProgress,
  pointer,
  reduceMotion,
  scheme,
  unlocked,
  answer,
  onGravityChange,
}: TPointCloudProps) => {
  const groupRef = useRef<Group>(null);
  const phaseRef = useRef<TGravityPhase>("idle");
  const chargedFor = useRef(0);
  const dwell = useRef({ seconds: 0, x: 0, y: 0 });
  const center = useMemo(() => new Vector3(), []);
  const size = useThree((state) => state.size);
  const viewport = useThree((state) => state.viewport);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);

  const geometry = useMemo(() => buildGeometry(count), [count]);
  const morseSteps = useMemo(() => buildMorseSteps(answer), [answer]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uScatter: { value: 0 },
          uPixelRatio: { value: 1 },
          uSize: { value: 13 },
          uAspect: { value: 1 },
          uPointer: { value: new Vector2(10, 10) },
          uPointerStrength: { value: 0 },
          uHole: { value: 0 },
          uHoleScale: { value: 1 },
          uPull: { value: 0 },
          uMorse: { value: 1 },
          uShape: { value: 0 },
          uStars: { value: 0 },
          uOpacity: { value: 1 },
          uColor: { value: new Color("#64ffda") },
          uHotColor: { value: new Color("#fff1d6") },
        },
      }),
    []
  );

  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const look = CLOUD_LOOKS[scheme];
    (material.uniforms.uColor.value as Color).set(look.cloud);
    (material.uniforms.uHotColor.value as Color).set(look.hot);
    material.uniforms.uOpacity.value = look.opacity;
    material.uniforms.uSize.value = look.size;
    material.uniforms.uShape.value = scheme === "vice" ? 1 : 0;
    material.blending = scheme === "light" ? NormalBlending : AdditiveBlending;
    material.needsUpdate = true;
    invalidate();
  }, [scheme, material, invalidate]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  // Wide screens: the sphere sits to the right of the text. Narrow: centred
  // behind it, scaled down to fit.
  const wide = size.width >= 900;
  const scale = wide ? 0.8 : Math.min(1, viewport.width / 3.6);
  const offsetX = wide ? viewport.width * 0.25 : 0;
  // Phones held upright: lift it into the top of the screen, above the name
  // (matches the phone hero layout in Home.css, below 640px).
  const portrait = size.width < 640 && size.height > size.width * 1.2;
  const offsetY = wide ? 0 : viewport.height * (portrait ? 0.27 : 0.12);

  useFrame((_, delta) => {
    const uniforms = material.uniforms;
    const dt = Math.min(delta, 0.05);
    const target = pointer.current;

    if (!reduceMotion) uniforms.uTime.value += dt;
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    uniforms.uAspect.value = size.width / Math.max(size.height, 1);

    const ease = Math.min(1, dt * 5);
    uniforms.uScatter.value +=
      (scrollProgress.get() - uniforms.uScatter.value) * ease;

    // A finger can't hover: once the well is charged or open it stays put after
    // the finger lifts, until the next touch lands somewhere else.
    const settled = phaseRef.current === "charged" || phaseRef.current === "open";
    const engaged = target.inside || (target.touch && settled);

    const pointerValue = uniforms.uPointer.value as Vector2;
    if (target.inside) {
      pointerValue.x += (target.x - pointerValue.x) * Math.min(1, dt * 8);
      pointerValue.y += (target.y - pointerValue.y) * Math.min(1, dt * 8);
    }
    uniforms.uPointerStrength.value +=
      ((engaged ? 1 : 0) - uniforms.uPointerStrength.value) * ease;

    // Easter egg (see TGravityPhase). Once charged or open, the state holds
    // until the pointer leaves 130% of the radius, so the edge can't flicker.
    center.set(offsetX, offsetY, 0).project(camera);
    const aspect = size.width / Math.max(size.height, 1);
    const unitsToNdc = 2 / viewport.height;
    const radius = CLOUD_RADIUS * scale * unitsToNdc;
    const distance = Math.hypot(
      (target.x - center.x) * aspect,
      target.y - center.y
    );
    const rest = dwell.current;
    const nearCore = !reduceMotion && target.inside && distance < radius * 0.6;
    if (!nearCore || Math.hypot(target.x - rest.x, target.y - rest.y) > DWELL_DRIFT) {
      rest.seconds = 0;
      rest.x = target.x;
      rest.y = target.y;
    } else {
      rest.seconds += dt;
    }

    const within = !reduceMotion && engaged && distance < radius * 1.3;
    const solved = unlocked.current;
    const dwellNeeded = solved ? DWELL_SOLVED_SECONDS : DWELL_SECONDS;
    const previous = phaseRef.current;
    let phase: TGravityPhase = "idle";
    if (previous === "charged" || previous === "open") {
      phase = within ? (solved ? "open" : "charged") : "idle";
    } else if (rest.seconds >= dwellNeeded) {
      phase = solved ? "open" : "charged";
    } else if (!solved && rest.seconds >= PULL_HINT_SECONDS) {
      phase = "pulling";
    }
    if (phase !== previous) {
      phaseRef.current = phase;
      chargedFor.current = 0;
      // The clue sits in the well around the pointer; the time readout under
      // the black hole's halo.
      const anchor =
        phase === "pulling" || phase === "charged"
          ? { x: target.x, y: target.y }
          : {
              x: center.x,
              y: center.y - (scheme === "vice" ? STARS_EDGE : HALO_EDGE) * HOLE_SCALE * scale * unitsToNdc,
            };
      onGravityChange?.({
        phase,
        left: ((anchor.x + 1) / 2) * 100,
        top: ((1 - anchor.y) / 2) * 100,
      });
    }
    chargedFor.current += dt;

    uniforms.uHoleScale.value = HOLE_SCALE * scale;
    const pull =
      phase === "charged" ? 1 : phase === "open" ? 0 : Math.min(1, rest.seconds / dwellNeeded);
    uniforms.uPull.value += (pull - uniforms.uPull.value) * ease;
    const morse = phase === "charged" ? (morseOn(morseSteps, chargedFor.current) ? 1 : 0) : 1;
    uniforms.uMorse.value += (morse - uniforms.uMorse.value) * Math.min(1, dt * 30);
    const open = phase === "open" ? 1 : 0;
    uniforms.uHole.value +=
      (open - uniforms.uHole.value) * Math.min(1, dt * (open ? 1.3 : 2.2));
    // The wanted level fills once the collapse is mostly done, and resets
    // after the shape has faded back into the cloud.
    if (open && uniforms.uHole.value > 0.6) {
      uniforms.uStars.value = Math.min(5.6, uniforms.uStars.value + dt * STARS_PER_SECOND);
    } else if (!open && uniforms.uHole.value < 0.02) {
      uniforms.uStars.value = 0;
    }

    const group = groupRef.current;
    if (group && !reduceMotion) {
      group.rotation.y += dt * 0.06;
      const tiltX = target.inside ? -target.y * 0.18 : 0;
      group.rotation.x += (tiltX - group.rotation.x) * ease * 0.5;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[offsetX, offsetY, 0]}
      scale={[scale, scale, scale]}
    >
      <points geometry={geometry} material={material} />
    </group>
  );
};

type THeroSceneProps = {
  scrollProgress: MotionValue<number>;
  pointer: MutableRefObject<THeroPointer>;
  /** False when the hero is offscreen or the tab is hidden: rendering stops. */
  active: boolean;
  reduceMotion: boolean;
  /** Fewer points on small or touch screens. */
  dense: boolean;
  scheme: TTheme;
  unlocked: MutableRefObject<boolean>;
  answer: string;
  onGravityChange?: (state: TGravityState) => void;
};

const HeroScene = ({
  scrollProgress,
  pointer,
  active,
  reduceMotion,
  dense,
  scheme,
  unlocked,
  answer,
  onGravityChange,
}: THeroSceneProps) => (
  <Canvas
    className="hero-canvas"
    aria-hidden="true"
    dpr={[1, 1.5]}
    camera={{ position: [0, 0, 5], fov: 45 }}
    gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
    frameloop={reduceMotion ? "demand" : active ? "always" : "never"}
  >
    <PointCloud
      count={dense ? 9000 : 3500}
      scrollProgress={scrollProgress}
      pointer={pointer}
      reduceMotion={reduceMotion}
      scheme={scheme}
      unlocked={unlocked}
      answer={answer}
      onGravityChange={onGravityChange}
    />
  </Canvas>
);

export default HeroScene;
