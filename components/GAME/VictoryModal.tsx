"use client";

import React from "react";
import { motion } from "framer-motion";
import { Trophy, ArrowUpRight, Flag } from "lucide-react";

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
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/30 select-none font-mono"
      style={{ pointerEvents: "auto", cursor: "default" }}
      onClick={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", duration: 0.35 }}
        className="relative w-full max-w-md bg-[#09090b]/80 backdrop-blur-sm border border-purple-400/30 rounded-2xl shadow-2xl p-6 sm:p-7 flex flex-col gap-5 text-white"
      >
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="p-2.5 rounded-xl bg-purple-500/20 border border-purple-400/40 text-purple-300">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold uppercase tracking-wider text-white">
              CORE CONQUERED
            </h2>
            <p className="text-[11px] text-purple-300/80 tracking-wider uppercase mt-0.5">
              Cycle {cycle} • Tri-Eye Architect Defeated
            </p>
          </div>
        </div>

        <p className="text-xs text-white/75 font-sans leading-relaxed">
          You cleared all five sectors and shattered the Singularity Core. You can lock in your victory now or ascend into{" "}
          <span className="text-purple-300 font-semibold">Cycle {cycle + 1}</span>{" "}
          with your current upgrades and system modules against deadlier hostiles.
        </p>

        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
            <span className="block text-[10px] text-white/50 uppercase tracking-wider">
              Score
            </span>
            <span className="text-xl font-bold text-amber-400">{score}</span>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
            <span className="block text-[10px] text-white/50 uppercase tracking-wider">
              Hostiles Cleared
            </span>
            <span className="text-xl font-bold text-rose-400">{kills}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onAscend}
            className="w-full py-3 px-4 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg active:scale-[0.99]"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Ascend to Cycle {cycle + 1}</span>
          </button>

          <button
            type="button"
            onClick={onClaimVictory}
            className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white/85 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Flag className="w-3.5 h-3.5 text-emerald-400" />
            <span>Claim Victory & Summary</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
