"use client";

import { motion } from "motion/react";
import React from "react";
import { Rocket, RefreshCw, Eye } from "lucide-react";

const CODES = {
  py: `<span style="color:#a78bfa">from</span> openai <span style="color:#a78bfa">import</span> OpenAI\n\nclient = OpenAI(\n  base_url=<span style="color:var(--color-c-teal)">"https://ai-api-gateway-2.onrender.com"</span>,\n  api_key=os.environ[<span style="color:var(--color-c-amber)">"GATEWAY_TOKEN"</span>]\n)\n\nresponse = client.chat.completions.create(\n  model=<span style="color:var(--color-c-teal)">"google/gemini-2.0-flash"</span>,\n  messages=[{<span style="color:var(--color-c-teal)">"role"</span>: <span style="color:var(--color-c-teal)">"user"</span>, <span style="color:var(--color-c-teal)">"content"</span>: <span style="color:var(--color-c-teal)">"Hello"</span>}]\n)\n<span style="color:var(--color-c-emerald)"># ✓ Cache HIT · 12ms · DLP CLEAN</span>`,
  js: `<span style="color:#a78bfa">const</span> { OpenAI } = <span style="color:var(--color-c-sky)">require</span>(<span style="color:var(--color-c-teal)">'openai'</span>);\n\n<span style="color:#a78bfa">const</span> client = <span style="color:#a78bfa">new</span> OpenAI({\n  baseURL: <span style="color:var(--color-c-teal)">'https://ai-api-gateway-2.onrender.com'</span>,\n  apiKey: process.env.<span style="color:var(--color-c-amber)">GATEWAY_TOKEN</span>\n});\n\n<span style="color:#a78bfa">const</span> res = <span style="color:#a78bfa">await</span> client.chat.completions.create({\n  model: <span style="color:var(--color-c-teal)">'anthropic/claude-3-haiku'</span>,\n  messages: [{ role: <span style="color:var(--color-c-teal)">'user'</span>, content: <span style="color:var(--color-c-teal)">'Hello'</span> }]\n});\n<span style="color:var(--color-c-emerald)">// ✓ Fallback: Anthropic → OpenAI</span>`,
  sh: `curl <span style="color:var(--color-c-teal)">https://ai-api-gateway-2.onrender.com/v1/chat/completions</span> \\\n  -H <span style="color:var(--color-c-teal)">"Authorization: Bearer $GATEWAY_TOKEN"</span> \\\n  -H <span style="color:var(--color-c-teal)">"Content-Type: application/json"</span> \\\n  -d '{\n    <span style="color:#a78bfa">"model"</span>: <span style="color:var(--color-c-teal)">"google/gemini-2.0-flash"</span>,\n    <span style="color:#a78bfa">"messages"</span>: [{\n      <span style="color:#a78bfa">"role"</span>: <span style="color:var(--color-c-teal)">"user"</span>,\n      <span style="color:#a78bfa">"content"</span>: <span style="color:var(--color-c-teal)">"Hello"</span>\n    }]\n  }'\n<span style="color:var(--color-c-emerald)"># X-Cache-Status: HIT</span>`
};

export function CodeShowcase() {
  const [lang, setLang] = React.useState<"py" | "js" | "sh">("py");

  return (
    <section className="py-24 px-4 md:px-20 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-20 items-center">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <span className="font-mono text-[11px] tracking-[0.12em] uppercase text-teal-500 mb-4 block">
          {"// integration"}
        </span>
        <h2 className="text-[clamp(28px,3.5vw,44px)] font-black tracking-[-2px] leading-[1.08] mb-3.5 font-display">
          Works with every<br/>OpenAI SDK
        </h2>
        
        <div className="flex gap-1 mb-0 bg-zinc-100 dark:bg-zinc-950 border border-black/10 dark:border-white/10 border-b-0 rounded-t-xl p-1.5 pb-0 mt-8">
          <button 
            onClick={() => setLang("py")}
            className={`px-4 py-1.5 border-none rounded-t-md font-mono text-xs cursor-pointer transition-all duration-150 ${lang === "py" ? "bg-white dark:bg-zinc-900 text-teal-500" : "bg-transparent text-zinc-500 dark:text-zinc-400"}`}
          >
            Python
          </button>
          <button 
            onClick={() => setLang("js")}
            className={`px-4 py-1.5 border-none rounded-t-md font-mono text-xs cursor-pointer transition-all duration-150 ${lang === "js" ? "bg-white dark:bg-zinc-900 text-teal-500" : "bg-transparent text-zinc-500 dark:text-zinc-400"}`}
          >
            Node.js
          </button>
          <button 
            onClick={() => setLang("sh")}
            className={`px-4 py-1.5 border-none rounded-t-md font-mono text-xs cursor-pointer transition-all duration-150 ${lang === "sh" ? "bg-white dark:bg-zinc-900 text-teal-500" : "bg-transparent text-zinc-500 dark:text-zinc-400"}`}
          >
            cURL
          </button>
        </div>
        <div 
          className="bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-b-xl p-6 font-mono text-[13px] leading-[1.9] text-zinc-500 dark:text-zinc-400 overflow-x-auto min-h-[260px]"
          dangerouslySetInnerHTML={{ __html: CODES[lang] }}
        />
      </motion.div>

      <motion.ul 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.1 }}
        className="list-none flex flex-col gap-6"
      >
        <li className="flex gap-4 items-start">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center shrink-0 mt-0.5">
            <Rocket className="w-[18px] h-[18px]" />
          </div>
          <div>
            <div className="font-display text-base font-extrabold text-zinc-900 dark:text-zinc-50 mb-1 tracking-[-0.2px]">One-line migration</div>
            <div className="text-sm text-zinc-500 dark:text-zinc-400 leading-[1.6]">Change only your <code className="text-teal-500 text-xs">baseURL</code>. Every existing API call works without modification.</div>
          </div>
        </li>
        <li className="flex gap-4 items-start">
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center shrink-0 mt-0.5">
            <RefreshCw className="w-[18px] h-[18px]" />
          </div>
          <div>
            <div className="font-display text-base font-extrabold text-zinc-900 dark:text-zinc-50 mb-1 tracking-[-0.2px]">Provider routing syntax</div>
            <div className="text-sm text-zinc-500 dark:text-zinc-400 leading-[1.6]">Use <code className="text-teal-500 text-xs">google/gemini-2.0-flash</code>, <code className="text-teal-500 text-xs">openai/gpt-4o</code>, or <code className="text-teal-500 text-xs">anthropic/claude-sonnet</code> — translated natively.</div>
          </div>
        </li>
        <li className="flex gap-4 items-start">
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0 mt-0.5">
            <Eye className="w-[18px] h-[18px]" />
          </div>
          <div>
            <div className="font-display text-base font-extrabold text-zinc-900 dark:text-zinc-50 mb-1 tracking-[-0.2px]">Transparent cache headers</div>
            <div className="text-sm text-zinc-500 dark:text-zinc-400 leading-[1.6]">Every response includes <code className="text-teal-500 text-xs">cf-aig-cache-status</code> — no instrumentation code needed.</div>
          </div>
        </li>
      </motion.ul>
    </section>
  );
}
