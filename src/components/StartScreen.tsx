import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { site } from "../content/site";
import { markIntroSeen } from "../context/IntroContext";
import { EASE_OUT } from "../motion";

type TStartScreenProps = {
  onDone: () => void;
};

/** The original fade: "Portfolio" goes first, then the name, then the overlay. */
const SUB_FADE = { delay: 1.3, duration: 1 };
const NAME_FADE = { delay: 1.6, duration: 0.9 };
const INTRO_MS = 2500;

const EDGES = [
  { className: "intro-edge intro-edge-top", axis: "x", delay: 0 },
  { className: "intro-edge intro-edge-right", axis: "y", delay: 0.15 },
  { className: "intro-edge intro-edge-bottom", axis: "x", delay: 0.3 },
  { className: "intro-edge intro-edge-left", axis: "y", delay: 0.45 },
] as const;

/**
 * Short intro: the frame draws itself while the name and "Portfolio" fade
 * away one after the other, then the overlay fades to reveal the site. Any
 * key or click skips it. App only mounts this once per session and never
 * with reduced motion.
 */
const StartScreen = ({ onDone }: TStartScreenProps) => {
  const [leaving, setLeaving] = useState(false);
  const finish = useCallback(() => setLeaving(true), []);

  useEffect(() => {
    const id = window.setTimeout(finish, INTRO_MS);
    window.addEventListener("keydown", finish);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", finish);
    };
  }, [finish]);

  return (
    <motion.div
      className="intro"
      aria-hidden="true"
      onClick={finish}
      initial={{ opacity: 1 }}
      animate={{ opacity: leaving ? 0 : 1 }}
      transition={{ duration: 0.4, ease: EASE_OUT }}
      onAnimationComplete={() => {
        if (!leaving) return;
        markIntroSeen();
        onDone();
      }}
    >
      {EDGES.map((edge) => (
        <motion.span
          key={edge.className}
          className={edge.className}
          initial={edge.axis === "x" ? { scaleX: 0 } : { scaleY: 0 }}
          animate={edge.axis === "x" ? { scaleX: 1 } : { scaleY: 1 }}
          transition={{ duration: 0.9, delay: edge.delay, ease: EASE_OUT }}
        />
      ))}
      <div className="intro-title">
        <motion.span
          className="intro-name"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ ...NAME_FADE, ease: "easeInOut" }}
        >
          {site.name}
        </motion.span>
        <motion.span
          className="intro-sub"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ ...SUB_FADE, ease: "easeInOut" }}
        >
          Portfolio
        </motion.span>
      </div>
      <motion.span
        className="intro-hint"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        Click or press any key to skip
      </motion.span>
    </motion.div>
  );
};

export default StartScreen;
