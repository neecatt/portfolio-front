import { useContext, useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { site } from "../../../content/site";
import { useCopy } from "../../../content/copy";
import { ScrollContainerContext } from "../../../context/ScrollContainerContext";
import { Reveal } from "../../../motion";
import { TRemote, techName } from "../../../hooks/usePortfolioData";
import { TProject } from "../../../types/project.type";
import { TJob } from "../../../types/job.type";
import SectionHeading from "./SectionHeading";

/** Years since the earliest 4-digit year in any experience date. */
const yearsSinceFirstJob = (jobs: TJob[]): number | null => {
  const years = jobs
    .flatMap((job) => job.date.match(/\b(19|20)\d{2}\b/g) ?? [])
    .map(Number);
  if (years.length === 0) return null;
  return Math.max(1, new Date().getFullYear() - Math.min(...years));
};

const CountUp = ({ value }: { value: number }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const root = useContext(ScrollContainerContext);
  const reduceMotion = useReducedMotion();
  const inView = useInView(ref, { root: root ?? undefined, once: true, amount: 0.8 });
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduceMotion) {
      setShown(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 1.4,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setShown(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, reduceMotion, value]);

  return <span ref={ref}>{shown}</span>;
};

type TStat = { label: string; value: number | null };

type TAboutProps = {
  projects: TRemote<TProject[]>;
  experiences: TRemote<TJob[]>;
};

const About = ({ projects, experiences }: TAboutProps) => {
  const copy = useCopy();
  const technologies = new Set(
    projects.data.flatMap((project) => project.techStack.map(techName))
  );

  const stats: TStat[] = [
    {
      label: "Years building",
      value: experiences.loading ? null : yearsSinceFirstJob(experiences.data),
    },
    {
      label: "Projects shipped",
      value: projects.loading || projects.error ? null : projects.data.length,
    },
    {
      label: "Technologies used",
      value: projects.loading || projects.error ? null : technologies.size,
    },
  ];

  return (
    <section className="home-section" aria-labelledby="about-title">
      <SectionHeading
        id="about-title"
        index="01"
        label="About"
        title={copy.site.sections.about.title}
        lede={copy.site.sections.about.lede}
      />

      <div className="about-grid">
        {site.focusAreas.map((area, areaIndex) => (
          <Reveal key={area.title} className="focus-card" delay={areaIndex * 0.12}>
            <p className="focus-index mono">0{areaIndex + 1}</p>
            <h3 className="focus-title">{area.title}</h3>
            <ul className="focus-list">
              {area.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>

      <dl className="stats">
        {stats.map((stat, statIndex) => (
          <Reveal key={stat.label} className="stat" delay={statIndex * 0.1}>
            <dt className="stat-label">{stat.label}</dt>
            <dd className="stat-value">
              {stat.value === null ? "—" : <CountUp value={stat.value} />}
            </dd>
          </Reveal>
        ))}
      </dl>
    </section>
  );
};

export default About;
