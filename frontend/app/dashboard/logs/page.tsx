"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { RefreshCw, Activity } from "lucide-react";

export default function LogsPage() {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);
  const supabase = createClient();

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: gateways } = await supabase
        .from("gateways")
        .select("id")
        .eq("user_id", session.user.id)
        .limit(1);

      if (!gateways || gateways.length === 0) return;
      const gatewayId = gateways[0].id;

      const { data } = await supabase
        .from("gateway_logs")
        .select("*")
        .eq("gateway_id", gatewayId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (data) {
        setLogs(data);
      }
    } catch (error) {
      console.error("Error fetching logs:", error);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const getCacheBadge = (status: string) => {
    const s = (status || 'MISS').toUpperCase();
    if (s === 'HIT') return <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[10px] font-medium tracking-[0.03em] bg-emerald-500/10 text-emerald-500 border border-emerald-500/15">HIT</span>;
    if (s === 'SKIP') return <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[10px] font-medium tracking-[0.03em] bg-amber-500/10 text-amber-500 border border-amber-500/15">SKIP</span>;
    return <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[10px] font-medium tracking-[0.03em] bg-zinc-100 dark:bg-[#111113] text-zinc-500 border border-black/10 dark:border-white/10">MISS</span>;
  };

  const getDlpBadge = (action: string) => {
    if (action === 'block') return <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[10px] font-medium tracking-[0.03em] bg-rose-500/10 text-rose-500 border border-rose-500/15">BLOCKED</span>;
    if (action === 'flag') return <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[10px] font-medium tracking-[0.03em] bg-amber-500/10 text-amber-500 border border-amber-500/15">FLAGGED</span>;
    return <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[10px] font-medium tracking-[0.03em] bg-emerald-500/5 text-zinc-500 border border-black/10 dark:border-white/10">CLEAN</span>;
  };

  return (
    <div className="p-7">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="font-display text-[22px] font-black tracking-[-0.5px] text-zinc-900 dark:text-zinc-50">Request Logs</h1>
          <p className="text-[13px] text-zinc-500 mt-1">Live stream of all proxied requests</p>
        </div>
        <button 
          onClick={fetchLogs}
          disabled={loading}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 text-zinc-500 text-[13px] font-medium transition-all hover:border-teal-500 hover:text-teal-500 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className="px-3.5 py-2.5 font-mono text-[9px] text-zinc-500 uppercase tracking-widest bg-zinc-50 dark:bg-[#111113] border-b border-black/10 dark:border-white/10 whitespace-nowrap">Time</th>
                <th className="px-3.5 py-2.5 font-mono text-[9px] text-zinc-500 uppercase tracking-widest bg-zinc-50 dark:bg-[#111113] border-b border-black/10 dark:border-white/10 whitespace-nowrap">Provider / Model</th>
                <th className="px-3.5 py-2.5 font-mono text-[9px] text-zinc-500 uppercase tracking-widest bg-zinc-50 dark:bg-[#111113] border-b border-black/10 dark:border-white/10 whitespace-nowrap">Tokens</th>
                <th className="px-3.5 py-2.5 font-mono text-[9px] text-zinc-500 uppercase tracking-widest bg-zinc-50 dark:bg-[#111113] border-b border-black/10 dark:border-white/10 whitespace-nowrap">Latency</th>
                <th className="px-3.5 py-2.5 font-mono text-[9px] text-zinc-500 uppercase tracking-widest bg-zinc-50 dark:bg-[#111113] border-b border-black/10 dark:border-white/10 whitespace-nowrap">Cache</th>
                <th className="px-3.5 py-2.5 font-mono text-[9px] text-zinc-500 uppercase tracking-widest bg-zinc-50 dark:bg-[#111113] border-b border-black/10 dark:border-white/10 whitespace-nowrap">Status</th>
                <th className="px-3.5 py-2.5 font-mono text-[9px] text-zinc-500 uppercase tracking-widest bg-zinc-50 dark:bg-[#111113] border-b border-black/10 dark:border-white/10 whitespace-nowrap">DLP</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center p-10 text-zinc-500 text-[13px]">
                    <div className="flex items-center justify-center gap-2">
                      <Activity className="w-4 h-4 animate-pulse" /> Loading logs...
                    </div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center p-12 text-zinc-500 text-[13px]">
                    No logs yet — send a request through your gateway first
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const tot = (log.tokens_prompt || 0) + (log.tokens_completion || 0);
                  const ok = log.status_code >= 200 && log.status_code < 300;
                  
                  return (
                    <tr key={log.id} className="hover:bg-zinc-50 dark:hover:bg-[#111113] transition-colors group border-b border-black/5 dark:border-white/5 last:border-0">
                      <td className="px-3.5 py-3 text-zinc-500 font-mono text-[11px] whitespace-nowrap">
                        {new Date(log.created_at).toLocaleTimeString()}
                      </td>
                      <td className="px-3.5 py-3">
                        <span className="font-mono text-[11px] bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 px-2 py-0.5 rounded-md text-zinc-500 whitespace-nowrap">
                          {log.provider || '—'}/{log.model || '—'}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                        {tot.toLocaleString()}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[11px] text-zinc-500">
                        {log.duration_ms ? `${log.duration_ms}ms` : '—'}
                      </td>
                      <td className="px-3.5 py-3">
                        {getCacheBadge(log.cache_status)}
                      </td>
                      <td className="px-3.5 py-3">
                        <span className={`font-mono text-xs font-bold ${ok ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {log.status_code || '—'}
                        </span>
                      </td>
                      <td className="px-3.5 py-3">
                        {getDlpBadge(log.dlp_action)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
