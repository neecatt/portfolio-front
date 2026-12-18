import { MouseEvent, useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TTheme, useTheme } from "../context/ThemeContext";
import { EASE_OUT, ScrambleText, useFinePointer, useScramble } from "../motion";
import { enterCheatCode } from "../vice/events";

// Listed top to bottom; the column reads upward, so Dark sits at the bottom
// and the hidden slot at the top.
const OPTIONS: { value: TTheme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Hints unlock with time or repeated knocking, like the hero puzzle's. */
const HINT_DELAYS = [12_000, 24_000];
const GLITCH_MS = 5200;

/** The locked slot's label: question marks that glitch now and then. */
const LockedLabel = () => {
  const reduceMotion = useReducedMotion();
  const { display, play } = useScramble("????", 520);
  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(play, GLITCH_MS);
    return () => window.clearInterval(id);
  }, [play, reduceMotion]);
  return <span aria-hidden="true">{display}</span>;
};

type TLockPanelProps = { knocks: number; onClose: () => void };

/** What the locked slot says when knocked on. */
const LockPanel = ({ knocks, onClose }: TLockPanelProps) => {
  const [timeHints, setTimeHints] = useState(0);
  // Without a keyboard there is nowhere to type "anywhere": touch gets a field.
  const finePointer = useFinePointer();
  const [code, setCode] = useState("");
  const level = Math.max(timeHints, Math.min(knocks - 1, HINT_DELAYS.length));

  useEffect(() => {
    const timers = HINT_DELAYS.map((delay, index) =>
      window.setTimeout(() => setTimeHints(index + 1), delay)
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <motion.div
      id="theme-lock-panel"
      className="theme-lock"
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -6 }}
      transition={{ duration: 0.35, ease: EASE_OUT }}
    >
      <button type="button" className="theme-lock-close" aria-label="Close hint" onClick={onClose}>
        ×
      </button>
      <ScrambleText className="theme-lock-denied" text="Access denied" trigger="mount" duration={600} />
      <p>Some modes don&apos;t come from a switch. This one answers to a cheat code.</p>
      {level >= 1 && (
        <p className="theme-lock-hint">
          {finePointer ? "Seven letters. Type it anywhere. No enter key." : "Seven letters. No enter key."}
        </p>
      )}
      {level >= 2 && <p className="theme-lock-hint">The state the next Vice City calls home.</p>}
      {!finePointer && (
        <label className="theme-lock-field">
          <span className="sr-only">Cheat code</span>
          <input
            type="text"
            value={code}
            placeholder="Punch in a code"
            maxLength={10}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => {
              const next = event.target.value.toUpperCase().replace(/[^A-Z]/g, "");
              setCode(next);
              enterCheatCode(next);
            }}
          />
        </label>
      )}
    </motion.div>
  );
};

/** Square toggles set vertically in the frame's left margin, plus one locked slot. */
const ThemeSwitch = () => {
  const { choice, setTheme, viceUnlocked } = useTheme();
  const { pathname } = useLocation();
  const [lockOpen, setLockOpen] = useState(false);
  const [knocks, setKnocks] = useState(0);
  const closeLock = useCallback(() => setLockOpen(false), []);

  if (pathname.startsWith("/admin")) return null;

  const choose = (value: TTheme) => (event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setTheme(value, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  // Each time the panel opens counts as a knock; more knocks, more hints.
  const knock = () => {
    if (!lockOpen) setKnocks((count) => count + 1);
    setLockOpen(!lockOpen);
  };

  return (
    <>
      <div className="theme-switch" role="group" aria-label="Colour theme">
        {viceUnlocked ? (
          <button
            type="button"
            className="theme-option theme-option-vice"
            aria-pressed={choice === "vice"}
            onClick={choose("vice")}
          >
            <span className="theme-box" aria-hidden="true" />
            Vice
          </button>
        ) : (
          <button
            type="button"
            className="theme-option is-locked"
            aria-label="Locked theme: show hint"
            aria-expanded={lockOpen}
            aria-controls="theme-lock-panel"
            onClick={knock}
          >
            <span className="theme-box" aria-hidden="true" />
            <LockedLabel />
          </button>
        )}
        {OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className="theme-option"
            aria-pressed={choice === option.value}
            onClick={choose(option.value)}
          >
            <span className="theme-box" aria-hidden="true" />
            {option.label}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {lockOpen && !viceUnlocked && (
          <LockPanel knocks={knocks} onClose={closeLock} />
        )}
      </AnimatePresence>
    </>
  );
};

export default ThemeSwitch;
