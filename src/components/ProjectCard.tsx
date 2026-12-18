import { PointerEvent, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { FaGithub } from "react-icons/fa";
import { FiArrowUpRight } from "react-icons/fi";
import { TProject } from "../types/project.type";
import { categoryName, isAiProject, techName } from "../hooks/usePortfolioData";
import { useFinePointer } from "../motion";
import ProjectArt from "./ProjectArt";

interface IProjectCardProps {
  project: TProject;
}

const MAX_TILT = 6;

const ProjectCard = ({ project }: IProjectCardProps) => {
  const cardRef = useRef<HTMLElement>(null);
  const finePointer = useFinePointer();
  const reduceMotion = useReducedMotion();
  const interactive = finePointer && !reduceMotion;

  const rotateX = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 200, damping: 20 });

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const card = cardRef.current;
    if (!card || !interactive) return;
    const rect = card.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    card.style.setProperty("--spot-x", `${px * 100}%`);
    card.style.setProperty("--spot-y", `${py * 100}%`);
    rotateY.set((px - 0.5) * 2 * MAX_TILT);
    rotateX.set(-(py - 0.5) * 2 * MAX_TILT);
  };

  const handlePointerLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  const category = isAiProject(project) ? "AI & ML" : categoryName(project.category);

  return (
    <motion.article
      ref={cardRef}
      className="project-card"
      style={interactive ? { rotateX, rotateY, transformPerspective: 900 } : undefined}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="project-card-media">
        {project.thumbnailUrl ? (
          <img
            src={project.thumbnailUrl}
            alt={`Screenshot of ${project.title}`}
            loading="lazy"
            width={640}
            height={400}
          />
        ) : (
          <ProjectArt seed={String(project.id ?? project.title)} className="project-card-art" />
        )}
        {project.featured && <span className="project-card-featured mono">Featured</span>}
      </div>

      <div className="project-card-body">
        <p className="project-card-category mono">{category}</p>
        <h3 className="project-card-title">{project.title}</h3>
        <p className="project-card-description">{project.description}</p>

        {project.techStack.length > 0 && (
          <ul className="project-card-tags" aria-label="Tech stack">
            {project.techStack.map((tech) => (
              <li key={techName(tech)} className="project-card-tag">
                {techName(tech)}
              </li>
            ))}
          </ul>
        )}

        {(project.githubLink || project.websiteLink) && (
          <div className="project-card-links">
            {project.githubLink && (
              <a
                href={project.githubLink}
                target="_blank"
                rel="noreferrer"
                aria-label={`${project.title} source code on GitHub`}
              >
                <FaGithub aria-hidden="true" /> Code
              </a>
            )}
            {project.websiteLink && (
              <a
                href={project.websiteLink}
                target="_blank"
                rel="noreferrer"
                aria-label={`Visit ${project.title}`}
              >
                <FiArrowUpRight aria-hidden="true" /> Live
              </a>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
};

export default ProjectCard;
