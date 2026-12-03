// Runtime configuration. The CoinGecko API key is read ONLY from the
// COINGECKO_API_KEY environment variable. It is never written to disk by
// this program, never logged, and never appears in any output artifact.

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Minimal .env loader (no dependencies): KEY=VALUE lines, # comments. */
function loadDotEnv(env) {
  const path = join(ROOT, '.env');
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const TIERS = {
  pro: { base: 'https://pro-api.coingecko.com/api/v3', header: 'x-cg-pro-api-key' },
  demo: { base: 'https://api.coingecko.com/api/v3', header: 'x-cg-demo-api-key' },
  public: { base: 'https://api.coingecko.com/api/v3', header: null },
};

function num(env, key, dflt) {
  const v = Number(env[key]);
  return Number.isFinite(v) && env[key] !== undefined && env[key] !== '' ? v : dflt;
}

export function loadConfig(env = process.env) {
  loadDotEnv(env);
  const apiKey = env.COINGECKO_API_KEY || null;
  let tier = (env.COINGECKO_API_TIER || '').toLowerCase();
  if (!TIERS[tier]) tier = apiKey ? 'demo' : 'public';
  if (!apiKey) tier = 'public';
  return {
    apiKey,
    tier,
    base: TIERS[tier].base,
    keyHeader: TIERS[tier].header,
    mode: (env.AGENT_MODE || 'auto').toLowerCase(), // auto | live | sample
    pollMs: num(env, 'POLL_MS', 900_000),
    network: 'solana',
    dataDir: join(ROOT, 'data'),
    thresholds: {
      minReserveUsd: num(env, 'RISK_MIN_RESERVE_USD', 10_000),
      maxTop10HolderShare: num(env, 'RISK_MAX_TOP10_HOLDER_SHARE', 0.5),
      watchScore: num(env, 'SCORE_WATCH', 70),
      trackScore: num(env, 'SCORE_TRACK', 50),
    },
  };
}
