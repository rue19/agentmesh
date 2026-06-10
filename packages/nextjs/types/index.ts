import type { Address, Hash, Hex } from "viem";

// ── Job lifecycle ──────────────────────────────────────────────────────────

export type JobStatus =
  | "created"
  | "permission_pending"
  | "permission_granted"
  | "delegating"
  | "running"
  | "orchestrator_routing"
  | "agents_running"
  | "agents_complete" // all 3 finished
  | "report_generating" // output agent composing final report
  | "complete"
  | "failed";

export type AgentName = "research" | "analysis" | "output";

export type AgentStatus =
  | "idle"
  | "delegating" // orchestrator creating redelegation tx
  | "running" // agent is executing
  | "paying" // agent is sending x402 payment to Venice
  | "complete"
  | "failed";

export interface AgentState {
  name: AgentName;
  status: AgentStatus;
  spendingCap: string; // e.g. "3 USDC/day"
  tasksCompleted: number;
  totalTasks: number;
  lastAction?: string; // human-readable last step e.g. "Fetching Venice /embeddings"
  txHash?: Hash; // most recent on-chain tx
  error?: string;
}

export interface ResearchJob {
  id: string; // uuid
  query: string;
  userAddress: Address;
  orchestratorAddress: Address;
  status: JobStatus;
  createdAt: number; // unix ms
  updatedAt: number;
  agents: Record<AgentName, AgentState>;
  delegation?: {
    hash: Hex; // delegation object hash (ERC-7710)
    txHash?: Hash; // on-chain tx hash
    oneShotIntentId?: string; // 1Shot relay intent ID
  };
  result?: ResearchResult;
  error?: string;
}

export interface ResearchResult {
  summary: string; // markdown report body from Analysis Agent
  sources: SourceDoc[]; // collected + embedded by Research Agent
  coverImageUrl: string; // IPFS or data URL from Output Agent
  tokensUsed: number;
  totalUsdcSpent: string; // e.g. "0.042"
}

export interface SourceDoc {
  url: string;
  title: string;
  snippet: string;
  embedding?: number[]; // 1536-dim from Venice /embeddings
  relevanceScore?: number;
}

// ── 1Shot Relayer types ────────────────────────────────────────────────────

export interface OneShotIntent {
  intentId: string;
  status: "pending" | "submitted" | "confirmed" | "failed";
  txHash?: Hash;
  gasUsed?: string;
  error?: string;
}

export interface OneShotWebhookPayload {
  intentId: string;
  status: OneShotIntent["status"];
  txHash?: Hash;
  chainId: number;
  timestamp: number;
}

// ── Venice types ───────────────────────────────────────────────────────────

export interface VeniceChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface VeniceImageRequest {
  prompt: string;
  model: string; // e.g. 'fluently-xl'
  width: number;
  height: number;
}

// ── API request/response types ─────────────────────────────────────────────

export interface StartResearchRequest {
  query: string;
  userAddress: Address;
  permissionContext: Hex; // encoded ERC-7710 permission context from wallet_grantPermissions
}

export interface StartResearchResponse {
  jobId: string;
  statusUrl: string; // SSE endpoint
}

// ── SSE event types (streamed to frontend) ─────────────────────────────────

export type SSEEvent =
  | { type: "job_update"; data: Pick<ResearchJob, "id" | "status" | "agents" | "updatedAt"> }
  | { type: "tx_confirmed"; data: { intentId: string; txHash: Hash; agent: AgentName } }
  | { type: "result_ready"; data: ResearchResult }
  | { type: "error"; data: { message: string } };
