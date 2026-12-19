import { MouseEvent, useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TTheme, useTheme } from "../context/ThemeContext";
import { EASE_OUT, ScrambleText, useFinePointer, useScramble } from "../motion";
import { VICE_CODE, isTypingField } from "../vice/code";
import { enterCheatCode } from "../vice/events";

// Listed top to bottom; the column reads upward, so Dark sits at the bottom
// and the hidden slot at the top.
const OPTIONS: { value: TTheme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** The locked slot's label glitches this often. */
const GLITCH_MS = 5200;
const CODE_LENGTH = VICE_CODE.length;
const HINT_COUNT = 3;
/** With no hint taken by then, the hint button glows to say it's there. */
const NUDGE_MS = 15_000;
/** A full row that isn't the code shakes, then clears. */
const CHECK_MS = 500;
const SHAKE_MS = 700;

/** The second hint shows the first and last letters; the third shows them all. */
const isRevealed = (hints: number, index: number) =>
  hints >= 3 || (hints >= 2 && (index === 0 || index === CODE_LENGTH - 1));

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

/** Hint two: a postcard from the place itself, with the middle left blank. */
const Postcard = () => (
  <div className="theme-lock-postcard">
    <span className="sr-only">
      Greetings from a seven-letter place that starts with L and ends with A.
    </span>
    <span className="theme-lock-postcard-kicker" aria-hidden="true">
      Greetings from
    </span>
    <span className="theme-lock-postcard-word" aria-hidden="true">
      {Array.from(VICE_CODE, (letter, index) => (isRevealed(2, index) ? letter : "·")).join("")}
    </span>
  </div>
);

type TLockPanelProps = { hints: number; onHint: () => void; onClose: () => void };

/** The locked slot's panel: seven boxes for the code and hints on request. */
const LockPanel = ({ hints, onHint, onClose }: TLockPanelProps) => {
  const reduceMotion = useReducedMotion();
  // Without a keyboard there is nowhere to type "anywhere": the boxes take taps.
  const finePointer = useFinePointer();
  const [code, setCode] = useState("");
  const [denied, setDenied] = useState(false);
  const [nudge, setNudge] = useState(false);

  // Escape closes. Letters typed anywhere fill the boxes so typing feels
  // heard; CheatCodes does the checking, so they are only echoed here.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingField(event.target)) return;
      if (!/^[a-z]$/i.test(event.key)) return;
      const letter = event.key.toUpperCase();
      setCode((current) => (current.length >= CODE_LENGTH ? letter : current + letter));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // The right code unlocks Vice and closes the panel before this runs.
  useEffect(() => {
    if (code.length < CODE_LENGTH) return;
    const id = window.setTimeout(() => {
      setCode("");
      setDenied(true);
    }, CHECK_MS);
    return () => window.clearTimeout(id);
  }, [code]);

  useEffect(() => {
    if (!denied) return;
    const id = window.setTimeout(() => setDenied(false), SHAKE_MS);
    return () => window.clearTimeout(id);
  }, [denied]);

  useEffect(() => {
    if (hints > 0 || reduceMotion) return;
    const id = window.setTimeout(() => setNudge(true), NUDGE_MS);
    return () => window.clearTimeout(id);
  }, [hints, reduceMotion]);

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
      <p>This mode doesn&apos;t come from a switch. It answers to a cheat code.</p>
      <label className={`theme-lock-slots${denied ? " is-denied" : ""}`}>
        <span className="sr-only">Cheat code, {CODE_LENGTH} letters</span>
        <input
          className="theme-lock-input"
          type="text"
          value={code}
          maxLength={CODE_LENGTH}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onChange={(event) => {
            const next = event.target.value
              .toUpperCase()
              .replace(/[^A-Z]/g, "")
              .slice(0, CODE_LENGTH);
            setCode(next);
            enterCheatCode(next);
          }}
        />
        <span className="theme-lock-cells" aria-hidden="true">
          {Array.from({ length: CODE_LENGTH }, (_, index) => {
            const letter = code[index];
            const ghost = !letter && isRevealed(hints, index) ? VICE_CODE[index] : "";
            const state = letter ? " is-filled" : ghost ? " is-ghost" : "";
            const next = index === code.length ? " is-next" : "";
            return (
              <span key={index} className={`theme-lock-cell${state}${next}`}>
                {letter ?? ghost}
              </span>
            );
          })}
        </span>
      </label>
      <p className="theme-lock-how">
        {denied
          ? "Not that one. Try again."
          : finePointer
            ? "Type it anywhere on the page. No enter key."
            : "Tap the boxes and type it."}
      </p>
      <div aria-live="polite">
        {hints >= 1 && (
          <p className="theme-lock-hint">
            Not a city: a whole state. Florida, renamed for the next Vice City.
          </p>
        )}
        {hints >= 2 && <Postcard />}
        {hints >= 3 && (
          <p className="theme-lock-hint">Fine. It&apos;s traced in the boxes. Your fingers do the rest.</p>
        )}
      </div>
      {hints < HINT_COUNT && (
        <button
          type="button"
          className={`theme-lock-hint-btn${nudge && hints === 0 ? " is-nudge" : ""}`}
          onClick={onHint}
        >
          {hints === 0 ? "Need a hint?" : "Another hint"}
          <span aria-hidden="true">
            {hints + 1}/{HINT_COUNT}
          </span>
          <span className="sr-only">
            , {hints + 1} of {HINT_COUNT}
          </span>
        </button>
      )}
    </motion.div>
  );
};

/** Square toggles set vertically in the frame's left margin, plus one locked slot. */
const ThemeSwitch = () => {
  const { choice, setTheme, viceUnlocked } = useTheme();
  const { pathname } = useLocation();
  const [lockOpen, setLockOpen] = useState(false);
  // Kept here, so closing the panel doesn't take back the hints already given.
  const [hints, setHints] = useState(0);
  const closeLock = useCallback(() => setLockOpen(false), []);

  if (pathname.startsWith("/admin")) return null;

  const choose = (value: TTheme) => (event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setTheme(value, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  const toggleLock = () => setLockOpen((open) => !open);
  const nextHint = () => setHints((count) => Math.min(count + 1, HINT_COUNT));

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
            onClick={toggleLock}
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
          <LockPanel hints={hints} onHint={nextHint} onClose={closeLock} />
        )}
      </AnimatePresence>
    </>
  );
};

export default ThemeSwitch;
