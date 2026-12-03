"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { 
  BarChart3, 
  List, 
  GitMerge, 
  ShieldAlert, 
  Settings, 
  LogOut 
} from "lucide-react";

import { DashboardTopbar } from "@/components/dashboard/Topbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState<any>(null);
  const [gateway, setGateway] = useState<any>(null);

  useEffect(() => {
    const fetchUserAndGateway = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }
      setUser(session.user);

      // Fetch gateway
      const { data: gateways } = await supabase
        .from("gateways")
        .select("*")
        .eq("user_id", session.user.id)
        .limit(1);

      if (gateways && gateways.length > 0) {
        setGateway(gateways[0]);
      }
    };

    fetchUserAndGateway();
  }, [router, supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const navItems = [
    { name: "Analytics", href: "/dashboard", icon: BarChart3 },
    { name: "Request Logs", href: "/dashboard/logs", icon: List },
    { name: "Fallback Builder", href: "/dashboard/builder", icon: GitMerge },
    { name: "Guardrails (DLP)", href: "/dashboard/dlp", icon: ShieldAlert },
    { name: "Settings & Keys", href: "/dashboard/settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-[236px] flex-shrink-0 bg-white dark:bg-[#1c1c1f] border-r border-black/10 dark:border-white/10 flex flex-col h-full">
        <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-display text-[15px] font-extrabold tracking-[-0.3px] no-underline text-zinc-900 dark:text-zinc-50">
            <div className="w-[30px] h-[30px] bg-zinc-900 dark:bg-zinc-50 rounded-lg flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="w-4 h-4 text-zinc-50 dark:text-zinc-900">
                <circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>
              </svg>
            </div>
            <span>AI Gateway</span>
          </Link>
          <div className="font-mono text-[10px] px-2 py-0.5 rounded bg-teal-500/10 text-teal-500 border border-teal-500/20 tracking-wider">
            v1.0
          </div>
        </div>

        <div className="m-3 p-2.5 bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-xl">
          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mb-1">Active gateway</div>
          <div className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-50 truncate">
            {gateway ? gateway.name : "Loading..."}
          </div>
          <div className="flex items-center gap-1.5 mt-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-teal-500 shadow-[0_0_6px_rgba(0,201,167,0.6)] animate-pulse"></div>
            <div className="text-[11px] text-teal-500 font-mono">Edge online</div>
          </div>
        </div>

        <nav className="p-2.5 flex-1 overflow-y-auto flex flex-col gap-1">
          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest px-2.5 mt-2 mb-1">Overview</div>
          {navItems.slice(0, 2).map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all relative ${
                  isActive 
                    ? "bg-zinc-100 dark:bg-[#111113] text-zinc-900 dark:text-zinc-50 font-semibold" 
                    : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-[#111113] hover:text-zinc-900 dark:hover:text-zinc-50"
                }`}
              >
                {isActive && <div className="absolute left-0 top-1/4 bottom-1/4 w-[2.5px] bg-teal-500 rounded-r-sm"></div>}
                <item.icon className="w-4 h-4 opacity-80" />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest px-2.5 mt-4 mb-1">Routing</div>
          {navItems.slice(2, 3).map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all relative ${
                  isActive 
                    ? "bg-zinc-100 dark:bg-[#111113] text-zinc-900 dark:text-zinc-50 font-semibold" 
                    : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-[#111113] hover:text-zinc-900 dark:hover:text-zinc-50"
                }`}
              >
                {isActive && <div className="absolute left-0 top-1/4 bottom-1/4 w-[2.5px] bg-teal-500 rounded-r-sm"></div>}
                <item.icon className="w-4 h-4 opacity-80" />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest px-2.5 mt-4 mb-1">Security</div>
          {navItems.slice(3, 4).map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all relative ${
                  isActive 
                    ? "bg-zinc-100 dark:bg-[#111113] text-zinc-900 dark:text-zinc-50 font-semibold" 
                    : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-[#111113] hover:text-zinc-900 dark:hover:text-zinc-50"
                }`}
              >
                {isActive && <div className="absolute left-0 top-1/4 bottom-1/4 w-[2.5px] bg-teal-500 rounded-r-sm"></div>}
                <item.icon className="w-4 h-4 opacity-80" />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest px-2.5 mt-4 mb-1">Config</div>
          {navItems.slice(4, 5).map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all relative ${
                  isActive 
                    ? "bg-zinc-100 dark:bg-[#111113] text-zinc-900 dark:text-zinc-50 font-semibold" 
                    : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-[#111113] hover:text-zinc-900 dark:hover:text-zinc-50"
                }`}
              >
                {isActive && <div className="absolute left-0 top-1/4 bottom-1/4 w-[2.5px] bg-teal-500 rounded-r-sm"></div>}
                <item.icon className="w-4 h-4 opacity-80" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-black/10 dark:border-white/10">
          <div className="flex items-center gap-2.5 p-2.5 bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-xl mb-2">
            <div className="w-[26px] h-[26px] rounded-full bg-zinc-900 dark:bg-zinc-50 flex items-center justify-center font-display text-[11px] font-extrabold text-zinc-50 dark:text-zinc-900 shrink-0">
              {user?.email?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="text-[11px] text-zinc-500 truncate flex-1">
              {user?.email || "loading..."}
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full bg-transparent border border-black/10 dark:border-white/10 rounded-lg p-2 text-zinc-500 text-xs font-medium flex items-center justify-center gap-1.5 transition-all hover:border-rose-500 hover:text-rose-500"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden bg-zinc-50 dark:bg-zinc-950">
        <DashboardTopbar />
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
