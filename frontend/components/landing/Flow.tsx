"use client";

import { motion } from "motion/react";

export function Flow() {
  return (
    <section id="how" className="py-24 px-4 md:px-20 bg-zinc-100 dark:bg-zinc-950 border-y border-black/10 dark:border-white/10">
      <div className="max-w-7xl mx-auto">
        <motion.span 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="font-mono text-[11px] tracking-[0.12em] uppercase text-teal-500 mb-4 block"
        >
          {"// request lifecycle"}
        </motion.span>
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-[clamp(32px,4.5vw,54px)] font-black tracking-[-2px] leading-[1.08] font-display"
        >
          One request.<br/>Five intelligent steps.
        </motion.h2>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 md:gap-0 mt-16 relative">
          <div className="hidden md:block absolute top-7 left-[calc(10%+20px)] right-[calc(10%+20px)] h-px bg-black/10 dark:bg-white/10" />
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="px-3 text-center"
          >
            <div className="w-14 h-14 rounded-full bg-teal-500 border border-teal-500 flex items-center justify-center mx-auto mb-4.5 font-mono text-[15px] font-medium text-white relative z-10 transition-all duration-250">
              01
            </div>
            <div className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-50 mb-2 tracking-[-0.2px]">Auth & Config</div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-[1.55]">Token resolves config via 3-tier cache in &lt;1ms</div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="px-3 text-center"
          >
            <div className="w-14 h-14 rounded-full bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 flex items-center justify-center mx-auto mb-4.5 font-mono text-[15px] font-medium text-zinc-500 dark:text-zinc-400 relative z-10 transition-all duration-250">
              02
            </div>
            <div className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-50 mb-2 tracking-[-0.2px]">DLP Scan</div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-[1.55]">10 regex rules check for PII and secret leaks</div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="px-3 text-center"
          >
            <div className="w-14 h-14 rounded-full bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 flex items-center justify-center mx-auto mb-4.5 font-mono text-[15px] font-medium text-zinc-500 dark:text-zinc-400 relative z-10 transition-all duration-250">
              03
            </div>
            <div className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-50 mb-2 tracking-[-0.2px]">Rate Check</div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-[1.55]">Sliding window via gRPC + Redis Lua script</div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="px-3 text-center"
          >
            <div className="w-14 h-14 rounded-full bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 flex items-center justify-center mx-auto mb-4.5 font-mono text-[15px] font-medium text-zinc-500 dark:text-zinc-400 relative z-10 transition-all duration-250">
              04
            </div>
            <div className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-50 mb-2 tracking-[-0.2px]">Cache Lookup</div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-[1.55]">Exact hash &rarr; semantic vector &rarr; LLM fallback</div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="px-3 text-center"
          >
            <div className="w-14 h-14 rounded-full bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 flex items-center justify-center mx-auto mb-4.5 font-mono text-[15px] font-medium text-zinc-500 dark:text-zinc-400 relative z-10 transition-all duration-250">
              05
            </div>
            <div className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-50 mb-2 tracking-[-0.2px]">Log & Respond</div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-[1.55]">Detached thread logs analytics — zero latency added</div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
