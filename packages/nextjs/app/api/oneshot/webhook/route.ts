import { NextRequest, NextResponse } from "next/server";
import { emitJobEvent } from "~~/lib/jobs/store";

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get("jobId");

  if (!jobId) {
    return NextResponse.json({ error: "Missing jobId" }, { status: 400 });
  }

  const payload = await req.json();
  console.log(`[1Shot Webhook] Received update for job ${jobId}: ${payload.status}`);

  if (payload.status === "confirmed") {
    emitJobEvent(jobId, {
      type: "tx_confirmed",
      data: {
        intentId: payload.txHash,
        txHash: payload.txHash,
        agent: "research", // Simplified
      },
    });
  }

  return NextResponse.json({ ok: true });
}
