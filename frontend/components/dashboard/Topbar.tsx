"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { createClient } from "@/lib/supabase/client";
import { Copy, Check, Sun, Moon } from "lucide-react";

export function DashboardTopbar() {
  const { theme, setTheme } = useTheme();
  const supabase = createClient();
  const [gateway, setGateway] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchGateway = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: gateways } = await supabase
        .from("gateways")
        .select("*")
        .eq("user_id", session.user.id)
        .limit(1);

      if (gateways && gateways.length > 0) {
        setGateway(gateways[0]);
      }
    };

    fetchGateway();
  }, [supabase]);

  const handleCopy = () => {
    if (gateway?.gateway_token) {
      navigator.clipboard.writeText(gateway.gateway_token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="h-[60px] bg-white dark:bg-[#1c1c1f] border-b border-black/10 dark:border-white/10 px-7 flex items-center justify-between shrink-0 sticky top-0 z-10">
      <div>
        <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mb-0.5">Active Gateway</div>
        <div className="font-display text-base font-extrabold tracking-[-0.3px] text-zinc-900 dark:text-zinc-50">
          {gateway ? gateway.name : "Loading..."}
        </div>
      </div>
      
      <div className="flex items-center gap-2">
        <div className="text-right mr-2">
          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mb-1">Gateway Token</div>
          <code className="font-mono text-xs text-teal-500 bg-teal-500/10 border border-teal-500/20 px-3 py-1.5 rounded-md tracking-wider">
            {gateway ? gateway.gateway_token.substring(0, 8) + "••••••••••••" : "loading..."}
          </code>
        </div>
        
        <button 
          onClick={handleCopy}
          className="w-[30px] h-[30px] bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-md text-zinc-500 flex items-center justify-center text-[11px] cursor-pointer transition-all hover:border-teal-500 hover:text-teal-500"
          title="Copy Token"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
        
        <button 
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="w-[30px] h-[30px] bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-md text-zinc-500 flex items-center justify-center text-xs cursor-pointer transition-all hover:bg-zinc-100 dark:hover:bg-[#18181b] hover:text-zinc-900 dark:hover:text-zinc-50"
          title="Toggle theme"
        >
          <Sun className="h-3.5 w-3.5 hidden dark:block" />
          <Moon className="h-3.5 w-3.5 block dark:hidden" />
        </button>
      </div>
    </div>
  );
}
