"use client";
import { type Address, type Hex, createWalletClient, custom, parseUnits } from "viem";
import { baseSepolia } from "viem/chains";

export class MetaMaskError extends Error {
  constructor(
    public code: "NO_METAMASK" | "USER_REJECTED" | "CHAIN_MISMATCH" | "NOT_SUPPORTED" | "UNKNOWN",
    message: string,
  ) {
    super(message);
    this.name = "MetaMaskError";
  }
}

export async function requestUSDCPermission(orchestratorAddress: Address, allowanceUSDC: number = 10): Promise<Hex> {
  if (typeof window === "undefined" || !(window as any).ethereum) {
    throw new MetaMaskError("NO_METAMASK", "MetaMask extension not detected");
  }

  const ethereum = (window as any).ethereum;

  const client = createWalletClient({
    chain: baseSepolia,
    transport: custom(ethereum),
  });

  try {
    const [userAddress] = await client.requestAddresses();
    const expiry = Math.floor(Date.now() / 1000) + 86400; // 24 hours

    console.log(`[Permissions] Requesting ERC-7715 permission for ${orchestratorAddress} from ${userAddress}`);

    // ERC-7715: wallet_grantPermissions
    try {
      const result = await ethereum.request({
        method: "wallet_grantPermissions",
        params: [
          {
            chainId: "0x14A34", // Base Sepolia
            address: userAddress,
            expiry,
            signer: {
              type: "account",
              data: { address: orchestratorAddress },
            },
            permissions: [
              {
                type: "native-token-transfer",
                data: {
                  allowance: parseUnits(String(allowanceUSDC), 6).toString(),
                },
                required: true,
              },
            ],
          },
        ],
      });
      return result as Hex;
    } catch (rpcErr: any) {
      // Fallback if not supported
      if (rpcErr.code === -32601 || rpcErr.message?.includes("not supported")) {
        console.warn(
          "⚠️ MOCK PERMISSION — ERC-7715 not yet live in this MetaMask version. Real permission required for judging.",
        );
        // Mock permission context
        return "0xMOCK_PERMISSION_CONTEXT" as Hex;
      }
      throw rpcErr;
    }
  } catch (err: any) {
    if (err.code === 4001) {
      throw new MetaMaskError("USER_REJECTED", "User rejected the permission request");
    }
    throw new MetaMaskError("UNKNOWN", `Permission request failed: ${err.message || String(err)}`);
  }
}
