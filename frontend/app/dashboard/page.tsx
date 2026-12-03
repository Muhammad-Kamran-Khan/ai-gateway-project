"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { 
  BarChart3, 
  Coins, 
  Database, 
  ShieldAlert,
  Activity
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { BillingButton } from "@/components/dashboard/BillingButton";

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [planType, setPlanType] = useState<'free' | 'premium'>('free');
  const [stats, setStats] = useState({
    requests: 0,
    tokens: 0,
    cacheRate: 0,
    dlpBlocks: 0
  });
  const [tokenData, setTokenData] = useState<any[]>([]);
  const [providerData, setProviderData] = useState<any[]>([]);
  const [statusData, setStatusData] = useState<any[]>([]);
  
  const supabase = createClient();

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: gateways } = await supabase
        .from("gateways")
        .select("id, plan_type")
        .eq("user_id", session.user.id)
        .limit(1);

      if (!gateways || gateways.length === 0) return;
      const gatewayId = gateways[0].id;
      setPlanType(gateways[0].plan_type || 'free');

      // Fetch logs
      const { data: logs } = await supabase
        .from("gateway_logs")
        .select("tokens_prompt, tokens_completion, cache_status, created_at, status_code, provider, dlp_action")
        .eq("gateway_id", gatewayId)
        .order("created_at", { ascending: false })
        .limit(500);

      if (logs) {
        const totalReqs = logs.length;
        const totalTokens = logs.reduce((acc, log) => acc + (log.tokens_prompt || 0) + (log.tokens_completion || 0), 0);
        const cacheHits = logs.filter(log => log.cache_status === "HIT").length;
        const dlpBlocks = logs.filter(log => log.dlp_action === "block").length;

        setStats({
          requests: totalReqs,
          tokens: totalTokens,
          cacheRate: totalReqs > 0 ? Math.round((cacheHits / totalReqs) * 100) : 0,
          dlpBlocks
        });

        // Process token data (last 7 days)
        const days = 7;
        const recentDays = Array.from({ length: days }, (_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (days - 1 - i));
          return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        });

        const tokenMap = new Map<string, number>();
        recentDays.forEach(d => tokenMap.set(d, 0));

        logs.forEach(log => {
          const d = new Date(log.created_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
          if (tokenMap.has(d)) {
            tokenMap.set(d, tokenMap.get(d)! + (log.tokens_prompt || 0) + (log.tokens_completion || 0));
          }
        });

        setTokenData(Array.from(tokenMap.entries()).map(([name, tokens]) => ({ name, tokens })));

        // Process provider data
        const provMap = new Map<string, number>();
        logs.forEach(log => {
          const p = log.provider || "unknown";
          provMap.set(p, (provMap.get(p) || 0) + 1);
        });
        setProviderData(Array.from(provMap.entries()).map(([name, value]) => ({ name, value })));

        // Process status data
        const statMap = new Map<string, number>();
        logs.forEach(log => {
          const s = String(log.status_code || "?");
          statMap.set(s, (statMap.get(s) || 0) + 1);
        });
        setStatusData(Array.from(statMap.entries()).map(([name, value]) => ({ name, value })));
      }

      setLoading(false);
    };

    fetchAnalytics();
  }, [supabase]);

  const COLORS = ['#00c9a7', '#7c3aed', '#f97316', '#f43f5e', '#0ea5e9'];
  const STATUS_COLORS = ['#10b981', '#f43f5e', '#f59e0b', '#7c3aed'];

  return (
    <div className="p-7">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="font-display text-[22px] font-black tracking-[-0.5px] text-zinc-900 dark:text-zinc-50">Analytics Overview</h1>
          <p className="text-[13px] text-zinc-500 mt-1">Real-time metrics from your AI Gateway edge</p>
        </div>
        {!loading && <BillingButton currentPlan={planType} />}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-4.5 relative overflow-hidden transition-all hover:border-black/20 dark:hover:border-white/20 hover:shadow-sm hover:-translate-y-[1px]">
          <div className="flex justify-between items-start mb-3">
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-500 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full font-medium bg-teal-500/10 text-teal-500">Live</span>
          </div>
          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mb-1">Total Requests</div>
          <div className="font-display text-[28px] font-black tracking-[-1px] leading-none text-zinc-900 dark:text-zinc-50">
            {loading ? "—" : stats.requests.toLocaleString()}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">last 500 records</div>
        </div>

        <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-4.5 relative overflow-hidden transition-all hover:border-black/20 dark:hover:border-white/20 hover:shadow-sm hover:-translate-y-[1px]">
          <div className="flex justify-between items-start mb-3">
            <div className="w-8 h-8 rounded-lg bg-violet-500/10 text-violet-500 flex items-center justify-center">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mb-1">Total Tokens</div>
          <div className="font-display text-[28px] font-black tracking-[-1px] leading-none text-zinc-900 dark:text-zinc-50">
            {loading ? "—" : stats.tokens >= 1000 ? (stats.tokens / 1000).toFixed(1) + 'k' : stats.tokens}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">prompt + completion</div>
        </div>

        <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-4.5 relative overflow-hidden transition-all hover:border-black/20 dark:hover:border-white/20 hover:shadow-sm hover:-translate-y-[1px]">
          <div className="flex justify-between items-start mb-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mb-1">Cache Hit Rate</div>
          <div className="font-display text-[28px] font-black tracking-[-1px] leading-none text-zinc-900 dark:text-zinc-50">
            {loading ? "—" : `${stats.cacheRate}%`}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">exact + semantic</div>
        </div>

        <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-4.5 relative overflow-hidden transition-all hover:border-black/20 dark:hover:border-white/20 hover:shadow-sm hover:-translate-y-[1px]">
          <div className="flex justify-between items-start mb-3">
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mb-1">DLP Blocks</div>
          <div className="font-display text-[28px] font-black tracking-[-1px] leading-none text-zinc-900 dark:text-zinc-50">
            {loading ? "—" : stats.dlpBlocks.toLocaleString()}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">requests blocked</div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-5 mb-3.5">
        <div className="font-display text-[13px] font-bold mb-3.5 flex items-center gap-2 text-zinc-900 dark:text-zinc-50">
          <div className="w-[7px] h-[7px] rounded-full bg-teal-500"></div>
          Token Volume — Last 7 Days
        </div>
        <div className="h-[200px] w-full">
          {loading ? (
            <div className="w-full h-full flex items-center justify-center text-zinc-500 text-[13px]">
              <Activity className="w-4 h-4 mr-2 animate-pulse" /> Loading chart data...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={tokenData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(150,150,150,0.1)" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#a1a1aa', fontFamily: 'monospace' }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#a1a1aa', fontFamily: 'monospace' }} 
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--c-surface)', 
                    border: '1px solid var(--c-border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontFamily: 'monospace'
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="tokens" 
                  stroke="#00c9a7" 
                  strokeWidth={2} 
                  dot={{ r: 4, fill: '#00c9a7', strokeWidth: 2, stroke: 'var(--c-surface)' }} 
                  activeDot={{ r: 6 }} 
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-5">
          <div className="font-display text-[13px] font-bold mb-3.5 flex items-center gap-2 text-zinc-900 dark:text-zinc-50">
            <div className="w-[7px] h-[7px] rounded-full bg-violet-500"></div>
            Provider Distribution
          </div>
          <div className="h-[200px] w-full">
            {loading ? (
              <div className="w-full h-full flex items-center justify-center text-zinc-500 text-[13px]">
                <Activity className="w-4 h-4 mr-2 animate-pulse" /> Loading chart data...
              </div>
            ) : providerData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={providerData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {providerData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="transparent" />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'var(--c-surface)', 
                      border: '1px solid var(--c-border)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontFamily: 'monospace'
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-500 text-[13px]">
                No data available
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-5">
          <div className="font-display text-[13px] font-bold mb-3.5 flex items-center gap-2 text-zinc-900 dark:text-zinc-50">
            <div className="w-[7px] h-[7px] rounded-full bg-sky-500"></div>
            Status Code Breakdown
          </div>
          <div className="h-[200px] w-full">
            {loading ? (
              <div className="w-full h-full flex items-center justify-center text-zinc-500 text-[13px]">
                <Activity className="w-4 h-4 mr-2 animate-pulse" /> Loading chart data...
              </div>
            ) : statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={STATUS_COLORS[index % STATUS_COLORS.length]} stroke="transparent" />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'var(--c-surface)', 
                      border: '1px solid var(--c-border)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontFamily: 'monospace'
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-500 text-[13px]">
                No data available
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
