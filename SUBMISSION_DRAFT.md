# Superteam Submission Draft — Long-Tail Radar Agent

Draft for the CoinGecko × Superteam "Long Tail" Hackathon, **AI Agents track**.
Submission deadline: 2026-12-15 23:59 UTC. English version is the one to paste
into the Earn submission form; the Chinese version below is a reference copy.
Do not submit from this file without a final human review.

---

## EN — Submission form text

### Project name
Long-Tail Radar Agent

### Tagline (one line)
An autonomous scout for Solana's long tail: it scores every new and trending pool with live CoinGecko data, lets a hard risk gate veto the traps, and logs every decision with its data provenance.

### Track
AI Agents

### Links
- GitHub (public): https://github.com/5337631/long-tail-radar-agent
- Demo: the repository itself — clone it and open `dashboard/index.html` after one run (the agent is a headless research/monitoring agent; per the track rules a repo link serves as the demo). Quick start in the README.
- Demo video (≤3 min): _to be added before submission_

### What it does (description)
Thousands of new Solana pools appear every day and no human can vet them all. Long-Tail Radar Agent runs on its own, around the clock: it continuously pulls live market and onchain data from the CoinGecko API, scores every new and trending Solana pool with an explainable five-factor model (momentum, liquidity depth, turnover vs. the batch median, trading activity, pool age — each factor reports its score and the raw values behind it), and passes every candidate through a hard risk gate that vetoes pools with live mint or freeze authority, paper-thin liquidity, or concentrated holders. Every decision (WATCH / TRACK / FLAGGED / IGNORE) is written to a provenance-stamped JSONL log — metrics, factor breakdown, gate result, and the exact CoinGecko endpoints and fetch times it came from — and rendered into a static dashboard and a daily brief, including a "Why did it move?" note for the day's biggest mover, written only from logged data.

It is a research / monitoring / reporting agent, a category the track FAQ explicitly welcomes. It is read-only by design: it never connects a wallet, never signs, never trades, never moves funds. Data the API does not provide is recorded as unknown — never silently treated as safe.

Reliability evidence: the agent has been running live cycles against the CoinGecko Analyst (Pro) API since 3 Dec 2026 (5,880 live decisions logged across 147 complete half-hourly cycles through 6 Dec 2026, 09:58 UTC — 5,897 lines in the log including one 17-row partial cycle — soak cycles continuing every 30 minutes), with zero sample data mixed into the live log — in the one case where live endpoints were unreachable during development, the agent fell back to bundled sample responses and stamped `mode: "sample"` on every artifact rather than dressing samples up as live.

### How CoinGecko API is used
CoinGecko data is the core of the product and the agent's only market/onchain data source (Analyst plan, Pro API, key held only in an environment variable — never committed):

- `GET /onchain/networks/solana/new_pools` — discovery feed: the most recently created Solana pools.
- `GET /onchain/networks/solana/trending_pools` — activity feed: pools trending by recent trading.
- `GET /onchain/networks/solana/tokens/{address}/info` — token facts for the risk gate, including mint/freeze authority status.
- `GET /onchain/networks/solana/tokens/{address}/top_holders` — holder distribution for the concentration check (absence is logged as unknown).
- `GET /coins/markets` — market context (e.g. SOL price/volume) for the daily brief's pulse line.

Every API response is wrapped with provenance (endpoint, fetch time, live/sample mode, tier) that flows into the decision log, so every number the agent publishes traces back to a specific CoinGecko record. Responses are briefly cached on disk and 429s are retried with backoff. Data by the CoinGecko API (https://www.coingecko.com/en/api).

### How Solana is used
This project uses Solana onchain data, one of the track's qualifying forms of Solana integration:

- The agent's entire hunting ground is Solana: every pool it scores is a Solana pool (Raydium, Pump.fun, etc.) returned by the CoinGecko Onchain API's `solana` network endpoints.
- The risk gate reasons about Solana-native token properties: SPL mint authority and freeze authority status, and each token's Solana holder distribution.
- Dashboard detail views link every token/pool to its Solscan and GeckoTerminal pages, so any figure can be verified against the chain in one click.
- The agent's actions are screening, scoring, alerting and reporting — all read-only with respect to the chain. No wallet connection, signature, payment or program interaction is required or performed.

### Existing-project disclosure (what was built from 1 Dec 2026)
This entry is a new project built from 1 December 2026 for this hackathon; it is not a reskin of an existing product. Two elements are adapted — as ideas and skeletons, re-implemented — from my own earlier project Token Radar (a make.fun bounty entry, Nov 2026: an offline deterministic screener over a sealed DefiLlama snapshot; it used no CoinGecko API, no Solana data, and was not an agent). Itemized, matching the README:

Built new from 1 Dec 2026 (the substance of this entry):
- The CoinGecko data layer (`src/coingecko.js`): REST client for market + Onchain endpoints, provenance wrapping, disk cache, 429 backoff, response normalization.
- The agent itself (`src/agent.js`): the continuous fetch → score → gate → log → brief loop; it did not exist in any form before.
- The risk gate (`src/risk.js`): mint/freeze authority, liquidity floor, holder concentration — entirely new; Token Radar had no risk concept.
- The factor set as implemented (`src/factors.js`), computed from live CoinGecko pool records.
- The provenance-stamped decision log, the daily brief generator (`src/brief.js`), the sample-data fixtures and the self-test.
- The README and the dashboard's content and logic.

Reused / adapted from Token Radar (my own prior work, disclosed per the rules):
- The scoring-framework idea in Token Radar's `lib/model.ts`: named factors computed only from the record itself, clamped into stated bands, batch-relative measures learned from the batch's own median shrunk toward a prior. Re-implemented from scratch in `src/factors.js` for live pool data (different inputs, different factors, new code); two parameter bands (the momentum clamp [-50, +100] and the seasoning ramp shape) were carried over deliberately and are credited in code comments.
- The dashboard skeleton pattern: a static page rendering a board from a generated `board.js` data file via plain DOM, no framework, no fetch. Token Radar's layout approach (hero, stats, ranked table, click-for-detail) informed `dashboard/`; all markup, styling and rendering code here is new and renders different data (scores, risk flags, decision log).

No third-party templates, starters, or Builder Kit recipes are used. No code from any other project is included.

### Team / contact
- Builder: Agnes Kondo (Superteam: @agens)
- X: @Aeontto
- GitHub: 5337631

---

## 中文版（参考，不提交）

### 项目名
Long-Tail Radar Agent（长尾雷达 Agent）

### 一句话简介
Solana 长尾代币的自主侦察 Agent：用 CoinGecko 实时数据给每个新池/趋势池打分，用硬性风险门否决陷阱，所有决策连同数据出处一起落日志。

### 赛道
AI Agents

### 链接
- GitHub（公开）：https://github.com/5337631/long-tail-radar-agent
- Demo：仓库本身——克隆后跑一轮，打开 `dashboard/index.html`（无头研究/监控型 Agent，按赛道规则可用仓库链接作 demo）；快速开始见 README。
- 演示视频（≤3 分钟）：_提交前补上_

### 项目简介
Solana 每天出现成千上万个新池，没人能逐个甄别。Long-Tail Radar Agent 全天候自主运行：持续拉 CoinGecko API 的实时行情与链上数据，用可解释的五因子模型（动量、流动性深度、相对批次中位数的换手率、交易活跃度、池龄——每个因子都给出分数和背后的原始数值）给每个 Solana 新池与趋势池评分，再让硬性风险门逐一过筛：增发/冻结权限未放弃、流动性过薄、持有人过度集中的池子直接否决并写明理由。每条决策（WATCH / TRACK / FLAGGED / IGNORE）都写入带出处戳的 JSONL 日志——指标、因子拆解、风险门结果、以及所用的 CoinGecko 端点与抓取时间——并生成静态看板和每日简报，简报含当天最大异动代币的「为什么涨/跌」段落，只用日志里的数据说话。

这是研究/监控/报告型 Agent（赛道 FAQ 明示欢迎的类型）。设计上只读：不连钱包、不签名、不交易、不碰资金。API 没给的数据记为「未知」，绝不当作安全蒙混过去。

可靠性证据：自 2026-12-03 起已用 CoinGecko Analyst（Pro）API 持续跑 live 周期（截至 12 月 6 日 09:58 UTC 共落 5,880 条 live 决策，共 147 轮完整半小时周期，日志共 5,897 行含一轮 17 行的部分周期，此后每 30 分钟一轮 soak），live 日志零样例混入——开发中唯一一次 live 端点不可达时，Agent 回退到内置样例数据并在所有产物上打 `mode: "sample"` 戳，没有拿样例冒充实时。

### CoinGecko API 的作用
CoinGecko 数据是产品的核心，也是 Agent 唯一的市场/链上数据来源（Analyst 计划，Pro API，key 只存环境变量、从未进仓库）：
- `GET /onchain/networks/solana/new_pools`——发现流：最新创建的 Solana 池。
- `GET /onchain/networks/solana/trending_pools`——活跃流：按近期交易热度的趋势池。
- `GET /onchain/networks/solana/tokens/{address}/info`——风险门用的代币事实，含增发/冻结权限状态。
- `GET /onchain/networks/solana/tokens/{address}/top_holders`——持有人分布，用于集中度检查（缺失记为未知）。
- `GET /coins/markets`——市场背景（如 SOL 价格/成交量），用于简报的行情脉搏行。

每个 API 响应都被包上出处（端点、抓取时间、live/样例模式、档位）并流入决策日志，Agent 发布的每个数字都能溯源到一条具体的 CoinGecko 记录。响应带短期磁盘缓存，429 带退避重试。数据来源：CoinGecko API。

### Solana 的用法
本项目使用 Solana 链上数据（赛道认可的 Solana 集成形式之一）：
- Agent 的整个猎场就是 Solana：它评分的每个池都是 CoinGecko Onchain API 的 `solana` 网络端点返回的 Solana 池（Raydium、Pump.fun 等）。
- 风险门针对 Solana 原生代币属性推理：SPL 增发权限与冻结权限状态、每个代币的 Solana 持有人分布。
- 看板详情页把每个代币/池子链到 Solscan 与 GeckoTerminal，任何数字都能一键对链核验。
- Agent 的动作只有筛选、评分、告警、报告——对链只读。不需要也不进行钱包连接、签名、付款或程序交互。

### 既有项目披露（12 月 1 日起新建了什么）
本作品是 2026 年 12 月 1 日起为本次黑客松新建的项目，不是既有产品的换皮。有两个元素改编自我本人的旧作 Token Radar（2026 年 11 月的 make.fun 赏金作品：基于密封 DefiLlama 快照的离线确定性筛选器；不用 CoinGecko API、不用 Solana 数据、也不是 Agent）——只借思想与骨架、全部重写实现。逐项如下，与 README 口径一致：

2026 年 12 月 1 日起新建（本作品的主体）：
- CoinGecko 数据层（`src/coingecko.js`）：行情＋Onchain 端点的 REST 客户端、出处包装、磁盘缓存、429 退避、响应归一化。
- Agent 本体（`src/agent.js`）：抓取→评分→风险门→日志→简报的持续主循环，此前不存在任何形式。
- 风险门（`src/risk.js`）：增发/冻结权限、流动性下限、持有人集中度——全新；Token Radar 没有风险概念。
- 因子集的具体实现（`src/factors.js`），基于 CoinGecko 实时池记录计算。
- 带出处戳的决策日志、每日简报生成器（`src/brief.js`）、样例数据夹具与自测。
- README 与看板的全部内容与逻辑。

复用/改编自 Token Radar（本人旧作，按规则披露）：
- Token Radar `lib/model.ts` 的评分框架思想：命名的因子、只用记录本身计算、钳制到明示区间、批次相对量从批次自身中位数学习并向先验收缩。已在 `src/factors.js` 中针对实时池数据从零重写（输入不同、因子不同、代码全新）；两个参数区间（动量钳制 [-50, +100]、沉淀期斜坡形状）有意沿用并在代码注释中注明出处。
- 看板骨架模式：静态页用生成的 `board.js` 数据文件经原生 DOM 渲染，无框架、无 fetch。Token Radar 的布局思路（头图、统计、排名表、点击看详情）启发了 `dashboard/`；此处全部标记、样式与渲染代码均为新写，渲染的数据也不同（分数、风险标记、决策日志）。

未使用任何第三方模板、starter 或 Builder Kit 示例，未包含任何其他项目的代码。

### 团队/联系
- 作者：Agnes Kondo（Superteam：@agens）
- X：@Aeontto
- GitHub：5337631
