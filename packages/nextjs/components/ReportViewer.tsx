"use client";
import ReactMarkdown from "react-markdown";
import { ResearchResult } from "~~/types";

export function ReportViewer({ result }: { result: ResearchResult }) {
  return (
    <div className="flex flex-col gap-8 w-full max-w-4xl mx-auto p-8 bg-slate-900 rounded-3xl border border-slate-800 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-1000">
      {result.coverImageUrl && (
        <div className="w-full aspect-video rounded-2xl overflow-hidden border border-slate-800 shadow-inner">
          <img src={result.coverImageUrl} alt="Research Cover" className="w-full h-full object-cover" />
        </div>
      )}

      <div className="flex justify-between items-center px-2 py-3 bg-slate-950/50 rounded-xl border border-slate-800 text-[10px] font-mono text-slate-400">
        <div className="flex gap-4">
          <span>TOKENS: {result.tokensUsed}</span>
          <span>COST: ${result.totalUsdcSpent} USDC</span>
        </div>
        <div className="text-cyan-500">PROCESSED BY AGENTMESH v1.0</div>
      </div>

      <div className="prose prose-invert prose-cyan max-w-none">
        <ReactMarkdown>{result.summary}</ReactMarkdown>
      </div>

      <div className="mt-8 border-t border-slate-800 pt-8">
        <h4 className="text-lg font-bold text-slate-200 mb-4">Sources & Evidence</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {result.sources.map((source, i) => (
            <a
              key={i}
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="p-4 bg-slate-950 rounded-xl border border-slate-800 hover:border-cyan-500/50 transition-all group"
            >
              <h5 className="text-sm font-bold text-cyan-400 mb-1 group-hover:text-cyan-300 truncate">
                {source.title}
              </h5>
              <p className="text-xs text-slate-500 line-clamp-2">{source.snippet}</p>
            </a>
          ))}
        </div>
      </div>

      <button
        onClick={() => (window.location.href = "/")}
        className="mt-8 w-full py-4 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-all"
      >
        Run Another Research
      </button>
    </div>
  );
}
