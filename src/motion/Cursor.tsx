import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { useLocation } from "react-router-dom";
import { useFinePointer } from "./useMediaQuery";

const INTERACTIVE =
  "a, button, [role='button'], input, textarea, select, label, [data-cursor='hover']";

const CursorFollower = () => {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const ringX = useSpring(x, { stiffness: 350, damping: 32, mass: 0.6 });
  const ringY = useSpring(y, { stiffness: 350, damping: 32, mass: 0.6 });
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);
  const hoveringRef = useRef(false);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x.set(event.clientX);
      y.set(event.clientY);
      setVisible(true);
      const target = event.target instanceof Element ? event.target : null;
      const isInteractive = Boolean(target?.closest(INTERACTIVE));
      if (isInteractive !== hoveringRef.current) {
        hoveringRef.current = isInteractive;
        setHovering(isInteractive);
      }
    };
    const onLeave = () => setVisible(false);
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);

    // The dot and ring replace the system pointer while this is mounted.
    document.documentElement.classList.add("has-custom-cursor");
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      document.documentElement.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [x, y]);

  const ringScale = pressed ? 0.8 : hovering ? 1.9 : 1;

  return (
    <div className="cursor" aria-hidden="true">
      <motion.div
        className="cursor-ring"
        style={{ x: ringX, y: ringY }}
        animate={{ scale: ringScale, opacity: visible ? 1 : 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
      />
      <motion.div
        className="cursor-dot"
        style={{ x, y }}
        animate={{ opacity: visible ? 1 : 0, scale: hovering ? 0.6 : 1 }}
        transition={{ duration: 0.15 }}
      />
    </div>
  );
};

/**
 * The site's pointer: an exact dot plus a soft ring that trails it; the
 * system cursor is hidden while it shows. Off on touch screens, with reduced
 * motion, and in the admin, where the system cursor is kept for the forms.
 */
export const Cursor = () => {
  const finePointer = useFinePointer();
  const reduceMotion = useReducedMotion();
  const { pathname } = useLocation();
  if (!finePointer || reduceMotion || pathname.startsWith("/admin")) return null;
  return <CursorFollower />;
};
