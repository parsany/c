"use client";

import React, { useEffect, useState } from "react";
import { X, Trophy } from "lucide-react";
import { fetchLeaderboard, LeaderboardEntry } from "./leaderboard";

interface LeaderboardModalProps {
  onClose: () => void;
}

export default function LeaderboardModal({ onClose }: LeaderboardModalProps) {
  const [scores, setScores] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<"remote" | "local">("local");

  useEffect(() => {
    let active = true;
    fetchLeaderboard().then((res) => {
      if (!active) return;
      setScores(res.scores);
      setSource(res.source);
      setLoading(false);
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/45 select-none font-mono"
      style={{ pointerEvents: "auto", cursor: "default" }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-[#09090b]/95 border border-white/25 p-2 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="absolute -top-px -left-px w-3 h-3 border-t-2 border-l-2 border-amber-400 pointer-events-none" />
        <span className="absolute -top-px -right-px w-3 h-3 border-t-2 border-r-2 border-amber-400 pointer-events-none" />
        <span className="absolute -bottom-px -left-px w-3 h-3 border-b-2 border-l-2 border-amber-400 pointer-events-none" />
        <span className="absolute -bottom-px -right-px w-3 h-3 border-b-2 border-r-2 border-amber-400 pointer-events-none" />

        <div className="border border-dashed border-white/15 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/15 pb-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold uppercase tracking-[0.18em]">
                LEADERBOARD
              </h2>
              <span className="text-[10px] text-white/45 uppercase">
                [{source === "remote" ? "GLOBAL" : "LOCAL"}]
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-white/60 hover:text-white cursor-pointer"
              aria-label="Close leaderboard"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <p className="text-xs text-white/50 text-center py-6 uppercase tracking-widest">
              LOADING SCORES...
            </p>
          ) : scores.length === 0 ? (
            <p className="text-xs text-white/50 text-center py-6 uppercase tracking-widest">
              NO SCORES RECORDED YET
            </p>
          ) : (
            <div className="max-h-72 overflow-y-auto divide-y divide-white/10 text-xs">
              {scores.slice(0, 15).map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between py-2 px-1 gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 text-right font-bold ${
                        idx === 0
                          ? "text-amber-400"
                          : idx === 1
                          ? "text-zinc-300"
                          : idx === 2
                          ? "text-orange-400"
                          : "text-white/40"
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span className="truncate font-bold text-white">
                      {entry.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[10px] text-white/45">
                      C{entry.cycle}•S{entry.stage}
                    </span>
                    <span className="font-bold text-amber-400 w-16 text-right">
                      {entry.score}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
