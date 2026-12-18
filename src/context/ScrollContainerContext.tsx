import { createContext, RefObject, useContext } from "react";

/**
 * The bordered frame is the page's only scroll area, so scroll-linked motion
 * (useScroll, whileInView) must use it as its root instead of the window.
 */
export const ScrollContainerContext =
  createContext<RefObject<HTMLDivElement> | null>(null);

export const useScrollContainer = (): RefObject<HTMLDivElement> => {
  const ref = useContext(ScrollContainerContext);
  if (!ref) {
    throw new Error("useScrollContainer must be used inside <Frame>");
  }
  return ref;
};
