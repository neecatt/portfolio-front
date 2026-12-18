import {
  createElement,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { ScrollContainerContext } from "../context/ScrollContainerContext";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/";

const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

/**
 * Decodes `text` through random glyphs, left to right. Returns the string to
 * show and a `play` function; with reduced motion `play` does nothing.
 */
export const useScramble = (text: string, duration = 700) => {
  const reduceMotion = useReducedMotion();
  const [scrambled, setScrambled] = useState<string | null>(null);
  const frameRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }, []);

  useEffect(() => stop, [stop]);

  const play = useCallback(() => {
    if (reduceMotion) return;
    stop();
    const chars = Array.from(text);
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const next = chars
        .map((char, index) => {
          if (char === " ") return " ";
          const revealAt = 0.25 + (index / chars.length) * 0.75;
          return progress >= revealAt ? char : randomGlyph();
        })
        .join("");

      if (progress < 1) {
        setScrambled(next);
        frameRef.current = requestAnimationFrame(tick);
      } else {
        setScrambled(null);
        frameRef.current = null;
      }
    };

    frameRef.current = requestAnimationFrame(tick);
  }, [duration, reduceMotion, stop, text]);

  return { display: scrambled ?? text, play };
};

type TScrambleTag = "span" | "p" | "h1" | "h2" | "h3";

type TScrambleTextProps = {
  text: string;
  as?: TScrambleTag;
  className?: string;
  /** mount: once on mount (and when text changes); inView: once when scrolled into view; hover: on pointer enter. */
  trigger?: "mount" | "inView" | "hover";
  delay?: number;
  duration?: number;
};

export const ScrambleText = ({
  text,
  as = "span",
  className,
  trigger = "inView",
  delay = 0,
  duration,
}: TScrambleTextProps) => {
  const { display, play } = useScramble(text, duration);
  const ref = useRef<HTMLElement>(null);
  const root = useContext(ScrollContainerContext);
  const inView = useInView(ref, {
    root: root ?? undefined,
    once: true,
    amount: 0.6,
  });

  const shouldPlay =
    trigger === "mount" || (trigger === "inView" && inView);

  useEffect(() => {
    if (!shouldPlay) return;
    const id = window.setTimeout(play, delay);
    return () => window.clearTimeout(id);
  }, [shouldPlay, play, delay]);

  return createElement(
    as,
    {
      ref,
      className,
      onPointerEnter: trigger === "hover" ? play : undefined,
    },
    <span className="sr-only">{text}</span>,
    <span aria-hidden="true">{display}</span>
  );
};
