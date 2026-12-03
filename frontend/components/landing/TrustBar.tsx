"use client";

import { Database, Leaf, Server, ShieldHalf } from "lucide-react";

export function TrustBar() {
  return (
    <div className="border-y border-black/10 dark:border-white/10 py-7 px-4 md:px-20 bg-zinc-100 dark:bg-zinc-950 overflow-hidden relative">
      <div className="flex gap-16 items-center whitespace-nowrap w-max animate-[scrollTrack_25s_linear_infinite]">
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <span className="text-xl">◎</span> OpenAI GPT-4o
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <span className="text-xl text-[#4285f4]">G</span> Google Gemini
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <span className="text-xl text-[#d4724a]">A</span> Anthropic Claude
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <Database className="w-5 h-5 text-teal-500" /> Redis Stack
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <Leaf className="w-5 h-5 text-emerald-500" /> Supabase
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <Server className="w-5 h-5 text-zinc-400 dark:text-zinc-500" /> gRPC Rate Limiter
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <ShieldHalf className="w-5 h-5 text-orange-500" /> DLP Guardrails
        </div>
        {/* Duplicate for infinite scroll */}
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <span className="text-xl">◎</span> OpenAI GPT-4o
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <span className="text-xl text-[#4285f4]">G</span> Google Gemini
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <span className="text-xl text-[#d4724a]">A</span> Anthropic Claude
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <Database className="w-5 h-5 text-teal-500" /> Redis Stack
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <Leaf className="w-5 h-5 text-emerald-500" /> Supabase
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <Server className="w-5 h-5 text-zinc-400 dark:text-zinc-500" /> gRPC Rate Limiter
        </div>
        <div className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
          <ShieldHalf className="w-5 h-5 text-orange-500" /> DLP Guardrails
        </div>
      </div>
    </div>
  );
}
