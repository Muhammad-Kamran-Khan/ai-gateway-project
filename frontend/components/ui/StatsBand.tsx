"use client";

import { motion } from "framer-motion";
import { useEffect, useState, useRef } from "react";

function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [displayValue, setDisplayValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        let startTimestamp: number | null = null;
        const duration = 2000;
        
        const step = (timestamp: number) => {
          if (!startTimestamp) startTimestamp = timestamp;
          const progress = Math.min((timestamp - startTimestamp) / duration, 1);
          
          setDisplayValue(progress * value);
          
          if (progress < 1) {
            window.requestAnimationFrame(step);
          } else {
            setDisplayValue(value);
          }
        };
        
        window.requestAnimationFrame(step);
        observer.disconnect();
      }
    }, { threshold: 0.4 });
    
    if (ref.current) {
      observer.observe(ref.current);
    }
    
    return () => observer.disconnect();
  }, [value]);
  
  return <span ref={ref}>{displayValue.toFixed(decimals)}</span>;
}

export function StatsBand() {
  return (
    <div id="pricing" className="border-y border-black/10 dark:border-white/10 py-20 px-4 sm:px-[5vw] lg:px-20">
      <div className="max-w-[1000px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-y-12 md:gap-y-0">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="px-10 text-center relative md:after:content-[''] md:after:absolute md:after:right-0 md:after:top-[15%] md:after:bottom-[15%] md:after:w-[1px] md:after:bg-black/10 dark:md:after:bg-white/10"
        >
          <span className="font-display text-[clamp(36px,4vw,54px)] font-black tracking-[-2px] leading-none text-teal-500 mb-2 block">
            <AnimatedNumber value={12} />
          </span>
          <div className="text-[14px] text-zinc-500">ms p50 cache response</div>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="px-10 text-center relative md:after:content-[''] md:after:absolute md:after:right-0 md:after:top-[15%] md:after:bottom-[15%] md:after:w-[1px] md:after:bg-black/10 dark:md:after:bg-white/10"
        >
          <span className="font-display text-[clamp(36px,4vw,54px)] font-black tracking-[-2px] leading-none text-violet-500 mb-2 block">
            <AnimatedNumber value={99.9} decimals={1} />
          </span>
          <div className="text-[14px] text-zinc-500">% uptime on Render.com</div>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="px-10 text-center relative md:after:content-[''] md:after:absolute md:after:right-0 md:after:top-[15%] md:after:bottom-[15%] md:after:w-[1px] md:after:bg-black/10 dark:md:after:bg-white/10"
        >
          <span className="font-display text-[clamp(36px,4vw,54px)] font-black tracking-[-2px] leading-none text-zinc-900 dark:text-zinc-50 mb-2 block">
            <AnimatedNumber value={3} />
          </span>
          <div className="text-[14px] text-zinc-500">AI providers supported</div>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="px-10 text-center relative"
        >
          <span className="font-display text-[clamp(36px,4vw,54px)] font-black tracking-[-2px] leading-none text-zinc-900 dark:text-zinc-50 mb-2 block">
            <AnimatedNumber value={10} />
          </span>
          <div className="text-[14px] text-zinc-500">DLP guardrail rules</div>
        </motion.div>
      </div>
    </div>
  );
}
