import React, { useCallback, useEffect, useState } from "react";
import { useToast } from "@chakra-ui/react";
import { apiService } from "../../services/api.service";
import { TEducation } from "../../types/education.type";

// Plain elements with Tailwind, like ProjectVisualFields: with this project's
// Chakra 2.5 and TypeScript 5.3, type-checked Chakra JSX fails with TS2590.

type TEducationForm = {
  title: string;
  school: string;
  location: string;
  dateStarted: string;
  dateEnded: string;
  current: boolean;
  description: string;
};

const EMPTY_FORM: TEducationForm = {
  title: "",
  school: "",
  location: "",
  dateStarted: "",
  dateEnded: "",
  current: false,
  description: "",
};

/** "2024-10-01T00:00:00.000Z" → "2024-10-01", for date inputs. */
const toDateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

const toForm = (education: TEducation): TEducationForm => ({
  title: education.title,
  school: education.school,
  location: education.location,
  dateStarted: toDateInput(education.dateStarted),
  dateEnded: toDateInput(education.dateEnded),
  current: education.current,
  description: education.description,
});

const toPayload = (form: TEducationForm): TEducation => ({
  title: form.title.trim(),
  school: form.school.trim(),
  location: form.location.trim(),
  dateStarted: form.dateStarted,
  dateEnded: form.current || !form.dateEnded ? null : form.dateEnded,
  current: form.current,
  description: form.description.trim(),
});

const inputClass =
  "h-10 w-full rounded-md border border-white/30 bg-white/10 px-4 text-base text-white placeholder:text-gray-500 hover:border-white/40 focus:border-[#64ffda] focus:outline-none focus:ring-1 focus:ring-[#64ffda] disabled:opacity-40";
const labelClass = "mb-1 block text-gray-300";
const primaryButton =
  "h-10 rounded-md bg-[#64ffda] px-4 font-medium text-black transition-colors hover:bg-[#52d8b9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60";
const ghostButton =
  "h-8 rounded-md px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#64ffda]";

const formatRange = (education: TEducation) => {
  const start = education.dateStarted.slice(0, 7);
  const end = education.current || !education.dateEnded ? "now" : education.dateEnded.slice(0, 7);
  return `${start} → ${end}`;
};

/** Create, edit and delete education entries. Self-contained: it loads its own data. */
export const EducationManager: React.FC = () => {
  const toast = useToast();
  const [items, setItems] = useState<TEducation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<TEducationForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await apiService.getEducation());
      setLoadError(null);
    } catch {
      setLoadError("Education couldn't be loaded. Check that the API is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const notify = (title: string, status: "success" | "error") =>
    toast({ title, status, duration: 3000, isClosable: true });

  const update = <K extends keyof TEducationForm>(key: K, value: TEducationForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editingId === null) {
        await apiService.createEducation(toPayload(form));
        notify("Education added", "success");
      } else {
        await apiService.updateEducation(editingId, toPayload(form));
        notify("Education updated", "success");
      }
      resetForm();
      await load();
    } catch {
      notify("Couldn't save. Check the dates and required fields.", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    try {
      await apiService.deleteEducation(id);
      notify("Education deleted", "success");
      if (editingId === id) resetForm();
      await load();
    } catch {
      notify("Couldn't delete. Please try again.", "error");
    } finally {
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <form
        onSubmit={submit}
        className="flex flex-col gap-4 rounded-md border border-white/20 bg-white/5 p-6 backdrop-blur"
      >
        <h2 className="text-lg text-[#64ffda]">
          {editingId === null ? "Add education" : "Edit education"}
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="education-title" className={labelClass}>
              Degree or programme
            </label>
            <input
              id="education-title"
              className={inputClass}
              value={form.title}
              onChange={(event) => update("title", event.target.value)}
              placeholder="M.Sc. Artificial Intelligence"
              required
            />
          </div>
          <div>
            <label htmlFor="education-school" className={labelClass}>
              School
            </label>
            <input
              id="education-school"
              className={inputClass}
              value={form.school}
              onChange={(event) => update("school", event.target.value)}
              placeholder="University name"
              required
            />
          </div>
          <div>
            <label htmlFor="education-location" className={labelClass}>
              Location
            </label>
            <input
              id="education-location"
              className={inputClass}
              value={form.location}
              onChange={(event) => update("location", event.target.value)}
              placeholder="City, Country"
            />
          </div>
          <div>
            <label htmlFor="education-start" className={labelClass}>
              Started
            </label>
            <input
              id="education-start"
              type="date"
              className={inputClass}
              value={form.dateStarted}
              onChange={(event) => update("dateStarted", event.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="education-end" className={labelClass}>
              Finished
            </label>
            <input
              id="education-end"
              type="date"
              className={inputClass}
              value={form.current ? "" : form.dateEnded}
              onChange={(event) => update("dateEnded", event.target.value)}
              min={form.dateStarted || undefined}
              disabled={form.current}
            />
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-3 text-gray-300">
          <input
            type="checkbox"
            checked={form.current}
            onChange={(event) => update("current", event.target.checked)}
            className="h-4 w-4 accent-[#64ffda]"
          />
          I'm studying here now
        </label>

        <div>
          <label htmlFor="education-description" className={labelClass}>
            Notes
          </label>
          <textarea
            id="education-description"
            className={`${inputClass} h-auto min-h-[110px] py-2`}
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
            placeholder={"Focus, thesis, highlights.\nOne per line."}
          />
          <p className="mt-1 text-sm text-gray-500">Each line shows as its own point.</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="submit" className={primaryButton} disabled={saving}>
            {saving ? "Saving…" : editingId === null ? "Add education" : "Save changes"}
          </button>
          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              className={`${ghostButton} h-10 text-gray-300 hover:bg-white/10`}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <section aria-labelledby="education-list-title">
        <h2 id="education-list-title" className="mb-4 text-sm font-semibold text-[#64ffda]">
          Current education
        </h2>
        {loading && <p className="text-gray-400">Loading…</p>}
        {loadError && (
          <p role="alert" className="text-red-300">
            {loadError}
          </p>
        )}
        {!loading && !loadError && items.length === 0 && (
          <p className="text-gray-400">Nothing yet. Add your first entry above.</p>
        )}
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-3 rounded-md border border-white/20 bg-white/10 p-4 md:flex-row md:items-center md:justify-between"
            >
              <div className="min-w-0">
                <p className="font-medium text-white">{item.title}</p>
                <p className="text-sm text-gray-400">
                  {item.school}
                  {item.location && ` · ${item.location}`} · {formatRange(item)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {confirmDeleteId === item.id ? (
                  <>
                    <span className="text-sm text-gray-300">Delete?</span>
                    <button
                      type="button"
                      onClick={() => item.id !== undefined && remove(item.id)}
                      className={`${ghostButton} bg-red-500/80 text-white hover:bg-red-500`}
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className={`${ghostButton} text-gray-300 hover:bg-white/10`}
                    >
                      Keep
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.id === undefined) return;
                        setEditingId(item.id);
                        setForm(toForm(item));
                      }}
                      className={`${ghostButton} text-blue-300 hover:bg-white/10`}
                      aria-label={`Edit ${item.title}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => item.id !== undefined && setConfirmDeleteId(item.id)}
                      className={`${ghostButton} text-red-300 hover:bg-white/10`}
                      aria-label={`Delete ${item.title}`}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
