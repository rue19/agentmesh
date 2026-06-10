"use client";

import { useRouter } from "next/navigation";
import type { NextPage } from "next";
import { ResearchForm } from "~~/components/ResearchForm";

const Home: NextPage = () => {
  const router = useRouter();

  const handleStart = (jobId: string) => {
    router.push(`/research/${jobId}`);
  };

  return (
    <div className="flex items-center flex-col grow pt-10 px-5 bg-slate-950 min-h-screen text-slate-100">
      <div className="max-w-4xl w-full flex flex-col items-center gap-8 py-12">
        <div className="flex flex-col items-center text-center gap-4">
          <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-3xl rotate-12 flex items-center justify-center shadow-xl shadow-cyan-500/20 mb-4">
            <svg className="w-12 h-12 text-white -rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.628.283a2 2 0 01-1.186.13l-2.014-.403a2 2 0 00-1.08.026L5.012 15.122a2 2 0 01-1.282-.134l-1.283-.641a2 2 0 00-2.447.447l-1.05 1.05a2 2 0 00-.447 2.447l.641 1.283a2 2 0 01.134 1.282l-.124 2.257a2 2 0 00.026 1.08l.403 2.014a2 2 0 01-.13 1.186l-.283.628a6 6 0 00-.517 3.86l.477 2.387a2 2 0 00.547 1.022l1.428 1.428a2 2 0 001.022.547l2.387.477a6 6 0 003.86-.517l.628-.283a2 2 0 011.186-.13l2.014.403a2 2 0 001.08-.026l2.257-.124a2 2 0 011.282.134l1.283.641a2 2 0 002.447-.447l1.05-1.05a2 2 0 00.447-2.447l-.641-1.283a2 2 0 01-.134-1.282l.124-2.257a2 2 0 00-.026-1.08l-.403-2.014a2 2 0 01.13-1.186l.283-.628a6 6 0 00.517-3.86l-.477-2.387a2 2 0 00-.547-1.022l-1.428-1.428z"
              />
            </svg>
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight">
            Agent<span className="text-cyan-500">Mesh</span>
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl">One question. One permission. Infinite research.</p>
          <div className="flex gap-3 mt-2">
            <span className="px-3 py-1 bg-slate-900 rounded-full border border-slate-800 text-[10px] font-mono text-slate-500">
              MetaMask Smart Accounts
            </span>
            <span className="px-3 py-1 bg-slate-900 rounded-full border border-slate-800 text-[10px] font-mono text-slate-500">
              Venice AI
            </span>
            <span className="px-3 py-1 bg-slate-900 rounded-full border border-slate-800 text-[10px] font-mono text-slate-500">
              1Shot Relayer
            </span>
          </div>
        </div>

        <ResearchForm onStart={handleStart} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-12">
          <div className="p-6 bg-slate-900/50 rounded-2xl border border-slate-800">
            <div className="text-cyan-500 mb-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="font-bold text-slate-200 mb-2">Zero Gas UX</h3>
            <p className="text-sm text-slate-500">
              1Shot Relayer handles all gas payments in USDC. No ETH required for research.
            </p>
          </div>
          <div className="p-6 bg-slate-900/50 rounded-2xl border border-slate-800">
            <div className="text-cyan-500 mb-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <h3 className="font-bold text-slate-200 mb-2">One Permission</h3>
            <p className="text-sm text-slate-500">
              Grant permission once via ERC-7715 and let agents work autonomously.
            </p>
          </div>
          <div className="p-6 bg-slate-900/50 rounded-2xl border border-slate-800">
            <div className="text-cyan-500 mb-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                />
              </svg>
            </div>
            <h3 className="font-bold text-slate-200 mb-2">AI-to-AI Coord</h3>
            <p className="text-sm text-slate-500">
              Orchestrator redelegates authority to specialist agents via ERC-7710.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
