import { NextResponse } from "next/server";
import { getJob } from "@/lib/server/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { jobId: string } },
) {
  const job = getJob(params.jobId);
  if (!job) {
    return NextResponse.json({ error: "unknown job" }, { status: 404 });
  }

  return NextResponse.json({
    state: job.state,
    error: job.error ?? null,
    summary: job.report?.summary ?? null,
    issues: job.report?.issues ?? [],
    executiveSummary: job.report?.executiveSummary ?? null,
    confidenceNotes: job.report?.confidenceNotes ?? null,
  });
}
