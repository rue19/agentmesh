/**
 * AgentMesh Constants
 *
 * Central configuration for the AgentMesh multi-agent system.
 * Includes contract addresses, ABIs, and API endpoints.
 *
 * Chain: Base Sepolia (Day 1) → Base Mainnet (Day 2)
 */
import { parseUnits } from "viem";
import { base, baseSepolia } from "viem/chains";

// ──────────────────────────────────────────────
// Chain Configuration
// ──────────────────────────────────────────────

export const TARGET_CHAIN = baseSepolia;
export const TARGET_CHAIN_ID = baseSepolia.id; // 84532
export const IS_TESTNET = true;

// ──────────────────────────────────────────────
// Contract Addresses (Base Sepolia)
// ──────────────────────────────────────────────

/** USDC on Base Sepolia — Circle's official testnet deployment */
export const USDC_ADDRESS = "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as const;

/** USDC on Base Mainnet — for Day 2 */
export const USDC_MAINNET_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as const;

/** USDC decimals */
export const USDC_DECIMALS = 6;

// ──────────────────────────────────────────────
// Permission / Delegation Config (ERC-7715)
// ──────────────────────────────────────────────

/** Maximum USDC the user grants to the orchestrator */
export const PERMISSION_AMOUNT = parseUnits("10", USDC_DECIMALS); // 10 USDC

/** Permission period: 1 day in seconds */
export const PERMISSION_PERIOD = 86400;

/** Maximum number of calls allowed under the delegation */
export const MAX_DELEGATION_CALLS = 100n;

/**
 * Deterministic salt for the orchestrator session account.
 * Using a fixed salt means the same owner EOA always produces the same
 * smart account address — critical for redelegation reuse.
 */
export const ORCHESTRATOR_SALT = "0x4167656e744d657368" as const; // "AgentMesh" in hex

// ──────────────────────────────────────────────
// Venice AI Configuration
// ──────────────────────────────────────────────

export const VENICE_API_BASE = process.env.NEXT_PUBLIC_VENICE_API_URL || "https://api.venice.ai/api/v1";
export const VENICE_CHAT_URL = `${VENICE_API_BASE}/chat/completions`;
export const VENICE_IMAGE_URL = `${VENICE_API_BASE}/image/generate`;

/** Default models */
export const VENICE_CHAT_MODEL = "llama-3.3-70b";
export const VENICE_IMAGE_MODEL = "flux-dev";

/** Estimated cost per Venice call in USDC (6 decimal micro-units) */
export const ESTIMATED_CHAT_COST = parseUnits("0.01", USDC_DECIMALS);
export const ESTIMATED_IMAGE_COST = parseUnits("0.05", USDC_DECIMALS);

// ──────────────────────────────────────────────
// 1Shot Relayer
// ──────────────────────────────────────────────

export const ONESHOT_RELAYER_URL = "https://relayer.1shotapi.com";

// ──────────────────────────────────────────────
// x402 Protocol
// ──────────────────────────────────────────────

/** Network identifier in CAIP-2 format */
export const CAIP2_NETWORK = `eip155:${TARGET_CHAIN_ID}`;
export const CAIP2_NETWORK_MAINNET = `eip155:${base.id}`;

// ──────────────────────────────────────────────
// Minimal ERC-20 ABI (just what we need)
// ──────────────────────────────────────────────

export const ERC20_ABI = [
  {
    name: "transfer",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "decimals",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
  },
  // EIP-3009: transferWithAuthorization (used by x402 for gasless USDC transfers)
  {
    name: "transferWithAuthorization",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "from", type: "address" },
      { name: "to", type: "address" },
      { name: "value", type: "uint256" },
      { name: "validAfter", type: "uint256" },
      { name: "validBefore", type: "uint256" },
      { name: "nonce", type: "bytes32" },
      { name: "v", type: "uint8" },
      { name: "r", type: "bytes32" },
      { name: "s", type: "bytes32" },
    ],
    outputs: [],
  },
] as const;

// ──────────────────────────────────────────────
// Agent Labels (for UI + logs)
// ──────────────────────────────────────────────

export const AGENT_NAMES = {
  orchestrator: "Orchestrator",
  webScraper: "WebScraper",
  summarizer: "Summarizer",
  imageGen: "ImageGen",
} as const;

export type AgentName = keyof typeof AGENT_NAMES;
