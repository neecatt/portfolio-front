import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiService } from "../../services/api.service";
import { featuredFirst } from "../../hooks/usePortfolioData";
import { TProject } from "../../types/project.type";
import ProjectArt from "../ProjectArt";
import { ThumbnailField } from "./ThumbnailField";
import { TCollection } from "./useCollection";
import {
  ChipInput,
  ConfirmDelete,
  DownIcon,
  EditIcon,
  Field,
  LoadNotice,
  PlusIcon,
  SectionHead,
  Sheet,
  StarIcon,
  Switch,
  UpIcon,
  itemsOf,
  useNotify,
} from "./ui";

type TCategory = "Full-Stack" | "AI";

type TDraft = {
  title: string;
  description: string;
  category: TCategory;
  githubLink: string;
  websiteLink: string;
  techStack: string[];
  thumbnail: string | null;
  thumbnailUrl: string | null;
  featured: boolean;
  sortOrder: number;
};

type TEditing = { id: number | null; initial: TDraft };

type TFilter = "all" | "featured" | TCategory;

const FILTERS: { value: TFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "featured", label: "Featured" },
  { value: "Full-Stack", label: "Software" },
  { value: "AI", label: "AI & ML" },
];

export const categoryOf = (project: TProject): TCategory => {
  const name = typeof project.category === "object" ? project.category.name : project.category;
  return name === "AI" ? "AI" : "Full-Stack";
};

const techOf = (project: TProject): string[] =>
  project.techStack.map((tech) => (typeof tech === "string" ? tech : tech.name));

const emptyDraft = (sortOrder: number): TDraft => ({
  title: "",
  description: "",
  category: "Full-Stack",
  githubLink: "",
  websiteLink: "",
  techStack: [],
  thumbnail: null,
  thumbnailUrl: null,
  featured: false,
  sortOrder,
});

const toDraft = (project: TProject): TDraft => ({
  title: project.title,
  description: project.description,
  category: categoryOf(project),
  githubLink: project.githubLink ?? "",
  websiteLink: project.websiteLink ?? "",
  techStack: techOf(project),
  thumbnail: project.thumbnail ?? null,
  thumbnailUrl: project.thumbnailUrl ?? null,
  featured: Boolean(project.featured),
  sortOrder: project.sortOrder ?? 0,
});

// thumbnailUrl is computed by the API (or a local preview); it is never sent.
const toPayload = (draft: TDraft): TProject => ({
  title: draft.title.trim(),
  description: draft.description.trim(),
  category: draft.category,
  githubLink: draft.githubLink.trim(),
  websiteLink: draft.websiteLink.trim(),
  techStack: draft.techStack,
  thumbnail: draft.thumbnail,
  featured: draft.featured,
  sortOrder: draft.sortOrder,
});

const sameDraft = (a: TDraft, b: TDraft) => JSON.stringify(a) === JSON.stringify(b);

const nextSortOrder = (projects: TProject[]) =>
  projects.reduce((max, project) => Math.max(max, (project.sortOrder ?? 0) + 1), 0);

export const ProjectsSection = ({ projects }: { projects: TCollection<TProject> }) => {
  const notify = useNotify();
  const [params, setParams] = useSearchParams();
  // Same order as the public Projects page, so the arrows move what visitors see.
  const loaded = itemsOf(projects.load);
  const items = useMemo(() => featuredFirst(loaded), [loaded]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TFilter>("all");
  const [reordering, setReordering] = useState(false);
  // Overview's "New project" links here with ?new=1.
  const [editing, setEditing] = useState<TEditing | null>(() =>
    params.get("new") === "1" ? { id: null, initial: emptyDraft(0) } : null
  );
  const [draft, setDraft] = useState<TDraft>(() => editing?.initial ?? emptyDraft(0));

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((project) => {
      if (filter === "featured" && !project.featured) return false;
      if ((filter === "AI" || filter === "Full-Stack") && categoryOf(project) !== filter) return false;
      if (!needle) return true;
      return [project.title, project.description, ...techOf(project)]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [items, query, filter]);

  const canReorder = filter === "all" && query.trim() === "" && !reordering;
  // Featured projects always come first, so a move stays inside its own group.
  const canMove = (index: number, step: -1 | 1) => {
    const target = items[index + step];
    return target !== undefined && Boolean(target.featured) === Boolean(items[index]?.featured);
  };

  const open = (id: number | null, initial: TDraft) => {
    setEditing({ id, initial });
    setDraft(initial);
  };

  const close = () => {
    setEditing(null);
    if (params.has("new")) {
      const next = new URLSearchParams(params);
      next.delete("new");
      setParams(next, { replace: true });
    }
  };

  const patch = (change: Partial<TDraft>) => setDraft((current) => ({ ...current, ...change }));

  const save = async () => {
    if (!editing) return;
    try {
      if (editing.id === null) {
        await apiService.createProject(toPayload(draft));
        notify(`“${draft.title.trim()}” added`);
      } else {
        await apiService.updateProject(String(editing.id), toPayload(draft));
        notify("Project saved");
      }
      close();
      await projects.reload();
    } catch {
      notify("Couldn't save the project. Check the fields and try again.", "error");
    }
  };

  const toggleFeatured = async (project: TProject) => {
    if (project.id === undefined) return;
    const id = project.id;
    const featured = !project.featured;
    projects.update((list) => list.map((item) => (item.id === id ? { ...item, featured } : item)));
    try {
      await apiService.patchProject(id, { featured });
      notify(featured ? `“${project.title}” is featured on Home` : `“${project.title}” left Home`);
    } catch {
      notify("Couldn't change featured. Try again.", "error");
      await projects.reload();
    }
  };

  const move = async (index: number, step: -1 | 1) => {
    const target = index + step;
    if (!canMove(index, step)) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    const renumbered = next.map((project, order) => ({ ...project, sortOrder: order }));
    const changed = renumbered.filter(
      (project, order) => project.id !== undefined && items.find((item) => item.id === project.id)?.sortOrder !== order
    );
    projects.update(() => renumbered);
    setReordering(true);
    try {
      await Promise.all(
        changed.map((project) =>
          project.id === undefined ? Promise.resolve() : apiService.patchProject(project.id, { sortOrder: project.sortOrder })
        )
      );
    } catch {
      notify("Couldn't save the new order.", "error");
      await projects.reload();
    } finally {
      setReordering(false);
    }
  };

  const remove = async (project: TProject) => {
    if (project.id === undefined) return;
    try {
      await apiService.deleteProject(String(project.id));
      notify(`“${project.title}” deleted`);
      await projects.reload();
    } catch {
      notify("Couldn't delete the project.", "error");
    }
  };

  return (
    <section className="admin-section" aria-labelledby="admin-section-title">
      <SectionHead
        index="02 — Projects"
        title="Projects"
        lede="The order here is the order on the site. Starred projects come first and lead the Home page."
        action={
          <button
            type="button"
            className="admin-btn is-primary"
            onClick={() => open(null, emptyDraft(nextSortOrder(items)))}
          >
            <PlusIcon /> New project
          </button>
        }
      />

      <div className="admin-toolbar">
        <div className="admin-segments" role="group" aria-label="Filter projects">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              className="admin-segment"
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="admin-input admin-search"
          placeholder="Search title, text or tech"
          aria-label="Search projects"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <LoadNotice
        load={projects.load}
        onRetry={() => void projects.reload()}
        empty={
          <>
            <p>No projects yet.</p>
            <button
              type="button"
              className="admin-btn is-ghost"
              onClick={() => open(null, emptyDraft(0))}
            >
              Add the first one
            </button>
          </>
        }
      />

      {items.length > 0 && visible.length === 0 && (
        <p className="admin-notice">Nothing matches. Try another filter or search.</p>
      )}

      {visible.length > 0 && (
        <ol className="admin-list">
          {visible.map((project) => {
            const index = items.indexOf(project);
            const tech = techOf(project);
            const seed = String(project.id ?? project.title);
            return (
              <li key={project.id ?? project.title} className="admin-row is-project">
                <span className="admin-row-index mono" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="admin-row-thumb">
                  {project.thumbnailUrl ? (
                    <img src={project.thumbnailUrl} alt="" loading="lazy" />
                  ) : (
                    <ProjectArt seed={seed} />
                  )}
                </span>
                <button
                  type="button"
                  className="admin-row-main"
                  onClick={() => open(project.id ?? null, toDraft(project))}
                >
                  <span className="admin-row-title">{project.title}</span>
                  <span className="admin-row-sub">
                    <span className="admin-tag">{categoryOf(project) === "AI" ? "AI & ML" : "Software"}</span>
                    {tech.length > 0 ? tech.slice(0, 4).join(" · ") : "No tech listed"}
                    {tech.length > 4 && ` +${tech.length - 4}`}
                  </span>
                </button>
                <span className="admin-row-actions">
                  <button
                    type="button"
                    className={`admin-icon-btn is-star${project.featured ? " is-on" : ""}`}
                    onClick={() => void toggleFeatured(project)}
                    aria-pressed={Boolean(project.featured)}
                    aria-label={`Feature ${project.title} on Home`}
                    title={project.featured ? "Featured on Home" : "Feature on Home"}
                  >
                    <StarIcon filled={Boolean(project.featured)} />
                  </button>
                  <span className="admin-move">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => void move(index, -1)}
                      disabled={!canReorder || !canMove(index, -1)}
                      aria-label={`Move ${project.title} up`}
                      title={canReorder ? "Move up" : "Clear the filter to reorder"}
                    >
                      <UpIcon />
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => void move(index, 1)}
                      disabled={!canReorder || !canMove(index, 1)}
                      aria-label={`Move ${project.title} down`}
                      title={canReorder ? "Move down" : "Clear the filter to reorder"}
                    >
                      <DownIcon />
                    </button>
                  </span>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => open(project.id ?? null, toDraft(project))}
                    aria-label={`Edit ${project.title}`}
                    title="Edit"
                  >
                    <EditIcon />
                  </button>
                  <ConfirmDelete label={project.title} onConfirm={() => remove(project)} />
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <Sheet
        open={editing !== null}
        eyebrow={editing?.id === null ? "New project" : "Edit project"}
        title={draft.title.trim() || "Untitled project"}
        dirty={editing !== null && !sameDraft(draft, editing.initial)}
        onClose={close}
        onSubmit={save}
        submitLabel={editing?.id === null ? "Add project" : "Save changes"}
      >
        <Field label="Title">
          {({ id }) => (
            <input
              id={id}
              className="admin-input"
              value={draft.title}
              onChange={(event) => patch({ title: event.target.value })}
              placeholder="Speech Studio"
              required
              autoFocus
            />
          )}
        </Field>

        <div className="admin-field">
          <span className="admin-label" id="project-category-label">
            Category
          </span>
          <div className="admin-segments" role="radiogroup" aria-labelledby="project-category-label">
            {(["Full-Stack", "AI"] as const).map((category) => (
              <label key={category} className="admin-segment">
                <input
                  type="radio"
                  name="project-category"
                  className="sr-only"
                  checked={draft.category === category}
                  onChange={() => patch({ category })}
                />
                {category === "AI" ? "AI & ML" : "Software"}
              </label>
            ))}
          </div>
        </div>

        <Field label="Description" hint={`${draft.description.trim().length} characters. Two or three sentences read best on the cards.`}>
          {({ id, hintId }) => (
            <textarea
              id={id}
              className="admin-input admin-textarea"
              value={draft.description}
              onChange={(event) => patch({ description: event.target.value })}
              placeholder="What it does, who it's for, what was hard."
              aria-describedby={hintId}
              rows={5}
              required
            />
          )}
        </Field>

        <div className="admin-grid-2">
          <Field label="GitHub">
            {({ id }) => (
              <input
                id={id}
                type="url"
                className="admin-input"
                value={draft.githubLink}
                onChange={(event) => patch({ githubLink: event.target.value })}
                placeholder="https://github.com/…"
              />
            )}
          </Field>
          <Field label="Live site">
            {({ id }) => (
              <input
                id={id}
                type="url"
                className="admin-input"
                value={draft.websiteLink}
                onChange={(event) => patch({ websiteLink: event.target.value })}
                placeholder="https://…"
              />
            )}
          </Field>
        </div>

        <Field label="Tech stack" hint="Press Enter or a comma after each one.">
          {({ id, hintId }) => (
            <ChipInput
              id={id}
              hintId={hintId}
              values={draft.techStack}
              onChange={(techStack) => patch({ techStack })}
              placeholder="React, PyTorch, Postgres"
            />
          )}
        </Field>

        <ThumbnailField
          thumbnail={draft.thumbnail}
          thumbnailUrl={draft.thumbnailUrl}
          seed={String(editing?.id ?? (draft.title || "new"))}
          onChange={patch}
        />

        <div className="admin-grid-2 is-aligned">
          <div className="admin-field">
            <span className="admin-label">Home page</span>
            <Switch
              checked={draft.featured}
              onChange={(featured) => patch({ featured })}
              label="Featured in Selected work"
            />
          </div>
          <Field label="Position" hint="Lower comes first.">
            {({ id, hintId }) => (
              <input
                id={id}
                type="number"
                min={0}
                step={1}
                className="admin-input admin-number"
                value={draft.sortOrder}
                aria-describedby={hintId}
                onChange={(event) => {
                  const parsed = Number.parseInt(event.target.value, 10);
                  patch({ sortOrder: Number.isNaN(parsed) ? 0 : Math.max(0, parsed) });
                }}
              />
            )}
          </Field>
        </div>
      </Sheet>
    </section>
  );
};
