"use client";

import { motion } from "framer-motion";
import { ArrowRight, HeartPulse } from "lucide-react";
import Link from "next/link";

export function CtaSection() {
  return (
    <section className="py-[120px] px-4 sm:px-[5vw] lg:px-20 text-center relative overflow-hidden">
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(0,201,167,0.07) 0%, transparent 70%)"
        }}
      />
      
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(var(--c-border) 1px, transparent 1px), linear-gradient(90deg, var(--c-border) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse 60% 80% at 50% 50%, black 20%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 60% 80% at 50% 50%, black 20%, transparent 100%)"
        }}
      />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="relative z-10 max-w-[800px] mx-auto"
      >
        <h2 className="font-display text-[clamp(38px,5vw,68px)] font-black tracking-[-2.5px] leading-[1.05] mb-5">
          Start proxying<br/>your AI calls today
        </h2>
        
        <p className="text-[18px] text-zinc-500 leading-[1.65] mb-11 max-w-[480px] mx-auto">
          Free to start. No credit card. Your gateway runs in 30 seconds on Render.com.
        </p>
        
        <div className="flex gap-3 flex-wrap justify-center">
          <Link 
            href="/login"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-[10px] bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 font-display text-[15px] font-extrabold transition-all duration-250 hover:-translate-y-0.5 hover:scale-[1.02] shadow-[0_4px_20px_rgba(0,0,0,0.2)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.25)] tracking-[-0.3px]"
          >
            <ArrowRight className="w-4 h-4" />
            Get started free
          </Link>
          <a 
            href="https://ai-api-gateway-2.onrender.com/health" 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[10px] bg-white dark:bg-[#1c1c1f] text-zinc-900 dark:text-zinc-50 font-semibold text-[15px] border border-black/10 dark:border-white/10 transition-all duration-200 hover:bg-zinc-50 dark:hover:bg-[#111113] hover:-translate-y-px shadow-sm"
          >
            <HeartPulse className="w-4 h-4" />
            Check status
          </a>
        </div>
        
        <p className="text-[13px] text-zinc-400 mt-5">
          Open source · MIT License · Self-hostable
        </p>
      </motion.div>
    </section>
  );
}
