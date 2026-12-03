"use client";

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Circle, CircleDot, Moon, Sun } from "lucide-react";
import { motion } from "motion/react";

export function Navbar() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <nav className="sticky top-0 z-50 h-16 flex items-center px-4 md:px-20 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-xl border-b border-black/10 dark:border-white/10 transition-colors duration-300">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
          <div className="w-8 h-8 bg-zinc-900 dark:bg-zinc-50 rounded-lg flex items-center justify-center text-white dark:text-black">
            <CircleDot className="w-[18px] h-[18px]" />
          </div>
          AI Gateway
        </Link>
        <div className="flex items-center gap-1.5">
          <div className="hidden md:flex items-center gap-1.5">
            <Link href="#features" className="px-3 py-1.5 rounded-md text-sm font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">Features</Link>
            <Link href="#how" className="px-3 py-1.5 rounded-md text-sm font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">Docs</Link>
            <Link href="#pricing" className="px-3 py-1.5 rounded-md text-sm font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">Pricing</Link>
            <Link href="https://github.com" target="_blank" className="px-3 py-1.5 rounded-md text-sm font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">GitHub</Link>
            <div className="w-px h-5 bg-black/10 dark:bg-white/10 mx-1.5" />
          </div>
          <Link href="/login" className="px-4 py-1.5 rounded-lg border border-black/10 dark:border-white/10 text-sm font-semibold text-zinc-900 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
            Sign in
          </Link>
          <Link href="/signup" className="px-4 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-50 text-white dark:text-black font-display text-sm font-bold tracking-tight hover:opacity-85 transition-opacity">
            Get started &rarr;
          </Link>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="w-8 h-8 rounded-md border border-black/10 dark:border-white/10 flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors ml-1"
          >
            {mounted && theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </nav>
  );
}
