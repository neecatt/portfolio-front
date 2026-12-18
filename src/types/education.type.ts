/** Mirrors the backend's Education model and CreateEducationDto. */
export type TEducation = {
  id?: number;
  /** The degree or programme, e.g. "M.Sc. Artificial Intelligence". */
  title: string;
  /** Free text; one line per paragraph. */
  description: string;
  /** ISO date. */
  dateStarted: string;
  /** ISO date, or null while studying. */
  dateEnded: string | null;
  school: string;
  location: string;
  current: boolean;
};
