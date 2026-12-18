import { createContext, useContext } from "react";

/** True once the start screen has finished (or was skipped), so pages can start their entrance. */
export const IntroContext = createContext<boolean>(true);

export const useIntroDone = (): boolean => useContext(IntroContext);

const INTRO_KEY = "portfolio-intro-seen";

export const shouldPlayIntro = (): boolean => {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return window.sessionStorage.getItem(INTRO_KEY) !== "1";
  } catch {
    return true;
  }
};

export const markIntroSeen = (): void => {
  try {
    window.sessionStorage.setItem(INTRO_KEY, "1");
  } catch {
    // Storage can be blocked (private mode); the intro just plays again.
  }
};
