"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function Pricing() {
  const [isLoading, setIsLoading] = useState(false);

  const handleSubscribe = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // IMPORTANT: REPLACE THIS STRING WITH YOUR ACTUAL STRIPE PRICE ID
        body: JSON.stringify({ priceId: "price_1TBwuVIesUno4ESmxvCxxC8U" }), 
      });
      if (response.status === 401 || response.status === 400) {
        window.location.href = "/signup";
        return;
      }
      const data = await response.json();
      
      if (data.url) {
        window.location.href = data.url; // Redirect to Stripe Checkout
      } else {
        alert("Failed to start checkout. Please ensure you are logged in.");
      }
    } catch (error) {
      console.error("Payment routing failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section id="pricing" className="py-24 px-4 md:px-20 max-w-7xl mx-auto">
      <div className="text-center mb-16">
        <motion.span 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="font-mono text-[11px] tracking-[0.12em] uppercase text-teal-500 mb-4 block"
        >
          {"// pricing"}
        </motion.span>
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-[clamp(32px,4.5vw,54px)] font-black tracking-[-2px] leading-[1.08] mb-4 font-display"
        >
          Simple, transparent pricing
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-[17px] text-zinc-500 dark:text-zinc-400 leading-[1.65] max-w-[520px] mx-auto"
        >
          Start for free, upgrade when you need more volume and advanced features.
        </motion.p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        {/* Free Tier */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl p-8 flex flex-col"
        >
          <div className="mb-8">
            <h3 className="font-display text-xl font-extrabold tracking-[-0.4px] mb-2 text-zinc-900 dark:text-zinc-50">Free</h3>
            <div className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">Perfect for side projects and testing.</div>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black tracking-[-1px] text-zinc-900 dark:text-zinc-50">$0</span>
              <span className="text-sm text-zinc-500 dark:text-zinc-400">/month</span>
            </div>
          </div>
          <ul className="flex flex-col gap-4 mb-8 flex-1">
            <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-300">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Up to 10,000 requests/month</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-300">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Basic semantic caching</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-300">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>1 fallback chain</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-300">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Community support</span>
            </li>
          </ul>
          <Link href="/dashboard" className="w-full py-3 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 font-semibold text-sm text-center transition-colors hover:bg-zinc-200 dark:hover:bg-zinc-700">
            Get Started
          </Link>
        </motion.div>

        {/* Premium Tier */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="bg-zinc-900 dark:bg-zinc-50 border border-teal-500/50 rounded-3xl p-8 flex flex-col relative overflow-hidden shadow-[0_0_40px_rgba(0,201,167,0.15)] transform md:-translate-y-4"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-teal-500 via-violet-500 to-orange-500" />
          <div className="mb-8">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-display text-xl font-extrabold tracking-[-0.4px] text-white dark:text-black">Premium</h3>
              <span className="px-2.5 py-1 rounded-full bg-teal-500/10 text-teal-500 text-[10px] font-bold uppercase tracking-wider">15-Day Trial</span>
            </div>
            <div className="text-sm text-zinc-400 dark:text-zinc-500 mb-4">For production applications.</div>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black tracking-[-1px] text-white dark:text-black">$49</span>
              <span className="text-sm text-zinc-400 dark:text-zinc-500">/month</span>
            </div>
          </div>
          <ul className="flex flex-col gap-4 mb-8 flex-1">
            <li className="flex items-start gap-3 text-sm text-zinc-300 dark:text-zinc-600">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Up to 1,000,000 requests/month</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-zinc-300 dark:text-zinc-600">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Advanced semantic caching</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-zinc-300 dark:text-zinc-600">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Unlimited fallback chains</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-zinc-300 dark:text-zinc-600">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Full DLP Guardrails</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-zinc-300 dark:text-zinc-600">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Priority email support</span>
            </li>
          </ul>
          
          {/* UPDATED: Loading State Button */}
          <button 
            onClick={handleSubscribe} 
            disabled={isLoading}
            className="w-full py-3 px-4 rounded-xl bg-teal-500 text-white font-semibold text-sm text-center transition-all hover:bg-teal-400 shadow-[0_4px_14px_rgba(0,201,167,0.3)] hover:shadow-[0_6px_20px_rgba(0,201,167,0.4)] disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
          >
            {isLoading ? (
              <span className="animate-pulse">Loading Stripe...</span>
            ) : (
              "Start 15-Day Free Trial"
            )}
          </button>
          <p className="text-center text-xs text-zinc-400 dark:text-zinc-500 mt-3">Cancel anytime before trial ends.</p>
        </motion.div>

        {/* Enterprise Tier */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-3xl p-8 flex flex-col"
        >
          <div className="mb-8">
            <h3 className="font-display text-xl font-extrabold tracking-[-0.4px] mb-2 text-zinc-900 dark:text-zinc-50">Enterprise</h3>
            <div className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">Custom limits and dedicated support.</div>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black tracking-[-1px] text-zinc-900 dark:text-zinc-50">Custom</span>
            </div>
          </div>
          <ul className="flex flex-col gap-4 mb-8 flex-1">
            <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-300">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Unlimited requests</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-300">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Custom DLP rules</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-300">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Dedicated infrastructure</span>
            </li>
            <li className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-300">
              <Check className="w-5 h-5 text-teal-500 shrink-0" />
              <span>24/7 phone support & SLA</span>
            </li>
          </ul>
          <a href="mailto:kamranmuhammad12k@gmail.com" className="w-full py-3 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 font-semibold text-sm text-center transition-colors hover:bg-zinc-200 dark:hover:bg-zinc-700 block">
  Contact Sales
</a>
          
        </motion.div>
      </div>
    </section>
  );
}
