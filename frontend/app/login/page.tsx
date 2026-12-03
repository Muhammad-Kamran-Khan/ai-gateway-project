"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { motion } from "motion/react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push("/dashboard");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4">
      <motion.div 
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
        className="w-full max-w-[440px] bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-[20px] p-11 shadow-[0_40px_100px_rgba(0,0,0,0.12)] dark:shadow-[0_40px_100px_rgba(0,0,0,0.5)] relative"
      >
        <Link href="/" className="absolute top-4 right-4 w-[30px] h-[30px] rounded-md bg-zinc-100 dark:bg-[#111113] border border-black/10 dark:border-white/10 text-zinc-500 flex items-center justify-center text-[15px] transition-all hover:border-rose-500 hover:text-rose-500">
          ✕
        </Link>
        
        <div className="w-[52px] h-[52px] bg-zinc-900 dark:bg-zinc-50 rounded-[13px] flex items-center justify-center mx-auto mb-4.5">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="w-[26px] h-[26px] text-zinc-50 dark:text-zinc-900">
            <circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>
          </svg>
        </div>
        
        <h2 className="font-display text-2xl font-black text-center mb-1.5 tracking-[-0.5px] text-zinc-900 dark:text-zinc-50">Welcome back</h2>
        <p className="text-center text-sm text-zinc-500 dark:text-zinc-400 mb-7">Sign in to your AI Gateway dashboard</p>
        
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-lg p-3 text-[13px] text-center mb-4">
            {error}
          </div>
        )}
        
        <form onSubmit={handleLogin} className="flex flex-col gap-3">
          <input 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address" 
            required
            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-black/10 dark:border-white/10 rounded-lg px-4 py-3 text-sm text-zinc-900 dark:text-zinc-50 outline-none transition-all focus:border-teal-500 focus:shadow-[0_0_0_3px_rgba(0,201,167,0.1)] placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
          />
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password" 
            required
            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-black/10 dark:border-white/10 rounded-lg px-4 py-3 text-sm text-zinc-900 dark:text-zinc-50 outline-none transition-all focus:border-teal-500 focus:shadow-[0_0_0_3px_rgba(0,201,167,0.1)] placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
          />
          
          <div className="flex justify-end mb-1">
            <Link href="/forgot-password" className="text-xs text-teal-500 hover:text-teal-600 transition-colors">
              Forgot password?
            </Link>
          </div>
          
          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 rounded-lg bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 font-display text-[15px] font-extrabold tracking-[-0.2px] transition-all hover:opacity-85 hover:-translate-y-[1px] disabled:opacity-50 disabled:hover:translate-y-0"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
          
          <Link 
            href="/signup" 
            className="w-full py-3 rounded-lg bg-transparent border border-black/10 dark:border-white/10 text-zinc-500 dark:text-zinc-400 font-display text-[15px] font-extrabold tracking-[-0.2px] transition-all hover:bg-zinc-100 dark:hover:bg-[#111113] hover:text-zinc-900 dark:hover:text-zinc-50 text-center"
          >
            Create Account
          </Link>
        </form>
      </motion.div>
    </div>
  );
}
