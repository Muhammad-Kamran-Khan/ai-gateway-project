"use client";

import { motion } from "motion/react";

export function Stats() {
  return (
    <div className="py-20 px-4 md:px-20 border-y border-black/10 dark:border-white/10">
      <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-0">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="px-10 text-center relative md:after:content-[''] md:after:absolute md:after:right-0 md:after:top-[15%] md:after:bottom-[15%] md:after:w-px md:after:bg-black/10 md:dark:after:bg-white/10"
        >
          <span className="font-display text-[clamp(36px,4vw,54px)] font-black tracking-[-2px] leading-none text-teal-500 mb-2 block">
            12
          </span>
          <div className="text-sm text-zinc-500 dark:text-zinc-400">ms p50 cache response</div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="px-10 text-center relative md:after:content-[''] md:after:absolute md:after:right-0 md:after:top-[15%] md:after:bottom-[15%] md:after:w-px md:after:bg-black/10 md:dark:after:bg-white/10"
        >
          <span className="font-display text-[clamp(36px,4vw,54px)] font-black tracking-[-2px] leading-none text-violet-500 mb-2 block">
            99.9
          </span>
          <div className="text-sm text-zinc-500 dark:text-zinc-400">% uptime on Render.com</div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="px-10 text-center relative md:after:content-[''] md:after:absolute md:after:right-0 md:after:top-[15%] md:after:bottom-[15%] md:after:w-px md:after:bg-black/10 md:dark:after:bg-white/10"
        >
          <span className="font-display text-[clamp(36px,4vw,54px)] font-black tracking-[-2px] leading-none text-zinc-900 dark:text-zinc-50 mb-2 block">
            3
          </span>
          <div className="text-sm text-zinc-500 dark:text-zinc-400">AI providers supported</div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="px-10 text-center relative"
        >
          <span className="font-display text-[clamp(36px,4vw,54px)] font-black tracking-[-2px] leading-none text-zinc-900 dark:text-zinc-50 mb-2 block">
            10
          </span>
          <div className="text-sm text-zinc-500 dark:text-zinc-400">DLP guardrail rules</div>
        </motion.div>
      </div>
    </div>
  );
}
