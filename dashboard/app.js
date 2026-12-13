// LaunchScope dashboard: renders window.RADAR (written beside dashboard/ by main.ts).
// No network and no framework: the board, a filter rail, a per-protocol detail drawer
// with the model's own arithmetic, a farm plan per protocol, and the live-token set
// the radar deliberately does not rank.
(function () {
  'use strict';
  var D = window.RADAR;
  if (!D) return;
  var $ = function (id) { return document.getElementById(id); };

  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + Math.round(n);
  }
  function fmtPct(n) {
    if (n === null || n === undefined) return 'n/a';
    return (n > 0 ? '+' : '') + Number(n).toFixed(2) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.round(days) + 'd';
  }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Header statistics: the shape of the hunt, from the data itself.
  var totalImplied = D.rows.reduce(function (a, r) { return a + r.implied_value_usd; }, 0);
  var stats = [
    [String(D.protocols_size), 'protocols scanned'],
    [String(D.board_size), 'pre-token ranked'],
    [String(D.watchlist_size), 'watchlist covered'],
    [fmtUsd(totalImplied), 'total implied value'],
    [D.as_of, 'snapshot date']
  ];
  $('stats').innerHTML = stats.map(function (s) {
    return '<div class="stat"><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></div>';
  }).join('');
  $('globalmult').textContent = D.global_median_multiple.toFixed(3);

  // Category multiples table in the model card: the evidence behind M, for the
  // categories actually on the board (a multiple nobody is priced with helps no one).
  var boardCats = {};
  D.rows.forEach(function (r) { if (r.category) boardCats[r.category] = 1; });
  var mult = D.multiples.filter(function (m) { return boardCats[m.category]; }).slice(0, 12).map(function (m) {
    return '<tr><td>' + esc(m.category) + '</td><td>' + m.peers + '</td><td>' + m.median_raw.toFixed(3) + '</td><td>' + m.multiple.toFixed(3) + '</td></tr>';
  }).join('');
  $('multiples').innerHTML = '<table><tr><th>Category</th><th>Peers</th><th>Raw</th><th>Used</th></tr>' + mult + '</table>';

  // Filter options, from the rows themselves.
  var cats = {}, chains = {};
  D.rows.forEach(function (r) {
    if (r.category) cats[r.category] = 1;
    r.chains.forEach(function (c) { chains[c] = 1; });
  });
  $('category').innerHTML = '<option value="all">All categories</option>' + Object.keys(cats).sort().map(function (c) {
    return '<option>' + esc(c) + '</option>';
  }).join('');
  $('chain').innerHTML = '<option value="all">All chains</option>' + Object.keys(chains).sort().map(function (c) {
    return '<option>' + esc(c) + '</option>';
  }).join('');

  var state = { tab: 'pre' };
  function visibleRows() {
    var q = $('q').value.trim().toLowerCase();
    var cat = $('category').value, chain = $('chain').value;
    var min = Number($('mintvl').value), watchOnly = $('watchonly').checked;
    var rows = D.rows.filter(function (r) {
      if (watchOnly && !r.watchlist) return false;
      if (cat !== 'all' && r.category !== cat) return false;
      if (chain !== 'all' && r.chains.indexOf(chain) < 0) return false;
      if (r.tvl_usd < min) return false;
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.indexOf(q) < 0) return false;
      return true;
    });
    var sort = $('sort').value;
    var key = {
      implied: function (r) { return r.implied_value_usd; },
      tvl: function (r) { return r.tvl_usd; },
      growth: function (r) { return r.change_7d === null ? -1e9 : r.change_7d; },
      age: function (r) { return r.age_days === null ? -1 : r.age_days; },
      readiness: function (r) { return r.readiness; }
    }[sort];
    rows.sort(function (a, b) { return key(b) - key(a) || a.rank - b.rank; });
    return rows;
  }

  function rowHtml(r) {
    var g = r.change_7d;
    return '<tr data-slug="' + esc(r.slug) + '">' +
      '<td class="num">' + r.rank + '</td>' +
      '<td><span class="name">' + esc(r.name) + '</span><br><span class="slug">' + esc(r.slug) + '</span></td>' +
      '<td>' + (r.category ? '<span class="pill">' + esc(r.category) + '</span>' : '<span class="slug">uncategorised</span>') +
      (r.watchlist ? ' <span class="pill watch">watchlist</span>' : '') + '</td>' +
      '<td class="num">' + fmtUsd(r.tvl_usd) + '</td>' +
      '<td class="num ' + (g === null ? '' : g >= 0 ? 'up' : 'down') + '">' + fmtPct(g) + '</td>' +
      '<td class="num">' + fmtAge(r.age_days) + '</td>' +
      '<td><div class="ready"><div class="bar"><i style="width:' + r.readiness + '%"></i></div><span>' + r.readiness + '</span></div></td>' +
      '<td class="num implied">' + fmtUsd(r.implied_value_usd) + '</td></tr>';
  }

  function renderBoard() {
    var rows = visibleRows();
    $('count').textContent = 'Showing ' + rows.length + ' of ' + D.board_size + ' ranked protocols.';
    $('tablewrap').innerHTML = '<table class="grid"><thead><tr>' +
      '<th class="num">Rank</th><th>Protocol</th><th>Category</th><th class="num">TVL</th>' +
      '<th class="num">7d</th><th class="num">Age</th><th>Readiness</th><th class="num">Implied value</th>' +
      '</tr></thead><tbody>' + rows.map(rowHtml).join('') + '</tbody></table>';
    var trs = $('tablewrap').querySelectorAll('tbody tr');
    for (var i = 0; i < trs.length; i++) {
      trs[i].addEventListener('click', function () { openDetail(this.getAttribute('data-slug')); });
    }
  }

  function renderLive() {
    var rows = D.live.map(function (r) {
      return '<tr><td><span class="name">' + esc(r.name) + '</span><br><span class="slug">' + esc(r.slug) + '</span></td>' +
        '<td>' + (r.category ? '<span class="pill">' + esc(r.category) + '</span>' : '') + '</td>' +
        '<td class="num">' + fmtUsd(r.tvl_usd) + '</td>' +
        '<td class="num">' + fmtUsd(r.mcap_usd) + '</td>' +
        '<td class="num">' + (r.mcap_tvl === null ? 'n/a' : r.mcap_tvl.toFixed(3)) + '</td>' +
        '<td class="num ' + (r.change_7d === null ? '' : r.change_7d >= 0 ? 'up' : 'down') + '">' + fmtPct(r.change_7d) + '</td></tr>';
    }).join('');
    $('livewrap').innerHTML = '<p class="note">These protocols already have a token: the market has priced them, so the radar does not rank them. ' +
      'Their market-cap / TVL ratios are the peer evidence the model prices pre-token protocols with.</p>' +
      '<table class="grid"><thead><tr><th>Protocol</th><th>Category</th><th class="num">TVL</th><th class="num">Market cap</th><th class="num">MCap / TVL</th><th class="num">7d</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function openDetail(slug) {
    var r = null;
    D.rows.forEach(function (x) { if (x.slug === slug) r = x; });
    if (!r) return;
    var steps = r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var multEntry = null;
    D.multiples.forEach(function (m) { if (m.category === r.category) multEntry = m; });
    var multTrail = multEntry
      ? 'raw median ' + multEntry.median_raw.toFixed(3) + ' &rarr; capped ' + Math.min(1.25, multEntry.median_raw).toFixed(3) +
        ' &rarr; shrunk to ' + multEntry.multiple.toFixed(3) + ' (' + multEntry.peers + ' live peers' +
        (multEntry.peers <= 2 ? ', thin evidence: read M with care' : '') + ')'
      : 'no live peers in category: global median ' + D.global_median_multiple.toFixed(3);
    $('drawer').innerHTML =
      '<button class="close" id="close" type="button">Close</button>' +
      '<h2>' + esc(r.name) + '</h2>' +
      '<p class="sub">Rank #' + r.rank + ' of ' + D.board_size + ' &middot; ' + esc(r.slug) +
      (r.watchlist ? ' &middot; on the house watchlist' : ' &middot; found below the watchlist floor') + '</p>' +
      '<dl class="kv">' +
      '<dt>Implied value</dt><dd class="implied">' + fmtUsd(r.implied_value_usd) + '</dd>' +
      '<dt>TVL</dt><dd>' + fmtUsd(r.tvl_usd) + '</dd>' +
      '<dt>7d TVL change</dt><dd>' + fmtPct(r.change_7d) + '</dd>' +
      '<dt>Tracked age, no token</dt><dd>' + fmtAge(r.age_days) + (r.listed_at ? ' (tracked since ' + esc(r.listed_at) + ')' : '') + '</dd>' +
      '<dt>Category</dt><dd>' + esc(r.category || 'uncategorised') + '</dd>' +
      '<dt>Chains</dt><dd>' + esc(r.chains.join(', ') || 'none named') + '</dd>' +
      '<dt>Readiness</dt><dd>' + r.readiness + ' / 100</dd>' +
      '</dl>' +
      '<h3>How the model prices it</h3>' +
      '<dl class="kv">' +
      '<dt>TVL x M x G x A</dt><dd>' + fmtUsd(r.tvl_usd) + ' x ' + r.category_multiple.toFixed(3) + ' x ' + r.growth_multiplier.toFixed(3) + ' x ' + r.endurance_multiplier.toFixed(3) + '</dd>' +
      '<dt>M, category multiple</dt><dd>' + r.category_multiple.toFixed(3) + '<br><span class="slug">' + multTrail + '</span></dd>' +
      '<dt>G, momentum</dt><dd>' + r.growth_multiplier.toFixed(3) + '</dd>' +
      '<dt>A, endurance</dt><dd>' + r.endurance_multiplier.toFixed(3) + '</dd>' +
      '</dl>' +
      '<h3>Farm plan</h3><ol class="steps">' + steps + '</ol>' +
      '<p class="note">The implied value is this entry\u2019s own claim from the snapshot\u2019s figures, not a prediction that a token will be issued.</p>';
    $('scrim').hidden = false;
    $('drawer').hidden = false;
    $('close').addEventListener('click', closeDetail);
  }
  function closeDetail() { $('scrim').hidden = true; $('drawer').hidden = true; }
  $('scrim').addEventListener('click', closeDetail);

  ['q', 'category', 'chain', 'mintvl', 'sort'].forEach(function (id) {
    $(id).addEventListener('input', renderBoard);
    $(id).addEventListener('change', renderBoard);
  });
  $('watchonly').addEventListener('change', renderBoard);
  $('tab-pre').addEventListener('click', function () {
    state.tab = 'pre';
    $('tab-pre').className = 'tab on'; $('tab-live').className = 'tab';
    $('tablewrap').hidden = false; $('livewrap').hidden = true;
  });
  $('tab-live').addEventListener('click', function () {
    state.tab = 'live';
    $('tab-live').className = 'tab on'; $('tab-pre').className = 'tab';
    $('tablewrap').hidden = true; $('livewrap').hidden = false;
  });

  renderBoard();
  renderLive();
})();
