"use client";

import { motion } from "motion/react";

export function Testimonials() {
  return (
    <section className="py-24 px-4 md:px-20 bg-zinc-100 dark:bg-zinc-950 border-y border-black/10 dark:border-white/10">
      <div className="max-w-7xl mx-auto">
        <motion.span 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="font-mono text-[11px] tracking-[0.12em] uppercase text-teal-500 mb-4 block"
        >
          {"// what devs say"}
        </motion.span>
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-[clamp(32px,4.5vw,54px)] font-black tracking-[-2px] leading-[1.08] font-display"
        >
          Trusted by engineers<br/>who ship AI fast
        </motion.h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-14">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-2xl p-7 transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1"
          >
            <p className="text-[15px] leading-[1.7] text-zinc-500 dark:text-zinc-400 mb-6">
              &quot;Dropped in AI Gateway in front of our OpenAI calls and instantly got caching, rate limiting, and DLP — without changing a single line of application code.&quot;
            </p>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-teal-500 flex items-center justify-center font-display text-[15px] font-extrabold text-white shrink-0">
                AK
              </div>
              <div>
                <div className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-50">Alex Kim</div>
                <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">Staff Eng, fintech startup</div>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-2xl p-7 transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1"
          >
            <p className="text-[15px] leading-[1.7] text-zinc-500 dark:text-zinc-400 mb-6">
              &quot;The semantic cache alone cut our Anthropic bill by 60%. Identical prompts from different users hit cache instead of burning tokens every time.&quot;
            </p>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-violet-500 flex items-center justify-center font-display text-[15px] font-extrabold text-white shrink-0">
                SR
              </div>
              <div>
                <div className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-50">Sara Reyes</div>
                <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">ML Eng, SaaS platform</div>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-2xl p-7 transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1"
          >
            <p className="text-[15px] leading-[1.7] text-zinc-500 dark:text-zinc-400 mb-6">
              &quot;DLP is a must-have for our compliance requirements. AI Gateway blocks API keys and PII before they ever reach OpenAI. Finally a real enterprise solution.&quot;
            </p>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-orange-500 flex items-center justify-center font-display text-[15px] font-extrabold text-white shrink-0">
                MJ
              </div>
              <div>
                <div className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-50">Marcus Johnson</div>
                <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">Security Eng, healthtech</div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
