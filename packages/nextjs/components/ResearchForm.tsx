"use client";
import { useState } from "react";
import { useAccount } from "wagmi";
import { config } from "~~/lib/config";
import { MetaMaskError, requestUSDCPermission } from "~~/lib/metamask/permissions";

export function ResearchForm({ onStart }: { onStart: (jobId: string) => void }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { address } = useAccount();

  const handleResearch = async () => {
    if (!query || !address) return;
    setLoading(true);
    setError(null);

    try {
      const permissionContext = await requestUSDCPermission(config.orchestratorAddress as `0x${string}`);

      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          userAddress: address,
          permissionContext,
        }),
      });

      const data = await response.json();
      if (data.jobId) {
        onStart(data.jobId);
      } else {
        setError(data.error || "Failed to start research");
      }
    } catch (err) {
      if (err instanceof MetaMaskError) {
        setError(err.message);
      } else {
        setError(String(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full max-w-2xl mx-auto p-6 bg-slate-900 rounded-xl border border-slate-800 shadow-2xl">
      <h2 className="text-2xl font-bold text-cyan-400">Autonomous Research</h2>
      <textarea
        className="w-full h-32 p-4 bg-slate-950 text-slate-200 border border-slate-700 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none transition-all"
        placeholder="Enter your research topic..."
        value={query}
        onChange={e => setQuery(e.target.value)}
        disabled={loading}
      />

      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="px-2 py-1 bg-slate-800 rounded border border-slate-700">10 USDC/day cap</span>
          <span className="px-2 py-1 bg-slate-800 rounded border border-slate-700">24h expiry</span>
          <span className="px-2 py-1 bg-slate-800 rounded border border-slate-700">Base Mainnet</span>
        </div>

        <button
          className={`w-full py-3 px-6 rounded-lg font-bold text-lg transition-all ${
            loading || !query || !address
              ? "bg-slate-800 text-slate-500 cursor-not-allowed"
              : "bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-900/20"
          }`}
          onClick={handleResearch}
          disabled={loading || !query || !address}
        >
          {loading ? "Requesting Permission..." : "Grant Permission & Research"}
        </button>

        {error && <p className="text-rose-500 text-sm mt-2">{error}</p>}
        {!address && <p className="text-amber-500 text-sm mt-2">Please connect your wallet first</p>}
      </div>
    </div>
  );
}
