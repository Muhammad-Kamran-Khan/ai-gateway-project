"use client";

import { motion } from "framer-motion";

export function Testimonials() {
  return (
    <section className="py-24 px-4 sm:px-[5vw] lg:px-20 bg-zinc-50 dark:bg-[#111113] border-b border-black/10 dark:border-white/10">
      <div className="max-w-[1200px] mx-auto">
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
          className="font-display text-[clamp(32px,4.5vw,54px)] font-black tracking-[-2px] leading-[1.08]"
        >
          Trusted by engineers<br/>who ship AI fast
        </motion.h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-14">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="testi-card bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-7 transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1"
          >
            <p className="text-[15px] leading-[1.7] text-zinc-500 mb-6">
              &quot;Dropped in AI Gateway in front of our OpenAI calls and instantly got caching, rate limiting, and DLP — without changing a single line of application code.&quot;
            </p>
            <div className="flex items-center gap-3">
              <div className="w-9.5 h-9.5 rounded-full bg-teal-500 flex items-center justify-center font-display text-[15px] font-extrabold text-white shrink-0">
                AK
              </div>
              <div>
                <div className="font-display text-[14px] font-bold text-zinc-900 dark:text-zinc-50">Alex Kim</div>
                <div className="text-[12px] text-zinc-400 mt-0.5">Staff Eng, fintech startup</div>
              </div>
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="testi-card bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-7 transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1"
          >
            <p className="text-[15px] leading-[1.7] text-zinc-500 mb-6">
              &quot;The semantic cache alone cut our Anthropic bill by 60%. Identical prompts from different users hit cache instead of burning tokens every time.&quot;
            </p>
            <div className="flex items-center gap-3">
              <div className="w-9.5 h-9.5 rounded-full bg-violet-500 flex items-center justify-center font-display text-[15px] font-extrabold text-white shrink-0">
                SR
              </div>
              <div>
                <div className="font-display text-[14px] font-bold text-zinc-900 dark:text-zinc-50">Sara Reyes</div>
                <div className="text-[12px] text-zinc-400 mt-0.5">ML Eng, SaaS platform</div>
              </div>
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="testi-card bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-7 transition-all duration-250 hover:border-black/15 dark:hover:border-white/15 hover:shadow-md hover:-translate-y-1"
          >
            <p className="text-[15px] leading-[1.7] text-zinc-500 mb-6">
              &quot;DLP is a must-have for our compliance requirements. AI Gateway blocks API keys and PII before they ever reach OpenAI. Finally a real enterprise solution.&quot;
            </p>
            <div className="flex items-center gap-3">
              <div className="w-9.5 h-9.5 rounded-full bg-orange-500 flex items-center justify-center font-display text-[15px] font-extrabold text-white shrink-0">
                MJ
              </div>
              <div>
                <div className="font-display text-[14px] font-bold text-zinc-900 dark:text-zinc-50">Marcus Johnson</div>
                <div className="text-[12px] text-zinc-400 mt-0.5">Security Eng, healthtech</div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
