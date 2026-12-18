import { PointerEvent, ReactNode, useState } from "react";
import { Link } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { useCopy } from "../../../content/copy";
import { Reveal, useFinePointer } from "../../../motion";
import ProjectArt from "../../../components/ProjectArt";
import {
  categoryName,
  isAiProject,
  TRemote,
  techName,
} from "../../../hooks/usePortfolioData";
import { TProject } from "../../../types/project.type";
import SectionHeading from "./SectionHeading";

const MAX_ROWS = 4;

const projectKey = (project: TProject) => String(project.id ?? project.title);

const ProjectVisual = ({ project, className }: { project: TProject; className: string }) =>
  project.thumbnailUrl ? (
    <img className={className} src={project.thumbnailUrl} alt="" loading="lazy" />
  ) : (
    <ProjectArt className={className} seed={projectKey(project)} />
  );

type TWorkRowProps = {
  project: TProject;
  index: number;
  showInlineVisual: boolean;
  onHover: (project: TProject | null) => void;
};

const WorkRow = ({ project, index, showInlineVisual, onHover }: TWorkRowProps) => {
  const external = project.websiteLink || project.githubLink;
  const content: ReactNode = (
    <>
      <span className="work-index mono">{String(index + 1).padStart(2, "0")}</span>
      {showInlineVisual && <ProjectVisual project={project} className="work-thumb" />}
      <span className="work-main">
        <span className="work-title">{project.title}</span>
        <span className="work-meta mono">
          {isAiProject(project) ? "AI & ML" : categoryName(project.category)}
          {project.techStack.length > 0 &&
            ` · ${project.techStack.slice(0, 3).map(techName).join(" / ")}`}
        </span>
      </span>
      <span className="work-arrow" aria-hidden="true">
        {external ? "↗" : "→"}
      </span>
    </>
  );

  const handlers = {
    onPointerEnter: () => onHover(project),
    onPointerLeave: () => onHover(null),
  };

  return (
    <Reveal delay={index * 0.08}>
      {external ? (
        <a
          className="work-row"
          href={external}
          target="_blank"
          rel="noreferrer"
          aria-label={`${project.title} (opens in a new tab)`}
          {...handlers}
        >
          {content}
        </a>
      ) : (
        <Link className="work-row" to="/projects" {...handlers}>
          {content}
        </Link>
      )}
    </Reveal>
  );
};

type TSelectedWorkProps = {
  projects: TRemote<TProject[]>;
};

const SelectedWork = ({ projects }: TSelectedWorkProps) => {
  const copy = useCopy();
  const finePointer = useFinePointer();
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState<TProject | null>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const previewX = useSpring(pointerX, { stiffness: 260, damping: 28 });
  const previewY = useSpring(pointerY, { stiffness: 260, damping: 28 });

  const featured = projects.data.filter((project) => project.featured);
  const rows = (featured.length > 0 ? featured : projects.data).slice(0, MAX_ROWS);
  const showPreview = finePointer && !reduceMotion;

  const trackPointer = (event: PointerEvent<HTMLElement>) => {
    pointerX.set(event.clientX);
    pointerY.set(event.clientY);
  };

  return (
    <section className="home-section" aria-labelledby="work-title" onPointerMove={showPreview ? trackPointer : undefined}>
      <SectionHeading
        id="work-title"
        index="03"
        label="Work"
        title={copy.site.sections.work.title}
        lede={copy.site.sections.work.lede}
        action={
          <Link to="/projects" className="section-link draw-link">
            All projects →
          </Link>
        }
      />

      {projects.loading && (
        <div className="skeleton-list" role="status">
          {[0, 1, 2].map((item) => (
            <span key={item} className="skeleton skeleton-row" />
          ))}
          <span className="sr-only">Loading projects</span>
        </div>
      )}
      {projects.error && <p className="section-error">{projects.error}</p>}
      {!projects.loading && !projects.error && rows.length === 0 && (
        <p className="section-empty">No projects yet. Check back soon.</p>
      )}

      {rows.length > 0 && (
        <div className="work-list">
          {rows.map((project, index) => (
            <WorkRow
              key={projectKey(project)}
              project={project}
              index={index}
              showInlineVisual={!finePointer}
              onHover={setHovered}
            />
          ))}
        </div>
      )}

      {showPreview && (
        <motion.div
          className="work-preview"
          aria-hidden="true"
          style={{ x: previewX, y: previewY }}
        >
          <AnimatePresence>
            {hovered && (
              <motion.div
                key={projectKey(hovered)}
                className="work-preview-card"
                initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <ProjectVisual project={hovered} className="work-preview-media" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
};

export default SelectedWork;
