/* Sky Blue: Market Quest - local leaderboard: Quest Score, rival ladder, personal records, top days.
 * Everything is stored on this device only (State.d.days, scoreHist, passed, lbSeen). */
(function () {
  'use strict';
  var G = window.Game = window.Game || {}, h = G.h, UI = G.UI, ST = G.State, fmt = G.fmt;
  var LB = G.Leaderboard = {};

  // Fun, fictional rivals with fixed scores.
  LB.RIVALS = [
    { id: 'penny', name: 'Penny the Piggy', em: '🐷', score: 60 },
    { id: 'fomo', name: 'Fomo the Fox', em: '🦊', score: 120 },
    { id: 'chip', name: 'Chip the Hamster', em: '🐹', score: 350 },
    { id: 'benny', name: 'Benny Bear', em: '🐻', score: 700 },
    { id: 'bolt', name: 'Bolt the Bull', em: '🐂', score: 1200 },
    { id: 'olive', name: 'Olive the Owl', em: '🦉', score: 1800 },
    { id: 'pearl', name: 'Grandma Pearl', em: '👵', score: 2800 },
    { id: 'wally', name: 'Wally the Whale', em: '🐋', score: 3200 }
  ];

  function letterFor(s) { return s >= 85 ? 'A' : s >= 70 ? 'B' : s >= 55 ? 'C' : s >= 40 ? 'D' : 'F'; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function keys(o) { return Object.keys(o || {}); }

  // Quest Score = XP + 25 per badge + 5 per word learned + 10 per A-grade trade
  LB.score = function () {
    var d = ST.d, a = 0;
    (d.trades || []).forEach(function (t) { if (t.letter === 'A') a++; });
    return Math.round(d.xp + 25 * keys(d.badges).length + 5 * keys(d.words).length + 10 * a);
  };

  LB.snap = function () {
    var d = ST.d, sc = LB.score(), hist = d.scoreHist = d.scoreHist || [], last = hist[hist.length - 1];
    if (last && last.score === sc) return;
    hist.push({ at: Date.now(), score: sc });
    if (hist.length > 120) hist.shift();
    ST.save();
  };

  // Called from Desk.endDay. Returns a list of record lines for the summary (may be empty).
  LB.recordDay = function (S, pnl) {
    var closed = S.closed || [], d = ST.d, recs = [];
    if (!closed.length) return recs;
    var avg = closed.reduce(function (a, t) { return a + t.score; }, 0) / closed.length;
    var best = closed.reduce(function (m, t) { return Math.max(m, t.pnl); }, -Infinity);
    var days = d.days = d.days || [];
    if (days.length) {
      var topScore = days.reduce(function (m, x) { return Math.max(m, x.score); }, -Infinity);
      var topPnl = days.reduce(function (m, x) { return Math.max(m, x.pnl); }, -Infinity);
      if (avg > topScore) recs.push('Best grades yet');
      if (r2(pnl) > topPnl) recs.push('Most profit in a day');
    }
    days.push({ at: Date.now(), day: S.dayIdx, pnl: r2(pnl), trades: closed.length, score: Math.round(avg * 10) / 10, letter: letterFor(avg), best: r2(best), mode: (S.cfg && S.cfg.mode) || 'free' });
    if (days.length > 200) days.shift();
    ST.save();
    LB.snap();
    return recs;
  };

  // ---------- ladder maths ----------
  function ladder(score) {
    var rows = LB.RIVALS.map(function (r) { return { id: r.id, name: r.name, em: r.em, score: r.score, me: false }; });
    rows.push({ id: 'me', name: 'Sky Blue (you)', score: score, me: true });
    rows.sort(function (a, b) { return b.score - a.score || (a.me ? -1 : b.me ? 1 : 0); });
    return rows;
  }

  function shortDate(at) { try { return new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); } catch (e) { return ''; } }

  // ---------- screen ----------
  // Builds the leaderboard into `root`. `onBack` is called by the Map button.
  LB.screen = function (root, onBack) {
    var d = ST.d, seen = d.lbSeen || 0;
    LB.snap();
    var score = LB.score();
    function isNew(t) { return seen > 0 && t > seen; }

    root.appendChild(h('div', { cls: 'topbar' },
      h('button', { cls: 'btn ghost sm', text: '◀ Map', on: { click: onBack } }),
      h('h2', { text: '🏆 Leaderboard' }),
      h('span', { cls: 'pill gold', text: '⭐ ' + score.toLocaleString('en-US') + ' Quest Score' })));

    // ---- Quest Ladder ----
    var rows = ladder(score), myIdx = 0;
    rows.forEach(function (r, i) { if (r.me) myIdx = i; });
    var above = null, below = null;
    LB.RIVALS.forEach(function (r) {
      if (r.score > score && (!above || r.score < above.score)) above = r;
      if (r.score <= score && (!below || r.score > below.score)) below = r;
    });
    var ladCard = h('div', { cls: 'card lb-card' }, h('h3', { text: '🪜 Quest Ladder' }));
    if (above) {
      var lo = below ? below.score : 0, pct = Math.max(0, Math.min(1, (score - lo) / (above.score - lo)));
      ladCard.appendChild(h('div', { cls: 'lb-next' },
        h('div', { cls: 'lb-nexttxt', text: 'Next up: pass ' + above.em + ' ' + above.name + ' — ' + (above.score - score).toLocaleString('en-US') + ' point' + (above.score - score === 1 ? '' : 's') + ' to go' }),
        h('div', { cls: 'bar gold', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(pct * 100)) }, h('i', { style: { width: Math.round(pct * 100) + '%' } }))));
    } else {
      ladCard.appendChild(h('div', { cls: 'callout lb-top selectable', text: '👑 You are #1 on the Quest Ladder! Even Wally the Whale is looking up at you. Keep trading smart!' }));
    }
    var list = h('ol', { cls: 'lb-list' });
    rows.forEach(function (r, i) {
      var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '';
      list.appendChild(h('li', { cls: 'lb-row' + (r.me ? ' me' : '') },
        h('span', { cls: 'lb-rank', text: medal || String(i + 1) }),
        h('span', { cls: 'lb-av' }, r.me ? h('span', { cls: 'lb-sky', html: G.Sky.svg({ expr: 'happy' }) }) : h('span', { text: r.em, 'aria-hidden': 'true' })),
        h('span', { cls: 'lb-name', text: r.name }),
        h('b', { cls: 'lb-pts', text: r.score.toLocaleString('en-US') })));
    });
    ladCard.appendChild(list);
    ladCard.appendChild(h('p', { cls: 'small mute selectable lb-how', text: 'How to earn points: gain XP, collect badges (+25 each), learn new words (+5 each) and close A-grade trades (+10 each).' }));
    root.appendChild(ladCard);

    // passed-a-rival celebration (once per rival)
    d.passed = d.passed || {};
    var newly = LB.RIVALS.filter(function (r) { return r.score <= score && !d.passed[r.id]; });
    if (newly.length) {
      newly.forEach(function (r) { d.passed[r.id] = Date.now(); });
      var names = newly.map(function (r) { return r.name; });
      setTimeout(function () {
        UI.toast('You passed ' + (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0]) + '!', 'good', 4500);
        UI.sfx('levelup'); UI.confetti(60);
      }, 400);
    }

    // ---- Personal Records ----
    var days = d.days || [], tr = d.trades || [], st = d.stats || {};
    var bestDay = null, bestTrade = null, greenN = 0, greenAt = 0;
    days.forEach(function (x) {
      if (!bestDay || x.pnl > bestDay.pnl) bestDay = x;
      if (x.pnl > 0) { greenN++; greenAt = Math.max(greenAt, x.at); }
    });
    var tBest = null;
    tr.forEach(function (t) { if (tBest === null || t.pnl > tBest) tBest = t.pnl; });
    var dBest = null, dBestAt = 0;
    days.forEach(function (x) { if (dBest === null || x.best > dBest) { dBest = x.best; dBestAt = x.at; } });
    var bestTradeVal = tBest === null ? dBest : (dBest === null ? tBest : Math.max(tBest, dBest));
    var tradeAt = (dBest !== null && bestTradeVal !== null && dBest >= bestTradeVal - 0.005) ? dBestAt : 0;
    var acc = G.Skill.accuracy(), qn = d.skill && d.skill.answers ? d.skill.answers.length : 0;
    var words = keys(d.words).length, wordsTotal = keys(G.GLOSSARY).length;
    var badgeN = keys(d.badges).length, badgeTotal = keys(G.BADGES).length, badgeAt = 0;
    keys(d.badges).forEach(function (k) { if (d.badges[k] > badgeAt) badgeAt = d.badges[k]; });
    var NONE = '—';
    var tiles = [
      { em: '💰', v: bestDay ? fmt.sgn(bestDay.pnl, 0) : NONE, c: bestDay ? fmt.cls(bestDay.pnl) : '', l: 'Best day P&L', t: bestDay ? bestDay.at : 0 },
      { em: '🎯', v: bestTradeVal === null ? NONE : fmt.sgn(bestTradeVal, 0), c: bestTradeVal === null ? '' : fmt.cls(bestTradeVal), l: 'Best single trade', t: tradeAt },
      { em: '💎', v: st.bestStreakA ? String(st.bestStreakA) : NONE, c: '', l: 'Longest A-grade streak', t: st.bestStreakAt || 0 },
      { em: '📈', v: days.length ? String(greenN) : NONE, c: '', l: 'Green days', t: greenAt },
      { em: '🧠', v: (acc === null || qn < 3) ? NONE : Math.round(acc * 100) + '%', c: '', l: 'Recent quiz accuracy', t: 0 },
      { em: '📖', v: words + ' / ' + wordsTotal, c: '', l: 'Words learned', t: 0 },
      { em: '🏅', v: badgeN + ' / ' + badgeTotal, c: '', l: 'Badges earned', t: badgeAt }
    ];
    var grid = h('div', { cls: 'lb-tiles' });
    tiles.forEach(function (t) {
      grid.appendChild(h('div', { cls: 'lb-tile' },
        isNew(t.t) ? h('span', { cls: 'lb-new', text: 'NEW' }) : null,
        h('div', { cls: 'lb-em', text: t.em, 'aria-hidden': 'true' }),
        h('b', { cls: 'lb-val ' + t.c, text: t.v }),
        h('span', { cls: 'lb-lbl', text: t.l })));
    });
    root.appendChild(h('div', { cls: 'card lb-card' }, h('h3', { text: '⭐ Personal Records' }), grid));

    // ---- Top Trading Days ----
    var mode = 'grade', body = h('div', { cls: 'lb-days' });
    var tabG = h('button', { text: 'Best grades', on: { click: function () { mode = 'grade'; draw(); } } });
    var tabP = h('button', { text: 'Most profit', on: { click: function () { mode = 'pnl'; draw(); } } });
    function draw() {
      tabG.className = mode === 'grade' ? 'on' : ''; tabP.className = mode === 'pnl' ? 'on' : '';
      tabG.setAttribute('aria-pressed', mode === 'grade' ? 'true' : 'false'); tabP.setAttribute('aria-pressed', mode === 'pnl' ? 'true' : 'false');
      body.innerHTML = '';
      if (!days.length) { body.appendChild(h('p', { cls: 'mute lb-empty', text: 'Finish a day at the trading desk to get on the board!' })); return; }
      var sorted = days.slice().sort(mode === 'grade' ? function (a, b) { return b.score - a.score || b.pnl - a.pnl; } : function (a, b) { return b.pnl - a.pnl; }).slice(0, 10);
      sorted.forEach(function (x, i) {
        body.appendChild(h('div', { cls: 'lb-day' },
          h('span', { cls: 'lb-rank', text: String(i + 1) }),
          h('span', { cls: 'lb-date', text: shortDate(x.at) }),
          h('span', { cls: 'grade ' + x.letter, text: x.letter }),
          h('span', { cls: 'lb-tr small mute', text: x.trades + ' trade' + (x.trades === 1 ? '' : 's') }),
          h('b', { cls: 'lb-pnl ' + fmt.cls(x.pnl), text: fmt.sgn(x.pnl, 0) })));
      });
    }
    root.appendChild(h('div', { cls: 'card lb-card' },
      h('div', { cls: 'row sp' }, h('h3', { text: '📅 Top Trading Days' }), h('div', { cls: 'seg lb-seg' }, tabG, tabP)),
      body,
      h('p', { cls: 'small mute selectable', text: 'Grades come first: a great-process day beats a lucky day.' })));
    draw();

    // ---- Score over time ----
    var hist = d.scoreHist || [], chart;
    if (hist.length >= 2) {
      var W = 600, H = 180, P = 14, min = Infinity, max = -Infinity;
      hist.forEach(function (p) { min = Math.min(min, p.score); max = Math.max(max, p.score); });
      if (max === min) { max += 1; min -= 1; }
      var pts = hist.map(function (p, i) { return [P + (W - 2 * P) * i / (hist.length - 1), H - P - (H - 2 * P) * (p.score - min) / (max - min)]; });
      var line = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      var lastP = pts[pts.length - 1];
      chart = h('div', { cls: 'lb-chart' });
      chart.appendChild(h('div', { cls: 'lb-plot', html: '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Quest Score over time, from ' + hist[0].score + ' to ' + hist[hist.length - 1].score + '">' +
        '<line x1="' + P + '" y1="' + (H - P) + '" x2="' + (W - P) + '" y2="' + (H - P) + '" stroke="var(--line)" stroke-width="2" vector-effect="non-scaling-stroke"/>' +
        '<polygon points="' + P + ',' + (H - P) + ' ' + line + ' ' + lastP[0].toFixed(1) + ',' + (H - P) + '" fill="var(--sky)" opacity=".15"/>' +
        '<polyline points="' + line + '" fill="none" stroke="var(--sky-d)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>' +
        '<span class="lb-dot" style="left:' + (100 * lastP[0] / W).toFixed(2) + '%;top:' + (100 * lastP[1] / H).toFixed(2) + '%"></span>' }));
      chart.appendChild(h('div', { cls: 'row sp small mute' }, h('span', { text: shortDate(hist[0].at) + ': ' + hist[0].score }), h('span', { text: 'Now: ' + hist[hist.length - 1].score })));
    } else {
      chart = h('p', { cls: 'mute lb-empty', text: 'Keep playing and your score line will grow here! Finish a chapter or a trading day to add a point.' });
    }
    root.appendChild(h('div', { cls: 'card lb-card' }, h('h3', { text: '📊 Quest Score over time' }), chart));

    d.lbSeen = Date.now();
    ST.save();
  };
})();
