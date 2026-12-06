# Demo video script — Long-Tail Radar Agent (≤ 3 min)

Target: **~2 min 30 s narration** (hard cap 3:00 incl. title/outro cards).
Record after the README screenshots are captured; reuse the same screen
takes. All numbers below are from the verified live run of 2026-12-03–06
(148 cycles, 07:53 Dec 3 – 09:58 Dec 6 UTC, 40 Solana pools each
except one 17-row partial cycle at 01:00 UTC Dec 5,
mode `live` — see BUILDLOG.md and `data/decisions.jsonl`, 5897 lines,
0 fallbacks to sample).
Numbers keep growing: the soak cron adds a cycle every 30 minutes until
submission, so re-verify the tallies in `data/decisions.jsonl` on the day
of recording and update the narration if they moved.
Do NOT show the API key anywhere on screen; all artifacts shown are
already public-safe (no key in code, logs, brief or board).
Refreshed 2026-12-06 18:20 Beijing from `data/decisions.jsonl` (5897
lines): previous refresh quoted 3880 decisions / 97 cycles
— superseded. Note: a 17-row partial cycle stamped 01:00 UTC Dec 5 sits
between complete cycles and is excluded from the tallies below (all 17
were FLAGGED); the tallies count the 5880 complete-cycle lines. The
Dec 5 brief counts the partial cycle too, so its header reads 1937 pools
vs 1920 complete-cycle pools for that day.

## 0:00–0:15 — The problem (title card + dashboard wide shot)

**Say:** "Thousands of new Solana pools appear every day, and no human can
vet them all. Long-Tail Radar Agent does it on its own: it pulls live
market and onchain data from the CoinGecko API, scores every new pool, and
lets a hard risk gate veto the traps — before anything reaches you."

**Show:** `dashboard/index.html` open in a browser, full board visible
(40 rows, verdict column). Title card overlay with project name +
"CoinGecko × Superteam Long Tail Hackathon — AI Agents track".

## 0:15–0:50 — Live run, real numbers (terminal + decision log)

**Say:** "This is not a mock. The agent has run 147 live
cycles against the CoinGecko Onchain API — 5,880 real Solana pools.
130 came out WATCH, 126 TRACK, and 5,581 were flagged by the risk gate.
The gate caught mint authority still held in 5,004 pools, freeze authority
in 5,004, thin liquidity in 2,704, and concentrated holders in 610."

**Show:** terminal running `npm run once` (or the tail of
`data/decisions.jsonl`, 5897 lines) — then cut to the board filtered to
FLAGGED rows. Keep the scroll slow enough to read one line.

## 0:50–1:25 — Safety beats hype (the QI example)

**Say:** "Safety beats hype by design. The highest raw score of the day
was QTC at 92.3 out of 100 — and the gate vetoed it anyway, because its
holders were too concentrated. QI scored 91.6 and was vetoed too, with
both its mint and freeze authorities still held. A high score never
overrules a hard veto. Unknowns are never treated as safe either: for the newest
tokens, where CoinGecko returns no holder list, the gate logs the holder
check as unknown instead of passing it."

**Show:** dashboard detail view of QTC (score 92.3, FLAGGED, holder
concentration flag listed), then QI (91.6, FLAGGED, both authority flags
listed), then the brief's gate-reject section.

## 1:25–2:00 — What survives the gate (TERMINUS + SI)

**Say:** "What survives is genuinely interesting. TERMINUS scored 79.6 —
24-hour volume two million dollars, 48,000 trades — and SI scored 81.7
with half a million dollars of liquidity behind it. Each score is
explainable: five named factors, every one showing the raw values behind
it, and every decision stamped with the exact CoinGecko endpoint and fetch
time it came from."

**Show:** dashboard detail views of TERMINUS (79.6) and SI (81.7) with
factor breakdowns; click through to one Solscan/GeckoTerminal link to show
a judge can verify any figure in one click.

## 2:00–2:25 — The daily brief + how it runs

**Say:** "Every cycle writes a provenance-stamped decision log and a daily
brief — watch list, everything the gate rejected and why, and the market
pulse. It runs on its own, every 30 minutes, read-only: no wallet, no
signing, no trading, ever."

**Show:** `data/briefs/brief-2026-12-06.md` — header "Data mode: live",
tracking section, gate-reject section, market pulse line (SOL $59.37, +4.4% / 24h).
Then a quick `npm start` / README setup shot.

## 2:25–2:35 — Close (outro card)

**Say:** "Long-Tail Radar Agent — an autonomous scout for Solana's long
tail, built on the CoinGecko API. Repository and setup are in the README."

**Show:** outro card: project name, "Built for the CoinGecko × Superteam
Long Tail Hackathon", GitHub repo URL https://github.com/5337631/long-tail-radar-agent.

## Recording checklist

- [ ] Screenshots for README captured first (same takes reused here).
- [ ] Dashboard served from the **live** board (`data/board.json` from the
      2026-12-05 08:58 UTC live run — 40 rows, 39 flagged, 1 watched, 0 tracked, 0 ignored), not the archived sample. Keep this take: the latest cycle (09:58 UTC Dec 6) is 40/40 FLAGGED with no survivor to show, so re-check the board on recording day and pick a cycle with a WATCH in it.
- [ ] No key visible: never open `~/.coingecko/credentials`, `.env`, or any
      terminal history containing the key; the key string appears nowhere in
      the repo (verified by grep after the live run).
- [ ] Total runtime ≤ 3:00; export 1080p; narration in English (track
      language), on-screen text minimal.
- [ ] After recording: the code is already on GitHub at
      https://github.com/5337631/long-tail-radar-agent (18 files, verified
      2026-12-03 19:27 Beijing). If DEMO_SCRIPT.md / SUBMISSION_DRAFT.md
      were refreshed after that push, re-upload the changed files via the
      browser route before submitting, so the repo matches the video's
      numbers. Then submit via Superteam (internal target 2026-12-13;
      hard deadline 2026-12-16 07:59 Beijing).

## Numbers used (all verified 2026-12-06 18:20 Beijing, live log, 5897 lines; tallies over the 5880 complete-cycle lines)

- 5880 decisions: WATCH 130 · TRACK 126 · FLAGGED 5581 · IGNORE 43 (log total 5897 lines incl. one 17-row partial cycle, all FLAGGED)
- Flags: MINT_AUTHORITY_ACTIVE 5004 · FREEZE_AUTHORITY_ACTIVE 5004 ·
  THIN_LIQUIDITY 2704 · HOLDER_CONCENTRATION 610
- Top raw score: QTC 92.3 → FLAGGED (holder concentration veto);
  QI 91.6 → FLAGGED (mint + freeze authorities still held)
- Watch examples: TERMINUS 79.6 (Raydium, $2.2M 24h volume,
  48,417 txns at its best cycle), SI 81.7 (Raydium, $571.7K reserve,
  $1.8M 24h volume); OPCAT 81.9 WATCH in the 19:29 UTC cycle Dec 4
- Market pulse: SOL $59.37 (+4.4% / 24h), 24h volume $6.45B (brief-2026-12-06.md); Dec 4 (UTC) 1920 pools: WATCH 52 · TRACK 55 · FLAGGED 1800 · IGNORE 13; Dec 5 (UTC, full day) 1937 pools: WATCH 25 · TRACK 31 · FLAGGED 1867 · IGNORE 14; Dec 6 (UTC, so far) 800 pools: WATCH 0 · TRACK 0 · FLAGGED 795 · IGNORE 5
- Self-test: 17/17 PASS; 148 live cycles (147 complete × 40 pools + 1 partial 17-row cycle), 0 fallbacks to sample (11,794 source entries, all mode live)
- Board (recording take, 08:58 UTC Dec 5): 40 rows, 39 FLAGGED · 1 WATCH · 0 TRACK · 0 IGNORE; latest cycle (09:58 UTC Dec 6): 40 rows, 40 FLAGGED · 0 WATCH · 0 TRACK · 0 IGNORE
- Latest-cycle survivors: SI 72.6 WATCH ($448.4K reserve, $790.3K 24h volume, 2,580 txns) — from the Dec 5 board take, not the latest cycle
