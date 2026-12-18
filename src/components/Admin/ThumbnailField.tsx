import { ChangeEvent, DragEvent, useEffect, useId, useRef, useState } from "react";
import { s3Service } from "../../services/aws.service";
import ProjectArt from "../ProjectArt";

type TThumbnailValue = {
  /** What is saved: an https URL or a storage key. */
  thumbnail: string | null;
  /** What is shown: a signed, external or local preview URL. */
  thumbnailUrl: string | null;
};

type TThumbnailFieldProps = TThumbnailValue & {
  /** Seeds the generated art shown when there is no thumbnail. */
  seed: string;
  onChange: (value: TThumbnailValue) => void;
};

const isExternalUrl = (value: string) => /^https?:\/\//i.test(value);

const storageKeyFor = (file: File) => {
  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `projects/${Date.now()}-${safeName || "thumbnail"}`;
};

/** Thumbnail picker: drop or choose an image to upload, or paste a URL. */
export const ThumbnailField = ({ thumbnail, thumbnailUrl, seed, onChange }: TThumbnailFieldProps) => {
  const id = useId();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const objectUrl = useRef<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const releaseObjectUrl = () => {
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    }
  };

  useEffect(() => releaseObjectUrl, []);

  const previewSrc =
    thumbnailUrl ?? (thumbnail && isExternalUrl(thumbnail) ? thumbnail : null);

  const upload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("That isn't an image. Use PNG, JPG, WebP or GIF.");
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const key = await s3Service.uploadToS3(file, storageKeyFor(file));
      releaseObjectUrl();
      objectUrl.current = URL.createObjectURL(file);
      setPreviewFailed(false);
      onChange({ thumbnail: key, thumbnailUrl: objectUrl.current });
    } catch {
      setError("Upload failed. Check the storage settings, or paste an image URL instead.");
    } finally {
      setUploading(false);
    }
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void upload(file);
  };

  const onDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void upload(file);
  };

  const onUrl = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value.trim();
    releaseObjectUrl();
    setPreviewFailed(false);
    setError(null);
    onChange({
      thumbnail: value === "" ? null : value,
      thumbnailUrl: isExternalUrl(value) ? value : null,
    });
  };

  const clear = () => {
    releaseObjectUrl();
    setPreviewFailed(false);
    setError(null);
    onChange({ thumbnail: null, thumbnailUrl: null });
  };

  const showImage = previewSrc !== null && !previewFailed;

  return (
    <div className="admin-field">
      <span className="admin-label">Thumbnail</span>
      <div className="admin-thumb-field">
        <button
          type="button"
          className={`admin-thumb-drop${dragging ? " is-dragging" : ""}`}
          onClick={() => fileInput.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          disabled={uploading}
          aria-describedby={`${id}-hint`}
        >
          {showImage ? (
            <img src={previewSrc} alt="" onError={() => setPreviewFailed(true)} />
          ) : (
            <ProjectArt seed={seed} className="admin-thumb-art" />
          )}
          <span className="admin-thumb-cta mono">
            {uploading ? "Uploading…" : dragging ? "Drop to upload" : showImage ? "Replace" : "Drop or choose"}
          </span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          onChange={onFile}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />
        <div className="admin-thumb-side">
          <label htmlFor={`${id}-url`} className="admin-label is-sub">
            Or paste a URL
          </label>
          <input
            id={`${id}-url`}
            className="admin-input"
            value={thumbnail ?? ""}
            onChange={onUrl}
            placeholder="https://… or a storage key"
            aria-describedby={`${id}-hint`}
          />
          {error ? (
            <p id={`${id}-hint`} className="admin-hint is-error" role="alert">
              {error}
            </p>
          ) : (
            <p id={`${id}-hint`} className="admin-hint">
              {thumbnail && !showImage
                ? "Saved, but no preview here. It shows on the site."
                : thumbnail
                  ? "16:10 works best."
                  : "Without one, the site draws generated art like this."}
            </p>
          )}
          {thumbnail && (
            <button type="button" className="admin-btn is-ghost is-small" onClick={clear}>
              Remove thumbnail
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
