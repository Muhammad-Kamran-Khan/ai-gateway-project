"use client";

import { Github, Twitter, HeartPulse } from "lucide-react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-black/10 dark:border-white/10 pt-12 pb-10 px-4 sm:px-[5vw] lg:px-20 bg-zinc-50 dark:bg-[#111113]">
      <div className="max-w-[1200px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[240px_1fr_1fr_1fr] gap-12 mb-12">
          <div>
            <div className="font-display text-[16px] font-extrabold mb-2.5 text-zinc-900 dark:text-zinc-50">AI Gateway</div>
            <div className="text-[13px] text-zinc-500 leading-[1.6]">
              Enterprise AI proxy layer. Built with C++17, Supabase, Redis, and gRPC.
            </div>
          </div>
          
          <div>
            <div className="font-display text-[13px] font-bold mb-4 text-zinc-900 dark:text-zinc-50">Product</div>
            <ul className="flex flex-col gap-2.5 list-none">
              <li><Link href="#features" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">Features</Link></li>
              <li><Link href="#how" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">How it works</Link></li>
              <li><Link href="#pricing" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">Pricing</Link></li>
              <li><a href="https://ai-api-gateway-2.onrender.com/health" target="_blank" rel="noopener noreferrer" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">Status</a></li>
            </ul>
          </div>
          
          <div>
            <div className="font-display text-[13px] font-bold mb-4 text-zinc-900 dark:text-zinc-50">Docs</div>
            <ul className="flex flex-col gap-2.5 list-none">
              <li><Link href="#" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">Quick start</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">API reference</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">DLP rules</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">Fallback chains</Link></li>
            </ul>
          </div>
          
          <div>
            <div className="font-display text-[13px] font-bold mb-4 text-zinc-900 dark:text-zinc-50">Open Source</div>
            <ul className="flex flex-col gap-2.5 list-none">
              <li><a href="https://github.com/Muhammad-Kamran-Khan/ai-api-gateway" target="_blank" rel="noopener noreferrer" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">GitHub</a></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">MIT License</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">Contributing</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">Changelog</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="flex justify-between items-center border-t border-black/10 dark:border-white/10 pt-7 flex-wrap gap-3">
          <div className="text-[13px] text-zinc-400">
            © {new Date().getFullYear()} AI Gateway. Built by Muhammad Kamran Khan.
          </div>
          
          <div className="flex gap-3">
            <a 
              href="https://github.com/Muhammad-Kamran-Khan/ai-api-gateway" 
              target="_blank" 
              rel="noopener noreferrer"
              className="w-8.5 h-8.5 rounded-[7px] border border-black/10 dark:border-white/10 bg-transparent text-zinc-500 flex items-center justify-center transition-all duration-150 hover:bg-zinc-100 dark:hover:bg-[#1c1c1f] hover:text-zinc-900 dark:hover:text-zinc-50"
              title="GitHub"
            >
              <Github className="w-3.5 h-3.5" />
            </a>
            <a 
              href="#" 
              className="w-8.5 h-8.5 rounded-[7px] border border-black/10 dark:border-white/10 bg-transparent text-zinc-500 flex items-center justify-center transition-all duration-150 hover:bg-zinc-100 dark:hover:bg-[#1c1c1f] hover:text-zinc-900 dark:hover:text-zinc-50"
              title="Twitter/X"
            >
              <Twitter className="w-3.5 h-3.5" />
            </a>
            <a 
              href="https://ai-api-gateway-2.onrender.com/health" 
              target="_blank" 
              rel="noopener noreferrer"
              className="w-8.5 h-8.5 rounded-[7px] border border-black/10 dark:border-white/10 bg-transparent text-zinc-500 flex items-center justify-center transition-all duration-150 hover:bg-zinc-100 dark:hover:bg-[#1c1c1f] hover:text-zinc-900 dark:hover:text-zinc-50"
              title="API Status"
            >
              <HeartPulse className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
