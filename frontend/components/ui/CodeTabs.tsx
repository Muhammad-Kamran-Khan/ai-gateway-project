"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Copy } from "lucide-react";

const CODES = {
  py: `<span style="color:#a78bfa">from</span> openai <span style="color:#a78bfa">import</span> OpenAI\n\nclient = OpenAI(\n  base_url=<span style="color:var(--c-teal)">"https://ai-api-gateway-2.onrender.com"</span>,\n  api_key=os.environ[<span style="color:var(--c-amber)">"GATEWAY_TOKEN"</span>]\n)\n\nresponse = client.chat.completions.create(\n  model=<span style="color:var(--c-teal)">"google/gemini-2.0-flash"</span>,\n  messages=[{<span style="color:var(--c-teal)">"role"</span>: <span style="color:var(--c-teal)">"user"</span>, <span style="color:var(--c-teal)">"content"</span>: <span style="color:var(--c-teal)">"Hello"</span>}]\n)\n<span style="color:var(--c-emerald)"># ✓ Cache HIT · 12ms · DLP CLEAN</span>`,
  js: `<span style="color:#a78bfa">const</span> { OpenAI } = <span style="color:var(--c-sky)">require</span>(<span style="color:var(--c-teal)">'openai'</span>);\n\n<span style="color:#a78bfa">const</span> client = <span style="color:#a78bfa">new</span> OpenAI({\n  baseURL: <span style="color:var(--c-teal)">'https://ai-api-gateway-2.onrender.com'</span>,\n  apiKey: process.env.<span style="color:var(--c-amber)">GATEWAY_TOKEN</span>\n});\n\n<span style="color:#a78bfa">const</span> res = <span style="color:#a78bfa">await</span> client.chat.completions.create({\n  model: <span style="color:var(--c-teal)">'anthropic/claude-3-haiku'</span>,\n  messages: [{ role: <span style="color:var(--c-teal)">'user'</span>, content: <span style="color:var(--c-teal)">'Hello'</span> }]\n});\n<span style="color:var(--c-emerald)">// ✓ Fallback: Anthropic → OpenAI</span>`,
  sh: `curl <span style="color:var(--c-teal)">https://ai-api-gateway-2.onrender.com/v1/chat/completions</span> \\\n  -H <span style="color:var(--c-teal)">"Authorization: Bearer $GATEWAY_TOKEN"</span> \\\n  -H <span style="color:var(--c-teal)">"Content-Type: application/json"</span> \\\n  -d '{\n    <span style="color:#a78bfa">"model"</span>: <span style="color:var(--c-teal)">"google/gemini-2.0-flash"</span>,\n    <span style="color:#a78bfa">"messages"</span>: [{\n      <span style="color:#a78bfa">"role"</span>: <span style="color:var(--c-teal)">"user"</span>,\n      <span style="color:#a78bfa">"content"</span>: <span style="color:var(--c-teal)">"Hello"</span>\n    }]\n  }'\n<span style="color:var(--c-emerald)"># X-Cache-Status: HIT</span>`
};

export function CodeTabs() {
  const [activeTab, setActiveTab] = useState<"py" | "js" | "sh">("py");
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    // Strip HTML tags for copying
    const temp = document.createElement("div");
    temp.innerHTML = CODES[activeTab];
    navigator.clipboard.writeText(temp.textContent || temp.innerText || "");
    
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full">
      <div className="flex gap-1 bg-zinc-100 dark:bg-[#111113] border border-black/10 dark:border-white/10 border-b-0 rounded-t-[10px] p-1.5 pb-0">
        <button 
          onClick={() => setActiveTab("py")}
          className={`px-4 py-1.5 rounded-t-md font-mono text-[12px] transition-all ${activeTab === "py" ? "bg-white dark:bg-[#1c1c1f] text-teal-500" : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"}`}
        >
          Python
        </button>
        <button 
          onClick={() => setActiveTab("js")}
          className={`px-4 py-1.5 rounded-t-md font-mono text-[12px] transition-all ${activeTab === "js" ? "bg-white dark:bg-[#1c1c1f] text-teal-500" : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"}`}
        >
          Node.js
        </button>
        <button 
          onClick={() => setActiveTab("sh")}
          className={`px-4 py-1.5 rounded-t-md font-mono text-[12px] transition-all ${activeTab === "sh" ? "bg-white dark:bg-[#1c1c1f] text-teal-500" : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"}`}
        >
          cURL
        </button>
        
        <button 
          onClick={handleCopy}
          className="ml-auto mr-2 mb-1.5 p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-black/5 dark:hover:bg-white/5 transition-all self-end"
          title="Copy code"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-teal-500" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
      
      <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-b-[12px] p-6.5 font-mono text-[13px] leading-[1.9] text-zinc-500 overflow-x-auto min-h-[260px] relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.15 }}
            dangerouslySetInnerHTML={{ __html: CODES[activeTab] }}
          />
        </AnimatePresence>
      </div>
    </div>
  );
}
