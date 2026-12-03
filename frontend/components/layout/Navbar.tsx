"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

export function Navbar() {
  const { theme, setTheme } = useTheme();

  return (
    <nav className="sticky top-0 z-[100] h-16 flex items-center px-4 md:px-20 bg-zinc-50/85 dark:bg-zinc-950/85 backdrop-blur-[20px] border-b border-black/10 dark:border-white/10 transition-colors duration-300">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 font-display text-[17px] font-extrabold tracking-[-0.4px] text-zinc-900 dark:text-zinc-50 no-underline">
          <div className="w-8 h-8 bg-zinc-900 dark:bg-zinc-50 rounded-lg flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="w-[18px] h-[18px] text-zinc-50 dark:text-zinc-900">
              <circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>
            </svg>
          </div>
          AI Gateway
        </Link>
        <div className="flex items-center gap-1.5 hidden md:flex">
          <Link href="#features" className="px-3 py-1.5 rounded-md text-sm font-medium text-zinc-500 dark:text-zinc-400 bg-transparent border-none cursor-pointer transition-colors duration-150 no-underline whitespace-nowrap hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-900">Features</Link>
          <Link href="#how" className="px-3 py-1.5 rounded-md text-sm font-medium text-zinc-500 dark:text-zinc-400 bg-transparent border-none cursor-pointer transition-colors duration-150 no-underline whitespace-nowrap hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-900">Docs</Link>
          <Link href="#pricing" className="px-3 py-1.5 rounded-md text-sm font-medium text-zinc-500 dark:text-zinc-400 bg-transparent border-none cursor-pointer transition-colors duration-150 no-underline whitespace-nowrap hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-900">Pricing</Link>
          <Link href="https://github.com/Muhammad-Kamran-Khan/ai-api-gateway" target="_blank" className="px-3 py-1.5 rounded-md text-sm font-medium text-zinc-500 dark:text-zinc-400 bg-transparent border-none cursor-pointer transition-colors duration-150 no-underline whitespace-nowrap hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-900">GitHub</Link>
          
          <div className="w-[1px] h-5 bg-black/10 dark:bg-white/10 mx-1.5"></div>
          
          <Link href="/login" className="px-4 py-1.5 rounded-lg border border-black/10 dark:border-white/10 text-sm font-semibold text-zinc-900 dark:text-zinc-50 bg-transparent cursor-pointer transition-all duration-150 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:border-black/20 dark:hover:border-white/20">Sign in</Link>
          <Link href="/signup" className="px-[18px] py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 border-none text-sm font-bold font-display cursor-pointer transition-all duration-200 tracking-[-0.2px] hover:opacity-85 hover:-translate-y-[1px]">Get started →</Link>
          
          <button 
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")} 
            className="w-[34px] h-[34px] rounded-md border border-black/10 dark:border-white/10 bg-transparent text-zinc-500 dark:text-zinc-400 cursor-pointer flex items-center justify-center text-sm transition-all duration-150 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-50 ml-1"
            title="Toggle theme"
          >
            <Sun className="h-4 w-4 hidden dark:block" />
            <Moon className="h-4 w-4 block dark:hidden" />
          </button>
        </div>
      </div>
    </nav>
  );
}
