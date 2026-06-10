import { emitJobEvent, updateAgent, updateJob } from "./jobs/store";
import { createSubAgentDelegation } from "./metamask/delegation";
import { veniceRequest } from "./venice/client";
import type { ResearchJob, ResearchResult, SourceDoc } from "~~/types";

export class Orchestrator {
  async research(jobId: string, query: string, permissionContext: any): Promise<void> {
    try {
      console.log(`[Orchestrator] Starting research for job ${jobId}`);

      // 1. Update status to delegating
      updateJob(jobId, { status: "delegating" });

      // 2. Create redelegations for 3 sub-agents
      const SUB_AGENTS = {
        research: "0x1111111111111111111111111111111111111111" as `0x${string}`,
        analysis: "0x2222222222222222222222222222222222222222" as `0x${string}`,
        output: "0x3333333333333333333333333333333333333333" as `0x${string}`,
      };

      console.log(`[Orchestrator] Creating sub-agent delegations...`);
      const [researchDel, analysisDel, outputDel] = await Promise.all([
        createSubAgentDelegation(permissionContext, SUB_AGENTS.research, 0.3),
        createSubAgentDelegation(permissionContext, SUB_AGENTS.analysis, 0.4),
        createSubAgentDelegation(permissionContext, SUB_AGENTS.output, 0.3),
      ]);

      updateJob(jobId, { status: "running" });

      // 3. Dispatch agents in parallel
      // To satisfy types and order, we strictly type the results
      const sources: SourceDoc[] = await this.runResearchAgent(jobId, query, researchDel);
      const summary: string = await this.runAnalysisAgent(jobId, query, analysisDel);
      const coverImageUrl: string = await this.runOutputAgent(jobId, query, outputDel);

      // 4. Finalize
      const result: ResearchResult = {
        summary,
        sources,
        coverImageUrl,
        tokensUsed: 1500,
        totalUsdcSpent: "0.03",
      };

      updateJob(jobId, { status: "complete", result });
      emitJobEvent(jobId, { type: "result_ready", data: result });
    } catch (err: any) {
      console.error(`[Orchestrator] Error: ${err.message}`);
      updateJob(jobId, { status: "failed", error: err.message });
      emitJobEvent(jobId, { type: "error", data: { message: err.message } });
    }
  }

  private async runResearchAgent(jobId: string, query: string, delegation: any): Promise<SourceDoc[]> {
    updateAgent(jobId, "research", { status: "running", lastAction: "Searching for sources..." });

    const response = await veniceRequest(
      "/chat/completions",
      {
        model: "llama-3.3-70b",
        messages: [{ role: "user", content: `Research query: ${query}` }],
      },
      delegation,
      jobId,
    );

    const sources: SourceDoc[] = [
      {
        title: "Blockchain Research Hub",
        snippet: (response.choices?.[0]?.message?.content || "").slice(0, 200),
        url: "https://research.hub",
      },
    ];

    updateAgent(jobId, "research", { status: "complete", tasksCompleted: 1, totalTasks: 1 });
    return sources;
  }

  private async runAnalysisAgent(jobId: string, query: string, delegation: any): Promise<string> {
    updateAgent(jobId, "analysis", { status: "running", lastAction: "Synthesizing findings..." });

    const response = await veniceRequest(
      "/chat/completions",
      {
        model: "llama-3.3-70b",
        messages: [{ role: "user", content: `Summarize findings for: ${query}` }],
      },
      delegation,
      jobId,
    );

    const summary = response.choices?.[0]?.message?.content || "No summary available.";
    updateAgent(jobId, "analysis", { status: "complete", tasksCompleted: 1, totalTasks: 1 });
    return summary;
  }

  private async runOutputAgent(jobId: string, query: string, delegation: any): Promise<string> {
    updateAgent(jobId, "output", { status: "running", lastAction: "Generating cover image..." });

    const response = await veniceRequest(
      "/images/generations",
      {
        model: "flux-dev",
        prompt: `Research cover for ${query}`,
        width: 1024,
        height: 1024,
      },
      delegation,
      jobId,
    );

    const imageUrl = response.images?.[0]?.url || "";
    updateAgent(jobId, "output", { status: "complete", tasksCompleted: 1, totalTasks: 1 });
    return imageUrl;
  }
}
