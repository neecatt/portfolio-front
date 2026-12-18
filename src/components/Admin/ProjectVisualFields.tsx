import React, { useEffect, useRef, useState } from "react";
import { TProject } from "../../types/project.type";
import { s3Service } from "../../services/aws.service";

// Plain elements with Tailwind on purpose: with this project's Chakra 2.5 and
// TypeScript 5.3, any type-checked Chakra JSX fails with TS2590. The classes
// mirror the Chakra fields around it.

export type TProjectVisualPatch = Pick<
  TProject,
  "thumbnail" | "thumbnailUrl" | "featured" | "sortOrder"
>;

interface ProjectVisualFieldsProps {
  /** Prefix for input ids, so the create form and edit modal don't clash. */
  idPrefix: string;
  thumbnail?: string | null;
  thumbnailUrl?: string | null;
  featured?: boolean;
  sortOrder?: number;
  onPatch: (patch: Partial<TProjectVisualPatch>) => void;
}

const fieldClass =
  "h-10 rounded-md border border-white/30 bg-white/10 px-4 text-base text-white placeholder:text-gray-500 hover:border-white/40 focus:border-[#64ffda] focus:outline-none focus:ring-1 focus:ring-[#64ffda]";
const inputClass = `${fieldClass} w-full`;

const isExternalUrl = (value: string) => /^https?:\/\//i.test(value);

const storageKeyFor = (file: File) => {
  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `projects/${Date.now()}-${safeName || "thumbnail"}`;
};

export const ProjectVisualFields: React.FC<ProjectVisualFieldsProps> = ({
  idPrefix,
  thumbnail,
  thumbnailUrl,
  featured,
  sortOrder,
  onPatch,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const objectUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const releaseObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  useEffect(() => releaseObjectUrl, []);

  const previewSrc =
    thumbnailUrl ?? (thumbnail && isExternalUrl(thumbnail) ? thumbnail : null);
  const helpId = `${idPrefix}-thumbnail-help`;

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Choose an image file.");
      return;
    }

    setUploadError(null);
    setIsUploading(true);
    try {
      const key = await s3Service.uploadToS3(file, storageKeyFor(file));
      releaseObjectUrl();
      objectUrlRef.current = URL.createObjectURL(file);
      setPreviewFailed(false);
      onPatch({ thumbnail: key, thumbnailUrl: objectUrlRef.current });
    } catch {
      setUploadError(
        "Upload failed. Check the storage settings, or paste an image URL instead."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleUrlChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value.trim();
    releaseObjectUrl();
    setPreviewFailed(false);
    onPatch({
      thumbnail: value === "" ? null : value,
      thumbnailUrl: isExternalUrl(value) ? value : null,
    });
  };

  const clearThumbnail = () => {
    releaseObjectUrl();
    setPreviewFailed(false);
    setUploadError(null);
    onPatch({ thumbnail: null, thumbnailUrl: null });
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label htmlFor={`${idPrefix}-thumbnail`} className="mb-1 block text-gray-300">
          Thumbnail
        </label>
        <div className="flex flex-col items-start gap-4 sm:flex-row">
          <div className="flex h-[100px] w-[160px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed border-white/30 bg-black/40">
            {previewSrc && !previewFailed ? (
              <img
                src={previewSrc}
                alt="Thumbnail preview"
                className="h-full w-full object-cover"
                onError={() => setPreviewFailed(true)}
              />
            ) : (
              <span className="px-2 text-center text-xs text-gray-500">
                {thumbnail ? "Preview unavailable" : "No thumbnail: generated art is shown"}
              </span>
            )}
          </div>

          <div className="flex w-full min-w-0 flex-1 flex-col gap-2">
            <input
              id={`${idPrefix}-thumbnail`}
              type="text"
              value={thumbnail ?? ""}
              onChange={handleUrlChange}
              placeholder="https://… or a storage key"
              aria-describedby={helpId}
              className={inputClass}
            />
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFile}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="h-8 rounded-md border border-white/40 px-3 text-sm text-gray-200 transition-colors hover:border-[#64ffda] hover:text-[#64ffda] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#64ffda] disabled:opacity-60"
              >
                {isUploading ? "Uploading…" : "Upload image"}
              </button>
              {thumbnail && (
                <button
                  type="button"
                  onClick={clearThumbnail}
                  className="h-8 rounded-md px-3 text-sm text-gray-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#64ffda]"
                >
                  Remove
                </button>
              )}
            </div>
            {uploadError ? (
              <p id={helpId} role="alert" className="text-sm text-red-300">
                {uploadError}
              </p>
            ) : (
              <p id={helpId} className="text-sm text-gray-500">
                Paste an image URL or upload a file. 16:10 works best.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-6">
        <label className="inline-flex cursor-pointer items-center gap-3 text-gray-300">
          <input
            type="checkbox"
            role="switch"
            checked={Boolean(featured)}
            onChange={(event) => onPatch({ featured: event.target.checked })}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="relative h-5 w-9 rounded-full bg-white/20 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-teal-400 peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-[#64ffda]"
          />
          Featured on Home
        </label>

        <div>
          <label htmlFor={`${idPrefix}-sort-order`} className="mb-1 block text-gray-300">
            Sort order
          </label>
          <input
            id={`${idPrefix}-sort-order`}
            type="number"
            min={0}
            step={1}
            value={sortOrder ?? 0}
            onChange={(event) => {
              const parsed = Number.parseInt(event.target.value, 10);
              onPatch({ sortOrder: Number.isNaN(parsed) ? 0 : Math.max(0, parsed) });
            }}
            className={`${fieldClass} w-[120px]`}
          />
        </div>
      </div>
    </div>
  );
};
