import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { site } from "../content/site";
import { markIntroSeen } from "../context/IntroContext";
import { EASE_OUT, ScrambleText } from "../motion";

type TStartScreenProps = {
  onDone: () => void;
};

const INTRO_MS = 1900;

const EDGES = [
  { className: "intro-edge intro-edge-top", axis: "x", delay: 0 },
  { className: "intro-edge intro-edge-right", axis: "y", delay: 0.15 },
  { className: "intro-edge intro-edge-bottom", axis: "x", delay: 0.3 },
  { className: "intro-edge intro-edge-left", axis: "y", delay: 0.45 },
] as const;

/**
 * Short intro: the frame draws itself while the name decodes, then the
 * overlay fades to reveal the site. Any key or click skips it. App only
 * mounts this once per session and never with reduced motion.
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
      transition={{ duration: 0.6, ease: EASE_OUT }}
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
        <ScrambleText
          text={site.name}
          trigger="mount"
          duration={1000}
          className="intro-name"
        />
        <motion.span
          className="intro-sub"
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.7, ease: EASE_OUT }}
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
