# BUILDLOG — Long-Tail Radar Agent

Build round: 2026-12-03 (skeleton + core logic). Not published, no GitHub
repo created, nothing submitted — per instructions, that step waits for the
main session.

## What was built

```
package.json / .env.example / .gitignore
src/config.js       env-only key handling (COINGECKO_API_KEY), tier/base-URL
                    selection (pro/demo/public), thresholds, .env loader
src/coingecko.js    CoinGecko client: /coins/markets, Onchain new_pools,
                    trending_pools, token info, top_holders; provenance
                    wrapping, disk cache, 429 backoff; normalizers
src/sample-data.js  cached sample responses (GeckoTerminal JSON:API shape,
                    captured-at fixed at 2026-12-03T06:00Z) + SampleSource
src/factors.js      5-factor explainable scoring (model ltr-1), batch-median
                    turnover learned with shrinkage (Token Radar idea, new code)
src/risk.js         hard risk gate: mint authority, freeze authority,
                    liquidity floor, holder concentration; unknowns ≠ safe
src/agent.js        main loop (--once / continuous / --brief), decision log
                    JSONL, board.json + board.js writer
src/brief.js        daily brief renderer (watch list, gate rejects,
                    "why did it move", market pulse)
dashboard/          static board (index.html/app.js/app.css), renders
                    window.LTRADAR from ../data/board.js, file://-safe
test/selftest.mjs   17 assertions over a full sample-mode cycle
```

## Live-endpoint probe (2026-12-03, no API key, public tier)

| Endpoint | Result |
|---|---|
| `GET /ping` | ✅ live OK |
| `GET /coins/markets` | ✅ live OK (20 rows) |
| `GET /onchain/networks/solana/new_pools` | ❌ HTTP 401 — Onchain API requires an API key (Demo tier suffices); keyless public access is not accepted |
| `GET /onchain/networks/solana/trending_pools` | ❌ HTTP 401 — same |

Consequence, implemented and verified: in `auto` mode the agent probes the
new-pools endpoint (not just /ping); on failure it runs the full pipeline on
the bundled cached sample responses and stamps `mode: "sample"` +
`fell_back_to_sample: true` in the cycle summary and on every artifact.
Nothing sample-derived is ever labeled live.

## Runs

1. **Self-test** (`npm test`, sample mode, temp data dir): **17/17 PASS.**
   Covers: all 7 sample pools evaluated; 5 factors per entry; provenance
   stamped `sample`; SOLARIS → WATCH and top score (72.4); RUGX →
   MINT_AUTHORITY_ACTIVE; FREEZY → FREEZE_AUTHORITY_ACTIVE; THIN →
   THIN_LIQUIDITY; WHALE → HOLDER_CONCENTRATION; exactly 4 FLAGGED;
   MEH → IGNORE (42.9); JSONL written (7 lines); board.js exposes
   window.LTRADAR with 7 rows / 4 flagged; dashboard files present; brief
   generated naming the watch pick and gate rejects and admitting sample mode.
   (First run exposed a response-unwrapping bug in the token-info/holders
   normalizers — fixed, re-run green.)
2. **In-project run** (`node src/agent.js --once`, auto mode): live probe
   failed on Onchain 401 → fell back to sample as designed. Produced
   `data/decisions.jsonl` (7 entries: 1 WATCH, 1 TRACK, 4 FLAGGED, 1 IGNORE),
   `data/board.json`, `data/board.js`, `data/briefs/brief-2026-12-03.md`.
3. **Dashboard contract check** (Node vm): board.js parses, all fields the
   dashboard renders are present, rows/flagged counts correct. (Visual
   rendering to be confirmed when screenshots are captured — no browser in
   this build environment.)

## Red lines held

- No API key in code or repo: key read only from `COINGECKO_API_KEY` env;
  `.env` is git-ignored; repo carries `.env.example` only.
- No recharge, no wallet connection, no signing, no trading. Solana usage
  is onchain data only, as the track allows.

## Live round: 2026-12-03 (Analyst key, Pro tier)

The Analyst key arrived and is stored outside the repo at
`~/.coingecko/credentials` (mode 600, one `COINGECKO_API_KEY=...` line).
Runs load it into the environment only (`set -a; . ~/.coingecko/credentials`)
with `COINGECKO_API_TIER=pro`; the key value appears in no code, log, brief,
board, or cache file (verified by a full-tree grep for the key string after
the runs — the only match on the machine is the credentials file itself).

### Endpoint probe (Pro base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`)

| Endpoint | Result |
|---|---|
| `GET /ping` | ✅ 200 |
| `GET /coins/markets` | ✅ 200 |
| `GET /onchain/networks/solana/new_pools` | ✅ **200 — 20 pools** (was 401 keyless; now unlocked) |
| `GET /onchain/networks/solana/trending_pools` | ✅ **200 — 20 pools** (was 401 keyless) |
| `GET /onchain/networks/solana/tokens/{addr}/info` | ✅ 200 — mint/freeze authority fields populated |
| `GET /onchain/networks/solana/tokens/{addr}/top_holders` | ✅ 200 — `data.attributes.holders` (10 rows, `percentage`); brand-new tokens can return an empty list, which the gate records as unknown |

Rate limits: the Pro API returned **no rate-limit headers** on any probed
response, and **zero 429s** were seen across the probe plus three full agent
cycles (each cycle ≈ 82 calls: 2 pool feeds + token info & holders per
pool). The client's 429 backoff stays in place regardless.

### Runs

0. **Self-test re-run** (`npm test`, sample mode, temp dir): **17/17 PASS**
   (unchanged by the live work).
1. **Artifact rotation**: round 1's sample-mode products were moved to
   `data/archive-sample-20261203/` so `data/` now carries live-only
   artifacts; history is preserved, nothing sample-derived is mixed into
   the live log.
2. **Three consecutive live cycles** (`AGENT_MODE=live`,
   `COINGECKO_API_TIER=pro`, `node src/agent.js --once` ×3, spaced 70 s so
   each cycle refetched the pool feeds past their 60 s cache TTL):
   2026-12-03T07:53:53Z / 07:55:25Z / 07:56:47Z — **40 pools each, mode
   `live`, `fell_back_to_sample: false` every cycle.**
3. **Decision log**: `data/decisions.jsonl` = **120 lines, 3 distinct cycle
   timestamps, every entry's sources stamped `mode: "live"`** with real
   endpoint provenance. Mix: **WATCH 6 · TRACK 3 · FLAGGED 110 · IGNORE 1**.
4. **Risk gate on real pools** (flag counts over 120 entries):
   `MINT_AUTHORITY_ACTIVE` 103, `FREEZE_AUTHORITY_ACTIVE` 103,
   `THIN_LIQUIDITY` 60, `HOLDER_CONCENTRATION` 9; 106 of 110 flagged pools
   carry ≥2 flags. Holder share was actually evaluated for 61/120 entries;
   for the other 59 the endpoint returned an empty holder list (brand-new
   tokens) and the gate logged "holder distribution unavailable" as an
   unknown — never as safe. Token info succeeded for all 120 entries (no
   authority unknowns). Sanity check: the day's top raw score (PQC, 89.0)
   was **FLAGGED** by the gate — the veto overrules momentum, as designed.
5. **Board**: `data/board.json` / `board.js` regenerated from cycle 3
   (mode `live`, 40 rows, 37 flagged); dashboard contract re-checked on the
   live board via Node vm parse — `window.LTRADAR` fields complete.
6. **Brief**: `data/briefs/brief-2026-12-03.md` regenerated from the live
   log — header reads "Data mode: **live**", 120 pools, market pulse from
   live `/coins/markets` (SOL price/24h change/volume), watch list and
   gate-reject sections populated from real entries, no sample content.

No endpoint the agent depends on remained unavailable on the Analyst plan,
so no live artifact contains sample data and no substitution was needed.

## Still missing (next rounds)

- Screenshots/GIFs for the README (2–4) and the ≤3-minute demo video.
- GitHub repo creation + Superteam submission (main session's step).
- A longer continuous-run soak (hours, `npm start`) before submission —
  the 3-cycle live validation passed, but a multi-hour run is the stronger
  reliability evidence.
- Holder-concentration coverage is ~51% of pools: the rest are tokens so
  new that CoinGecko returns an empty holder list. The gate's
  unknown-handling covers this honestly; nothing to fix agent-side.
