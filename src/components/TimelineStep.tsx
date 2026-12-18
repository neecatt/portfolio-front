import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { MotionValue, motion, useMotionValueEvent, useReducedMotion } from "framer-motion";
import { TJob } from "../types/job.type";
import { ScrollContainerContext } from "../context/ScrollContainerContext";
import { EASE_OUT } from "../motion";

interface ITimelineProps {
  job: TJob;
  /** How far the timeline line is drawn, 0–1 over the whole track. */
  progress: MotionValue<number>;
}

/** One stop on the Experience timeline. Its dot lights up when the drawn line reaches it. */
const TimelineStep = ({ job, progress }: ITimelineProps) => {
  const itemRef = useRef<HTMLLIElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const root = useContext(ScrollContainerContext);
  const reduceMotion = useReducedMotion();
  const [lineReached, setLineReached] = useState(false);
  const reached = reduceMotion || lineReached;

  // The dot lights once the drawn line passes its centre, measured against the track.
  const check = useCallback((value: number) => {
    const item = itemRef.current;
    const dot = dotRef.current;
    const track = item?.offsetParent;
    if (!item || !dot || !(track instanceof HTMLElement) || track.offsetHeight === 0) return;
    const dotCentre = item.offsetTop + dot.offsetTop + dot.offsetHeight / 2;
    if (value * track.offsetHeight >= dotCentre) setLineReached(true);
  }, []);

  useMotionValueEvent(progress, "change", (value) => {
    if (!lineReached) check(value);
  });

  useEffect(() => {
    check(progress.get());
  }, [check, progress]);

  return (
    <li ref={itemRef} className={`timeline-item${reached ? " is-reached" : ""}`}>
      <span ref={dotRef} className="timeline-dot" aria-hidden="true" />
      <motion.article
        className="timeline-card"
        initial={{ opacity: 0, x: reduceMotion ? 0 : -24 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ root: root ?? undefined, once: true, amount: 0.25 }}
        transition={{ duration: reduceMotion ? 0.01 : 0.7, ease: EASE_OUT }}
      >
        <header className="timeline-meta">
          <time className="mono">{job.date}</time>
          {job.latest && (
            <span className="latest-tag mono">
              <span className="latest-dot" aria-hidden="true" />
              Latest
            </span>
          )}
        </header>
        <h2 className="timeline-role">{job.jobTitle}</h2>
        <p className="timeline-company">@{job.companyName}</p>
        {Array.isArray(job.description) ? (
          <ul className="timeline-points">
            {job.description.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="timeline-points-text">{job.description}</p>
        )}
      </motion.article>
    </li>
  );
};

export default TimelineStep;
