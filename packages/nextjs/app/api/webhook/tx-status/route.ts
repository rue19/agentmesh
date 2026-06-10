import { NextRequest, NextResponse } from "next/server";
import { emitJobEvent } from "~~/lib/jobs/store";
import { parseWebhookPayload, verifyWebhookSignature } from "~~/lib/oneshot/webhooks";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-1shot-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const payload = parseWebhookPayload(rawBody);

  const [jobId, agentName] = payload.intentId.split(":");

  if (jobId && payload.status === "confirmed" && payload.txHash) {
    emitJobEvent(jobId, {
      type: "tx_confirmed",
      data: {
        intentId: payload.intentId,
        txHash: payload.txHash,
        agent: (agentName ?? "research") as "research" | "analysis" | "output",
      },
    });
  }

  return NextResponse.json({ received: true });
}
