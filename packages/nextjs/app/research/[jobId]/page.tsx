"use client";
import { useParams } from "next/navigation";
import { AgentStatusPanel } from "~~/components/AgentStatusPanel";
import { ReportViewer } from "~~/components/ReportViewer";
import { useJobStatus } from "~~/hooks/useJobStatus";

export default function ResearchPage() {
  const { jobId } = useParams();
  const { job, result, error } = useJobStatus(jobId as string);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <div className="p-8 bg-rose-900/20 border border-rose-500/50 rounded-2xl text-center">
          <h2 className="text-2xl font-bold text-rose-500 mb-2">Research Failed</h2>
          <p className="text-slate-400">{error}</p>
          <button
            onClick={() => (window.location.href = "/")}
            className="mt-6 px-6 py-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition-all"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-slate-400 font-mono">Initializing Stream...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
            {job.query}
          </h1>
          <p className="text-slate-500 text-sm font-mono">JOB ID: {jobId}</p>
        </header>

        {!result ? (
          <AgentStatusPanel agents={job.agents || {}} status={job.status || "created"} />
        ) : (
          <ReportViewer result={result} />
        )}
      </div>
    </div>
  );
}
