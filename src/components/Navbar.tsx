import React, { useState } from "react";
import { useToast } from "@chakra-ui/react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { useResume } from "../context/ResumeContext";
import { s3Service } from "../services/aws.service";
import { apiService } from "../services/api.service";
import { useScramble } from "../motion";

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

const Navbar: React.FC = () => {
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const { resumeUrl } = useResume();
  const toast = useToast();
  const { pathname } = useLocation();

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
    <nav className="navbar-shell" aria-label="Main">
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
    </nav>
  );
};

export default Navbar;
