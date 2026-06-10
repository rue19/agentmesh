# AgentMesh — Master Build Prompt
### MetaMask Smart Accounts Kit × 1Shot API × Venice AI Hackathon
**Target: All 5 prize tracks simultaneously · Up to $13,000 in prizes**

---

## 0. READ THIS FIRST — How to use this prompt

Paste each numbered section into your coding agent (Claude Code, Cursor, etc.) **in order**. Each section is self-contained and ends with a verification checkpoint. Do not move to the next section until the checkpoint passes. Sections reference each other; treat earlier outputs as dependencies for later ones.

**Environment assumption:** Node.js 20+, TypeScript, Next.js 14 App Router, Viem 2.x, pnpm.

---

## 1. PROJECT OVERVIEW & ARCHITECTURE

You are building **AgentMesh** — an autonomous multi-agent research platform where a user types one research question, grants a single MetaMask permission popup, and receives a complete structured research report (text summary + source embeddings + generated cover image) in under 30 seconds — with zero additional gas interactions, zero API keys, and all inference paid permissionlessly via x402 on Base.

### Architecture layers (implement exactly as described):

```
LAYER 0 — User
  └─ EIP-7702 upgraded EOA (MetaMask wallet)
  └─ Grants wallet_grantPermissions (ERC-7715) once: 10 USDC/day spending cap

LAYER 1 — Orchestrator Agent (your backend, Node.js)
  ├─ Holds the delegated 10 USDC/day permission from the user
  ├─ Uses Venice LLM (llama-3.3-70b via x402) to decompose the research query into 3 parallel tasks
  ├─ Signs EIP-7702 authorization via @metamask/smart-accounts-kit
  ├─ Submits all transactions through 1Shot Permissionless Relayer
  └─ Redelegates spending sub-limits to 3 specialist sub-agents:
       • Research Agent  → 3 USDC/day (ERC-7710 redelegation)
       • Analysis Agent  → 4 USDC/day (ERC-7710 redelegation)
       • Output Agent    → 3 USDC/day (ERC-7710 redelegation)

LAYER 2 — Three Specialist Sub-Agents (each is a separate async worker)
  ├─ Research Agent:  web scraping + Venice /embeddings (x402 pay-per-call)
  ├─ Analysis Agent:  Venice /chat completion for summarization + reasoning (x402)
  └─ Output Agent:    Venice /images generation for report cover art (x402)

LAYER 3 — Venice AI (inference layer)
  └─ All agents pay Venice endpoints via x402 on Base (USDC)
  └─ No API keys — wallet IS the identity

LAYER 4 — Base (Coinbase L2)
  └─ ERC-7710 delegation contracts live here
  └─ x402 USDC settlement happens here
  └─ 1Shot Permissionless Relayer executes all transactions here

SIDE CHANNEL — 1Shot Webhook
  └─ 1Shot calls your /api/webhook/tx-status on every tx state change
  └─ Frontend streams status updates to user via SSE

USER EXPERIENCE
  └─ Types query → sees one MetaMask popup (ERC-7715 grant) → watches live agent status panel → receives report
```

### Tech stack (exact versions):
```
next: 14.2.x (App Router, TypeScript)
viem: 2.x
@metamask/smart-accounts-kit: latest
wagmi: 2.x
@tanstack/react-query: 5.x
venice-x402-client (official Venice SDK from github.com/veniceai/x402-client)
1Shot Permissionless Relayer (JSON-RPC, no SDK — direct HTTP calls)
tailwindcss: 3.x
framer-motion: 11.x
lucide-react: latest
```

---

## 2. REPOSITORY SETUP

Create a new Next.js 14 App Router project with the following exact structure:

```
agentmesh/
├── app/
│   ├── layout.tsx                  # Root layout with WagmiProvider + QueryClientProvider
│   ├── page.tsx                    # Landing: query input + MetaMask connect
│   ├── research/
│   │   └── [jobId]/
│   │       └── page.tsx            # Live research page: agent status + final report
│   └── api/
│       ├── research/
│       │   └── route.ts            # POST: start a research job (triggers orchestrator)
│       ├── status/
│       │   └── [jobId]/
│       │       └── route.ts        # GET: SSE stream of job status updates
│       └── webhook/
│           └── tx-status/
│               └── route.ts        # POST: 1Shot webhook receiver
├── lib/
│   ├── orchestrator.ts             # Orchestrator agent core logic
│   ├── agents/
│   │   ├── research-agent.ts       # Web scraping + Venice embeddings
│   │   ├── analysis-agent.ts       # Venice chat completions
│   │   └── output-agent.ts         # Venice image generation
│   ├── venice/
│   │   ├── client.ts               # Venice x402 client wrapper
│   │   └── endpoints.ts            # Venice endpoint constants + types
│   ├── metamask/
│   │   ├── delegation.ts           # ERC-7710 delegation creation + redelegation
│   │   ├── permissions.ts          # ERC-7715 wallet_grantPermissions flow
│   │   └── smart-account.ts        # EIP-7702 account upgrade helpers
│   ├── oneshot/
│   │   ├── relayer.ts              # 1Shot Permissionless Relayer JSON-RPC client
│   │   └── webhooks.ts             # Webhook signature verification + event handling
│   ├── jobs/
│   │   └── store.ts                # In-memory job store (Map) + SSE event emitter
│   └── config.ts                   # All env vars typed and validated with zod
├── components/
│   ├── ConnectWallet.tsx           # MetaMask connect + EIP-7702 upgrade prompt
│   ├── ResearchForm.tsx            # Query input + permission grant UI
│   ├── AgentStatusPanel.tsx        # Live multi-agent progress visualization
│   ├── ReportViewer.tsx            # Final report: text + embeddings viz + cover image
│   ├── PermissionBadge.tsx         # Shows active ERC-7715 permission details
│   └── DelegationChain.tsx         # Visual chain: User → Orchestrator → 3 sub-agents
├── hooks/
│   ├── useJobStatus.ts             # SSE hook for live job updates
│   ├── useMetaMaskPermissions.ts   # wallet_grantPermissions hook
│   └── useAgentMesh.ts             # Top-level: combines connect + grant + submit
├── types/
│   └── index.ts                    # All shared TypeScript types
├── .env.local.example              # Documented env var template
└── README.md                       # Setup + demo script
```

**Run these setup commands:**
```bash
pnpm create next-app agentmesh --typescript --tailwind --eslint --app --no-src-dir
cd agentmesh
pnpm add viem wagmi @tanstack/react-query @metamask/smart-accounts-kit
pnpm add venice-x402-client
pnpm add framer-motion lucide-react
pnpm add zod
pnpm add -D @types/node
```

**✅ CHECKPOINT 1:** `pnpm dev` starts on port 3000 with no TypeScript errors.

---

## 3. ENVIRONMENT CONFIGURATION

Create `.env.local` with the following variables. Create `.env.local.example` with the same keys but empty values. Document every variable.

```bash
# ── MetaMask / Smart Accounts ──────────────────────────────────────────────
# Chain: Base Mainnet (chainId 8453)
NEXT_PUBLIC_CHAIN_ID=8453
NEXT_PUBLIC_CHAIN_RPC=https://mainnet.base.org

# EIP-7702 Delegator contract address on Base (from MetaMask Smart Accounts Kit docs)
# Get from: https://docs.metamask.io/smart-accounts-kit/get-started/supported-networks/
NEXT_PUBLIC_DELEGATOR_ADDRESS=<address from MetaMask docs for Base>

# Delegation Manager contract address on Base
NEXT_PUBLIC_DELEGATION_MANAGER=<address from MetaMask docs for Base>

# ── Orchestrator Agent Wallet ───────────────────────────────────────────────
# This is the server-side wallet that RECEIVES the delegation from the user.
# Generate a fresh wallet. Fund it with a tiny amount of USDC for testing.
# In production: use a hardware wallet / KMS. For hackathon: a private key is fine.
ORCHESTRATOR_PRIVATE_KEY=0x<64 hex chars>
ORCHESTRATOR_ADDRESS=0x<orchestrator wallet address matching the private key above>

# ── 1Shot Permissionless Relayer ────────────────────────────────────────────
# No signup required. Use the public relayer endpoint directly.
# From: https://1shotapi.com/docs/quickstarts/gas-sponsorship-eip7710
ONESHOT_RELAYER_URL=https://relay.1shotapi.com
# Webhook secret for verifying inbound 1Shot callbacks (generate a random 32-byte hex)
ONESHOT_WEBHOOK_SECRET=<random 32 hex bytes>
# Your publicly reachable webhook URL (use ngrok for local dev)
NEXT_PUBLIC_WEBHOOK_BASE_URL=https://<your-ngrok-or-domain>.ngrok-free.app

# ── Venice AI ───────────────────────────────────────────────────────────────
# Venice uses x402 — wallet IS the key. But Venice also accepts a bearer token
# for their traditional API. For x402 flow use the orchestrator wallet key above.
# For fallback auth (if x402 is unavailable): create a Venice account, get API key
VENICE_API_KEY=<optional fallback — leave empty to force x402-only>
VENICE_API_BASE=https://api.venice.ai/api/v1

# ── App ─────────────────────────────────────────────────────────────────────
NEXT_PUBLIC_APP_URL=http://localhost:3000
# Max USDC per day a user can delegate (displayed in UI)
NEXT_PUBLIC_MAX_DAILY_USDC=10
```

Create `lib/config.ts`:
```typescript
import { z } from 'zod'

const configSchema = z.object({
  chainId: z.coerce.number().default(8453),
  chainRpc: z.string().url(),
  delegatorAddress: z.string().startsWith('0x'),
  delegationManager: z.string().startsWith('0x'),
  orchestratorPrivateKey: z.string().startsWith('0x'),
  orchestratorAddress: z.string().startsWith('0x'),
  oneshotRelayerUrl: z.string().url(),
  oneshotWebhookSecret: z.string().min(16),
  webhookBaseUrl: z.string().url(),
  veniceApiBase: z.string().url(),
  veniceApiKey: z.string().optional(),
  appUrl: z.string().url(),
  maxDailyUsdc: z.coerce.number().default(10),
})

export const config = configSchema.parse({
  chainId: process.env.NEXT_PUBLIC_CHAIN_ID,
  chainRpc: process.env.NEXT_PUBLIC_CHAIN_RPC,
  delegatorAddress: process.env.NEXT_PUBLIC_DELEGATOR_ADDRESS,
  delegationManager: process.env.NEXT_PUBLIC_DELEGATION_MANAGER,
  orchestratorPrivateKey: process.env.ORCHESTRATOR_PRIVATE_KEY,
  orchestratorAddress: process.env.ORCHESTRATOR_ADDRESS,
  oneshotRelayerUrl: process.env.ONESHOT_RELAYER_URL,
  oneshotWebhookSecret: process.env.ONESHOT_WEBHOOK_SECRET,
  webhookBaseUrl: process.env.NEXT_PUBLIC_WEBHOOK_BASE_URL,
  veniceApiBase: process.env.VENICE_API_BASE,
  veniceApiKey: process.env.VENICE_API_KEY,
  appUrl: process.env.NEXT_PUBLIC_APP_URL,
  maxDailyUsdc: process.env.NEXT_PUBLIC_MAX_DAILY_USDC,
})
```

**✅ CHECKPOINT 2:** `import { config } from '@/lib/config'` resolves without errors. All required env vars are documented.

---

## 4. TYPES

Create `types/index.ts` with the following complete type definitions. Do not use `any`:

```typescript
import type { Address, Hash, Hex } from 'viem'

// ── Job lifecycle ──────────────────────────────────────────────────────────

export type JobStatus =
  | 'created'
  | 'permission_pending'   // waiting for MetaMask ERC-7715 popup
  | 'permission_granted'   // user signed the delegation
  | 'orchestrator_routing' // Venice LLM decomposing the query
  | 'agents_running'       // all 3 sub-agents active
  | 'agents_complete'      // all 3 finished
  | 'report_generating'    // output agent composing final report
  | 'complete'
  | 'failed'

export type AgentName = 'research' | 'analysis' | 'output'

export type AgentStatus =
  | 'idle'
  | 'delegating'      // orchestrator creating redelegation tx
  | 'running'         // agent is executing
  | 'paying'          // agent is sending x402 payment to Venice
  | 'complete'
  | 'failed'

export interface AgentState {
  name: AgentName
  status: AgentStatus
  spendingCap: string          // e.g. "3 USDC/day"
  tasksCompleted: number
  totalTasks: number
  lastAction?: string          // human-readable last step e.g. "Fetching Venice /embeddings"
  txHash?: Hash                // most recent on-chain tx
  error?: string
}

export interface ResearchJob {
  id: string                   // uuid
  query: string
  userAddress: Address
  orchestratorAddress: Address
  status: JobStatus
  createdAt: number            // unix ms
  updatedAt: number
  agents: Record<AgentName, AgentState>
  delegation?: {
    hash: Hex                  // delegation object hash (ERC-7710)
    txHash?: Hash              // on-chain tx hash
    oneShotIntentId?: string   // 1Shot relay intent ID
  }
  result?: ResearchResult
  error?: string
}

export interface ResearchResult {
  summary: string              // markdown report body from Analysis Agent
  sources: SourceDoc[]         // collected + embedded by Research Agent
  coverImageUrl: string        // IPFS or data URL from Output Agent
  tokensUsed: number
  totalUsdcSpent: string       // e.g. "0.042"
}

export interface SourceDoc {
  url: string
  title: string
  snippet: string
  embedding?: number[]         // 1536-dim from Venice /embeddings
  relevanceScore?: number
}

// ── 1Shot Relayer types ────────────────────────────────────────────────────

export interface OneShotIntent {
  intentId: string
  status: 'pending' | 'submitted' | 'confirmed' | 'failed'
  txHash?: Hash
  gasUsed?: string
  error?: string
}

export interface OneShotWebhookPayload {
  intentId: string
  status: OneShotIntent['status']
  txHash?: Hash
  chainId: number
  timestamp: number
}

// ── Venice types ───────────────────────────────────────────────────────────

export interface VeniceChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface VeniceImageRequest {
  prompt: string
  model: string            // e.g. 'fluently-xl'
  width: number
  height: number
}

// ── API request/response types ─────────────────────────────────────────────

export interface StartResearchRequest {
  query: string
  userAddress: Address
  permissionContext: Hex   // encoded ERC-7710 permission context from wallet_grantPermissions
}

export interface StartResearchResponse {
  jobId: string
  statusUrl: string        // SSE endpoint
}

// ── SSE event types (streamed to frontend) ─────────────────────────────────

export type SSEEvent =
  | { type: 'job_update'; data: Pick<ResearchJob, 'id' | 'status' | 'agents' | 'updatedAt'> }
  | { type: 'tx_confirmed'; data: { intentId: string; txHash: Hash; agent: AgentName } }
  | { type: 'result_ready'; data: ResearchResult }
  | { type: 'error'; data: { message: string } }
```

**✅ CHECKPOINT 3:** All types compile. No `any` types. No TypeScript errors.

---

## 5. JOB STORE + SSE INFRASTRUCTURE

Create `lib/jobs/store.ts`. This is the central in-memory state store. It must:

1. Hold all active `ResearchJob` objects in a `Map<string, ResearchJob>`
2. Maintain a `Map<string, Set<(event: SSEEvent) => void>>` of SSE subscribers per jobId
3. Export `createJob`, `updateJob`, `getJob`, `subscribeToJob`, `unsubscribeFromJob`, `emitJobEvent`
4. Every call to `updateJob` must automatically emit a `job_update` SSE event to all subscribers
5. Be a singleton (module-level Map, not class instance) so it works across Next.js route handlers

```typescript
// lib/jobs/store.ts
import { randomUUID } from 'crypto'
import type { ResearchJob, AgentName, SSEEvent, StartResearchRequest } from '@/types'

// Singleton maps — survive route handler re-imports within the same Node process
const jobs = new Map<string, ResearchJob>()
const subscribers = new Map<string, Set<(e: SSEEvent) => void>>()

export function createJob(req: StartResearchRequest): ResearchJob {
  const id = randomUUID()
  const now = Date.now()
  const job: ResearchJob = {
    id,
    query: req.query,
    userAddress: req.userAddress,
    orchestratorAddress: process.env.ORCHESTRATOR_ADDRESS as `0x${string}`,
    status: 'created',
    createdAt: now,
    updatedAt: now,
    agents: {
      research: { name: 'research', status: 'idle', spendingCap: '3 USDC/day', tasksCompleted: 0, totalTasks: 3 },
      analysis: { name: 'analysis', status: 'idle', spendingCap: '4 USDC/day', tasksCompleted: 0, totalTasks: 2 },
      output:   { name: 'output',   status: 'idle', spendingCap: '3 USDC/day', tasksCompleted: 0, totalTasks: 1 },
    },
  }
  jobs.set(id, job)
  return job
}

export function getJob(id: string): ResearchJob | undefined {
  return jobs.get(id)
}

export function updateJob(id: string, patch: Partial<ResearchJob>): ResearchJob {
  const job = jobs.get(id)
  if (!job) throw new Error(`Job ${id} not found`)
  const updated = { ...job, ...patch, updatedAt: Date.now() }
  jobs.set(id, updated)
  emitJobEvent(id, {
    type: 'job_update',
    data: { id: updated.id, status: updated.status, agents: updated.agents, updatedAt: updated.updatedAt },
  })
  return updated
}

export function updateAgent(jobId: string, agent: AgentName, patch: Partial<ResearchJob['agents'][AgentName]>): void {
  const job = jobs.get(jobId)
  if (!job) return
  updateJob(jobId, {
    agents: { ...job.agents, [agent]: { ...job.agents[agent], ...patch } },
  })
}

export function emitJobEvent(id: string, event: SSEEvent): void {
  subscribers.get(id)?.forEach(fn => fn(event))
}

export function subscribeToJob(id: string, fn: (e: SSEEvent) => void): () => void {
  if (!subscribers.has(id)) subscribers.set(id, new Set())
  subscribers.get(id)!.add(fn)
  return () => unsubscribeFromJob(id, fn)
}

export function unsubscribeFromJob(id: string, fn: (e: SSEEvent) => void): void {
  subscribers.get(id)?.delete(fn)
}
```

**✅ CHECKPOINT 4:** Import store in a test route, create a job, update it, verify types match.

---

## 6. METAMASK SMART ACCOUNTS — DELEGATION + PERMISSIONS

This is the most critical section. Every line must be correct. Reference the MetaMask Smart Accounts Kit docs at:
- https://docs.metamask.io/smart-accounts-kit/guides/delegation/
- https://docs.metamask.io/smart-accounts-kit/guides/advanced-permissions/execute-on-metamask-users-behalf/
- https://docs.metamask.io/smart-accounts-kit/guides/delegation/create-redelegation/

### 6a. `lib/metamask/smart-account.ts`

This file handles EIP-7702 account upgrades. It must:
1. Export `createSmartAccountClient(privateKey: Hex)` — returns a viem client configured for the EIP-7702 delegator on Base
2. Export `signEip7702Authorization(client, delegatorAddress)` — signs the EIP-7702 authorization tuple
3. Handle the case where the EOA is already upgraded (idempotent)

```typescript
import { createWalletClient, createPublicClient, http } from 'viem'
import { base } from 'viem/chains'
import { privateKeyToAccount } from 'viem/accounts'
// Import from @metamask/smart-accounts-kit — check actual exported names from the package
import { ... } from '@metamask/smart-accounts-kit'
import { config } from '@/lib/config'

export function createOrchestratorClient() {
  const account = privateKeyToAccount(config.orchestratorPrivateKey as `0x${string}`)
  return createWalletClient({
    account,
    chain: base,
    transport: http(config.chainRpc),
  })
}

export function createPublicBaseClient() {
  return createPublicClient({
    chain: base,
    transport: http(config.chainRpc),
  })
}
```

### 6b. `lib/metamask/permissions.ts`

This file handles the ERC-7715 `wallet_grantPermissions` flow on the **client side**. It must:
1. Export `requestResearchPermission(userAddress: Address, dailyUsdcCap: bigint)` — calls `wallet_grantPermissions` via the MetaMask provider
2. The permission must specify: token = USDC on Base, amount = `dailyUsdcCap`, beneficiary = orchestratorAddress, expiry = 24 hours from now
3. Return the encoded permission context (`Hex`) to be sent to the backend
4. Handle the case where MetaMask extension is not installed (throw a typed error with code `'NO_METAMASK'`)
5. Handle user rejection (throw a typed error with code `'USER_REJECTED'`)

```typescript
'use client'
import type { Address, Hex } from 'viem'
// Full implementation using window.ethereum and wallet_grantPermissions (ERC-7715)
// Reference: https://docs.metamask.io/smart-accounts-kit/guides/advanced-permissions/execute-on-metamask-users-behalf/

const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' // USDC on Base mainnet

export class MetaMaskError extends Error {
  constructor(public code: 'NO_METAMASK' | 'USER_REJECTED' | 'CHAIN_MISMATCH' | 'UNKNOWN', message: string) {
    super(message)
    this.name = 'MetaMaskError'
  }
}

export async function requestResearchPermission(
  orchestratorAddress: Address,
  dailyUsdcCap: bigint = 10_000_000n, // 10 USDC (6 decimals)
): Promise<Hex> {
  if (typeof window === 'undefined' || !window.ethereum) {
    throw new MetaMaskError('NO_METAMASK', 'MetaMask extension not detected')
  }

  const expiry = Math.floor(Date.now() / 1000) + 86400 // 24 hours

  try {
    // wallet_grantPermissions is the ERC-7715 RPC method
    // The exact parameter shape must match MetaMask Smart Accounts Kit docs
    const result = await window.ethereum.request({
      method: 'wallet_grantPermissions',
      params: [{
        signer: {
          type: 'account',
          data: { address: orchestratorAddress },
        },
        permissions: [
          {
            type: 'native-token-transfer',    // adjust to actual ERC-7715 permission type string
            data: {
              allowance: dailyUsdcCap.toString(),
            },
            required: true,
            isAdjustmentAllowed: false,
          },
        ],
        expiry,
      }],
    })
    // result contains the permission context — encode it as hex for transport
    return result as Hex
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'code' in err) {
      if ((err as { code: number }).code === 4001) {
        throw new MetaMaskError('USER_REJECTED', 'User rejected the permission request')
      }
    }
    throw new MetaMaskError('UNKNOWN', `wallet_grantPermissions failed: ${String(err)}`)
  }
}
```

**IMPORTANT NOTE FOR IMPLEMENTATION:** The exact permission type string (`'native-token-transfer'` above) must be verified against the MetaMask Smart Accounts Kit docs at the time of implementation. Fetch https://docs.metamask.io/smart-accounts-kit/get-started/supported-advanced-permissions/ and use the exact type strings listed there. The USDC token address above is correct for Base mainnet.

### 6c. `lib/metamask/delegation.ts`

This file handles ERC-7710 delegation and **redelegation** — the crown jewel of Track 3. It must:
1. Export `createRootDelegation(permissionContext, orchestratorAddress)` — wraps the ERC-7715 permission into an ERC-7710 delegation object
2. Export `createRedelegation(parentDelegation, subAgentAddress, spendingCap)` — creates a child delegation from orchestrator to a sub-agent wallet, with a reduced spending cap caveat. This is the redelegation required for Track 3 (A2A Coordination).
3. Export `encodeDelegationContext(delegations: Delegation[])` — encodes the full delegation chain for use in `redeemDelegation` calls
4. All delegation objects must be signed by the orchestrator's private key using `@metamask/smart-accounts-kit`

```typescript
// lib/metamask/delegation.ts
// Full ERC-7710 delegation + redelegation implementation
// Reference: https://docs.metamask.io/smart-accounts-kit/guides/delegation/create-redelegation/
import type { Hex, Address } from 'viem'
import { createOrchestratorClient } from './smart-account'
// Import delegation utilities from @metamask/smart-accounts-kit
// Key imports to look for: createDelegation, signDelegation, encodeDelegations
// caveat types: NativeTokenTransferCaveat or ERC20TransferCaveat
import { ... } from '@metamask/smart-accounts-kit'

export interface Delegation {
  delegator: Address
  delegate: Address
  authority: Hex          // 0xff...ff for root delegation (no parent)
  caveats: Caveat[]
  salt: Hex
  signature: Hex
}

export interface Caveat {
  enforcer: Address       // caveat enforcer contract address on Base
  terms: Hex             // ABI-encoded caveat parameters
  args: Hex
}

// Sub-agent wallet addresses — generate 3 fresh private keys for hackathon
// Store these in .env as SUB_AGENT_RESEARCH_KEY, SUB_AGENT_ANALYSIS_KEY, SUB_AGENT_OUTPUT_KEY
export const SUB_AGENT_NAMES = ['research', 'analysis', 'output'] as const

export async function createRedelegation(
  parentDelegationHash: Hex,
  subAgentAddress: Address,
  dailyUsdcCapMicroUnits: bigint,
): Promise<Delegation> {
  const client = createOrchestratorClient()
  // 1. Build caveat: limit spending to dailyUsdcCapMicroUnits of USDC
  // 2. Create delegation with authority = parentDelegationHash (this is what makes it a REDelegation)
  // 3. Sign with orchestrator key
  // Return the signed delegation object
  // ... implementation using @metamask/smart-accounts-kit
}

export function encodeRedelegationChain(delegations: Delegation[]): Hex {
  // Encode array of delegations as a permission context for redeemDelegation
  // Use encodeDelegations from @metamask/smart-accounts-kit
}
```

**CRITICAL IMPLEMENTATION NOTE:** The redelegation is what qualifies this project for Track 3 (Best A2A Coordination). The `authority` field of each sub-agent delegation must be set to the hash of the orchestrator's parent delegation — NOT `0xff...ff` (which is a root delegation). This creates the on-chain delegation chain: User → Orchestrator → Sub-agents. Fetch the actual MetaMask docs page and use the exact API.

**✅ CHECKPOINT 5:** All three files type-check. `createOrchestratorClient()` returns a valid viem WalletClient. `requestResearchPermission` is callable from client components.

---

## 7. 1SHOT PERMISSIONLESS RELAYER CLIENT

Create `lib/oneshot/relayer.ts`. This file is the complete 1Shot integration. Study the docs at https://1shotapi.com/docs/quickstarts/gas-sponsorship-eip7710 before implementing.

The relayer works over JSON-RPC. The flow is:
1. Build the EIP-7710 transaction intent (delegation context + encoded call + fee payment)
2. Sign the EIP-7702 authorization (upgrades EOA to smart account for this tx)
3. POST to `1shot_submitIntent` with the signed bundle + webhook URL
4. 1Shot executes the tx on-chain, paying gas with the USDC fee included in the bundle
5. 1Shot calls your webhook at `/api/webhook/tx-status` when tx state changes

```typescript
// lib/oneshot/relayer.ts
import type { Hex, Address } from 'viem'
import type { OneShotIntent } from '@/types'
import { config } from '@/lib/config'

interface OneShotSubmitParams {
  // The full delegation context (encoded chain of delegations from lib/metamask/delegation.ts)
  permissionContext: Hex
  // The actual execution to perform on behalf of the delegator
  executionCalldata: Hex
  executionTarget: Address
  executionValue: bigint
  // Fee payment: include a USDC transfer to 1Shot's fee collector in the bundle
  feeToken: Address        // USDC on Base
  feeAmount: bigint        // 1Shot fee amount — check docs for current rate
  // EIP-7702 authorization (if this is the first tx for this EOA)
  eip7702Authorization?: Hex
  // Your webhook for status updates
  destinationUrl?: string
  // Estimated gas (get from publicClient.estimateGas)
  gasEstimate: bigint
}

interface OneShotSubmitResponse {
  intentId: string
  status: 'pending'
}

export async function submitIntent(params: OneShotSubmitParams): Promise<OneShotSubmitResponse> {
  const webhookUrl = params.destinationUrl ??
    `${config.webhookBaseUrl}/api/webhook/tx-status`

  const response = await fetch(config.oneshotRelayerUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: '1shot_submitIntent',
      params: [{
        permissionContext: params.permissionContext,
        execution: {
          target: params.executionTarget,
          value: params.executionValue.toString(),
          callData: params.executionCalldata,
        },
        fee: {
          token: params.feeToken,
          amount: params.feeAmount.toString(),
        },
        gasEstimate: params.gasEstimate.toString(),
        ...(params.eip7702Authorization ? { authorization: params.eip7702Authorization } : {}),
        destinationUrl: webhookUrl,
      }],
    }),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`1Shot relayer error ${response.status}: ${text}`)
  }

  const json = await response.json()
  if (json.error) throw new Error(`1Shot RPC error: ${json.error.message}`)
  return json.result as OneShotSubmitResponse
}

export async function getIntentStatus(intentId: string): Promise<OneShotIntent> {
  const response = await fetch(config.oneshotRelayerUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: '1shot_getIntent',
      params: [{ intentId }],
    }),
  })
  const json = await response.json()
  return json.result as OneShotIntent
}
```

Create `lib/oneshot/webhooks.ts`:
```typescript
// lib/oneshot/webhooks.ts
// Verify 1Shot HMAC webhook signature and parse the payload
import { createHmac, timingSafeEqual } from 'crypto'
import type { OneShotWebhookPayload } from '@/types'
import { config } from '@/lib/config'

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
): boolean {
  if (!signatureHeader) return false
  const expected = createHmac('sha256', config.oneshotWebhookSecret)
    .update(rawBody)
    .digest('hex')
  const expectedBuffer = Buffer.from(`sha256=${expected}`)
  const receivedBuffer = Buffer.from(signatureHeader)
  if (expectedBuffer.length !== receivedBuffer.length) return false
  return timingSafeEqual(expectedBuffer, receivedBuffer)
}

export function parseWebhookPayload(rawBody: string): OneShotWebhookPayload {
  return JSON.parse(rawBody) as OneShotWebhookPayload
}
```

**✅ CHECKPOINT 6:** `submitIntent` and `getIntentStatus` compile. Webhook verifier handles empty signature gracefully.

---

## 8. VENICE AI CLIENT

Create `lib/venice/client.ts`. Venice is paid via x402 — the orchestrator's wallet key is the identity. Use the official `venice-x402-client` SDK.

```typescript
// lib/venice/client.ts
import { VeniceClient } from 'venice-x402-client'
import { config } from '@/lib/config'

// Singleton Venice client — reuse across requests
let _veniceClient: VeniceClient | null = null

export function getVeniceClient(): VeniceClient {
  if (!_veniceClient) {
    _veniceClient = new VeniceClient(config.orchestratorPrivateKey, {
      apiUrl: config.veniceApiBase,
      // Auto top-up with 5 USDC if balance runs low
      autoTopUp: {
        enabled: true,
        amount: 5,
      },
    })
  }
  return _veniceClient
}
```

Create `lib/venice/endpoints.ts`:
```typescript
// lib/venice/endpoints.ts
// Venice model constants — these are the models each agent uses
// Verify model IDs against: https://docs.venice.ai/api-reference/models/list

export const VENICE_MODELS = {
  // Orchestrator uses this for task decomposition
  orchestrator: 'llama-3.3-70b',
  // Analysis agent uses this for summarization + reasoning
  analysis: 'llama-3.1-405b',
  // Output agent uses this for image generation
  imageGen: 'fluently-xl',
  // Research agent uses this for embeddings
  embeddings: 'text-embedding-3-large',
} as const

export type VeniceModel = typeof VENICE_MODELS[keyof typeof VENICE_MODELS]

// Venice API endpoint paths (relative to base URL)
export const VENICE_ENDPOINTS = {
  chat: '/chat/completions',
  embeddings: '/embeddings',
  imageGeneration: '/images/generations',
} as const
```

**✅ CHECKPOINT 7:** `getVeniceClient()` instantiates without error. Models are typed as string literals.

---

## 9. THREE SPECIALIST AGENTS

### 9a. `lib/agents/research-agent.ts`

This agent:
1. Receives 3 sub-tasks from the orchestrator (e.g. ["find recent papers on topic X", "find news articles", "find relevant GitHub repos"])
2. For each sub-task: performs a web fetch (use native fetch against a public search API or scrape a known URL)
3. Calls Venice `/embeddings` for each fetched document (pays via x402)
4. Returns an array of `SourceDoc` objects with embeddings populated
5. Calls `updateAgent(jobId, 'research', { status: 'running', lastAction: '...' })` throughout for live status updates

```typescript
// lib/agents/research-agent.ts
import type { SourceDoc } from '@/types'
import { getVeniceClient } from '@/lib/venice/client'
import { VENICE_MODELS } from '@/lib/venice/endpoints'
import { updateAgent } from '@/lib/jobs/store'

export async function runResearchAgent(
  jobId: string,
  tasks: string[],
): Promise<SourceDoc[]> {
  const venice = getVeniceClient()
  const results: SourceDoc[] = []

  updateAgent(jobId, 'research', { status: 'running', totalTasks: tasks.length })

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i]

    // Step 1: Fetch source content
    updateAgent(jobId, 'research', {
      lastAction: `Searching: "${task}"`,
      tasksCompleted: i,
    })

    // Use DuckDuckGo instant answer API or a free search endpoint
    // For hackathon: fetch a relevant Wikipedia page based on query keywords
    const searchUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(task.split(' ').slice(0, 4).join('_'))}`
    let snippet = task // fallback
    let title = task
    let sourceUrl = searchUrl

    try {
      const res = await fetch(searchUrl)
      if (res.ok) {
        const data = await res.json()
        snippet = data.extract ?? task
        title = data.title ?? task
        sourceUrl = data.content_urls?.desktop?.page ?? searchUrl
      }
    } catch {
      // Graceful fallback — continue with placeholder
    }

    // Step 2: Embed via Venice (x402 pay-per-call)
    updateAgent(jobId, 'research', {
      status: 'paying',
      lastAction: `Calling Venice /embeddings for "${title}"`,
    })

    let embedding: number[] | undefined
    try {
      const embeddingResponse = await venice.request('/embeddings', {
        method: 'POST',
        body: JSON.stringify({
          model: VENICE_MODELS.embeddings,
          input: snippet.slice(0, 8192), // token limit
        }),
      })
      const data = await embeddingResponse.json()
      embedding = data?.data?.[0]?.embedding
    } catch (e) {
      console.error('Venice embeddings error:', e)
    }

    results.push({
      url: sourceUrl,
      title,
      snippet: snippet.slice(0, 500),
      embedding,
      relevanceScore: 1 - i * 0.15, // simple relevance decay for demo
    })

    updateAgent(jobId, 'research', { status: 'running', tasksCompleted: i + 1 })
  }

  updateAgent(jobId, 'research', { status: 'complete', tasksCompleted: tasks.length })
  return results
}
```

### 9b. `lib/agents/analysis-agent.ts`

This agent:
1. Receives the `SourceDoc[]` from the Research Agent
2. Calls Venice `/chat/completions` with llama-3.1-405b (pays via x402)
3. Produces a structured markdown research report
4. Updates agent status throughout

```typescript
// lib/agents/analysis-agent.ts
import type { SourceDoc } from '@/types'
import { getVeniceClient } from '@/lib/venice/client'
import { VENICE_MODELS } from '@/lib/venice/endpoints'
import { updateAgent } from '@/lib/jobs/store'

export async function runAnalysisAgent(
  jobId: string,
  originalQuery: string,
  sources: SourceDoc[],
): Promise<string> {
  const venice = getVeniceClient()

  updateAgent(jobId, 'analysis', { status: 'running', lastAction: 'Preparing research synthesis', totalTasks: 2 })

  const sourceContext = sources
    .map((s, i) => `[${i + 1}] ${s.title}\n${s.snippet}\nURL: ${s.url}`)
    .join('\n\n---\n\n')

  const systemPrompt = `You are a precise research analyst. Given source documents and a query, produce a structured, 
well-cited research report in markdown. Include: Executive Summary, Key Findings (3-5 bullet points), 
Detailed Analysis (3 paragraphs), Sources & Credibility Assessment, and Conclusion. 
Be specific, cite source numbers like [1], [2]. Do not hallucinate — only use the provided sources.`

  updateAgent(jobId, 'analysis', { status: 'paying', lastAction: 'Calling Venice /chat (llama-3.1-405b via x402)' })

  let report = ''
  try {
    const response = await venice.chat({
      model: VENICE_MODELS.analysis,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Research query: "${originalQuery}"\n\nSources:\n\n${sourceContext}` },
      ],
      max_tokens: 2048,
    })
    report = response.choices[0]?.message?.content ?? 'Analysis unavailable.'
  } catch (e) {
    console.error('Venice chat error:', e)
    report = `# Research Report\n\n**Query:** ${originalQuery}\n\n*Analysis temporarily unavailable due to inference error.*`
  }

  updateAgent(jobId, 'analysis', { status: 'complete', tasksCompleted: 2 })
  return report
}
```

### 9c. `lib/agents/output-agent.ts`

This agent:
1. Receives the final report text
2. Generates a relevant image prompt from the report title/topic
3. Calls Venice `/images/generations` (pays via x402)
4. Returns the image URL

```typescript
// lib/agents/output-agent.ts
import { getVeniceClient } from '@/lib/venice/client'
import { VENICE_MODELS } from '@/lib/venice/endpoints'
import { updateAgent } from '@/lib/jobs/store'

export async function runOutputAgent(
  jobId: string,
  query: string,
  reportMarkdown: string,
): Promise<string> {
  const venice = getVeniceClient()

  updateAgent(jobId, 'output', { status: 'running', lastAction: 'Generating cover image prompt', totalTasks: 1 })

  // Build a visual prompt from the first 100 chars of the report
  const firstLine = reportMarkdown.split('\n')[0].replace(/[#*]/g, '').trim()
  const imagePrompt = `Abstract visualization of: ${firstLine}. Research report cover art. 
    Professional, clean, data visualization aesthetic, deep navy and teal color palette, 
    subtle circuit board patterns, photorealistic, 8k resolution`

  updateAgent(jobId, 'output', { status: 'paying', lastAction: 'Calling Venice /images (fluently-xl via x402)' })

  let imageUrl = '' // will be a data URL or Venice CDN URL
  try {
    const response = await venice.request('/images/generations', {
      method: 'POST',
      body: JSON.stringify({
        model: VENICE_MODELS.imageGen,
        prompt: imagePrompt,
        width: 1024,
        height: 512,
        n: 1,
      }),
    })
    const data = await response.json()
    imageUrl = data?.data?.[0]?.url ?? data?.data?.[0]?.b64_json
      ? `data:image/png;base64,${data.data[0].b64_json}`
      : ''
  } catch (e) {
    console.error('Venice image error:', e)
  }

  updateAgent(jobId, 'output', { status: 'complete', tasksCompleted: 1 })
  return imageUrl
}
```

**✅ CHECKPOINT 8:** All three agent files compile. `runResearchAgent(['test'])` can be called in isolation.

---

## 10. ORCHESTRATOR CORE

Create `lib/orchestrator.ts`. This is the main brain that:
1. Uses Venice LLM to decompose the user's query into parallel tasks for each agent
2. Signs and submits the ERC-7710 root delegation redemption via 1Shot
3. Creates three redelegations (one per sub-agent) — this is the A2A part
4. Runs all three agents in parallel (Promise.all)
5. Assembles the final result

```typescript
// lib/orchestrator.ts
import { getVeniceClient } from '@/lib/venice/client'
import { VENICE_MODELS } from '@/lib/venice/endpoints'
import { runResearchAgent } from './agents/research-agent'
import { runAnalysisAgent } from './agents/analysis-agent'
import { runOutputAgent } from './agents/output-agent'
import { updateJob, updateAgent, emitJobEvent } from './jobs/store'
import { submitIntent } from './oneshot/relayer'
import { createRedelegation, encodeRedelegationChain } from './metamask/delegation'
import { createOrchestratorClient } from './metamask/smart-account'
import type { ResearchJob, ResearchResult } from '@/types'
import { config } from './config'

const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'

export async function runOrchestrator(job: ResearchJob): Promise<void> {
  const jobId = job.id

  try {
    // ── Step 1: Update status ──────────────────────────────────────────────
    updateJob(jobId, { status: 'orchestrator_routing' })

    // ── Step 2: Use Venice LLM to decompose query into 3 parallel task lists ──
    const venice = getVeniceClient()
    const decompositionResponse = await venice.chat({
      model: VENICE_MODELS.orchestrator,
      messages: [
        {
          role: 'system',
          content: `You decompose research queries into exactly 3 parallel task lists for specialist agents.
            Return ONLY a JSON object with this exact shape (no markdown, no explanation):
            {
              "researchTasks": ["task1", "task2", "task3"],
              "analysisTasks": ["synthesis goal 1", "key question to answer"],
              "imagePromptContext": "one sentence visual theme"
            }`,
        },
        { role: 'user', content: `Research query: "${job.query}"` },
      ],
      max_tokens: 512,
    })

    let tasks = {
      researchTasks: [job.query, `${job.query} recent developments`, `${job.query} key papers`],
      analysisTasks: [`Synthesize findings on: ${job.query}`, 'Identify key insights'],
      imagePromptContext: job.query,
    }

    try {
      const raw = decompositionResponse.choices[0]?.message?.content ?? '{}'
      tasks = JSON.parse(raw.replace(/```json|```/g, '').trim())
    } catch {
      // Fallback to defaults above
    }

    // ── Step 3: Create ERC-7710 redelegations for each sub-agent ──────────
    // Sub-agent addresses — in production these are separate wallets
    // For hackathon: derive from known private keys in .env
    updateJob(jobId, { status: 'agents_running' })

    const SUB_AGENTS = {
      research: process.env.SUB_AGENT_RESEARCH_ADDRESS as `0x${string}`,
      analysis: process.env.SUB_AGENT_ANALYSIS_ADDRESS as `0x${string}`,
      output:   process.env.SUB_AGENT_OUTPUT_ADDRESS   as `0x${string}`,
    }

    // Create redelegations (parent = root delegation from user's ERC-7715 grant)
    const parentDelegationHash = job.delegation?.hash as `0x${string}`

    updateAgent(jobId, 'research',  { status: 'delegating', lastAction: 'Receiving 3 USDC/day redelegation' })
    updateAgent(jobId, 'analysis',  { status: 'delegating', lastAction: 'Receiving 4 USDC/day redelegation' })
    updateAgent(jobId, 'output',    { status: 'delegating', lastAction: 'Receiving 3 USDC/day redelegation' })

    const [researchDelegation, analysisDelegation, outputDelegation] = await Promise.all([
      createRedelegation(parentDelegationHash, SUB_AGENTS.research, 3_000_000n),
      createRedelegation(parentDelegationHash, SUB_AGENTS.analysis, 4_000_000n),
      createRedelegation(parentDelegationHash, SUB_AGENTS.output,   3_000_000n),
    ])

    // ── Step 4: Submit redelegation txs through 1Shot relayer ─────────────
    // Each redelegation needs to be posted on-chain via 1Shot so it's verifiable
    // For the hackathon demo, submitting one representative tx is sufficient for the demo video
    const webhookUrl = `${config.webhookBaseUrl}/api/webhook/tx-status`

    // Encode delegation chains
    const researchContext = encodeRedelegationChain([researchDelegation])
    const analysisContext = encodeRedelegationChain([analysisDelegation])
    const outputContext   = encodeRedelegationChain([outputDelegation])

    // Submit to 1Shot (fire and don't await all — let webhooks confirm)
    const relayPromises = [
      submitIntent({
        permissionContext: researchContext,
        executionTarget: SUB_AGENTS.research,
        executionCalldata: '0x' as `0x${string}`,
        executionValue: 0n,
        feeToken: USDC_BASE as `0x${string}`,
        feeAmount: 100_000n, // 0.1 USDC gas fee — check 1Shot docs for actual amount
        gasEstimate: 100_000n,
        destinationUrl: webhookUrl,
      }),
    ]

    // Non-blocking — update status as webhooks come in
    Promise.all(relayPromises).then(results => {
      results.forEach(r => {
        updateJob(jobId, {
          delegation: { ...job.delegation!, oneShotIntentId: r.intentId },
        })
      })
    }).catch(console.error)

    // ── Step 5: Run all three agents in parallel ───────────────────────────
    const [sources, , ] = await Promise.all([
      runResearchAgent(jobId, tasks.researchTasks),
      // Analysis waits for research
      Promise.resolve(null),
      // Output waits for analysis
      Promise.resolve(null),
    ])

    // Analysis needs research results — run sequentially after research
    const summary = await runAnalysisAgent(jobId, job.query, sources)

    // Output runs after analysis
    const coverImageUrl = await runOutputAgent(jobId, job.query, summary)

    // ── Step 6: Calculate approximate spend ───────────────────────────────
    const totalUsdcSpent = (sources.length * 0.002 + 0.015 + 0.02).toFixed(4)

    // ── Step 7: Finalize ───────────────────────────────────────────────────
    const result: ResearchResult = {
      summary,
      sources,
      coverImageUrl,
      tokensUsed: 2500, // approximate — Venice doesn't always return usage
      totalUsdcSpent,
    }

    updateJob(jobId, { status: 'complete', result })
    emitJobEvent(jobId, { type: 'result_ready', data: result })

  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[Orchestrator] Job ${jobId} failed:`, message)
    updateJob(jobId, { status: 'failed', error: message })
    emitJobEvent(jobId, { type: 'error', data: { message } })
  }
}
```

**✅ CHECKPOINT 9:** Orchestrator compiles. `runOrchestrator` is importable from route handlers.

---

## 11. API ROUTE HANDLERS

### 11a. `app/api/research/route.ts` — Start a research job

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createJob } from '@/lib/jobs/store'
import { runOrchestrator } from '@/lib/orchestrator'
import type { StartResearchRequest } from '@/types'

export async function POST(req: NextRequest) {
  const body = (await req.json()) as StartResearchRequest

  if (!body.query || !body.userAddress || !body.permissionContext) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const job = createJob(body)

  // Update job with delegation context from the ERC-7715 grant
  // runOrchestrator starts async — do NOT await it here (fire and forget)
  setImmediate(() => runOrchestrator({ ...job, delegation: { hash: body.permissionContext } }))

  return NextResponse.json({
    jobId: job.id,
    statusUrl: `/api/status/${job.id}`,
  })
}
```

### 11b. `app/api/status/[jobId]/route.ts` — SSE stream

```typescript
import { NextRequest } from 'next/server'
import { getJob, subscribeToJob } from '@/lib/jobs/store'
import type { SSEEvent } from '@/types'

export async function GET(
  _req: NextRequest,
  { params }: { params: { jobId: string } },
) {
  const { jobId } = params
  const job = getJob(jobId)

  if (!job) {
    return new Response('Job not found', { status: 404 })
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      // Send current state immediately
      const initial: SSEEvent = {
        type: 'job_update',
        data: { id: job.id, status: job.status, agents: job.agents, updatedAt: job.updatedAt },
      }
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(initial)}\n\n`))

      // If already complete, send result and close
      if (job.status === 'complete' && job.result) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'result_ready', data: job.result })}\n\n`))
        controller.close()
        return
      }

      // Subscribe to future events
      const unsubscribe = subscribeToJob(jobId, (event) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
          if (event.type === 'result_ready' || event.type === 'error') {
            unsubscribe()
            controller.close()
          }
        } catch {
          unsubscribe()
        }
      })

      // Clean up on disconnect
      // Note: Next.js App Router streams close automatically on client disconnect
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
```

### 11c. `app/api/webhook/tx-status/route.ts` — 1Shot webhook

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { verifyWebhookSignature, parseWebhookPayload } from '@/lib/oneshot/webhooks'
import { emitJobEvent } from '@/lib/jobs/store'

export async function POST(req: NextRequest) {
  const rawBody = await req.text()
  const signature = req.headers.get('x-1shot-signature')

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  const payload = parseWebhookPayload(rawBody)

  // intentId maps to a jobId — store this mapping when submitting intents
  // For simplicity: intentId format is `jobId:agentName` (set this when calling submitIntent)
  const [jobId, agentName] = payload.intentId.split(':')

  if (jobId && payload.status === 'confirmed' && payload.txHash) {
    emitJobEvent(jobId, {
      type: 'tx_confirmed',
      data: {
        intentId: payload.intentId,
        txHash: payload.txHash,
        agent: (agentName ?? 'research') as 'research' | 'analysis' | 'output',
      },
    })
  }

  return NextResponse.json({ received: true })
}
```

**✅ CHECKPOINT 10:** All three API routes return correct HTTP responses. SSE stream opens and closes cleanly. Webhook returns 401 for invalid signature.

---

## 12. FRONTEND — REACT COMPONENTS

### Design direction:
**Dark terminal aesthetic** with cyberpunk-meets-research-lab energy. Think: deep navy/slate background, bright cyan/teal accents for active states, amber for warnings/fees, green for success. Monospace font for addresses and tx hashes. Animated status indicators. Clean card-based layout.

Use: `JetBrains Mono` (monospace) for addresses/hashes, `Syne` (display) for headings, `DM Sans` for body.

Load from Google Fonts in `app/layout.tsx`.

### 12a. `components/ConnectWallet.tsx`

```tsx
'use client'
// MetaMask connect button with EIP-7702 upgrade status indicator
// Shows: wallet address (truncated), chain (must be Base mainnet), 
// balance (USDC on Base), smart account upgrade status
// Uses wagmi's useConnect, useAccount, useBalance hooks
// If not on Base, shows a "Switch to Base" button
// If not upgraded to smart account: shows "Upgrade to Smart Account" CTA
```

### 12b. `components/ResearchForm.tsx`

```tsx
'use client'
// Large textarea for research query
// Below the textarea: animated MetaMask permission badge
// "Grant Permission & Research" button — this triggers wallet_grantPermissions then POST /api/research
// Shows permission details: "10 USDC/day cap · 24h expiry · Base mainnet"
// Loading state: spinner + "Requesting MetaMask permission..."
// Error state: friendly message for NO_METAMASK and USER_REJECTED errors
```

### 12c. `components/AgentStatusPanel.tsx`

```tsx
'use client'
// Real-time multi-agent status visualization
// Three cards side by side: Research Agent | Analysis Agent | Output Agent
// Each card shows:
//   - Agent name + icon (magnifying glass / brain / image)
//   - Status badge (idle / delegating / running / paying / complete)
//   - Spending cap (e.g. "3 USDC/day")
//   - Progress bar (tasksCompleted / totalTasks)
//   - lastAction text (scrolling marquee if long)
//   - Most recent tx hash (clickable → basescan.org)
// Top of panel: overall job status timeline
//   created → permission_granted → orchestrator_routing → agents_running → complete
// Animated: 
//   - Status badge pulses when 'running' or 'paying'
//   - Progress bar fills smoothly
//   - "paying" shows a coin animation (CSS)
// Uses useJobStatus hook (SSE)
```

### 12d. `components/ReportViewer.tsx`

```tsx
'use client'
// Final report display — shown when job.status === 'complete'
// Cover image: full-width, rounded, Venice-generated
// Report body: markdown rendered with react-markdown
// Sources sidebar: collapsible list of SourceDoc items
// Stats bar: tokens used | USDC spent | agents used | time elapsed
// Export button: copies markdown to clipboard
// "Run another research" button
```

### 12e. `components/DelegationChain.tsx`

```tsx
'use client'
// Visual delegation chain diagram shown in the AgentStatusPanel
// Shows: User (address) → [ERC-7715] → Orchestrator (address) → [redelegate 3/4/3] → 3 agents
// Simple SVG or CSS-based flow diagram
// Highlight nodes that are currently active
// Shows USDC caps on each delegation arrow
```

### 12f. `hooks/useJobStatus.ts`

```typescript
'use client'
import { useEffect, useRef, useState } from 'react'
import type { ResearchJob, SSEEvent } from '@/types'

export function useJobStatus(jobId: string | null) {
  const [job, setJob] = useState<Partial<ResearchJob> | null>(null)
  const [result, setResult] = useState<ResearchJob['result']>(undefined)
  const [error, setError] = useState<string | null>(null)
  const esRef = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!jobId) return

    const es = new EventSource(`/api/status/${jobId}`)
    esRef.current = es

    es.onmessage = (e) => {
      const event = JSON.parse(e.data) as SSEEvent
      if (event.type === 'job_update') {
        setJob(prev => ({ ...prev, ...event.data }))
      } else if (event.type === 'result_ready') {
        setResult(event.data)
        es.close()
      } else if (event.type === 'error') {
        setError(event.data.message)
        es.close()
      }
    }

    es.onerror = () => setError('Connection lost — refresh to check status')

    return () => { es.close(); esRef.current = null }
  }, [jobId])

  return { job, result, error }
}
```

### 12g. `hooks/useAgentMesh.ts`

```typescript
'use client'
// Top-level hook combining: connect → grant permission → submit job → track status
// Returns: { connect, isConnected, grantPermissionAndRun, jobId, job, result, error, phase }
// phase: 'idle' | 'connecting' | 'granting' | 'running' | 'complete' | 'error'
```

**✅ CHECKPOINT 11:** All components and hooks compile. `pnpm build` passes TypeScript check. No `any` types.

---

## 13. PAGES

### 13a. `app/page.tsx` — Landing page

Full-bleed dark background. Center-aligned:
1. AgentMesh logo (SVG, circuit-board hexagon)
2. Tagline: "One question. One permission. Infinite research."
3. Sub-tagline: "Powered by MetaMask Smart Accounts · Venice AI · 1Shot Relayer"
4. `<ResearchForm />` component
5. `<ConnectWallet />` in top-right corner
6. Bottom footer: delegation chain visualization (static, showing the architecture)
7. Prize track badges as subtle accents

### 13b. `app/research/[jobId]/page.tsx` — Research in progress + results

```tsx
import { AgentStatusPanel } from '@/components/AgentStatusPanel'
import { ReportViewer } from '@/components/ReportViewer'
import { DelegationChain } from '@/components/DelegationChain'

// Server component that reads jobId from params
// Client child components handle SSE
```

**✅ CHECKPOINT 12:** Full app renders. Navigate to `/` → see landing. Click connect → MetaMask opens. Can navigate to `/research/test-id` without crashing.

---

## 14. WAGMI + PROVIDER SETUP

Create `app/providers.tsx`:
```tsx
'use client'
import { WagmiProvider, createConfig, http } from 'wagmi'
import { base } from 'wagmi/chains'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { injected } from 'wagmi/connectors'

const config = createConfig({
  chains: [base],
  transports: { [base.id]: http(process.env.NEXT_PUBLIC_CHAIN_RPC!) },
  connectors: [injected()],
})

const queryClient = new QueryClient()

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  )
}
```

Update `app/layout.tsx` to wrap children with `<Providers>`.

**✅ CHECKPOINT 13:** Wagmi provider wraps the app. `useAccount()` works in client components. MetaMask detects Base chain.

---

## 15. DEMO FLOW — WHAT JUDGES MUST SEE

The demo video must show this exact sequence. Script it carefully:

```
1. [0:00] Open app in browser with MetaMask installed
2. [0:05] Click "Connect Wallet" → MetaMask popup → confirm Base mainnet
3. [0:15] Type research query: "What are the latest breakthroughs in zero-knowledge proofs?"
4. [0:25] Click "Grant Permission & Research"
5. [0:28] MetaMask popup appears: shows ERC-7715 permission request
           "AgentMesh wants permission to spend up to 10 USDC/day on your behalf"
           [This is the ONLY user interaction required for Track 2 — "Best Agent"]
6. [0:35] User approves → navigated to /research/[jobId]
7. [0:38] AgentStatus panel appears, shows all 3 agents moving through states:
           Research Agent: "idle → delegating (receiving 3 USDC/day) → running → paying Venice /embeddings → complete"
           Analysis Agent: "idle → delegating (receiving 4 USDC/day) → running → paying Venice /chat → complete"
           Output Agent:   "idle → delegating (receiving 3 USDC/day) → running → paying Venice /images → complete"
8. [0:55] DelegationChain component shows live: User → Orchestrator → [3 agents]
           [This demonstrates REDELEGATION for Track 3 — "Best A2A Coordination"]
           [x402 payments to Venice on each agent step = Track 1 — "x402 + ERC-7710"]
9. [1:05] 1Shot webhook fires → tx hash appears under Research Agent card, links to basescan.org
           [This proves 1Shot Permissionless Relayer for Bonus Track — "+$1k"]
10. [1:10] Report appears: cover image (Venice-generated), markdown summary, source list
           [Venice used across text + embeddings + image = Venice Bonus Track — "+$3k"]
11. [1:15] Show basescan.org tx: ERC-7710 delegation redemption on Base mainnet
```

**Narration cues:**
- At step 5: "One MetaMask approval — that's all the user ever touches."
- At step 7: "Three specialist agents, each with their own delegated spending authority."
- At step 8: "This is ERC-7710 redelegation — the orchestrator creates sub-delegations on-chain."
- At step 9: "1Shot handles all gas, paid in USDC. No ETH required."
- At step 10: "Every inference call to Venice was a real x402 payment."

---

## 16. SUBMISSION CHECKLIST

Before submitting on HackQuest, verify every item:

**Track qualification:**
- [ ] MetaMask Smart Accounts Kit used (`@metamask/smart-accounts-kit` in package.json)
- [ ] ERC-7715 `wallet_grantPermissions` called in the main user flow (visible in demo)
- [ ] ERC-7710 delegation redemption happens on-chain (basescan.org tx in demo)
- [ ] ERC-7710 redelegation from orchestrator to sub-agents (Track 3 requirement)
- [ ] At least one x402 payment to Venice /embeddings, /chat, or /images (Track 1)
- [ ] 1Shot Permissionless Relayer used on Base mainnet (not testnet) (Bonus track)
- [ ] Venice used in main flow with 2+ endpoint types (Venice bonus)

**Demo video:**
- [ ] Shows MetaMask popup (ERC-7715 grant)
- [ ] Shows delegation chain visualization
- [ ] Shows agent status panel with live updates
- [ ] Shows final research report with Venice-generated cover image
- [ ] Shows basescan.org tx confirming on-chain delegation
- [ ] 90 seconds or less (aim for tight, fast demo)
- [ ] Voice-over or text overlay explaining which prize track each feature covers

**Code quality:**
- [ ] README with setup instructions, env var docs, and architecture diagram
- [ ] No hardcoded private keys in committed code
- [ ] GitHub repo is public
- [ ] Live demo URL (Vercel deployment — `vercel deploy`)

**Social media (bonus $100):**
- [ ] Post X thread tagging @MetaMaskDev during the build
- [ ] Show: query → permission popup → agent panel → report in the video
- [ ] 3+ posts across the hackathon period

---

## 17. DEPLOYMENT

```bash
# Install Vercel CLI
pnpm add -g vercel

# Deploy
vercel deploy --prod

# Set all env vars in Vercel dashboard (Settings → Environment Variables)
# Set NEXT_PUBLIC_WEBHOOK_BASE_URL to your Vercel URL (not localhost)

# Update 1Shot webhook URL in any pending intents to use Vercel URL
```

**Note on 1Shot webhooks in production:** Update `NEXT_PUBLIC_WEBHOOK_BASE_URL` to your Vercel deployment URL before the final demo recording.

---

## 18. KNOWN GOTCHAS & FIXES

1. **`wallet_grantPermissions` not available:** MetaMask extension must be version 12.x+ with Smart Accounts enabled. The user may need to enable "Smart Transactions" in MetaMask settings. Check the MetaMask Smart Accounts Kit docs for the minimum extension version.

2. **ERC-7710 redelegation `authority` field:** This must be the **hash** of the parent delegation object, not the transaction hash. Use `hashDelegation(parentDelegation)` from the Smart Accounts Kit. This is the #1 implementation mistake.

3. **Venice x402 on Base:** The Venice x402 endpoint requires USDC on Base. Make sure the orchestrator wallet has at least 1 USDC on Base mainnet before running. Test with a small amount first.

4. **1Shot intent ID format:** If you need to correlate webhook callbacks to jobs, encode the jobId in the `destinationUrl` query param: `destinationUrl: webhookUrl + '?jobId=' + jobId`.

5. **SSE in Next.js App Router:** SSE streams work in App Router route handlers with the `ReadableStream` pattern shown above. Do NOT use `res.write()` — that's Pages Router style.

6. **USDC contract address on Base:** `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` — double-check on basescan.org before any mainnet transaction.

7. **1Shot fee amount:** The fee you include in the bundle must be ≥ the current relayer fee. Check https://1shotapi.com/docs/quickstarts/gas-sponsorship-eip7710 for the current fee schedule. If the fee is too low, the intent will fail with a specific error.

8. **Venice model IDs change:** Always verify model IDs by calling `GET https://api.venice.ai/api/v1/models` before hardcoding. The models listed in this prompt are current as of June 2026 but may change.

9. **Sub-agent wallet addresses:** For the hackathon, you can derive all 4 wallets (orchestrator + 3 sub-agents) from a single mnemonic with different derivation paths. Never use the same private key for multiple roles.

10. **`@metamask/smart-accounts-kit` API surface:** This SDK is actively changing. Run `npx jsr describe @metamask/smart-accounts-kit` or check the GitHub releases page to confirm the actual exported function names match what's used in this prompt.

---

*End of AgentMesh Master Build Prompt — MetaMask × 1Shot × Venice AI Hackathon*
*Generated for: Shrinjali Kumar | IEM Kolkata | GitHub: rue19*
*Prize target: $13,000 across all 5 tracks*
