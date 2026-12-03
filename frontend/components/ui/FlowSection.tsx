"use client";

import { motion } from "framer-motion";

export function FlowSection() {
  const steps = [
    { num: "01", title: "Auth & Config", text: "Token resolves config via 3-tier cache in <1ms", active: true },
    { num: "02", title: "DLP Scan", text: "10 regex rules check for PII and secret leaks", active: false },
    { num: "03", title: "Rate Check", text: "Sliding window via gRPC + Redis Lua script", active: false },
    { num: "04", title: "Cache Lookup", text: "Exact hash → semantic vector → LLM fallback", active: false },
    { num: "05", title: "Log & Respond", text: "Detached thread logs analytics — zero latency added", active: false },
  ];

  return (
    <section id="how" className="py-24 px-4 sm:px-[5vw] lg:px-20 bg-zinc-50 dark:bg-[#111113] border-y border-black/10 dark:border-white/10">
      <div className="max-w-[1200px] mx-auto">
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
          className="font-display text-[clamp(32px,4.5vw,54px)] font-black tracking-[-2px] leading-[1.08] mb-16"
        >
          One request.<br/>Five intelligent steps.
        </motion.h2>
        
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 md:gap-0 relative mt-16">
          <div className="hidden md:block absolute top-7 left-[calc(10%+20px)] right-[calc(10%+20px)] h-[1px] bg-black/10 dark:bg-white/10" />
          
          {steps.map((step, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="px-3 text-center relative z-10"
            >
              <div className={`w-14 h-14 rounded-full border flex items-center justify-center mx-auto mb-4.5 font-mono text-[15px] font-medium transition-all duration-250 ${
                step.active 
                  ? "bg-teal-500 border-teal-500 text-white" 
                  : "bg-white dark:bg-[#1c1c1f] border-black/10 dark:border-white/10 text-zinc-500"
              }`}>
                {step.num}
              </div>
              <h3 className="font-display text-[14px] font-bold text-zinc-900 dark:text-zinc-50 mb-2 tracking-[-0.2px]">{step.title}</h3>
              <p className="text-[12px] text-zinc-500 leading-[1.55]">{step.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
