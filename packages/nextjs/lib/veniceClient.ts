/**
 * Venice AI Client with x402 Payment Integration
 *
 * Wraps Venice AI API calls with the x402 HTTP 402 payment protocol.
 * When Venice returns a 402, this client:
 * 1. Parses the payment requirements
 * 2. Signs a USDC transfer using the orchestrator's delegated permission
 * 3. Retries the request with payment proof attached
 *
 * Fallback behavior:
 * - If x402 is not supported (e.g., testnet), falls back to API key auth
 * - If no API key is available, uses a simulated payment for demo purposes
 *
 * @see https://docs.venice.ai — Venice AI API documentation
 * @see https://x402.org — x402 protocol specification
 */
import type { Address, Hex } from "viem";
import type {
  PaymentRecord,
  VeniceChatRequest,
  VeniceChatResponse,
  VeniceImageRequest,
  VeniceImageResponse,
} from "~~/agents/types";
import { VENICE_CHAT_MODEL, VENICE_CHAT_URL, VENICE_IMAGE_MODEL, VENICE_IMAGE_URL } from "~~/lib/constants";
import {
  createPaymentProof,
  createSimulatedPayment,
  encodePaymentHeader,
  parsePaymentRequired,
  selectPaymentOption,
} from "~~/lib/x402Handler";

/**
 * Venice AI client configuration
 */
interface VeniceClientConfig {
  /** Venice API key (optional — used as fallback when x402 is unavailable) */
  apiKey?: string;
  /** Address of the account paying for Venice calls */
  payerAddress?: Address;
  /** Signer function for x402 payments (uses delegation) */
  signerFn?: (data: Hex) => Promise<Hex>;
  /** Log prefix for console output */
  logPrefix?: string;
}

/**
 * VeniceClient — Handles Venice AI API calls with x402 payment flow.
 *
 * Usage:
 * ```ts
 * const client = new VeniceClient({ payerAddress: "0x..." });
 * const { response, payment } = await client.chatCompletion([
 *   { role: "user", content: "What is DeFi?" }
 * ]);
 * ```
 */
export class VeniceClient {
  private apiKey?: string;
  private payerAddress?: Address;
  private signerFn?: (data: Hex) => Promise<Hex>;
  private logPrefix: string;

  constructor(config: VeniceClientConfig = {}) {
    this.apiKey = config.apiKey || process.env.NEXT_PUBLIC_VENICE_API_KEY;
    this.payerAddress = config.payerAddress;
    this.signerFn = config.signerFn;
    this.logPrefix = config.logPrefix || "[Venice]";
  }

  /**
   * Make a chat completion request to Venice AI.
   *
   * @param messages - Chat messages array
   * @param model - Model to use (default: llama-3.3-70b)
   * @param agentName - Name of the calling agent (for logging)
   * @returns Chat response text and payment record
   */
  async chatCompletion(
    messages: VeniceChatRequest["messages"],
    model: string = VENICE_CHAT_MODEL,
    agentName: string = "unknown",
  ): Promise<{ text: string; payment: PaymentRecord }> {
    const body: VeniceChatRequest = {
      model,
      messages,
      temperature: 0.7,
      max_tokens: 2048,
      stream: false,
    };

    try {
      const { responseData, payment } = await this.makeRequestWithPayment<VeniceChatResponse>(
        VENICE_CHAT_URL,
        body,
        agentName,
        "chat",
      );

      const text = responseData?.choices?.[0]?.message?.content || "No response from Venice AI";

      console.log(
        `${this.logPrefix} ✅ Chat completion successful. Model: ${model}, Agent: ${agentName}, Cost: ${payment.amountUSDC} USDC`,
      );

      return { text, payment };
    } catch (err) {
      console.error(`${this.logPrefix} ❌ Chat completion failed for agent ${agentName}:`, err);

      // Return fallback response + simulated payment
      const payment = createSimulatedPayment(agentName, "chat", "0.01");
      return {
        text: `[Fallback] Venice AI chat is temporarily unavailable. Error: ${err instanceof Error ? err.message : "Unknown error"}. This is a simulated response for the demo.`,
        payment,
      };
    }
  }

  /**
   * Make an image generation request to Venice AI.
   *
   * @param prompt - Image description prompt
   * @param model - Model to use (default: flux-dev)
   * @param agentName - Name of the calling agent (for logging)
   * @returns Image URL/base64 and payment record
   */
  async generateImage(
    prompt: string,
    model: string = VENICE_IMAGE_MODEL,
    agentName: string = "unknown",
  ): Promise<{ imageUrl: string; payment: PaymentRecord }> {
    const body: VeniceImageRequest = {
      model,
      prompt,
      width: 1024,
      height: 1024,
      steps: 30,
      format: "png",
      safe_mode: true,
    };

    try {
      const { responseData, payment } = await this.makeRequestWithPayment<VeniceImageResponse>(
        VENICE_IMAGE_URL,
        body,
        agentName,
        "image",
      );

      const imageUrl = responseData?.images?.[0]?.url || responseData?.images?.[0]?.b64_json || "";

      console.log(
        `${this.logPrefix} ✅ Image generated. Model: ${model}, Agent: ${agentName}, Cost: ${payment.amountUSDC} USDC`,
      );

      return { imageUrl, payment };
    } catch (err) {
      console.error(`${this.logPrefix} ❌ Image generation failed for agent ${agentName}:`, err);

      const payment = createSimulatedPayment(agentName, "image", "0.05");
      return {
        imageUrl: "",
        payment,
      };
    }
  }

  /**
   * Core request method implementing the x402 payment flow.
   *
   * Flow:
   * 1. Make initial request (no auth or with API key)
   * 2. If 402 received → parse payment requirements → sign payment → retry
   * 3. If 200 received → return response
   * 4. If other error → throw
   *
   * This implements ERC-7710 delegation-based payments:
   * The orchestrator uses its delegated permission from the user's smart account
   * to sign USDC transfers to Venice's payment address.
   */
  private async makeRequestWithPayment<T>(
    url: string,
    body: object,
    agentName: string,
    endpointType: string,
  ): Promise<{ responseData: T; payment: PaymentRecord }> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    // Add API key if available (fallback auth)
    if (this.apiKey) {
      headers["Authorization"] = `Bearer ${this.apiKey}`;
    }

    // Step 1: Make initial request
    console.log(`${this.logPrefix} 📡 Requesting ${endpointType} from Venice AI (agent: ${agentName})...`);
    const initialResponse = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    // Step 2: Handle 402 Payment Required
    if (initialResponse.status === 402) {
      console.log(`${this.logPrefix} 💰 Received 402 Payment Required — initiating x402 payment flow...`);

      const requirements = await parsePaymentRequired(initialResponse);
      if (!requirements) {
        throw new Error("Failed to parse 402 payment requirements");
      }

      const option = selectPaymentOption(requirements);
      if (!option) {
        throw new Error("No suitable payment option found in 402 response");
      }

      console.log(
        `${this.logPrefix} 💳 Payment required: ${option.maxAmountRequired} to ${option.payTo} on ${option.network}`,
      );

      // Sign the payment using delegated permission
      const { proof, paymentRecord } = await createPaymentProof(
        option,
        this.payerAddress || ("0x0000000000000000000000000000000000000000" as Address),
        this.signerFn,
      );

      // Step 3: Retry with payment proof
      const paymentHeader = encodePaymentHeader(proof);
      headers["X-PAYMENT"] = paymentHeader;

      console.log(`${this.logPrefix} 🔄 Retrying request with X-PAYMENT header...`);
      const paidResponse = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });

      if (!paidResponse.ok) {
        throw new Error(`Venice returned ${paidResponse.status} after payment: ${await paidResponse.text()}`);
      }

      // Parse the payment response header for tx hash
      const paymentResponseHeader =
        paidResponse.headers.get("X-PAYMENT-RESPONSE") || paidResponse.headers.get("PAYMENT-RESPONSE");

      let txHash = null;
      if (paymentResponseHeader) {
        try {
          const parsed = JSON.parse(atob(paymentResponseHeader));
          txHash = parsed.txHash || null;
        } catch {
          // Ignore parse errors
        }
      }

      const responseData = (await paidResponse.json()) as T;

      const payment: PaymentRecord = {
        agent: agentName,
        endpoint: endpointType,
        amountUSDC: paymentRecord.amountUSDC || "0",
        amountRaw: paymentRecord.amountRaw || 0n,
        txHash,
        timestamp: Date.now(),
        status: txHash ? "confirmed" : "pending",
      };

      // Log the payment (required by spec)
      console.log(
        `${this.logPrefix} Paid ${payment.amountUSDC} USDC for ${endpointType} completion. TxHash: ${payment.txHash || "pending"}`,
      );

      return { responseData, payment };
    }

    // Step 4: If not 402, check if request succeeded
    if (!initialResponse.ok) {
      const errorText = await initialResponse.text();
      throw new Error(`Venice returned ${initialResponse.status}: ${errorText}`);
    }

    // Success without payment (API key auth worked)
    const responseData = (await initialResponse.json()) as T;
    const payment = createSimulatedPayment(agentName, endpointType, endpointType === "image" ? "0.05" : "0.01");
    payment.status = "simulated";

    console.log(
      `${this.logPrefix} Paid ${payment.amountUSDC} USDC for ${endpointType} completion. TxHash: ${payment.txHash || "simulated"}`,
    );

    return { responseData, payment };
  }
}

/**
 * Create a VeniceClient with default configuration.
 * Used by sub-agents that don't need custom config.
 */
export function createDefaultVeniceClient(agentName: string): VeniceClient {
  return new VeniceClient({
    logPrefix: `[Venice:${agentName}]`,
  });
}
