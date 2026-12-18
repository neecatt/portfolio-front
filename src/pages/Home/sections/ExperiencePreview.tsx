import { Link } from "react-router-dom";
import { useCopy } from "../../../content/copy";
import { Reveal } from "../../../motion";
import { TRemote } from "../../../hooks/usePortfolioData";
import { TJob } from "../../../types/job.type";
import SectionHeading from "./SectionHeading";

const MAX_ROWS = 3;

type TExperiencePreviewProps = {
  experiences: TRemote<TJob[]>;
};

const ExperiencePreview = ({ experiences }: TExperiencePreviewProps) => {
  const copy = useCopy();
  const rows = experiences.data.slice(0, MAX_ROWS);

  return (
    <section className="home-section" aria-labelledby="experience-title">
      <SectionHeading
        id="experience-title"
        index="04"
        label="Experience"
        title={copy.site.sections.experience.title}
        lede={copy.site.sections.experience.lede}
        action={
          <Link to="/experience" className="section-link draw-link">
            Full timeline →
          </Link>
        }
      />

      {experiences.loading && (
        <div className="skeleton-list" role="status">
          {[0, 1, 2].map((item) => (
            <span key={item} className="skeleton skeleton-row" />
          ))}
          <span className="sr-only">Loading experience</span>
        </div>
      )}
      {experiences.error && <p className="section-error">{experiences.error}</p>}
      {!experiences.loading && !experiences.error && rows.length === 0 && (
        <p className="section-empty">No experience listed yet.</p>
      )}

      {rows.length > 0 && (
        <ol className="job-list">
          {rows.map((job, index) => (
            <li key={job.id ?? `${job.companyName}-${job.jobTitle}`}>
              <Reveal className="job-row" delay={index * 0.08}>
                <span className="job-date mono">{job.date}</span>
                <span className="job-main">
                  <span className="job-title">{job.jobTitle}</span>
                  <span className="job-company">@{job.companyName}</span>
                </span>
                {job.latest && (
                  <span className="latest-tag mono">
                    <span className="latest-dot" aria-hidden="true" />
                    Now
                  </span>
                )}
              </Reveal>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

export default ExperiencePreview;
