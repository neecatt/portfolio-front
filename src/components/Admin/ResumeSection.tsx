import { ChangeEvent, DragEvent, useRef, useState } from "react";
import { useResume } from "../../context/ResumeContext";
import { apiService } from "../../services/api.service";
import { s3Service } from "../../services/aws.service";
import { TResume } from "../../types/resume.type";
import { TCollection } from "./useCollection";
import { ExternalIcon, LoadNotice, SectionHead, itemsOf, useNotify } from "./ui";

// The public site downloads résumé #1 (see ResumeContext), so that record is
// the one to replace when it exists.
const SITE_RESUME_ID = 1;

export const currentResume = (resumes: TResume[]): TResume | undefined =>
  resumes.find((resume) => resume.id === SITE_RESUME_ID) ?? resumes[0];

export const ResumeSection = ({ resumes }: { resumes: TCollection<TResume> }) => {
  const notify = useNotify();
  const { updateResumeUrlState } = useResume();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [opening, setOpening] = useState(false);
  const current = currentResume(itemsOf(resumes.load));

  const upload = async (file: File) => {
    if (file.type !== "application/pdf") {
      notify("That isn't a PDF. Export the résumé as PDF first.", "error");
      return;
    }
    setUploading(true);
    try {
      const key = await s3Service.uploadToS3(file);
      if (current) {
        await apiService.updateResumeUrl(String(current.id), key);
      } else {
        await apiService.createResume(key);
      }
      updateResumeUrlState(key);
      notify("Résumé replaced. The download button now serves it.");
      await resumes.reload();
    } catch {
      notify("Upload failed. Check the storage settings and try again.", "error");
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

  const openCurrent = async () => {
    if (!current) return;
    // Open the tab first, so the popup blocker sees a direct click.
    const tab = window.open("", "_blank");
    setOpening(true);
    try {
      const url = await s3Service.getSignedUrl(current.link);
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      }
    } catch {
      tab?.close();
      notify("Couldn't open the file. Storage may not be set up here.", "error");
    } finally {
      setOpening(false);
    }
  };

  return (
    <section className="admin-section" aria-labelledby="admin-section-title">
      <SectionHead
        index="05 — Résumé"
        title="Résumé"
        lede="The PDF behind the Résumé button in the navigation."
      />

      <LoadNotice load={resumes.load} onRetry={() => void resumes.reload()} empty={null} />

      {resumes.load.status === "ready" && (
        <div className="admin-resume">
          <div className="admin-resume-current">
            <p className="eyebrow mono">Live now</p>
            {current ? (
              <>
                <p className="admin-resume-file">{current.link.split("/").pop()}</p>
                <button
                  type="button"
                  className="admin-btn is-ghost is-small"
                  onClick={() => void openCurrent()}
                  disabled={opening}
                >
                  {opening ? "Opening…" : "Open it"} <ExternalIcon />
                </button>
              </>
            ) : (
              <p className="admin-resume-file is-missing">
                No résumé yet. Visitors who press the button get nothing.
              </p>
            )}
          </div>

          <button
            type="button"
            className={`admin-drop${dragging ? " is-dragging" : ""}`}
            onClick={() => fileInput.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            disabled={uploading}
          >
            <span className="admin-drop-mark" aria-hidden="true">
              PDF
            </span>
            <span className="admin-drop-title">
              {uploading ? "Uploading…" : dragging ? "Drop it" : current ? "Drop a new PDF to replace it" : "Drop your résumé PDF"}
            </span>
            <span className="admin-hint">or click to choose a file</span>
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/pdf"
            onChange={onFile}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>
      )}
    </section>
  );
};
