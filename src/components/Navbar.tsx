import React, { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@chakra-ui/react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useResume } from "../context/ResumeContext";
import { s3Service } from "../services/aws.service";
import { apiService } from "../services/api.service";
import { useCopy } from "../content/copy";
import { EASE_OUT, useMediaQuery, useScramble } from "../motion";
import Socials from "./Socials";

type TNavItem = {
  to: string;
  label: string;
  isActive: (pathname: string) => boolean;
};

const NAV_ITEMS: TNavItem[] = [
  { to: "/", label: "Home", isActive: (p) => p === "/" || p === "/home" },
  { to: "/projects", label: "Projects", isActive: (p) => p.startsWith("/projects") },
  { to: "/experience", label: "Experience", isActive: (p) => p === "/experience" },
  { to: "/education", label: "Education", isActive: (p) => p === "/education" },
];

const NavItem = ({ item, active }: { item: TNavItem; active: boolean }) => {
  const { display, play } = useScramble(item.label, 450);
  return (
    <Link
      to={item.to}
      className={`nav-link${active ? " nav-link-active" : ""}`}
      aria-current={active ? "page" : undefined}
      onPointerEnter={play}
      onFocus={play}
    >
      <span className="sr-only">{item.label}</span>
      <span aria-hidden="true">{display}</span>
      {active && (
        <motion.span
          layoutId="nav-underline"
          className="nav-underline"
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
        />
      )}
    </Link>
  );
};

const PHONE_QUERY = "(max-width: 767px)";

const formatTime = (date: Date) =>
  date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const MenuClock = () => {
  const { clockLabel } = useCopy();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span>
      {clockLabel} {formatTime(now)}
    </span>
  );
};

type TMobileMenuProps = {
  pathname: string;
  resumeUrl: string | undefined;
  isDownloading: boolean;
  onResume: (event: React.MouseEvent) => void;
  onClose: () => void;
};

/**
 * Phones get the nav as a full-frame menu: big numbered links rising out of
 * masks, the résumé, socials and the local clock. Escape closes it; following
 * a link closes it by changing the route.
 */
const MobileMenu = ({ pathname, resumeUrl, isDownloading, onResume, onClose }: TMobileMenuProps) => {
  const reduceMotion = Boolean(useReducedMotion());
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    firstLinkRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const sheet = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { clipPath: "inset(0 0 100% 0)" },
        animate: { clipPath: "inset(0 0 0% 0)" },
        exit: { clipPath: "inset(0 0 100% 0)", transition: { duration: 0.5, delay: 0.15, ease: [0.76, 0, 0.24, 1] } },
      };

  return (
    <motion.div
      id="mobile-menu"
      className="mobile-menu"
      {...sheet}
      transition={{ duration: reduceMotion ? 0.2 : 0.6, ease: [0.76, 0, 0.24, 1] }}
    >
      <ol className="mobile-menu-list">
        {NAV_ITEMS.map((item, index) => {
          const active = item.isActive(pathname);
          return (
            <li key={item.to}>
              <Link
                ref={index === 0 ? firstLinkRef : undefined}
                to={item.to}
                className={`mobile-menu-link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={active ? onClose : undefined}
              >
                <span className="mobile-menu-index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="mobile-menu-mask">
                  <motion.span
                    className="mobile-menu-label"
                    initial={{ y: reduceMotion ? "0%" : "110%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: reduceMotion ? "0%" : "-110%", transition: { duration: 0.3, ease: EASE_OUT } }}
                    transition={{ duration: 0.7, delay: reduceMotion ? 0 : 0.25 + index * 0.07, ease: EASE_OUT }}
                  >
                    {item.label}
                  </motion.span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <motion.div
        className="mobile-menu-foot"
        initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, transition: { duration: 0.2 } }}
        transition={{ duration: 0.6, delay: reduceMotion ? 0 : 0.55, ease: EASE_OUT }}
      >
        <a className="mobile-menu-resume" href={resumeUrl} onClick={onResume} aria-busy={isDownloading}>
          {isDownloading ? "Loading…" : "Download résumé"}
          <span aria-hidden="true">↓</span>
        </a>
        <div className="mobile-menu-meta">
          <Socials variant="inline" size={20} />
          <MenuClock />
        </div>
      </motion.div>
    </motion.div>
  );
};

const Navbar: React.FC = () => {
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const { resumeUrl } = useResume();
  const toast = useToast();
  const { pathname } = useLocation();
  const phone = useMediaQuery(PHONE_QUERY);
  // The menu remembers the page it opened on, so any navigation closes it.
  const [menuOpenedOn, setMenuOpenedOn] = useState<string | null>(null);
  const menuOpen = phone && menuOpenedOn === pathname;
  const toggleRef = useRef<HTMLButtonElement>(null);

  const closeMenu = useCallback(() => {
    setMenuOpenedOn(null);
    toggleRef.current?.focus({ preventScroll: true });
  }, []);

  const handleResumeDownload = async (e: React.MouseEvent) => {
    e.preventDefault();

    if (isDownloading) return;

    try {
      setIsDownloading(true);

      const response = await apiService.getResumeUrl("1");
      const resumeKey = response.link;

      const signedUrl = await s3Service.getSignedUrl(resumeKey);

      const link = document.createElement("a");
      link.href = signedUrl;
      link.download = "resume.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Download started",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error("Error downloading resume:", error);
      toast({
        title: "Download failed",
        description: "Please try again later",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <>
      <nav className={`navbar-shell${menuOpen ? " is-menu-open" : ""}`} aria-label="Main">
        {NAV_ITEMS.map((item) => (
          <NavItem key={item.to} item={item} active={item.isActive(pathname)} />
        ))}
        <a
          className="nav-resume"
          href={resumeUrl}
          onClick={handleResumeDownload}
          aria-busy={isDownloading}
        >
          <span className="nav-resume-label">{isDownloading ? "Loading" : "Résumé"}</span>
          <span className="nav-resume-icon" aria-hidden="true">
            <svg viewBox="0 0 12 12" width="11" height="11">
              <path d="M6 1.5v7M2.75 5.5 6 8.75 9.25 5.5M2 10.75h8" fill="none" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </span>
        </a>
        <button
          ref={toggleRef}
          type="button"
          className="nav-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => (menuOpen ? closeMenu() : setMenuOpenedOn(pathname))}
        >
          <span className="nav-menu-word">{menuOpen ? "Close" : "Menu"}</span>
          <span className="nav-menu-icon" aria-hidden="true" />
        </button>
      </nav>
      <AnimatePresence>
        {menuOpen && (
          <MobileMenu
            key="menu"
            pathname={pathname}
            resumeUrl={resumeUrl}
            isDownloading={isDownloading}
            onResume={handleResumeDownload}
            onClose={closeMenu}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
