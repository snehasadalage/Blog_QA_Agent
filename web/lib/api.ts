export type ProgressEvent = {
  type: "progress" | "done" | "error";
  stage?: string;
  message?: string;
  progress?: number;
  report_url?: string;
  issue_count?: number;
  summary?: { severity: Record<string, number>; category: Record<string, number>; total: number };
};

export async function startJob(opts: {
  url: string;
  file: File;
  checks: string[];
}): Promise<{ job_id: string }> {
  const fd = new FormData();
  fd.append("url", opts.url);
  fd.append("file", opts.file);
  fd.append("checks", opts.checks.join(","));

  const response = await fetch("/api/qa/start", {
    method: "POST",
    body: fd,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Failed to start job (${response.status}): ${text || response.statusText}`);
  }

  return response.json();
}

export function subscribeEvents(jobId: string, onEvent: (event: ProgressEvent) => void) {
  const es = new EventSource(`/api/qa/events/${jobId}`);
  let closed = false;

  const handler = (event: MessageEvent) => {
    try {
      const parsed = JSON.parse(event.data) as ProgressEvent;
      onEvent(parsed);
      if (parsed.type === "done" || parsed.type === "error") {
        closed = true;
        es.close();
      }
    } catch {
      /* ignore malformed */
    }
  };

  es.addEventListener("progress", handler as EventListener);
  es.addEventListener("done", handler as EventListener);
  es.addEventListener("error", handler as EventListener);
  es.onmessage = handler;
  es.onerror = () => {
    if (closed) return;
    closed = true;
    onEvent({ type: "error", message: "Lost connection to server" });
    es.close();
  };

  return () => {
    closed = true;
    es.close();
  };
}

export function reportUrl(jobId: string) {
  return `/api/qa/report/${jobId}`;
}
