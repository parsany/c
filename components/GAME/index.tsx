"use client";

import React, {
  useState,
  useCallback,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import SpaceInvadersEngine, { HudSnapshot } from "./SpaceInvadersEngine";
import GameStatsModal from "./GameStatsModal";
import ModuleDraftModal from "./ModuleDraftModal";
import VictoryModal from "./VictoryModal";
import LeaderboardModal from "./LeaderboardModal";
import HeatBar, { HeatBarHandle } from "./HeatBar";
import { GameStats, PlayerUpgrades, TechModule, TechModuleId } from "./types";
import { rollModuleChoices, getModuleById } from "./modules";
import { ArrowLeft, Volume2, VolumeX, Shield, Bomb, Key, Trophy } from "lucide-react";
import { setMuted, getMuted } from "./audio";

interface GameProps {
  onResetToIdle?: () => void;
}

export default function Game({ onResetToIdle }: GameProps) {
  const router = useRouter();
  const heatBarRef = useRef<HeatBarHandle>(null);

  const [key, setKey] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>({
    kills: 0,
    score: 0,
    wave: 1,
    stage: 1,
    stageName: "OUTER DRIFT",
    cycle: 1,
    shields: 3,
    keys: 0,
    isBossActive: false,
    inSanctuary: false,
  });
  const [gameOverStats, setGameOverStats] = useState<GameStats | null>(null);
  const [upgrades, setUpgrades] = useState<PlayerUpgrades>({
    weaponLevel: 1,
    fireRateLevel: 1,
    coolantLevel: 1,
    bombs: 0,
  });
  const [ownedModules, setOwnedModules] = useState<
    Partial<Record<TechModuleId, number>>
  >({});

  const [moduleDraft, setModuleDraft] = useState<{
    stageCleared: number;
    cycle: number;
    isBonusVault: boolean;
    choices: TechModule[];
  } | null>(null);

  const [victoryPrompt, setVictoryPrompt] = useState<{
    cycle: number;
    score: number;
    kills: number;
  } | null>(null);

  const [ascendSignal, setAscendSignal] = useState(0);
  const [claimVictorySignal, setClaimVictorySignal] = useState(0);
  const [debugClearSignal, setDebugClearSignal] = useState(0);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const isLocalDev = useSyncExternalStore(
    () => () => {},
    () =>
      process.env.NODE_ENV === "development" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1"),
    () => false
  );

  const [isAudioMuted, setIsAudioMuted] = useState(() =>
    typeof window !== "undefined" ? getMuted() : false
  );
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const hintTimer = setTimeout(() => {
      setShowHint(false);
    }, 6500);

    return () => {
      document.body.style.overflow = originalOverflow;
      clearTimeout(hintTimer);
    };
  }, []);

  const handleGameOver = useCallback((stats: GameStats) => {
    setModuleDraft(null);
    setVictoryPrompt(null);
    setGameOverStats(stats);
  }, []);

  const handleUpdateStats = useCallback((snapshot: HudSnapshot) => {
    setHud(snapshot);
  }, []);

  const handleHeatUpdate = useCallback((ratio: number, isOverheated: boolean) => {
    heatBarRef.current?.updateHeat(ratio, isOverheated);
  }, []);

  const handleRequestModuleDraft = useCallback(
    (stageCleared: number, cycle: number, isBonusVault: boolean) => {
      setOwnedModules((currentOwned) => {
        const choices = rollModuleChoices(currentOwned, 3);
        if (choices.length > 0) {
          setModuleDraft({ stageCleared, cycle, isBonusVault, choices });
        }
        return currentOwned;
      });
    },
    []
  );

  const handleSelectModule = useCallback((moduleId: TechModuleId) => {
    setOwnedModules((prev) => ({
      ...prev,
      [moduleId]: (prev[moduleId] ?? 0) + 1,
    }));
    setModuleDraft(null);
  }, []);

  const handleRequestVictoryChoice = useCallback(
    (cycle: number, score: number, kills: number) => {
      setVictoryPrompt({ cycle, score, kills });
    },
    []
  );

  const handleAscend = useCallback(() => {
    setVictoryPrompt(null);
    setAscendSignal((s) => s + 1);
  }, []);

  const handleClaimVictory = useCallback(() => {
    setVictoryPrompt(null);
    setClaimVictorySignal((s) => s + 1);
  }, []);

  const handleRestart = useCallback(() => {
    setGameOverStats(null);
    setModuleDraft(null);
    setVictoryPrompt(null);
    setHud({
      kills: 0,
      score: 0,
      wave: 1,
      stage: 1,
      stageName: "OUTER DRIFT",
      cycle: 1,
      shields: 3,
      keys: 0,
      isBossActive: false,
      inSanctuary: false,
    });
    setUpgrades({
      weaponLevel: 1,
      fireRateLevel: 1,
      coolantLevel: 1,
      bombs: 0,
    });
    setOwnedModules({});
    setKey((prev) => prev + 1);
  }, []);

  const handleExit = useCallback(() => {
    if (onResetToIdle) {
      onResetToIdle();
    }
    router.push("/");
  }, [onResetToIdle, router]);

  const toggleSound = () => {
    const nextMuted = !isAudioMuted;
    setIsAudioMuted(nextMuted);
    setMuted(nextMuted);
  };

  const isOverlayOpen = !!(gameOverStats || moduleDraft || victoryPrompt || showLeaderboard);
  const installedModuleList = (
    Object.entries(ownedModules) as [TechModuleId, number][]
  ).filter(([, count]) => count > 0);

  return (
    <div
      className="fixed inset-0 w-screen h-screen z-40 overflow-hidden select-none font-mono bg-[#09090b] text-white"
      style={{
        cursor: isOverlayOpen ? "default" : "none",
        pointerEvents: gameOverStats ? "none" : "auto",
      }}
    >
      {!gameOverStats && (
        <header className="absolute top-0 inset-x-0 z-50 flex flex-wrap items-start justify-between gap-2 px-3 sm:px-6 py-3 bg-gradient-to-b from-black/85 via-black/45 to-transparent pointer-events-auto">
          {/* Top-Left Cluster: Controls, Shields, Keys, Heat Bar, Bombs */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={handleExit}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-white/80 hover:text-white text-xs uppercase tracking-wider font-mono transition-all cursor-pointer shadow-sm active:scale-95"
              title="Return to Home (ESC)"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exit</span>
            </button>

            <button
              onClick={toggleSound}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-white/80 hover:text-white transition-all cursor-pointer shadow-sm"
              title={isAudioMuted ? "Unmute Audio" : "Mute Audio"}
              aria-label={isAudioMuted ? "Unmute Audio" : "Mute Audio"}
            >
              {isAudioMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
            </button>

            <div className="flex items-center gap-1.5 text-xs text-white/70">
              <Shield className="w-3.5 h-3.5 text-sky-400 hidden sm:block" />
              <div className="flex items-center gap-1">
                {[1, 2, 3].map((bar) => (
                  <div
                    key={bar}
                    className={`w-3 sm:w-3.5 h-2.5 rounded-xs transition-colors duration-200 ${
                      bar <= Math.min(3, hud.shields)
                        ? hud.shields > 1
                          ? "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.6)]"
                          : "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)] animate-pulse"
                        : "bg-white/10"
                    }`}
                  />
                ))}
              </div>
              {hud.shields > 3 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded text-[11px] font-mono font-bold text-sky-400 bg-sky-400/15 border border-sky-400/30">
                  x{hud.shields}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs">
              <Key className="w-3 h-3 text-amber-400" />
              <div className="flex items-center gap-0.5">
                {[0, 1, 2].map((idx) => (
                  <span
                    key={idx}
                    className={`w-1.5 h-2 rounded-xs transition-colors ${
                      idx < hud.keys
                        ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]"
                        : "bg-white/20"
                    }`}
                  />
                ))}
              </div>
              <span className="ml-1 text-[11px] font-bold">{hud.keys}/3</span>
            </div>

            <HeatBar ref={heatBarRef} unlockRatio={0.35} />

            {upgrades.bombs > 0 && (
              <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
                <Bomb className="w-3 h-3" />
                <span>x{upgrades.bombs} [B]</span>
              </div>
            )}

            {installedModuleList.length > 0 && (
              <div className="hidden xl:flex items-center gap-1">
                {installedModuleList.map(([id, count]) => {
                  const mod = getModuleById(id);
                  if (!mod) return null;
                  return (
                    <span
                      key={id}
                      title={`${mod.name}: ${mod.description}`}
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border"
                      style={{
                        color: mod.accent,
                        borderColor: `${mod.accent}44`,
                        backgroundColor: `${mod.accent}18`,
                      }}
                    >
                      {mod.badge}
                      {count > 1 ? ` x${count}` : ""}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {/* Top-Right Cluster: Dev Clear, Kills, Score, Stage / Sector */}
          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-mono uppercase tracking-wider text-white">
            {process.env.NODE_ENV === "development" && isLocalDev && (
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setDebugClearSignal((s) => s + 1);
                }}
                className="px-2 py-1 rounded-md bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/40 text-purple-300 text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
                title="Local Dev Only: Eliminate all active enemies/boss and add +2500 score"
              >
                DEV: CLEAR +2500
              </button>
            )}

            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setShowLeaderboard(true);
              }}
              className="p-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-amber-400 transition-colors cursor-pointer"
              title="Leaderboard"
              aria-label="Open Leaderboard"
            >
              <Trophy className="w-3.5 h-3.5" />
            </button>

            <div className="bg-white/[0.06] border border-white/10 px-2 sm:px-2.5 py-1 rounded-md">
              <span className="text-white/50 text-[10px] sm:text-xs mr-1">
                KILLS:
              </span>
              <span className="font-bold text-rose-400">{hud.kills}</span>
            </div>

            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setShowLeaderboard(true);
              }}
              className="p-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-amber-400 transition-colors cursor-pointer"
              title="Leaderboard"
              aria-label="Open Leaderboard"
            >
              <Trophy className="w-3.5 h-3.5" />
            </button>

            <div className="bg-white/[0.06] border border-white/10 px-2 sm:px-2.5 py-1 rounded-md">
              <span className="text-white/50 text-[10px] sm:text-xs mr-1">
                SCORE:
              </span>
              <span className="font-bold text-amber-400">{hud.score}</span>
            </div>

            <div
              className={`border px-2 sm:px-2.5 py-1 rounded-md hidden sm:flex items-center gap-1.5 ${
                hud.isBossActive
                  ? "bg-rose-500/20 border-rose-500/40 text-rose-300 animate-pulse font-bold"
                  : hud.inSanctuary
                  ? "bg-sky-500/20 border-sky-500/40 text-sky-300 font-bold"
                  : "bg-white/[0.06] border-white/10 text-sky-400"
              }`}
            >
              {hud.cycle > 1 && (
                <span className="text-purple-300 text-[10px]">
                  C{hud.cycle} •
                </span>
              )}
              <span className="text-white/50 text-xs">
                {hud.isBossActive
                  ? "THREAT:"
                  : hud.inSanctuary
                  ? "DOCK:"
                  : `STG ${hud.stage}:`}
              </span>
              <span className="font-bold">
                {hud.isBossActive
                  ? hud.bossName ?? "BOSS"
                  : hud.inSanctuary
                  ? "SANCTUARY"
                  : hud.stageName}
              </span>
            </div>
          </div>
        </header>
      )}

      <SpaceInvadersEngine
        key={key}
        onGameOver={handleGameOver}
        onUpdateStats={handleUpdateStats}
        onHeatUpdate={handleHeatUpdate}
        onRequestModuleDraft={handleRequestModuleDraft}
        onRequestVictoryChoice={handleRequestVictoryChoice}
        onReset={handleExit}
        isPaused={!!moduleDraft || !!victoryPrompt || showLeaderboard}
        upgrades={upgrades}
        ownedModules={ownedModules}
        onUpdateUpgrades={setUpgrades}
        ascendSignal={ascendSignal}
        claimVictorySignal={claimVictorySignal}
        debugClearSignal={debugClearSignal}
      />

      {showHint && !isOverlayOpen && (
        <div className="absolute bottom-4 inset-x-0 z-20 flex justify-center pointer-events-none transition-opacity duration-500">
          <div className="px-3.5 py-1.5 rounded-full bg-black/60 border border-white/10 text-white/60 text-[11px] font-mono tracking-wider backdrop-blur-sm shadow-lg flex flex-wrap items-center justify-center gap-2">
            <span>[Move: Mouse / Touch]</span>
            <span>•</span>
            <span>
              [Shoot:{" "}
              {upgrades.fireRateLevel > 1 ? "Hold Auto-Fire" : "Click to Fire"}]
            </span>
            <span>•</span>
            <span>[Watch Heat Gauge]</span>
            <span>•</span>
            <span>[3 Keys: Vault Warden]</span>
            {upgrades.bombs > 0 && (
              <>
                <span>•</span>
                <span>[Bomb: B]</span>
              </>
            )}
            <span>•</span>
            <span>[Exit: ESC]</span>
          </div>
        </div>
      )}

      {moduleDraft && (
        <ModuleDraftModal
          stageCleared={moduleDraft.stageCleared}
          cycle={moduleDraft.cycle}
          choices={moduleDraft.choices}
          ownedModules={ownedModules}
          isBonusVault={moduleDraft.isBonusVault}
          onSelect={handleSelectModule}
        />
      )}

      {victoryPrompt && (
        <VictoryModal
          cycle={victoryPrompt.cycle}
          score={victoryPrompt.score}
          kills={victoryPrompt.kills}
          onAscend={handleAscend}
          onClaimVictory={handleClaimVictory}
        />
      )}

      {showLeaderboard && !gameOverStats && (
        <LeaderboardModal onClose={() => setShowLeaderboard(false)} />
      )}

      {gameOverStats && (
        <GameStatsModal
          stats={gameOverStats}
          onRestart={handleRestart}
          onResetToIdle={handleExit}
        />
      )}
    </div>
  );
}
