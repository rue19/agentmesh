import { NextRequest } from "next/server";
import { getJob, subscribeToJob } from "~~/lib/jobs/store";
import type { SSEEvent } from "~~/types";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const job = getJob(jobId);

  if (!job) {
    return new Response("Job not found", { status: 404 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const initial: SSEEvent = {
        type: "job_update",
        data: { id: job.id, status: job.status, agents: job.agents, updatedAt: job.updatedAt },
      };
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(initial)}\n\n`));

      if (job.status === "complete" && job.result) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "result_ready", data: job.result })}\n\n`));
        controller.close();
        return;
      }

      const unsubscribe = subscribeToJob(jobId, event => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
          if (event.type === "result_ready" || event.type === "error") {
            unsubscribe();
            controller.close();
          }
        } catch {
          unsubscribe();
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
