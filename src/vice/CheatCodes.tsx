import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTheme } from "../context/ThemeContext";
import { clearWantedLevel, onCheatCodeEntered, showViceBanner } from "./events";

/** The unlock. Hinted at by the locked switch; never written out on the page. */
const UNLOCK = "LEONIDA";
const LONGEST = 10;

/** When the sunset covers the screen, the theme changes underneath it. */
const SWITCH_AT_MS = 1100;
const DONE_AT_MS = 2700;

const isTypingField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** Shown once, on the first unlock: a sunset rises over the site and sets on Vice. */
const UnlockSunset = () => (
  <motion.div
    className="vice-unlock"
    aria-hidden="true"
    initial={{ clipPath: "inset(100% 0 0 0)" }}
    animate={{
      clipPath: ["inset(100% 0 0 0)", "inset(0% 0 0 0)", "inset(0% 0 0 0)", "inset(0% 0 100% 0)"],
    }}
    transition={{ duration: DONE_AT_MS / 1000, times: [0, 0.3, 0.72, 1], ease: [0.65, 0, 0.35, 1] }}
  >
    <motion.div
      className="vice-unlock-copy"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: [0, 1, 1, 0], y: [24, 0, 0, -16] }}
      transition={{ duration: DONE_AT_MS / 1000, times: [0.18, 0.34, 0.68, 0.82] }}
    >
      <span className="vice-banner-kicker">Cheat activated</span>
      <span className="vice-unlock-title">Welcome to</span>
      <span className="vice-unlock-script">Leonida</span>
    </motion.div>
  </motion.div>
);

/**
 * Listens for cheat codes typed anywhere (not in form fields or the admin).
 * LEONIDA unlocks the Vice theme; a few classics answer with a banner.
 */
const CheatCodes = () => {
  const { pathname } = useLocation();
  const { theme, setTheme, viceUnlocked, unlockVice } = useTheme();
  const reduceMotion = useReducedMotion();
  const [celebrating, setCelebrating] = useState(false);
  const typed = useRef("");
  // Read through a ref: setTheme changes identity as the theme flips, which
  // must not restart the unlock sequence.
  const setThemeRef = useRef(setTheme);
  useEffect(() => {
    setThemeRef.current = setTheme;
  }, [setTheme]);

  const enterVice = useCallback(() => {
    if (!viceUnlocked) {
      if (reduceMotion) {
        unlockVice(true);
        showViceBanner({ kicker: "Cheat activated", title: "Welcome to Leonida" });
        return;
      }
      unlockVice();
      setCelebrating(true);
      return;
    }
    if (theme === "vice") {
      showViceBanner({ kicker: "Cheat activated", title: "Already here", note: "Sit back. The sunset's on us." });
      return;
    }
    setTheme("vice", { x: window.innerWidth / 2, y: window.innerHeight / 2 });
    showViceBanner({ kicker: "Cheat activated", title: "Welcome back" });
  }, [viceUnlocked, unlockVice, reduceMotion, setTheme, theme]);

  // The theme can only switch once the unlock has rendered, so it waits for
  // the sunset to cover the screen.
  useEffect(() => {
    if (!celebrating) return;
    const switchTimer = window.setTimeout(() => setThemeRef.current("vice"), SWITCH_AT_MS);
    const doneTimer = window.setTimeout(() => setCelebrating(false), DONE_AT_MS);
    return () => {
      window.clearTimeout(switchTimer);
      window.clearTimeout(doneTimer);
    };
  }, [celebrating]);

  /** Runs a cheat if the letters so far end with one; returns whether one ran. */
  const tryCheat = useCallback(
    (code: string): boolean => {
      if (code.endsWith(UNLOCK)) {
        typed.current = "";
        enterVice();
      } else if (code.endsWith("VICECITY")) {
        typed.current = "";
        showViceBanner(
          viceUnlocked
            ? { kicker: "Cheat activated", title: "Vice City, 1986", note: "Nice try. The city moved on, and so did we." }
            : { kicker: "Cheat denied", title: "Wrong decade", note: "That city moved. Try the state it's in now." }
        );
      } else if (code.endsWith("HESOYAM")) {
        typed.current = "";
        showViceBanner({
          kicker: "Cheat activated",
          title: "+$250,000",
          note: "Health, armour and morale restored. Money sold separately.",
        });
      } else if (code.endsWith("AEZAKMI")) {
        typed.current = "";
        clearWantedLevel();
        showViceBanner({ kicker: "Cheat activated", title: "Never wanted", note: "Stars cleared. Act natural." });
      } else {
        return false;
      }
      return true;
    },
    [enterVice, viceUnlocked]
  );

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingField(event.target)) return;
      if (!/^[a-z]$/i.test(event.key)) return;
      typed.current = (typed.current + event.key.toUpperCase()).slice(-LONGEST);
      if (tryCheat(typed.current)) typed.current = "";
    };
    window.addEventListener("keydown", onKeyDown);
    const stopEntries = onCheatCodeEntered((code) => {
      tryCheat(code.toUpperCase().replace(/[^A-Z]/g, ""));
    });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      stopEntries();
    };
  }, [pathname, tryCheat]);

  return <AnimatePresence>{celebrating && <UnlockSunset />}</AnimatePresence>;
};

export default CheatCodes;
