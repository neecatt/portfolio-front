import { useContext, useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { TJob } from "../types/job.type";
import { ScrollContainerContext } from "../context/ScrollContainerContext";
import { EASE_OUT } from "../motion";

interface ITimelineProps {
  job: TJob;
}

/** One stop on the Experience timeline. Its dot lights up when the drawn line reaches it. */
const TimelineStep = ({ job }: ITimelineProps) => {
  const itemRef = useRef<HTMLLIElement>(null);
  const root = useContext(ScrollContainerContext);
  const reduceMotion = useReducedMotion();
  const reached = useInView(itemRef, {
    root: root ?? undefined,
    once: true,
    margin: "0px 0px -45% 0px",
  });

  return (
    <li ref={itemRef} className={`timeline-item${reached ? " is-reached" : ""}`}>
      <span className="timeline-dot" aria-hidden="true" />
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
