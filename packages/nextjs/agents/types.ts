/**
 * AgentMesh Types
 *
 * Shared type definitions used across the orchestrator, sub-agents,
 * Venice client, and UI components.
 */
import type { Address, Hash, Hex } from "viem";

// ──────────────────────────────────────────────
// Payment Records
// ──────────────────────────────────────────────

/**
 * A record of a single payment made to Venice AI via x402.
 * Logged in the console and displayed in the UI.
 */
export interface PaymentRecord {
  /** Which agent initiated this payment */
  agent: string;
  /** Venice endpoint called (chat/image) */
  endpoint: string;
  /** USDC amount in human-readable format (e.g., "0.05") */
  amountUSDC: string;
  /** USDC amount in raw units (6 decimals) */
  amountRaw: bigint;
  /** Transaction hash on Base Sepolia */
  txHash: Hash | null;
  /** Timestamp of the payment */
  timestamp: number;
  /** Status of the payment */
  status: "pending" | "confirmed" | "failed" | "simulated";
}

// ──────────────────────────────────────────────
// Agent Results
// ──────────────────────────────────────────────

/**
 * Result from any sub-agent execution.
 * Each agent returns its output plus any payments made.
 */
export interface AgentResult {
  /** Name of the agent that produced this result */
  agent: string;
  /** Whether the agent succeeded */
  success: boolean;
  /** The output content (text for scraper/summarizer, URL/base64 for imageGen) */
  output: string;
  /** Any error message if the agent failed */
  error?: string;
  /** Payment records for Venice API calls made by this agent */
  payments: PaymentRecord[];
  /** Execution time in milliseconds */
  executionTimeMs: number;
}

// ──────────────────────────────────────────────
// Sub-Task Definitions
// ──────────────────────────────────────────────

/** A sub-task dispatched by the orchestrator to a sub-agent */
export interface SubTask {
  /** Which agent should handle this */
  agentType: "webScraper" | "summarizer" | "imageGen";
  /** The query/prompt for this specific agent */
  prompt: string;
  /** Optional context from previous agents (e.g., scraper output for summarizer) */
  context?: string;
}

// ──────────────────────────────────────────────
// Research Report
// ──────────────────────────────────────────────

/**
 * The final output of OrchestratorAgent.research().
 * Combines results from all 3 sub-agents into one report.
 */
export interface ResearchReport {
  /** Original user query */
  query: string;
  /** WebScraper agent result — raw research data */
  scrapeResult: AgentResult;
  /** Summarizer agent result — condensed summary */
  summaryResult: AgentResult;
  /** ImageGen agent result — generated visualization */
  imageResult: AgentResult;
  /** Total USDC spent across all agents */
  totalUSDCSpent: string;
  /** All payment records combined */
  allPayments: PaymentRecord[];
  /** Total execution time in ms */
  totalTimeMs: number;
}

// ──────────────────────────────────────────────
// Delegation / Permission State
// ──────────────────────────────────────────────

/**
 * Represents the user's granted permission (ERC-7715 delegation).
 * Stored in React state and passed to the orchestrator.
 */
export interface DelegationState {
  /** Whether a permission has been granted */
  isGranted: boolean;
  /** The signed delegation object from the delegation toolkit */

  signedDelegation: any | null;
  /** The orchestrator's smart account address */
  orchestratorAddress: Address | null;
  /** The user's smart account address (delegator) */
  delegatorAddress: Address | null;
  /** Maximum USDC allowed (human-readable) */
  maxAllowance: string;
  /** When the permission expires (unix timestamp) */
  expiresAt: number;
  /** Remaining USDC allowance (decremented as agents spend) */
  remainingAllowance: string;
}

// ──────────────────────────────────────────────
// x402 Payment Types
// ──────────────────────────────────────────────

/**
 * Payment requirements received from a 402 response.
 * Parsed from the response body or PAYMENT-REQUIRED header.
 */
export interface X402PaymentRequired {
  x402Version: number;
  accepts: X402PaymentOption[];
}

/** A single payment option from a 402 response */
export interface X402PaymentOption {
  scheme: "exact" | "upto";
  network: string; // CAIP-2 format: "eip155:84532"
  maxAmountRequired: string;
  resource: string;
  description?: string;
  mimeType?: string;
  payTo: Address;
  extra?: {
    name: string;
    version: string;
    chainId: number;
    token: Address;
  };
}

/**
 * Payment proof sent back to the server in the X-PAYMENT header.
 */
export interface X402PaymentProof {
  x402Version: number;
  scheme: "exact";
  network: string;
  payload: {
    signature: Hex;
    authorization: {
      from: Address;
      to: Address;
      value: string;
      validAfter: string;
      validBefore: string;
      nonce: Hex;
    };
  };
}

// ──────────────────────────────────────────────
// Venice API Types
// ──────────────────────────────────────────────

/** Venice chat completion request body */
export interface VeniceChatRequest {
  model: string;
  messages: { role: "system" | "user" | "assistant"; content: string }[];
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
}

/** Venice chat completion response */
export interface VeniceChatResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: {
    index: number;
    message: { role: string; content: string };
    finish_reason: string;
  }[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/** Venice image generation request body */
export interface VeniceImageRequest {
  model: string;
  prompt: string;
  width?: number;
  height?: number;
  steps?: number;
  format?: "png" | "webp" | "jpg";
  safe_mode?: boolean;
}

/** Venice image generation response */
export interface VeniceImageResponse {
  images: {
    url?: string;
    b64_json?: string;
  }[];
}

// ──────────────────────────────────────────────
// 1Shot Relayer Types
// ──────────────────────────────────────────────

export interface RelayerSubmission {
  to: Address;
  data: Hex;
  value: string;
}

export interface RelayerResult {
  txHash: Hash;
  webhookUrl?: string;
  status: "submitted" | "confirmed" | "failed";
}

// ──────────────────────────────────────────────
// UI State
// ──────────────────────────────────────────────

export type AppPhase =
  | "connect" // User needs to connect wallet
  | "grant" // Wallet connected, need to grant permission
  | "ready" // Permission granted, ready to research
  | "running" // Research in progress
  | "complete"; // Research complete, showing results
