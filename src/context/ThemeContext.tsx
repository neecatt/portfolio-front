import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router-dom";

export type TTheme = "dark" | "light";

/** Where the change was asked for, in viewport pixels: the new theme grows from there. */
export type TThemeOrigin = { x: number; y: number };

type TThemeContext = {
  /** The theme on screen. The admin is always dark. */
  theme: TTheme;
  /** The visitor's choice, kept between visits. */
  choice: TTheme;
  setTheme: (next: TTheme, origin?: TThemeOrigin) => void;
};

export const THEME_STORAGE_KEY = "theme";

const readStoredTheme = (): TTheme => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
};

/** The View Transitions API, which TypeScript 5.3's DOM types don't include yet. */
type TViewTransition = { ready: Promise<void> };
type TTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => TViewTransition;
};

const ThemeContext = createContext<TThemeContext | null>(null);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  const [choice, setChoice] = useState<TTheme>(readStoredTheme);
  const theme: TTheme = pathname.startsWith("/admin") ? "dark" : choice;

  useLayoutEffect(() => {
    document.documentElement.dataset.scheme = theme;
  }, [theme]);

  const setTheme = useCallback(
    (next: TTheme, origin?: TThemeOrigin) => {
      if (next === choice) return;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Storage can be blocked (private mode); the choice still lasts this visit.
      }

      const transitionDocument = document as TTransitionDocument;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!origin || reduceMotion || !transitionDocument.startViewTransition) {
        setChoice(next);
        return;
      }

      // Snapshot the old theme, switch underneath, then reveal the new one in
      // a circle that grows from the switch.
      const transition = transitionDocument.startViewTransition(() => {
        flushSync(() => setChoice(next));
      });
      transition.ready
        .then(() => {
          const radius = Math.hypot(
            Math.max(origin.x, window.innerWidth - origin.x),
            Math.max(origin.y, window.innerHeight - origin.y)
          );
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${origin.x}px ${origin.y}px)`,
                `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
              ],
            },
            {
              duration: 800,
              easing: "cubic-bezier(0.65, 0, 0.35, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {
          // The transition was skipped; the theme has already changed.
        });
    },
    [choice]
  );

  const value = useMemo(() => ({ theme, choice, setTheme }), [theme, choice, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): TThemeContext => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
};
