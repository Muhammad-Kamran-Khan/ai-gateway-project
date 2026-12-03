"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Key, Zap, Gauge, Check, Trash2, Terminal, Activity, Save } from "lucide-react";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [savingKeys, setSavingKeys] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [gateway, setGateway] = useState<any>(null);
  
  const [keys, setKeys] = useState({ openai: '', google: '', anthropic: '' });
  const [settings, setSettings] = useState({
    cache_enabled: true,
    cache_ttl_seconds: 3600,
    collect_logs: true,
    rate_limit_per_minute: 15
  });
  
  const supabase = createClient();

  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: gateways } = await supabase
        .from("gateways")
        .select("*")
        .eq("user_id", session.user.id)
        .limit(1);

      if (!gateways || gateways.length === 0) return;
      const gw = gateways[0];
      setGateway(gw);

      const k = gw.api_keys || {};
      setKeys({
        openai: k.openai || '',
        google: k.google || '',
        anthropic: k.anthropic || ''
      });
      
      setSettings({
        cache_enabled: gw.cache_enabled !== false,
        cache_ttl_seconds: gw.cache_ttl_seconds || 3600,
        collect_logs: gw.collect_logs !== false,
        rate_limit_per_minute: gw.rate_limit_per_minute || 15
      });
      
      setLoading(false);
    };

    fetchSettings();
  }, [supabase]);

  const invalidateCache = async () => {
    try {
      await fetch('/api/admin/invalidate-cache', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + gateway.gateway_token }
      });
    } catch (e) {}
  };

  const saveKeys = async () => {
    setSavingKeys(true);
    try {
      const { error } = await supabase
        .from('gateways')
        .update({ api_keys: keys })
        .eq('id', gateway.id);
        
      if (error) throw error;
      
      await invalidateCache();
      alert('Keys saved!');
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setSavingKeys(false);
    }
  };

  const saveSettings = async () => {
    setSavingSettings(true);
    try {
      const u = {
        ...settings,
        updated_at: new Date().toISOString()
      };
      
      const { error } = await supabase
        .from('gateways')
        .update(u)
        .eq('id', gateway.id);
        
      if (error) throw error;
      
      await invalidateCache();
      alert('Settings saved!');
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const clearCache = async () => {
    setClearingCache(true);
    try {
      const r = await fetch('/api/admin/invalidate-cache', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + gateway.gateway_token }
      }).then(r => r.json()).catch(() => null);
      
      alert(r && r.success ? 'Cache invalidated!' : 'Could not reach gateway.');
    } catch (e) {
      alert('Error clearing cache');
    } finally {
      setClearingCache(false);
    }
  };

  if (loading) {
    return (
      <div className="p-7 flex items-center justify-center h-full">
        <div className="flex items-center gap-2 text-zinc-500 text-[13px]">
          <Activity className="w-4 h-4 animate-pulse" /> Loading settings...
        </div>
      </div>
    );
  }

  return (
    <div className="p-7">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="font-display text-[22px] font-black tracking-[-0.5px] text-zinc-900 dark:text-zinc-50">Settings & API Keys</h1>
          <p className="text-[13px] text-zinc-500 mt-1">Configure keys, caching, and rate limits for this gateway</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-500 flex items-center justify-center">
              <Key className="w-4 h-4" />
            </div>
            <h2 className="font-display text-[15px] font-extrabold tracking-[-0.3px] text-zinc-900 dark:text-zinc-50">API Keys</h2>
          </div>
          
          <label className="block font-mono text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5">OpenAI API Key</label>
          <input 
            type="password" 
            value={keys.openai}
            onChange={(e) => setKeys({...keys, openai: e.target.value})}
            placeholder="sk-..."
            className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-[13px] text-zinc-900 dark:text-zinc-50 outline-none mb-3.5 transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 placeholder:text-zinc-400"
          />
          
          <label className="block font-mono text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5">Google Gemini Key</label>
          <input 
            type="password" 
            value={keys.google}
            onChange={(e) => setKeys({...keys, google: e.target.value})}
            placeholder="AIza..."
            className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-[13px] text-zinc-900 dark:text-zinc-50 outline-none mb-3.5 transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 placeholder:text-zinc-400"
          />
          
          <label className="block font-mono text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5">Anthropic Claude Key</label>
          <input 
            type="password" 
            value={keys.anthropic}
            onChange={(e) => setKeys({...keys, anthropic: e.target.value})}
            placeholder="sk-ant-..."
            className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-[13px] text-zinc-900 dark:text-zinc-50 outline-none mb-5 transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 placeholder:text-zinc-400"
          />
          
          <button 
            onClick={saveKeys}
            disabled={savingKeys}
            className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 rounded-xl font-display text-[13px] font-extrabold tracking-[-0.2px] transition-all hover:opacity-85 hover:-translate-y-[1px] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {savingKeys ? <Activity className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Update Keys
          </button>
        </div>
        
        <div className="flex flex-col gap-3.5">
          <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
                <Zap className="w-4 h-4" />
              </div>
              <h2 className="font-display text-[15px] font-extrabold tracking-[-0.3px] text-zinc-900 dark:text-zinc-50">Caching</h2>
            </div>
            
            <div className="flex justify-between items-center mb-3.5">
              <div>
                <div className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-50">Semantic Cache</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">Exact + vector similarity</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={settings.cache_enabled}
                  onChange={(e) => setSettings({...settings, cache_enabled: e.target.checked})}
                />
                <div className="w-10 h-[22px] bg-zinc-200 dark:bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-[18px] peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white dark:after:bg-zinc-400 after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-500/20 peer-checked:border-teal-500 border border-black/10 dark:border-white/10 peer-checked:after:bg-teal-500 dark:peer-checked:after:bg-teal-500"></div>
              </label>
            </div>
            
            <label className="block font-mono text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5">Cache TTL (seconds)</label>
            <input 
              type="number" 
              value={settings.cache_ttl_seconds}
              onChange={(e) => setSettings({...settings, cache_ttl_seconds: parseInt(e.target.value) || 3600})}
              className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-[13px] text-zinc-900 dark:text-zinc-50 outline-none transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
            />
          </div>
          
          <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-500 flex items-center justify-center">
                <Gauge className="w-4 h-4" />
              </div>
              <h2 className="font-display text-[15px] font-extrabold tracking-[-0.3px] text-zinc-900 dark:text-zinc-50">Rate Limiting</h2>
            </div>
            
            <div className="flex justify-between items-center mb-3.5">
              <div>
                <div className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-50">Collect Logs</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">Store prompts/responses in DB</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={settings.collect_logs}
                  onChange={(e) => setSettings({...settings, collect_logs: e.target.checked})}
                />
                <div className="w-10 h-[22px] bg-zinc-200 dark:bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-[18px] peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white dark:after:bg-zinc-400 after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-500/20 peer-checked:border-teal-500 border border-black/10 dark:border-white/10 peer-checked:after:bg-teal-500 dark:peer-checked:after:bg-teal-500"></div>
              </label>
            </div>
            
            <label className="block font-mono text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5">Rate Limit (req/min)</label>
            <input 
              type="number" 
              value={settings.rate_limit_per_minute}
              onChange={(e) => setSettings({...settings, rate_limit_per_minute: parseInt(e.target.value) || 15})}
              className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-[13px] text-zinc-900 dark:text-zinc-50 outline-none transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
            />
          </div>
          
          <button 
            onClick={saveSettings}
            disabled={savingSettings}
            className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 rounded-xl font-display text-[13px] font-extrabold tracking-[-0.2px] transition-all hover:opacity-85 hover:-translate-y-[1px] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {savingSettings ? <Activity className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Save All Settings
          </button>
          
          <button 
            onClick={clearCache}
            disabled={clearingCache}
            className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-transparent border border-rose-500/20 text-rose-500 rounded-xl font-display text-[13px] font-extrabold tracking-[-0.2px] transition-all hover:bg-rose-500/5 hover:border-rose-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {clearingCache ? <Activity className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            Invalidate Gateway Cache
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-6 mt-5">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-[#111113] text-zinc-500 flex items-center justify-center">
            <Terminal className="w-4 h-4" />
          </div>
          <h2 className="font-display text-[15px] font-extrabold tracking-[-0.3px] text-zinc-900 dark:text-zinc-50">Usage Example</h2>
        </div>
        <pre className="bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-xl p-4 font-mono text-xs leading-[1.8] text-teal-500 overflow-x-auto">
          <code>
{`curl https://ai-api-gateway-2.onrender.com/v1/chat/completions \\
  -H "Authorization: Bearer ${gateway?.gateway_token || 'loading...'}" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"google/gemini-2.0-flash","messages":[{"role":"user","content":"Hello"}]}'`}
          </code>
        </pre>
      </div>
    </div>
  );
}
