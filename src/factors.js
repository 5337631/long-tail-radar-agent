// Explainable factor scoring.
//
// The framework is adapted — as an idea, re-implemented for live data —
// from the scoring model of the author's earlier Token Radar project
// (see README "Existing-project disclosure"): a small set of named factors,
// each computed only from the record itself, each clamped into a stated
// band, and batch-relative measures learned from the batch's own median
// (shrunk toward a prior) instead of hand-kept magic numbers. Here the
// inputs are live CoinGecko market/onchain numbers rather than a sealed
// TVL snapshot, and every factor returns not just a score but the raw
// values behind it, so any reader can audit any row.

export const FACTOR_MODEL_VERSION = 'ltr-1';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const squash = (x) => (x <= 0 ? 0 : x / (x + 1)); // ratio -> 0..1

function median(nums) {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * Batch context: the medians the relative factors are learned from.
 * Shrinkage mirrors the Token Radar comp model: with few pools in the
 * batch, medians are pulled toward conservative priors.
 */
export function batchContext(pools) {
  const turnovers = pools
    .map((p) => (p.reserve_usd > 0 && p.volume.h24 != null ? p.volume.h24 / p.reserve_usd : null))
    .filter((n) => n !== null && Number.isFinite(n));
  const rawMedian = median(turnovers);
  const prior = 0.5; // a pool trading half its reserve per day is "normal"
  const priorPeers = 3;
  const shrunk = turnovers.length
    ? (rawMedian * turnovers.length + prior * priorPeers) / (turnovers.length + priorPeers)
    : prior;
  return { turnoverMedian: shrunk, turnoverSamples: turnovers.length };
}

/**
 * The five factors. Each returns { key, label, weight, score (0..1),
 * detail } — detail always carries the raw numbers used.
 */
export const FACTORS = [
  {
    key: 'momentum',
    label: 'Momentum',
    weight: 0.25,
    score(p) {
      // Token Radar's momentum band, reused: clamp 24h change to [-50, +100].
      const h24 = clamp(p.price_change.h24 ?? 0, -50, 100);
      const h1 = clamp(p.price_change.h1 ?? 0, -20, 40);
      const s = 0.75 * ((h24 + 50) / 150) + 0.25 * ((h1 + 20) / 60);
      return { score: clamp(s, 0, 1), detail: `price change 1h ${fmtPct(p.price_change.h1)}, 24h ${fmtPct(p.price_change.h24)} (clamped to [-50,+100])` };
    },
  },
  {
    key: 'liquidity',
    label: 'Liquidity depth',
    weight: 0.20,
    score(p) {
      const r = p.reserve_usd ?? 0;
      const s = r <= 0 ? 0 : clamp((Math.log10(r) - Math.log10(5_000)) / (Math.log10(1_000_000) - Math.log10(5_000)), 0, 1);
      return { score: s, detail: `reserve (liquidity) $${fmtUsd(r)}, log-scaled between $5K (0) and $1M (1)` };
    },
  },
  {
    key: 'turnover',
    label: 'Turnover vs batch',
    weight: 0.20,
    score(p, ctx) {
      const t = p.reserve_usd > 0 && p.volume.h24 != null ? p.volume.h24 / p.reserve_usd : 0;
      const rel = ctx.turnoverMedian > 0 ? t / ctx.turnoverMedian : 0;
      return {
        score: squash(rel),
        detail: `24h volume $${fmtUsd(p.volume.h24)} = ${t.toFixed(2)}x reserve; batch median ${ctx.turnoverMedian.toFixed(2)}x (n=${ctx.turnoverSamples}, shrunk to prior 0.5x)`,
      };
    },
  },
  {
    key: 'seasoning',
    label: 'Seasoning (pool age)',
    weight: 0.15,
    score(p, _ctx, asOfMs) {
      const ageH = p.created_at ? (asOfMs - Date.parse(p.created_at)) / 3_600_000 : null;
      // Token Radar's seasoning idea: brand-new is unproven; surviving the
      // first hours earns credit; full marks at 3 days for a new-pool scout.
      let s;
      if (ageH === null) s = 0.25;
      else if (ageH < 1) s = 0.08;
      else s = clamp(0.15 + 0.85 * (Math.log10(ageH + 1) / Math.log10(73)), 0, 1);
      return { score: s, detail: ageH === null ? 'pool creation time unknown' : `pool age ${ageH.toFixed(1)}h (full seasoning at 72h)` };
    },
  },
  {
    key: 'activity',
    label: 'Trading activity',
    weight: 0.20,
    score(p) {
      const buys = p.txns.h24.buys ?? 0;
      const sells = p.txns.h24.sells ?? 0;
      const total = buys + sells;
      const volumeScore = clamp(Math.log10(total + 1) / Math.log10(5001), 0, 1);
      const buyShare = total > 0 ? buys / total : 0.5;
      // One-sided flow (almost all buys or almost all sells) is discounted:
      // healthy early markets print both sides.
      const balance = 1 - Math.abs(buyShare - 0.5) * 1.2;
      return {
        score: clamp(volumeScore * (0.6 + 0.4 * balance), 0, 1),
        detail: `${total} txns in 24h (${buys} buys / ${sells} sells, buy share ${(buyShare * 100).toFixed(0)}%)`,
      };
    },
  },
];

/** Score one normalized pool. Returns { total: 0..100, factors: [...] }. */
export function scorePool(pool, ctx, asOfMs) {
  const factors = FACTORS.map((f) => {
    const { score, detail } = f.score(pool, ctx, asOfMs);
    return { key: f.key, label: f.label, weight: f.weight, score: round3(score), detail };
  });
  const total = factors.reduce((s, f) => s + f.score * f.weight, 0) * 100;
  return { total: Math.round(total * 10) / 10, factors };
}

const round3 = (n) => Math.round(n * 1000) / 1000;

export function fmtUsd(n) {
  if (n === null || n === undefined || !Number.isFinite(n)) return 'n/a';
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(Math.round(n));
}

export function fmtPct(n) {
  if (n === null || n === undefined || !Number.isFinite(n)) return 'n/a';
  return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
}
