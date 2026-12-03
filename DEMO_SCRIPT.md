# Demo video script — Long-Tail Radar Agent (≤ 3 min)

Target: **~2 min 30 s narration** (hard cap 3:00 incl. title/outro cards).
Record after the README screenshots are captured; reuse the same screen
takes. All numbers below are from the verified live run of 2026-12-03
(5 cycles, 07:53 / 07:55 / 07:56 / 10:55 / 10:58 UTC, 40 Solana pools each,
mode `live` — see BUILDLOG.md and `data/decisions.jsonl`, 200 lines).
Numbers keep growing: the soak cron adds a cycle every 30 minutes until
submission, so re-verify the tallies in `data/decisions.jsonl` on the day
of recording and update the narration if they moved.
Do NOT show the API key anywhere on screen; all artifacts shown are
already public-safe (no key in code, logs, brief or board).

## 0:00–0:15 — The problem (title card + dashboard wide shot)

**Say:** "Thousands of new Solana pools appear every day, and no human can
vet them all. Long-Tail Radar Agent does it on its own: it pulls live
market and onchain data from the CoinGecko API, scores every new pool, and
lets a hard risk gate veto the traps — before anything reaches you."

**Show:** `dashboard/index.html` open in a browser, full board visible
(40 rows, verdict column). Title card overlay with project name +
"CoinGecko × Superteam Long Tail Hackathon — AI Agents track".

## 0:15–0:50 — Live run, real numbers (terminal + decision log)

**Say:** "This is not a mock. On December 3rd the agent ran five live
cycles against the CoinGecko Onchain API — 200 real Solana pools. Ten came
out WATCH, five TRACK, and 184 were flagged by the risk gate. The gate
caught mint authority still held in 172 pools, freeze authority in 172,
thin liquidity in 96."

**Show:** terminal running `npm run once` (or the tail of
`data/decisions.jsonl`, 200 lines) — then cut to the board filtered to
FLAGGED rows. Keep the scroll slow enough to read one line.

## 0:50–1:25 — Safety beats hype (the QI example)

**Say:** "Safety beats hype by design. The highest raw score of the day
was QI at 91 out of 100 — and the gate vetoed it anyway, because its mint
and freeze authorities were still held. A high score never overrules a
hard veto. Unknowns are never treated as safe either: for the newest
tokens, where CoinGecko returns no holder list, the gate logs the holder
check as unknown instead of passing it."

**Show:** dashboard detail view of QI (score 91.1, FLAGGED, both authority
flags listed), then the brief's gate-reject section.

## 1:25–2:00 — What survives the gate (TERMINUS + SI)

**Say:** "What survives is genuinely interesting. TERMINUS scored 79 —
24-hour volume two million dollars, 46,000 trades — and SI scored 77.3
with half a million dollars of liquidity behind it. Each score is
explainable: five named factors, every one showing the raw values behind
it, and every decision stamped with the exact CoinGecko endpoint and fetch
time it came from."

**Show:** dashboard detail views of TERMINUS (79.0) and SI (77.3) with
factor breakdowns; click through to one Solscan/GeckoTerminal link to show
a judge can verify any figure in one click.

## 2:00–2:25 — The daily brief + how it runs

**Say:** "Every cycle writes a provenance-stamped decision log and a daily
brief — watch list, everything the gate rejected and why, and the market
pulse. It runs on its own, every 30 minutes, read-only: no wallet, no
signing, no trading, ever."

**Show:** `data/briefs/brief-2026-12-03.md` — header "Data mode: live",
watch list, gate-reject section, market pulse line (SOL $64.49, −10.6% / 24h).
Then a quick `npm start` / README setup shot.

## 2:25–2:35 — Close (outro card)

**Say:** "Long-Tail Radar Agent — an autonomous scout for Solana's long
tail, built on the CoinGecko API. Repository and setup are in the README."

**Show:** outro card: project name, "Built for the CoinGecko × Superteam
Long Tail Hackathon", GitHub repo URL https://github.com/5337631/long-tail-radar-agent.

## Recording checklist

- [ ] Screenshots for README captured first (same takes reused here).
- [ ] Dashboard served from the **live** board (`data/board.json` from the
      2026-12-03 live run — 40 rows, 37 flagged), not the archived sample.
- [ ] No key visible: never open `~/.coingecko/credentials`, `.env`, or any
      terminal history containing the key; the key string appears nowhere in
      the repo (verified by grep after the live run).
- [ ] Total runtime ≤ 3:00; export 1080p; narration in English (track
      language), on-screen text minimal.
- [ ] After recording: the GitHub repo exists at
      https://github.com/5337631/long-tail-radar-agent but the code has NOT
      been pushed to it yet (checked 2026-12-03 19:18 Beijing: repo page
      says "This repository is empty"; local git has no remote and no
      stored GitHub credentials, `gh` is not logged in). Push the code
      first — browser upload is the established route here — verify the
      file list on github.com, then submit via Superteam (internal target
      2026-12-13; hard deadline 2026-12-16 07:59 Beijing).

## Numbers used (all verified 2026-12-03 19:18 Beijing, live log, 200 lines)

- 200 decisions: WATCH 10 · TRACK 5 · FLAGGED 184 · IGNORE 1
- Flags: MINT_AUTHORITY_ACTIVE 172 · FREEZE_AUTHORITY_ACTIVE 172 ·
  THIN_LIQUIDITY 96 · HOLDER_CONCENTRATION 14
- Top raw score: QI 91.1 → FLAGGED (veto overrules momentum)
- Watch examples: TERMINUS 79.0 (Raydium, +514.2% / 24h, $2.1M 24h volume,
  46,688 txns), SI 77.3 (Raydium, $539.4K reserve, $1.6M 24h volume)
- Market pulse: SOL $64.49 (−10.6% / 24h), 24h volume $4.89B
- Self-test: 17/17 PASS; 5 live cycles, 40 pools each, 0 fallbacks to sample
- Board (latest cycle): 40 rows, 37 FLAGGED · 2 WATCH · 1 TRACK
