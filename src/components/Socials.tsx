import { FaLinkedin, FaInstagram, FaGithub } from "react-icons/fa";
import { IconType } from "react-icons";
import { site, TSocialLink } from "../content/site";

const ICONS: Record<TSocialLink["kind"], IconType> = {
  linkedin: FaLinkedin,
  github: FaGithub,
  instagram: FaInstagram,
};

type TSocialsProps = {
  /** "fixed" pins the icons to the bottom right; "inline" lets them flow with the content. */
  variant?: "fixed" | "inline";
  size?: number;
};

const Socials = ({ variant = "fixed", size = 30 }: TSocialsProps) => (
  <nav
    className={`socials${variant === "inline" ? " socials-inline" : ""}`}
    aria-label="Social links"
  >
    {site.socials.map((social) => {
      const Icon = ICONS[social.kind];
      return (
        <a
          key={social.kind}
          className={`social-${social.kind}`}
          href={social.href}
          target="_blank"
          rel="noreferrer"
          aria-label={social.label}
        >
          <Icon color="currentColor" size={size} />
        </a>
      );
    })}
  </nav>
);

export default Socials;
