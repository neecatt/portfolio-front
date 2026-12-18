import type { CSSProperties } from "react";

/**
 * Vice mode's backdrop, fixed inside the frame behind every page: a coastal
 * dusk in the spirit of a certain sunshine state. A low sun blooming over the
 * water, lit clouds drifting on the breeze, a hazy skyline, two art deco
 * hotels with neon (names invented, the way the games rename everything),
 * traffic on the coast road, gulls and palms. Everything is drawn here; only
 * transform and opacity animate, and nothing moves with reduced motion.
 */

const W = 1600;
const HORIZON = 690;

/** Small deterministic random, so the scene is the same on every visit. */
const seeded = (start: number) => {
  let seed = start;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
};

/** Distant towers in the haze, with a few lit windows. */
const SKYLINE = (() => {
  const random = seeded(11);
  const towers: { x: number; w: number; h: number }[] = [];
  const ranges: [number, number][] = [
    [960, 1330],
    [230, 560],
  ];
  for (const [from, to] of ranges) {
    let x = from;
    while (x < to) {
      const w = 18 + Math.round(random() * 30);
      const h = 30 + Math.round(random() * (x > 1050 && x < 1200 ? 120 : 70));
      towers.push({ x, w, h });
      x += w + 2 + Math.round(random() * 5);
    }
  }
  const windows: { x: number; y: number }[] = [];
  towers.forEach((tower) => {
    for (let y = HORIZON - tower.h + 8; y < HORIZON - 6; y += 9) {
      for (let x = tower.x + 4; x < tower.x + tower.w - 4; x += 7) {
        if (random() > 0.86) windows.push({ x, y });
      }
    }
  });
  return { towers, windows };
})();

/** Sun glitter: short strokes under the sun, widening toward the shore. */
const GLITTER = (() => {
  const random = seeded(23);
  return Array.from({ length: 46 }, (_, index) => {
    const depth = index / 45;
    const y = HORIZON + 6 + depth * 150;
    const spread = 40 + depth * 150;
    const width = 10 + random() * (24 + depth * 40);
    return {
      x: 800 - spread / 2 + random() * spread - width / 2,
      y,
      width,
      group: index % 3,
    };
  });
})();

type TCarModel = "wedge" | "cab" | "cruiser" | "hatch";

/**
 * Side views of four invented 80s cars, in a 100-wide box: rear bumper at
 * x 0, nose at x 100, the road at y 0. A wedge sports car, a cab, a
 * convertible and a hatchback. Nods to the era, no real makes.
 */
const CAR_MODELS: Record<TCarModel, { body: string; glass: string[]; wheels: [number, number] }> = {
  wedge: {
    body: "M2 -5L1 -13L24 -15L44 -24L60 -24L72 -16L97 -12L100 -7L98 -4L3 -4Z",
    glass: ["M46 -22L59 -22L68 -16L40 -16Z"],
    wheels: [20, 80],
  },
  cab: {
    body: "M2 -4L0 -15L17 -16L27 -27L63 -27L73 -16L97 -14L100 -6L98 -4Z",
    glass: ["M30 -25L44 -25L44 -17L25 -17Z", "M47 -25L61 -25L69 -17L47 -17Z"],
    wheels: [20, 79],
  },
  cruiser: {
    body: "M2 -5L1 -14L30 -15L41 -15L44 -22L46 -22L45 -15L95 -13L100 -9L99 -5Z",
    glass: ["M41.5 -15L44.5 -21.5L45.6 -21.5L43.8 -15Z"],
    wheels: [19, 80],
  },
  hatch: {
    body: "M2 -4L1 -14L10 -16L30 -26L58 -27L70 -17L97 -14L100 -7L98 -4Z",
    glass: ["M33 -24L48 -25L48 -17L22 -17Z", "M51 -25L57 -25L66 -17L51 -17Z"],
    wheels: [21, 80],
  },
};

type TCarStyle = CSSProperties & { "--park": string };

/** The coast road's traffic: the far lane heads east, the near lane west, a little larger. */
const CARS: {
  model: TCarModel;
  paint: string;
  glow: string;
  near: boolean;
  duration: number;
  delay: number;
  park: number;
}[] = [
  { model: "wedge", paint: "#ff3ea5", glow: "#ff3ea5", near: false, duration: 8, delay: -2, park: 470 },
  { model: "cab", paint: "#ffc23d", glow: "#ffb15e", near: false, duration: 13, delay: -9, park: 980 },
  { model: "cruiser", paint: "#2fe0d6", glow: "#4ff0ff", near: true, duration: 10, delay: -3, park: 640 },
  { model: "hatch", paint: "#e9dcff", glow: "#b47bff", near: true, duration: 15, delay: -11, park: 1150 },
];
const FAR_LANE = { ground: 869, scale: 0.78 };
const NEAR_LANE = { ground: 897, scale: 0.95 };

/** One car, facing right: underglow, headlight beam, body, glass, lights and spinning wheels. */
const Car = ({ model, paint, glow }: { model: TCarModel; paint: string; glow: string }) => {
  const spec = CAR_MODELS[model];
  return (
    <g>
      <ellipse cx="50" cy="0" rx="52" ry="3.5" fill={glow} className="vice-car-glow" />
      <path d="M99 -10L165 -18L165 -1Z" fill="url(#vice-beam)" />
      <path d={spec.body} fill={paint} />
      <path d={spec.body} fill="url(#vice-car-shade)" />
      {spec.glass.map((d) => (
        <path key={d} d={d} fill="url(#vice-car-glass)" />
      ))}
      {model === "cab" && <rect x="38" y="-32" width="14" height="5" rx="1" className="vice-cab-sign" />}
      <rect x="95.5" y="-11.5" width="4.5" height="3" rx="1" className="vice-car-headlight" />
      <rect x="0.5" y="-12.5" width="3" height="4" rx="1" className="vice-car-taillight" />
      {spec.wheels.map((x) => (
        <g key={x} transform={`translate(${x} -5)`}>
          <g className="vice-wheel">
            <circle r="7" className="vice-tyre" />
            <circle r="3.8" className="vice-rim" />
            <path d="M-3.8 0H3.8M0 -3.8V3.8" className="vice-spoke" />
          </g>
        </g>
      ))}
    </g>
  );
};

/** Long, thin dusk clouds, lit from below. */
const CLOUDS = [
  { d: "M260 520c60-14 180-22 300-14 70 4 120 14 90 22-40 10-170 12-290 8-90-3-150-8-100-16z", drift: "a" },
  { d: "M900 470c90-16 250-20 380-8 60 6 70 16 20 22-90 10-260 8-360 0-60-5-90-8-40-14z", drift: "b" },
  { d: "M600 590c70-10 190-12 280-4 40 4 30 12-20 15-90 5-200 3-250-2-40-4-50-6-10-9z", drift: "b" },
  { d: "M1100 560c50-8 150-10 220-3 30 3 20 9-20 11-70 3-150 2-190-1-30-3-40-5-10-7z", drift: "a" },
  { d: "M120 420c80-12 220-14 320-6 50 4 40 12-20 15-100 6-230 3-280-2-50-4-60-4-20-7z", drift: "a" },
];

/** An art deco hotel: stepped crown, central fin, eyebrow ledges, lit rooms and a neon sign. */
const DecoHotel = ({ x, sign, neon, script }: { x: number; sign: string; neon: string; script?: boolean }) => {
  const base = 846;
  const width = 300;
  const rooms: { x: number; y: number; lit: boolean }[] = [];
  const random = seeded(x + 3);
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      if (col === 4) continue; // the fin
      rooms.push({ x: x + 22 + col * 30, y: base - 46 - row * 30, lit: random() > 0.45 });
    }
  }
  return (
    <g className="vice-hotel">
      {/* Body, crown steps and the central fin */}
      <path
        d={`M${x} ${base}V${base - 210}Q${x} ${base - 226} ${x + 16} ${base - 226}H${x + width - 16}Q${x + width} ${base - 226} ${x + width} ${base - 210}V${base}Z
            M${x + 70} ${base - 226}V${base - 246}H${x + width - 70}V${base - 226}Z
            M${x + 110} ${base - 246}V${base - 262}H${x + width - 110}V${base - 246}Z
            M${x + 136} ${base - 226}V${base - 330}H${x + 164}V${base - 226}Z`}
        className="vice-hotel-body"
      />
      {/* Eyebrow ledges */}
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <rect key={row} x={x - 6} y={base - 30 - row * 30} width={width + 12} height="3" className="vice-hotel-ledge" />
      ))}
      {rooms.map((room) => (
        <rect
          key={`${room.x}-${room.y}`}
          x={room.x}
          y={room.y}
          width="14"
          height="9"
          className={room.lit ? "vice-room is-lit" : "vice-room"}
        />
      ))}
      {/* Neon: a soft wide stroke under a crisp one (SVG filters would cost far more) */}
      {["vice-neon is-glow", "vice-neon"].map((layer) => (
        <g key={layer} className={layer} style={{ stroke: neon }}>
          <path d={`M${x + 4} ${base - 214}Q${x + 4} ${base - 222} ${x + 16} ${base - 222}H${x + width - 16}Q${x + width - 4} ${base - 222} ${x + width - 4} ${base - 214}`} />
          <path d={`M${x + 140} ${base - 230}V${base - 326}H${x + 160}V${base - 230}`} />
          <text
            x={x + width / 2}
            y={base - 262}
            textAnchor="middle"
            className={script ? "vice-sign is-script" : "vice-sign"}
            style={{ fill: neon }}
          >
            {sign}
          </text>
        </g>
      ))}
    </g>
  );
};

/** Leaf angles around the crown, in degrees; the last few droop. */
const FRONDS = [-168, -132, -96, -58, -22, 14, 48, 96, 138];

const Palm = ({ className, mirrored }: { className: string; mirrored?: boolean }) => (
  <svg className={className} viewBox="0 0 320 640" preserveAspectRatio="xMidYMax meet">
    <g transform={mirrored ? "translate(320 0) scale(-1 1)" : undefined}>
      <path d="M128 640C138 488 160 318 196 132L211 136C182 318 162 488 156 640Z" />
      {[600, 540, 480, 420, 360, 300, 240, 190].map((y) => (
        <path key={y} d={`M${132 + (640 - y) * 0.14} ${y}l22 -4l-1 5z`} className="vice-palm-ring" />
      ))}
      <g>
        {FRONDS.map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle} 204 128)`}
            d="M204 128C238 104 290 104 336 142C312 132 292 130 270 132C292 140 304 152 312 164C286 146 252 136 204 138Z"
          />
        ))}
        <circle cx="198" cy="140" r="7" />
        <circle cx="210" cy="144" r="6" />
        <circle cx="203" cy="150" r="6" />
      </g>
    </g>
  </svg>
);

const ViceBackdrop = () => (
  <div className="vice-backdrop" aria-hidden="true">
    <svg className="vice-scene" viewBox={`0 0 ${W} 900`} preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="vice-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#12061f" />
          <stop offset="0.3" stopColor="#2a0d4a" />
          <stop offset="0.5" stopColor="#6a1f7c" />
          <stop offset="0.64" stopColor="#c23477" />
          <stop offset="0.71" stopColor="#ff6a5e" />
          <stop offset="0.75" stopColor="#ffa86a" />
          <stop offset="0.77" stopColor="#ffd58a" />
        </linearGradient>
        <radialGradient id="vice-bloom" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd59a" stopOpacity="0.85" />
          <stop offset="0.25" stopColor="#ff9a6e" stopOpacity="0.45" />
          <stop offset="0.6" stopColor="#ff5e8a" stopOpacity="0.12" />
          <stop offset="1" stopColor="#ff5e8a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="vice-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff5cf" />
          <stop offset="0.55" stopColor="#ffc46e" />
          <stop offset="1" stopColor="#ff7c5a" />
        </linearGradient>
        <linearGradient id="vice-cloud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b1d6e" />
          <stop offset="1" stopColor="#ff8a7a" />
        </linearGradient>
        <linearGradient id="vice-car-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6e0" stopOpacity="0.45" />
          <stop offset="0.35" stopColor="#fff6e0" stopOpacity="0" />
          <stop offset="0.7" stopColor="#12061f" stopOpacity="0.15" />
          <stop offset="1" stopColor="#12061f" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="vice-car-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd9b0" />
          <stop offset="1" stopColor="#2a1040" />
        </linearGradient>
        <linearGradient id="vice-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff3d0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff3d0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="vice-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9c86" />
          <stop offset="0.12" stopColor="#c45a8c" />
          <stop offset="0.45" stopColor="#4a3a86" />
          <stop offset="1" stopColor="#123b5c" />
        </linearGradient>
      </defs>

      <rect width={W} height={HORIZON} fill="url(#vice-sky)" />
      <circle cx="800" cy="650" r="460" fill="url(#vice-bloom)" />

      <g className="vice-birds">
        <path d="M520 300q8-7 16 0q8-7 16 0" />
        <path d="M566 286q6-5 12 0q6-5 12 0" />
        <path d="M1010 250q7-6 14 0q7-6 14 0" />
      </g>

      {CLOUDS.map((cloud) => (
        <path key={cloud.d} d={cloud.d} className={`vice-cloud drift-${cloud.drift}`} fill="url(#vice-cloud)" />
      ))}

      <circle cx="800" cy="660" r="92" fill="url(#vice-sun)" />

      <g className="vice-skyline">
        {SKYLINE.towers.map((tower) => (
          <rect key={tower.x} x={tower.x} y={HORIZON - tower.h} width={tower.w} height={tower.h} />
        ))}
        {SKYLINE.windows.map((light) => (
          <rect key={`${light.x}-${light.y}`} x={light.x} y={light.y} width="3" height="3" className="vice-window" />
        ))}
      </g>

      <rect y={HORIZON} width={W} height={900 - HORIZON} fill="url(#vice-sea)" />
      {[0, 1, 2].map((group) => (
        <g key={group} className={`vice-glitter glitter-${group}`}>
          {GLITTER.filter((spark) => spark.group === group).map((spark) => (
            <rect key={`${spark.x}-${spark.y}`} x={spark.x} y={spark.y} width={spark.width} height="2" rx="1" />
          ))}
        </g>
      ))}

      <g className="vice-boat">
        <path d="M1250 716h46l-6 7h-34z" />
        <path d="M1270 714v-40l20 38z" />
        <path d="M1268 714v-30l-14 28z" />
      </g>

      <DecoHotel x={70} sign="Flamingo" neon="#ff4fa3" script />
      <DecoHotel x={1230} sign="PALMETTO" neon="#4ff0ff" />

      {/* The coast road and its traffic */}
      <rect y="846" width={W} height="54" className="vice-road" />
      <rect y="846" width={W} height="1.5" className="vice-curb" />
      <line x1="0" x2={W} y1="873" y2="873" className="vice-lane" />
      {CARS.map((car) => {
        const lane = car.near ? NEAR_LANE : FAR_LANE;
        const style: TCarStyle = {
          animationDuration: `${car.duration}s`,
          animationDelay: `${car.delay}s`,
          "--park": `${car.park}px`,
        };
        // Near-lane cars face west: mirrored inside their own box.
        const place = car.near
          ? `translate(${100 * lane.scale} ${lane.ground}) scale(${-lane.scale} ${lane.scale})`
          : `translate(0 ${lane.ground}) scale(${lane.scale})`;
        return (
          <g key={car.model} className={car.near ? "vice-car is-reverse" : "vice-car"} style={style}>
            <g transform={place}>
              <Car model={car.model} paint={car.paint} glow={car.glow} />
            </g>
          </g>
        );
      })}
    </svg>
    <Palm className="vice-palm vice-palm-left" />
    <Palm className="vice-palm vice-palm-right" mirrored />
  </div>
);

export default ViceBackdrop;
