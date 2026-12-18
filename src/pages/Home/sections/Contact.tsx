import { site } from "../../../content/site";
import { useSmoothScroll } from "../../../context/SmoothScrollContext";
import { Reveal, useScramble } from "../../../motion";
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
        <button type="button" className="footer-top draw-link" onClick={backToTop}>
          Back to top ↑
        </button>
      </footer>
    </section>
  );
};

export default Contact;
