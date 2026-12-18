import { ReactNode, useContext } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ScrollContainerContext } from "../context/ScrollContainerContext";

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

type TRevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Distance to rise from, in px. */
  y?: number;
  /** Share of the element that must be visible before it reveals. */
  amount?: number;
};

/**
 * Fades and lifts its children in once they scroll into the frame.
 * Note: the transform makes this a containing block, so don't put
 * `position: fixed` elements inside it.
 */
export const Reveal = ({
  children,
  className,
  delay = 0,
  y = 24,
  amount = 0.15,
}: TRevealProps) => {
  const root = useContext(ScrollContainerContext);
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduceMotion ? 0 : y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ root: root ?? undefined, once: true, amount }}
      transition={{
        duration: reduceMotion ? 0.01 : 0.8,
        delay: reduceMotion ? 0 : delay,
        ease: EASE_OUT,
      }}
    >
      {children}
    </motion.div>
  );
};
