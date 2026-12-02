export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  kills: number;
  stage: number;
  cycle: number;
  bossesDefeated: number;
  createdAt: string;
}

const LOCAL_LEADERBOARD_KEY = "conway_invaders_leaderboard_v1";
const LAST_PLAYER_NAME_KEY = "conway_invaders_player_name";
const DEFAULT_LEADERBOARD_URL =
  "https://parsany-game-leaderboard.payrim9.workers.dev";
const API_URL = (
  process.env.NEXT_PUBLIC_GAME_LEADERBOARD_URL || DEFAULT_LEADERBOARD_URL
).replace(/\/+$/, "");

export function isRemoteLeaderboardEnabled(): boolean {
  return API_URL.length > 0;
}

export function getSavedPlayerName(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(LAST_PLAYER_NAME_KEY) || "";
  } catch {
    return "";
  }
}

export function savePlayerName(name: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LAST_PLAYER_NAME_KEY, name);
  } catch {}
}

function readLocalScores(): LeaderboardEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalScore(entry: LeaderboardEntry): LeaderboardEntry[] {
  const list = [...readLocalScores(), entry];
  list.sort((a, b) => b.score - a.score);
  const top = list.slice(0, 25);
  try {
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(top));
  } catch {}
  return top;
}

export async function fetchLeaderboard(): Promise<{
  scores: LeaderboardEntry[];
  source: "remote" | "local";
}> {
  if (API_URL) {
    try {
      const res = await fetch(`${API_URL}/scores`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { scores?: LeaderboardEntry[] };
        if (Array.isArray(data.scores)) {
          return { scores: data.scores, source: "remote" };
        }
      }
    } catch {
      // Fallback to local leaderboard if remote is unreachable
    }
  }
  return { scores: readLocalScores(), source: "local" };
}

export async function submitLeaderboardScore(input: {
  name: string;
  score: number;
  kills: number;
  stage: number;
  cycle: number;
  bossesDefeated: number;
}): Promise<{
  scores: LeaderboardEntry[];
  submittedId: string;
  rank: number | null;
  source: "remote" | "local";
}> {
  const cleanName = input.name.trim().slice(0, 16);
  savePlayerName(cleanName);

  const localEntry: LeaderboardEntry = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    score: input.score,
    kills: input.kills,
    stage: input.stage,
    cycle: input.cycle,
    bossesDefeated: input.bossesDefeated,
    createdAt: new Date().toISOString(),
  };

  if (API_URL) {
    try {
      const res = await fetch(`${API_URL}/scores`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          score: input.score,
          kills: input.kills,
          stage: input.stage,
          cycle: input.cycle,
          bossesDefeated: input.bossesDefeated,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          entry?: LeaderboardEntry;
          rank?: number | null;
          scores?: LeaderboardEntry[];
        };
        if (Array.isArray(data.scores)) {
          return {
            scores: data.scores,
            submittedId: data.entry?.id ?? localEntry.id,
            rank: data.rank ?? null,
            source: "remote",
          };
        }
      }
    } catch {
      // Fallback to local leaderboard
    }
  }

  const localTop = writeLocalScore(localEntry);
  const rank = localTop.findIndex((item) => item.id === localEntry.id) + 1;
  return {
    scores: localTop,
    submittedId: localEntry.id,
    rank: rank > 0 ? rank : null,
    source: "local",
  };
}
