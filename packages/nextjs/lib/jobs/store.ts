import { randomUUID } from "crypto";
import type { AgentName, ResearchJob, SSEEvent, StartResearchRequest } from "~~/types";

// Singleton maps — survive route handler re-imports within the same Node process
const jobs = new Map<string, ResearchJob>();
const subscribers = new Map<string, Set<(e: SSEEvent) => void>>();

export function createJob(req: StartResearchRequest): ResearchJob {
  const id = randomUUID();
  const now = Date.now();
  const job: ResearchJob = {
    id,
    query: req.query,
    userAddress: req.userAddress,
    orchestratorAddress: process.env.ORCHESTRATOR_ADDRESS as `0x${string}`,
    status: "created",
    createdAt: now,
    updatedAt: now,
    agents: {
      research: { name: "research", status: "idle", spendingCap: "3 USDC/day", tasksCompleted: 0, totalTasks: 3 },
      analysis: { name: "analysis", status: "idle", spendingCap: "4 USDC/day", tasksCompleted: 0, totalTasks: 2 },
      output: { name: "output", status: "idle", spendingCap: "3 USDC/day", tasksCompleted: 0, totalTasks: 1 },
    },
  };
  jobs.set(id, job);
  return job;
}

export function getJob(id: string): ResearchJob | undefined {
  return jobs.get(id);
}

export function updateJob(id: string, patch: Partial<ResearchJob>): ResearchJob {
  const job = jobs.get(id);
  if (!job) throw new Error(`Job ${id} not found`);
  const updated = { ...job, ...patch, updatedAt: Date.now() };
  jobs.set(id, updated);
  emitJobEvent(id, {
    type: "job_update",
    data: { id: updated.id, status: updated.status, agents: updated.agents, updatedAt: updated.updatedAt },
  });
  return updated;
}

export function updateAgent(jobId: string, agent: AgentName, patch: Partial<ResearchJob["agents"][AgentName]>): void {
  const job = jobs.get(jobId);
  if (!job) return;
  updateJob(jobId, {
    agents: { ...job.agents, [agent]: { ...job.agents[agent], ...patch } },
  });
}

export function emitJobEvent(id: string, event: SSEEvent): void {
  subscribers.get(id)?.forEach(fn => fn(event));
}

export function subscribeToJob(id: string, fn: (e: SSEEvent) => void): () => void {
  if (!subscribers.has(id)) subscribers.set(id, new Set());
  subscribers.get(id)!.add(fn);
  return () => unsubscribeFromJob(id, fn);
}

export function unsubscribeFromJob(id: string, fn: (e: SSEEvent) => void): void {
  subscribers.get(id)?.delete(fn);
}
