"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { GameStats, TechModuleId } from "./types";
import { getModuleById } from "./modules";
import {
  fetchLeaderboard,
  getSavedPlayerName,
  LeaderboardEntry,
  submitLeaderboardScore,
} from "./leaderboard";
import {
  X,
  FileText,
  User,
  RotateCcw,
  Crosshair,
  Trophy,
  Target,
  Clock,
  ArrowRight,
  ArrowLeft,
  Layers,
  Skull,
  Send,
} from "lucide-react";

interface GameStatsModalProps {
  stats: GameStats;
  onRestart: () => void;
  onResetToIdle: () => void;
}

const HIGH_SCORE_KEY = "conway_invaders_high_score";

export default function GameStatsModal({
  stats,
  onRestart,
  onResetToIdle,
}: GameStatsModalProps) {
  const router = useRouter();
  const durationSec = Math.max(
    1,
    Math.round((stats.endTime - stats.startTime) / 1000)
  );
  const accuracy =
    stats.shotsFired > 0
      ? Math.round((stats.shotsHit / stats.shotsFired) * 100)
      : 0;

  const [{ highScore, isNewHigh }] = useState(() => {
    if (typeof window === "undefined") {
      return { highScore: stats.score, isNewHigh: false };
    }
    try {
      const saved = localStorage.getItem(HIGH_SCORE_KEY);
      const prevHigh = saved ? parseInt(saved, 10) : 0;
      if (stats.score > prevHigh) {
        localStorage.setItem(HIGH_SCORE_KEY, stats.score.toString());
        return { highScore: stats.score, isNewHigh: true };
      }
      return { highScore: prevHigh, isNewHigh: false };
    } catch {
      return { highScore: stats.score, isNewHigh: false };
    }
  });

  const [playerName, setPlayerName] = useState(() => getSavedPlayerName());
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submittedRank, setSubmittedRank] = useState<number | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [boardSource, setBoardSource] = useState<"remote" | "local">("local");

  useEffect(() => {
    document.body.style.cursor = "default";
    let active = true;
    fetchLeaderboard().then((res) => {
      if (!active) return;
      setLeaderboard(res.scores);
      setBoardSource(res.source);
    });
    return () => {
      active = false;
      document.body.style.cursor = "default";
    };
  }, []);

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = playerName.trim();
    if (!trimmed || stats.score <= 0 || submitting || submittedId) return;
    setSubmitting(true);
    try {
      const res = await submitLeaderboardScore({
        name: trimmed,
        score: stats.score,
        kills: stats.kills,
        stage: stats.stage ?? 1,
        cycle: stats.cycle ?? 1,
        bossesDefeated: stats.bossesDefeated ?? 0,
      });
      setLeaderboard(res.scores);
      setSubmittedId(res.submittedId);
      setSubmittedRank(res.rank);
      setBoardSource(res.source);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExitHome = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    onResetToIdle();
    router.push("/");
  };

  const handleAboutClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onResetToIdle();
    router.push("/about");
  };

  const handleResumeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onResetToIdle();
    router.push("/cv");
  };

  const moduleEntries = (
    Object.entries(stats.modules ?? {}) as [TechModuleId, number][]
  ).filter(([, count]) => count > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md select-none overflow-y-auto"
      style={{ pointerEvents: "auto", cursor: "default" }}
      onClick={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
        className="relative w-full max-w-md bg-[#121216] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col p-5 sm:p-6 gap-4 font-sans text-white my-auto"
      >
        <div className="flex items-start justify-between border-b border-white/10 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-white font-mono uppercase">
                {stats.victory ? "MISSION COMPLETE" : "GAME OVER"}
              </h2>
              {isNewHigh && (
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase tracking-widest animate-pulse">
                  New High!
                </span>
              )}
            </div>
            <p className="text-xs text-white/50 font-mono tracking-wider uppercase mt-1">
              Cycle {stats.cycle ?? 1} • Stage {stats.stage ?? 1}
            </p>
          </div>
          <button
            onClick={handleExitHome}
            type="button"
            title="Exit to Homepage"
            aria-label="Exit to Homepage"
            className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 font-mono">
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col items-center justify-center text-center">
            <div className="flex items-center space-x-1.5 mb-0.5 text-white/50 text-[11px] uppercase tracking-wider">
              <Crosshair className="w-3.5 h-3.5 text-rose-400" />
              <span>Kills</span>
            </div>
            <span className="text-xl font-bold text-white">{stats.kills}</span>
          </div>

          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col items-center justify-center text-center">
            <div className="flex items-center space-x-1.5 mb-0.5 text-white/50 text-[11px] uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Score</span>
            </div>
            <span className="text-xl font-bold text-white">{stats.score}</span>
            {highScore > 0 && (
              <span className="text-[10px] text-white/40 mt-0.5">
                Best: {highScore}
              </span>
            )}
          </div>

          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between px-3.5">
            <div className="flex items-center space-x-1.5 text-white/50 text-[11px] uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-purple-400" />
              <span>Stage</span>
            </div>
            <span className="text-sm font-bold text-white">
              {stats.stage ?? 1}/5
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between px-3.5">
            <div className="flex items-center space-x-1.5 text-white/50 text-[11px] uppercase tracking-wider">
              <Skull className="w-3.5 h-3.5 text-orange-400" />
              <span>Bosses</span>
            </div>
            <span className="text-sm font-bold text-white">
              {stats.bossesDefeated ?? 0}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between px-3.5">
            <div className="flex items-center space-x-1.5 text-white/50 text-[11px] uppercase tracking-wider">
              <Target className="w-3.5 h-3.5 text-sky-400" />
              <span>Accuracy</span>
            </div>
            <span className="text-sm font-bold text-white">{accuracy}%</span>
          </div>

          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between px-3.5">
            <div className="flex items-center space-x-1.5 text-white/50 text-[11px] uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Time</span>
            </div>
            <span className="text-sm font-bold text-white">{durationSec}s</span>
          </div>
        </div>

        {/* Save Highscore Form */}
        {stats.score > 0 && !submittedId && (
          <form onSubmit={handleSubmitScore} className="flex gap-2 font-mono">
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              maxLength={16}
              placeholder="ENTER CALLSIGN..."
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-black/50 border border-white/15 focus:border-amber-400/70 outline-none text-xs text-white placeholder:text-white/35 uppercase tracking-wider"
              required
            />
            <button
              type="submit"
              disabled={submitting || !playerName.trim()}
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-black font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? "Saving..." : "Save"}</span>
            </button>
          </form>
        )}

        {submittedId && (
          <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono text-center">
            SCORE SAVED{submittedRank ? ` — RANK #${submittedRank}` : ""}
          </div>
        )}

        {/* Leaderboard Preview */}
        {leaderboard.length > 0 && (
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 font-mono">
            <div className="flex items-center justify-between text-[10px] text-white/50 uppercase tracking-wider mb-2">
              <span className="flex items-center gap-1.5 text-amber-400 font-bold">
                <Trophy className="w-3 h-3" />
                <span>TOP SCORES</span>
              </span>
              <span>{boardSource === "remote" ? "GLOBAL" : "LOCAL"}</span>
            </div>
            <div className="max-h-28 overflow-y-auto divide-y divide-white/5 text-xs">
              {leaderboard.slice(0, 8).map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between py-1.5 px-1 rounded ${
                    entry.id === submittedId ? "bg-amber-500/15" : ""
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-white/40 w-5 text-right">
                      #{idx + 1}
                    </span>
                    <span className="truncate font-semibold text-white">
                      {entry.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-[10px] text-white/40">
                      C{entry.cycle}•S{entry.stage}
                    </span>
                    <span className="font-bold text-amber-400">
                      {entry.score}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {moduleEntries.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {moduleEntries.map(([id, count]) => {
              const mod = getModuleById(id);
              if (!mod) return null;
              return (
                <span
                  key={id}
                  className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border"
                  style={{
                    color: mod.accent,
                    borderColor: `${mod.accent}44`,
                    backgroundColor: `${mod.accent}18`,
                  }}
                >
                  {mod.name}
                  {count > 1 ? ` x${count}` : ""}
                </span>
              );
            })}
          </div>
        )}

        <div className="flex flex-col gap-2 pt-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRestart();
            }}
            type="button"
            className="w-full py-2.5 px-4 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold font-mono text-sm tracking-wider uppercase shadow-md transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center space-x-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleResumeClick}
              type="button"
              className="py-2 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-white/20 text-white/80 hover:text-white font-medium font-sans text-xs transition-all cursor-pointer flex items-center justify-center space-x-1.5 group"
            >
              <FileText className="w-3.5 h-3.5 text-white/60 group-hover:text-white transition-colors" />
              <span>Resume</span>
              <ArrowRight className="w-3 h-3 text-white/40 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              onClick={handleAboutClick}
              type="button"
              className="py-2 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-white/20 text-white/80 hover:text-white font-medium font-sans text-xs transition-all cursor-pointer flex items-center justify-center space-x-1.5 group"
            >
              <User className="w-3.5 h-3.5 text-white/60 group-hover:text-white transition-colors" />
              <span>About Me</span>
              <ArrowRight className="w-3 h-3 text-white/40 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          <button
            onClick={handleExitHome}
            type="button"
            className="w-full py-1.5 px-3 text-center text-xs font-mono text-white/50 hover:text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Portfolio</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
