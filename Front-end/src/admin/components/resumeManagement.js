import React, { useCallback, useEffect, useRef, useState } from "react";
import { Download, FileText, Trash2, UploadCloud } from "lucide-react";
import api, { PUBLIC_RESUME_DOWNLOAD_URL } from "../../services/api";

const MAX_RESUME_SIZE = 5 * 1024 * 1024;
const RESUME_FILENAME = "Kefyalew_Kindie_Resume.pdf";

const formatBytes = (size) => `${(size / (1024 * 1024)).toFixed(2)} MB`;

const formatDate = (date) =>
  new Date(date).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

const getErrorMessage = (error) =>
  error.response?.data?.error || error.message || "Something went wrong.";

const ResumeManagement = () => {
  const fileInput = useRef(null);
  const [resume, setResume] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadResume = useCallback(async () => {
    setIsLoading(true);
    setLoadFailed(false);
    setError("");
    try {
      const response = await api.get("/api/admin/resume");
      setResume(response.data.resume);
    } catch (requestError) {
      setLoadFailed(true);
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResume();
  }, [loadResume]);

  const selectFile = async (file) => {
    setError("");
    setMessage("");
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) || file.type !== "application/pdf") {
      setSelectedFile(null);
      setError("Choose a PDF file.");
      return;
    }
    if (file.size > MAX_RESUME_SIZE) {
      setSelectedFile(null);
      setError("Resume PDF must be 5 MB or smaller.");
      return;
    }

    try {
      const header = await file.slice(0, 1024).text();
      if (!header.includes("%PDF-")) {
        setSelectedFile(null);
        setError("The selected file is not a valid PDF.");
        return;
      }
      setSelectedFile(file);
    } catch (readError) {
      setSelectedFile(null);
      setError(`Unable to read the selected file: ${readError.message}`);
    }
  };

  const handleFileInput = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    selectFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    selectFile(event.dataTransfer.files?.[0]);
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setError("Choose a PDF file before uploading.");
      return;
    }

    const formData = new FormData();
    formData.append("resume", selectedFile);
    setError("");
    setMessage("");
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const response = await api.post("/api/admin/resume", formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(
              Math.round((progressEvent.loaded / progressEvent.total) * 100)
            );
          }
        },
      });
      setResume(response.data.resume);
      setSelectedFile(null);
      setMessage(
        response.data.warning ||
          `Resume ${response.data.resume.filename} uploaded successfully.`
      );
    } catch (uploadError) {
      setError(getErrorMessage(uploadError));
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        "Delete the current resume? The public download will no longer be available."
      )
    ) {
      return;
    }
    setError("");
    setMessage("");
    try {
      await api.delete("/api/admin/resume");
      setResume(null);
      setSelectedFile(null);
      setMessage("The current resume was deleted.");
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet">
          Portfolio content
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-ink">Resume Management</h1>
        <p className="mt-1 text-sm text-mute">
          Upload the PDF used by the public Download Resume button.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {message}
        </p>
      )}

      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-ink">Current resume</h2>
        {isLoading ? (
          <p className="mt-4 text-sm text-mute" role="status">
            Loading resume information…
          </p>
        ) : loadFailed ? (
          <button
            type="button"
            onClick={loadResume}
            className="mt-4 text-sm font-medium text-violet hover:underline"
          >
            Retry loading resume information
          </button>
        ) : resume ? (
          <div className="mt-4 flex flex-col gap-4 rounded-xl border border-line bg-paper p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet/10 text-violet">
                <FileText size={20} />
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium text-ink">{resume.filename}</p>
                <p className="mt-1 text-xs text-mute">
                  {formatBytes(resume.size)} · Uploaded {formatDate(resume.uploadedAt)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <a
                href={PUBLIC_RESUME_DOWNLOAD_URL}
                download={RESUME_FILENAME}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-sm font-medium text-ink transition hover:border-[#d4cdc3]"
              >
                <Download size={15} />
                Download
              </a>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-2 rounded-full border border-red-200 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
              >
                <Trash2 size={15} />
                Delete
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-line bg-paper px-4 py-5 text-sm text-mute">
            No resume has been uploaded. Upload a PDF to enable the public download.
          </p>
        )}
      </div>

      <form
        onSubmit={handleUpload}
        className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"
      >
        <h2 className="text-lg font-semibold text-ink">
          {resume ? "Replace resume" : "Upload a resume"}
        </h2>
        <p className="mt-1 text-sm text-mute">
          PDF only, up to 5 MB. The current resume stays available until the new upload succeeds.
        </p>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`mt-5 flex min-h-40 w-full flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition ${
            isDragging
              ? "border-violet bg-violet/5"
              : "border-line bg-paper hover:border-[#d4cdc3]"
          }`}
        >
          <UploadCloud size={26} className="text-violet" />
          <span className="mt-3 text-sm font-medium text-ink">
            Drop a PDF here or choose a file
          </span>
          <span className="mt-1 text-xs text-mute">
            {selectedFile ? selectedFile.name : "PDF · maximum 5 MB"}
          </span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileInput}
          className="sr-only"
          aria-label="Choose resume PDF"
        />
        {isUploading && (
          <div className="mt-4" role="status" aria-live="polite">
            <div className="mb-1 flex justify-between text-xs text-mute">
              <span>Uploading resume…</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#eee9e2]">
              <div
                className="h-full rounded-full bg-violet transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}
        <button
          type="submit"
          disabled={isUploading || isLoading || !selectedFile}
          className="mt-4 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#3f3a36] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isUploading ? "Uploading…" : resume ? "Replace Resume" : "Upload Resume"}
        </button>
      </form>
    </section>
  );
};

export default ResumeManagement;
