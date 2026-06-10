"use client";
import { AgentState, JobStatus } from "~~/types";

export function AgentStatusPanel({ agents, status }: { agents: Record<string, AgentState>; status: JobStatus }) {
  const agentList = Object.values(agents);

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto p-6 bg-slate-900/50 rounded-2xl border border-slate-800 backdrop-blur-sm">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <span className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse"></span>
          Job Status: <span className="text-cyan-400 capitalize">{status.replace(/_/g, " ")}</span>
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {agentList.map(agent => (
          <div
            key={agent.name}
            className={`p-4 rounded-xl border transition-all ${
              agent.status === "running" || agent.status === "paying"
                ? "bg-slate-800 border-cyan-500/50 shadow-lg shadow-cyan-500/10"
                : "bg-slate-950 border-slate-800"
            }`}
          >
            <div className="flex justify-between items-start mb-3">
              <h4 className="font-bold text-slate-200 capitalize">{agent.name} Agent</h4>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                  agent.status === "complete"
                    ? "bg-green-500/20 text-green-400 border border-green-500/30"
                    : agent.status === "running" || agent.status === "paying"
                      ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                      : "bg-slate-800 text-slate-500 border border-slate-700"
                }`}
              >
                {agent.status.toUpperCase()}
              </span>
            </div>

            <p className="text-xs text-slate-400 mb-2 font-mono h-8 overflow-hidden">
              {agent.lastAction || "Waiting to start..."}
            </p>

            <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden mb-2">
              <div
                className="bg-cyan-500 h-full transition-all duration-500"
                style={{ width: `${(agent.tasksCompleted / agent.totalTasks) * 100}%` }}
              ></div>
            </div>

            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-slate-500">{agent.spendingCap}</span>
              <span className="text-slate-300">
                {agent.tasksCompleted}/{agent.totalTasks} tasks
              </span>
            </div>

            {agent.txHash && (
              <a
                href={`https://basescan.org/tx/${agent.txHash}`}
                target="_blank"
                rel="noreferrer"
                className="block mt-2 text-[10px] text-cyan-500 hover:text-cyan-400 underline truncate"
              >
                {agent.txHash}
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
