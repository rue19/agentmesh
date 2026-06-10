/**
 * x402 Payment Handler
 *
 * Implements the x402 HTTP 402 payment protocol for AgentMesh.
 *
 * Flow:
 * 1. Agent makes a request to Venice AI
 * 2. Venice responds with HTTP 402 + payment requirements
 * 3. This handler parses the requirements (amount, token, recipient)
 * 4. Signs a USDC transferWithAuthorization (EIP-3009) using delegated permission
 * 5. Encodes the payment proof into the X-PAYMENT header
 * 6. Agent retries the request with payment attached
 *
 * ERC-7710 Integration:
 * The orchestrator holds a delegation from the user's smart account.
 * Instead of signing directly, we redeem the delegation to authorize
 * the USDC transfer. This means the user's smart account pays, but
 * the orchestrator controls the flow.
 *
 * @see https://x402.org — x402 protocol specification
 * @see https://eips.ethereum.org/EIPS/eip-3009 — EIP-3009 transferWithAuthorization
 */
import { type Address, type Hash, type Hex, encodeFunctionData, formatUnits, keccak256, parseUnits, toHex } from "viem";
import type { PaymentRecord, X402PaymentOption, X402PaymentProof, X402PaymentRequired } from "~~/agents/types";
import { CAIP2_NETWORK, ERC20_ABI, USDC_ADDRESS, USDC_DECIMALS } from "~~/lib/constants";

/**
 * Parse a 402 response into typed payment requirements.
 *
 * The x402 protocol returns payment details either in:
 * - Response body JSON (preferred)
 * - `PAYMENT-REQUIRED` header (base64-encoded JSON)
 *
 * @param response - The HTTP 402 response from Venice
 * @returns Parsed payment requirements, or null if unparseable
 */
export async function parsePaymentRequired(response: Response): Promise<X402PaymentRequired | null> {
  try {
    // Try parsing from response body first (most common)
    const body = await response.json();

    if (body.x402Version && body.accepts) {
      return body as X402PaymentRequired;
    }

    // Fallback: check PAYMENT-REQUIRED header
    const headerValue = response.headers.get("PAYMENT-REQUIRED") || response.headers.get("x-payment-required");
    if (headerValue) {
      const decoded = JSON.parse(atob(headerValue));
      return decoded as X402PaymentRequired;
    }

    console.warn("[x402] 402 response received but no payment requirements found in body or headers");
    return null;
  } catch (err) {
    console.error("[x402] Failed to parse 402 payment requirements:", err);
    return null;
  }
}

/**
 * Select the best payment option from the 402 response.
 *
 * Prefers:
 * 1. USDC on our target chain (Base Sepolia)
 * 2. Any USDC option
 * 3. First available option
 */
export function selectPaymentOption(requirements: X402PaymentRequired): X402PaymentOption | null {
  const { accepts } = requirements;

  if (!accepts || accepts.length === 0) {
    console.error("[x402] No payment options available");
    return null;
  }

  // Prefer USDC on our target chain
  const preferredOption = accepts.find(
    opt => opt.network === CAIP2_NETWORK && opt.extra?.token?.toLowerCase() === USDC_ADDRESS.toLowerCase(),
  );
  if (preferredOption) return preferredOption;

  // Fallback: any USDC option
  const usdcOption = accepts.find(opt => opt.extra?.name === "USDC");
  if (usdcOption) return usdcOption;

  // Last resort: first option
  console.warn("[x402] No USDC option found, using first available");
  return accepts[0];
}

/**
 * Generate a random nonce for EIP-3009 transferWithAuthorization.
 */
function generateNonce(): Hex {
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  return keccak256(toHex(randomBytes));
}

/**
 * Create a signed payment proof for the x402 protocol.
 *
 * This builds an EIP-3009 `transferWithAuthorization` payload that allows
 * gasless USDC transfers. The authorization is signed by the delegated account.
 *
 * In the full ERC-7710 flow (Day 2):
 * - The user's smart account is the `from` address
 * - The orchestrator redeems the delegation to sign on behalf of the user
 * - The USDC is transferred from user's smart account to Venice's payTo address
 *
 * For Day 1 (demo):
 * - We simulate the payment signing flow
 * - The actual delegation redemption requires the smart account to be deployed
 *
 * @param paymentOption - The selected payment option from the 402 response
 * @param fromAddress - The address paying (user's smart account or orchestrator)
 * @param signerFn - Function to sign the authorization (uses delegation)
 * @returns Payment proof ready for the X-PAYMENT header
 */
export async function createPaymentProof(
  paymentOption: X402PaymentOption,
  fromAddress: Address,
  signerFn?: (data: Hex) => Promise<Hex>,
): Promise<{ proof: X402PaymentProof; paymentRecord: Partial<PaymentRecord> }> {
  const now = Math.floor(Date.now() / 1000);
  const nonce = generateNonce();
  const amount = paymentOption.maxAmountRequired;

  // Build the authorization object (EIP-3009)
  const authorization = {
    from: fromAddress,
    to: paymentOption.payTo,
    value: amount,
    validAfter: now.toString(),
    validBefore: (now + 3600).toString(), // Valid for 1 hour
    nonce,
  };

  // Sign the authorization
  // In production, this would use the delegation toolkit to sign via the smart account
  let signature: Hex = "0x";
  if (signerFn) {
    const dataToSign = encodeFunctionData({
      abi: ERC20_ABI,
      functionName: "transferWithAuthorization",
      args: [
        authorization.from,
        authorization.to,
        BigInt(authorization.value),
        BigInt(authorization.validAfter),
        BigInt(authorization.validBefore),
        authorization.nonce as Hex,
        0, // v placeholder
        "0x0000000000000000000000000000000000000000000000000000000000000000" as Hex, // r placeholder
        "0x0000000000000000000000000000000000000000000000000000000000000000" as Hex, // s placeholder
      ],
    });
    try {
      signature = await signerFn(dataToSign);
    } catch (err) {
      console.warn("[x402] Signing failed, using simulated signature:", err);
      signature = "0xsimulated" as Hex;
    }
  } else {
    // Day 1: Simulated signature for demo
    signature = "0xsimulated" as Hex;
  }

  const proof: X402PaymentProof = {
    x402Version: 1,
    scheme: "exact",
    network: paymentOption.network,
    payload: {
      signature,
      authorization,
    },
  };

  const paymentRecord: Partial<PaymentRecord> = {
    amountUSDC: formatUnits(BigInt(amount), USDC_DECIMALS),
    amountRaw: BigInt(amount),
    timestamp: Date.now(),
    status: signerFn ? "pending" : "simulated",
  };

  return { proof, paymentRecord };
}

/**
 * Encode a payment proof into a base64 string for the X-PAYMENT header.
 */
export function encodePaymentHeader(proof: X402PaymentProof): string {
  // Convert BigInt values to strings for JSON serialization
  const serializable = JSON.parse(
    JSON.stringify(proof, (_, value) => (typeof value === "bigint" ? value.toString() : value)),
  );
  return btoa(JSON.stringify(serializable));
}

/**
 * Create a simulated payment record for when x402 is not available.
 * Used for Day 1 demo when Venice doesn't support x402 on testnet.
 */
export function createSimulatedPayment(agent: string, endpoint: string, amount: string): PaymentRecord {
  return {
    agent,
    endpoint,
    amountUSDC: amount,
    amountRaw: parseUnits(amount, USDC_DECIMALS),
    txHash: `0x${Array(64).fill("0").join("")}` as Hash,
    timestamp: Date.now(),
    status: "simulated",
  };
}
