"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { ArrowRight, HeartPulse } from "lucide-react";

export function CtaHero() {
  return (
    <section className="py-[120px] px-4 md:px-20 text-center relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_50%,rgba(0,201,167,0.07)_0%,transparent_70%)] pointer-events-none" />
      <div 
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(var(--color-c-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-c-border) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse 60% 80% at 50% 50%, black 20%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 60% 80% at 50% 50%, black 20%, transparent 100%)"
        }}
      />
      <div className="relative z-10 max-w-[800px] mx-auto">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-[clamp(38px,5vw,68px)] font-black tracking-[-2.5px] leading-[1.05] mb-5 font-display"
        >
          Start proxying<br/>your AI calls today
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-lg text-zinc-500 dark:text-zinc-400 leading-[1.65] mb-11 max-w-[480px] mx-auto"
        >
          Free to start. No credit card. Your gateway runs in 30 seconds on Render.com.
        </motion.p>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="flex gap-3 flex-wrap justify-center"
        >
          <Link href="/signup" className="inline-flex items-center gap-2 py-3.5 px-8 rounded-xl bg-zinc-900 dark:bg-zinc-50 text-white dark:text-black font-display text-[15px] font-extrabold tracking-[-0.3px] shadow-[0_4px_20px_rgba(0,0,0,0.2)] hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-[0_8px_32px_rgba(0,0,0,0.25)] transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]">
            <ArrowRight className="w-4 h-4" />
            Get started free
          </Link>
          <Link href="https://ai-api-gateway-2.onrender.com/health" target="_blank" className="inline-flex items-center gap-2 py-3.5 px-7 rounded-xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 font-semibold text-[15px] border border-black/10 dark:border-white/10 shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:-translate-y-px transition-all duration-200">
            <HeartPulse className="w-4 h-4" />
            Check status
          </Link>
        </motion.div>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="text-[13px] text-zinc-400 dark:text-zinc-500 mt-5"
        >
          Open source · MIT License · Self-hostable
        </motion.p>
      </div>
    </section>
  );
}
