# Long-Tail Radar Agent

**An autonomous scout for Solana's long tail.** Thousands of new Solana pools appear every day and no human can vet them all. This agent runs on its own: it continuously pulls live market and onchain data from the **CoinGecko API**, scores every new and trending Solana pool with an **explainable factor model**, lets a **hard risk gate** veto the traps (live mint/freeze authority, paper-thin liquidity, holder concentration), and writes a **provenance-stamped decision log** plus a **daily brief**. Every number it publishes traces back to a specific CoinGecko record — nothing is invented.

It is a research / monitoring / reporting agent (a category the track FAQ explicitly welcomes). It is **read-only**: it never connects a wallet, never signs, never trades, never moves funds.

Built for the **CoinGecko × Superteam "Long Tail" Hackathon — AI Agents track** (December 2026).

## Screenshots

All three are real captures from the 2026-12-05 08:58 UTC live cycle (40 pools, 1 WATCH / 39 FLAGGED), taken 2026-12-05 17:20 Beijing.

![Scoreboard — 40 pools with verdicts](screenshots/1-board.png)

*The scoreboard with verdicts (WATCH / TRACK / FLAGGED).*

![SI detail — factor breakdown of the cycle's only WATCH](screenshots/2-detail.png)

*One pool's factor breakdown and risk-gate result — SI (Super Inu), 72.6, the cycle's only WATCH; risk gate passed, top-10 holder share 18.6%.*

![Daily brief — 2026-12-05](screenshots/3-brief.png)

*The daily brief, including the watch list with factor breakdowns and the market pulse (SOL $57.61, −13.9% / 24h).*

## What it does

```
CoinGecko API ──► fetch ──► normalize ──► factor scoring ──► risk gate ──► decisions
 (markets +        (new +     (flat pool    (5 factors,        (hard vetoes,   ├─► decisions.jsonl (provenance-stamped)
  Onchain API)      trending   records)      each explained)    stated why)    ├─► dashboard (static board)
                        pools)                                                └─► daily brief (Markdown)
```

- **Factor scoring (0–100, model `ltr-1`)** — five named factors, each returning its score *and* the raw values behind it: Momentum (25%), Liquidity depth (20%), Turnover vs the batch's own median (20%), Trading activity (20%), Seasoning / pool age (15%).
- **Risk gate (veto, not a score deduction)** — a pool is `FLAGGED` with stated reasons if any of these fire: mint authority still held, freeze authority still held, reserve below the liquidity floor ($10K default), or top-10 holders above the concentration limit (50% default). Data the API did not provide is recorded as **unknown — never silently treated as safe**.
- **Decisions** — `WATCH` (score ≥ 70 and gate passed), `TRACK` (≥ 50), `FLAGGED` (gate veto), `IGNORE`. Every decision is one JSONL line with metrics, factor details, risk result, and the exact endpoints + fetch times it came from.
- **Daily brief** — watch list with factor breakdowns, everything the gate rejected and why, and a "Why did it move?" paragraph for the day's biggest mover, written only from logged data.

## Setup

Requirements: Node.js ≥ 18. No dependencies to install.

```bash
git clone <this repo> && cd long-tail-radar-agent
cp .env.example .env        # then put your key in .env (see below)

npm run once:sample         # offline end-to-end run on bundled sample data
npm run once                # one live cycle + brief (auto: falls back to sample if the API is unreachable)
npm start                   # continuous loop (POLL_MS apart, default 15 min)
npm run brief               # regenerate today's brief from the decision log
npm test                    # self-test: full pipeline on sample data, 17 assertions
```

Outputs land in `data/`: `decisions.jsonl`, `board.json` / `board.js`, `briefs/brief-YYYY-MM-DD.md`. Open `dashboard/index.html` in any browser (works from `file://`, no server) to see the scoreboard.

### API key

The key is read **only** from the `COINGECKO_API_KEY` environment variable (or a local `.env` file, which is git-ignored). **Never commit a key** — see `.env.example` for the tier settings (`pro` / `demo` / `public`). With no key, the agent uses the public free tier: `/coins/markets` works, but the Onchain API rejects keyless calls (HTTP 401), so in `auto` mode the agent falls back to the bundled cached sample responses and stamps `mode: "sample"` on every artifact it produces. Sample data is never presented as live.

In the hackathon workspace the granted Analyst key is kept **outside the repo** in `~/.coingecko/credentials` (mode 600) and loaded into the environment at run time — it is never copied into the project tree:

```bash
set -a; . ~/.coingecko/credentials; set +a   # provides COINGECKO_API_KEY
export COINGECKO_API_TIER=pro               # Analyst key = Pro tier (pro-api base, x-cg-pro-api-key header)
AGENT_MODE=live npm run once                # one live cycle + brief, no sample fallback
npm start                                   # continuous live loop
```

With the Analyst (Pro) key, all endpoints the agent uses — including the Onchain `new_pools` / `trending_pools` / token `info` / `top_holders` — return live data (verified 2026-12-03; see BUILDLOG.md).

## How CoinGecko API is used

CoinGecko data is the core of the product — it is the agent's only market/onchain data source:

| Endpoint | What for |
|---|---|
| `GET /onchain/networks/solana/new_pools` | The discovery feed: pools created most recently on Solana. |
| `GET /onchain/networks/solana/trending_pools` | The activity feed: pools trending by recent trading. |
| `GET /onchain/networks/solana/tokens/{address}/info` | Token facts for the risk gate, incl. mint/freeze authority when provided. |
| `GET /onchain/networks/solana/tokens/{address}/top_holders` | Holder distribution for the concentration check (optional; absence is logged as unknown). |
| `GET /coins/markets` | Market context (e.g. SOL price/volume) for the daily brief's pulse line. |

Pool records (price, reserve/liquidity, FDV, volume by window, price change by window, buy/sell counts, creation time, DEX, token identities) come from the Onchain pool objects and their included token objects. Responses are cached briefly on disk, 429s are retried with backoff, and every response is wrapped with provenance (endpoint, fetch time, live/sample mode, tier) that flows into the decision log.

## How Solana is used

The project uses **Solana onchain data**, one of the track's qualifying forms of Solana integration — no wallet, signature, payment, or program interaction is required or performed:

- The agent's entire hunting ground is Solana: every pool it scores is a Solana pool (Raydium, Pump.fun, etc.) returned by the CoinGecko Onchain API's `solana` network endpoints.
- The risk gate reasons about Solana-native token properties: SPL **mint authority** and **freeze authority** status, and the Solana holder distribution of each token.
- Dashboard detail views link each token/pool to its Solana explorer (Solscan) and GeckoTerminal pages so a judge can verify any figure against the chain in one click.
- The agent's actions are screening, scoring, alerting and reporting — all read-only with respect to the chain.

## Existing-project disclosure

This entry is a **new project built from 1 December 2026** for this hackathon. It is not a reskin of an existing product. Two elements are adapted — as ideas and skeletons, re-implemented — from the author's own earlier project **Token Radar** (a make.fun bounty entry, Nov 2026, an offline deterministic screener over a sealed DefiLlama snapshot; it used no CoinGecko API, no Solana data, and was not an agent). In line with the hackathon rules, everything is itemized:

**Built new from 1 Dec 2026 (the substance of this entry):**

- The CoinGecko data layer (`src/coingecko.js`): REST client for market + Onchain endpoints, provenance wrapping, disk cache, 429 backoff, response normalization.
- The agent itself (`src/agent.js`): the continuous fetch → score → gate → log → brief loop; it did not exist in any form before.
- The risk gate (`src/risk.js`): mint/freeze authority, liquidity floor, holder concentration — entirely new; Token Radar had no risk concept.
- The factor set as implemented (`src/factors.js`): momentum/liquidity/turnover/seasoning/activity computed from live CoinGecko pool records.
- The decision log (JSONL, provenance-stamped), the daily brief generator (`src/brief.js`), the sample-data fixtures and the self-test.
- This README and the dashboard's content and logic.

**Reused / adapted from Token Radar (author's own prior work, disclosed per the rules):**

- The *scoring-framework idea* in `lib/model.ts` of Token Radar: a small set of named factors, each computed only from the record itself, clamped into stated bands, with batch-relative measures learned from the batch's own median shrunk toward a prior. Re-implemented from scratch in `src/factors.js` for live pool data (different inputs, different factors, new code); two parameter bands (momentum clamp [-50, +100], the seasoning ramp shape) were carried over deliberately and are credited in code comments.
- The *dashboard skeleton pattern*: a static page that renders a board from a generated `board.js` data file via plain DOM, no framework, no fetch. The Token Radar dashboard's layout approach (hero, stats, ranked table, click-for-detail) informed `dashboard/`; all markup, styling and rendering code here is new and renders different data (scores, risk flags, decision log).

No third-party templates, starters, or Builder Kit recipes are used. No code from any other project is included.

## Data attribution

Market and onchain data by the [CoinGecko API](https://www.coingecko.com/en/api). This project is an independent hackathon entry and is not affiliated with or endorsed by CoinGecko or Superteam.

## License

MIT
