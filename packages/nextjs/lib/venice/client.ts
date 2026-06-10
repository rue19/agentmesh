import { type Hex, encodeFunctionData, parseAbi } from "viem";
import { config } from "~~/lib/config";
import type { Delegation } from "~~/lib/metamask/delegation";
import { sendTransaction } from "~~/lib/oneshot/relayer";

const USDC_ABI = parseAbi([
  "function transfer(address to, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
]);

export async function veniceRequest(
  endpoint: string,
  payload: object,
  delegation: Delegation,
  jobId: string,
): Promise<any> {
  const url = `${config.veniceApiBase}${endpoint}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (config.veniceApiKey) {
    headers["Authorization"] = `Bearer ${config.veniceApiKey}`;
  }

  // 1. Initial request
  let response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  // 2. Handle 402 Payment Required
  if (response.status === 402) {
    console.log(`[x402] Received 402 Payment Required for ${endpoint}`);

    // Parse requirements (simplified for demo)
    // Real headers: X-Payment-Required or body
    const amountUSDC = "0.01"; // Example amount
    const amountRaw = BigInt(10000); // 0.01 USDC
    const recipient = "0x0000000000000000000000000000000000000000" as `0x${string}`; // Venice payment address

    // Build transferFrom calldata (using delegation)
    const data = encodeFunctionData({
      abi: USDC_ABI,
      functionName: "transferFrom",
      args: [delegation.delegator, recipient, amountRaw],
    });

    // 3. Send via 1Shot
    const { txHash } = await sendTransaction({
      to: config.usdcAddress as `0x${string}`,
      data,
      chainId: config.chainId,
      jobId,
    });

    // 4. Wait for confirmation (polling webhook state or simply waiting for relayer)
    // For demo, we assume relayer success or wait a few seconds
    await new Promise(resolve => setTimeout(resolve, 3000));

    console.log(`[x402] Paid ${amountUSDC} USDC to Venice | Endpoint: ${endpoint} | TxHash: ${txHash}`);

    // 5. Retry with X-Payment header
    const paymentProof = Buffer.from(
      JSON.stringify({
        txHash,
        delegation,
        signature: delegation.signature,
      }),
    ).toString("base64");

    headers["X-Payment"] = paymentProof;

    response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
  }

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Venice error ${response.status}: ${errorBody}`);
  }

  return response.json();
}
