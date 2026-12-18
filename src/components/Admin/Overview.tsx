import { Link } from "react-router-dom";
import { TEducation } from "../../types/education.type";
import { TJob } from "../../types/job.type";
import { TProject } from "../../types/project.type";
import { TResume } from "../../types/resume.type";
import { currentResume } from "./ResumeSection";
import { TCollection } from "./useCollection";
import { ExternalIcon, PlusIcon, SectionHead, TLoad, itemsOf } from "./ui";

export type TAdminTab =
  | "overview"
  | "projects"
  | "experience"
  | "education"
  | "resume"
  | "passkeys";

type TOverviewProps = {
  projects: TCollection<TProject>;
  experiences: TCollection<TJob>;
  education: TCollection<TEducation>;
  resumes: TCollection<TResume>;
  tabHref: (tab: TAdminTab, extra?: string) => string;
};

type TTodo = { text: string; tab: TAdminTab };

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 5) return "Burning the midnight oil";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

const countOf = (load: TLoad<unknown>) =>
  load.status === "ready" ? String(load.items.length) : load.status === "loading" ? "…" : "—";

export const Overview = ({ projects, experiences, education, resumes, tabHref }: TOverviewProps) => {
  const projectList = itemsOf(projects.load);
  const jobs = itemsOf(experiences.load);
  const featured = projectList.filter((project) => project.featured).length;
  const allReady = [projects, experiences, education, resumes].every(
    (collection) => collection.load.status === "ready"
  );
  const failed = [projects, experiences, education, resumes].some(
    (collection) => collection.load.status === "error"
  );

  const todos: TTodo[] = [];
  if (allReady) {
    const noThumb = projectList.filter((project) => !project.thumbnail).length;
    const noTech = projectList.filter((project) => project.techStack.length === 0).length;
    const emptyJobs = jobs.filter(
      (job) => !Array.isArray(job.description) || job.description.every((point) => point.trim() === "")
    ).length;
    if (projectList.length === 0) todos.push({ text: "Add your first project", tab: "projects" });
    if (projectList.length > 0 && featured === 0)
      todos.push({ text: "Star a project or two for the Home page", tab: "projects" });
    if (noThumb > 0) todos.push({ text: `${plural(noThumb, "project")} using generated art instead of a thumbnail`, tab: "projects" });
    if (noTech > 0) todos.push({ text: `${plural(noTech, "project")} with no tech stack`, tab: "projects" });
    if (jobs.length > 0 && !jobs.some((job) => job.latest))
      todos.push({ text: "No role is marked as current", tab: "experience" });
    if (emptyJobs > 0) todos.push({ text: `${plural(emptyJobs, "role")} with nothing under it`, tab: "experience" });
    if (itemsOf(education.load).length === 0) todos.push({ text: "The Education page is empty", tab: "education" });
    if (!currentResume(itemsOf(resumes.load))) todos.push({ text: "No résumé uploaded", tab: "resume" });
  }

  const stats: { label: string; value: string; tab: TAdminTab }[] = [
    { label: "Projects", value: countOf(projects.load), tab: "projects" },
    { label: "Featured", value: projects.load.status === "ready" ? String(featured) : countOf(projects.load), tab: "projects" },
    { label: "Roles", value: countOf(experiences.load), tab: "experience" },
    { label: "Education", value: countOf(education.load), tab: "education" },
  ];

  return (
    <section className="admin-section" aria-labelledby="admin-section-title">
      <SectionHead
        index="01 — Overview"
        title={greeting()}
        lede="What's on the site right now, and what could use a look."
        action={
          <>
            <Link className="admin-btn is-ghost" to="/" target="_blank" rel="noreferrer">
              View site <ExternalIcon />
            </Link>
            <Link className="admin-btn is-primary" to={tabHref("projects", "new=1")}>
              <PlusIcon /> New project
            </Link>
          </>
        }
      />

      <ul className="admin-stats">
        {stats.map((stat) => (
          <li key={stat.label}>
            <Link className="admin-stat" to={tabHref(stat.tab)}>
              <span className="admin-stat-value">{stat.value}</span>
              <span className="admin-stat-label mono">{stat.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="admin-panel-block">
        <h2 className="admin-block-title mono">Needs a look</h2>
        {failed ? (
          <p className="admin-notice is-error" role="alert">
            Some content couldn't be loaded. Check that the API is running, then reload.
          </p>
        ) : !allReady ? (
          <div className="admin-skeletons" aria-label="Loading">
            <span className="admin-skeleton" />
            <span className="admin-skeleton" />
          </div>
        ) : todos.length === 0 ? (
          <p className="admin-all-good">
            <span className="admin-live">All clear</span> Everything has a thumbnail, a story and a place.
          </p>
        ) : (
          <ul className="admin-todos">
            {todos.map((todo) => (
              <li key={todo.text}>
                <Link className="admin-todo" to={tabHref(todo.tab)}>
                  <span className="admin-todo-dot" aria-hidden="true" />
                  {todo.text}
                  <span className="admin-todo-go mono" aria-hidden="true">
                    Fix →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
