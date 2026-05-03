import { randomUUID } from "node:crypto";
import { ensureJobDir } from "./storage";
import type { ProgressEvent, QaCheck, QaJob } from "./types";

declare global {
  var __blogQaJobs: Map<string, QaJob> | undefined;
}

function getStore() {
  if (!global.__blogQaJobs) {
    global.__blogQaJobs = new Map<string, QaJob>();
  }
  return global.__blogQaJobs;
}

export async function createJob(input: {
  url: string;
  checks: QaCheck[];
  filename: string;
}) {
  const id = randomUUID().replace(/-/g, "");
  const jobDir = await ensureJobDir(id);
  const job: QaJob = {
    id,
    url: input.url,
    checks: input.checks,
    filename: input.filename,
    state: "queued",
    createdAt: Date.now(),
    jobDir,
    events: [],
    listeners: new Set(),
  };
  getStore().set(id, job);
  return job;
}

export function getJob(jobId: string) {
  return getStore().get(jobId);
}

export function pushEvent(jobId: string, event: ProgressEvent) {
  const job = getJob(jobId);
  if (!job) return;
  job.events.push(event);
  for (const listener of job.listeners) {
    listener(event);
  }
}

export function setJobRunning(jobId: string) {
  const job = getJob(jobId);
  if (job) job.state = "running";
}

export function setJobDone(jobId: string, event: ProgressEvent) {
  const job = getJob(jobId);
  if (!job) return;
  job.state = "done";
  pushEvent(jobId, event);
}

export function setJobError(jobId: string, message: string) {
  const job = getJob(jobId);
  if (!job) return;
  job.state = "error";
  job.error = message;
  pushEvent(jobId, { type: "error", message });
}

export function subscribe(jobId: string, listener: (event: ProgressEvent) => void) {
  const job = getJob(jobId);
  if (!job) return () => {};
  job.listeners.add(listener);
  return () => {
    job.listeners.delete(listener);
  };
}
