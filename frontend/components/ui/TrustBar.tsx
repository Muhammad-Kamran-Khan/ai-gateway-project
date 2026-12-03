"use client";

import { motion } from "framer-motion";
import { Database, Leaf, Server, ShieldHalf } from "lucide-react";

export function TrustBar() {
  const items = [
    { icon: <span className="text-[20px]">◎</span>, text: "OpenAI GPT-4o" },
    { icon: <span className="text-[20px] text-[#4285f4]">G</span>, text: "Google Gemini" },
    { icon: <span className="text-[20px] text-[#d4724a]">A</span>, text: "Anthropic Claude" },
    { icon: <Database className="w-5 h-5 text-teal-500" />, text: "Redis Stack" },
    { icon: <Leaf className="w-5 h-5 text-[#3ecf8e]" />, text: "Supabase" },
    { icon: <Server className="w-5 h-5" />, text: "gRPC Rate Limiter" },
    { icon: <ShieldHalf className="w-5 h-5 text-orange-500" />, text: "DLP Guardrails" },
  ];

  // Duplicate for infinite scroll
  const allItems = [...items, ...items, ...items];

  return (
    <div className="border-y border-black/10 dark:border-white/10 py-7 px-4 sm:px-[5vw] lg:px-20 bg-zinc-50 dark:bg-[#111113] overflow-hidden relative">
      <div className="flex gap-[60px] items-center whitespace-nowrap w-max animate-[scrollTrack_25s_linear_infinite]">
        {allItems.map((item, i) => (
          <div key={i} className="flex items-center gap-2.5 text-[15px] font-bold text-zinc-400 dark:text-zinc-500 tracking-[-0.3px] font-display shrink-0">
            {item.icon}
            {item.text}
          </div>
        ))}
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scrollTrack {
          from { transform: translateX(0); }
          to { transform: translateX(calc(-100% / 3)); }
        }
      `}} />
    </div>
  );
}
