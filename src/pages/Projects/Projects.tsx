import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ProjectCard } from "../../components";
import { useCopy } from "../../content/copy";
import { featuredFirst, isAiProject, useProjects } from "../../hooks/usePortfolioData";
import { EASE_OUT, Reveal, ScrambleText } from "../../motion";
import { TProject } from "../../types/project.type";
import "./Projects.css";

type TFilter = "all" | "software" | "ai";

const FILTERS: { id: TFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "software", label: "Software" },
  { id: "ai", label: "AI & ML" },
];

const matchesFilter = (project: TProject, filter: TFilter) =>
  filter === "all" || (filter === "ai") === isAiProject(project);

const Projects = () => {
  const copy = useCopy();
  const projects = useProjects();
  const reduceMotion = useReducedMotion();
  const [filter, setFilter] = useState<TFilter>("all");
  const visible = featuredFirst(
    projects.data.filter((project) => matchesFilter(project, filter))
  );

  return (
    <div className="page">
      <Reveal className="page-head">
        <p className="section-eyebrow">02 — Projects</p>
        <h1 className="page-title">
          <ScrambleText text={copy.site.pages.projects.title} trigger="mount" duration={800} />
        </h1>
        <p className="section-lede">{copy.site.pages.projects.lede}</p>
      </Reveal>

      <div className="filter-bar" role="group" aria-label="Filter projects">
        {FILTERS.map((option) => {
          const active = filter === option.id;
          const count = projects.data.filter((project) =>
            matchesFilter(project, option.id)
          ).length;
          return (
            <button
              key={option.id}
              type="button"
              className="filter-chip"
              aria-pressed={active}
              onClick={() => setFilter(option.id)}
            >
              {active && (
                <motion.span
                  layoutId="filter-pill"
                  className="filter-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                />
              )}
              {option.label}
              {!projects.loading && <span className="filter-count">{count}</span>}
            </button>
          );
        })}
      </div>

      {projects.loading && (
        <div className="project-grid" role="status">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <span key={item} className="skeleton project-skeleton" />
          ))}
          <span className="sr-only">Loading projects</span>
        </div>
      )}
      {projects.error && (
        <p className="section-error">
          {projects.error} Please check your connection and try again.
        </p>
      )}
      {!projects.loading && !projects.error && visible.length === 0 && (
        <p className="section-empty">
          {filter === "all"
            ? "No projects yet. Check back soon."
            : "No projects in this category yet."}
        </p>
      )}

      {visible.length > 0 && (
        <motion.ul className="project-grid" layout={!reduceMotion}>
          <AnimatePresence mode="popLayout" initial={!reduceMotion}>
            {visible.map((project, index) => (
              <motion.li
                key={project.id ?? project.title}
                layout={!reduceMotion}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
                transition={{
                  duration: reduceMotion ? 0.01 : 0.5,
                  delay: reduceMotion ? 0 : Math.min(index, 8) * 0.05,
                  ease: EASE_OUT,
                }}
              >
                <ProjectCard project={project} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
};

export default Projects;
