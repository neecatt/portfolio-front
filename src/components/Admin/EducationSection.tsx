import { useState } from "react";
import { apiService } from "../../services/api.service";
import { TEducation } from "../../types/education.type";
import { TCollection } from "./useCollection";
import {
  ConfirmDelete,
  EditIcon,
  Field,
  LoadNotice,
  PlusIcon,
  PointsEditor,
  SectionHead,
  Sheet,
  Switch,
  itemsOf,
  useNotify,
} from "./ui";

type TDraft = {
  title: string;
  school: string;
  location: string;
  dateStarted: string;
  dateEnded: string;
  current: boolean;
  /** One entry per line of the stored description. */
  notes: string[];
};

type TEditing = { id: number | null; initial: TDraft };

const EMPTY: TDraft = {
  title: "",
  school: "",
  location: "",
  dateStarted: "",
  dateEnded: "",
  current: false,
  notes: [],
};

/** "2024-10-01T00:00:00.000Z" → "2024-10-01", for date inputs. */
const toDateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

const toDraft = (education: TEducation): TDraft => ({
  title: education.title,
  school: education.school,
  location: education.location,
  dateStarted: toDateInput(education.dateStarted),
  dateEnded: toDateInput(education.dateEnded),
  current: education.current,
  notes: education.description.split("\n").filter((line) => line.trim() !== ""),
});

const toPayload = (draft: TDraft): TEducation => ({
  title: draft.title.trim(),
  school: draft.school.trim(),
  location: draft.location.trim(),
  dateStarted: draft.dateStarted,
  dateEnded: draft.current || !draft.dateEnded ? null : draft.dateEnded,
  current: draft.current,
  description: draft.notes
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .join("\n"),
});

const sameDraft = (a: TDraft, b: TDraft) => JSON.stringify(a) === JSON.stringify(b);

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", year: "numeric", timeZone: "UTC" });

const formatRange = (education: TEducation) =>
  `${monthYear(education.dateStarted)} → ${
    education.current || !education.dateEnded ? "now" : monthYear(education.dateEnded)
  }`;

export const EducationSection = ({ education }: { education: TCollection<TEducation> }) => {
  const notify = useNotify();
  const items = itemsOf(education.load);
  const [editing, setEditing] = useState<TEditing | null>(null);
  const [draft, setDraft] = useState<TDraft>(EMPTY);

  const open = (id: number | null, initial: TDraft) => {
    setEditing({ id, initial });
    setDraft(initial);
  };

  const patch = (change: Partial<TDraft>) => setDraft((current) => ({ ...current, ...change }));

  const save = async () => {
    if (!editing) return;
    if (!draft.current && draft.dateEnded && draft.dateEnded < draft.dateStarted) {
      notify("The finish date is before the start date.", "error");
      return;
    }
    try {
      if (editing.id === null) {
        await apiService.createEducation(toPayload(draft));
        notify(`${draft.title.trim()} added`);
      } else {
        await apiService.updateEducation(editing.id, toPayload(draft));
        notify("Education saved");
      }
      setEditing(null);
      await education.reload();
    } catch {
      notify("Couldn't save. Check the dates and required fields.", "error");
    }
  };

  const remove = async (item: TEducation) => {
    if (item.id === undefined) return;
    try {
      await apiService.deleteEducation(item.id);
      notify(`${item.title} deleted`);
      await education.reload();
    } catch {
      notify("Couldn't delete. Please try again.", "error");
    }
  };

  return (
    <section className="admin-section" aria-labelledby="admin-section-title">
      <SectionHead
        index="04 — Education"
        title="Education"
        lede="Each entry becomes a mission on the Education page, newest first."
        action={
          <button type="button" className="admin-btn is-primary" onClick={() => open(null, EMPTY)}>
            <PlusIcon /> New entry
          </button>
        }
      />

      <LoadNotice
        load={education.load}
        onRetry={() => void education.reload()}
        empty={
          <>
            <p>No education yet.</p>
            <button type="button" className="admin-btn is-ghost" onClick={() => open(null, EMPTY)}>
              Add your first entry
            </button>
          </>
        }
      />

      {items.length > 0 && (
        <ol className="admin-list">
          {items.map((item, index) => (
            <li key={item.id ?? index} className="admin-row">
              <span className="admin-row-index mono" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <button type="button" className="admin-row-main" onClick={() => open(item.id ?? null, toDraft(item))}>
                <span className="admin-row-title">
                  {item.title}
                  {item.current && <span className="admin-live">Now</span>}
                </span>
                <span className="admin-row-sub">
                  {item.school}
                  {item.location && ` · ${item.location}`} · {formatRange(item)}
                </span>
              </button>
              <span className="admin-row-actions">
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => open(item.id ?? null, toDraft(item))}
                  aria-label={`Edit ${item.title}`}
                  title="Edit"
                >
                  <EditIcon />
                </button>
                <ConfirmDelete label={item.title} onConfirm={() => remove(item)} />
              </span>
            </li>
          ))}
        </ol>
      )}

      <Sheet
        open={editing !== null}
        eyebrow={editing?.id === null ? "New entry" : "Edit entry"}
        title={draft.title.trim() || "Untitled entry"}
        dirty={editing !== null && !sameDraft(draft, editing.initial)}
        onClose={() => setEditing(null)}
        onSubmit={save}
        submitLabel={editing?.id === null ? "Add entry" : "Save changes"}
      >
        <Field label="Degree or programme">
          {({ id }) => (
            <input
              id={id}
              className="admin-input"
              value={draft.title}
              onChange={(event) => patch({ title: event.target.value })}
              placeholder="M.Sc. Artificial Intelligence"
              required
              autoFocus
            />
          )}
        </Field>
        <div className="admin-grid-2">
          <Field label="School">
            {({ id }) => (
              <input
                id={id}
                className="admin-input"
                value={draft.school}
                onChange={(event) => patch({ school: event.target.value })}
                placeholder="University name"
                required
              />
            )}
          </Field>
          <Field label="Location">
            {({ id }) => (
              <input
                id={id}
                className="admin-input"
                value={draft.location}
                onChange={(event) => patch({ location: event.target.value })}
                placeholder="City, Country"
              />
            )}
          </Field>
        </div>
        <div className="admin-grid-2">
          <Field label="Started">
            {({ id }) => (
              <input
                id={id}
                type="date"
                className="admin-input"
                value={draft.dateStarted}
                onChange={(event) => patch({ dateStarted: event.target.value })}
                required
              />
            )}
          </Field>
          <Field label="Finished">
            {({ id }) => (
              <input
                id={id}
                type="date"
                className="admin-input"
                value={draft.current ? "" : draft.dateEnded}
                onChange={(event) => patch({ dateEnded: event.target.value })}
                min={draft.dateStarted || undefined}
                disabled={draft.current}
              />
            )}
          </Field>
        </div>
        <div className="admin-field">
          <span className="admin-label">Status</span>
          <Switch checked={draft.current} onChange={(current) => patch({ current })} label="I'm studying here now" />
        </div>
        <PointsEditor
          label="Notes"
          values={draft.notes}
          onChange={(notes) => patch({ notes })}
          placeholder="Thesis on efficient transformer inference"
        />
      </Sheet>
    </section>
  );
};
