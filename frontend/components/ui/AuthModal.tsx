"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { X, Activity } from "lucide-react";
import { useRouter } from "next/navigation";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  if (!isOpen) return null;

  const handleLogin = async () => {
    if (!email || !password) return setError("Please enter email and password");
    setError(null);
    setLoading(true);
    
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      onClose();
      router.push("/dashboard");
    }
  };

  const handleSignup = async () => {
    if (!email || !password) return setError("Fill in all fields");
    setError(null);
    setLoading(true);
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });
    
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      alert("Account created! Sign in now.");
    }
  };

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/50 backdrop-blur-md animate-in fade-in duration-300">
      <div 
        className="absolute inset-0" 
        onClick={onClose}
      />
      <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-[20px] w-[min(440px,92vw)] p-11 shadow-2xl relative z-10 animate-in zoom-in-95 duration-300">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 w-7 h-7 rounded-lg bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 text-zinc-500 flex items-center justify-center transition-all hover:border-rose-500 hover:text-rose-500"
        >
          <X className="w-4 h-4" />
        </button>
        
        <div className="w-[52px] h-[52px] bg-zinc-900 dark:bg-zinc-50 rounded-[13px] flex items-center justify-center mx-auto mb-4.5">
          <svg viewBox="0 0 24 24" fill="none" className="w-[26px] h-[26px] stroke-white dark:stroke-zinc-900" strokeWidth="2.5" strokeLinecap="round">
            <circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" className="fill-white dark:fill-zinc-900" stroke="none"/>
          </svg>
        </div>
        
        <h2 className="font-display text-2xl font-black text-center mb-1.5 tracking-[-0.5px] text-zinc-900 dark:text-zinc-50">Welcome back</h2>
        <p className="text-center text-[14px] text-zinc-500 mb-7">Sign in to your AI Gateway dashboard</p>
        
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-lg px-3.5 py-2.5 text-[13px] text-center mb-3.5">
            {error}
          </div>
        )}
        
        <input 
          type="email" 
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-4 py-3 text-[14px] text-zinc-900 dark:text-zinc-50 outline-none mb-3 transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 placeholder:text-zinc-400"
        />
        <input 
          type="password" 
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-4 py-3 text-[14px] text-zinc-900 dark:text-zinc-50 outline-none mb-3 transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 placeholder:text-zinc-400"
        />
        
        <button 
          onClick={handleLogin}
          disabled={loading}
          className="w-full p-3.5 rounded-lg bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 font-display text-[15px] font-extrabold tracking-[-0.2px] transition-all hover:opacity-85 hover:-translate-y-[1px] mb-2.5 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? <Activity className="w-5 h-5 animate-spin" /> : "Sign In"}
        </button>
        <button 
          onClick={handleSignup}
          disabled={loading}
          className="w-full p-3.5 rounded-lg bg-transparent border border-black/10 dark:border-white/10 text-zinc-500 font-display text-[15px] font-extrabold tracking-[-0.2px] transition-all hover:bg-zinc-50 dark:hover:bg-[#111113] hover:text-zinc-900 dark:hover:text-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Create Account
        </button>
      </div>
    </div>
  );
}
