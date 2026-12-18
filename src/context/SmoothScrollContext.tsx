import { createContext, useContext } from "react";

export type TScrollTarget = number | HTMLElement;

export type TSmoothScroll = {
  /**
   * Scrolls the frame to a pixel offset or an element. Glides with smooth
   * scrolling on; jumps with `immediate` or when smooth scrolling is off.
   */
  scrollTo: (target: TScrollTarget, options?: { immediate?: boolean }) => void;
};

export const SmoothScrollContext = createContext<TSmoothScroll | null>(null);

export const useSmoothScroll = (): TSmoothScroll => {
  const value = useContext(SmoothScrollContext);
  if (!value) {
    throw new Error("useSmoothScroll must be used inside <Frame>");
  }
  return value;
};
