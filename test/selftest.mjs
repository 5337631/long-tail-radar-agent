// Self-test: run one full agent cycle on the bundled cached sample
// responses (offline, deterministic) into a temp data dir and assert the
// whole pipeline: scoring, every risk-gate path, the decision log, the
// board data and the daily brief.

import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig, ROOT } from '../src/config.js';
import { runCycle, runBrief } from '../src/agent.js';

let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
  if (!cond) failures++;
}

const cfg = loadConfig({ AGENT_MODE: 'sample' });
cfg.dataDir = mkdtempSync(join(tmpdir(), 'ltr-test-'));

const { entries } = await runCycle(cfg);
const bySym = new Map(entries.map((e) => [e.token.symbol, e]));

check('cycle evaluates all 7 sample pools', entries.length === 7, `got ${entries.length}`);
check('every entry carries 5 explainable factors', entries.every((e) => e.factors.length === 5));
check('every entry is provenance-stamped as sample', entries.every((e) => e.sources.every((s) => s.mode === 'sample')));

check('SOLARIS (clean, strong) is WATCH and top-scored',
  bySym.get('SOLARIS')?.decision === 'WATCH' &&
  Math.max(...entries.map((e) => e.score)) === bySym.get('SOLARIS').score,
  `score ${bySym.get('SOLARIS')?.score}`);
check('RUGX flagged for live mint authority',
  bySym.get('RUGX')?.risk.flags.some((f) => f.key === 'MINT_AUTHORITY_ACTIVE'));
check('FREEZY flagged for live freeze authority',
  bySym.get('FREEZY')?.risk.flags.some((f) => f.key === 'FREEZE_AUTHORITY_ACTIVE'));
check('THIN flagged for thin liquidity',
  bySym.get('THIN')?.risk.flags.some((f) => f.key === 'THIN_LIQUIDITY'));
check('WHALE flagged for holder concentration',
  bySym.get('WHALE')?.risk.flags.some((f) => f.key === 'HOLDER_CONCENTRATION'));
check('exactly the 4 dirty pools are FLAGGED',
  entries.filter((e) => e.decision === 'FLAGGED').length === 4);
check('MEH (quiet, old, thin volume) is IGNOREd',
  bySym.get('MEH')?.decision === 'IGNORE', `score ${bySym.get('MEH')?.score}`);

const logPath = join(cfg.dataDir, 'decisions.jsonl');
const logged = readFileSync(logPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
check('decision log JSONL written with one line per pool', logged.length === 7);

const boardJs = readFileSync(join(cfg.dataDir, 'board.js'), 'utf8');
check('board.js exposes window.LTRADAR', boardJs.startsWith('window.LTRADAR ='));
const board = JSON.parse(boardJs.slice('window.LTRADAR ='.length).replace(/;\s*$/, ''));
check('board ranks 7 rows and lists 4 flagged', board.rows.length === 7 && board.flagged.length === 4);
check('dashboard files exist',
  ['index.html', 'app.js', 'app.css'].every((f) => existsSync(join(ROOT, 'dashboard', f))));

const briefPath = await runBrief(cfg, '2026-12-03');
const brief = readFileSync(briefPath, 'utf8');
check('daily brief generated', existsSync(briefPath));
check('brief names the watch pick and the gate rejects, and admits sample mode',
  brief.includes('SOLARIS') && brief.includes('MINT_AUTHORITY_ACTIVE') && brief.includes('NOT live market data'));

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
