"use client";

import React, { useEffect, useRef } from "react";
import {
  ArenaHazard,
  BombProjectile,
  BossArchetype,
  BossEnemy,
  CollectibleItem,
  Enemy,
  EnemyBullet,
  EnemyKind,
  FloatingNotification,
  GameParticle,
  GameStats,
  Laser,
  PlayerShip,
  PlayerUpgrades,
  PowerupDrop,
  ShockwaveEffect,
  ShopPad,
  StarParticle,
  TechModuleId,
} from "./types";
import { getStageConfig, WAVES_PER_STAGE } from "./stages";
import {
  drawBoss,
  drawCollectible,
  drawEnemy,
  drawHazard,
  drawShopPad,
  drawStageBackdrop,
} from "./renderers";
import {
  playBossAlertSound,
  playBossDefeatSound,
  playBossHitSound,
  playBossPhaseSound,
  playEmpSound,
  playEnemyHitSound,
  playExplosionSound,
  playGameOverSound,
  playKeyPickupSound,
  playLaserSound,
  playMineExplosionSound,
  playOverheatSound,
  playPlayerHitSound,
  playPowerupPickupSound,
  playShopBuySound,
  playStageWarpSound,
  playVentReadySound,
  playWaveClearSound,
  startMusic,
  stopMusic,
  updateMusicState,
  notifyMusicKill,
  notifyMusicImpact,
} from "./audio";

export interface HudSnapshot {
  kills: number;
  score: number;
  wave: number;
  stage: number;
  stageName: string;
  cycle: number;
  shields: number;
  keys: number;
  isBossActive: boolean;
  bossName?: string;
  inSanctuary: boolean;
}

interface SpaceInvadersEngineProps {
  onGameOver: (stats: GameStats) => void;
  onUpdateStats: (snapshot: HudSnapshot) => void;
  onHeatUpdate: (ratio: number, isOverheated: boolean) => void;
  onRequestModuleDraft: (
    stageCleared: number,
    cycle: number,
    isBonusVault: boolean
  ) => void;
  onRequestVictoryChoice: (cycle: number, score: number, kills: number) => void;
  onReset: () => void;
  isPaused: boolean;
  upgrades: PlayerUpgrades;
  ownedModules: Partial<Record<TechModuleId, number>>;
  onUpdateUpgrades: (upgrades: PlayerUpgrades) => void;
  ascendSignal: number;
  claimVictorySignal: number;
  debugClearSignal?: number;
}

const UNLOCK_HEAT_RATIO = 0.35;

export default function SpaceInvadersEngine({
  onGameOver,
  onUpdateStats,
  onHeatUpdate,
  onRequestModuleDraft,
  onRequestVictoryChoice,
  onReset,
  isPaused,
  upgrades,
  ownedModules,
  onUpdateUpgrades,
  ascendSignal,
  claimVictorySignal,
  debugClearSignal = 0,
}: SpaceInvadersEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const isMouseDownRef = useRef(false);
  const lastShotRef = useRef(0);
  const lastOverheatBeepRef = useRef(0);
  const cameraShakeRef = useRef(0);
  const scoreSinceLastShieldRef = useRef(0);
  const lastShopBuyTimeRef = useRef(0);
  const keysCollectedRef = useRef(0);
  const keySpawnedInWaveRef = useRef(false);
  const justShotRef = useRef(false);

  const stageRef = useRef<number>(1);
  const waveInStageRef = useRef<number>(1);
  const cycleRef = useRef<number>(1);
  const inSanctuaryRef = useRef<boolean>(false);
  const siphonKillCounterRef = useRef<number>(0);

  const heatRef = useRef({
    current: 0,
    max: 100,
    overheated: false,
  });

  const upgradesRef = useRef(upgrades);
  const ownedModulesRef = useRef(ownedModules);
  const isPausedRef = useRef(isPaused);
  const awaitingModalRef = useRef(false);
  const prevPausedRef = useRef(isPaused);

  useEffect(() => {
    upgradesRef.current = upgrades;
  }, [upgrades]);

  useEffect(() => {
    ownedModulesRef.current = ownedModules;
  }, [ownedModules]);

  useEffect(() => {
    isPausedRef.current = isPaused;
    if (prevPausedRef.current && !isPaused) {
      awaitingModalRef.current = false;
    }
    prevPausedRef.current = isPaused;
  }, [isPaused]);

  const statsRef = useRef<GameStats>({
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    startTime: 0,
    endTime: 0,
    score: 0,
    wave: 1,
    stage: 1,
    cycle: 1,
    bossesDefeated: 0,
    modules: {},
    keysCollected: 0,
  });

  const playerRef = useRef<PlayerShip>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: -Math.PI * 0.5,
    radius: 16,
    alive: true,
    shields: 3,
    invulnerableTime: 0,
    weaponLevel: 1,
    fireRateLevel: 1,
    bombs: 0,
  });

  const lasersRef = useRef<Laser[]>([]);
  const enemiesRef = useRef<Enemy[]>([]);
  const hazardsRef = useRef<ArenaHazard[]>([]);
  const enemyBulletsRef = useRef<EnemyBullet[]>([]);
  const particlesRef = useRef<GameParticle[]>([]);
  const starsRef = useRef<StarParticle[]>([]);
  const dropsRef = useRef<PowerupDrop[]>([]);
  const collectiblesRef = useRef<CollectibleItem[]>([]);
  const bossRef = useRef<BossEnemy | null>(null);
  const bombsRef = useRef<BombProjectile[]>([]);
  const shockwavesRef = useRef<ShockwaveEffect[]>([]);
  const floatingTextsRef = useRef<FloatingNotification[]>([]);
  const lastCollectibleSpawnRef = useRef(0);

  const callbacksRef = useRef({
    onGameOver,
    onUpdateStats,
    onHeatUpdate,
    onRequestModuleDraft,
    onRequestVictoryChoice,
    onReset,
    onUpdateUpgrades,
  });

  useEffect(() => {
    callbacksRef.current = {
      onGameOver,
      onUpdateStats,
      onHeatUpdate,
      onRequestModuleDraft,
      onRequestVictoryChoice,
      onReset,
      onUpdateUpgrades,
    };
  }, [
    onGameOver,
    onUpdateStats,
    onHeatUpdate,
    onRequestModuleDraft,
    onRequestVictoryChoice,
    onReset,
    onUpdateUpgrades,
  ]);

  const emitHudSnapshot = () => {
    const cfg = getStageConfig(stageRef.current);
    callbacksRef.current.onUpdateStats({
      kills: statsRef.current.kills,
      score: statsRef.current.score,
      wave: statsRef.current.wave,
      stage: stageRef.current,
      stageName: cfg.name,
      cycle: cycleRef.current,
      shields: playerRef.current.shields,
      keys: keysCollectedRef.current,
      isBossActive: !!bossRef.current,
      bossName: bossRef.current?.name,
      inSanctuary: inSanctuaryRef.current,
    });
  };

  const addFloatingText = (x: number, y: number, text: string, color: string) => {
    floatingTextsRef.current.push({
      id: `ft-${Date.now()}-${Math.random()}`,
      x,
      y,
      text,
      color,
      life: 1,
      maxLife: 48,
    });
  };

  const createExplosion = (
    x: number,
    y: number,
    color: string,
    count = 18,
    speedMult = 1
  ) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (Math.random() * 3.8 + 1.2) * speedMult;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: Math.random() * 20 + 16,
        sz: Math.random() * 2.8 + 1.2,
        color,
      });
    }
  };

  const createEnemy = (
    kind: EnemyKind,
    x: number,
    y: number,
    speedMult: number,
    hpBonus: number
  ): Enemy => {
    let size = 14;
    let health = 1 + hpBonus;
    let strokeColor = "#ffffff";
    let type: 0 | 1 | 2 = 0;

    if (kind === "fighter") {
      type = 1;
      size = 16;
      health = 2 + hpBonus;
      strokeColor = "#e2e8f0";
    } else if (kind === "heavy") {
      type = 2;
      size = 20;
      health = 3 + hpBonus;
      strokeColor = "#cbd5e1";
    } else if (kind === "ember_bomber") {
      type = 2;
      size = 16;
      health = 2 + hpBonus;
      strokeColor = "#fb923c";
    } else if (kind === "splitter") {
      type = 1;
      size = 18;
      health = 3 + hpBonus;
      strokeColor = "#fbbf24";
    } else if (kind === "mini_splitter") {
      type = 0;
      size = 10;
      health = 1 + Math.floor(hpBonus * 0.5);
      strokeColor = "#fde047";
    } else if (kind === "cryo_prism") {
      type = 1;
      size = 17;
      health = 3 + hpBonus;
      strokeColor = "#67e8f9";
    } else if (kind === "rail_sniper") {
      type = 2;
      size = 16;
      health = 2 + hpBonus;
      strokeColor = "#f87171";
    } else if (kind === "aegis_carrier") {
      type = 2;
      size = 22;
      health = 5 + hpBonus;
      strokeColor = "#fda4af";
    } else if (kind === "void_shifter") {
      type = 1;
      size = 17;
      health = 3 + hpBonus;
      strokeColor = "#c084fc";
    }

    const vxBase = kind === "ember_bomber" ? 2.1 : kind === "mini_splitter" ? 2.4 : 1.4;
    return {
      id: `enemy-${Date.now()}-${Math.random()}`,
      x,
      y,
      vx: (Math.random() - 0.5) * vxBase * speedMult,
      vy: (Math.random() - 0.5) * vxBase * speedMult,
      type,
      kind,
      size,
      health,
      maxHealth: health,
      shootTimer: Math.max(35, (Math.random() * 100 + 60) / speedMult),
      telegraphTimer: 0,
      aimAngle: Math.PI * 0.5,
      blinkTimer: 120 + Math.random() * 90,
      color: [255, 255, 255],
      strokeColor,
      angle: Math.random() * Math.PI * 2,
    };
  };

  const spawnStageHazards = (stageId: number) => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const cfg = getStageConfig(stageId);
    const hazards: ArenaHazard[] = [];

    for (let i = 0; i < cfg.hazardCount; i++) {
      const x = 90 + Math.random() * Math.max(120, W - 180);
      const y = 95 + Math.random() * Math.max(120, H * 0.52);

      if (cfg.hazardType === "gravity_well") {
        hazards.push({
          id: `haz-${Date.now()}-${i}-${Math.random()}`,
          type: "gravity_well",
          x: W * (i === 0 ? 0.28 : 0.72),
          y: H * 0.38,
          vx: 0,
          vy: 0,
          radius: 46,
          health: 9999,
          maxHealth: 9999,
          pulse: i * 1.5,
          angle: 0,
          chargeTimer: 0,
          targetAngle: 0,
          firingTelegraph: 0,
        });
      } else {
        const hp =
          cfg.hazardType === "volatile_mine"
            ? 2
            : cfg.hazardType === "sentry_node"
            ? 4
            : 3;
        hazards.push({
          id: `haz-${Date.now()}-${i}-${Math.random()}`,
          type: cfg.hazardType,
          x,
          y,
          vx: cfg.hazardType === "sentry_node" ? 0 : (Math.random() - 0.5) * 0.55,
          vy: cfg.hazardType === "sentry_node" ? 0 : (Math.random() - 0.5) * 0.4,
          radius: cfg.hazardType === "asteroid" ? 22 : 16,
          health: hp,
          maxHealth: hp,
          pulse: Math.random() * Math.PI * 2,
          angle: Math.random() * Math.PI * 2,
          chargeTimer: 160 + i * 70,
          targetAngle: Math.PI * 0.5,
          firingTelegraph: 0,
        });
      }
    }
    hazardsRef.current = hazards;
  };

  const spawnWave = (stageNum: number, waveInStage: number) => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const cfg = getStageConfig(stageNum);
    keySpawnedInWaveRef.current = false;

    const cycleScale = cycleRef.current - 1;
    const totalDifficulty = (stageNum - 1) * 3 + waveInStage + cycleScale * 12;
    const count = Math.min(15, 5 + waveInStage * 2 + Math.floor(stageNum * 0.9));
    const speedMult = 1 + (totalDifficulty - 1) * 0.08;
    const hpBonus = Math.floor((stageNum - 1) * 0.75) + cycleScale * 2;

    const newEnemies: Enemy[] = [];
    for (let i = 0; i < count; i++) {
      const kind = cfg.enemyPool[i % cfg.enemyPool.length];
      const angle = (i / count) * Math.PI * 2;
      const dist = Math.min(W, H) * 0.27 + Math.random() * 75;
      const x = Math.max(50, Math.min(W - 50, W * 0.5 + Math.cos(angle) * dist));
      const y = Math.max(70, Math.min(H * 0.58, H * 0.33 + Math.sin(angle) * dist * 0.48));
      newEnemies.push(createEnemy(kind, x, y, speedMult, hpBonus));
    }

    enemiesRef.current = newEnemies;
    spawnStageHazards(stageNum);

    if (waveInStage === 1) {
      addFloatingText(
        W * 0.5,
        H * 0.22,
        `STAGE ${stageNum}: ${cfg.name}`,
        cfg.accentColor
      );
    } else {
      addFloatingText(
        W * 0.5,
        H * 0.22,
        `WAVE ${waveInStage} / ${WAVES_PER_STAGE}`,
        cfg.accentColor
      );
    }
    emitHudSnapshot();
  };

  const spawnBoss = (archetypeOverride?: BossArchetype, isSecretVault = false) => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const cfg = getStageConfig(stageRef.current);
    const archetype = archetypeOverride ?? cfg.bossArchetype;

    if (isSecretVault) {
      keysCollectedRef.current = 0;
    }

    playBossAlertSound();
    cameraShakeRef.current = 3.5;
    createExplosion(W * 0.5, H * 0.2, cfg.accentColor, 40, 2);
    enemyBulletsRef.current = [];
    if (!isSecretVault) {
      enemiesRef.current = [];
    }

    const cycleMult = 1 + (cycleRef.current - 1) * 0.75;
    const stageBossHpTable = [55, 90, 135, 185, 245];
    const stageBaseHp =
      stageBossHpTable[Math.max(0, Math.min(4, stageRef.current - 1))];
    const baseHp = isSecretVault
      ? Math.round((45 + stageRef.current * 20) * cycleMult)
      : Math.round(stageBaseHp * cycleMult);

    const name = isSecretVault ? "VAULT WARDEN" : cfg.bossName;

    bossRef.current = {
      id: `boss-${Date.now()}`,
      archetype,
      name,
      stageId: cfg.id,
      isSecretVault,
      x: W * 0.5,
      y: -70,
      vx: archetype === "sentinel_overseer" ? 2.5 : 2.0,
      vy: 1.0,
      width: isSecretVault ? 120 : 175,
      height: isSecretVault ? 72 : 90,
      health: baseHp,
      maxHealth: baseHp,
      phase: 1,
      shootTimer: 55,
      specialTimer: 160,
      telegraphTimer: 0,
      telegraphAngle: Math.PI * 0.5,
      pulse: 0,
      active: true,
      shieldAngles:
        archetype === "glacial_colossus" ? [0, Math.PI] : undefined,
      orbs:
        archetype === "tri_eye_architect"
          ? [0, 1, 2].map((idx) => ({
              angle: (idx / 3) * Math.PI * 2,
              dist: 105,
              health: Math.round(14 * cycleMult),
              maxHealth: Math.round(14 * cycleMult),
            }))
          : undefined,
    };

    addFloatingText(
      W * 0.5,
      H * 0.28,
      isSecretVault ? "VAULT WARDEN UNLOCKED" : `${name} DETECTED`,
      isSecretVault ? "#fbbf24" : "#ef4444"
    );
    emitHudSnapshot();
  };

  const spawnWaveRef = useRef(spawnWave);
  const spawnBossRef = useRef(spawnBoss);
  useEffect(() => {
    spawnWaveRef.current = spawnWave;
    spawnBossRef.current = spawnBoss;
  });

  // Handle Cycle Ascension / Claim Victory from VictoryModal
  const prevAscendRef = useRef(ascendSignal);
  useEffect(() => {
    if (ascendSignal !== prevAscendRef.current) {
      prevAscendRef.current = ascendSignal;
      cycleRef.current += 1;
      stageRef.current = 1;
      waveInStageRef.current = 1;
      statsRef.current.cycle = cycleRef.current;
      statsRef.current.stage = 1;
      statsRef.current.wave += 1;
      inSanctuaryRef.current = true;
      hazardsRef.current = [];
      enemyBulletsRef.current = [];
      enemiesRef.current = [];
      playStageWarpSound();
      emitHudSnapshot();
      awaitingModalRef.current = true;
      callbacksRef.current.onRequestModuleDraft(5, cycleRef.current - 1, false);
    }
  }, [ascendSignal]);

  const prevClaimRef = useRef(claimVictorySignal);
  useEffect(() => {
    if (claimVictorySignal !== prevClaimRef.current) {
      prevClaimRef.current = claimVictorySignal;
      playerRef.current.alive = false;
      statsRef.current.endTime = Date.now();
      statsRef.current.victory = true;
      statsRef.current.modules = { ...ownedModulesRef.current };
      callbacksRef.current.onGameOver(statsRef.current);
    }
  }, [claimVictorySignal]);

  const debugClearActionRef = useRef<(() => void) | null>(null);
  const prevDebugClearRef = useRef(debugClearSignal);
  useEffect(() => {
    if (debugClearSignal !== prevDebugClearRef.current) {
      prevDebugClearRef.current = debugClearSignal;
      if (
        process.env.NODE_ENV === "development" &&
        typeof window !== "undefined" &&
        (window.location.hostname === "localhost" ||
          window.location.hostname === "127.0.0.1")
      ) {
        debugClearActionRef.current?.();
      }
    }
  }, [debugClearSignal]);

  const triggerBomb = () => {
    if (upgradesRef.current.bombs <= 0 || !playerRef.current.alive) return;
    callbacksRef.current.onUpdateUpgrades({
      ...upgradesRef.current,
      bombs: upgradesRef.current.bombs - 1,
    });

    const isBoss = !!bossRef.current;
    const angle = isBoss ? -Math.PI * 0.5 : playerRef.current.angle;
    const speed = 9.5;

    bombsRef.current.push({
      id: `bomb-${Date.now()}-${Math.random()}`,
      x: playerRef.current.x,
      y: playerRef.current.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      travelDist: 0,
      maxDist: 155,
      pulse: 0,
    });
  };

  const spawnFloatingCollectible = () => {
    if (inSanctuaryRef.current) return;

    const W = window.innerWidth;
    const canSpawnKey = !keySpawnedInWaveRef.current && !bossRef.current;
    let type: "green_gem" | "purple_gem" | "yellow_key" = "green_gem";

    if (canSpawnKey && Math.random() < 0.32) {
      type = "yellow_key";
      keySpawnedInWaveRef.current = true;
    } else {
      type = Math.random() < 0.35 ? "purple_gem" : "green_gem";
    }

    collectiblesRef.current.push({
      id: `col-${Date.now()}-${Math.random()}`,
      x: Math.random() * Math.max(100, W - 160) + 80,
      y: -20,
      vx: (Math.random() - 0.5) * 0.8,
      vy: Math.random() * 0.7 + 0.65,
      type,
      size: type === "yellow_key" ? 14 : type === "purple_gem" ? 12 : 10,
      pulse: Math.random() * Math.PI * 2,
      life: 900,
    });
  };

  useEffect(() => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const stars: StarParticle[] = [];
    for (let i = 0; i < 80; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        speed: Math.random() * 0.7 + 0.3,
        sz: Math.random() * 1.8 + 0.6,
        opacity: Math.random() * 0.6 + 0.2,
      });
    }
    starsRef.current = stars;
    spawnWaveRef.current(1, 1);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      canvas.width = W;
      canvas.height = H;
      if (playerRef.current.x === 0 && playerRef.current.y === 0) {
        playerRef.current.x = W * 0.5;
        playerRef.current.y = H * 0.8;
        mouseRef.current = {
          x: W * 0.5,
          y: H * 0.8,
        };
      } else {
        playerRef.current.x = Math.max(28, Math.min(W - 28, playerRef.current.x));
        playerRef.current.y = Math.max(72, Math.min(H - 28, playerRef.current.y));
        mouseRef.current = {
          x: Math.max(28, Math.min(W - 28, mouseRef.current.x)),
          y: Math.max(72, Math.min(H - 28, mouseRef.current.y)),
        };
      }
      for (const enemy of enemiesRef.current) {
        enemy.x = Math.max(24, Math.min(W - 24, enemy.x));
        enemy.y = Math.max(56, Math.min(H - 60, enemy.y));
      }
      if (bossRef.current) {
        bossRef.current.x = Math.max(60, Math.min(W - 60, bossRef.current.x));
        bossRef.current.y = Math.max(70, Math.min(H * 0.45, bossRef.current.y));
      }
    };
    resize();

    if (statsRef.current.startTime === 0) {
      statsRef.current.startTime = Date.now();
    }
    window.addEventListener("resize", resize);

    const getHeatConfig = () => {
      const cryoStacks = ownedModulesRef.current.cryo_heatsink ?? 0;
      const coolantLv = upgradesRef.current.coolantLevel;
      const maxHeat = 100 + (coolantLv - 1) * 20 + cryoStacks * 20;
      const coolRate =
        25 * (1 + (coolantLv - 1) * 0.25 + cryoStacks * 0.3);
      return { maxHeat, coolRate };
    };

    const addLaser = (
      x: number,
      y: number,
      angle: number,
      speedOverride?: number,
      colorOverride?: string,
      isShrapnel = false
    ) => {
      const overclockStacks = ownedModulesRef.current.overclock_coils ?? 0;
      const ricochetStacks = ownedModulesRef.current.ricochet_prism ?? 0;
      const pierceStacks = ownedModulesRef.current.rail_piercer ?? 0;

      const speed =
        (speedOverride ?? 21) * (isShrapnel ? 1 : 1 + overclockStacks * 0.25);
      lasersRef.current.push({
        id: `laser-${Date.now()}-${Math.random()}`,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: isShrapnel ? 45 : 300,
        color: colorOverride ?? (overclockStacks > 0 ? "#fde047" : "#ffffff"),
        bouncesLeft: isShrapnel ? 0 : ricochetStacks,
        pierceLeft: isShrapnel ? 0 : pierceStacks,
        damage: isShrapnel ? 1 : 1 + overclockStacks,
        hitIds: [],
        isShrapnel,
      });
    };

    const shootLaser = () => {
      const p = playerRef.current;
      if (!p.alive) return;

      const { maxHeat } = getHeatConfig();
      heatRef.current.max = maxHeat;

      if (heatRef.current.overheated && !inSanctuaryRef.current) {
        const now = performance.now();
        if (now - lastOverheatBeepRef.current > 280) {
          lastOverheatBeepRef.current = now;
          playOverheatSound();
          const noseX = p.x + Math.cos(p.angle) * (p.radius + 3);
          const noseY = p.y + Math.sin(p.angle) * (p.radius + 3);
          createExplosion(noseX, noseY, "#ef4444", 4, 0.5);
        }
        return;
      }

      const cos = Math.cos(p.angle);
      const sin = Math.sin(p.angle);
      const perpCos = Math.cos(p.angle + Math.PI * 0.5);
      const perpSin = Math.sin(p.angle + Math.PI * 0.5);

      const noseX = p.x + cos * (p.radius + 3);
      const noseY = p.y + sin * (p.radius + 3);
      const wLevel = upgradesRef.current.weaponLevel;

      if (wLevel === 1) {
        addLaser(noseX, noseY, p.angle);
      } else if (wLevel === 2) {
        addLaser(noseX - perpCos * 6, noseY - perpSin * 6, p.angle);
        addLaser(noseX + perpCos * 6, noseY + perpSin * 6, p.angle);
      } else if (wLevel === 3) {
        addLaser(noseX, noseY, p.angle);
        addLaser(noseX - perpCos * 5, noseY - perpSin * 5, p.angle - 0.28);
        addLaser(noseX + perpCos * 5, noseY + perpSin * 5, p.angle + 0.28);
      } else {
        addLaser(noseX - perpCos * 5, noseY - perpSin * 5, p.angle);
        addLaser(noseX + perpCos * 5, noseY + perpSin * 5, p.angle);
        addLaser(noseX - perpCos * 9, noseY - perpSin * 9, p.angle - 0.38);
        addLaser(noseX + perpCos * 9, noseY + perpSin * 9, p.angle + 0.38);
      }

      particlesRef.current.push({
        x: noseX,
        y: noseY,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        life: 1,
        maxLife: 8,
        sz: 1.8,
        color: "#38bdf8",
      });

      if (!inSanctuaryRef.current) {
        const fLevel = upgradesRef.current.fireRateLevel;
        const basePerShot = fLevel === 1 ? 11 : fLevel === 2 ? 8.5 : 6.8;
        const weaponFactor = 1 + (wLevel - 1) * 0.12;
        const overclockStacks = ownedModulesRef.current.overclock_coils ?? 0;
        const heatAdded =
          basePerShot * weaponFactor * (1 + overclockStacks * 0.15);

        heatRef.current.current = Math.min(
          maxHeat,
          heatRef.current.current + heatAdded
        );

        if (heatRef.current.current >= maxHeat) {
          heatRef.current.current = maxHeat;
          heatRef.current.overheated = true;
          playOverheatSound();
          notifyMusicImpact();
          createExplosion(noseX, noseY, "#ef4444", 12, 0.9);
          addFloatingText(p.x, p.y - 26, "OVERHEAT!", "#ef4444");

          const ventStacks = ownedModulesRef.current.thermal_venting ?? 0;
          if (ventStacks > 0) {
            const clearR = 140 + ventStacks * 55;
            shockwavesRef.current.push({
              id: `vent-${Date.now()}`,
              x: p.x,
              y: p.y,
              radius: 12,
              maxRadius: clearR,
              life: 1,
              color: "#22d3ee",
            });
            enemyBulletsRef.current = enemyBulletsRef.current.filter(
              (b) => Math.hypot(b.x - p.x, b.y - p.y) > clearR
            );
          }
        }
      }

      justShotRef.current = true;
      playLaserSound();
      statsRef.current.shotsFired++;
    };

    const detonateMine = (mine: ArenaHazard) => {
      playMineExplosionSound();
      cameraShakeRef.current = Math.max(cameraShakeRef.current, 2.2);
      createExplosion(mine.x, mine.y, "#fb923c", 32, 1.8);
      shockwavesRef.current.push({
        id: `mine-sw-${Date.now()}-${Math.random()}`,
        x: mine.x,
        y: mine.y,
        radius: 10,
        maxRadius: 135,
        life: 1,
        color: "#fb923c",
      });

      const blastR = 140;
      for (const e of enemiesRef.current) {
        if (Math.hypot(e.x - mine.x, e.y - mine.y) < blastR) {
          e.health -= 8;
          createExplosion(e.x, e.y, "#f97316", 8, 1);
        }
      }

      if (
        bossRef.current &&
        Math.hypot(bossRef.current.x - mine.x, bossRef.current.y - mine.y) <
          blastR + 55
      ) {
        bossRef.current.health = Math.max(0, bossRef.current.health - 12);
        addFloatingText(
          bossRef.current.x,
          bossRef.current.y - 16,
          "-12 BLAST",
          "#fb923c"
        );
      }
    };

    const handleEnemyKilled = (enemy: Enemy) => {
      const killScore = 100 * (stageRef.current * 2 + waveInStageRef.current);
      statsRef.current.kills++;
      statsRef.current.score += killScore;
      playExplosionSound();
      notifyMusicKill();
      createExplosion(enemy.x, enemy.y, enemy.strokeColor, 18, 1.2);

      // Splitter divides into 2 mini-splitters
      if (enemy.kind === "splitter") {
        for (let k = -1; k <= 1; k += 2) {
          const child = createEnemy(
            "mini_splitter",
            enemy.x + k * 14,
            enemy.y,
            1.35,
            0
          );
          child.vx = k * 2.2;
          child.vy = -1.2;
          enemiesRef.current.push(child);
        }
      }

      // Chain Ignition module
      const chainStacks = ownedModulesRef.current.chain_ignition ?? 0;
      if (chainStacks > 0 && enemy.kind !== "mini_splitter") {
        const shardCount = 3 * chainStacks;
        for (let s = 0; s < shardCount; s++) {
          const a = (s / shardCount) * Math.PI * 2 + Math.random() * 0.3;
          addLaser(enemy.x, enemy.y, a, 14, "#fb923c", true);
        }
      }

      // Siphon Capacitor module
      const siphonStacks = ownedModulesRef.current.siphon_capacitor ?? 0;
      if (siphonStacks > 0) {
        siphonKillCounterRef.current += 1;
        const threshold = Math.max(6, 14 - siphonStacks * 2);
        if (siphonKillCounterRef.current >= threshold) {
          siphonKillCounterRef.current = 0;
          playerRef.current.shields += 1;
          addFloatingText(playerRef.current.x, playerRef.current.y - 24, "+1 SIPHON SHIELD", "#34d399");
        }
      }

      if (Math.random() < 0.14) {
        const dropTypes: ("shield" | "spread" | "bomb")[] = [
          "shield",
          "spread",
          "bomb",
        ];
        dropsRef.current.push({
          id: `drop-${Date.now()}-${Math.random()}`,
          x: enemy.x,
          y: enemy.y,
          vy: 1.25,
          type: dropTypes[Math.floor(Math.random() * dropTypes.length)],
          life: 420,
        });
      }

      scoreSinceLastShieldRef.current += killScore;
      const shieldCost = 1400 * stageRef.current;
      if (scoreSinceLastShieldRef.current >= shieldCost) {
        scoreSinceLastShieldRef.current -= shieldCost;
        playerRef.current.shields += 1;
        playWaveClearSound();
        createExplosion(playerRef.current.x, playerRef.current.y, "#38bdf8", 16, 1.2);
      }

      emitHudSnapshot();
    };

    const handleBossDefeated = (b: BossEnemy) => {
      playBossDefeatSound();
      cameraShakeRef.current = 4.2;
      createExplosion(b.x, b.y, "#ef4444", 65, 2.5);

      const bigScore =
        (b.isSecretVault ? 3500 : 5000 + stageRef.current * 1800) *
        cycleRef.current;
      statsRef.current.score += bigScore;
      statsRef.current.kills += 10;
      statsRef.current.bossesDefeated += 1;
      addFloatingText(b.x, b.y, `+${bigScore} PTS`, "#fbbf24");

      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * Math.PI * 2;
        collectiblesRef.current.push({
          id: `boss-col-${Date.now()}-${i}`,
          x: b.x + Math.cos(angle) * 35,
          y: b.y + Math.sin(angle) * 35,
          vx: Math.cos(angle) * 2.2,
          vy: Math.sin(angle) * 2.2,
          type: i % 2 === 0 ? "purple_gem" : "green_gem",
          size: 12,
          pulse: 0,
          life: 1200,
        });
      }

      bossRef.current = null;
      enemyBulletsRef.current = [];

      if (b.isSecretVault) {
        emitHudSnapshot();
        awaitingModalRef.current = true;
        callbacksRef.current.onRequestModuleDraft(
          stageRef.current,
          cycleRef.current,
          true
        );
        return;
      }

      if (stageRef.current >= 5) {
        emitHudSnapshot();
        awaitingModalRef.current = true;
        callbacksRef.current.onRequestVictoryChoice(
          cycleRef.current,
          statsRef.current.score,
          statsRef.current.kills
        );
        return;
      }

      // Transition to Sanctuary (Module Draft + Armory Pads)
      const clearedStage = stageRef.current;
      stageRef.current += 1;
      waveInStageRef.current = 1;
      statsRef.current.stage = stageRef.current;
      statsRef.current.wave += 1;
      inSanctuaryRef.current = true;
      hazardsRef.current = [];
      enemiesRef.current = [];
      playerRef.current.shields += 1;

      emitHudSnapshot();
      awaitingModalRef.current = true;
      callbacksRef.current.onRequestModuleDraft(
        clearedStage,
        cycleRef.current,
        false
      );
    };

    debugClearActionRef.current = () => {
      if (!playerRef.current.alive) return;
      statsRef.current.score += 2500;
      enemyBulletsRef.current = [];
      if (bossRef.current) {
        handleBossDefeated(bossRef.current);
        return;
      }
      if (enemiesRef.current.length > 0) {
        const currentEnemies = [...enemiesRef.current];
        enemiesRef.current = [];
        for (const e of currentEnemies) {
          statsRef.current.kills += 1;
          createExplosion(e.x, e.y, e.strokeColor, 10, 1);
        }
        playExplosionSound();
      }
      emitHudSnapshot();
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isPausedRef.current) {
        mouseRef.current = { x: e.clientX, y: e.clientY };
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      startMusic();
      if (isPausedRef.current || !playerRef.current.alive) return;
      if (e.button === 0) {
        isMouseDownRef.current = true;
        if (upgradesRef.current.fireRateLevel === 1) {
          const now = performance.now();
          if (now - lastShotRef.current > 115) {
            shootLaser();
            lastShotRef.current = now;
          }
        }
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) isMouseDownRef.current = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      startMusic();
      if (e.key === "Escape") {
        callbacksRef.current.onReset();
        return;
      }
      if ((e.key === "b" || e.key === "B") && !isPausedRef.current) {
        e.preventDefault();
        triggerBomb();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      startMusic();
      if (isPausedRef.current || !playerRef.current.alive) return;
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        mouseRef.current = { x: touch.clientX, y: touch.clientY };
        isMouseDownRef.current = true;
        if (upgradesRef.current.fireRateLevel === 1) {
          const now = performance.now();
          if (now - lastShotRef.current > 115) {
            shootLaser();
            lastShotRef.current = now;
          }
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (isPausedRef.current) return;
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        mouseRef.current = { x: touch.clientX, y: touch.clientY };
      }
    };

    const onTouchEnd = () => {
      isMouseDownRef.current = false;
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);

    const TARGET_FPS = 60;
    const FRAME_DURATION = 1000 / TARGET_FPS;
    let lastFrameTime = 0;

    const loop = (timestamp: number) => {
      rafRef.current = requestAnimationFrame(loop);

      if (typeof document !== "undefined" && document.hidden) return;
      if (lastFrameTime === 0) lastFrameTime = timestamp;

      const elapsed = timestamp - lastFrameTime;
      if (elapsed < FRAME_DURATION - 1.5) return;

      if (elapsed > 500) {
        lastFrameTime = timestamp;
      } else {
        lastFrameTime = timestamp - (elapsed % FRAME_DURATION);
      }

      if (isPausedRef.current) {
        isMouseDownRef.current = false;
        updateMusicState({
          stage: stageRef.current,
          isBoss: !!bossRef.current,
          inSanctuary: inSanctuaryRef.current,
          isPaused: true,
          enemyCount: enemiesRef.current.length,
        });
        return;
      }

      const dtSec = 1 / 60;
      const W = canvas.width;
      const H = canvas.height;
      const stageCfg = getStageConfig(stageRef.current);
      const isBossActive = !!bossRef.current;
      const isSanctuary = inSanctuaryRef.current && !isBossActive;

      updateMusicState({
        stage: stageRef.current,
        isBoss: isBossActive,
        inSanctuary: isSanctuary,
        isPaused: false,
        enemyCount: enemiesRef.current.length,
      });

      // Leaky-bucket continuous cooling every frame
      const { maxHeat, coolRate } = getHeatConfig();
      heatRef.current.max = maxHeat;
      const effectiveCool = isSanctuary ? coolRate * 4 : coolRate;
      if (heatRef.current.current > 0) {
        heatRef.current.current = Math.max(
          0,
          heatRef.current.current - effectiveCool * dtSec
        );
      }
      if (
        heatRef.current.overheated &&
        heatRef.current.current <= maxHeat * UNLOCK_HEAT_RATIO
      ) {
        heatRef.current.overheated = false;
        playVentReadySound();
        if (playerRef.current.alive) {
          addFloatingText(
            playerRef.current.x,
            playerRef.current.y - 24,
            "WEAPONS READY",
            "#fde047"
          );
        }
      }
      callbacksRef.current.onHeatUpdate(
        heatRef.current.current / maxHeat,
        heatRef.current.overheated
      );

      ctx.save();
      if (cameraShakeRef.current > 0) {
        const sx = (Math.random() - 0.5) * cameraShakeRef.current * 4;
        const sy = (Math.random() - 0.5) * cameraShakeRef.current * 4;
        ctx.translate(sx, sy);
        cameraShakeRef.current = Math.max(0, cameraShakeRef.current - 0.08);
      }

      drawStageBackdrop(ctx, W, H, stageCfg, timestamp * 0.001);

      const starSpeedMult =
        1 + (stageRef.current - 1) * 0.14 + (waveInStageRef.current - 1) * 0.08;
      for (const star of starsRef.current) {
        star.y += star.speed * starSpeedMult;
        star.x += stageCfg.driftWindX * star.speed;
        if (star.y > H) {
          star.y = 0;
          star.x = Math.random() * W;
        }
        if (star.x > W) star.x = 0;
        if (star.x < 0) star.x = W;
        ctx.fillStyle = stageCfg.starTint;
        ctx.globalAlpha = star.opacity;
        ctx.fillRect(star.x, star.y, star.sz, star.sz);
      }
      ctx.globalAlpha = 1;

      if (isSanctuary) {
        collectiblesRef.current = [];
        dropsRef.current = [];
      } else if (timestamp - lastCollectibleSpawnRef.current > 6200) {
        lastCollectibleSpawnRef.current = timestamp;
        if (collectiblesRef.current.length < 5) {
          spawnFloatingCollectible();
        }
      }

      const player = playerRef.current;
      if (!player.alive) {
        canvas.style.cursor = "default";
        canvas.style.pointerEvents = "none";
        ctx.restore();
        return;
      }

      const mouse = mouseRef.current;
      player.x += (mouse.x - player.x) * 0.18;
      player.y += (mouse.y - player.y) * 0.18;

      if (isBossActive) {
        player.angle = -Math.PI * 0.5;
      } else {
        player.angle = Math.atan2(H * 0.5 - player.y, W * 0.5 - player.x);
      }

      if (player.invulnerableTime > 0) {
        player.invulnerableTime--;
      }

      const canHoldToShoot = upgradesRef.current.fireRateLevel > 1;
      const fireDelay = upgradesRef.current.fireRateLevel === 2 ? 110 : 75;
      const isAutoFiring =
        canHoldToShoot &&
        isMouseDownRef.current &&
        timestamp - lastShotRef.current > fireDelay;

      if (isAutoFiring) {
        shootLaser();
        lastShotRef.current = timestamp;
      }

      // Sanctuary Armory Pads (hidden while ModuleDraft/Victory overlay is pending)
      if (isSanctuary && !awaitingModalRef.current) {
        const getWeaponCost = () => {
          const lv = upgradesRef.current.weaponLevel;
          if (lv === 1) return 2200;
          if (lv === 2) return 5500;
          if (lv === 3) return 12500;
          return 0;
        };
        const getFireRateCost = () => {
          const lv = upgradesRef.current.fireRateLevel;
          if (lv === 1) return 1800;
          if (lv === 2) return 5000;
          return 0;
        };
        const getCoolantCost = () => {
          const lv = upgradesRef.current.coolantLevel;
          if (lv === 1) return 1600;
          if (lv === 2) return 4200;
          return 0;
        };

        const padRadius = Math.min(46, Math.max(34, W * 0.055));
        const shopPads: ShopPad[] = [
          {
            id: "pad-weapon",
            x: W * 0.16,
            y: H * 0.62,
            radius: padRadius,
            type: "weapon",
            title: "CANNONS",
            cost: getWeaponCost(),
            color: "#38bdf8",
          },
          {
            id: "pad-firerate",
            x: W * 0.33,
            y: H * 0.62,
            radius: padRadius,
            type: "fireRate",
            title:
              upgradesRef.current.fireRateLevel === 1
                ? "AUTO-FIRE"
                : "RAPID FIRE",
            cost: getFireRateCost(),
            color: "#fbbf24",
          },
          {
            id: "pad-coolant",
            x: W * 0.5,
            y: H * 0.62,
            radius: padRadius,
            type: "coolant",
            title: "COOLANT RIG",
            cost: getCoolantCost(),
            color: "#f97316",
          },
          {
            id: "pad-shield",
            x: W * 0.67,
            y: H * 0.62,
            radius: padRadius,
            type: "shield",
            title: "SHIELD +1",
            cost: 1800,
            color: "#34d399",
          },
          {
            id: "pad-bomb",
            x: W * 0.84,
            y: H * 0.62,
            radius: padRadius,
            type: "bomb",
            title: "EMP BOMB",
            cost: 2200,
            color: "#e879f9",
          },
          {
            id: "pad-warp",
            x: W * 0.5,
            y: H * 0.28,
            radius: 62,
            type: "warp",
            title: `WARP: ${stageCfg.name}`,
            cost: 0,
            color: stageCfg.accentColor,
          },
        ];

        ctx.save();
        ctx.font = "bold 12px monospace";
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.textAlign = "center";
        ctx.fillText(
          `SANCTUARY DOCK • CYCLE ${cycleRef.current} • PREPARE FOR STAGE ${stageRef.current}`,
          W * 0.5,
          H * 0.14
        );
        ctx.restore();

        for (const pad of shopPads) {
          const pdist = Math.hypot(player.x - pad.x, player.y - pad.y);
          const isOverPad = pdist < pad.radius + player.radius + 6;
          let subText = "";

          if (pad.type === "weapon") {
            subText =
              upgradesRef.current.weaponLevel >= 4
                ? "MAXED"
                : `Lv.${upgradesRef.current.weaponLevel} -> ${
                    upgradesRef.current.weaponLevel + 1
                  }`;
          } else if (pad.type === "fireRate") {
            subText =
              upgradesRef.current.fireRateLevel >= 3
                ? "MAXED"
                : upgradesRef.current.fireRateLevel === 1
                ? "Hold to Shoot"
                : `Lv.${upgradesRef.current.fireRateLevel} -> ${
                    upgradesRef.current.fireRateLevel + 1
                  }`;
          } else if (pad.type === "coolant") {
            subText =
              upgradesRef.current.coolantLevel >= 3
                ? "MAXED"
                : `Lv.${upgradesRef.current.coolantLevel} -> ${
                    upgradesRef.current.coolantLevel + 1
                  }`;
          } else if (pad.type === "shield") {
            subText = `Current: ${player.shields}`;
          } else if (pad.type === "bomb") {
            subText = `Stock: ${upgradesRef.current.bombs}`;
          } else {
            subText = `Stage ${stageRef.current} Wave 1`;
          }

          const canAfford =
            pad.cost === 0 || statsRef.current.score >= pad.cost;
          drawShopPad(ctx, pad, isOverPad, subText, canAfford);

          if (
            isOverPad &&
            (justShotRef.current || isAutoFiring) &&
            timestamp - lastShopBuyTimeRef.current > 350
          ) {
            lastShopBuyTimeRef.current = timestamp;

            if (pad.type === "warp") {
              inSanctuaryRef.current = false;
              keySpawnedInWaveRef.current = false;
              playStageWarpSound();
              cameraShakeRef.current = 2.0;
              createExplosion(pad.x, pad.y, stageCfg.accentColor, 35, 2);
              spawnWaveRef.current(stageRef.current, waveInStageRef.current);
              emitHudSnapshot();
            } else if (pad.cost > 0 && statsRef.current.score >= pad.cost) {
              statsRef.current.score -= pad.cost;
              playShopBuySound();
              createExplosion(pad.x, pad.y, pad.color, 24, 1.5);
              addFloatingText(pad.x, pad.y - 30, "UPGRADED!", "#34d399");

              if (pad.type === "weapon") {
                callbacksRef.current.onUpdateUpgrades({
                  ...upgradesRef.current,
                  weaponLevel: Math.min(
                    4,
                    upgradesRef.current.weaponLevel + 1
                  ),
                });
              } else if (pad.type === "fireRate") {
                callbacksRef.current.onUpdateUpgrades({
                  ...upgradesRef.current,
                  fireRateLevel: Math.min(
                    3,
                    upgradesRef.current.fireRateLevel + 1
                  ),
                });
              } else if (pad.type === "coolant") {
                callbacksRef.current.onUpdateUpgrades({
                  ...upgradesRef.current,
                  coolantLevel: Math.min(
                    3,
                    upgradesRef.current.coolantLevel + 1
                  ),
                });
              } else if (pad.type === "shield") {
                player.shields += 1;
              } else if (pad.type === "bomb") {
                callbacksRef.current.onUpdateUpgrades({
                  ...upgradesRef.current,
                  bombs: upgradesRef.current.bombs + 1,
                });
              }
              emitHudSnapshot();
            } else if (pad.cost > 0 && statsRef.current.score < pad.cost) {
              addFloatingText(
                pad.x,
                pad.y - 30,
                `NEED ${pad.cost} PTS`,
                "#f87171"
              );
            }
          }
        }
      }

      // Update & draw Arena Hazards
      if (!isSanctuary) {
        hazardsRef.current = hazardsRef.current.filter((h) => {
          h.pulse += 0.08;
          h.angle += h.type === "gravity_well" ? 0.03 : 0.012;
          h.x += h.vx + stageCfg.driftWindX * 0.25;
          h.y += h.vy;

          if (h.x < 40 || h.x > W - 40) h.vx *= -1;
          if (h.y < 60 || h.y > H * 0.72) h.vy *= -1;

          if (h.type === "sentry_node") {
            h.chargeTimer--;
            if (h.chargeTimer === 35) {
              h.targetAngle = Math.atan2(player.y - h.y, player.x - h.x);
              h.firingTelegraph = 35;
            }
            if (h.firingTelegraph > 0) {
              h.firingTelegraph--;
              if (h.firingTelegraph === 0) {
                const spd = 7.8;
                enemyBulletsRef.current.push({
                  id: `sb-${Date.now()}-${Math.random()}`,
                  x: h.x,
                  y: h.y,
                  vx: Math.cos(h.targetAngle) * spd,
                  vy: Math.sin(h.targetAngle) * spd,
                  color: "#fb7185",
                  radius: 4,
                });
                h.chargeTimer = 175;
              }
            }
          }

          if (h.type === "gravity_well") {
            for (const b of enemyBulletsRef.current) {
              const dx = h.x - b.x;
              const dy = h.y - b.y;
              const d = Math.hypot(dx, dy);
              if (d > 24 && d < 220) {
                const pull = 0.065 * (1 - d / 220);
                b.vx += (dx / d) * pull;
                b.vy += (dy / d) * pull;
              }
            }
          }

          // Volatile mine contact with player
          if (
            h.type === "volatile_mine" &&
            player.alive &&
            player.invulnerableTime <= 0 &&
            Math.hypot(player.x - h.x, player.y - h.y) <
              player.radius + h.radius
          ) {
            detonateMine(h);
            player.shields -= 1;
            if (player.shields <= 0) {
              player.alive = false;
              statsRef.current.endTime = Date.now();
              statsRef.current.modules = { ...ownedModulesRef.current };
              playGameOverSound();
              callbacksRef.current.onGameOver(statsRef.current);
            } else {
              player.invulnerableTime = 65;
              playPlayerHitSound();
              emitHudSnapshot();
            }
            return false;
          }

          drawHazard(ctx, h);
          return h.health > 0;
        });
      }

      // EMP Bombs
      bombsRef.current = bombsRef.current.filter((b) => {
        b.x += b.vx;
        b.y += b.vy;
        b.travelDist += Math.hypot(b.vx, b.vy);
        b.pulse += 0.35;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.strokeStyle = "#38bdf8";
        ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.restore();

        if (b.travelDist >= b.maxDist) {
          playEmpSound();
          cameraShakeRef.current = 1.8;

          shockwavesRef.current.push({
            id: `sw-${Date.now()}-${Math.random()}`,
            x: b.x,
            y: b.y,
            radius: 8,
            maxRadius: 110,
            life: 1,
            color: "#38bdf8",
          });

          enemyBulletsRef.current = [];
          if (bossRef.current) {
            bossRef.current.health = Math.max(0, bossRef.current.health - 28);
            addFloatingText(
              bossRef.current.x,
              bossRef.current.y - 20,
              "-28 HP",
              "#f87171"
            );
            if (bossRef.current.health <= 0) {
              handleBossDefeated(bossRef.current);
            }
          }

          for (const enemy of enemiesRef.current) {
            enemy.health -= 3;
            createExplosion(enemy.x, enemy.y, "#ffffff", 6, 0.8);
            if (enemy.health <= 0) {
              handleEnemyKilled(enemy);
            }
          }
          enemiesRef.current = enemiesRef.current.filter((e) => e.health > 0);
          return false;
        }
        return true;
      });

      shockwavesRef.current = shockwavesRef.current.filter((sw) => {
        sw.radius += (sw.maxRadius - sw.radius) * 0.22;
        sw.life -= 0.075;
        if (sw.life <= 0) return false;

        ctx.save();
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color ?? "#38bdf8";
        ctx.globalAlpha = Math.max(0, sw.life);
        ctx.lineWidth = 2 * sw.life;
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // Boss simulation
      if (bossRef.current) {
        const boss = bossRef.current;
        boss.pulse += 1;
        boss.x += boss.vx;
        boss.y += boss.vy;

        if (boss.x < 115 || boss.x > W - 115) boss.vx *= -1;
        const maxBossY = Math.min(H * 0.34, 250);
        if (boss.y > maxBossY) {
          boss.y = maxBossY;
          boss.vy = -Math.abs(boss.vy);
        } else if (boss.y < 88) {
          boss.y = 88;
          boss.vy = Math.abs(boss.vy);
        }

        const hpRatio = boss.health / boss.maxHealth;
        if (boss.archetype === "tri_eye_architect") {
          if (hpRatio <= 0.66 && boss.phase === 1) {
            boss.phase = 2;
            playBossPhaseSound();
            cameraShakeRef.current = 2.5;
            addFloatingText(boss.x, boss.y - 35, "PHASE II", "#c084fc");
          } else if (hpRatio <= 0.33 && boss.phase === 2) {
            boss.phase = 3;
            playBossPhaseSound();
            cameraShakeRef.current = 3.2;
            addFloatingText(boss.x, boss.y - 35, "FINAL PHASE", "#f43f5e");
          }
        } else if (hpRatio <= 0.5 && boss.phase === 1) {
          boss.phase = 2;
          playBossPhaseSound();
          cameraShakeRef.current = 2.2;
          boss.vx *= 1.25;
          addFloatingText(boss.x, boss.y - 35, "OVERDRIVE", "#ef4444");
        }

        if (boss.shieldAngles) {
          boss.shieldAngles = boss.shieldAngles.map((a) => a + 0.022 * boss.phase);
        }
        if (boss.orbs) {
          for (const orb of boss.orbs) {
            orb.angle += 0.024 * boss.phase;
          }
        }

        // Boss primary attacks
        boss.shootTimer--;
        if (boss.shootTimer <= 0) {
          const baseCd = boss.phase === 3 ? 34 : boss.phase === 2 ? 42 : 55;
          boss.shootTimer = baseCd;
          const bSpeed = 4.6 + boss.phase * 0.5 + stageRef.current * 0.2;

          if (boss.archetype === "pyre_weaver") {
            const spokes = boss.phase >= 2 ? 10 : 7;
            for (let i = 0; i < spokes; i++) {
              const a = (i / spokes) * Math.PI * 2 + boss.pulse * 0.02;
              enemyBulletsRef.current.push({
                id: `bb-${Date.now()}-${i}-${Math.random()}`,
                x: boss.x,
                y: boss.y,
                vx: Math.cos(a) * bSpeed * 0.85,
                vy: Math.sin(a) * bSpeed * 0.85,
                color: "#fb923c",
              });
            }
          } else if (boss.archetype === "tri_eye_architect") {
            const spokes = boss.phase === 3 ? 12 : boss.phase === 2 ? 9 : 6;
            for (let i = 0; i < spokes; i++) {
              const a = (i / spokes) * Math.PI * 2 + boss.pulse * 0.03;
              enemyBulletsRef.current.push({
                id: `bb-${Date.now()}-${i}-${Math.random()}`,
                x: boss.x,
                y: boss.y,
                vx: Math.cos(a) * bSpeed * 0.9,
                vy: Math.sin(a) * bSpeed * 0.9,
                color: boss.phase === 3 ? "#f43f5e" : "#c084fc",
              });
            }
          } else {
            const spread =
              boss.phase >= 2 ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.35, 0, 0.35];
            for (const sa of spread) {
              enemyBulletsRef.current.push({
                id: `bb-${Date.now()}-${Math.random()}`,
                x: boss.x + sa * 60,
                y: boss.y + 35,
                vx: Math.sin(sa) * bSpeed,
                vy: Math.cos(sa) * bSpeed,
                color:
                  boss.archetype === "glacial_colossus"
                    ? "#67e8f9"
                    : boss.archetype === "vault_warden"
                    ? "#fbbf24"
                    : "#ef4444",
              });
            }
          }
        }

        // Boss special abilities (telegraphs, mines, escort summons)
        boss.specialTimer--;
        if (boss.specialTimer <= 0) {
          boss.specialTimer = boss.phase >= 2 ? 150 : 210;
          if (boss.archetype === "pyre_weaver" && hazardsRef.current.length < 5) {
            hazardsRef.current.push({
              id: `bmine-${Date.now()}`,
              type: "volatile_mine",
              x: Math.max(80, Math.min(W - 80, boss.x + (Math.random() - 0.5) * 180)),
              y: boss.y + 55,
              vx: (Math.random() - 0.5) * 0.7,
              vy: 0.45,
              radius: 16,
              health: 2,
              maxHealth: 2,
              pulse: 0,
              angle: 0,
              chargeTimer: 0,
              targetAngle: 0,
              firingTelegraph: 0,
            });
          } else if (
            boss.archetype === "aegis_dreadnought" &&
            enemiesRef.current.length < 4
          ) {
            enemiesRef.current.push(
              createEnemy("scout", boss.x - 75, boss.y + 40, 1.3, 0),
              createEnemy("scout", boss.x + 75, boss.y + 40, 1.3, 0)
            );
          } else if (
            boss.archetype === "glacial_colossus" ||
            boss.archetype === "tri_eye_architect"
          ) {
            boss.telegraphAngle = Math.atan2(
              player.y - (boss.y + 20),
              player.x - boss.x
            );
            boss.telegraphTimer = 42;
          }
        }

        if (boss.telegraphTimer > 0) {
          boss.telegraphTimer--;
          if (boss.telegraphTimer === 0) {
            const volley = 5;
            for (let k = 0; k < volley; k++) {
              const spd = 7.5 + k * 0.8;
              enemyBulletsRef.current.push({
                id: `bbeam-${Date.now()}-${k}`,
                x: boss.x,
                y: boss.y + 20,
                vx: Math.cos(boss.telegraphAngle) * spd,
                vy: Math.sin(boss.telegraphAngle) * spd,
                color:
                  boss.archetype === "glacial_colossus"
                    ? "#67e8f9"
                    : "#f43f5e",
                radius: 4.5,
              });
            }
          }
        }

        drawBoss(ctx, boss, W);
      }

      // Check wave clear -> advance wave or summon stage boss
      if (!isSanctuary && !bossRef.current && enemiesRef.current.length === 0) {
        playWaveClearSound();
        if (waveInStageRef.current < WAVES_PER_STAGE) {
          waveInStageRef.current += 1;
          statsRef.current.wave += 1;
          spawnWaveRef.current(stageRef.current, waveInStageRef.current);
        } else {
          statsRef.current.wave += 1;
          spawnBossRef.current();
        }
      }

      // Player Ship Render
      const isBlinking =
        player.invulnerableTime > 0 &&
        Math.floor(player.invulnerableTime / 4) % 2 === 0;
      if (!isBlinking) {
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(player.angle);

        ctx.strokeStyle = heatRef.current.overheated ? "#f87171" : "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(player.radius * 1.3, 0);
        ctx.lineTo(-player.radius, -player.radius * 0.7);
        ctx.lineTo(-player.radius * 0.4, 0);
        ctx.lineTo(-player.radius, player.radius * 0.7);
        ctx.closePath();
        ctx.stroke();

        if (isMouseDownRef.current || Math.random() > 0.4) {
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-player.radius * 0.4, 0);
          ctx.lineTo(-player.radius * 1.1 - Math.random() * 3, 0);
          ctx.stroke();
        }

        if (player.shields > 0) {
          const isDanger = player.shields <= 1;
          ctx.strokeStyle = isDanger
            ? "rgba(239, 68, 68, 0.55)"
            : "rgba(56, 189, 248, 0.45)";
          ctx.lineWidth = player.shields > 3 ? 1.5 : 1;
          ctx.beginPath();
          ctx.arc(0, 0, player.radius * 1.35, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Player Lasers & Collision
      lasersRef.current = lasersRef.current.filter((laser) => {
        laser.x += laser.vx;
        laser.y += laser.vy;
        laser.life += 1;
        if (laser.life > laser.maxLife) return false;

        if (laser.x < 0 || laser.x > W) {
          if (laser.bouncesLeft > 0) {
            laser.vx *= -1;
            laser.x = Math.max(1, Math.min(W - 1, laser.x));
            laser.bouncesLeft--;
          } else if (laser.x < -40 || laser.x > W + 40) {
            return false;
          }
        }
        if (laser.y < 0 || laser.y > H) {
          if (laser.bouncesLeft > 0) {
            laser.vy *= -1;
            laser.y = Math.max(1, Math.min(H - 1, laser.y));
            laser.bouncesLeft--;
          } else if (laser.y < -40 || laser.y > H + 40) {
            return false;
          }
        }

        ctx.strokeStyle = laser.color;
        ctx.lineWidth = laser.isShrapnel ? 1.5 : 2;
        ctx.beginPath();
        ctx.moveTo(laser.x, laser.y);
        ctx.lineTo(laser.x - laser.vx * 0.5, laser.y - laser.vy * 0.5);
        ctx.stroke();

        // Check Hazard collision
        for (const h of hazardsRef.current) {
          if (h.type === "gravity_well") continue;
          if (Math.hypot(h.x - laser.x, h.y - laser.y) < h.radius + 5) {
            h.health -= laser.damage;
            createExplosion(laser.x, laser.y, "#fbbf24", 4, 0.6);
            if (h.health <= 0) {
              if (h.type === "volatile_mine") {
                detonateMine(h);
              } else if (h.type === "cryo_crystal") {
                playExplosionSound();
                createExplosion(h.x, h.y, "#67e8f9", 18, 1.4);
                for (let s = 0; s < 4; s++) {
                  const sa = (s / 4) * Math.PI * 2 + Math.random() * 0.4;
                  addLaser(h.x, h.y, sa, 15, "#67e8f9", true);
                }
              } else if (h.type === "asteroid") {
                playExplosionSound();
                createExplosion(h.x, h.y, "#94a3b8", 14, 1.1);
                collectiblesRef.current.push({
                  id: `ast-gem-${Date.now()}-${Math.random()}`,
                  x: h.x,
                  y: h.y,
                  vx: 0,
                  vy: 0.9,
                  type: Math.random() < 0.3 ? "purple_gem" : "green_gem",
                  size: 10,
                  pulse: 0,
                  life: 700,
                });
              } else {
                playExplosionSound();
                createExplosion(h.x, h.y, "#fb7185", 16, 1.2);
              }
            }
            return false;
          }
        }

        // Check Boss collision
        if (bossRef.current) {
          const b = bossRef.current;

          // Tri-Eye Architect orbiting shield orbs
          if (b.orbs) {
            for (const orb of b.orbs) {
              if (orb.health <= 0) continue;
              const ox = b.x + Math.cos(orb.angle) * orb.dist;
              const oy = b.y + Math.sin(orb.angle) * orb.dist;
              if (Math.hypot(laser.x - ox, laser.y - oy) < 16) {
                orb.health -= laser.damage;
                statsRef.current.shotsHit++;
                playBossHitSound();
                createExplosion(laser.x, laser.y, "#f0abfc", 5, 0.9);
                if (orb.health <= 0) {
                  createExplosion(ox, oy, "#e879f9", 20, 1.5);
                }
                return false;
              }
            }
          }

          if (
            Math.abs(laser.x - b.x) < b.width * 0.48 &&
            Math.abs(laser.y - b.y) < b.height * 0.45
          ) {
            // Check Glacial Colossus rotating prism shields
            if (b.shieldAngles) {
              const hitAngle = Math.atan2(laser.y - b.y, laser.x - b.x);
              const blocked = b.shieldAngles.some((sa) => {
                const diff = Math.atan2(
                  Math.sin(hitAngle - sa),
                  Math.cos(hitAngle - sa)
                );
                return Math.abs(diff) < 0.42;
              });
              if (blocked) {
                createExplosion(laser.x, laser.y, "#a5f3fc", 4, 0.7);
                return false;
              }
            }

            b.health -= laser.damage;
            statsRef.current.shotsHit++;
            playBossHitSound();
            createExplosion(laser.x, laser.y, "#ef4444", 4, 0.8);

            if (b.health <= 0) {
              handleBossDefeated(b);
            }
            return false;
          }
        }

        // Check Enemy collision
        for (const enemy of enemiesRef.current) {
          if (laser.hitIds?.includes(enemy.id)) continue;
          if (Math.hypot(enemy.x - laser.x, enemy.y - laser.y) < enemy.size + 6) {
            enemy.health -= laser.damage;
            statsRef.current.shotsHit++;
            laser.hitIds?.push(enemy.id);

            if (enemy.health <= 0) {
              handleEnemyKilled(enemy);
            } else {
              playEnemyHitSound();
              createExplosion(enemy.x, enemy.y, "#93c5fd", 5, 0.6);
            }

            if (laser.pierceLeft > 0) {
              laser.pierceLeft--;
              return true;
            }
            return false;
          }
        }
        return true;
      });

      enemiesRef.current = enemiesRef.current.filter((e) => e.health > 0);
      hazardsRef.current = hazardsRef.current.filter((h) => h.health > 0);

      // Collectibles & Magnet Tractor
      const magStacks = ownedModulesRef.current.magnetic_tractor ?? 0;
      const magRadius = magStacks > 0 ? 175 * magStacks : 0;

      collectiblesRef.current = collectiblesRef.current.filter((item) => {
        if (magRadius > 0) {
          const mdx = player.x - item.x;
          const mdy = player.y - item.y;
          const mdist = Math.hypot(mdx, mdy);
          if (mdist > 1 && mdist < magRadius) {
            item.x += (mdx / mdist) * 3.8;
            item.y += (mdy / mdist) * 3.8;
          }
        }

        item.x += item.vx;
        item.y += item.vy;
        item.pulse += 0.06;
        item.life--;
        if (item.life <= 0 || item.y > H + 40 || item.x < -40 || item.x > W + 40) {
          return false;
        }

        drawCollectible(ctx, item);

        if (Math.hypot(player.x - item.x, player.y - item.y) < player.radius + item.size + 4) {
          if (item.type === "green_gem") {
            statsRef.current.score += 150 * cycleRef.current;
            playPowerupPickupSound();
            createExplosion(item.x, item.y, "#22c55e", 12, 1);
            addFloatingText(item.x, item.y, `+${150 * cycleRef.current}`, "#22c55e");
          } else if (item.type === "purple_gem") {
            statsRef.current.score += 400 * cycleRef.current;
            playPowerupPickupSound();
            createExplosion(item.x, item.y, "#c084fc", 16, 1.3);
            addFloatingText(item.x, item.y, `+${400 * cycleRef.current}`, "#c084fc");
          } else {
            keysCollectedRef.current += 1;
            playKeyPickupSound();
            createExplosion(item.x, item.y, "#fbbf24", 18, 1.4);
            addFloatingText(
              item.x,
              item.y,
              `KEY [${keysCollectedRef.current}/3]`,
              "#fbbf24"
            );
            if (keysCollectedRef.current >= 3 && !bossRef.current) {
              spawnBossRef.current("vault_warden", true);
            }
          }
          emitHudSnapshot();
          return false;
        }
        return true;
      });

      // Powerup Drops
      dropsRef.current = dropsRef.current.filter((drop) => {
        if (magRadius > 0) {
          const mdx = player.x - drop.x;
          const mdy = player.y - drop.y;
          const mdist = Math.hypot(mdx, mdy);
          if (mdist > 1 && mdist < magRadius) {
            drop.x += (mdx / mdist) * 3.5;
            drop.y += (mdy / mdist) * 3.5;
          }
        }
        drop.y += drop.vy;
        drop.life--;
        if (drop.life <= 0 || drop.y > H + 20) return false;

        ctx.save();
        ctx.translate(drop.x, drop.y);
        const col =
          drop.type === "shield"
            ? "#38bdf8"
            : drop.type === "bomb"
            ? "#34d399"
            : "#fbbf24";
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(9, 0);
        ctx.lineTo(0, 9);
        ctx.lineTo(-9, 0);
        ctx.closePath();
        ctx.stroke();

        ctx.font = "bold 9px monospace";
        ctx.fillStyle = col;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          drop.type === "shield" ? "S" : drop.type === "bomb" ? "B" : "+",
          0,
          0
        );
        ctx.restore();

        if (Math.hypot(player.x - drop.x, player.y - drop.y) < player.radius + 12) {
          playPowerupPickupSound();
          createExplosion(drop.x, drop.y, col, 12, 1);

          if (drop.type === "shield") {
            player.shields += 1;
          } else if (drop.type === "bomb") {
            callbacksRef.current.onUpdateUpgrades({
              ...upgradesRef.current,
              bombs: upgradesRef.current.bombs + 1,
            });
          } else {
            statsRef.current.score += 300;
          }
          emitHudSnapshot();
          return false;
        }
        return true;
      });

      // Enemies Movement & Firing
      for (const enemy of enemiesRef.current) {
        if (enemy.kind === "ember_bomber") {
          const dx = player.x - enemy.x;
          const dy = player.y - enemy.y;
          const d = Math.hypot(dx, dy) || 1;
          enemy.x += (dx / d) * 1.35 + enemy.vx * 0.4;
          enemy.y += (dy / d) * 1.35 + enemy.vy * 0.4;
        } else {
          enemy.x += enemy.vx;
          enemy.y += enemy.vy;
        }

        if (enemy.x < 30 || enemy.x > W - 30) enemy.vx *= -1;
        if (enemy.y < 40 || enemy.y > H * 0.68) enemy.vy *= -1;

        if (enemy.kind === "void_shifter") {
          enemy.blinkTimer--;
          if (enemy.blinkTimer <= 0) {
            enemy.blinkTimer = 150 + Math.random() * 70;
            createExplosion(enemy.x, enemy.y, "#c084fc", 8, 0.8);
            enemy.x = Math.max(60, Math.min(W - 60, enemy.x + (Math.random() - 0.5) * 180));
            enemy.y = Math.max(70, Math.min(H * 0.58, enemy.y + (Math.random() - 0.5) * 90));
            createExplosion(enemy.x, enemy.y, "#c084fc", 8, 0.8);
          }
        }

        if (enemy.kind === "rail_sniper") {
          enemy.shootTimer--;
          if (enemy.shootTimer === 32) {
            enemy.aimAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
            enemy.telegraphTimer = 32;
          }
          if (enemy.telegraphTimer > 0) {
            enemy.telegraphTimer--;
            if (enemy.telegraphTimer === 0) {
              const spd = 8.4;
              enemyBulletsRef.current.push({
                id: `sniper-${Date.now()}-${Math.random()}`,
                x: enemy.x,
                y: enemy.y,
                vx: Math.cos(enemy.aimAngle) * spd,
                vy: Math.sin(enemy.aimAngle) * spd,
                color: "#f87171",
                radius: 3.6,
              });
              enemy.shootTimer = 140;
            }
          }
        } else {
          enemy.shootTimer--;
          if (enemy.shootTimer <= 0) {
            enemy.shootTimer = Math.max(
              38,
              (115 + Math.random() * 85) / (1 + stageRef.current * 0.14)
            );
            const bdx = player.x - enemy.x;
            const bdy = player.y - enemy.y;
            const bdist = Math.hypot(bdx, bdy) || 1;
            const bspeed = 4.1 + stageRef.current * 0.32 + (cycleRef.current - 1) * 0.6;

            if (enemy.kind === "aegis_carrier") {
              for (const offset of [-0.24, 0, 0.24]) {
                const a = Math.atan2(bdy, bdx) + offset;
                enemyBulletsRef.current.push({
                  id: `ebullet-${Date.now()}-${Math.random()}`,
                  x: enemy.x,
                  y: enemy.y,
                  vx: Math.cos(a) * bspeed,
                  vy: Math.sin(a) * bspeed,
                  color: "#fda4af",
                });
              }
            } else {
              enemyBulletsRef.current.push({
                id: `ebullet-${Date.now()}-${Math.random()}`,
                x: enemy.x,
                y: enemy.y,
                vx: (bdx / bdist) * bspeed,
                vy: (bdy / bdist) * bspeed,
                color: enemy.strokeColor,
              });
            }
          }
        }

        drawEnemy(ctx, enemy);
      }

      // Enemy Bullets
      enemyBulletsRef.current = enemyBulletsRef.current.filter((bullet) => {
        bullet.x += bullet.vx + stageCfg.driftWindX * 0.22;
        bullet.y += bullet.vy;
        if (bullet.x < -10 || bullet.x > W + 10 || bullet.y < -10 || bullet.y > H + 10) {
          return false;
        }

        ctx.strokeStyle = bullet.color || "#f87171";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius ?? 3.2, 0, Math.PI * 2);
        ctx.stroke();

        if (player.alive && player.invulnerableTime <= 0) {
          if (Math.hypot(player.x - bullet.x, player.y - bullet.y) < player.radius + 5) {
            player.shields -= 1;
            cameraShakeRef.current = 1.5;

            if (player.shields <= 0) {
              player.alive = false;
              statsRef.current.endTime = Date.now();
              statsRef.current.modules = { ...ownedModulesRef.current };
              stopMusic();
              playGameOverSound();
              createExplosion(player.x, player.y, "#ef4444", 35, 1.8);
              canvas.style.cursor = "auto";
              callbacksRef.current.onGameOver(statsRef.current);
            } else {
              player.invulnerableTime = 65;
              playPlayerHitSound();
              notifyMusicImpact();
              createExplosion(player.x, player.y, "#38bdf8", 12, 0.8);
              emitHudSnapshot();
            }
            return false;
          }
        }
        return true;
      });

      // Floating notifications
      floatingTextsRef.current = floatingTextsRef.current.filter((ft) => {
        ft.y -= 1.0;
        ft.life -= 1 / ft.maxLife;
        if (ft.life <= 0) return false;

        ctx.save();
        ctx.font = "bold 11px monospace";
        ctx.fillStyle = ft.color;
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.textAlign = "center";
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
        return true;
      });

      // Particles
      particlesRef.current = particlesRef.current.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.life -= 1 / p.maxLife;
        if (p.life <= 0) return false;

        ctx.strokeStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.sz * p.life, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        return true;
      });

      justShotRef.current = false;
      ctx.restore();
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      stopMusic();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 select-none block w-full h-full"
      style={{
        cursor: isPaused ? "default" : "none",
        touchAction: "none",
      }}
    />
  );
}
