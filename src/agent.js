// Long-Tail Radar Agent — main loop.
//
//   fetch (CoinGecko markets + Solana onchain new/trending pools)
//     -> normalize -> factor scoring (explainable, per-factor detail)
//     -> risk gate (hard vetoes, stated reasons)
//     -> decision log (JSONL, every entry provenance-stamped)
//     -> board data for the static dashboard
//     -> daily brief (Markdown)
//
// Read-only by design: it never connects a wallet, signs, or trades.
// Usage:
//   node src/agent.js           continuous loop (POLL_MS apart)
//   node src/agent.js --once    one cycle, then exit
//   node src/agent.js --brief   (re)generate today's brief from the log

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig, ROOT } from './config.js';
import { CoinGeckoClient, normalizePool, normalizeTokenInfo, topHolderShare } from './coingecko.js';
import { SampleSource } from './sample-data.js';
import { batchContext, scorePool, FACTOR_MODEL_VERSION } from './factors.js';
import { evaluateRisk } from './risk.js';
import { renderBrief } from './brief.js';

const today = (d = new Date()) => d.toISOString().slice(0, 10);

async function pickSource(cfg) {
  if (cfg.mode === 'sample') return { source: new SampleSource(), live: false };
  const client = new CoinGeckoClient(cfg);
  if (cfg.mode === 'live') return { source: client, live: true };
  // auto: probe the critical endpoint (Solana new pools — /ping alone can
  // succeed while the Onchain API still rejects keyless calls with 401).
  // On any failure, fall back to samples with the fallback stamped in logs.
  try {
    await client.newPools(cfg.network);
    return { source: client, live: true };
  } catch {
    return { source: new SampleSource(), live: false, fellBack: true };
  }
}

export async function runCycle(cfg) {
  const { source, live, fellBack } = await pickSource(cfg);
  const mode = live ? 'live' : 'sample';
  const [newResp, trendResp] = await Promise.all([source.newPools(), source.trendingPools()]);
  const asOfMs = live ? Date.now() : Date.parse(newResp.fetched_at);

  const byPool = new Map();
  for (const [resp, origin] of [[newResp, 'new_pools'], [trendResp, 'trending_pools']]) {
    for (const raw of resp.data?.data ?? []) {
      const pool = normalizePool(raw, resp.data?.included ?? []);
      if (!pool.pool_address || byPool.has(pool.pool_address)) continue;
      pool.origins = [origin];
      pool._sources = [{ endpoint: resp.source.endpoint, mode: resp.source.mode, fetched_at: resp.fetched_at }];
      byPool.set(pool.pool_address, pool);
    }
  }
  const pools = [...byPool.values()];
  const ctx = batchContext(pools);

  mkdirSync(cfg.dataDir, { recursive: true });
  const logPath = join(cfg.dataDir, 'decisions.jsonl');
  const entries = [];
  for (const pool of pools) {
    let tokenInfo = null;
    let holders = null;
    try {
      tokenInfo = normalizeTokenInfo(await source.tokenInfo(cfg.network, pool.base_token.address));
    } catch { /* recorded as unknown by the gate */ }
    try {
      holders = topHolderShare(await source.topHolders(cfg.network, pool.base_token.address));
    } catch { /* optional endpoint: absence is an unknown, not a failure */ }

    const { total, factors } = scorePool(pool, ctx, asOfMs);
    const risk = evaluateRisk(pool, tokenInfo, holders, cfg.thresholds);
    const decision = !risk.passed ? 'FLAGGED'
      : total >= cfg.thresholds.watchScore ? 'WATCH'
      : total >= cfg.thresholds.trackScore ? 'TRACK' : 'IGNORE';

    const entry = {
      ts: new Date(asOfMs).toISOString(),
      model: FACTOR_MODEL_VERSION,
      token: { address: pool.base_token.address, symbol: pool.base_token.symbol, name: pool.base_token.name },
      pool: { address: pool.pool_address, dex: pool.dex, created_at: pool.created_at, origins: pool.origins },
      metrics: {
        price_usd: pool.price_usd, reserve_usd: pool.reserve_usd, fdv_usd: pool.fdv_usd,
        volume_h24: pool.volume.h24, price_change_h1: pool.price_change.h1, price_change_h24: pool.price_change.h24,
        txns_h24: (pool.txns.h24.buys ?? 0) + (pool.txns.h24.sells ?? 0),
      },
      score: total,
      factors,
      risk,
      decision,
      sources: [
        ...pool._sources,
        { endpoint: `/onchain/networks/${cfg.network}/tokens/${pool.base_token.address}/info`, mode, fetched_at: new Date(asOfMs).toISOString() },
      ],
    };
    entries.push(entry);
    appendFileSync(logPath, JSON.stringify(entry) + '\n');
  }

  writeBoard(cfg, entries, mode, asOfMs);
  const summary = {
    mode, fell_back_to_sample: !!fellBack, pools: entries.length,
    watch: entries.filter((e) => e.decision === 'WATCH').length,
    track: entries.filter((e) => e.decision === 'TRACK').length,
    flagged: entries.filter((e) => e.decision === 'FLAGGED').length,
    log: logPath,
  };
  console.log(`[ltr] cycle done: ${JSON.stringify(summary)}`);
  return { entries, summary };
}

function writeBoard(cfg, entries, mode, asOfMs) {
  const ranked = [...entries].sort((a, b) => b.score - a.score);
  const board = {
    generated_at: new Date(asOfMs).toISOString(),
    mode,
    model: FACTOR_MODEL_VERSION,
    network: cfg.network,
    thresholds: cfg.thresholds,
    rows: ranked,
    flagged: ranked.filter((e) => e.decision === 'FLAGGED'),
    recent: [...entries].reverse().slice(0, 20),
  };
  writeFileSync(join(cfg.dataDir, 'board.json'), JSON.stringify(board, null, 2));
  // The dashboard loads board.js (same pattern as the Token Radar board:
  // a plain script tag, no fetch, works from file://).
  writeFileSync(join(cfg.dataDir, 'board.js'), `window.LTRADAR = ${JSON.stringify(board)};\n`);
  return board;
}

export async function runBrief(cfg, date = today()) {
  const logPath = join(cfg.dataDir, 'decisions.jsonl');
  if (!existsSync(logPath)) throw new Error('no decisions logged yet — run a cycle first');
  const all = readFileSync(logPath, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const entries = all.filter((e) => e.ts.slice(0, 10) === date);
  if (!entries.length) throw new Error(`no decisions logged for ${date}`);
  let markets = null;
  let mode = entries[0].sources[0]?.mode ?? 'sample';
  try {
    const { source } = await pickSource(cfg);
    const resp = await source.markets();
    markets = Array.isArray(resp.data) ? resp.data : null;
    mode = resp.source.mode;
  } catch { /* brief still renders from the log alone */ }
  const dir = join(cfg.dataDir, 'briefs');
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `brief-${date}.md`);
  writeFileSync(path, renderBrief({ date, entries, markets, mode }));
  console.log(`[ltr] brief written: ${path} (${entries.length} entries, mode ${mode})`);
  return path;
}

async function main() {
  const cfg = loadConfig();
  const args = process.argv.slice(2);
  if (args.includes('--brief')) { await runBrief(cfg); return; }
  if (args.includes('--once')) { await runCycle(cfg); await runBrief(cfg); return; }
  console.log(`[ltr] starting continuous loop, poll ${cfg.pollMs}ms, mode ${cfg.mode}, tier ${cfg.tier} (key ${cfg.apiKey ? 'set' : 'unset'})`);
  for (;;) {
    try { await runCycle(cfg); } catch (err) { console.error('[ltr] cycle failed:', err.message); }
    await new Promise((r) => setTimeout(r, cfg.pollMs));
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => { console.error(err); process.exit(1); });
}

export { ROOT };
