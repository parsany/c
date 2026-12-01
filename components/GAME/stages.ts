import { BossArchetype, EnemyKind, HazardType, StageId } from "./types";

export interface StageConfig {
  id: StageId;
  name: string;
  subtitle: string;
  bgColor: string;
  nebulaColor: string;
  accentColor: string;
  starTint: string;
  hazardType: HazardType;
  hazardCount: number;
  enemyPool: EnemyKind[];
  bossArchetype: BossArchetype;
  bossName: string;
  bossSubtitle: string;
  driftWindX: number;
  hasGridOverlay?: boolean;
}

export const WAVES_PER_STAGE = 3;

export const STAGES: Record<StageId, StageConfig> = {
  1: {
    id: 1,
    name: "OUTER DRIFT",
    subtitle: "Sector I • Asteroid Fringe",
    bgColor: "#09090b",
    nebulaColor: "rgba(56, 189, 248, 0.08)",
    accentColor: "#38bdf8",
    starTint: "#e0f2fe",
    hazardType: "asteroid",
    hazardCount: 3,
    enemyPool: ["scout", "fighter", "heavy"],
    bossArchetype: "sentinel_overseer",
    bossName: "SENTINEL OVERSEER",
    bossSubtitle: "Twin-Wing Interceptor",
    driftWindX: 0,
  },
  2: {
    id: 2,
    name: "EMBER RIFT",
    subtitle: "Sector II • Volatile Forge",
    bgColor: "#0e0808",
    nebulaColor: "rgba(249, 115, 22, 0.11)",
    accentColor: "#fb923c",
    starTint: "#ffedd5",
    hazardType: "volatile_mine",
    hazardCount: 4,
    enemyPool: ["fighter", "ember_bomber", "splitter"],
    bossArchetype: "pyre_weaver",
    bossName: "PYRE WEAVER",
    bossSubtitle: "Thermal Crucible Core",
    driftWindX: 0,
  },
  3: {
    id: 3,
    name: "CRYO EXPANSE",
    subtitle: "Sector III • Glacial Drift",
    bgColor: "#070b12",
    nebulaColor: "rgba(103, 232, 249, 0.10)",
    accentColor: "#67e8f9",
    starTint: "#cffafe",
    hazardType: "cryo_crystal",
    hazardCount: 4,
    enemyPool: ["cryo_prism", "fighter", "heavy"],
    bossArchetype: "glacial_colossus",
    bossName: "GLACIAL COLOSSUS",
    bossSubtitle: "Prism-Shielded Dreadnought",
    driftWindX: 0.35,
  },
  4: {
    id: 4,
    name: "IRON BASTION",
    subtitle: "Sector IV • Tactical Citadel",
    bgColor: "#0c080d",
    nebulaColor: "rgba(244, 63, 94, 0.10)",
    accentColor: "#fb7185",
    starTint: "#ffe4e6",
    hazardType: "sentry_node",
    hazardCount: 2,
    enemyPool: ["rail_sniper", "aegis_carrier", "cryo_prism", "heavy"],
    bossArchetype: "aegis_dreadnought",
    bossName: "AEGIS DREADNOUGHT",
    bossSubtitle: "Command Carrier Flagship",
    driftWindX: 0,
    hasGridOverlay: true,
  },
  5: {
    id: 5,
    name: "SINGULARITY CORE",
    subtitle: "Sector V • Abyssal Horizon",
    bgColor: "#090612",
    nebulaColor: "rgba(168, 85, 247, 0.14)",
    accentColor: "#c084fc",
    starTint: "#f3e8ff",
    hazardType: "gravity_well",
    hazardCount: 2,
    enemyPool: ["void_shifter", "rail_sniper", "splitter", "aegis_carrier"],
    bossArchetype: "tri_eye_architect",
    bossName: "TRI-EYE ARCHITECT",
    bossSubtitle: "Apex Singularity Entity",
    driftWindX: 0,
  },
};

export function getStageConfig(stage: number): StageConfig {
  const clamped = (((stage - 1) % 5) + 1) as StageId;
  return STAGES[clamped];
}
