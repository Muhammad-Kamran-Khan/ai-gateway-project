"use client";

import { useState } from "react";

export function BillingButton({ currentPlan }: { currentPlan: 'free' | 'premium' }) {
  const [isLoading, setIsLoading] = useState(false);

  const handleBillingAction = async () => {
    setIsLoading(true);
    try {
      if (currentPlan === 'free') {
        const response = await fetch("/api/stripe/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // YAHAN APNI STRIPE PRICE ID ZAROOR DALEIN!
          body: JSON.stringify({ priceId: "price_1TBwuVIesUno4ESmxvCxxC8U" }),
        });
        const data = await response.json();
        if (data.url) window.location.href = data.url;
      } else {
        const response = await fetch("/api/stripe/billing-portal", {
          method: "POST",
        });
        const data = await response.json();
        if (data.url) window.location.href = data.url;
      }
    } catch (error) {
      console.error("Billing action failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div className="hidden sm:block text-right">
        <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono mb-0.5">Current Plan</div>
        <div className="text-sm font-bold capitalize text-zinc-900 dark:text-zinc-50">
          {currentPlan}
        </div>
      </div>
      <button 
        onClick={handleBillingAction} 
        disabled={isLoading}
        className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center min-w-[140px] ${
          currentPlan === 'free'
            ? "bg-teal-500 hover:bg-teal-400 text-white shadow-[0_0_15px_rgba(0,201,167,0.3)]" 
            : "bg-zinc-200 hover:bg-zinc-300 dark:bg-[#27272a] dark:hover:bg-[#3f3f46] text-black dark:text-white border border-black/5 dark:border-white/5"
        }`}
      >
        {isLoading 
          ? "Loading..." 
          : currentPlan === 'free' ? "Upgrade to Premium" : "Manage Billing"
        }
      </button>
    </div>
  );
                                     }
