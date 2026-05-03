import { writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { runClaudeQaJob } from "@/lib/server/claude-qa";
import { createJob } from "@/lib/server/jobs";
import { sanitizeFilename } from "@/lib/server/storage";
import { AVAILABLE_CHECKS, type QaCheck } from "@/lib/server/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUPPORTED_EXTENSIONS = new Set([".docx", ".pdf", ".md", ".markdown", ".txt"]);

export async function POST(request: Request) {
  const form = await request.formData();
  const url = String(form.get("url") ?? "").trim();
  const uploaded = form.get("file");
  const checksRaw = String(form.get("checks") ?? "");

  if (!/^https?:\/\/.+/i.test(url)) {
    return NextResponse.json({ error: "url must start with http:// or https://" }, { status: 400 });
  }

  if (!(uploaded instanceof File)) {
    return NextResponse.json({ error: "A reference document is required." }, { status: 400 });
  }

  const ext = path.extname(uploaded.name).toLowerCase();
  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    return NextResponse.json(
      { error: `Unsupported file type: ${ext || "(unknown)"}. Use .docx, .pdf, .md, or .txt.` },
      { status: 400 },
    );
  }

  const requestedChecks = checksRaw
    .split(",")
    .map((value) => value.trim())
    .filter((value): value is QaCheck => AVAILABLE_CHECKS.includes(value as QaCheck));

  const checks = requestedChecks.length > 0 ? requestedChecks : [...AVAILABLE_CHECKS];
  const filename = sanitizeFilename(uploaded.name);
  const job = await createJob({ url, checks, filename });
  const buffer = Buffer.from(await uploaded.arrayBuffer());
  await writeFile(path.join(job.jobDir, filename), buffer);

  void runClaudeQaJob(job.id);

  return NextResponse.json({ job_id: job.id });
}
