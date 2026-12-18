import {
  KeyboardEvent,
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

// The admin's building blocks: plain elements styled by pages/Admin/Admin.css
// with the site's theme tokens.
// (Type-checked Chakra JSX fails with TS2590 on this project's versions.)

/* ---------- Load state ---------- */

export type TLoad<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: T[] };

export const itemsOf = <T,>(load: TLoad<T>): T[] =>
  load.status === "ready" ? load.items : [];

/* ---------- Toasts ---------- */

type TTone = "success" | "error";
type TToast = { id: number; message: string; tone: TTone };
type TNotify = (message: string, tone?: TTone) => void;

const NotifyContext = createContext<TNotify>(() => undefined);

export const useNotify = (): TNotify => useContext(NotifyContext);

const TOAST_MS = 3200;

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<TToast[]>([]);
  const nextId = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    []
  );

  const notify = useCallback<TNotify>((message, tone = "success") => {
    nextId.current += 1;
    const id = nextId.current;
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
    timers.current.push(
      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, TOAST_MS)
    );
  }, []);

  return (
    <NotifyContext.Provider value={notify}>
      {children}
      <div className="admin-toasts" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <p key={toast.id} className={`admin-toast is-${toast.tone}`}>
            <span className="admin-toast-mark" aria-hidden="true" />
            {toast.message}
          </p>
        ))}
      </div>
    </NotifyContext.Provider>
  );
};

/* ---------- Layout ---------- */

type TSectionHeadProps = {
  index: string;
  title: string;
  lede?: string;
  action?: ReactNode;
};

export const SectionHead = ({ index, title, lede, action }: TSectionHeadProps) => (
  <header className="admin-head">
    <div>
      <p className="eyebrow mono">{index}</p>
      <h1 id="admin-section-title" className="admin-title">
        {title}
      </h1>
      {lede && <p className="admin-lede">{lede}</p>}
    </div>
    {action && <div className="admin-head-action">{action}</div>}
  </header>
);

export const LoadNotice = ({
  load,
  empty,
  onRetry,
}: {
  load: TLoad<unknown>;
  /** Shown when the list is empty; leave null to show nothing. */
  empty: ReactNode;
  onRetry: () => void;
}) => {
  if (load.status === "loading") {
    return (
      <div className="admin-skeletons" aria-label="Loading">
        <span className="admin-skeleton" />
        <span className="admin-skeleton" />
        <span className="admin-skeleton" />
      </div>
    );
  }
  if (load.status === "error") {
    return (
      <div className="admin-notice is-error" role="alert">
        <p>{load.message}</p>
        <button type="button" className="admin-btn is-ghost" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }
  if (load.items.length === 0 && empty) {
    return <div className="admin-notice">{empty}</div>;
  }
  return null;
};

/* ---------- Form fields ---------- */

type TFieldProps = {
  label: string;
  hint?: ReactNode;
  className?: string;
  children: (ids: { id: string; hintId?: string }) => ReactNode;
};

/** A label, the control and an optional hint, wired up by id. */
export const Field = ({ label, hint, className, children }: TFieldProps) => {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={`admin-field${className ? ` ${className}` : ""}`}>
      <label htmlFor={id} className="admin-label">
        {label}
      </label>
      {children({ id, hintId })}
      {hint && (
        <p id={hintId} className="admin-hint">
          {hint}
        </p>
      )}
    </div>
  );
};

type TSwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hideLabel?: boolean;
};

export const Switch = ({ checked, onChange, label, hideLabel }: TSwitchProps) => (
  <label className="admin-switch">
    <input
      type="checkbox"
      role="switch"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
    />
    <span className="admin-switch-track" aria-hidden="true" />
    <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
  </label>
);

type TChipInputProps = {
  id: string;
  hintId?: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
};

/** Type and press Enter or a comma to add; Backspace on an empty field removes the last one. */
export const ChipInput = ({ id, hintId, values, onChange, placeholder }: TChipInputProps) => {
  const [draft, setDraft] = useState("");

  const commit = () => {
    const additions = draft
      .split(",")
      .map((value) => value.trim())
      .filter((value) => value !== "");
    const known = new Set(values.map((value) => value.toLowerCase()));
    const fresh = additions.filter((value) => {
      const key = value.toLowerCase();
      if (known.has(key)) return false;
      known.add(key);
      return true;
    });
    if (fresh.length > 0) onChange([...values, ...fresh]);
    setDraft("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit();
    } else if (event.key === "Backspace" && draft === "" && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  return (
    <div className="admin-chips">
      {values.map((value) => (
        <span key={value} className="admin-chip">
          {value}
          <button
            type="button"
            className="admin-chip-remove"
            onClick={() => onChange(values.filter((item) => item !== value))}
            aria-label={`Remove ${value}`}
          >
            ×
          </button>
        </span>
      ))}
      <input
        id={id}
        className="admin-chips-input"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
        placeholder={values.length === 0 ? placeholder : "Add more"}
        aria-describedby={hintId}
      />
    </div>
  );
};

type TPointsEditorProps = {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
};

/** One input per bullet point. Enter adds a point below; Backspace on an empty one removes it. */
export const PointsEditor = ({ label, values, onChange, placeholder }: TPointsEditorProps) => {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const points = values.length > 0 ? values : [""];

  useEffect(() => {
    if (focusIndex === null) return;
    inputs.current[focusIndex]?.focus();
    setFocusIndex(null);
  }, [focusIndex]);

  const set = (index: number, value: string) =>
    onChange(points.map((point, i) => (i === index ? value : point)));

  const insertAfter = (index: number) => {
    onChange([...points.slice(0, index + 1), "", ...points.slice(index + 1)]);
    setFocusIndex(index + 1);
  };

  const removeAt = (index: number) => {
    const next = points.filter((_, i) => i !== index);
    onChange(next);
    setFocusIndex(Math.max(0, Math.min(index - 1, next.length - 1)));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === "Enter") {
      event.preventDefault();
      insertAfter(index);
    } else if (event.key === "Backspace" && points[index] === "" && points.length > 1) {
      event.preventDefault();
      removeAt(index);
    }
  };

  return (
    <fieldset className="admin-field admin-points">
      <legend className="admin-label">{label}</legend>
      <ol className="admin-points-list">
        {points.map((point, index) => (
          <li key={index} className="admin-point">
            <span className="admin-point-mark mono" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <input
              ref={(element) => {
                inputs.current[index] = element;
              }}
              className="admin-input"
              value={point}
              onChange={(event) => set(index, event.target.value)}
              onKeyDown={(event) => onKeyDown(event, index)}
              placeholder={index === 0 ? placeholder : "Another point"}
              aria-label={`${label}, point ${index + 1}`}
            />
            <button
              type="button"
              className="admin-icon-btn"
              onClick={() => removeAt(index)}
              disabled={points.length === 1 && point === ""}
              aria-label={`Remove point ${index + 1}`}
            >
              <CloseIcon />
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className="admin-btn is-ghost is-small" onClick={() => insertAfter(points.length - 1)}>
        <PlusIcon /> Add a point
      </button>
      <p className="admin-hint">Enter adds the next point. Empty points are dropped on save.</p>
    </fieldset>
  );
};

/* ---------- Actions ---------- */

type TConfirmDeleteProps = {
  label: string;
  onConfirm: () => Promise<void>;
};

/** A delete button that asks once, in place, before it acts. */
export const ConfirmDelete = ({ label, onConfirm }: TConfirmDeleteProps) => {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (asking) confirmRef.current?.focus();
  }, [asking]);

  if (!asking) {
    return (
      <button
        type="button"
        className="admin-icon-btn is-danger"
        onClick={() => setAsking(true)}
        aria-label={`Delete ${label}`}
        title="Delete"
      >
        <TrashIcon />
      </button>
    );
  }

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      setAsking(false);
    }
  };

  return (
    <span className="admin-confirm" role="group" aria-label={`Delete ${label}?`}>
      <button
        ref={confirmRef}
        type="button"
        className="admin-btn is-danger is-small"
        onClick={confirm}
        disabled={busy}
      >
        {busy ? "Deleting…" : "Delete"}
      </button>
      <button
        type="button"
        className="admin-btn is-ghost is-small"
        onClick={() => setAsking(false)}
        disabled={busy}
      >
        Keep
      </button>
    </span>
  );
};

/* ---------- Sheet ---------- */

type TSheetProps = {
  open: boolean;
  eyebrow: string;
  title: string;
  /** Asks before closing when there are unsaved edits. */
  dirty: boolean;
  onClose: () => void;
  onSubmit: () => Promise<void>;
  submitLabel: string;
  children: ReactNode;
};

/**
 * The editor panel: a native modal <dialog> sliding in from the right, so
 * focus stays inside, Escape closes it and the page behind is inert.
 */
export const Sheet = ({
  open,
  eyebrow,
  title,
  dirty,
  onClose,
  onSubmit,
  submitLabel,
  children,
}: TSheetProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const requestClose = () => {
    if (saving) return;
    if (dirty && !window.confirm("Discard your unsaved changes?")) return;
    onClose();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSubmit();
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={ref}
      className="admin-sheet"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      {open && (
        <form className="admin-sheet-panel" onSubmit={submit}>
          <header className="admin-sheet-head">
            <div>
              <p className="eyebrow mono">{eyebrow}</p>
              <h2 id={titleId} className="admin-sheet-title">
                {title}
              </h2>
            </div>
            <button
              type="button"
              className="admin-icon-btn"
              onClick={requestClose}
              aria-label="Close"
            >
              <CloseIcon />
            </button>
          </header>
          <div className="admin-sheet-body">{children}</div>
          <footer className="admin-sheet-foot">
            <span className="admin-hint">
              {dirty ? "Unsaved changes" : "No changes yet"}
            </span>
            <div className="admin-sheet-actions">
              <button type="button" className="admin-btn is-ghost" onClick={requestClose}>
                Cancel
              </button>
              <button type="submit" className="admin-btn is-primary" disabled={saving}>
                {saving ? "Saving…" : submitLabel}
              </button>
            </div>
          </footer>
        </form>
      )}
    </dialog>
  );
};

/* ---------- Icons (inline, stroke follows currentColor) ---------- */

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const TrashIcon = () => (
  <Icon>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </Icon>
);
export const EditIcon = () => (
  <Icon>
    <path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />
  </Icon>
);
export const CloseIcon = () => (
  <Icon>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);
export const UpIcon = () => (
  <Icon>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
);
export const DownIcon = () => (
  <Icon>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Icon>
);
export const StarIcon = ({ filled }: { filled: boolean }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
  </svg>
);
export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
export const ExternalIcon = () => (
  <Icon>
    <path d="M7 17L17 7M9 7h8v8" />
  </Icon>
);
