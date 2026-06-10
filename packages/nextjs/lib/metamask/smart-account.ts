import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
// Import from @metamask/smart-accounts-kit
import { config } from "~~/lib/config";

export function createOrchestratorClient() {
  const account = privateKeyToAccount(config.orchestratorPrivateKey as `0x${string}`);
  return createWalletClient({
    account,
    chain: base,
    transport: http(config.rpcUrl),
  });
}

export function createPublicBaseClient() {
  return createPublicClient({
    chain: base,
    transport: http(config.rpcUrl),
  });
}
