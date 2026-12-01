"use client";

import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { Cpu, Sparkles } from "lucide-react";
import { TechModule, TechModuleId } from "./types";
import { playShopBuySound } from "./audio";

interface ModuleDraftModalProps {
  stageCleared: number;
  cycle: number;
  choices: TechModule[];
  ownedModules: Partial<Record<TechModuleId, number>>;
  isBonusVault?: boolean;
  onSelect: (moduleId: TechModuleId) => void;
}

export default function ModuleDraftModal({
  stageCleared,
  cycle,
  choices,
  ownedModules,
  isBonusVault = false,
  onSelect,
}: ModuleDraftModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "1" && choices[0]) {
        e.preventDefault();
        playShopBuySound();
        onSelect(choices[0].id);
      } else if (e.key === "2" && choices[1]) {
        e.preventDefault();
        playShopBuySound();
        onSelect(choices[1].id);
      } else if (e.key === "3" && choices[2]) {
        e.preventDefault();
        playShopBuySound();
        onSelect(choices[2].id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [choices, onSelect]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/25 select-none font-mono"
      style={{ pointerEvents: "auto", cursor: "default" }}
      onClick={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", duration: 0.28 }}
        className="relative w-full max-w-2xl flex flex-col gap-4 text-white"
      >
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-white/[0.06] border border-white/15 text-sky-400">
              {isBonusVault ? (
                <Sparkles className="w-4 h-4 text-amber-400" />
              ) : (
                <Cpu className="w-4 h-4" />
              )}
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold uppercase tracking-widest text-white">
                {isBonusVault
                  ? "VAULT RELIC CACHE"
                  : `SECTOR ${stageCleared} SANCTUARY`}
              </h2>
              <p className="text-[11px] text-white/55 tracking-wider uppercase">
                {isBonusVault
                  ? "Select 1 Vault System Module"
                  : `Cycle ${cycle} • Pick 1 System Module`}
              </p>
            </div>
          </div>

          <span className="hidden sm:inline-block px-2 py-1 rounded-md bg-white/[0.06] border border-white/10 text-[10px] text-white/55 uppercase tracking-wider">
            [1 - 3]
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {choices.map((mod, idx) => {
            const currentStacks = ownedModules[mod.id] ?? 0;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  playShopBuySound();
                  onSelect(mod.id);
                }}
                className="group relative text-left p-4 rounded-xl bg-[#09090b]/75 hover:bg-white/[0.08] backdrop-blur-xs border border-white/15 hover:border-white/35 transition-all cursor-pointer flex flex-col justify-between gap-4 active:scale-[0.98]"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border"
                      style={{
                        color: mod.accent,
                        borderColor: `${mod.accent}55`,
                        backgroundColor: `${mod.accent}18`,
                      }}
                    >
                      {mod.badge}
                    </span>
                    <span className="text-[10px] text-white/45">
                      [{idx + 1}]
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-sky-300 transition-colors">
                      {mod.name}
                    </h3>
                    <p className="text-[10px] uppercase tracking-wider text-white/45 mt-0.5">
                      {mod.tagline}
                    </p>
                  </div>

                  <p className="text-xs text-white/75 leading-relaxed">
                    {mod.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-white/10 text-[10px] uppercase tracking-wider">
                  <span className="text-white/50">
                    Rank {currentStacks + 1}/{mod.maxStacks}
                  </span>
                  <span
                    className="font-bold group-hover:translate-x-0.5 transition-transform"
                    style={{ color: mod.accent }}
                  >
                    Install →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
