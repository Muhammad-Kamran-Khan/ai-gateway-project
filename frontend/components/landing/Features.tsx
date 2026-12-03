"use client";

import { motion } from "motion/react";
import { Zap, Network, ShieldHalf, LineChart, Gauge, Plug, Lock } from "lucide-react";
import React from "react";

export function Features() {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section id="features" className="py-24 px-4 md:px-20 max-w-7xl mx-auto">
      <motion.span 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="font-mono text-[11px] tracking-[0.12em] uppercase text-teal-500 mb-4 block"
      >
        {"// capabilities"}
      </motion.span>
      <motion.h2 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-[clamp(32px,4.5vw,54px)] font-black tracking-[-2px] leading-[1.08] mb-4 max-w-[680px] font-display"
      >
        Everything you need<br/>to run AI reliably
      </motion.h2>
      <motion.p 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.1 }}
        className="text-[17px] text-zinc-500 dark:text-zinc-400 leading-[1.65] max-w-[520px] mb-16"
      >
        Enterprise-grade observability, automatic fallbacks, semantic caching, and data protection — all in one C++ proxy.
      </motion.p>

      <div className="grid grid-cols-1 md:grid-cols-12 auto-rows-[80px] gap-4">
        {/* Card 1 */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="col-span-1 md:col-span-7 row-span-4 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl p-8 relative overflow-hidden transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1 group"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_var(--bx,50%)_var(--by,50%),rgba(0,201,167,0.06),transparent_55%)] opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none" />
          <div className="w-12 h-12 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center mb-5">
            <Zap className="w-6 h-6" />
          </div>
          <h3 className="font-display text-xl font-extrabold tracking-[-0.4px] mb-2.5 text-zinc-900 dark:text-zinc-50">Semantic Caching</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-[1.65]">Exact-match and 768-dim vector-similarity caching via RediSearch. Identical and semantically equivalent queries return in microseconds — no LLM call, no cost.</p>
          <div className="mt-6 bg-zinc-100 dark:bg-zinc-950 border border-black/10 dark:border-white/10 rounded-xl p-4 overflow-hidden">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="w-[60px]">Exact</span>
                <div className="flex-1 h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-teal-500 transition-all duration-[1.5s] ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ width: mounted ? '92%' : '0%' }} />
                </div>
                <span className="w-9 text-right text-zinc-400 dark:text-zinc-500">92%</span>
              </div>
              <div className="flex items-center gap-2.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="w-[60px]">Semantic</span>
                <div className="flex-1 h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-violet-500 transition-all duration-[1.5s] ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ width: mounted ? '67%' : '0%' }} />
                </div>
                <span className="w-9 text-right text-zinc-400 dark:text-zinc-500">67%</span>
              </div>
              <div className="flex items-center gap-2.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="w-[60px]">Miss</span>
                <div className="flex-1 h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-zinc-300 dark:bg-zinc-700 transition-all duration-[1.5s] ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ width: mounted ? '22%' : '0%' }} />
                </div>
                <span className="w-9 text-right text-zinc-400 dark:text-zinc-500">22%</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Card 2 */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="col-span-1 md:col-span-5 row-span-4 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl p-8 relative overflow-hidden transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1 group"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_var(--bx,50%)_var(--by,50%),rgba(124,58,237,0.06),transparent_55%)] opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none" />
          <div className="w-12 h-12 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center mb-5">
            <Network className="w-6 h-6" />
          </div>
          <h3 className="font-display text-xl font-extrabold tracking-[-0.4px] mb-2.5 text-zinc-900 dark:text-zinc-50">Fallback Chains</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-[1.65]">Visual drag-and-drop builder. Define ordered provider sequences — if Gemini fails, route to GPT-4o, then Claude. Zero downtime.</p>
          <div className="mt-6 bg-zinc-100 dark:bg-zinc-950 border border-black/10 dark:border-white/10 rounded-xl p-4 overflow-hidden">
            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="px-3 py-1 rounded-full font-mono text-[11px] font-medium border border-sky-500/30 text-sky-500 bg-sky-500/5">Gemini</div>
              <span className="text-zinc-400 dark:text-zinc-500 text-base font-light">&rarr;</span>
              <div className="px-3 py-1 rounded-full font-mono text-[11px] font-medium border border-emerald-500/30 text-emerald-500 bg-emerald-500/5">GPT-4o</div>
              <span className="text-zinc-400 dark:text-zinc-500 text-base font-light">&rarr;</span>
              <div className="px-3 py-1 rounded-full font-mono text-[11px] font-medium border border-orange-500/30 text-orange-500 bg-orange-500/5">Claude</div>
            </div>
            <div className="mt-2.5 font-mono text-[11px] text-zinc-400 dark:text-zinc-500">on fail &rarr; try next provider</div>
          </div>
        </motion.div>

        {/* Card 3 */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="col-span-1 md:col-span-5 row-span-4 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl p-8 relative overflow-hidden transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1 group"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_var(--bx,50%)_var(--by,50%),rgba(249,115,22,0.06),transparent_55%)] opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none" />
          <div className="w-12 h-12 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center mb-5">
            <ShieldHalf className="w-6 h-6" />
          </div>
          <h3 className="font-display text-xl font-extrabold tracking-[-0.4px] mb-2.5 text-zinc-900 dark:text-zinc-50">DLP Guardrails</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-[1.65]">10 Gitleaks regex rules enforced in C++ at the edge. AWS keys, credit cards, API tokens, PII — blocked before a single token reaches any LLM.</p>
        </motion.div>

        {/* Card 4 */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="col-span-1 md:col-span-7 row-span-4 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl p-8 relative overflow-hidden transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1 group"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_var(--bx,50%)_var(--by,50%),rgba(14,165,233,0.06),transparent_55%)] opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none" />
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center mb-5">
            <LineChart className="w-6 h-6" />
          </div>
          <h3 className="font-display text-xl font-extrabold tracking-[-0.4px] mb-2.5 text-zinc-900 dark:text-zinc-50">Real-time Analytics Dashboard</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-[1.65]">Token usage, latency histograms, cache rates, provider distribution, DLP events. All backed by Supabase and Redis Streams with sub-second freshness.</p>
        </motion.div>

        {/* Card 5 */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="col-span-1 md:col-span-4 row-span-3 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl p-8 relative overflow-hidden transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1 group"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_var(--bx,50%)_var(--by,50%),rgba(245,158,11,0.06),transparent_55%)] opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none" />
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-5">
            <Gauge className="w-6 h-6" />
          </div>
          <h3 className="font-display text-xl font-extrabold tracking-[-0.4px] mb-2.5 text-zinc-900 dark:text-zinc-50">Rate Limiting</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-[1.65]">gRPC sliding-window via Lua scripts. Refunds on cache hits. Fail-open on outage.</p>
        </motion.div>

        {/* Card 6 */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="col-span-1 md:col-span-4 row-span-3 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl p-8 relative overflow-hidden transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1 group"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_var(--bx,50%)_var(--by,50%),rgba(16,185,129,0.06),transparent_55%)] opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none" />
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-5">
            <Plug className="w-6 h-6" />
          </div>
          <h3 className="font-display text-xl font-extrabold tracking-[-0.4px] mb-2.5 text-zinc-900 dark:text-zinc-50">Drop-in Compatible</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-[1.65]">100% OpenAI API compatible. Change one URL, get full observability — no SDK changes.</p>
        </motion.div>

        {/* Card 7 */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="col-span-1 md:col-span-4 row-span-3 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl p-8 relative overflow-hidden transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1 group"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_var(--bx,50%)_var(--by,50%),rgba(244,63,94,0.06),transparent_55%)] opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none" />
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center mb-5">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="font-display text-xl font-extrabold tracking-[-0.4px] mb-2.5 text-zinc-900 dark:text-zinc-50">Auth & Multi-tenant</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-[1.65]">Gateway tokens per user. Supabase RLS for row-level data isolation per tenant.</p>
        </motion.div>

      </div>
    </section>
  );
}
