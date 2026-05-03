export const AVAILABLE_CHECKS = [
  "meta",
  "heading",
  "paragraph",
  "link",
  "extra",
  "duplicate",
  "image",
] as const;

export type QaCheck = (typeof AVAILABLE_CHECKS)[number];
export type QaSeverity = "high" | "medium" | "low";

export type QaIssue = {
  category: QaCheck | string;
  severity: QaSeverity;
  title: string;
  description: string;
  expected?: string;
  actual?: string;
  evidence?: string;
  screenshotRefs?: string[];
};

export type QaSummary = {
  severity: Record<QaSeverity, number>;
  category: Record<string, number>;
  total: number;
};

export type ProgressEvent = {
  type: "progress" | "done" | "error";
  stage?: string;
  message?: string;
  progress?: number;
  report_url?: string;
  issue_count?: number;
  summary?: QaSummary;
};

export type PersistedReport = {
  reportPath: string;
  reportFilename: string;
  markdownPath: string;
  issuesPath: string;
  markdown: string;
  issues: QaIssue[];
  summary: QaSummary;
  executiveSummary: string;
  confidenceNotes?: string;
};

export type QaJob = {
  id: string;
  url: string;
  checks: QaCheck[];
  filename: string;
  state: "queued" | "running" | "done" | "error";
  createdAt: number;
  jobDir: string;
  events: ProgressEvent[];
  listeners: Set<(event: ProgressEvent) => void>;
  report?: PersistedReport;
  error?: string;
};

export function summarizeIssues(issues: QaIssue[]): QaSummary {
  const severity: Record<QaSeverity, number> = { high: 0, medium: 0, low: 0 };
  const category: Record<string, number> = {};

  for (const issue of issues) {
    severity[issue.severity] = (severity[issue.severity] ?? 0) + 1;
    category[issue.category] = (category[issue.category] ?? 0) + 1;
  }

  return {
    severity,
    category,
    total: issues.length,
  };
}
