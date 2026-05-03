import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const QA_ROOT = path.join(process.cwd(), ".qa-jobs");

export function getQaRoot() {
  return QA_ROOT;
}

export function getJobDir(jobId: string) {
  return path.join(QA_ROOT, jobId);
}

export async function ensureJobDir(jobId: string) {
  const dir = getJobDir(jobId);
  await mkdir(dir, { recursive: true });
  return dir;
}

export async function writeBufferArtifact(filePath: string, data: Buffer | Uint8Array) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, data);
}

export async function writeTextArtifact(filePath: string, text: string) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, text, "utf8");
}

export function sanitizeFilename(input: string) {
  return input.replace(/[^a-zA-Z0-9._-]+/g, "_");
}

export function truncateText(text: string, maxChars: number) {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n\n[truncated ${text.length - maxChars} characters]`;
}
