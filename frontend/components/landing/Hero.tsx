"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { ArrowRight, PlayCircle } from "lucide-react";

export function Hero() {
  return (
    <section className="relative overflow-hidden min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-4 md:px-20 pt-24 pb-20 text-center">
      {/* Noise overlay */}
      <div 
        className="absolute inset-0 z-0 pointer-events-none opacity-50"
        style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E\")"
        }}
      />
      {/* Grid background */}
      <div 
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(var(--color-c-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-c-border) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 100%)"
        }}
      />
      {/* Glow */}
      <div className="absolute w-[800px] h-[400px] -top-[200px] left-1/2 -translate-x-1/2 bg-[radial-gradient(ellipse,rgba(0,201,167,0.12)_0%,transparent_65%)] blur-[60px] pointer-events-none z-0" />

      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}
        className="relative z-10 inline-flex items-center gap-2 py-1.5 pr-3.5 pl-2 bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-full text-[13px] font-medium text-zinc-500 dark:text-zinc-400 mb-8 shadow-sm"
      >
        <div className="w-5 h-5 rounded-full bg-teal-500/10 flex items-center justify-center relative">
          <div className="w-1.5 h-1.5 rounded-full bg-teal-500 shadow-[0_0_8px_rgba(0,201,167,0.6)] animate-[breathe_2s_ease_infinite]" />
        </div>
        <span>Now in production</span>
        <span className="px-2 py-0.5 rounded-full bg-teal-500 text-white text-[11px] font-bold font-display tracking-wide">v1.0</span>
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        className="relative z-10 text-[clamp(44px,6.5vw,88px)] font-black leading-[1.0] tracking-[-3px] mb-6 font-display"
      >
        <span className="text-zinc-900 dark:text-zinc-50">The AI Proxy</span><br />
        <span className="text-grad">Built for Scale</span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        className="relative z-10 text-[clamp(17px,2.2vw,22px)] text-zinc-500 dark:text-zinc-400 leading-[1.65] max-w-[640px] mx-auto mb-11 font-normal"
      >
        One endpoint to rule them all. Route, cache, monitor, and protect every AI API call across OpenAI, Google, and Anthropic with enterprise-grade reliability.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
        className="relative z-10 flex gap-3 flex-wrap justify-center"
      >
        <Link href="/signup" className="inline-flex items-center gap-2 py-3.5 px-8 rounded-xl bg-zinc-900 dark:bg-zinc-50 text-white dark:text-black font-display text-[15px] font-extrabold tracking-[-0.3px] shadow-[0_4px_20px_rgba(0,0,0,0.2)] hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-[0_8px_32px_rgba(0,0,0,0.25)] transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]">
          <ArrowRight className="w-4 h-4" />
          Start building free
        </Link>
        <Link href="#features" className="inline-flex items-center gap-2 py-3.5 px-7 rounded-xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 font-semibold text-[15px] border border-black/10 dark:border-white/10 shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:-translate-y-px transition-all duration-200">
          <PlayCircle className="w-4 h-4" />
          See how it works
        </Link>
      </motion.div>

      {/* Terminal Window */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.4 }}
        className="relative z-10 mt-16 w-full max-w-[800px]"
      >
        <div className="bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-2xl overflow-hidden shadow-2xl ring-1 ring-black/5 dark:ring-white/5 text-left">
          <div className="bg-zinc-100 dark:bg-zinc-950 px-4 py-3 flex items-center gap-2 border-b border-black/10 dark:border-white/10">
            <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
            <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
            <div className="w-3 h-3 rounded-full bg-[#28c941]" />
            <span className="ml-auto font-mono text-xs text-zinc-400 dark:text-zinc-500">POST https://ai-api-gateway-2.onrender.com/v1/chat/completions</span>
          </div>
          <div className="p-6 md:p-8 font-mono text-[13.5px] leading-loose text-zinc-800 dark:text-zinc-200">
            <span className="text-zinc-400 dark:text-zinc-500">{"// Drop-in replacement — just change the base URL"}</span><br/>
            <span className="text-violet-500">import</span> OpenAI <span className="text-violet-500">from</span> <span className="text-teal-500">&apos;openai&apos;</span>;<br/><br/>
            <span className="text-violet-500">const</span> ai = <span className="text-violet-500">new</span> OpenAI(&#123;<br/>
            &nbsp;&nbsp;baseURL: <span className="text-teal-500">&quot;https://ai-api-gateway-2.onrender.com&quot;</span>,<br/>
            &nbsp;&nbsp;apiKey: process.env.<span className="text-amber-500">GATEWAY_TOKEN</span><br/>
            &#125;);<br/><br/>
            <span className="text-violet-500">const</span> res = <span className="text-violet-500">await</span> ai.chat.completions.<span className="text-sky-500">create</span>(&#123;<br/>
            &nbsp;&nbsp;model: <span className="text-teal-500">&quot;google/gemini-2.0-flash&quot;</span>,  <span className="text-zinc-400 dark:text-zinc-500">{"// or openai/* anthropic/*"}</span><br/>
            &nbsp;&nbsp;messages: [&#123; role: <span className="text-teal-500">&quot;user&quot;</span>, content: <span className="text-teal-500">&quot;Hello!&quot;</span> &#125;]<br/>
            &#125;);<br/><br/>
            <span className="text-emerald-500">{"// ✓  12ms response  ·  Cache HIT  ·  DLP CLEAN  ·  149 tokens"}</span><span className="inline-block w-0.5 h-[1em] bg-teal-500 align-text-bottom animate-[blink_1s_infinite]" />
          </div>
        </div>
      </motion.div>
    </section>
  );
}
