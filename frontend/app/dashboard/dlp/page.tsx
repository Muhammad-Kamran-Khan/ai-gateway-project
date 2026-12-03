"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ShieldCheck, Save, Activity, Lock } from "lucide-react";
import { BillingButton } from "@/components/dashboard/BillingButton";

const DLP_CATS = [
  { id: 'FINANCIAL_CREDIT_CARD', label: 'Credit Cards' },
  { id: 'PII_EMAIL', label: 'Email Addresses' },
  { id: 'AWS_ACCESS_TOKEN', label: 'AWS Tokens' },
  { id: 'OPENAI_API_KEY', label: 'OpenAI Keys' },
  { id: 'GOOGLE_GCP_KEY', label: 'Google Cloud Keys' },
  { id: 'GITHUB_PAT_OAUTH', label: 'GitHub Tokens' },
  { id: 'SLACK_TOKEN', label: 'Slack Tokens' },
  { id: 'STRIPE_KEY', label: 'Stripe Keys' },
  { id: 'GENERIC_API_KEY', label: 'Generic API Tokens' },
  { id: 'ANTHROPIC_KEY', label: 'Anthropic Keys' }
];

export default function DlpPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [gateway, setGateway] = useState<any>(null);
  const [policies, setPolicies] = useState<Record<string, any>>({});
  const [planType, setPlanType] = useState<'free' | 'premium'>('free');
  
  const supabase = createClient();

  useEffect(() => {
    const fetchDlp = async () => {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: gateways } = await supabase
        .from("gateways")
        .select("id, gateway_token, plan_type")
        .eq("user_id", session.user.id)
        .limit(1);

      if (!gateways || gateways.length === 0) return;
      const gw = gateways[0];
      setGateway(gw);
      setPlanType(gw.plan_type || 'free');

      const { data: pol } = await supabase
        .from("gateway_dlp_policies")
        .select("*")
        .eq("gateway_id", gw.id);

      const polMap: Record<string, any> = {};
      (pol || []).forEach(p => {
        polMap[p.category] = p;
      });
      
      setPolicies(polMap);
      setLoading(false);
    };

    fetchDlp();
  }, [supabase]);

  const handleActionChange = (categoryId: string, type: 'prompt_action' | 'response_action', value: string) => {
    setPolicies(prev => ({
      ...prev,
      [categoryId]: {
        ...(prev[categoryId] || {}),
        [type]: value
      }
    }));
  };

  const saveDlp = async () => {
    setSaving(true);
    
    const updates = DLP_CATS.map(c => ({
      gateway_id: gateway.id,
      category: c.id,
      is_enabled: true,
      prompt_action: policies[c.id]?.prompt_action || 'ignore',
      response_action: policies[c.id]?.response_action || 'ignore'
    }));

    try {
      const { error } = await supabase
        .from('gateway_dlp_policies')
        .upsert(updates, { onConflict: 'gateway_id,category' });
        
      if (error) throw error;
      
      // Invalidate cache
      fetch('/api/admin/invalidate-cache', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + gateway.gateway_token }
      }).catch(() => {});
      
      setShowSaved(true);
      setTimeout(() => setShowSaved(false), 3000);
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const ActionSelect = ({ value, onChange }: { value: string, onChange: (v: string) => void }) => (
    <select 
      value={value || 'ignore'}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-3.5 py-2 text-[13px] text-zinc-900 dark:text-zinc-50 outline-none transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 appearance-none cursor-pointer"
    >
      <option value="ignore">Ignore</option>
      <option value="flag">Flag</option>
      <option value="block">Block</option>
    </select>
  );
  // PAYWALL FOR FREE USERS
  if (!loading && planType === 'free') {
    return (
      <div className="p-7">
        <div className="mb-6">
          <h1 className="font-display text-[22px] font-black tracking-[-0.5px] text-zinc-900 dark:text-zinc-50">Data Loss Prevention</h1>
          <p className="text-[13px] text-zinc-500 mt-1">C++ edge enforcement — zero tokens reach LLMs when blocked</p>
        </div>

        <div className="border border-teal-500/20 bg-teal-500/5 rounded-3xl p-10 text-center max-w-2xl mx-auto mt-12 shadow-[0_0_40px_rgba(0,201,167,0.05)]">
          <div className="w-16 h-16 bg-white dark:bg-zinc-900 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-black/5 dark:border-white/5">
            <Lock className="w-8 h-8 text-teal-500" />
          </div>
          <h2 className="text-2xl font-display font-black text-zinc-900 dark:text-zinc-50 mb-3">Premium Feature</h2>
          <p className="text-zinc-500 dark:text-zinc-400 mb-8 max-w-md mx-auto leading-relaxed">
            Full Data Loss Prevention (DLP) guardrails are available on the Premium plan. Upgrade to automatically block API keys, PII, and sensitive data.
          </p>
          <div className="flex justify-center">
             <BillingButton currentPlan="free" />
          </div>
        </div>
      </div>
    );
  }

  // ACTUAL UI FOR PREMIUM USERS
  return (
    <div className="p-7">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="font-display text-[22px] font-black tracking-[-0.5px] text-zinc-900 dark:text-zinc-50">Data Loss Prevention</h1>
          <p className="text-[13px] text-zinc-500 mt-1">C++ edge enforcement — zero tokens reach LLMs when blocked</p>
        </div>
      </div>

      <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-[1fr_145px_145px] gap-3 items-center px-5 py-3 bg-zinc-50 dark:bg-[#111113] border-b border-black/10 dark:border-white/10">
          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest">Hazard Category</div>
          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest">Prompt Action</div>
          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest">Response Action</div>
        </div>
        
        <div className="px-5">
          {loading ? (
            <div className="py-12 flex items-center justify-center text-zinc-500 text-[13px]">
              <Activity className="w-4 h-4 mr-2 animate-pulse" /> Loading policies...
            </div>
          ) : (
            DLP_CATS.map(c => {
              const p = policies[c.id] || {};
              return (
                <div key={c.id} className="grid grid-cols-[1fr_145px_145px] gap-3 items-center py-3.5 border-b border-black/5 dark:border-white/5 last:border-0">
                  <div>
                    <div className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-50">{c.label}</div>
                    <div className="font-mono text-[10px] text-zinc-500 mt-0.5">{c.id}</div>
                  </div>
                  <ActionSelect 
                    value={p.prompt_action} 
                    onChange={(v) => handleActionChange(c.id, 'prompt_action', v)} 
                  />
                  <ActionSelect 
                    value={p.response_action} 
                    onChange={(v) => handleActionChange(c.id, 'response_action', v)} 
                  />
                </div>
              );
            })
          )}
        </div>
        
        <div className="px-5 py-3.5 border-t border-black/10 dark:border-white/10 flex justify-end items-center gap-3 bg-zinc-50/50 dark:bg-[#111113]/50">
          {showSaved && (
            <span className="text-[13px] text-teal-500 font-semibold flex items-center gap-1.5 animate-in fade-in slide-in-from-right-4 duration-300">
              <ShieldCheck className="w-4 h-4" /> Saved — edge syncs on next request
            </span>
          )}
          <button 
            onClick={saveDlp}
            disabled={saving || loading}
            className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 rounded-xl font-display text-[13px] font-extrabold tracking-[-0.2px] transition-all hover:opacity-85 hover:-translate-y-[1px] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? <Activity className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Policies
          </button>
        </div>
      </div>
    </div>
  );
}
