export type StageId = 1 | 2 | 3 | 4 | 5;

export interface PlayerUpgrades {
  weaponLevel: number;
  fireRateLevel: number;
  coolantLevel: number;
  bombs: number;
}

export interface HeatState {
  heat: number;
  maxHeat: number;
  isOverheated: boolean;
  coolRate: number;
  unlockRatio: number;
}

export type TechModuleId =
  | "cryo_heatsink"
  | "thermal_venting"
  | "ricochet_prism"
  | "rail_piercer"
  | "chain_ignition"
  | "siphon_capacitor"
  | "magnetic_tractor"
  | "overclock_coils";

export interface TechModule {
  id: TechModuleId;
  name: string;
  tagline: string;
  description: string;
  accent: string;
  badge: string;
  maxStacks: number;
}

export type HazardType =
  | "asteroid"
  | "volatile_mine"
  | "cryo_crystal"
  | "sentry_node"
  | "gravity_well";

export interface ArenaHazard {
  id: string;
  type: HazardType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  health: number;
  maxHealth: number;
  pulse: number;
  angle: number;
  chargeTimer: number;
  targetAngle: number;
  firingTelegraph: number;
}

export interface PowerupDrop {
  id: string;
  x: number;
  y: number;
  vy: number;
  type: "shield" | "spread" | "bomb";
  life: number;
}

export type CollectibleType = "green_gem" | "purple_gem" | "yellow_key";

export interface CollectibleItem {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: CollectibleType;
  size: number;
  pulse: number;
  life: number;
}

export type BossArchetype =
  | "sentinel_overseer"
  | "pyre_weaver"
  | "glacial_colossus"
  | "aegis_dreadnought"
  | "tri_eye_architect"
  | "vault_warden";

export interface BossOrb {
  angle: number;
  dist: number;
  health: number;
  maxHealth: number;
}

export interface BossEnemy {
  id: string;
  archetype: BossArchetype;
  name: string;
  stageId: StageId;
  isSecretVault?: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  health: number;
  maxHealth: number;
  phase: 1 | 2 | 3;
  shootTimer: number;
  specialTimer: number;
  telegraphTimer: number;
  telegraphAngle: number;
  pulse: number;
  active: boolean;
  shieldAngles?: number[];
  orbs?: BossOrb[];
}

export type ShopPadType = "weapon" | "fireRate" | "coolant" | "shield" | "bomb" | "warp";

export interface ShopPad {
  id: string;
  x: number;
  y: number;
  radius: number;
  type: ShopPadType;
  title: string;
  cost: number;
  color: string;
}

export interface BombProjectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  travelDist: number;
  maxDist: number;
  pulse: number;
}

export interface ShockwaveEffect {
  id: string;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color?: string;
}

export interface FloatingNotification {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PlayerShip {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  alive: boolean;
  shields: number;
  invulnerableTime: number;
  weaponLevel: number;
  fireRateLevel: number;
  bombs: number;
  health?: number;
  maxHealth?: number;
}

export interface Laser {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  bouncesLeft: number;
  pierceLeft: number;
  damage: number;
  hitIds?: string[];
  isShrapnel?: boolean;
}

export type EnemyKind =
  | "scout"
  | "fighter"
  | "heavy"
  | "ember_bomber"
  | "splitter"
  | "mini_splitter"
  | "cryo_prism"
  | "rail_sniper"
  | "aegis_carrier"
  | "void_shifter";

export interface Enemy {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: 0 | 1 | 2;
  kind: EnemyKind;
  size: number;
  health: number;
  maxHealth: number;
  shootTimer: number;
  telegraphTimer: number;
  aimAngle: number;
  blinkTimer: number;
  color: [number, number, number];
  strokeColor: string;
  angle: number;
}

export interface EnemyBullet {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius?: number;
  life?: number;
  gravityAffected?: boolean;
}

export interface GameParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  sz: number;
  color: string;
}

export interface StarParticle {
  x: number;
  y: number;
  speed: number;
  sz: number;
  opacity: number;
  tint?: string;
}

export interface GameStats {
  kills: number;
  shotsFired: number;
  shotsHit: number;
  startTime: number;
  endTime: number;
  score: number;
  wave: number;
  stage: number;
  cycle: number;
  bossesDefeated: number;
  modules: Partial<Record<TechModuleId, number>>;
  victory?: boolean;
  highScore?: number;
  keysCollected?: number;
}
