# `/game` Cloudflare KV Leaderboard Worker

Zero-dependency Cloudflare Worker + Workers KV backend for `/game` highscores and leaderboard.

## Setup & Deploy

1. Create the KV namespace:
   ```bash
   cd workers/game-leaderboard
   npx wrangler kv namespace create LEADERBOARD_KV
   ```
2. Copy the returned `id` into `wrangler.toml` (`id = "..."`).
3. Deploy the Worker:
   ```bash
   npx wrangler deploy
   ```
4. Set the deployed Worker URL in your Next.js build environment (`.env.local` for local testing and GitHub Actions variables for production):
   ```env
   NEXT_PUBLIC_GAME_LEADERBOARD_URL=https://parsany-game-leaderboard.<your-subdomain>.workers.dev
   ```
