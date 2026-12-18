import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { useCopy } from "../../content/copy";
import { useScrollContainer } from "../../context/ScrollContainerContext";
import { useEducation } from "../../hooks/usePortfolioData";
import { EASE_OUT, Reveal, ScrambleText } from "../../motion";
import { TEducation } from "../../types/education.type";
import "./Education.css";

const TAU = Math.PI * 2;
/** Orbit radii in the glyph's viewBox units. */
const RX = 54;
const RY = 17;
/** Where a finished mission's probe rests: front right. */
const LANDED_ANGLE = Math.PI * 0.3;

const monthFormat = new Intl.DateTimeFormat("en", { month: "short", year: "numeric" });

const formatMonth = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : monthFormat.format(date);
};

/** Whole months between two dates, at least one. */
const monthsBetween = (start: string, end: string | null) => {
  const from = new Date(start);
  const to = end ? new Date(end) : new Date();
  const months =
    (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  return Math.max(1, months);
};

const formatDuration = (months: number) => {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `${rest}m`;
  return rest === 0 ? `${years}y` : `${years}y ${rest}m`;
};

type TOrbitProps = {
  current: boolean;
  months: number;
};

/**
 * The school is the planet (bigger for longer studies), you are the probe.
 * Finished: the trail draws a full orbit once and the probe rests. Ongoing:
 * a dashed orbit with the probe still circling, passing behind the planet.
 */
const Orbit = ({ current, months }: TOrbitProps) => {
  const scrollRef = useScrollContainer();
  const reduceMotion = useReducedMotion();
  const moving = current && !reduceMotion;
  const planetRadius = 7 + Math.min(months / 12, 5) * 1.3;

  const angle = useMotionValue(current ? -Math.PI / 2 : LANDED_ANGLE);
  useAnimationFrame((_, delta) => {
    if (moving) angle.set(angle.get() + delta * 0.0007);
  });
  const x = useTransform(angle, (value) => Math.cos(value) * RX);
  const y = useTransform(angle, (value) => Math.sin(value) * RY);
  // Behind the planet (far side, within its width) the probe is hidden.
  const opacity = useTransform(angle, (value) =>
    Math.sin(value) < 0 && Math.abs(Math.cos(value) * RX) < planetRadius + 2 ? 0 : 1
  );

  return (
    <svg className="orbit" viewBox="-72 -40 144 80" aria-hidden="true">
      <g transform="rotate(-12)">
        <ellipse className={`orbit-path${current ? " is-current" : ""}`} rx={RX} ry={RY} />
        {!current && (
          <motion.ellipse
            className="orbit-trail"
            rx={RX}
            ry={RY}
            initial={{ pathLength: reduceMotion ? 1 : 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ root: scrollRef, once: true, amount: 0.8 }}
            transition={{ duration: 1.8, ease: EASE_OUT }}
          />
        )}
        <circle className="orbit-planet" r={planetRadius} />
        <motion.circle className="orbit-probe" r={2.6} cx={x} cy={y} style={{ opacity }} />
      </g>
    </svg>
  );
};

type TMissionProps = {
  education: TEducation;
  index: number;
};

const Mission = ({ education, index }: TMissionProps) => {
  const months = monthsBetween(education.dateStarted, education.dateEnded);
  const start = formatMonth(education.dateStarted);
  const end = education.current || !education.dateEnded ? "Now" : formatMonth(education.dateEnded);
  const lines = education.description
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <li>
      <Reveal className="mission">
      <Orbit current={education.current} months={months} />
      <div className="mission-body">
        <p className="mission-meta mono">
          <span className="mission-index">Mission {String(index + 1).padStart(2, "0")}</span>
          <span>
            {start} → {end}
          </span>
          <span>{formatDuration(months)}</span>
          {education.current && (
            <span className="latest-tag">
              <span className="latest-dot" aria-hidden="true" />
              In orbit
            </span>
          )}
        </p>
        <h2 className="mission-title">{education.title}</h2>
        <p className="mission-school">
          {education.school}
          {education.location && <span className="mission-location"> · {education.location}</span>}
        </p>
        {lines.length > 0 && (
          <ul className="mission-notes">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
      </div>
      </Reveal>
    </li>
  );
};

const Education = () => {
  const copy = useCopy();
  const education = useEducation();

  return (
    <div className="page page-narrow">
      <Reveal className="page-head">
        <p className="section-eyebrow">04 — Education</p>
        <h1 className="page-title">
          <ScrambleText text={copy.site.pages.education.title} trigger="mount" duration={800} />
        </h1>
        <p className="section-lede">{copy.site.pages.education.lede}</p>
      </Reveal>

      {education.loading && (
        <div className="skeleton-list" role="status">
          {[0, 1].map((item) => (
            <span key={item} className="skeleton mission-skeleton" />
          ))}
          <span className="sr-only">Loading education</span>
        </div>
      )}

      {education.error && (
        <p className="section-error">
          {education.error} Please check your connection and try again.
        </p>
      )}

      {!education.loading && !education.error && education.data.length === 0 && (
        <p className="section-empty">No education details yet.</p>
      )}

      {education.data.length > 0 && (
        <ol className="missions">
          {education.data.map((item, index) => (
            <Mission key={item.id ?? `${item.school}-${item.title}`} education={item} index={index} />
          ))}
        </ol>
      )}
    </div>
  );
};

export default Education;
