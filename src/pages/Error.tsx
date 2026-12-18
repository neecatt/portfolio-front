import { MouseEvent, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Tesseract from "../components/Tesseract";
import { useWormhole } from "../context/WormholeContext";
import { Reveal, ScrambleText } from "../motion";
import "./Error.css";

const Error = () => {
  const travel = useWormhole();
  const [leaving, setLeaving] = useState(false);

  const goHome = (event: MouseEvent<HTMLAnchorElement>) => {
    // Let new-tab and other modified clicks behave like a normal link.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    // Keyboard activation has no pointer position: start from the button.
    const rect = event.currentTarget.getBoundingClientRect();
    const fromPointer = event.detail > 0;
    setLeaving(true);
    travel("/", {
      x: fromPointer ? event.clientX : rect.left + rect.width / 2,
      y: fromPointer ? event.clientY : rect.top + rect.height / 2,
    });
  };

  return (
    <div className="page lost">
      <Reveal className="lost-copy">
        <p className="section-eyebrow">404 — Off course</p>
        <h1 className="page-title">
          <ScrambleText text="Lost in the tesseract" trigger="mount" duration={900} />
        </h1>
        <p className="section-lede">
          This page doesn&apos;t exist in any of the five dimensions we checked. Somewhere
          behind the bookshelf, there&apos;s always a way back.
        </p>
        <Link to="/" className="lost-cta" onClick={goHome}>
          Back to Earth <span aria-hidden="true">→</span>
        </Link>
      </Reveal>
      <motion.div
        className="tesseract-wrap"
        animate={leaving ? { scale: 0.15, rotate: 75, opacity: 0 } : { scale: 1, rotate: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.7, 0, 0.84, 0] }}
      >
        <Tesseract />
      </motion.div>
    </div>
  );
};

export default Error;
