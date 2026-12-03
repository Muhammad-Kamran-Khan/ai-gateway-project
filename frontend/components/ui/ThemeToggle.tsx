"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted) {
    return (
      <button className="w-[34px] h-[34px] rounded-md border border-black/10 dark:border-white/10 bg-transparent text-zinc-500 flex items-center justify-center transition-all hover:bg-zinc-50 dark:hover:bg-[#111113] hover:text-zinc-900 dark:hover:text-zinc-50">
        <span className="w-4 h-4" />
      </button>
    );
  }

  return (
    <button
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="w-[34px] h-[34px] rounded-md border border-black/10 dark:border-white/10 bg-transparent text-zinc-500 flex items-center justify-center transition-all hover:bg-zinc-50 dark:hover:bg-[#111113] hover:text-zinc-900 dark:hover:text-zinc-50"
      title="Toggle theme"
    >
      {theme === "dark" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
    </button>
  );
}
