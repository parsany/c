import { TechModule, TechModuleId } from "./types";

export const TECH_MODULES: TechModule[] = [
  {
    id: "cryo_heatsink",
    name: "Cryo Heat Sink",
    tagline: "Thermal Regulation",
    description: "+30% faster cooling rate and +20 max thermal capacity per stack.",
    accent: "#38bdf8",
    badge: "COOL",
    maxStacks: 3,
  },
  {
    id: "thermal_venting",
    name: "Thermal Venting",
    tagline: "Emergency Purge",
    description: "Overheating emits a cryo pulse that vaporizes nearby enemy shots.",
    accent: "#22d3ee",
    badge: "PULSE",
    maxStacks: 2,
  },
  {
    id: "ricochet_prism",
    name: "Ricochet Prism",
    tagline: "Angular Optics",
    description: "Player lasers ricochet off sector boundaries (+1 bounce per stack).",
    accent: "#a78bfa",
    badge: "BOUNCE",
    maxStacks: 2,
  },
  {
    id: "rail_piercer",
    name: "Rail Piercer",
    tagline: "Kinetic Penetration",
    description: "Lasers pierce through +1 additional target before dissipating.",
    accent: "#f472b6",
    badge: "PIERCE",
    maxStacks: 2,
  },
  {
    id: "chain_ignition",
    name: "Chain Ignition",
    tagline: "Volatile Shrapnel",
    description: "Destroyed hostiles burst into 3 high-velocity ember shards.",
    accent: "#fb923c",
    badge: "SHARD",
    maxStacks: 2,
  },
  {
    id: "siphon_capacitor",
    name: "Siphon Capacitor",
    tagline: "Hull Regeneration",
    description: "Every 12 eliminations restores +1 Shield integrity.",
    accent: "#34d399",
    badge: "SIPHON",
    maxStacks: 2,
  },
  {
    id: "magnetic_tractor",
    name: "Magnetic Tractor",
    tagline: "Salvage Field",
    description: "Pulls gems, keys, and powerups toward your ship from afar.",
    accent: "#fbbf24",
    badge: "MAG",
    maxStacks: 2,
  },
  {
    id: "overclock_coils",
    name: "Overclock Coils",
    tagline: "High-Output Core",
    description: "+25% projectile velocity and +1 bonus damage, +15% heat gain.",
    accent: "#f87171",
    badge: "AMP",
    maxStacks: 2,
  },
];

export function rollModuleChoices(
  owned: Partial<Record<TechModuleId, number>>,
  count = 3
): TechModule[] {
  const eligible = TECH_MODULES.filter((mod) => (owned[mod.id] ?? 0) < mod.maxStacks);
  const pool = [...eligible];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function getModuleById(id: TechModuleId): TechModule | undefined {
  return TECH_MODULES.find((m) => m.id === id);
}
