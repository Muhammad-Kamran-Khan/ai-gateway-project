import Link from "next/link";
import { Github, Twitter, HeartPulse } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-black/10 dark:border-white/10 pt-12 pb-10 px-4 md:px-20">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr_1fr_1fr] gap-12 mb-12">
          <div>
            <div className="font-display text-base font-extrabold mb-2.5">AI Gateway</div>
            <div className="text-[13px] text-zinc-500 dark:text-zinc-400 leading-[1.6]">Enterprise AI proxy layer. Built with C++17, Supabase, Redis, and gRPC.</div>
          </div>
          <div>
            <div className="font-display text-[13px] font-bold mb-4 text-zinc-900 dark:text-zinc-50">Product</div>
            <ul className="list-none flex flex-col gap-2.5">
              <li><Link href="#features" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">Features</Link></li>
              <li><Link href="#how" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">How it works</Link></li>
              <li><Link href="#pricing" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">Pricing</Link></li>
              <li><Link href="https://ai-api-gateway-2.onrender.com/health" target="_blank" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">Status</Link></li>
            </ul>
          </div>
          <div>
            <div className="font-display text-[13px] font-bold mb-4 text-zinc-900 dark:text-zinc-50">Docs</div>
            <ul className="list-none flex flex-col gap-2.5">
              <li><Link href="#" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">Quick start</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">API reference</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">DLP rules</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">Fallback chains</Link></li>
            </ul>
          </div>
          <div>
            <div className="font-display text-[13px] font-bold mb-4 text-zinc-900 dark:text-zinc-50">Open Source</div>
            <ul className="list-none flex flex-col gap-2.5">
              <li><Link href="https://github.com/Muhammad-Kamran-Khan/ai-api-gateway" target="_blank" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">GitHub</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">MIT License</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">Contributing</Link></li>
              <li><Link href="#" className="text-[13px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors duration-150">Changelog</Link></li>
            </ul>
          </div>
        </div>
        <div className="flex justify-between items-center border-t border-black/10 dark:border-white/10 pt-7 flex-wrap gap-3">
          <div className="text-[13px] text-zinc-400 dark:text-zinc-500">© 2026 AI Gateway. Built by Muhammad Kamran Khan.</div>
          <div className="flex gap-3">
            <Link href="https://github.com/Muhammad-Kamran-Khan/ai-api-gateway" target="_blank" className="w-[34px] h-[34px] rounded-md border border-black/10 dark:border-white/10 bg-transparent text-zinc-500 dark:text-zinc-400 flex items-center justify-center text-sm cursor-pointer transition-all duration-150 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-50" title="GitHub">
              <Github className="w-4 h-4" />
            </Link>
            <Link href="#" className="w-[34px] h-[34px] rounded-md border border-black/10 dark:border-white/10 bg-transparent text-zinc-500 dark:text-zinc-400 flex items-center justify-center text-sm cursor-pointer transition-all duration-150 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-50" title="Twitter/X">
              <Twitter className="w-4 h-4" />
            </Link>
            <Link href="https://ai-api-gateway-2.onrender.com/health" target="_blank" className="w-[34px] h-[34px] rounded-md border border-black/10 dark:border-white/10 bg-transparent text-zinc-500 dark:text-zinc-400 flex items-center justify-center text-sm cursor-pointer transition-all duration-150 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-50" title="API Status">
              <HeartPulse className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
