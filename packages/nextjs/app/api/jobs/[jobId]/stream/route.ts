import { NextRequest } from "next/server";
import { getJob, subscribeToJob } from "~~/lib/jobs/store";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const job = getJob(jobId);

  if (!job) return new Response("Job not found", { status: 404 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const initial = `data: ${JSON.stringify(job)}\n\n`;
      controller.enqueue(encoder.encode(initial));

      const unsubscribe = subscribeToJob(jobId, event => {
        const data = `data: ${JSON.stringify(event)}\n\n`;
        controller.enqueue(encoder.encode(data));

        if (event.type === "result_ready" || event.type === "error") {
          unsubscribe();
          controller.close();
        }
      });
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
