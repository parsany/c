"use client";

import React, { useEffect } from "react";
import { motion } from "framer-motion";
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
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/35 select-none font-mono"
      style={{ pointerEvents: "auto", cursor: "default" }}
      onClick={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18 }}
        className="relative w-full max-w-2xl flex flex-col gap-5 text-white"
      >
        <div className="flex items-center justify-between border-b border-white/20 pb-2.5">
          <div>
            <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.2em] text-sky-300">
              {isBonusVault
                ? "// VAULT RELIC CACHE"
                : `// SECTOR ${stageCleared} CLEARED — CYCLE ${cycle}`}
            </p>
            <p className="text-[11px] text-white/55 uppercase tracking-widest mt-0.5">
              SELECT 1 SYSTEM MODULE TO INSTALL
            </p>
          </div>
          <span className="hidden sm:inline-block text-[11px] text-white/50 tracking-widest">
            [1 / 2 / 3]
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                className="group relative text-left p-4 bg-[#09090b]/85 hover:bg-white/[0.08] backdrop-blur-xs border border-white/25 hover:border-white/70 transition-all cursor-pointer flex flex-col justify-between gap-4 active:scale-[0.98]"
              >
                {/* Vector corner reticles */}
                <span
                  className="absolute -top-px -left-px w-2.5 h-2.5 border-t-2 border-l-2 pointer-events-none"
                  style={{ borderColor: mod.accent }}
                />
                <span
                  className="absolute -top-px -right-px w-2.5 h-2.5 border-t-2 border-r-2 pointer-events-none"
                  style={{ borderColor: mod.accent }}
                />
                <span
                  className="absolute -bottom-px -left-px w-2.5 h-2.5 border-b-2 border-l-2 pointer-events-none"
                  style={{ borderColor: mod.accent }}
                />
                <span
                  className="absolute -bottom-px -right-px w-2.5 h-2.5 border-b-2 border-r-2 pointer-events-none"
                  style={{ borderColor: mod.accent }}
                />

                {/* Dashed inner frame */}
                <div className="border border-dashed border-white/15 p-3 flex flex-col justify-between gap-3 h-full">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[10px] tracking-widest uppercase">
                      <span style={{ color: mod.accent }} className="font-bold">
                        [{mod.badge}]
                      </span>
                      <span className="text-white/45">KEY:{idx + 1}</span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-white group-hover:text-sky-300 transition-colors">
                        {mod.name}
                      </h3>
                      <p className="text-[10px] uppercase tracking-widest text-white/40 mt-0.5">
                        {mod.tagline}
                      </p>
                    </div>

                    <p className="text-[11px] text-white/75 leading-relaxed">
                      {mod.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-dashed border-white/15 text-[10px] uppercase tracking-widest">
                    <span className="text-white/50">
                      LVL {currentStacks + 1}/{mod.maxStacks}
                    </span>
                    <span
                      className="font-bold group-hover:translate-x-0.5 transition-transform"
                      style={{ color: mod.accent }}
                    >
                      &gt; INSTALL
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
