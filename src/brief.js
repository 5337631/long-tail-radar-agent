// Daily brief generator. Reads the day's decision-log entries (JSONL) and
// writes a Markdown brief: market pulse, the watch list with factor
// breakdowns, everything the risk gate rejected and why, and a short
// "why did it move" for the day's biggest mover — every number cited from
// the logged data, nothing invented.

import { fmtUsd, fmtPct } from './factors.js';

export function renderBrief({ date, entries, markets, mode }) {
  const watch = entries.filter((e) => e.decision === 'WATCH');
  const track = entries.filter((e) => e.decision === 'TRACK');
  const flagged = entries.filter((e) => e.decision === 'FLAGGED');
  const mover = [...entries].sort(
    (a, b) => Math.abs(b.metrics.price_change_h24 ?? 0) - Math.abs(a.metrics.price_change_h24 ?? 0),
  )[0];
  const sol = markets?.find((m) => m.id === 'solana');

  const lines = [];
  lines.push(`# Long-Tail Radar — daily brief, ${date}`);
  lines.push('');
  lines.push(`Data mode: **${mode}**${mode === 'sample' ? ' (cached sample responses — NOT live market data)' : ''}. ` +
    `Pools evaluated today: ${entries.length} · WATCH ${watch.length} · TRACK ${track.length} · FLAGGED ${flagged.length}.`);
  lines.push('');
  if (sol) {
    lines.push(`Market pulse (CoinGecko /coins/markets): SOL $${sol.current_price} (${fmtPct(sol.price_change_percentage_24h)} / 24h), ` +
      `24h volume $${fmtUsd(sol.total_volume)}.`);
    lines.push('');
  }

  lines.push('## Watch list');
  lines.push('');
  if (!watch.length) lines.push('_Nothing cleared both the score bar and the risk gate today._');
  for (const e of watch) {
    lines.push(`### ${e.token.symbol} — score ${e.score}/100`);
    lines.push(`- Pool ${e.pool.address} (${e.pool.dex ?? 'unknown dex'}), reserve $${fmtUsd(e.metrics.reserve_usd)}, 24h volume $${fmtUsd(e.metrics.volume_h24)}, price ${fmtPct(e.metrics.price_change_h24)} / 24h.`);
    for (const f of e.factors) lines.push(`- ${f.label} ${(f.score * 100).toFixed(0)}/100 (weight ${f.weight}): ${f.detail}`);
    lines.push(`- Sources: ${e.sources.map((s) => `${s.endpoint} [${s.mode}]`).join('; ')}`);
    lines.push('');
  }

  if (track.length) {
    lines.push('## Tracking (passed the gate, below the watch bar)');
    lines.push('');
    for (const e of track) {
      lines.push(`- **${e.token.symbol}** — score ${e.score}/100, reserve $${fmtUsd(e.metrics.reserve_usd)}, 24h ${fmtPct(e.metrics.price_change_h24)}.`);
    }
    lines.push('');
  }

  lines.push('## Rejected by the risk gate');
  lines.push('');
  if (!flagged.length) lines.push('_No pool tripped the risk gate today._');
  for (const e of flagged) {
    lines.push(`- **${e.token.symbol}** (score ${e.score}/100) — ${e.risk.flags.map((f) => `${f.key}: ${f.detail}`).join(' | ')}`);
  }
  lines.push('');

  if (mover) {
    lines.push('## Why did it move?');
    lines.push('');
    lines.push(`The day's biggest mover in the scanned batch is **${mover.token.symbol}** at ${fmtPct(mover.metrics.price_change_h24)} / 24h ` +
      `(${fmtPct(mover.metrics.price_change_h1)} in the last hour), on $${fmtUsd(mover.metrics.volume_h24)} of volume against ` +
      `$${fmtUsd(mover.metrics.reserve_usd)} of reserve — a turnover of ${mover.metrics.reserve_usd ? (mover.metrics.volume_h24 / mover.metrics.reserve_usd).toFixed(2) : 'n/a'}x. ` +
      `Its agent verdict was ${mover.decision}${mover.decision === 'FLAGGED' ? ` because the risk gate fired (${mover.risk.flags.map((f) => f.key).join(', ')})` : ''}. ` +
      `All figures are from the logged CoinGecko Onchain pool record at ${mover.ts}; no off-data explanation is offered or implied.`);
    lines.push('');
  }

  lines.push('---');
  lines.push('Data: CoinGecko API (market + Onchain). Read-only research agent — no wallet, no trading. ' +
    'Scores are a screening aid, not investment advice.');
  lines.push('');
  return lines.join('\n');
}
