import { NextResponse } from "next/server";
import { getJob, subscribe } from "@/lib/server/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function toSseChunk(eventName: string, payload: unknown) {
  return `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
}

export async function GET(
  _request: Request,
  { params }: { params: { jobId: string } },
) {
  const job = getJob(params.jobId);
  if (!job) {
    return NextResponse.json({ error: "unknown job" }, { status: 404 });
  }

  const encoder = new TextEncoder();
  let unsubscribe = () => {};
  let keepAlive: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          toSseChunk("progress", {
            type: "progress",
            stage: "init",
            message: `Job ${params.jobId} started`,
            progress: 0,
          }),
        ),
      );

      for (const event of job.events) {
        controller.enqueue(encoder.encode(toSseChunk(event.type, event)));
      }

      if (job.state === "done" || job.state === "error") {
        controller.close();
        return;
      }

      unsubscribe = subscribe(params.jobId, (event) => {
        controller.enqueue(encoder.encode(toSseChunk(event.type, event)));
        if (event.type === "done" || event.type === "error") {
          unsubscribe();
          if (keepAlive) clearInterval(keepAlive);
          controller.close();
        }
      });

      keepAlive = setInterval(() => {
        controller.enqueue(encoder.encode(": keep-alive\n\n"));
      }, 15000);
    },
    cancel() {
      if (keepAlive) clearInterval(keepAlive);
      unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
