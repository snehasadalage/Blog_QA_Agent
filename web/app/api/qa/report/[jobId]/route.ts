import { readFile } from "node:fs/promises";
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
  if (!job.report) {
    return NextResponse.json({ error: `job not ready (state=${job.state})` }, { status: 409 });
  }

  const content = await readFile(job.report.reportPath);
  return new Response(content, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${job.report.reportFilename}"`,
    },
  });
}
