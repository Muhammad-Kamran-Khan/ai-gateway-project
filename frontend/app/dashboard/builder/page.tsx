"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { 
  MessageSquare, 
  Image as ImageIcon, 
  Save, 
  Info,
  Settings,
  X,
  ChevronRight,
  GripVertical,
  Activity
} from "lucide-react";

const PROVS = {
  openai: { 
    name: 'OpenAI', 
    c: '#10a37f', 
    bg: 'rgba(16,163,127,0.08)', 
    bd: 'rgba(16,163,127,0.25)', 
    tm: ['gpt-4o', 'gpt-4o-mini', 'gpt-3.5-turbo', 'gpt-4-turbo', 'o1-mini'], 
    im: ['dall-e-3', 'dall-e-2'], 
    icon: 'O' 
  },
  google: { 
    name: 'Google', 
    c: '#0ea5e9', 
    bg: 'rgba(14,165,233,0.08)', 
    bd: 'rgba(14,165,233,0.25)', 
    tm: ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-1.5-flash'], 
    im: ['imagen-3.0-generate-001'], 
    icon: 'G' 
  },
  anthropic: { 
    name: 'Anthropic', 
    c: '#f97316', 
    bg: 'rgba(249,115,22,0.08)', 
    bd: 'rgba(249,115,22,0.25)', 
    tm: ['claude-opus-4-5', 'claude-sonnet-4-5', 'claude-3-5-sonnet-20241022', 'claude-3-haiku-20240307'], 
    im: [], 
    icon: 'A' 
  }
};

export default function BuilderPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gateway, setGateway] = useState<any>(null);
  const [chainMod, setChainMod] = useState<'text' | 'image'>('text');
  const [tChain, setTChain] = useState<any[]>([]);
  const [iChain, setIChain] = useState<any[]>([]);
  const [dragI, setDragI] = useState(-1);
  const [editI, setEditI] = useState(-1);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState<any>({});
  const [planType, setPlanType] = useState<'free' | 'premium'>('free');
  
  const supabase = createClient();

  useEffect(() => {
    const fetchBuilder = async () => {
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
      setPlanType(gw.plan_type || 'free');

      const { data: chains } = await supabase
        .from("gateway_fallback_chains")
        .select("*")
        .eq("gateway_id", gw.id)
        .eq("is_active", true);

      let tc: any[] = [];
      let ic: any[] = [];

      (chains || []).forEach(c => {
        if (c.modality === 'text') tc = Array.isArray(c.chain_config) ? c.chain_config : [];
        if (c.modality === 'image') ic = Array.isArray(c.chain_config) ? c.chain_config : [];
      });

      if (!tc.length) {
        const k = gw.api_keys || {};
        if (k.google) tc.push({ id: 'dg', provider: 'google', model: 'gemini-2.0-flash', timeout_ms: 10000 });
        if (k.openai) tc.push({ id: 'do', provider: 'openai', model: 'gpt-4o-mini', timeout_ms: 8000 });
        if (k.anthropic) tc.push({ id: 'da', provider: 'anthropic', model: 'claude-3-haiku-20240307', timeout_ms: 8000 });
      }

      if (!ic.length && (gw.api_keys || {}).openai) {
        ic.push({ id: 'di', provider: 'openai', model: 'dall-e-3', timeout_ms: 30000 });
      }

      setTChain(tc);
      setIChain(ic);
      setLoading(false);
    };

    fetchBuilder();
  }, [supabase]);

  const currentChain = chainMod === 'text' ? tChain : iChain;
  const setCurrentChain = (newChain: any[]) => {
    if (chainMod === 'text') setTChain(newChain);
    else setIChain(newChain);
  };

  const addNode = (prov: string) => {
    // FREE PLAN RESTRICTION
    if (planType === 'free' && currentChain.length >= 2) {
      alert("Free plan is limited to 1 fallback chain (Max 2 nodes). Please upgrade to Premium for unlimited chains!");
      return;
    }

    const p = PROVS[prov as keyof typeof PROVS];
    const m = chainMod === 'text' ? p.tm : p.im;
    if (!m || !m.length) return;
    
    const newChain = [...currentChain];
    newChain.push({
      id: 'n' + Date.now(),
      provider: prov,
      model: m[0],
      timeout_ms: prov === 'openai' && chainMod === 'image' ? 30000 : 10000
    });
    setCurrentChain(newChain);
  };

  const rmNode = (i: number) => {
    const newChain = [...currentChain];
    newChain.splice(i, 1);
    setCurrentChain(newChain);
  };

  const cfgNode = (i: number) => {
    setEditI(i);
    const n = currentChain[i];
    setModalData({
      model: n.model,
      custom: '',
      timeout_ms: n.timeout_ms || 10000,
      temperature: n.temperature || ''
    });
    setModalOpen(true);
  };

  const saveNodeCfg = () => {
    const newChain = [...currentChain];
    const cm = modalData.custom.trim();
    newChain[editI].model = cm || modalData.model;
    newChain[editI].timeout_ms = parseInt(modalData.timeout_ms) || 10000;
    
    const t = parseFloat(modalData.temperature);
    if (!isNaN(t)) newChain[editI].temperature = t;
    else delete newChain[editI].temperature;
    
    setCurrentChain(newChain);
    setModalOpen(false);
  };

  const handleDragStart = (e: React.DragEvent, i: number) => {
    setDragI(i);
    e.currentTarget.classList.add('opacity-40');
  };

  const handleDragEnd = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('opacity-40');
  };

  const handleDragOver = (e: React.DragEvent, i: number) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, i: number) => {
    e.preventDefault();
    if (dragI === i || dragI === -1) return;
    
    const newChain = [...currentChain];
    const mv = newChain.splice(dragI, 1)[0];
    newChain.splice(i, 0, mv);
    
    setCurrentChain(newChain);
    setDragI(-1);
  };

  const saveChain = async () => {
    if (!currentChain.length) return alert('Add at least one provider.');
    setSaving(true);
    
    try {
      await supabase
        .from('gateway_fallback_chains')
        .delete()
        .eq('gateway_id', gateway.id)
        .eq('modality', chainMod);
        
      const { error } = await supabase
        .from('gateway_fallback_chains')
        .insert({
          gateway_id: gateway.id,
          name: chainMod.charAt(0).toUpperCase() + chainMod.slice(1) + ' Chain',
          modality: chainMod,
          chain_config: currentChain,
          is_active: true
        });
        
      if (error) throw error;
      
      // Invalidate cache
      fetch('/api/admin/invalidate-cache', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + gateway.gateway_token }
      }).catch(() => {});
      
      alert('Chain saved successfully!');
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-7">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="font-display text-[22px] font-black tracking-[-0.5px] text-zinc-900 dark:text-zinc-50">Fallback Chain Builder</h1>
          <p className="text-[13px] text-zinc-500 mt-1">Define provider sequence — gateway tries each node on failure</p>
        </div>
        <div className="flex gap-2.5 items-center">
          <div className="flex gap-1 p-1 bg-zinc-100 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-xl">
            <button 
              onClick={() => setChainMod('text')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all ${
                chainMod === 'text' 
                  ? 'bg-white dark:bg-[#1c1c1f] text-zinc-900 dark:text-zinc-50 shadow-sm border border-black/5 dark:border-white/5' 
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 opacity-70" />
              Text
            </button>
            <button 
              onClick={() => setChainMod('image')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all ${
                chainMod === 'image' 
                  ? 'bg-white dark:bg-[#1c1c1f] text-zinc-900 dark:text-zinc-50 shadow-sm border border-black/5 dark:border-white/5' 
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 opacity-70" />
              Image
            </button>
          </div>
          <button 
            onClick={saveChain}
            disabled={saving || loading}
            className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 rounded-xl font-display text-[13px] font-extrabold tracking-[-0.2px] transition-all hover:opacity-85 hover:-translate-y-[1px] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? <Activity className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Chain
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-4.5 mb-4">
        <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mb-3">Available Providers — click to add</div>
        <div className="flex gap-2 flex-wrap">
          {Object.entries(PROVS).map(([k, v]) => {
            const m = chainMod === 'text' ? v.tm : v.im;
            // CHECKING FREE LIMIT FOR VISUAL DISABLE
            const isLimitReached = planType === 'free' && currentChain.length >= 2;
            const disabled = !m || !m.length || isLimitReached;
            
            return (
              <button
                key={k}
                onClick={() => !disabled && addNode(k)}
                disabled={disabled}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border font-medium text-[13px] transition-all ${
                  disabled 
                    ? 'opacity-30 cursor-not-allowed' 
                    : 'hover:-translate-y-[2px] hover:shadow-md cursor-pointer'
                }`}
                style={{ borderColor: v.bd, color: v.c, backgroundColor: v.bg }}
              >
                <span className="font-display font-black">{v.icon}</span>
                {v.name}
                {disabled ? (
                  <span className="text-[10px] opacity-40 ml-1">N/A</span>
                ) : (
                  <span className="text-[10px] opacity-50 ml-1">+ Add</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div 
        className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl p-8 overflow-x-auto min-h-[220px] transition-colors"
        style={{
          backgroundImage: 'radial-gradient(circle, var(--c-border2) 1px, transparent 1px)',
          backgroundSize: '26px 26px'
        }}
      >
        <div className="flex items-center min-h-[160px]">
          {!currentChain.length ? (
            <div className="flex flex-col items-center justify-center p-12 text-center text-zinc-500 w-full">
              <div className="text-4xl mb-3 opacity-20">⛓</div>
              <div className="font-display text-[15px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">No providers in {chainMod} chain</div>
              <div className="text-[13px]">Click a provider above</div>
            </div>
          ) : (
            currentChain.map((n, i) => {
              const p = PROVS[n.provider as keyof typeof PROVS] || { name: n.provider, c: '#666', bg: 'rgba(100,100,100,0.08)', bd: 'rgba(100,100,100,0.2)' };
              const lbl = i === 0 ? 'Primary' : 'Fallback ' + i;
              
              return (
                <div key={n.id} className="flex items-center">
                  <div 
                    className="bg-white dark:bg-[#1c1c1f] border rounded-xl min-w-[166px] max-w-[194px] cursor-grab select-none shadow-sm transition-all hover:-translate-y-[3px] hover:shadow-md"
                    style={{ borderColor: p.bd }}
                    draggable
                    onDragStart={(e) => handleDragStart(e, i)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => handleDragOver(e, i)}
                    onDrop={(e) => handleDrop(e, i)}
                  >
                    <div className="px-3 py-2.5 rounded-t-[11px] flex justify-between items-center" style={{ background: p.c }}>
                      <span className="font-display text-[11px] font-black text-white uppercase tracking-wider">{p.name}</span>
                      <span className="font-mono text-[9px] bg-black/20 text-white px-2 py-0.5 rounded-lg">{lbl}</span>
                    </div>
                    <div className="px-3 py-3" style={{ background: p.bg }}>
                      <div className="font-mono text-[11px] text-zinc-900 dark:text-zinc-50 whitespace-nowrap overflow-hidden text-ellipsis max-w-[152px] mb-1">
                        {n.model}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {Math.floor(n.timeout_ms / 1000)}s{n.temperature !== undefined ? ` · t=${n.temperature}` : ''}
                      </div>
                    </div>
                    <div className="px-2 py-1.5 flex gap-1.5 border-t border-black/5 dark:border-white/5">
                      <button 
                        onClick={() => cfgNode(i)}
                        className="flex-1 py-1.5 bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-md text-zinc-500 text-[11px] font-medium transition-all hover:border-teal-500 hover:text-teal-500 flex items-center justify-center gap-1"
                      >
                        <Settings className="w-3 h-3" /> Configure
                      </button>
                      <button 
                        onClick={() => rmNode(i)}
                        className="px-2 py-1.5 bg-rose-500/5 border border-rose-500/10 rounded-md text-rose-500 text-[11px] transition-all hover:bg-rose-500/10"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  
                  {i < currentChain.length - 1 && (
                    <div className="flex items-center px-1.5">
                      <div className="w-5 h-[1px] bg-black/10 dark:bg-white/10"></div>
                      <div className="flex flex-col items-center mx-1">
                        <span className="font-mono text-[8px] text-zinc-500">on fail</span>
                        <ChevronRight className="w-4 h-4 text-zinc-500" />
                      </div>
                      <div className="w-5 h-[1px] bg-black/10 dark:bg-white/10"></div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
      
      <div className="flex items-center gap-3 text-xs text-zinc-500 mt-3">
        <Info className="w-4 h-4 opacity-50" />
        <span>Drag to reorder · Configure to edit model & timeout</span>
        <span className="ml-auto font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
          {currentChain.length ? `${currentChain.length} node${currentChain.length > 1 ? 's' : ''} in chain` : ''}
        </span>
      </div>

      {/* Node Modal */}
      {modalOpen && editI >= 0 && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#1c1c1f] border border-black/10 dark:border-white/10 rounded-2xl w-full max-w-[430px] overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div 
              className="px-5 py-4 border-b border-black/10 dark:border-white/10 flex justify-between items-center"
              style={{ background: (PROVS[currentChain[editI].provider as keyof typeof PROVS] || {}).bg || 'var(--c-surface)' }}
            >
              <div>
                <div className="font-display text-base font-extrabold tracking-[-0.3px] text-zinc-900 dark:text-zinc-50">
                  Configure {(PROVS[currentChain[editI].provider as keyof typeof PROVS] || {}).name || currentChain[editI].provider}
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">Step {editI + 1} in chain</div>
              </div>
              <button 
                onClick={() => setModalOpen(false)}
                className="w-7 h-7 bg-white dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg text-zinc-500 flex items-center justify-center transition-all hover:border-rose-500 hover:text-rose-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              <label className="block font-mono text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5">Model</label>
              <select 
                value={modalData.model}
                onChange={(e) => setModalData({...modalData, model: e.target.value})}
                className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-[13px] text-zinc-900 dark:text-zinc-50 outline-none mb-3.5 transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 appearance-none cursor-pointer"
              >
                {((PROVS[currentChain[editI].provider as keyof typeof PROVS] || {})[chainMod === 'text' ? 'tm' : 'im'] || []).map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              
              <label className="block font-mono text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5">
                Custom Override <span className="normal-case text-[10px] text-zinc-400 tracking-normal">(optional)</span>
              </label>
              <input 
                type="text" 
                value={modalData.custom}
                onChange={(e) => setModalData({...modalData, custom: e.target.value})}
                placeholder="e.g. gpt-4-turbo-preview"
                className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-[13px] text-zinc-900 dark:text-zinc-50 outline-none mb-3.5 transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 placeholder:text-zinc-400"
              />
              
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block font-mono text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5">Timeout (ms)</label>
                  <input 
                    type="number" 
                    value={modalData.timeout_ms}
                    onChange={(e) => setModalData({...modalData, timeout_ms: e.target.value})}
                    className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-[13px] text-zinc-900 dark:text-zinc-50 outline-none transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5">Temperature</label>
                  <input 
                    type="number" 
                    value={modalData.temperature}
                    onChange={(e) => setModalData({...modalData, temperature: e.target.value})}
                    placeholder="0.7"
                    step="0.1"
                    min="0"
                    max="2"
                    className="w-full bg-zinc-50 dark:bg-[#111113] border border-black/10 dark:border-white/10 rounded-lg px-3.5 py-2.5 text-[13px] text-zinc-900 dark:text-zinc-50 outline-none transition-all focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 placeholder:text-zinc-400"
                  />
                </div>
              </div>
              
              <div className="flex gap-2.5 mt-5">
                <button 
                  onClick={saveNodeCfg}
                  className="flex-1 bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 rounded-xl py-2.5 font-display text-[13px] font-extrabold tracking-[-0.2px] transition-all hover:opacity-85 hover:-translate-y-[1px]"
                >
                  Apply Changes
                </button>
                <button 
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 bg-transparent border border-black/10 dark:border-white/10 text-zinc-500 rounded-xl font-display text-[13px] font-extrabold tracking-[-0.2px] transition-all hover:bg-zinc-100 dark:hover:bg-[#111113] hover:text-zinc-900 dark:hover:text-zinc-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
