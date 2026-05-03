"use client";
import { AlertCircle, CheckCircle2, Download, Loader2 } from "lucide-react";
import { ProgressEvent } from "@/lib/api";

const STAGE_LABEL: Record<string, string> = {
  init: "Initializing",
  parse_doc: "Parsing source document",
  load_page: "Loading live page",
  screenshots: "Capturing screenshot evidence",
  analyze: "Claude is reviewing quality",
  report: "Writing Claude report",
  done: "Done",
};

export function ProgressPanel({
  events,
  jobId,
  reportHref,
  onReset,
}: {
  events: ProgressEvent[];
  jobId: string | null;
  reportHref: string | null;
  onReset: () => void;
}) {
  const last = events[events.length - 1];
  const done = last?.type === "done";
  const errored = last?.type === "error";
  const pct = Math.min(100, Math.max(0, Math.round((last?.progress ?? 0) * 100)));

  const stages = ["parse_doc", "load_page", "screenshots", "analyze", "report"];
  const stageHistory = events
    .filter((event) => event.type === "progress" && event.stage && stages.includes(event.stage))
    .map((event) => event.stage as string);
  const latestStage = stageHistory[stageHistory.length - 1];
  const latestStageIndex = latestStage ? stages.indexOf(latestStage) : -1;

  return (
    <div className="rounded-2xl bg-surface border border-border/80 shadow-card p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="eyebrow">Analysis</div>
          <div className="text-base text-ink mt-1">
            {done ? "Complete" : errored ? "Failed" : "In progress"}
          </div>
        </div>
        <div className="text-xs text-muted font-mono">
          {jobId ? `job ${jobId.slice(0, 8)}` : ""}
        </div>
      </div>

      <div className="relative h-1.5 rounded-full bg-surface-3 overflow-hidden mb-6">
        <div
          className={`absolute inset-y-0 left-0 transition-[width] duration-500 rounded-full ${
            errored ? "bg-bad" : done ? "bg-ok" : "bg-accent"
          }`}
          style={{ width: `${pct}%` }}
        />
        {!done && !errored && (
          <div
            className="absolute inset-0 opacity-30"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(124,92,255,0.6) 50%, transparent 100%)",
              backgroundSize: "200% 100%",
              animation: "shimmer 2.4s linear infinite",
            }}
          />
        )}
      </div>

      <ul className="space-y-2 mb-6">
        {stages.map((stage) => {
          const index = stages.indexOf(stage);
          const isDone = done || latestStageIndex > index;
          const isCurrent = !done && !errored && latestStage === stage;
          return (
            <li key={stage} className="flex items-center gap-3 text-sm">
              <span className="h-5 w-5 grid place-items-center">
                {isDone ? (
                  <CheckCircle2 size={16} className="text-ok" />
                ) : isCurrent ? (
                  <Loader2 size={14} className="text-accent animate-spin" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-border-strong" />
                )}
              </span>
              <span className={isDone || isCurrent ? "text-ink" : "text-muted"}>
                {STAGE_LABEL[stage] ?? stage}
              </span>
              {isCurrent && last?.message && (
                <span className="text-xs text-muted truncate ml-auto max-w-[55%]">
                  {last.message}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {errored && (
        <div className="rounded-lg border border-bad/40 bg-bad/10 p-3 flex items-start gap-2 mb-5">
          <AlertCircle size={16} className="text-bad mt-0.5 shrink-0" />
          <div className="text-sm text-ink">{last?.message ?? "Unknown error"}</div>
        </div>
      )}

      {done && last?.summary && (
        <div className="grid grid-cols-3 gap-2 mb-6">
          {[
            { label: "Total", value: last.summary.total, tone: "ink" },
            { label: "High", value: last.summary.severity.high, tone: "bad" },
            { label: "Medium", value: last.summary.severity.medium, tone: "warn" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-surface-2 border border-border p-3">
              <div className="eyebrow !text-[10px] mb-1">{stat.label}</div>
              <div
                className={`text-2xl font-semibold ${
                  stat.tone === "bad"
                    ? "text-bad"
                    : stat.tone === "warn"
                      ? "text-warn"
                      : "text-ink"
                }`}
              >
                {stat.value ?? 0}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3">
        {done && reportHref && (
          <a
            href={reportHref}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-ink text-canvas font-medium py-3 hover:bg-white transition"
          >
            <Download size={16} />
            Download report
          </a>
        )}
        <button
          onClick={onReset}
          className="rounded-xl border border-border bg-surface-2 hover:border-border-strong text-ink py-3 px-5 text-sm transition"
        >
          {done || errored ? "Run another" : "Cancel"}
        </button>
      </div>
    </div>
  );
}
