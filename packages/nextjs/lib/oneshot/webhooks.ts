import { createHmac, timingSafeEqual } from "crypto";
import { config } from "~~/lib/config";
import type { OneShotWebhookPayload } from "~~/types";

export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  if (!signatureHeader) return false;
  const expected = createHmac("sha256", config.oneshotWebhookSecret as string)
    .update(rawBody)
    .digest("hex");
  const expectedBuffer = Buffer.from(`sha256=${expected}`);
  const receivedBuffer = Buffer.from(signatureHeader);
  if (expectedBuffer.length !== receivedBuffer.length) return false;
  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

export function parseWebhookPayload(rawBody: string): OneShotWebhookPayload {
  return JSON.parse(rawBody) as OneShotWebhookPayload;
}
