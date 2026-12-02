interface MinimalKVNamespace {
  get(key: string, type: "json"): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
}

interface Env {
  LEADERBOARD_KV: MinimalKVNamespace;
  ALLOWED_ORIGIN?: string;
}

export interface WorkerLeaderboardEntry {
  id: string;
  name: string;
  score: number;
  kills: number;
  stage: number;
  cycle: number;
  bossesDefeated: number;
  createdAt: string;
}

const KV_KEY = "leaderboard:top";
const MAX_STORED = 50;
const DEFAULT_ORIGINS = [
  "https://parsany.com",
  "https://www.parsany.com",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("Origin") ?? "";
  const allowed = env.ALLOWED_ORIGIN
    ? env.ALLOWED_ORIGIN.split(",").map((s) => s.trim())
    : DEFAULT_ORIGINS;
  const allowOrigin = allowed.includes(origin) ? origin : allowed[0];

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function jsonResponse(
  body: unknown,
  status: number,
  headers: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9 _.-]/g, "")
    .slice(0, 16)
    .trim();
}

function clampInt(val: unknown, min: number, max: number): number | null {
  if (typeof val !== "number" || !Number.isFinite(val)) return null;
  const n = Math.floor(val);
  if (n < min || n > max) return null;
  return n;
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    if (url.pathname !== "/" && url.pathname !== "/scores") {
      return jsonResponse({ error: "Not found" }, 404, cors);
    }

    if (request.method === "GET") {
      const stored = (await env.LEADERBOARD_KV.get(KV_KEY, "json")) as
        | WorkerLeaderboardEntry[]
        | null;
      const scores = Array.isArray(stored) ? stored.slice(0, 25) : [];
      return jsonResponse({ scores }, 200, cors);
    }

    if (request.method === "POST") {
      let payload: Record<string, unknown>;
      try {
        payload = (await request.json()) as Record<string, unknown>;
      } catch {
        return jsonResponse({ error: "Invalid JSON" }, 400, cors);
      }

      const name = sanitizeName(payload.name);
      const score = clampInt(payload.score, 1, 10_000_000);
      const kills = clampInt(payload.kills, 0, 100_000) ?? 0;
      const stage = clampInt(payload.stage, 1, 5) ?? 1;
      const cycle = clampInt(payload.cycle, 1, 99) ?? 1;
      const bossesDefeated = clampInt(payload.bossesDefeated, 0, 500) ?? 0;

      if (!name) {
        return jsonResponse({ error: "Valid name is required (1-16 chars)" }, 400, cors);
      }
      if (score === null) {
        return jsonResponse({ error: "Valid positive score is required" }, 400, cors);
      }

      const stored = (await env.LEADERBOARD_KV.get(KV_KEY, "json")) as
        | WorkerLeaderboardEntry[]
        | null;
      const list = Array.isArray(stored) ? [...stored] : [];

      const entry: WorkerLeaderboardEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        score,
        kills,
        stage,
        cycle,
        bossesDefeated,
        createdAt: new Date().toISOString(),
      };

      list.push(entry);
      list.sort((a, b) => b.score - a.score);
      const trimmed = list.slice(0, MAX_STORED);

      await env.LEADERBOARD_KV.put(KV_KEY, JSON.stringify(trimmed));
      const rank = trimmed.findIndex((item) => item.id === entry.id) + 1;

      return jsonResponse(
        { ok: true, entry, rank: rank > 0 ? rank : null, scores: trimmed.slice(0, 25) },
        200,
        cors
      );
    }

    return jsonResponse({ error: "Method not allowed" }, 405, cors);
  },
};

export default worker;
