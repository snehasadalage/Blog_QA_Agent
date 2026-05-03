"use client";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/Card";
import { ChecksGrid, CheckOption } from "@/components/ChecksGrid";
import { FileDropzone } from "@/components/FileDropzone";
import { ProgressPanel } from "@/components/ProgressPanel";
import { ProgressEvent, reportUrl, startJob, subscribeEvents } from "@/lib/api";

const CHECK_OPTIONS: CheckOption[] = [
  { id: "meta", label: "Meta tags" },
  { id: "paragraph", label: "Content accuracy" },
  { id: "link", label: "Links verification" },
  { id: "extra", label: "Missing/extra content" },
  { id: "heading", label: "Heading structure" },
  { id: "image", label: "Images & alt text" },
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set(CHECK_OPTIONS.map((option) => option.id)));
  const [running, setRunning] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [events, setEvents] = useState<ProgressEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(
    () => !running && /^https?:\/\/.+/.test(url) && file !== null && selected.size > 0,
    [running, url, file, selected],
  );

  useEffect(() => {
    if (!jobId) return;
    const unsubscribe = subscribeEvents(jobId, (event) => {
      setEvents((prev) => [...prev, event]);
      if (event.type === "error") setError(event.message ?? "Unknown error");
    });
    return unsubscribe;
  }, [jobId]);

  const onToggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const onRun = async () => {
    if (!canSubmit || !file) return;
    setError(null);
    setEvents([]);
    setRunning(true);

    try {
      const { job_id } = await startJob({
        url,
        file,
        checks: [...selected, "duplicate"],
      });
      setJobId(job_id);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught);
      setError(message);
      setRunning(false);
    }
  };

  const onReset = () => {
    setRunning(false);
    setJobId(null);
    setEvents([]);
    setError(null);
  };

  const showProgress = running || Boolean(jobId);
  const last = events[events.length - 1];
  const done = last?.type === "done";

  return (
    <main className="min-h-screen flex flex-col">
      <header className="px-6 sm:px-10 pt-10 pb-6 flex items-center justify-between max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-accent/15 border border-accent/30 grid place-items-center">
            <Sparkles size={15} className="text-accent" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight">Blog QA Agent</div>
            <div className="text-xs text-muted">Claude review of document vs live page</div>
          </div>
        </div>
        <a
          href="https://docs.anthropic.com"
          className="text-xs text-muted hover:text-ink transition hidden sm:inline-flex items-center gap-1"
        >
          docs <ArrowUpRight size={12} />
        </a>
      </header>

      <div className="flex-1 px-6 sm:px-10 pb-16 max-w-5xl mx-auto w-full">
        {!showProgress && (
          <div className="space-y-4">
            <Card label="Blog URL">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/blog/post-title"
                className="w-full rounded-xl bg-surface-2 border border-border px-4 py-3 text-sm placeholder:text-muted text-ink outline-none focus:border-accent/60 focus:bg-surface-2 transition font-mono"
              />
            </Card>

            <Card label="Reference document">
              <FileDropzone file={file} onFile={setFile} />
            </Card>

            <Card label="Checks to run">
              <ChecksGrid options={CHECK_OPTIONS} selected={selected} onToggle={onToggle} />
            </Card>

            {error && (
              <div className="rounded-xl border border-bad/40 bg-bad/10 p-3 text-sm text-ink">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={onRun}
              disabled={!canSubmit}
              className="w-full rounded-2xl border border-border bg-surface-2 hover:bg-surface-3 disabled:opacity-50 disabled:cursor-not-allowed py-4 px-5 flex items-center justify-center gap-2 text-base text-ink font-medium transition"
            >
              <span>Run Claude QA analysis</span>
              <ArrowUpRight size={16} />
            </button>
          </div>
        )}

        {showProgress && (
          <ProgressPanel
            events={events}
            jobId={jobId}
            reportHref={done && jobId ? reportUrl(jobId) : null}
            onReset={() => {
              onReset();
              setUrl("");
              setFile(null);
            }}
          />
        )}
      </div>

      <footer className="px-6 sm:px-10 pb-6 max-w-5xl mx-auto w-full text-xs text-muted">
        Claude analyzes the uploaded reference document, the live page, and captured screenshot evidence, then writes the final Word report.
      </footer>
    </main>
  );
}
