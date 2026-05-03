"use client";
import { FileText, Upload, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";

const ACCEPT = ".pdf,.docx,.txt,.md,.markdown";
const ACCEPT_LABEL = "PDF, DOCX, TXT, or Markdown";

export function FileDropzone({
  file,
  onFile,
}: {
  file: File | null;
  onFile: (f: File | null) => void;
}) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDrag(false);
      const f = e.dataTransfer.files?.[0];
      if (f) onFile(f);
    },
    [onFile],
  );

  if (file) {
    return (
      <div className="rounded-xl border border-border bg-surface-2 p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg bg-surface-3 grid place-items-center text-accent">
          <FileText size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm text-ink truncate">{file.name}</div>
          <div className="text-xs text-muted mt-0.5">
            {(file.size / 1024).toFixed(1)} KB · {file.type || "document"}
          </div>
        </div>
        <button
          aria-label="Remove file"
          onClick={() => onFile(null)}
          className="text-muted hover:text-ink h-8 w-8 grid place-items-center rounded-md hover:bg-surface-3 transition"
        >
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      className={`relative block rounded-xl border border-dashed cursor-pointer transition py-12 px-6 text-center ${
        drag
          ? "border-accent/70 bg-accent/5"
          : "border-border-strong bg-surface-2/40 hover:border-accent/40 hover:bg-surface-2"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="file-input-hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
      <div className="flex justify-center mb-3">
        <div className="h-10 w-10 rounded-lg bg-surface-3 grid place-items-center text-muted-2">
          <Upload size={18} />
        </div>
      </div>
      <div className="text-sm text-ink">Drop your document here or click to browse</div>
      <div className="text-xs text-muted mt-1.5">{ACCEPT_LABEL}</div>
    </label>
  );
}
