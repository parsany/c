"use client";

import React from "react";
import { motion } from "framer-motion";

interface VictoryModalProps {
  cycle: number;
  score: number;
  kills: number;
  onAscend: () => void;
  onClaimVictory: () => void;
}

export default function VictoryModal({
  cycle,
  score,
  kills,
  onAscend,
  onClaimVictory,
}: VictoryModalProps) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 select-none font-mono"
      style={{ pointerEvents: "auto", cursor: "default" }}
      onClick={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-md bg-black/75 border border-purple-400/50 p-2 text-white"
      >
        {/* Vector corner reticles */}
        <span className="absolute -top-px -left-px w-3 h-3 border-t-2 border-l-2 border-purple-400 pointer-events-none" />
        <span className="absolute -top-px -right-px w-3 h-3 border-t-2 border-r-2 border-purple-400 pointer-events-none" />
        <span className="absolute -bottom-px -left-px w-3 h-3 border-b-2 border-l-2 border-purple-400 pointer-events-none" />
        <span className="absolute -bottom-px -right-px w-3 h-3 border-b-2 border-r-2 border-purple-400 pointer-events-none" />

        <div className="border border-dashed border-purple-400/25 p-5 sm:p-6 flex flex-col gap-5">
          <div className="border-b border-white/15 pb-3">
            <p className="text-[11px] text-purple-300 uppercase tracking-[0.2em]">
              {`// CYCLE ${cycle} COMPLETE`}
            </p>
            <h2 className="text-lg sm:text-xl font-bold uppercase tracking-widest text-white mt-1">
              CORE CONQUERED
            </h2>
          </div>

          <p className="text-xs text-white/75 leading-relaxed">
            All five sectors cleared. Lock in your score or warp into{" "}
            <span className="text-purple-300 font-bold">CYCLE {cycle + 1}</span>{" "}
            with your active modules against escalated hostiles.
          </p>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 border border-dashed border-white/20 bg-black/40">
              <span className="block text-[10px] text-white/45 uppercase tracking-widest">
                SCORE
              </span>
              <span className="text-xl font-bold text-amber-400">{score}</span>
            </div>
            <div className="p-3 border border-dashed border-white/20 bg-black/40">
              <span className="block text-[10px] text-white/45 uppercase tracking-widest">
                KILLS
              </span>
              <span className="text-xl font-bold text-rose-400">{kills}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={onAscend}
              className="w-full py-2.5 px-4 border border-purple-400/80 bg-purple-500/20 hover:bg-purple-500/35 text-purple-200 font-bold text-xs uppercase tracking-[0.18em] transition-all cursor-pointer active:scale-[0.99]"
            >
              &gt; ASCEND TO CYCLE {cycle + 1}
            </button>

            <button
              type="button"
              onClick={onClaimVictory}
              className="w-full py-2.5 px-4 border border-white/25 hover:border-white/60 bg-black/40 hover:bg-white/[0.06] text-white/80 font-bold text-xs uppercase tracking-[0.18em] transition-all cursor-pointer"
            >
              &gt; CLAIM VICTORY
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
