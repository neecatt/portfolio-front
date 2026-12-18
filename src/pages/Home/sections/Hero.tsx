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
import { useCopy } from "../../../content/copy";
import { toMorse } from "../../../content/morse";
import { useIntroDone } from "../../../context/IntroContext";
import { useScrollContainer } from "../../../context/ScrollContainerContext";
import { useTheme } from "../../../context/ThemeContext";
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

type TMorsePuzzleProps = TAnchor & {
  onSolve: () => void;
};

/** Seconds before each extra hint shows; a wrong guess also unlocks one. */
const HINT_DELAYS = [10_000, 20_000];

/** The first hint: shown in the well while gravity builds. */
const HoldStill = ({ left, top }: TAnchor) => {
  const { puzzle } = useCopy();
  return (
    <div className="hero-dilation hero-clue" style={{ left: `${left}%`, top: `${top}%` }}>
      <motion.span
        className="hero-whisper"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.9, ease: EASE_OUT }}
      >
        {puzzle.whisper}
      </motion.span>
    </div>
  );
};

/**
 * The clue under a charged cloud: the Morse the rim is pulsing and one slot
 * per letter. Typing fills the slots; a wrong word shakes and clears them.
 * Stuck visitors get more help: after 10 s or one miss, the first letter is
 * ghosted in; after 20 s or two misses, a nod to the source. The answer and
 * hints come from the theme's copy, and the answer is never shown.
 */
const MorsePuzzle = ({ left, top, onSolve }: TMorsePuzzleProps) => {
  const { puzzle } = useCopy();
  const finePointer = useFinePointer();
  const scrollRef = useScrollContainer();
  const inputRef = useRef<HTMLInputElement>(null);
  const answer = puzzle.answer;

  // Focusing and typing in the field would scroll it into view and scatter
  // the cloud: while it has focus, the frame stays where it was.
  const releaseScroll = useRef<(() => void) | null>(null);
  const holdScroll = () => {
    const frame = scrollRef.current;
    if (!frame) return;
    const top = frame.scrollTop;
    const restore = () => {
      if (frame.scrollTop !== top) frame.scrollTop = top;
    };
    frame.addEventListener("scroll", restore);
    releaseScroll.current?.();
    releaseScroll.current = () => frame.removeEventListener("scroll", restore);
  };
  const letScroll = () => {
    releaseScroll.current?.();
    releaseScroll.current = null;
  };
  useEffect(() => letScroll, []);
  const clue = toMorse(answer).map((letter) =>
    Array.from(letter, (symbol) => (symbol === "." ? "·" : "—")).join(" ")
  );
  const [guess, setGuess] = useState("");
  const [wrong, setWrong] = useState(false);
  const [misses, setMisses] = useState(0);
  const [timeHints, setTimeHints] = useState(0);
  const hintLevel = Math.max(timeHints, Math.min(misses, HINT_DELAYS.length));

  useEffect(() => {
    const timers = HINT_DELAYS.map((delay, index) =>
      window.setTimeout(() => setTimeHints(index + 1), delay)
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      // Typing into the answer field is handled by its own change event.
      if (event.target === inputRef.current) return;
      if (event.key === "Backspace") {
        setGuess((current) => current.slice(0, -1));
        return;
      }
      if (!/^[a-z]$/i.test(event.key)) return;
      setGuess((current) =>
        current.length >= answer.length ? current : current + event.key.toLowerCase()
      );
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [answer.length]);

  useEffect(() => {
    if (guess.length < answer.length) return;
    if (guess === answer) {
      inputRef.current?.blur();
      onSolve();
      return;
    }
    setWrong(true);
    setMisses((count) => count + 1);
    const timer = window.setTimeout(() => {
      setWrong(false);
      setGuess("");
    }, 650);
    return () => window.clearTimeout(timer);
  }, [guess, answer, onSolve]);

  return (
    <div className="hero-dilation hero-clue" style={{ left: `${left}%`, top: `${top}%` }}>
      <motion.div
        className="hero-dilation-inner"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 4 }}
        transition={{ duration: 0.8, delay: 0.9, ease: EASE_OUT }}
      >
        <span className="hero-signal">{puzzle.signal}</span>
        <span className="hero-morse">
          {clue.map((letter, index) => (
            <span key={index}>{letter}</span>
          ))}
        </span>
        <label className="hero-answer">
          <span className="sr-only">Your answer</span>
          <input
            ref={inputRef}
            type="text"
            value={guess}
            maxLength={answer.length}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            onFocus={holdScroll}
            onBlur={letScroll}
            onChange={(event) =>
              setGuess(event.target.value.toLowerCase().replace(/[^a-z]/g, "").slice(0, answer.length))
            }
          />
        </label>
        <motion.span
          aria-hidden="true"
          className={`hero-slots${wrong ? " is-wrong" : ""}`}
          animate={wrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
        >
          {Array.from(answer, (letter, index) => {
            const typed = guess[index];
            const ghost = !typed && index === 0 && hintLevel >= 1;
            const classes = [
              index === guess.length && !ghost ? "is-next" : "",
              ghost ? "is-ghost" : "",
            ].join(" ").trim();
            return (
              <span key={index} className={classes || undefined}>
                {typed ?? (ghost ? letter : "_")}
              </span>
            );
          })}
        </motion.span>
        <span className="hero-hint">
          {hintLevel >= 2
            ? puzzle.lastHint
            : finePointer
              ? "Decode it · type the word"
              : "Decode it · tap the blanks to type"}
        </span>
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
        <span className="hero-gargantua">You reached Gargantua</span>
        <span>Miller&apos;s planet · 1 h here = 7 y on Earth</span>
        <span className="hero-dilation-value">
          Earth <span ref={valueRef}>{formatEarthTime(0)}</span>
        </span>
        <motion.span
          className="hero-credit"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 2.4 }}
        >
          <ScrambleText
            text="A love letter to Interstellar (2014)"
            trigger="mount"
            delay={2400}
            duration={1000}
          />
        </motion.span>
      </motion.div>
    </div>
  );
};

/** Dollars a second while the Vice reveal is open: the take keeps climbing while you linger. */
const TAKE_PER_SECOND = 48_250;
const formatTake = (dollars: number) => `$${Math.floor(dollars).toLocaleString("en-US")}`;

/**
 * Vice mode's reveal, in place of the time dilation: the cloud has collapsed
 * into a five-star wanted level and the job pays out. Written straight to the
 * DOM each frame.
 */
const MissionPassed = ({ left, top }: TAnchor) => {
  const valueRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      if (valueRef.current) {
        valueRef.current.textContent = formatTake(((now - start) / 1000) * TAKE_PER_SECOND);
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
        <span className="hero-mission">Mission passed</span>
        <span>Respect + · five stars, no regrets</span>
        <span className="hero-dilation-value">
          Take <span ref={valueRef}>{formatTake(0)}</span>
        </span>
        <motion.span
          className="hero-credit"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 2.4 }}
        >
          <ScrambleText
            text="A love letter to Vice City, then and next"
            trigger="mount"
            delay={2400}
            duration={1000}
          />
        </motion.span>
      </motion.div>
    </div>
  );
};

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
  const { site } = useCopy();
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
      text={reduceMotion ? site.headline : lines[index % lines.length]}
      trigger="mount"
      duration={650}
    />
  );
};

const STATUS_MS = 4800;

/** A live "Now" line: playful statuses decoding into each other while the hero is on screen. */
const NowStatus = ({ active }: { active: boolean }) => {
  const reduceMotion = useReducedMotion();
  const { site, nowLabel } = useCopy();
  const statuses = site.nowStatuses;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion || !active || statuses.length < 2) return;
    const id = window.setInterval(
      () => setIndex((current) => (current + 1) % statuses.length),
      STATUS_MS
    );
    return () => window.clearInterval(id);
  }, [reduceMotion, active, statuses.length]);

  if (statuses.length === 0) return null;

  return (
    <p className="hero-now">
      <span className="hero-now-label mono">
        <span className="latest-dot" aria-hidden="true" />
        {nowLabel}
      </span>
      <ScrambleText
        className="hero-now-text"
        text={statuses[index % statuses.length]}
        trigger="mount"
        duration={700}
      />
    </p>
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
  const { theme } = useTheme();
  const { site, eyebrow, puzzle } = useCopy();
  const pointer = useRef<THeroPointer>({ x: 0, y: 0, inside: false, touch: false });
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

  // A mouse steers by hovering. A finger presses and holds instead, so touch
  // only counts while it is down; scrolling cancels it.
  const trackPointer = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: -(((event.clientY - rect.top) / rect.height) * 2 - 1),
      inside: true,
      touch: event.pointerType !== "mouse",
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" || event.buttons > 0) trackPointer(event);
  };

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") trackPointer(event);
  };

  const handlePointerRelease = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") pointer.current = { ...pointer.current, inside: false };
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
      className={`hero${gravity?.phase === "charged" || gravity?.phase === "open" ? " is-gravity" : ""}`}
      aria-labelledby="hero-title"
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerRelease}
      onPointerCancel={handlePointerRelease}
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
                scheme={theme}
                unlocked={unlocked}
                answer={puzzle.answer}
                onGravityChange={setGravity}
              />
            </motion.div>
          </Suspense>
        ) : (
          <div className="hero-fallback" />
        )}
      </div>

      {/* Captions sit above the text: on phones the cloud is behind it. */}
      {webgl && (
        <div className="hero-captions">
        <AnimatePresence mode="wait">
          {gravity?.phase === "pulling" && (
            <HoldStill key="hold" left={gravity.left} top={gravity.top} />
          )}
          {gravity?.phase === "charged" && (
            <MorsePuzzle
              key={`puzzle-${puzzle.answer}`}
              left={gravity.left}
              top={gravity.top}
              onSolve={solvePuzzle}
            />
          )}
          {gravity?.phase === "open" &&
            (theme === "vice" ? (
              <MissionPassed key="mission" left={gravity.left} top={gravity.top} />
            ) : (
              <TimeDilation key="dilation" left={gravity.left} top={gravity.top} />
            ))}
        </AnimatePresence>
        </div>
      )}

      <div className="hero-content">
        <motion.p
          className="section-eyebrow"
          {...fadeUp(0, introDone, reduceMotion)}
        >
          {eyebrow} · {new Date().getFullYear()}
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
          <p>{site.intro}</p>
          <NowStatus active={introDone && inView && pageVisible} />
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
