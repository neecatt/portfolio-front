import { useRef } from "react";
import { motion, useReducedMotion, useScroll } from "framer-motion";
import { TimelineStep } from "../../components";
import { useCopy } from "../../content/copy";
import { useScrollContainer } from "../../context/ScrollContainerContext";
import { useExperiences } from "../../hooks/usePortfolioData";
import { Reveal, ScrambleText } from "../../motion";
import { TJob } from "../../types/job.type";
import "./Experience.css";

/** Mounted only once there is data, so the scroll target exists when measured. */
const Timeline = ({ jobs }: { jobs: TJob[] }) => {
  const scrollRef = useScrollContainer();
  const listRef = useRef<HTMLOListElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    container: scrollRef,
    target: listRef,
    // "end end" is always reachable: the page's bottom padding sits below the list,
    // so the line completes on the last screen instead of stopping short.
    offset: ["start 70%", "end end"],
  });

  return (
    <div className="timeline">
      <div className="timeline-track" aria-hidden="true">
        <motion.div
          className="timeline-fill"
          style={{ scaleY: reduceMotion ? 1 : scrollYProgress }}
        />
      </div>
      <ol ref={listRef} className="timeline-list">
        {jobs.map((job) => (
          <TimelineStep
            key={job.id ?? `${job.companyName}-${job.jobTitle}`}
            job={job}
            progress={scrollYProgress}
          />
        ))}
      </ol>
    </div>
  );
};

const Experience = () => {
  const copy = useCopy();
  const experiences = useExperiences();

  return (
    <div className="page page-narrow">
      <Reveal className="page-head">
        <p className="section-eyebrow">03 — Experience</p>
        <h1 className="page-title">
          <ScrambleText text={copy.site.pages.experience.title} trigger="mount" duration={800} />
        </h1>
        <p className="section-lede">{copy.site.pages.experience.lede}</p>
      </Reveal>

      {experiences.loading && (
        <div className="skeleton-list" role="status">
          {[0, 1, 2].map((item) => (
            <span key={item} className="skeleton timeline-skeleton" />
          ))}
          <span className="sr-only">Loading experience</span>
        </div>
      )}
      {experiences.error && (
        <p className="section-error">
          {experiences.error} Please check your connection and try again.
        </p>
      )}
      {!experiences.loading && !experiences.error && experiences.data.length === 0 && (
        <p className="section-empty">No experience data available.</p>
      )}

      {experiences.data.length > 0 && <Timeline jobs={experiences.data} />}
    </div>
  );
};

export default Experience;
