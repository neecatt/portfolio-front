import { useState } from "react";
import { apiService } from "../../services/api.service";
import { TJob } from "../../types/job.type";
import { TCollection } from "./useCollection";
import {
  ConfirmDelete,
  DownIcon,
  EditIcon,
  Field,
  LoadNotice,
  PlusIcon,
  PointsEditor,
  SectionHead,
  Sheet,
  Switch,
  UpIcon,
  itemsOf,
  useNotify,
} from "./ui";

type TDraft = {
  jobTitle: string;
  companyName: string;
  date: string;
  description: string[];
  latest: boolean;
};

type TEditing = { id: number | null; initial: TDraft };

const EMPTY: TDraft = { jobTitle: "", companyName: "", date: "", description: [], latest: false };

const pointsOf = (job: TJob): string[] =>
  Array.isArray(job.description) ? job.description : [String(job.description ?? "")];

const toDraft = (job: TJob): TDraft => ({
  jobTitle: job.jobTitle,
  companyName: job.companyName,
  date: job.date,
  description: pointsOf(job),
  latest: job.latest,
});

const toPayload = (draft: TDraft): TJob => ({
  jobTitle: draft.jobTitle.trim(),
  companyName: draft.companyName.trim(),
  date: draft.date.trim(),
  description: draft.description.map((point) => point.trim()).filter((point) => point !== ""),
  latest: draft.latest,
});

const sameDraft = (a: TDraft, b: TDraft) => JSON.stringify(a) === JSON.stringify(b);

/** The newest year in "2022 — 2024" style ranges; the current role sorts first. */
const latestYear = (job: TJob) => {
  if (job.latest) return Number.POSITIVE_INFINITY;
  const years = job.date.match(/\d{4}/g) ?? [];
  return years.length > 0 ? Math.max(...years.map(Number)) : 0;
};

export const ExperienceSection = ({ experiences }: { experiences: TCollection<TJob> }) => {
  const notify = useNotify();
  const items = itemsOf(experiences.load);
  const [editing, setEditing] = useState<TEditing | null>(null);
  const [draft, setDraft] = useState<TDraft>(EMPTY);
  const [reordering, setReordering] = useState(false);

  const open = (id: number | null, initial: TDraft) => {
    setEditing({ id, initial });
    setDraft(initial);
  };

  const patch = (change: Partial<TDraft>) => setDraft((current) => ({ ...current, ...change }));

  const save = async () => {
    if (!editing) return;
    try {
      if (editing.id === null) {
        await apiService.createExperience(toPayload(draft));
        notify(`${draft.jobTitle.trim()} added`);
      } else {
        await apiService.updateExperience(String(editing.id), toPayload(draft));
        notify("Experience saved");
      }
      setEditing(null);
      await experiences.reload();
    } catch {
      notify("Couldn't save. Check the fields and try again.", "error");
    }
  };

  const saveOrder = async (next: TJob[], message: string) => {
    experiences.update(() => next);
    setReordering(true);
    try {
      await Promise.all(
        next.map((job, order) =>
          job.id === undefined || job.sortOrder === order
            ? Promise.resolve()
            : apiService.updateExperienceOrder(String(job.id), order)
        )
      );
      experiences.update((list) => list.map((job, order) => ({ ...job, sortOrder: order })));
      notify(message);
    } catch {
      notify("Couldn't save the new order.", "error");
      await experiences.reload();
    } finally {
      setReordering(false);
    }
  };

  const move = (index: number, step: -1 | 1) => {
    const target = index + step;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    void saveOrder(next, "Order saved");
  };

  const sortByDate = () => {
    const next = [...items].sort((a, b) => latestYear(b) - latestYear(a));
    void saveOrder(next, "Sorted newest first");
  };

  const remove = async (job: TJob) => {
    if (job.id === undefined) return;
    try {
      await apiService.deleteExperience(String(job.id));
      notify(`${job.jobTitle} deleted`);
      await experiences.reload();
    } catch {
      notify("Couldn't delete the experience.", "error");
    }
  };

  return (
    <section className="admin-section" aria-labelledby="admin-section-title">
      <SectionHead
        index="03 — Experience"
        title="Experience"
        lede="Shown on the timeline in this order. The current role gets the live marker."
        action={
          <>
            <button
              type="button"
              className="admin-btn is-ghost"
              onClick={sortByDate}
              disabled={reordering || items.length < 2}
            >
              Sort newest first
            </button>
            <button type="button" className="admin-btn is-primary" onClick={() => open(null, EMPTY)}>
              <PlusIcon /> New role
            </button>
          </>
        }
      />

      <LoadNotice
        load={experiences.load}
        onRetry={() => void experiences.reload()}
        empty={
          <>
            <p>No experience yet.</p>
            <button type="button" className="admin-btn is-ghost" onClick={() => open(null, EMPTY)}>
              Add your first role
            </button>
          </>
        }
      />

      {items.length > 0 && (
        <ol className="admin-list">
          {items.map((job, index) => {
            const points = pointsOf(job).filter((point) => point.trim() !== "");
            return (
              <li key={job.id ?? index} className="admin-row">
                <span className="admin-row-index mono" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <button type="button" className="admin-row-main" onClick={() => open(job.id ?? null, toDraft(job))}>
                  <span className="admin-row-title">
                    {job.jobTitle}
                    {job.latest && <span className="admin-live">Now</span>}
                  </span>
                  <span className="admin-row-sub">
                    {job.companyName} · {job.date} · {points.length === 0 ? "no points yet" : `${points.length} point${points.length === 1 ? "" : "s"}`}
                  </span>
                </button>
                <span className="admin-row-actions">
                  <span className="admin-move">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => move(index, -1)}
                      disabled={reordering || index === 0}
                      aria-label={`Move ${job.jobTitle} up`}
                      title="Move up"
                    >
                      <UpIcon />
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => move(index, 1)}
                      disabled={reordering || index === items.length - 1}
                      aria-label={`Move ${job.jobTitle} down`}
                      title="Move down"
                    >
                      <DownIcon />
                    </button>
                  </span>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => open(job.id ?? null, toDraft(job))}
                    aria-label={`Edit ${job.jobTitle}`}
                    title="Edit"
                  >
                    <EditIcon />
                  </button>
                  <ConfirmDelete label={job.jobTitle} onConfirm={() => remove(job)} />
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <Sheet
        open={editing !== null}
        eyebrow={editing?.id === null ? "New role" : "Edit role"}
        title={draft.jobTitle.trim() || "Untitled role"}
        dirty={editing !== null && !sameDraft(draft, editing.initial)}
        onClose={() => setEditing(null)}
        onSubmit={save}
        submitLabel={editing?.id === null ? "Add role" : "Save changes"}
      >
        <Field label="Job title">
          {({ id }) => (
            <input
              id={id}
              className="admin-input"
              value={draft.jobTitle}
              onChange={(event) => patch({ jobTitle: event.target.value })}
              placeholder="ML Engineer"
              required
              autoFocus
            />
          )}
        </Field>
        <div className="admin-grid-2">
          <Field label="Company">
            {({ id }) => (
              <input
                id={id}
                className="admin-input"
                value={draft.companyName}
                onChange={(event) => patch({ companyName: event.target.value })}
                placeholder="Example Labs"
                required
              />
            )}
          </Field>
          <Field label="Dates" hint="Shown as written.">
            {({ id, hintId }) => (
              <input
                id={id}
                className="admin-input"
                value={draft.date}
                onChange={(event) => patch({ date: event.target.value })}
                placeholder="2024 — Present"
                aria-describedby={hintId}
                required
              />
            )}
          </Field>
        </div>
        <div className="admin-field">
          <span className="admin-label">Status</span>
          <Switch checked={draft.latest} onChange={(latest) => patch({ latest })} label="I work here now" />
        </div>
        <PointsEditor
          label="What you did"
          values={draft.description}
          onChange={(description) => patch({ description })}
          placeholder="Shipped the thing that cut latency in half"
        />
      </Sheet>
    </section>
  );
};
