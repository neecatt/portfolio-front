import { useState } from "react";
import { site } from "../../../content/site";
import { useSmoothScroll } from "../../../context/SmoothScrollContext";
import { Reveal, ScrambleText, useScramble } from "../../../motion";
import SectionHeading from "./SectionHeading";

const EmailLink = ({ email }: { email: string }) => {
  const { display, play } = useScramble(email, 600);
  return (
    <a
      className="contact-email"
      href={`mailto:${email}`}
      onPointerEnter={play}
      onFocus={play}
    >
      <span className="sr-only">{email}</span>
      <span aria-hidden="true">{display}</span>
    </a>
  );
};

/** Hover or focus decodes the label into a nod to the Endurance. */
const BackToTop = ({ onClick }: { onClick: () => void }) => {
  const [engaged, setEngaged] = useState(false);
  const label = engaged ? "Return to Endurance ↑" : "Back to top ↑";
  return (
    <button
      type="button"
      className="footer-top draw-link"
      aria-label="Back to top"
      onClick={onClick}
      onPointerEnter={() => setEngaged(true)}
      onPointerLeave={() => setEngaged(false)}
      onFocus={() => setEngaged(true)}
      onBlur={() => setEngaged(false)}
    >
      <ScrambleText key={label} text={label} trigger="mount" duration={450} />
    </button>
  );
};

const Contact = () => {
  const smoothScroll = useSmoothScroll();
  const year = new Date().getFullYear();

  const backToTop = () => smoothScroll.scrollTo(0);

  return (
    <section id="contact" className="home-section contact" aria-labelledby="contact-title">
      <SectionHeading
        id="contact-title"
        index="05"
        label="Contact"
        title={site.sections.contact.title}
        lede={site.sections.contact.lede}
      />

      <Reveal className="contact-body">
        {site.contactEmail && <EmailLink email={site.contactEmail} />}
        <ul className="contact-links">
          {site.socials.map((social) => (
            <li key={social.kind}>
              <a
                className="contact-link draw-link"
                href={social.href}
                target="_blank"
                rel="noreferrer"
              >
                {social.label} <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
        {site.sections.contact.aside && (
          <p className="contact-aside">
            <span className="contact-aside-label mono" aria-hidden="true">
              P.S.
            </span>
            {site.sections.contact.aside}
          </p>
        )}
      </Reveal>

      <footer className="site-footer mono">
        <span>
          © {year} {site.name}
        </span>
        <span>Built on Earth. For now.</span>
        <BackToTop onClick={backToTop} />
      </footer>
    </section>
  );
};

export default Contact;
