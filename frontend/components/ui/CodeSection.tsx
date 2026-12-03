"use client";

import { motion } from "framer-motion";
import { Rocket, RefreshCw, Eye } from "lucide-react";
import { CodeTabs } from "./CodeTabs";

export function CodeSection() {
  return (
    <section className="py-24 px-4 sm:px-[5vw] lg:px-20 max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-20 items-center">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <span className="font-mono text-[11px] tracking-[0.12em] uppercase text-teal-500 mb-4 block">
          {"// integration"}
        </span>
        <h2 className="font-display text-[clamp(28px,3.5vw,44px)] font-black tracking-[-2px] leading-[1.08] mb-3.5">
          Works with every<br/>OpenAI SDK
        </h2>
        
        <CodeTabs />
      </motion.div>
      
      <motion.ul 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.1 }}
        className="flex flex-col gap-6 list-none"
      >
        <li className="flex gap-4 items-start">
          <div className="w-10.5 h-10.5 rounded-[11px] bg-teal-500/10 text-teal-500 flex items-center justify-center shrink-0 mt-0.5">
            <Rocket className="w-[18px] h-[18px]" />
          </div>
          <div>
            <h3 className="font-display text-[16px] font-extrabold text-zinc-900 dark:text-zinc-50 mb-1.5 tracking-[-0.2px]">One-line migration</h3>
            <p className="text-[14px] text-zinc-500 leading-[1.6]">Change only your <code className="text-teal-500 font-mono text-[12px]">baseURL</code>. Every existing API call works without modification.</p>
          </div>
        </li>
        
        <li className="flex gap-4 items-start">
          <div className="w-10.5 h-10.5 rounded-[11px] bg-violet-500/10 text-violet-500 flex items-center justify-center shrink-0 mt-0.5">
            <RefreshCw className="w-[18px] h-[18px]" />
          </div>
          <div>
            <h3 className="font-display text-[16px] font-extrabold text-zinc-900 dark:text-zinc-50 mb-1.5 tracking-[-0.2px]">Provider routing syntax</h3>
            <p className="text-[14px] text-zinc-500 leading-[1.6]">Use <code className="text-teal-500 font-mono text-[12px]">google/gemini-2.0-flash</code>, <code className="text-teal-500 font-mono text-[12px]">openai/gpt-4o</code>, or <code className="text-teal-500 font-mono text-[12px]">anthropic/claude-sonnet</code> — translated natively.</p>
          </div>
        </li>
        
        <li className="flex gap-4 items-start">
          <div className="w-10.5 h-10.5 rounded-[11px] bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0 mt-0.5">
            <Eye className="w-[18px] h-[18px]" />
          </div>
          <div>
            <h3 className="font-display text-[16px] font-extrabold text-zinc-900 dark:text-zinc-50 mb-1.5 tracking-[-0.2px]">Transparent cache headers</h3>
            <p className="text-[14px] text-zinc-500 leading-[1.6]">Every response includes <code className="text-teal-500 font-mono text-[12px]">cf-aig-cache-status</code> — no instrumentation code needed.</p>
          </div>
        </li>
      </motion.ul>
    </section>
  );
}
