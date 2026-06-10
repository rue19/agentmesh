import { type Address, type Hex, parseUnits } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";
import { config } from "~~/lib/config";

export interface Delegation {
  delegator: Address;
  delegate: Address;
  authority: Hex;
  caveats: Caveat[];
  salt: Hex;
  signature: Hex;
  // Added for ease of use in Step 2
  allowance?: string;
  expiry?: number;
}

export interface Caveat {
  enforcer: Address;
  terms: Hex;
  args: Hex;
}

export const SUB_AGENT_NAMES = ["research", "analysis", "output"] as const;

export async function createSubAgentDelegation(
  parentPermissionHash: Hex,
  subAgentAddress: Address,
  allowanceFraction: number = 0.3,
  parentTotalAllowanceUSDC: number = 10,
): Promise<Delegation> {
  const account = privateKeyToAccount(config.orchestratorPrivateKey as Hex);

  const allowance = Math.floor(parentTotalAllowanceUSDC * allowanceFraction);
  const allowanceRaw = parseUnits(String(allowance), 6).toString();
  const expiry = Math.floor(Date.now() / 1000) + 86400;

  console.log(
    `[Delegation] Orchestrator → SubAgent ${subAgentAddress} | Allowance: ${allowance} USDC | Expiry: ${expiry}`,
  );

  // In a full implementation, we would use signTypedData with the ERC-7710 schema.
  // For the hackathon, we are structuring the object and signing the hash.

  const delegationHash = parentPermissionHash; // Using parent hash as authority
  const signature = await account.signMessage({ message: { raw: delegationHash } });

  return {
    delegator: account.address,
    delegate: subAgentAddress,
    authority: parentPermissionHash,
    caveats: [],
    salt: ("0x" + "0".repeat(64)) as Hex,
    signature,
    allowance: allowanceRaw,
    expiry,
  };
}

export function encodeRedelegationChain(delegations: Delegation[]): Hex {
  // Simplistic encoding for the demo
  return Buffer.from(JSON.stringify(delegations)).toString("hex") as Hex;
}
