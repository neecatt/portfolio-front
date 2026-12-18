import { ReactNode, RefObject, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { motion, useReducedMotion, useScroll } from "framer-motion";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { ScrollContainerContext } from "../context/ScrollContainerContext";
import {
  SmoothScrollContext,
  TSmoothScroll,
} from "../context/SmoothScrollContext";
import { EASE_OUT } from "../motion";
import { useCopy } from "../content/copy";
import { useTheme } from "../context/ThemeContext";
import ViceBackdrop from "../vice/ViceBackdrop";
import { MAX_STARS, useWantedLevel } from "../vice/useWantedLevel";

type TFrameProps = {
  navbar: ReactNode;
  children: ReactNode;
};

const sectionLabel = (pathname: string): string => {
  if (pathname === "/" || pathname === "/home") return "01 / Home";
  if (pathname === "/projects") return "02 / Projects";
  if (pathname.startsWith("/projects/")) return "02 / Project";
  if (pathname === "/experience") return "03 / Experience";
  if (pathname === "/education") return "04 / Education";
  if (pathname.startsWith("/admin")) return "— / Admin";
  return "404 / Lost";
};

const formatTime = (date: Date) =>
  date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const LocalClock = ({ label }: { label: string }) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="frame-hud frame-hud-bl" aria-hidden="true">
      {label} {formatTime(now)}
    </div>
  );
};

/** A teal sweep along the top edge each time the route changes. */
const RouteSweep = ({ pathname }: { pathname: string }) => {
  const reduceMotion = useReducedMotion();
  const [initialPath] = useState(pathname);
  const hasNavigated = useRef(false);
  if (pathname !== initialPath) hasNavigated.current = true;
  if (reduceMotion || !hasNavigated.current) return null;
  return (
    <motion.div
      key={pathname}
      className="route-sweep"
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 1 }}
      animate={{ scaleX: 1, opacity: 0 }}
      transition={{
        scaleX: { duration: 0.7, ease: EASE_OUT },
        opacity: { duration: 0.4, delay: 0.55 },
      }}
    />
  );
};

/** Slow start, slow finish: for jumps between sections. */
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/**
 * Inertia scrolling for the frame with Lenis: every frame the scroll position
 * eases toward where the wheel sent it. Native scroll events still fire, so
 * framer-motion's useScroll and whileInView work unchanged. Touch keeps the
 * browser's own momentum. Off with reduced motion and in the admin.
 */
const useLenis = (
  wrapperRef: RefObject<HTMLDivElement>,
  contentRef: RefObject<HTMLDivElement>,
  enabled: boolean
) => {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    if (!enabled || !wrapper || !content) return;

    const lenis = new Lenis({
      wrapper,
      content,
      lerp: 0.085,
      smoothWheel: true,
      autoRaf: true,
    });
    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [wrapperRef, contentRef, enabled]);

  return lenisRef;
};

/**
 * The thin bordered frame around the site. It is the page's only scroll area;
 * children reach it through ScrollContainerContext and SmoothScrollContext.
 */
const Frame = ({ navbar, children }: TFrameProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const { theme } = useTheme();
  const { clockLabel } = useCopy();
  const vice = theme === "vice";
  const stars = useWantedLevel(pathname, vice);
  const reduceMotion = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ container: scrollRef });
  const lenisRef = useLenis(
    scrollRef,
    contentRef,
    !reduceMotion && !pathname.startsWith("/admin")
  );

  const smoothScroll = useMemo<TSmoothScroll>(
    () => ({
      scrollTo: (target, { immediate = false } = {}) => {
        const lenis = lenisRef.current;
        if (lenis) {
          lenis.scrollTo(target, {
            immediate,
            duration: 1.4,
            easing: easeInOutCubic,
            force: true,
          });
          return;
        }
        const wrapper = scrollRef.current;
        if (!wrapper) return;
        const top =
          typeof target === "number"
            ? target
            : target.getBoundingClientRect().top -
              wrapper.getBoundingClientRect().top +
              wrapper.scrollTop;
        wrapper.scrollTo({
          top,
          behavior: immediate || reduceMotion ? "auto" : "smooth",
        });
      },
    }),
    [lenisRef, reduceMotion]
  );

  return (
    <ScrollContainerContext.Provider value={scrollRef}>
      <SmoothScrollContext.Provider value={smoothScroll}>
        <div className="frame animate__animated animate__fadeIn">
          {vice && <ViceBackdrop />}
          {navbar}
          <div ref={scrollRef} className="frame-scroll">
            <div ref={contentRef}>{children}</div>
          </div>
          <div className="frame-progress" aria-hidden="true">
            <motion.div
              className="frame-progress-bar"
              style={{ scaleY: scrollYProgress }}
            />
          </div>
          <RouteSweep pathname={pathname} />
          <div className="frame-hud frame-hud-tl" aria-hidden="true">
            {sectionLabel(pathname)}
            {vice && (
              <span className="hud-stars">
                {"★".repeat(stars)}
                <span className="hud-stars-empty">{"★".repeat(MAX_STARS - stars)}</span>
              </span>
            )}
          </div>
          <LocalClock label={clockLabel} />
        </div>
      </SmoothScrollContext.Provider>
    </ScrollContainerContext.Provider>
  );
};

export default Frame;
