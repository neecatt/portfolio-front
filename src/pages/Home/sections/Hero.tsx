import {
  lazy,
  PointerEvent,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { site } from "../../../content/site";
import { useIntroDone } from "../../../context/IntroContext";
import { useScrollContainer } from "../../../context/ScrollContainerContext";
import { useSmoothScroll } from "../../../context/SmoothScrollContext";
import {
  EASE_OUT,
  ScrambleText,
  useFinePointer,
  useMediaQuery,
  usePageVisible,
} from "../../../motion";
import Socials from "../../../components/Socials";
import type {
  TGravityState,
  THeroPointer,
} from "../../../components/hero/HeroScene";

const HeroScene = lazy(() => import("../../../components/hero/HeroScene"));

/** The answer, never shown: the clue is its Morse, pulsed by the cloud. */
const ANSWER = "stay";
const MORSE_CLUE = ["· · ·", "—", "· —", "— · — —"];

type TMorsePuzzleProps = TAnchor & {
  onSolve: () => void;
};

/**
 * The clue under a charged cloud: the Morse the rim is pulsing and one slot
 * per letter. Typing fills the slots; a wrong word shakes and clears them.
 */
const MorsePuzzle = ({ left, top, onSolve }: TMorsePuzzleProps) => {
  const [guess, setGuess] = useState("");
  const [wrong, setWrong] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Backspace") {
        setGuess((current) => current.slice(0, -1));
        return;
      }
      if (!/^[a-z]$/i.test(event.key)) return;
      setGuess((current) =>
        current.length >= ANSWER.length ? current : current + event.key.toLowerCase()
      );
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (guess.length < ANSWER.length) return;
    if (guess === ANSWER) {
      onSolve();
      return;
    }
    setWrong(true);
    const timer = window.setTimeout(() => {
      setWrong(false);
      setGuess("");
    }, 650);
    return () => window.clearTimeout(timer);
  }, [guess, onSolve]);

  return (
    <div className="hero-dilation hero-clue" style={{ left: `${left}%`, top: `${top}%` }}>
      <motion.div
        className="hero-dilation-inner"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 4 }}
        transition={{ duration: 0.8, delay: 0.9, ease: EASE_OUT }}
      >
        <span className="hero-morse">
          {MORSE_CLUE.map((letter, index) => (
            <span key={index}>{letter}</span>
          ))}
        </span>
        <motion.span
          className={`hero-slots${wrong ? " is-wrong" : ""}`}
          animate={wrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
        >
          {Array.from(ANSWER, (_, index) => (
            <span key={index} className={index === guess.length ? "is-next" : undefined}>
              {guess[index] ?? "_"}
            </span>
          ))}
        </motion.span>
      </motion.div>
    </div>
  );
};

/** On Miller's planet one hour is seven years on Earth: about 61,362 to 1. */
const MILLER_DILATION = 7 * 365.25 * 24;
const YEAR_SECONDS = 365.25 * 86_400;

const formatEarthTime = (seconds: number) => {
  const years = Math.floor(seconds / YEAR_SECONDS);
  const days = Math.floor((seconds % YEAR_SECONDS) / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  return `+${years}y ${String(days).padStart(3, "0")}d ${String(hours).padStart(2, "0")}h`;
};

/**
 * Shown under the black hole while the pointer is inside it: Earth time
 * racing ahead while you linger. Written straight to the DOM each frame.
 */
type TAnchor = Pick<TGravityState, "left" | "top">;

const TimeDilation = ({ left, top }: TAnchor) => {
  const valueRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      if (valueRef.current) {
        valueRef.current.textContent = formatEarthTime(
          ((now - start) / 1000) * MILLER_DILATION
        );
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="hero-dilation" style={{ left: `${left}%`, top: `${top}%` }}>
      <motion.div
        className="hero-dilation-inner"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 4 }}
        transition={{ duration: 0.6, delay: 0.6, ease: EASE_OUT }}
      >
        <span>Miller&apos;s planet · 1 h here = 7 y on Earth</span>
        <span className="hero-dilation-value">
          Earth <span ref={valueRef}>{formatEarthTime(0)}</span>
        </span>
      </motion.div>
    </div>
  );
};
const CookingLottie = lazy(() => import("./CookingLottie"));

let webglSupport: boolean | null = null;

/** Checked once per page load; the probe context is released straight away. */
const supportsWebGL = (): boolean => {
  if (webglSupport !== null) return webglSupport;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    webglSupport = context !== null;
  } catch {
    webglSupport = false;
  }
  return webglSupport;
};

/** The name, one masked letter at a time. */
const SplitName = ({ text, play }: { text: string; play: boolean }) => {
  const reduceMotion = useReducedMotion();
  const words = text.split(" ");
  let letterIndex = 0;

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wordIndex) => (
          <span key={wordIndex} className="split-word">
            {Array.from(word).map((char, charIndex) => {
              const delay = 0.1 + letterIndex * 0.035;
              letterIndex += 1;
              return (
                <span key={charIndex} className="split-mask">
                  <motion.span
                    className="split-char"
                    initial={{ y: reduceMotion ? "0%" : "110%" }}
                    animate={play ? { y: "0%" } : undefined}
                    transition={{ duration: 0.9, delay, ease: EASE_OUT }}
                  >
                    {char}
                  </motion.span>
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </>
  );
};

const ROLE_MS = 3600;

/** The headline, then each short role, decoding into the next. */
const RoleCycler = () => {
  const reduceMotion = useReducedMotion();
  const lines = [site.headline, ...site.roles];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(
      () => setIndex((current) => (current + 1) % lines.length),
      ROLE_MS
    );
    return () => window.clearInterval(id);
  }, [reduceMotion, lines.length]);

  return (
    <ScrambleText
      text={reduceMotion ? site.headline : lines[index]}
      trigger="mount"
      duration={650}
    />
  );
};

const fadeUp = (delay: number, play: boolean, reduceMotion: boolean) => ({
  initial: { opacity: 0, y: reduceMotion ? 0 : 16 },
  animate: play ? { opacity: 1, y: 0 } : undefined,
  transition: { duration: 0.8, delay: reduceMotion ? 0 : delay, ease: EASE_OUT },
});

const Hero = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollRef = useScrollContainer();
  const smoothScroll = useSmoothScroll();
  const introDone = useIntroDone();
  const reduceMotion = Boolean(useReducedMotion());
  const finePointer = useFinePointer();
  const largeScreen = useMediaQuery("(min-width: 768px)");
  const pageVisible = usePageVisible();
  const [webgl] = useState(supportsWebGL);
  const pointer = useRef<THeroPointer>({ x: 0, y: 0, inside: false });
  const [gravity, setGravity] = useState<TGravityState | null>(null);
  const unlocked = useRef(false);
  const solvePuzzle = useCallback(() => {
    unlocked.current = true;
  }, []);

  const inView = useInView(sectionRef, { root: scrollRef, amount: 0 });
  const { scrollYProgress } = useScroll({
    container: scrollRef,
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: -(((event.clientY - rect.top) / rect.height) * 2 - 1),
      inside: true,
    };
  };

  const handlePointerLeave = () => {
    pointer.current = { ...pointer.current, inside: false };
  };

  const scrollToContact = () => {
    const contact = document.getElementById("contact");
    if (contact) smoothScroll.scrollTo(contact);
  };

  return (
    <section
      ref={sectionRef}
      className="hero"
      aria-labelledby="hero-title"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="hero-visual" aria-hidden="true">
        {webgl ? (
          <Suspense fallback={null}>
            <motion.div
              className="hero-visual-inner"
              initial={{ opacity: 0 }}
              animate={introDone ? { opacity: 1 } : undefined}
              transition={{ duration: 1.6, delay: 0.2 }}
            >
              <HeroScene
                scrollProgress={scrollYProgress}
                pointer={pointer}
                active={inView && pageVisible}
                reduceMotion={reduceMotion}
                dense={largeScreen && finePointer}
                unlocked={unlocked}
                onGravityChange={setGravity}
              />
            </motion.div>
            <AnimatePresence mode="wait">
              {gravity?.phase === "charged" && (
                <MorsePuzzle
                  key="puzzle"
                  left={gravity.left}
                  top={gravity.top}
                  onSolve={solvePuzzle}
                />
              )}
              {gravity?.phase === "open" && (
                <TimeDilation key="dilation" left={gravity.left} top={gravity.top} />
              )}
            </AnimatePresence>
          </Suspense>
        ) : (
          <div className="hero-fallback" />
        )}
      </div>

      <div className="hero-content">
        <motion.p
          className="section-eyebrow"
          {...fadeUp(0, introDone, reduceMotion)}
        >
          Portfolio · {new Date().getFullYear()}
        </motion.p>
        <h1 id="hero-title" className="hero-name">
          <SplitName text={site.name} play={introDone} />
        </h1>
        <motion.p
          className="hero-role"
          {...fadeUp(0.55, introDone, reduceMotion)}
        >
          {introDone ? <RoleCycler /> : site.headline}
        </motion.p>
        <motion.div
          className="hero-intro"
          {...fadeUp(0.75, introDone, reduceMotion)}
        >
          {site.intro}{" "}
          <span className="hero-cooking">
            {site.cookingLine}
            <span className="hero-lottie">
              <Suspense fallback={null}>
                <CookingLottie />
              </Suspense>
            </span>
          </span>
        </motion.div>
        <motion.div
          className="hero-actions"
          {...fadeUp(0.95, introDone, reduceMotion)}
        >
          <Link to="/projects" className="hero-cta">
            See projects <span aria-hidden="true">→</span>
          </Link>
          <button type="button" className="hero-link draw-link" onClick={scrollToContact}>
            Get in touch
          </button>
        </motion.div>
      </div>

      <motion.div
        className="hero-socials"
        {...fadeUp(1.1, introDone, reduceMotion)}
      >
        <Socials variant="inline" size={24} />
      </motion.div>

      <div className="scroll-hint" aria-hidden="true">
        <span>Scroll</span>
        <span className="scroll-hint-line" />
      </div>
    </section>
  );
};

export default Hero;
