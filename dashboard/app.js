// Long-Tail Radar dashboard. Renders window.LTRADAR (written by the agent
// beside this page as ../data/board.js): the ranked scoreboard, the risk
// gate's rejects, one pool's full factor/risk detail, and a summary of the
// recent decision log. Plain DOM, no framework, no fetch — opens from
// file:// exactly like the Token Radar board it borrows its skeleton from.
(function () {
  'use strict';
  var B = window.LTRADAR;
  var main = document.getElementById('board');
  if (!B || !main) { main.textContent = 'No board data yet — run the agent first (npm run once).'; return; }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function usd(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function pct(n) {
    if (n === null || n === undefined || !isFinite(n)) return '<span class="flat">n/a</span>';
    var cls = n > 0.05 ? 'up' : n < -0.05 ? 'down' : 'flat';
    return '<span class="' + cls + '">' + (n > 0 ? '+' : '') + n.toFixed(1) + '%</span>';
  }
  function dec(e) { return '<span class="dec ' + e.decision + '">' + e.decision + '</span>'; }
  function explorer(addr) { return 'https://solscan.io/token/' + addr; }
  function geckoPool(e) { return 'https://www.geckoterminal.com/solana/pools/' + e.pool.address; }

  var counts = { WATCH: 0, TRACK: 0, FLAGGED: 0, IGNORE: 0 };
  B.rows.forEach(function (e) { counts[e.decision]++; });

  var html = '';
  html += '<div class="hero"><div><h1>Long-Tail Radar</h1>' +
    '<p class="tagline">An autonomous scout for Solana\'s long tail: it pulls live CoinGecko market + onchain data, ' +
    'scores every new and trending pool with an explainable factor model, and lets a hard risk gate veto the traps. ' +
    'Every number below traces to a logged CoinGecko record.</p></div>' +
    '<div class="asof"><span class="badge ' + B.mode + '">' + (B.mode === 'live' ? 'LIVE DATA' : 'SAMPLE DATA — not live') + '</span><br>' +
    'Generated ' + esc(B.generated_at) + '<br>Model ' + esc(B.model) + ' · network ' + esc(B.network) + '</div></div>';

  html += '<section class="stats">' +
    stat(B.rows.length, 'pools scored') + stat(counts.WATCH, 'on watch') +
    stat(counts.TRACK, 'tracking') + stat(counts.FLAGGED, 'flagged by risk gate') +
    stat(counts.IGNORE, 'ignored') + '</section>';

  html += '<section class="panel"><h2>Scoreboard</h2><table><thead><tr>' +
    '<th>#</th><th>Token</th><th class="num">Score</th><th></th><th class="num">Reserve</th>' +
    '<th class="num">Vol 24h</th><th class="num">Price 24h</th><th>Verdict</th></tr></thead><tbody>';
  B.rows.forEach(function (e, i) {
    html += '<tr class="row" data-i="' + i + '"><td>' + (i + 1) + '</td>' +
      '<td><b>' + esc(e.token.symbol) + '</b> <span class="flat">' + esc(e.token.name || '') + '</span></td>' +
      '<td class="num"><b>' + e.score.toFixed(1) + '</b></td>' +
      '<td><div class="scorebar"><i style="width:' + e.score + '%"></i></div></td>' +
      '<td class="num">' + usd(e.metrics.reserve_usd) + '</td>' +
      '<td class="num">' + usd(e.metrics.volume_h24) + '</td>' +
      '<td class="num">' + pct(e.metrics.price_change_h24) + '</td>' +
      '<td>' + dec(e) + '</td></tr>';
  });
  html += '</tbody></table><div id="detail"></div></section>';

  html += '<section class="panel"><h2>Risk gate — flagged pools</h2>';
  if (!B.flagged.length) html += '<p>No pool tripped the risk gate in the latest cycle.</p>';
  B.flagged.forEach(function (e) {
    html += '<p><b>' + esc(e.token.symbol) + '</b> (score ' + e.score.toFixed(1) + ')' +
      e.risk.flags.map(function (f) { return '<span class="flag">⛔ ' + esc(f.key) + ' — ' + esc(f.detail) + '</span>'; }).join('') +
      e.risk.unknowns.map(function (u) { return '<span class="unknown">? ' + esc(u) + '</span>'; }).join('') + '</p>';
  });
  html += '</section>';

  html += '<section class="panel"><h2>Decision log — latest entries</h2>';
  B.recent.slice(0, 10).forEach(function (e) {
    html += '<div class="logline"><time>' + esc(e.ts) + '</time>' + dec(e) +
      ' <b>' + esc(e.token.symbol) + '</b> score ' + e.score.toFixed(1) +
      ' — sources: ' + e.sources.map(function (s) { return esc(s.endpoint) + ' [' + esc(s.mode) + ']'; }).join('; ') + '</div>';
  });
  html += '</section>';

  html += '<footer>Data: CoinGecko API (market + Onchain) — see "Powered by CoinGecko" attribution in the README. ' +
    'Read-only research agent: no wallet, no trading. Scores are a screening aid, not investment advice.</footer>';

  main.innerHTML = html;
  main.setAttribute('aria-busy', 'false');

  function stat(v, label) { return '<div class="stat"><b>' + v + '</b><span>' + label + '</span></div>'; }

  main.addEventListener('click', function (ev) {
    var tr = ev.target.closest('tr.row');
    if (!tr) return;
    var e = B.rows[Number(tr.dataset.i)];
    var d = document.getElementById('detail');
    var rows = e.factors.map(function (f) {
      return '<tr><td>' + esc(f.label) + ' (w ' + f.weight + ')</td><td class="num">' + (f.score * 100).toFixed(0) + '/100</td><td>' + esc(f.detail) + '</td></tr>';
    }).join('');
    d.innerHTML = '<div class="detail"><h3>' + esc(e.token.symbol) + ' — ' + esc(e.token.name || '') + ' · ' + dec(e) + '</h3>' +
      '<p class="mono">token ' + esc(e.token.address) + '<br>pool ' + esc(e.pool.address) + ' (' + esc(e.pool.dex || '?') + '), created ' + esc(e.pool.created_at) + '</p>' +
      '<table class="factors">' + rows + '</table>' +
      '<p>Risk: ' + (e.risk.passed ? 'passed' : e.risk.flags.map(function (f) { return '<span class="flag">' + esc(f.key) + '</span>'; }).join(' ')) +
      (e.risk.holder_share_top10 !== null ? ' · top-10 holder share ' + (e.risk.holder_share_top10 * 100).toFixed(1) + '%' : '') + '</p>' +
      '<p><a href="' + explorer(e.token.address) + '" target="_blank" rel="noopener">Solscan</a> · ' +
      '<a href="' + geckoPool(e) + '" target="_blank" rel="noopener">GeckoTerminal pool</a></p></div>';
    d.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
})();
