/* Trading desk: live sim, orders, brackets, sizing helper, options, grading, missions */
(function () {
  'use strict';
  var G = window.Game, h = G.h, UI = G.UI, fmt = G.fmt, M = G.Market, O = G.Options, ST = G.State;
  var D = G.Desk = { S: null };
  var REASONS = [
    ['support', 'Bounce off support'], ['breakout', 'Breakout with volume'], ['trend', 'Following the trend'],
    ['news', 'News catalyst'], ['hedge', 'Hedge / protection'], ['gut', 'Gut feeling / FOMO']
  ];
  var SPEEDS = [0.5, 1, 2, 4];

  function r2(x) { return Math.round(x * 100) / 100; }

  // ------------------------------------------------------------
  // Grading (process, not just profit)
  // ------------------------------------------------------------
  D.grade = function (t) {
    var parts = {}, notes = [], score = 0, pos = t.pnl > 0;
    var hasStop = t.hasStop;
    parts.stop = hasStop ? 30 : 0;
    var riskPct = t.riskPct;
    if (hasStop) parts.risk = riskPct <= 0.0125 ? 20 : riskPct <= 0.02 ? 12 : riskPct <= 0.03 ? 5 : 0;
    else parts.risk = t.sizePct <= 0.1 ? 12 : t.sizePct <= 0.25 ? 6 : 0;
    if (hasStop && t.rr) parts.rr = t.rr >= 2 ? 15 : t.rr >= 1.5 ? 10 : t.rr >= 1 ? 5 : 0;
    else parts.rr = hasStop ? 4 : 0;
    parts.reason = t.reason === 'gut' ? 0 : t.reason ? 15 : 5;
    parts.exit = t.why === 'stop' || t.why === 'target' || t.why === 'bell' || t.why === 'expiry' ? 10 : (pos ? 8 : 3);
    if (t.widened) parts.exit = Math.max(0, parts.exit - 10);
    score = parts.stop + parts.risk + parts.rr + parts.reason + parts.exit;
    if (!hasStop) score = Math.min(score + 25, pos ? 62 : 45);
    score = Math.max(0, Math.min(100, Math.round(score)));
    var letter = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';
    var $ = fmt.usd(Math.abs(t.pnl));
    if (!hasStop && pos) notes.push('You won ' + $ + ', but with no stop-loss that was luck, not skill. Same trade could have gone the other way. That is a ' + letter + '.');
    else if (!hasStop) notes.push('No stop-loss, and it cost you ' + $ + '. A stop would have capped it. Next time, stop first, then size.');
    else if (!pos && score >= 85) notes.push('You lost ' + $ + ', but your stop, size and plan were textbook. That is an A. Losses like this are the cost of doing business.');
    else if (pos && score >= 85) notes.push('Plan the trade, trade the plan. You made ' + $ + ' and did it right. Sunglasses down!');
    if (hasStop && riskPct > 0.0125) notes.push('Your risk was ' + (riskPct * 100).toFixed(1) + '% of the account. Aim for 1%: shares = (account x 1%) / (entry - stop).');
    if (hasStop && t.rr && t.rr < 1.5) notes.push('Reward to risk was only ' + t.rr.toFixed(1) + ':1. Look for 2:1 or better.');
    if (t.reason === 'gut') notes.push('"Gut feeling / FOMO" is a red flag. Write a reason before you click.');
    if (t.widened) notes.push('You moved your stop AWAY from price. That is how small losses become big ones.');
    if (t.why === 'manual' && !pos && hasStop) notes.push('You bailed before your stop. If you trust your plan, let the stop do the work.');
    if (!notes.length) notes.push(letter === 'B' || letter === 'C' ? 'Decent. Tighten the process: stop, 1% size, 2:1 target, real reason.' : 'Keep practicing the checklist.');
    return { score: score, letter: letter, note: notes.join(' '), parts: parts };
  };

  D.stop = function () {
    var S = D.S; if (!S) return;
    clearInterval(S.timer); S.timer = null; window.removeEventListener('resize', S.onResize); D.S = null;
  };

  // ------------------------------------------------------------
  // Start a session
  // ------------------------------------------------------------
  D.start = function (cfg, root) {
    D.stop();
    var P = G.Skill.params();
    var persist = !!cfg.persist, dayIdx = persist ? ST.d.day : 0;
    var all = G.TICKER_ORDER.slice();
    var vis = cfg.syms ? cfg.syms.slice() : all.slice(0, P.tickers);
    if (cfg.showAll) vis = all.slice();
    var gen = cfg.syms ? cfg.syms.slice() : all;
    var sc = cfg.scenario || {};
    var seed = cfg.seed || (persist ? M.seedFor(dayIdx + 1) : Math.floor(Math.random() * 1e9));
    var day = M.newDay({ seed: seed, syms: gen, events: sc.events, shocks: sc.shocks, open: sc.open, extra: sc.extra, eventCount: cfg.eventCount, volMult: cfg.volMult !== undefined ? cfg.volMult : undefined, spreadMult: cfg.spreadMult !== undefined ? cfg.spreadMult : undefined });
    if (sc.iv) day.ivFn = sc.iv;

    var S = D.S = {
      cfg: cfg, day: day, dayIdx: dayIdx, m: 0, speed: ST.d.settings.speed || 1, paused: true, timer: null, last: 0, acc: 0,
      cash: persist ? ST.d.cash : (cfg.account || 10000), lots: [], orders: [], closed: [], news: [], nid: 1,
      opts: persist ? ST.d.optPositions : [], sel: cfg.defaultSym || vis[0], vis: vis, tf: 5, ma: false, vol: true, tab: 'pos',
      P: P, rate: (cfg.rate || 390 / 180) * (cfg.rate ? 1 : P.speed), mood: 'happy', moodTxt: '', moodUntil: 0, started: false, ended: false,
      peak: 0, maxDD: 0, minEq: Infinity, startEq: 0, goalsOK: {}, tickets: 0, xpTrades: 0, hover: -1, optSel: null, optExp: 0, ch: null, chAccepted: false, hintsUsed: 0
    };
    S.T = { side: 1, type: 'market', qty: '', limit: '', stop: '', tp: '', reason: 'support' };
    S.OT = { qty: 1, stop: '', tp: '', reason: 'trend' };
    S.eq = equity; S.sessionPnl = function () { return equity() - S.startEq; };
    // starting lots (missions)
    (cfg.startLots || []).forEach(function (l) {
      var q = M.quote(day, l.sym, 0), px = q.ask;
      S.cash -= px * l.qty; S.lots.push(newLot(l.sym, 1, l.qty, px, 0, 0, 'trend'));
    });
    S.startEq = equity(); S.peak = S.startEq; S.minEq = S.startEq;
    if (!cfg.syms && !S.vis.length) S.vis = all.slice(0, 3);
    if (S.vis.indexOf(S.sel) < 0) S.sel = S.vis[0];
    // Challenge Up stretch goal: offered when she is doing well
    var gr = ST.d.skill.grades.slice(-3), avg = gr.length ? gr.reduce(function (a, b) { return a + b; }, 0) / gr.length : 0;
    if (cfg.mode === 'free' && G.Skill.tier() >= 1 && gr.length >= 3 && avg >= 75 && !ST.d.skill.ease)
      S.ch = { text: 'Challenge Up: close 2+ trades, ALL graded B or better, and finish the day in profit.', xp: 40, check: function () { return S.closed.length >= 2 && S.closed.every(function (t) { return t.score >= 70; }) && S.sessionPnl() > 0; } };
    if (cfg.challenge) S.ch = cfg.challenge;

    S.render = render; S.bp = bp; S.startTimer = startTimer;
    build(root);
    setSel(S.sel);
    render();
    // intro
    var intro = cfg.intro || (S.P.coach >= 2 ? 'Welcome to the desk! Pick a stock, set your stop, check the size, then place your trade. I will coach you.' : null);
    if (intro && !cfg.noIntro) {
      showMood('excited', intro, 8000);
    }
    UI.sfx(cfg.brief ? 'whoosh' : 'bell');
    if (cfg.brief) {
      UI.modal({ title: cfg.title, html: cfg.brief, dismiss: false, actions: [{ label: 'Open the bell!', cls: 'pink', onClick: function () { S.paused = false; UI.sfx('bell'); startTimer(); render(); } }] });
    } else { S.paused = false; startTimer(); }
    return S;

    // ---------------- helpers (closures over S) ----------------
    function quote(sym) { return M.quote(S.day, sym, S.m); }
    function ivMult(sym) { return S.day.ivFn ? S.day.ivFn(sym, S.m) : 1; }
    function optQuote(o) { return O.quote(o.type, quote(o.sym).mid, o.K, o.exp, S.dayIdx, S.m, o.sym, ivMult(o.sym)); }
    function lotValue(l) { var q = quote(l.sym); return l.side * l.qty * q.mid; }
    function equity() {
      var e = S.cash;
      S.lots.forEach(function (l) { e += l.side * l.qty * M.mid(S.day, l.sym, S.m); });
      S.opts.forEach(function (o) { var q = O.quote(o.type, M.mid(S.day, o.sym, S.m), o.K, o.exp, S.dayIdx, S.m, o.sym, S.day.ivFn ? S.day.ivFn(o.sym, S.m) : 1); e += q.bid * 100 * o.qty; });
      return e;
    }
    function gross() { var g = 0; S.lots.forEach(function (l) { g += l.qty * M.mid(S.day, l.sym, S.m); }); return g; }
    function bp() { return Math.max(0, equity() - gross()); }
    S.bp = bp;
    function newLot(sym, side, qty, entry, stop, tp, reason) {
      var eq0 = equity();
      var risk = stop ? Math.abs(entry - stop) * qty : 0;
      return { id: S.nid++, sym: sym, side: side, qty: qty, entry: entry, stop: stop || 0, tp: tp || 0, t: S.m, eq0: eq0, riskUSD: risk, rr: (stop && tp) ? Math.abs(tp - entry) / Math.abs(entry - stop) : 0, reason: reason, widened: false, stop0: stop || 0 };
    }
    function startTimer() {
      S.last = performance.now();
      clearInterval(S.timer);
      S.timer = setInterval(function () {
        var now = performance.now(), dt = Math.min(500, now - S.last); S.last = now;
        if (S.paused || S.ended) return;
        S.acc += dt / 1000 * S.rate * S.speed;
        var n = 0; while (S.acc >= 1 && S.m < 390 && n < 40) { S.acc -= 1; stepMin(); n++; }
        if (S.m >= 390 && !S.ended) endDay(); else if (n) render();
        if (S.moodUntil && now > S.moodUntil) { S.moodUntil = 0; updateMood(); }
      }, 100);
    }
    S.startTimer = startTimer;

    function showMood(expr, txt, ms) { S.mood = expr; S.moodTxt = txt; S.moodUntil = performance.now() + (ms || 5000); drawMood(); }
    function updateMood() {
      var pl = 0, open = S.lots.length;
      S.lots.forEach(function (l) { pl += l.side * (M.mid(S.day, l.sym, S.m) - l.entry) * l.qty; });
      var pct = pl / S.startEq;
      var e = 'happy', t = open ? 'Holding ' + open + ' trade' + (open > 1 ? 's' : '') + '. Stay patient.' : 'Scanning for a good setup...';
      if (open && pct > 0.004) { e = 'excited'; t = 'We are up! Do not get greedy; trust the target.'; }
      if (open && pct > 0.012) { e = 'proud'; t = 'Boss mode. Maybe trail your stop up.'; }
      if (open && pct < -0.004) { e = 'worried'; t = 'Red numbers. Remember: the stop is the plan.'; }
      if (!open) { var sp = S.sessionPnl() / S.startEq; if (sp > 0.01) { e = 'proud'; t = 'A great day so far. Protect it.'; } else if (sp < -0.015) { e = 'thinking'; t = 'Rough patch. Smaller size, only A-setups.'; } }
      S.mood = e; S.moodTxt = t; drawMood();
    }
    function drawMood() {
      if (!S.ui) return;
      if (S.ui.moodKey !== S.mood) { S.ui.sky.innerHTML = G.Sky.svg({ expr: S.mood, view: 'bust' }); S.ui.moodKey = S.mood; }
      S.ui.mood.textContent = S.moodTxt;
    }

    // ---------------- simulation step ----------------
    function stepMin() {
      S.m++;
      var m = S.m, i;
      // news
      S.day.events.forEach(function (e) {
        if (e.m === m && !e.shown) {
          e.shown = true; var tx = e.sym === 'ALL' ? e.text : '[' + e.sym + '] ' + e.text;
          S.news.unshift({ m: m, text: tx, kind: e.kind, sym: e.sym });
          UI.toast('📰 ' + tx, e.kind === 'bad' ? 'bad' : 'info', 4500); UI.sfx('whoosh');
          showMood('shocked', 'Breaking news! ' + (e.kind === 'rumor' ? 'It is only a rumor. Do not chase.' : 'Check your stops.'), 7000);
          if (S.P.coach >= 2) S.coachMsg = 'News hits fast. If you have a position, check that your stop is in place.';
        }
      });
      // pending limit orders
      for (i = S.orders.length - 1; i >= 0; i--) {
        var o = S.orders[i], q = quote(o.sym);
        if (o.side === 1 && q.ask <= o.limit) { S.orders.splice(i, 1); fillOrder(o, Math.min(o.limit, q.ask)); }
        else if (o.side === -1 && q.bid >= o.limit) { S.orders.splice(i, 1); fillOrder(o, Math.max(o.limit, q.bid)); }
      }
      // stops and targets
      S.lots.slice().forEach(function (l) {
        var q = quote(l.sym);
        if (l.side === 1) {
          if (l.stop && q.bid <= l.stop) closeLot(l, q.bid, 'stop'); else if (l.tp && q.bid >= l.tp) closeLot(l, q.bid, 'target');
        } else {
          if (l.stop && q.ask >= l.stop) closeLot(l, q.ask, 'stop'); else if (l.tp && q.ask <= l.tp) closeLot(l, q.ask, 'target');
        }
      });
      S.opts.slice().forEach(function (o) {
        var q = optQuote(o);
        if (o.stopPrem && q.bid <= o.stopPrem) closeOpt(o, q.bid, 'stop'); else if (o.tpPrem && q.bid >= o.tpPrem) closeOpt(o, q.bid, 'target');
      });
      var e = equity();
      S.peak = Math.max(S.peak, e); S.minEq = Math.min(S.minEq, e); S.maxDD = Math.max(S.maxDD, (S.peak - e) / S.peak);
      if (m % 20 === 0) updateMood();
      checkGoals();
    }
    function checkGoals() {
      (S.cfg.goals || []).forEach(function (g) {
        if (g.live) return;
        var ok = false; try { ok = !!g.check(S); } catch (x) { ok = false; }
        if (ok && !S.goalsOK[g.id]) { S.goalsOK[g.id] = true; UI.sfx('right'); UI.toast('✅ Goal: ' + g.text, 'good'); }
      });
    }

    // ---------------- orders ----------------
    function fillOrder(o, price) {
      var lot = newLot(o.sym, o.side, o.qty, price, o.stop, o.tp, o.reason);
      if (o.side === 1) S.cash -= price * o.qty; else S.cash += price * o.qty;
      S.lots.push(lot); S.tickets++;
      UI.sfx(o.limit ? 'fill' : (o.side === 1 ? 'buy' : 'short'));
      UI.toast((o.side === 1 ? 'Bought ' : 'Shorted ') + o.qty + ' ' + o.sym + ' @ ' + fmt.usd(price), 'info');
      checkGoals(); render();
    }
    function closeLot(l, price, why) {
      var idx = S.lots.indexOf(l); if (idx < 0) return;
      S.lots.splice(idx, 1);
      if (l.side === 1) S.cash += price * l.qty; else S.cash -= price * l.qty;
      var pnl = l.side * (price - l.entry) * l.qty;
      recordTrade({
        kind: 'stock', sym: l.sym, side: l.side, qty: l.qty, entry: l.entry, exit: price, pnl: pnl, why: why, hasStop: !!l.stop0, stop: l.stop0, tp: l.tp, rr: l.rr,
        riskUSD: l.riskUSD, eq0: l.eq0, riskPct: l.riskUSD / l.eq0, sizePct: l.entry * l.qty / l.eq0, reason: l.reason, widened: l.widened, openM: l.t, closeM: S.m
      });
    }
    function closeOpt(o, price, why) {
      var idx = S.opts.indexOf(o); if (idx < 0) return;
      S.opts.splice(idx, 1);
      S.cash += price * 100 * o.qty;
      var cost = o.prem * 100 * o.qty, pnl = price * 100 * o.qty - cost;
      var riskUSD = o.stopPrem ? (o.prem - o.stopPrem) * 100 * o.qty : cost;
      recordTrade({
        kind: 'option', sym: o.sym, side: 1, qty: o.qty, entry: o.prem, exit: price, pnl: pnl, why: why, hasStop: !!o.stopPrem, stop: o.stopPrem, tp: o.tpPrem,
        rr: (o.stopPrem && o.tpPrem) ? (o.tpPrem - o.prem) / (o.prem - o.stopPrem) : 0, riskUSD: riskUSD, eq0: o.eq0, riskPct: riskUSD / o.eq0, sizePct: cost / o.eq0, reason: o.reason, widened: false,
        label: o.sym + ' $' + o.K + (o.type === 'C' ? ' Call' : ' Put'), openM: o.m, closeM: S.m
      });
    }
    function recordTrade(t) {
      t.label = t.label || ((t.side === 1 ? 'Long ' : 'Short ') + t.sym); var g = D.grade(t); t.score = g.score; t.letter = g.letter; t.note = g.note; t.id = S.nid++;
      S.closed.push(t);
      var st = ST.d.stats; st.trades++; if (t.pnl > 0) st.wins++; st.pnl += t.pnl;
      ST.d.trades.push({ sym: t.label || t.sym, side: t.side, kind: t.kind, pnl: Math.round(t.pnl * 100) / 100, letter: t.letter, score: t.score, why: t.why, reason: t.reason, note: t.note, day: S.dayIdx, usernote: '', mode: S.cfg.mode || 'free' });
      if (ST.d.trades.length > 300) ST.d.trades.shift();
      t.jIndex = ST.d.trades.length - 1;
      if (t.letter === 'A') st.streakA++; else st.streakA = 0;
      if (st.streakA > (st.bestStreakA || 0)) { st.bestStreakA = st.streakA; st.bestStreakAt = Date.now(); }
      if (t.rr >= 2) st.rr2++;
      ST.badge('first_trade');
      if (t.why === 'stop' && t.pnl < 0 && Math.abs(t.pnl) <= t.riskUSD * 1.6 && t.hasStop) { st.stopsSaved++; ST.badge('stop_saver'); }
      if (st.rr2 >= 3) ST.badge('rr2');
      if (st.streakA >= 3) ST.badge('diamond');
      if (t.kind === 'option') ST.badge('option_rookie');
      if (S.xpTrades < 12) { S.xpTrades++; ST.addXP({ A: 25, B: 15, C: 8, D: 3, F: 1 }[t.letter]); }
      var sk = G.Skill.tradeGrade(t.score);
      if (t.why !== 'bell' && t.why !== 'expiry') UI.sfx(t.why === 'target' ? 'target' : t.why === 'stop' && t.pnl < 0 ? 'stop' : t.pnl >= (t.eq0 || 10000) * 0.01 ? 'bigwin' : t.pnl >= 0 ? 'profit' : 'loss');
      else if (t.why === 'expiry' && t.pnl < 0) UI.sfx('expire');
      if (t.letter === 'A') setTimeout(function () { UI.sfx('gradeA'); }, 650);
      UI.toast('Trade closed: ' + t.label + ' ' + fmt.sgn(t.pnl) + '  Grade ' + t.letter, t.pnl >= 0 ? 'good' : 'bad', 4500);
      showMood(t.letter === 'A' ? 'proud' : t.pnl >= 0 ? 'happy' : 'worried', t.note.split('. ')[0] + '.', 8000);
      if (t.pnl > 0 && t.letter === 'A') { UI.confetti(60); }
      ST.save();
      checkGoals();
      if (G.Skill.rec().bad > 0 && G.Skill.rec().bad % 3 === 0 && !S.refreshed) { S.refreshed = true; setTimeout(refresher, 600); }
      render();
    }
    function refresher() {
      var node = h('div', { cls: 'dialog', style: { alignItems: 'center' } },
        h('div', { cls: 'portrait pearl', html: G.Sky.pearl('wise'), style: { width: '120px' } }),
        h('div', { cls: 'selectable' },
          h('p', { html: '<b>Grandma Pearl:</b> Three rough trades in a row, sweetheart. That is not failure, it is tuition. The market is a device for transferring money from the impatient to the patient.' }),
          h('p', { html: 'Quick refresher: <b>1)</b> set the stop first. <b>2)</b> shares = (account x 1%) / (entry - stop). <b>3)</b> aim for a 2:1 target. I am turning the market down a notch and bringing the coach back.' })));
      UI.modal({ node: node, actions: [{ label: 'Thanks, Grandma', cls: 'pink' }] });
    }

    function parseNum(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
    function suggest(sym, side) {
      var q = quote(sym), c = G.TICKERS[sym], entry = side === 1 ? q.ask : q.bid;
      var dist = Math.max(0.05, r2(q.mid * Math.max(0.012, c.vol * (S.P.vol || 1))));
      return { stop: r2(entry - side * dist), tp: r2(entry + side * dist * 2), dist: dist, entry: entry };
    }
    function entryPrice() {
      var T = S.T, q = quote(S.sel);
      if (T.type === 'limit' && parseNum(T.limit) > 0) return parseNum(T.limit);
      return T.side === 1 ? q.ask : q.bid;
    }
    function sizeHelper() {
      var T = S.T, entry = entryPrice(), stop = parseNum(T.stop), eq = equity();
      var riskUSD = eq * 0.01, dist = Math.abs(entry - stop);
      if (!stop || dist < 0.01 || (T.side === 1 && stop >= entry) || (T.side === -1 && stop <= entry)) return { ok: false, riskUSD: riskUSD };
      var raw = Math.floor(riskUSD / dist), cap = Math.floor(Math.min(bp() * 0.99, eq * 0.25) / entry), shares = Math.max(0, Math.min(raw, cap));
      return { ok: true, raw: raw, cap: cap, shares: shares, riskUSD: riskUSD, dist: dist, entry: entry, eq: eq, capped: raw > cap };
    }

    function placeOrder() {
      var T = S.T, sym = S.sel, q = quote(sym);
      // Sky's bracket keeps its 2:1 shape: re-anchor it to the live price at order time
      if (T.skyDist && T.type === 'market') { var e0 = entryPrice(); T.stop = r2(e0 - T.side * T.skyDist).toFixed(2); T.tp = r2(e0 + T.side * T.skyDist * 2).toFixed(2); }
      var qty = Math.floor(parseNum(T.qty)), stop = parseNum(T.stop), tp = parseNum(T.tp), entry = entryPrice();
      if (S.ended) return;
      if (S.m >= 390) return toast('The market is closed.');
      if (qty < 1) return warn('Enter how many shares first. Tap "Use" in the size helper.');
      if (T.side === -1 && !S.cfg.allowShort) return warn('Short selling unlocks later.');
      if (stop && ((T.side === 1 && stop >= entry) || (T.side === -1 && stop <= entry))) return warn('A stop-loss must be on the losing side of your entry (below it for a buy, above for a short).');
      if (tp && ((T.side === 1 && tp <= entry) || (T.side === -1 && tp >= entry))) return warn('A take-profit must be on the winning side of your entry.');
      if (qty * entry > bp() + 0.01) {
        var maxq = Math.floor(bp() / (T.side === 1 ? q.ask : q.bid));
        if (maxq >= 1 && qty <= maxq * 1.06) { qty = maxq; T.qty = String(maxq); toast('Trimmed to ' + maxq + ' shares to fit your buying power.'); }
      }
      if (qty * entry > bp() + 0.01) return warn('Not enough buying power. Try ' + Math.floor(bp() / entry) + ' shares or fewer.');
      if (!stop && S.P.coach >= 3) { showMood('thinking', 'Let us set a stop first! Tap "Use Sky\'s bracket".', 7000); return warn('Set a stop-loss first. Tap "Use Sky\'s bracket" for a starter plan.'); }
      var go = function () {
        var o = { sym: sym, side: T.side, qty: qty, stop: stop, tp: tp, reason: T.reason, limit: parseNum(T.limit) };
        if (T.type === 'market') fillOrder(o, T.side === 1 ? q.ask : q.bid);
        else {
          if ((T.side === 1 && o.limit >= q.ask) || (T.side === -1 && o.limit <= q.bid)) { fillOrder(o, T.side === 1 ? q.ask : q.bid); }
          else { S.orders.push(o); o.id = S.nid++; UI.sfx('order'); toast('Limit order placed. It fills only if price comes to you.'); render(); }
        }
        S.T.qty = ''; if (S.P.coach >= 2) S.T.stop = S.T.tp = ''; applyTicket();
      };
      if (!stop && S.P.coach >= 1) UI.modal({ title: 'No stop-loss?', html: '<p>A trade without a stop can only be graded a C at best. Place it anyway?</p>', actions: [{ label: 'Add a stop', cls: 'pink' }, { label: 'Place anyway', cls: 'ghost', onClick: go }] });
      else go();
    }
    function warn(t) { UI.toast(t, 'bad', 4200); UI.sfx('wrong'); }
    function toast(t) { UI.toast(t, 'info'); }

    // ---------------- options ----------------
    function buyOption() {
      var sel = S.optSel; if (!sel) return warn('Tap a contract in the chain first.');
      var sym = S.sel, q = quote(sym), exps = O.expiries(S.dayIdx), exp = exps[S.optExp];
      var oq = O.quote(sel.type, q.mid, sel.K, exp, S.dayIdx, S.m, sym, ivMult(sym)), n = Math.max(1, Math.floor(parseNum(S.OT.qty)));
      var cost = oq.ask * 100 * n;
      if (cost > bp() + 0.01) return warn('Not enough buying power for ' + n + ' contract(s). Cost ' + fmt.usd(cost));
      var stopP = parseNum(S.OT.stop), tpP = parseNum(S.OT.tp);
      if (stopP && stopP >= oq.ask) return warn('Option stop must be BELOW what you paid.');
      if (tpP && tpP <= oq.ask) return warn('Option target must be ABOVE what you paid.');
      S.cash -= cost;
      S.opts.push({ id: S.nid++, sym: sym, type: sel.type, K: sel.K, exp: exp, qty: n, prem: oq.ask, m: S.m, day: S.dayIdx, stopPrem: stopP, tpPrem: tpP, reason: S.OT.reason, eq0: equity() + cost });
      UI.sfx('option'); UI.toast('Bought ' + n + ' ' + sym + ' $' + sel.K + (sel.type === 'C' ? ' Call' : ' Put') + ' for ' + fmt.usd(cost), 'info');
      ST.save(); checkGoals(); render();
    }

    // ---------------- end of day ----------------
    function endDay() {
      if (S.ended) return; S.ended = true; clearInterval(S.timer);
      S.m = 390;
      S.orders = [];
      UI.sfx('bell');
      S.lots.slice().forEach(function (l) { var q = quote(l.sym); closeLot(l, l.side === 1 ? q.bid : q.ask, 'bell'); });
      S.opts.slice().forEach(function (o) {
        var q = optQuote(o), spot = M.mid(S.day, o.sym, 390);
        if (o.exp <= S.dayIdx) { var v = O.intrinsic(o.type, spot, o.K); UI.toast('Option expired: ' + o.sym + ' $' + o.K + (o.type === 'C' ? ' Call' : ' Put') + ' settled at ' + fmt.usd(v) + ' per share', v > 0 ? 'good' : 'bad', 5000); closeOpt(o, v, 'expiry'); }
        else if (!persist) closeOpt(o, q.bid, 'bell');
      });
      var e = equity(), pnl = e - S.startEq;
      S.peak = Math.max(S.peak, e); S.minEq = Math.min(S.minEq, e); S.maxDD = Math.max(S.maxDD, (S.peak - e) / S.peak);
      checkGoals();
      if (persist) { ST.d.cash = S.cash; ST.d.day = S.dayIdx + 1; M.commit(S.day); }
      if (pnl > 0 && S.closed.length) ST.badge('green_day');
      var chDone = S.ch && S.chAccepted && S.ch.check(S);
      if (chDone) { ST.addXP(S.ch.xp || 40); ST.badge('challenger'); ST.d.skill.challenges++; UI.confetti(120); }
      var records = G.Leaderboard ? G.Leaderboard.recordDay(S, pnl) : [];
      ST.save();
      var result = null;
      if (S.cfg.win) result = S.cfg.win(S);
      showSummary(pnl, chDone, result, records);
    }
    function showSummary(pnl, chDone, result, records) {
      var gradeAvg = S.closed.length ? S.closed.reduce(function (a, t) { return a + t.score; }, 0) / S.closed.length : 0;
      var expr = (result ? (result.pass ? 'proud' : 'worried') : (pnl > S.startEq * 0.004 ? 'proud' : pnl < -S.startEq * 0.004 ? 'worried' : 'happy'));
      var node = h('div', {}, h('div', { cls: 'row', style: { alignItems: 'center' } },
        h('div', { style: { width: '120px', flex: '0 0 120px' }, html: G.Sky.svg({ expr: expr }) }),
        h('div', {}, h('h2', { text: result ? (result.pass ? 'Mission complete!' : 'Mission not complete yet') : 'The closing bell!' }),
          h('p', { cls: 'selectable', text: result ? result.text : (pnl >= 0 ? 'Nice day! ' : 'Red day. It happens to every trader. ') + 'What matters is process, so let us look at your grades.' }))),
        h('div', { cls: 'row' },
          h('div', { cls: 'stat' }, h('b', { cls: fmt.cls(pnl), text: fmt.sgn(pnl) }), h('span', { text: 'DAY P&L' })),
          h('div', { cls: 'stat' }, h('b', { text: fmt.usd(equity(), 0) }), h('span', { text: 'ACCOUNT' })),
          h('div', { cls: 'stat' }, h('b', { text: S.closed.length }), h('span', { text: 'TRADES' })),
          h('div', { cls: 'stat' }, h('b', { text: (S.maxDD * 100).toFixed(1) + '%' }), h('span', { text: 'MAX DRAWDOWN' }))));
      if (S.closed.length) {
        var tb = h('table', { cls: 'tbl' }, h('tr', {}, h('th', { text: 'Trade' }), h('th', { text: 'P&L' }), h('th', { text: 'Grade' }), h('th', { text: 'Why closed' })));
        S.closed.slice(-8).forEach(function (t) { tb.appendChild(h('tr', {}, h('td', { text: (t.label || (t.side === 1 ? 'Long ' : 'Short ') + t.sym) }), h('td', { cls: fmt.cls(t.pnl), text: fmt.sgn(t.pnl) }), h('td', {}, h('span', { cls: 'grade ' + t.letter, text: t.letter })), h('td', { text: t.why }))); });
        node.appendChild(tb);
        var worst = S.closed.slice().sort(function (a, b) { return a.score - b.score; })[0];
        node.appendChild(h('div', { cls: 'callout blue selectable' }, h('b', { text: 'Sky\'s note: ' }), worst.note));
      } else node.appendChild(h('div', { cls: 'callout selectable', text: 'No trades today, and that is a perfectly valid choice when you do not see a clear setup. "Waiting is a position," Grandma Pearl says.' }));
      if (records && records.length) node.appendChild(h('div', { cls: 'callout pink selectable', text: '🏆 New personal record! ' + records.join(' · ') }));
      if (S.ch) node.appendChild(h('div', { cls: 'callout pink', text: chDone ? '🔥 Challenge Up complete! +' + (S.ch.xp || 40) + ' XP' : (S.chAccepted ? 'Challenge Up not met this time. Try again tomorrow!' : '') }));
      var acts = [];
      var finish = function (api) { var res = result || { pass: true, pnl: pnl }; res.pnl = pnl; res.session = S; D.stop(); if (S.cfg.onEnd) S.cfg.onEnd(res); else D.exit(); };
      if (S.cfg.mode === 'free') {
        acts.push({ label: 'Back to map', cls: 'ghost', onClick: function () { D.stop(); D.exit(); } });
        acts.push({ label: 'Next trading day ▶', cls: 'pink', onClick: function () { var c = S.cfg, r = S.root; D.stop(); D.start(c, r); } });
      } else if (result && !result.pass) {
        acts.push({ label: 'Back', cls: 'ghost', onClick: function () { var cb = S.cfg.onEnd; D.stop(); if (cb) cb({ pass: false, pnl: pnl }); else D.exit(); } });
        acts.push({ label: 'Retry mission', cls: 'pink', onClick: function () { var c = S.cfg, r = S.root; D.stop(); D.start(c, r); } });
      } else acts.push({ label: 'Continue ▶', cls: 'pink', onClick: finish });
      if (pnl > 0 || (result && result.pass)) { UI.sfx('win'); UI.confetti(100); } else UI.sfx('lose');
      render();
      UI.modal({ node: node, wide: true, dismiss: false, actions: acts.map(function (a) { a.keep = false; return a; }) });
    }

    // ---------------- UI build ----------------
    function build(rootEl) {
      S.root = rootEl; rootEl.innerHTML = '';
      var u = S.ui = {};
      u.back = h('button', { cls: 'btn ghost sm', text: '◀ Leave', on: { click: leave } });
      u.clock = h('div', { cls: 'clock', text: '9:30 AM' });
      u.equity = h('div', { cls: 'big' });
      u.pnl = h('div', { cls: 'big' });
      u.sky = h('div', { cls: 'mini-sky' }); u.mood = h('div', { cls: 'mood' });
      u.pause = h('button', { cls: 'btn sm', text: '⏸', 'aria-label': 'Pause', on: { click: function () { S.paused = !S.paused; render(); } } });
      u.speeds = SPEEDS.map(function (v) { return h('button', { text: v + 'x', 'aria-label': 'Speed ' + v, on: { click: function () { S.speed = v; ST.d.settings.speed = v; ST.save(); render(); } } }); });
      u.hint = h('button', { cls: 'btn gold sm', text: '💡 Hint', on: { click: hint } });
      u.end = h('button', { cls: 'btn navy sm', text: 'End day ⏭', on: { click: function () { UI.modal({ title: 'Skip to the closing bell?', html: '<p>Open positions will be closed at the market price.</p>', actions: [{ label: 'Keep trading', cls: 'ghost' }, { label: 'Skip to close', cls: 'pink', onClick: function () { S.paused = false; while (S.m < 390) stepMin(); endDay(); } }] }); } } });
      u.opp = h('div', { cls: 'big' });
      var head = h('div', { cls: 'desk-head' }, u.back, h('div', { cls: 'big', text: S.cfg.title || 'Trading Desk' }), u.clock, h('div', { cls: 'spd' }, u.pause, u.speeds), u.hint, u.end,
        h('div', { cls: 'grow' }), u.opp, h('div', {}, u.equity, u.pnl), h('div', { cls: 'row', style: { flexWrap: 'nowrap', gap: '6px' } }, u.sky, u.mood));
      u.goals = h('div', { cls: 'panel' + (S.cfg.goals || S.ch ? '' : ' hidden'), style: { marginBottom: '8px' } });
      u.watch = h('div', { cls: 'watch' });
      u.canvas = h('canvas', { 'aria-label': 'Price chart' });
      u.readout = h('div', { cls: 'small mute', style: { color: '#9fb3d4', padding: '2px 6px', minHeight: '20px' } });
      u.quoteLine = h('div', { cls: 'row sp', style: { padding: '2px 4px' } });
      var tf = h('div', { cls: 'seg' }, [1, 5, 15].map(function (v) { return h('button', { text: v + 'm', on: { click: function () { S.tf = v; render(); } }, 'data-tf': v }); }));
      u.tf = tf;
      u.maBtn = h('button', { cls: 'chip', text: 'Moving avg', on: { click: function () { S.ma = !S.ma; render(); } } });
      u.volBtn = h('button', { cls: 'chip', text: 'Volume', on: { click: function () { S.vol = !S.vol; render(); } } });
      var chartPanel = h('div', { cls: 'panel chart-wrap' }, u.quoteLine, h('div', { cls: 'chart-tools' }, tf, u.maBtn, u.volBtn), h('div', { cls: 'chartbox' }, u.canvas), u.readout);
      u.canvas.addEventListener('pointerdown', function (e) {
        var r = u.canvas.getBoundingClientRect(), m = u.canvas._m; if (!m) return;
        var k = m.kOf(e.clientX - r.left); var hb = (k >= 0 && k < m.count) ? m.vis[k] : null; S.hover = hb ? hb.i : -1; render();
      });
      // ticket
      u.ticket = h('div', { cls: 'panel ticket' });
      buildTicket();
      u.right = h('div', { cls: 'panel desk-col-r' });
      u.tabs = h('div', { cls: 'tabs' }); u.tabBody = h('div');
      u.right.appendChild(u.tabs); u.right.appendChild(u.tabBody);
      var grid = h('div', { cls: 'desk-grid' }, h('div', { cls: 'watch-wrap panel' }, u.watch), chartPanel, u.ticket, u.right);
      rootEl.appendChild(h('div', { cls: 'desk' }, head, u.goals, grid));
      S.onResize = function () { drawChart(); };
      window.addEventListener('resize', S.onResize);
      rootEl.addEventListener('pointerdown', function () { S.pressing = true; }, true);
      var rel = function () { setTimeout(function () { S.pressing = false; if (D.S === S) render(); }, 80); };
      rootEl.addEventListener('pointerup', rel, true); rootEl.addEventListener('pointercancel', rel, true);
    }
    function leave() {
      var was = S.paused; S.paused = true;
      UI.modal({
        title: 'Leave the desk?', html: '<p>' + (S.lots.length ? 'Your open trades will be closed at the market price.' : 'No open trades.') + (S.cfg.persist ? ' Your account is saved.' : ' Mission progress is lost.') + '</p>',
        actions: [{ label: 'Stay', cls: 'ghost', onClick: function () { S.paused = was; } }, {
          label: 'Leave', cls: 'pink', onClick: function () {
            S.lots.slice().forEach(function (l) { var q = quote(l.sym); closeLot(l, l.side === 1 ? q.bid : q.ask, 'manual'); });
            if (persist) { ST.d.cash = S.cash; ST.save(); }
            var cb = S.cfg.onLeave; D.stop(); if (cb) cb(); else D.exit();
          }
        }]
      });
    }
    function hint() {
      G.Skill.hint(); S.hintsUsed++;
      var T = S.T, s = sizeHelper(), msg;
      if (S.lots.length) msg = 'You have a trade open. Is your stop where you planned? If it is in profit, you can slide the stop to breakeven. Never move it further away.';
      else if (!parseNum(T.stop)) msg = 'Step 1: choose a stock whose chart shows a clear direction. Step 2: tap "Use Sky\'s bracket" to get a stop and target, then use the size helper.';
      else if (s.ok && !parseNum(T.qty)) msg = 'Your stop is set. Now tap "Use ' + s.shares + '" in the size helper so that a stop-out costs only 1% of your account.';
      else msg = 'Looks ready! Check: reason picked, risk about 1%, reward at least 2x the risk. Then place the order and let the bracket work.';
      showMood('thinking', msg, 12000);
      UI.modal({ node: UI.tip('sky', 'thinking', msg), actions: [{ label: 'Thanks, Sky', cls: 'pink' }] });
    }

    function buildTicket() {
      var u = S.ui, T = S.T;
      u.ticket.innerHTML = '';
      u.tHead = h('div', { cls: 'row sp' }, h('h4', { text: 'Order ticket' }));
      u.tQuote = h('div', { cls: 'small' });
      u.sideSeg = h('div', { cls: 'seg' },
        h('button', { cls: 'buy', text: '▲ BUY (long)', on: { click: function () { T.side = 1; autofill(true); applyTicket(); } } }),
        h('button', { cls: 'sell', text: '▼ SELL (short)', on: { click: function () { if (!S.cfg.allowShort) { UI.toast('Short selling unlocks after Mindset Mountain (and in boss missions).', 'info'); return; } T.side = -1; autofill(true); applyTicket(); } } }));
      u.typeSeg = h('div', { cls: 'seg' },
        h('button', { text: 'Market', on: { click: function () { T.type = 'market'; applyTicket(); } } }),
        h('button', { text: 'Limit', on: { click: function () { T.type = 'limit'; if (!T.limit) T.limit = r2(quote(S.sel).mid); applyTicket(); } } }));
      u.limitIn = inputNum('Limit price', 'limit'); u.qtyIn = inputNum('Shares', 'qty'); u.stopIn = inputNum('Stop-loss price', 'stop'); u.tpIn = inputNum('Take-profit price', 'tp');
      u.reasonSel = h('select', { 'aria-label': 'Why this trade' }, REASONS.map(function (r) { return h('option', { value: r[0], text: r[1] }); }));
      u.reasonSel.addEventListener('change', function () { T.reason = u.reasonSel.value; applyTicket(); });
      u.bracketBtn = h('button', { cls: 'btn sm gold', text: "Use Sky's bracket", on: { click: function () { autofill(true); applyTicket(); } } });
      u.sizer = h('div', { cls: 'sizer selectable' }); u.sum = h('div'); u.coach = h('div');
      u.go = h('button', { cls: 'btn lg green', style: { width: '100%' }, text: 'Place order', on: { click: placeOrder } });
      var t = u.ticket;
      t.appendChild(u.tHead); t.appendChild(u.tQuote); t.appendChild(u.sideSeg);
      t.appendChild(h('label', { text: 'Order type' })); t.appendChild(u.typeSeg);
      t.appendChild(u.limitWrap = h('div', {}, h('label', { text: 'Limit price' }), u.limitIn));
      t.appendChild(h('div', { cls: 'row sp' }, h('label', { text: 'Stop-loss & take-profit' }), u.bracketBtn));
      t.appendChild(h('div', { cls: 'two' }, u.stopIn, u.tpIn));
      t.appendChild(h('label', { text: 'Shares' })); t.appendChild(u.qtyIn);
      t.appendChild(u.sizer);
      t.appendChild(h('label', { text: 'Why this trade? (goes in your journal)' })); t.appendChild(u.reasonSel);
      t.appendChild(u.sum); t.appendChild(u.coach); t.appendChild(u.go);
    }
    function inputNum(ph, key) {
      var inp = h('input', { type: 'text', inputmode: 'decimal', placeholder: ph, 'aria-label': ph, autocomplete: 'off' });
      inp.addEventListener('input', function () { S.T[key] = inp.value; if (key === 'stop' || key === 'tp') S.T.skyDist = 0; updateTicketSummary(); });
      inp.addEventListener('focus', function () { try { inp.select(); } catch (e) { /* ignore */ } });
      inp._key = key; return inp;
    }
    function autofill(force) {
      var T = S.T, sg = suggest(S.sel, T.side);
      if (force || !T.stop) { T.stop = sg.stop.toFixed(2); T.tp = sg.tp.toFixed(2); T.skyDist = sg.dist; }
      if (S.P.coach >= 3 || force) { var sz = sizeHelper(); if (sz.ok && sz.shares > 0 && (S.P.coach >= 3 || !T.qty)) T.qty = String(sz.shares); }
    }
    function applyTicket() {
      var u = S.ui, T = S.T;
      var bs = u.sideSeg.children; bs[0].classList.toggle('on', T.side === 1); bs[1].classList.toggle('on', T.side === -1);
      var ts = u.typeSeg.children; ts[0].classList.toggle('on', T.type === 'market'); ts[1].classList.toggle('on', T.type === 'limit');
      u.limitWrap.style.display = T.type === 'limit' ? '' : 'none';
      u.limitIn.value = T.limit; u.qtyIn.value = T.qty; u.stopIn.value = T.stop; u.tpIn.value = T.tp; u.reasonSel.value = T.reason;
      u.bracketBtn.style.display = S.P.coach >= 1 || true ? '' : 'none';
      updateTicketSummary();
    }
    function updateTicketSummary() {
      var u = S.ui, T = S.T, q = quote(S.sel), entry = entryPrice(), qty = Math.floor(parseNum(T.qty)), stop = parseNum(T.stop), tp = parseNum(T.tp), sz = sizeHelper(), eq = equity();
      var c = G.TICKERS[S.sel];
      u.tQuote.innerHTML = '<b>' + c.icon + ' ' + S.sel + '</b> &nbsp; Bid <b>' + q.bid.toFixed(2) + '</b> &nbsp; Ask <b>' + q.ask.toFixed(2) + '</b> &nbsp; <span class="mute">spread ' + q.spread.toFixed(2) + '</span>';
      if (sz.ok) {
        u.sizer.innerHTML = '<b>Size helper (1% rule)</b><br>1% of ' + fmt.usd(sz.eq, 0) + ' = <b>' + fmt.usd(sz.riskUSD, 0) + '</b> risk. Entry ' + sz.entry.toFixed(2) + ' - stop ' + parseNum(T.stop).toFixed(2) + ' = <b>' + sz.dist.toFixed(2) + '</b> per share.<br>' + fmt.usd(sz.riskUSD, 0) + ' / ' + sz.dist.toFixed(2) + ' = <b>' + sz.raw + ' shares</b>' + (sz.capped ? '. Max 25% of your account in one stock = <b>' + sz.cap + ' shares</b>, so use the smaller number.' : '') + ' ';
        var b = h('button', { cls: 'btn sm pink', text: 'Use ' + sz.shares, on: { click: function () { T.qty = String(sz.shares); applyTicket(); } } });
        u.sizer.appendChild(b);
      } else u.sizer.innerHTML = '<b>Size helper (1% rule)</b><br>shares = (account x 1%) / (entry - stop).<br>Set a stop-loss and I will do the math!';
      var s = '';
      if (qty > 0) {
        var risk = stop ? Math.abs(entry - stop) * qty : 0, rew = tp ? Math.abs(tp - entry) * qty : 0, rp = risk / eq;
        s += '<div class="small selectable">Position: <b>' + fmt.usd(qty * entry) + '</b> (' + (qty * entry / eq * 100).toFixed(0) + '% of account)</div>';
        if (stop) s += '<div class="small">If stopped: <b class="down">-' + fmt.usd(risk) + '</b> (' + (rp * 100).toFixed(2) + '% of account)</div>';
        if (tp) s += '<div class="small">If target hits: <b class="up">+' + fmt.usd(rew) + '</b></div>';
        if (stop && tp) { var rr = rew / risk; s += '<div class="small">Reward : Risk = <b>' + rr.toFixed(1) + ' : 1</b> ' + (rr >= 2 ? '✅' : rr >= 1.5 ? '🟡' : '⚠️') + '</div>'; if (rr < 1.5 && S.P.coach >= 1) s += '<div class="warn">Aim for at least 2:1. Move the target further or the stop closer.</div>'; }
        if (!stop) s += '<div class="warn">No stop-loss! A trade without a stop is graded C at best.</div>';
        else if (rp > 0.0125) s += '<div class="warn">Risk is ' + (rp * 100).toFixed(1) + '% of your account. The 1% rule says ' + (sz.ok ? sz.shares : 'fewer') + ' shares.</div>';
        else s += '<div class="okmsg">Risk is ' + (rp * 100).toFixed(2) + '%. Right on plan.</div>';
        if (qty * entry > bp() + 0.01) s += '<div class="warn">Not enough buying power (' + fmt.usd(bp(), 0) + ').</div>';
      }
      u.sum.innerHTML = s;
      var coach = '';
      if (S.P.coach >= 3) {
        var step = !stop ? 'Step 1: tap "Use Sky\'s bracket" to fill a stop and target.' : !qty ? 'Step 2: tap the pink "Use ..." button to size your trade at 1% risk.' : 'Step 3: pick WHY you are trading, then place the order!';
        coach = '<div class="coach">👩‍🎤 ' + step + '</div>';
      } else if (S.coachMsg) coach = '<div class="coach">' + S.coachMsg + '</div>';
      u.coach.innerHTML = coach;
      u.go.textContent = (T.side === 1 ? 'BUY ' : 'SELL SHORT ') + (qty > 0 ? qty + ' ' : '') + S.sel + (T.type === 'limit' ? ' @ ' + parseNum(T.limit).toFixed(2) : ' @ market');
      u.go.className = 'btn lg ' + (T.side === 1 ? 'green' : 'red');
    }

    function setSel(sym) {
      S.sel = sym; S.hover = -1;
      var T = S.T; T.stop = ''; T.tp = ''; T.qty = ''; T.limit = '';
      if (S.P.coach >= 2) autofill(true);
      if (S.P.coach >= 3) autofill(true);
      S.optSel = null;
      applyTicket(); render();
    }

    // ---------------- render ----------------
    function drawChart() {
      var u = S.ui; if (!u || !u.canvas.isConnected) return;
      var sym = S.sel, tf = S.tf;
      var slots = tf === 1 ? 90 : Math.ceil(390 / tf);
      var bars = S.chartBars = M.deskCandles(S.day, sym, S.m, tf, slots + 20);
      var lines = [];
      S.lots.filter(function (l) { return l.sym === sym; }).forEach(function (l) {
        lines.push({ y: l.entry, color: '#5BB8FF', label: (l.side === 1 ? 'Long' : 'Short'), dash: false, fit: true });
        if (l.stop) lines.push({ y: l.stop, color: '#FF5A5F', label: 'Stop' });
        if (l.tp) lines.push({ y: l.tp, color: '#2EC27E', label: 'Target' });
      });
      S.orders.filter(function (o) { return o.sym === sym; }).forEach(function (o) { lines.push({ y: o.limit, color: '#FFC94A', label: 'Limit' }); });
      var T = S.T; if (!S.lots.some(function (l) { return l.sym === sym; })) { var ps = parseNum(T.stop), pt = parseNum(T.tp); if (ps) lines.push({ y: ps, color: 'rgba(255,90,95,.8)', label: 'Plan stop' }); if (pt) lines.push({ y: pt, color: 'rgba(46,194,126,.8)', label: 'Plan target' }); }
      G.Chart.candles(u.canvas, bars, { window: slots, slots: slots, volume: S.vol, ma: S.ma ? 20 : 0, boundary: 'Today', lines: lines, timeLabel: function (b) { return M.candleLabel(b.i); }, title: sym + ' · ' + tf + 'm' });
    }
    function render() {
      var u = S.ui; if (!u || !u.clock.isConnected) return;
      var e = equity(), pnl = e - S.startEq;
      u.clock.textContent = M.timeLabel(S.m);
      u.equity.textContent = 'Account ' + fmt.usd(e, 0);
      if (G.Music) G.Music.desk(S.lots.length + S.opts.length, pnl / (S.startEq || 10000));
      u.pnl.innerHTML = '<span class="' + (pnl >= 0 ? 'up' : 'down') + '" style="color:' + (pnl >= 0 ? '#6df0b0' : '#ff9a9e') + '">' + fmt.arrow(pnl) + ' ' + fmt.sgn(pnl) + '</span>';
      u.pause.textContent = S.paused ? '▶' : '⏸';
      u.speeds.forEach(function (b, i) { b.className = SPEEDS[i] === S.speed ? 'on' : ''; });
      Array.prototype.forEach.call(u.tf.children, function (b) { b.className = (+b.getAttribute('data-tf') === S.tf) ? 'on' : ''; });
      u.maBtn.classList.toggle('on', S.ma); u.volBtn.classList.toggle('on', S.vol);
      if (S.cfg.opponent) { var op = S.cfg.opponent(S); u.opp.innerHTML = '🦊 ' + op.name + ': <span style="color:#ffc94a">' + fmt.usd(op.equity, 0) + '</span>'; }
      drawMood();
      // watchlist
      if (!S.pressing) u.watch.innerHTML = '';
      if (!S.pressing) S.vis.forEach(function (sym) {
        var q = quote(sym), c = G.TICKERS[sym];
        var b = h('button', { cls: 'wi' + (sym === S.sel ? ' on' : ''), on: { click: function () { setSel(sym); } } }, h('b', { text: c.icon + ' ' + sym }), h('small', { text: q.mid.toFixed(2) }), h('small', { cls: fmt.cls(q.chg), text: fmt.arrow(q.chg) + ' ' + (q.chgPct * 100).toFixed(2) + '%' }));
        u.watch.appendChild(b);
      });
      if (!S.pressing && S.cfg.mode === 'free' && !S.cfg.showAll && S.vis.length < 6) u.watch.appendChild(h('button', { cls: 'wi', on: { click: function () { var c = S.cfg, r = S.root; c.showAll = true; D.stop(); D.start(c, r); } } }, h('b', { text: '+ All' }), h('small', { text: 'more tickers' })));
      var q = quote(S.sel);
      u.quoteLine.innerHTML = '<b style="font-family:Fredoka">' + G.TICKERS[S.sel].icon + ' ' + G.TICKERS[S.sel].name + '</b> <span style="font-size:1.4rem;font-family:Fredoka">' + q.mid.toFixed(2) + '</span> <span class="' + fmt.cls(q.chg) + '"><b>' + fmt.arrow(q.chg) + ' ' + fmt.sgn(q.chg) + ' (' + (q.chgPct * 100).toFixed(2) + '%)</b></span>';
      drawChart();
      if (S.hover !== -1) { var cn = (S.chartBars || []).filter(function (c) { return c.i === S.hover; })[0]; if (cn) u.readout.textContent = (cn.p ? 'Yesterday ' : '') + M.candleLabel(cn.i).replace('Yday ', '') + '  O ' + cn.o.toFixed(2) + '  H ' + cn.h.toFixed(2) + '  L ' + cn.l.toFixed(2) + '  C ' + cn.c.toFixed(2) + '  Vol ' + cn.v.toLocaleString(); else u.readout.textContent = 'Tap the chart to read a candle.'; }
      else u.readout.textContent = 'Tap the chart to read a candle.';
      renderGoals();
      var ae = document.activeElement;
      var typing = ae && u.tabBody.contains(ae) && /INPUT|SELECT|TEXTAREA/.test(ae.tagName);
      if (!S.pressing && !typing) { updateTicketSummary(); renderTabs(); }
    }
    function renderGoals() {
      var u = S.ui; if (!S.cfg.goals && !S.ch) return;
      u.goals.innerHTML = '';
      if (S.cfg.goalsTitle) u.goals.appendChild(h('b', { text: S.cfg.goalsTitle }));
      (S.cfg.goals || []).forEach(function (g) {
        var ok = g.live ? !!g.check(S) : !!S.goalsOK[g.id], txt = typeof g.text === 'function' ? g.text(S) : g.text;
        u.goals.appendChild(h('div', { cls: 'goal' + (ok ? ' ok' : '') }, h('i', { text: ok ? '✔' : '○' }), h('span', { text: txt })));
      });
      if (S.ch) {
        u.goals.appendChild(h('div', { cls: 'goal' + (S.chAccepted ? ' ok' : '') }, h('i', { text: '🔥' }), h('span', { text: S.ch.text }),
          S.chAccepted ? null : h('button', { cls: 'btn sm gold', text: 'Accept', on: { click: function () { S.chAccepted = true; UI.sfx('win'); render(); } } })));
      }
    }
    function renderTabs() {
      var u = S.ui, tabs = [['pos', 'Positions (' + (S.lots.length + S.opts.length) + ')'], ['ord', 'Orders (' + S.orders.length + ')'], ['news', 'News' + (S.news.length ? ' (' + S.news.length + ')' : '')], ['log', 'Trades']];
      if (S.cfg.allowOptions) tabs.splice(1, 0, ['opt', 'Options']);
      if (!tabs.some(function (t) { return t[0] === S.tab; })) S.tab = 'pos';
      u.tabs.innerHTML = '';
      tabs.forEach(function (t) { u.tabs.appendChild(h('button', { cls: S.tab === t[0] ? 'on' : '', text: t[1], on: { click: function () { S.tab = t[0]; render(); } } })); });
      var b = u.tabBody; b.innerHTML = '';
      if (S.tab === 'pos') renderPositions(b); else if (S.tab === 'opt') renderOptions(b); else if (S.tab === 'ord') renderOrders(b); else if (S.tab === 'news') renderNews(b); else renderLog(b);
    }
    function renderPositions(b) {
      if (!S.lots.length && !S.opts.length) b.appendChild(h('p', { cls: 'mute', text: 'No open positions. Pick a stock, set your plan, and place a trade.' }));
      S.lots.forEach(function (l) {
        var q = quote(l.sym), px = l.side === 1 ? q.bid : q.ask, pnl = l.side * (px - l.entry) * l.qty;
        b.appendChild(h('div', { cls: 'pos' },
          h('div', { cls: 'r1' }, h('span', { text: (l.side === 1 ? '▲ Long ' : '▼ Short ') + l.qty + ' ' + l.sym }), h('span', { cls: fmt.cls(pnl), text: fmt.arrow(pnl) + ' ' + fmt.sgn(pnl) })),
          h('div', { cls: 'small mute', text: 'Entry ' + l.entry.toFixed(2) + ' · Now ' + q.mid.toFixed(2) + ' · Stop ' + (l.stop ? l.stop.toFixed(2) : 'NONE') + ' · Target ' + (l.tp ? l.tp.toFixed(2) : '-') }),
          h('div', { cls: 'row', style: { marginTop: '6px' } },
            h('button', { cls: 'btn sm red', text: 'Close', on: { click: function () { closeLot(l, px, 'manual'); } } }),
            h('button', { cls: 'btn sm ghost', text: 'Edit stop/target', on: { click: function () { editLot(l); } } }),
            (l.stop && ((l.side === 1 && l.stop < l.entry && px > l.entry) || (l.side === -1 && l.stop > l.entry && px < l.entry))) ? h('button', { cls: 'btn sm gold', text: 'Stop to breakeven', on: { click: function () { l.stop = l.entry; UI.toast('Stop moved to breakeven. A free trade!', 'good'); render(); } } }) : null)));
      });
      S.opts.forEach(function (o) {
        var q = optQuote(o), pnl = (q.bid - o.prem) * 100 * o.qty, left = o.exp - S.dayIdx + 1;
        b.appendChild(h('div', { cls: 'pos' },
          h('div', { cls: 'r1' }, h('span', { text: '🎫 ' + o.qty + ' ' + o.sym + ' $' + o.K + (o.type === 'C' ? ' Call' : ' Put') }), h('span', { cls: fmt.cls(pnl), text: fmt.arrow(pnl) + ' ' + fmt.sgn(pnl) })),
          h('div', { cls: 'small mute', text: 'Paid ' + o.prem.toFixed(2) + ' · Now ' + q.bid.toFixed(2) + ' · intrinsic ' + q.intrinsic.toFixed(2) + ' + time ' + q.timeVal.toFixed(2) + ' · ' + left + 'd left' }),
          h('div', { cls: 'row', style: { marginTop: '6px' } }, h('button', { cls: 'btn sm red', text: 'Sell to close', on: { click: function () { closeOpt(o, q.bid, 'manual'); } } }))));
      });
      if (S.P.coach >= 3 && S.lots.length) b.appendChild(h('div', { cls: 'coach', text: 'Tip: your stop and target are already working for you. Sit on your hands!' }));
    }
    function editLot(l) {
      var ns = h('input', { type: 'text', inputmode: 'decimal', value: l.stop || '' }), nt = h('input', { type: 'text', inputmode: 'decimal', value: l.tp || '' });
      var node = h('div', {}, h('label', { text: 'Stop-loss' }), ns, h('label', { text: 'Take-profit' }), nt, h('p', { cls: 'small mute', text: 'Tightening a stop is smart. Moving it AWAY from price is how small losses become big ones, and costs you grade points.' }));
      UI.modal({
        title: 'Edit ' + l.sym, node: node, actions: [{ label: 'Cancel', cls: 'ghost' }, {
          label: 'Save', cls: 'pink', onClick: function () {
            var s2 = parseNum(ns.value), t2 = parseNum(nt.value), px = quote(l.sym).mid;
            if (s2 && ((l.side === 1 && s2 >= px) || (l.side === -1 && s2 <= px))) return warn('That stop would trigger right away.');
            if (s2 && l.stop && ((l.side === 1 && s2 < l.stop) || (l.side === -1 && s2 > l.stop))) l.widened = true;
            if (!l.stop && s2) l.stop0 = s2;
            l.stop = s2; l.tp = t2; render();
          }
        }]
      });
    }
    function renderOrders(b) {
      if (!S.orders.length) b.appendChild(h('p', { cls: 'mute', text: 'No pending limit orders. A limit order waits until the price comes to YOU.' }));
      S.orders.forEach(function (o) {
        b.appendChild(h('div', { cls: 'pos' }, h('div', { cls: 'r1' }, h('span', { text: (o.side === 1 ? 'Buy ' : 'Sell short ') + o.qty + ' ' + o.sym + ' @ ' + o.limit.toFixed(2) })),
          h('div', { cls: 'row' }, h('button', { cls: 'btn sm ghost', text: 'Cancel', on: { click: function () { S.orders.splice(S.orders.indexOf(o), 1); render(); } } }))));
      });
    }
    function renderNews(b) {
      if (!S.news.length) b.appendChild(h('p', { cls: 'mute', text: 'No headlines yet. News can hit any minute, so keep your stops in place.' }));
      S.news.forEach(function (n) { b.appendChild(h('div', { cls: 'news ' + n.kind }, h('div', { cls: 'small mute', text: M.timeLabel(n.m) }), n.text)); });
    }
    function renderLog(b) {
      if (!S.closed.length) b.appendChild(h('p', { cls: 'mute', text: 'Closed trades show up here with a process grade.' }));
      S.closed.slice().reverse().forEach(function (t) {
        b.appendChild(h('div', { cls: 'pos' }, h('div', { cls: 'r1' }, h('span', {}, h('span', { cls: 'grade ' + t.letter, text: t.letter }), ' ' + (t.label || (t.side === 1 ? 'Long ' : 'Short ') + t.sym)), h('span', { cls: fmt.cls(t.pnl), text: fmt.sgn(t.pnl) })),
          h('div', { cls: 'small selectable', text: t.note }),
          h('div', { cls: 'row', style: { marginTop: '4px' } }, h('button', { cls: 'btn sm ghost', text: '📓 Journal note', on: { click: function () { D.journalNote(t.jIndex); } } }))));
      });
    }
    function renderOptions(b) {
      var sym = S.sel, q = quote(sym), exps = O.expiries(S.dayIdx), exp = exps[S.optExp] || exps[0];
      b.appendChild(h('div', { cls: 'seg', style: { marginBottom: '6px' } }, exps.map(function (ex, i) { return h('button', { cls: i === S.optExp ? 'on' : '', text: O.label(ex, S.dayIdx), on: { click: function () { S.optExp = i; S.optSel = null; render(); } } }); })));
      b.appendChild(h('div', { cls: 'small', html: '<b>' + sym + '</b> is ' + q.mid.toFixed(2) + '. Tap an <b>Ask</b> price to pick a contract (1 contract = 100 shares).' }));
      var tb = h('table', { cls: 'tbl chain' }, h('tr', {}, h('th', { text: 'CALL ask' }), h('th', { text: 'Δ' }), h('th', { text: 'Strike' }), h('th', { text: 'PUT ask' }), h('th', { text: 'Δ' })));
      O.chain(q.mid, sym, exp, S.dayIdx, S.m, ivMult(sym)).forEach(function (r) {
        var atm = Math.abs(r.K - q.mid) === Math.min.apply(null, O.strikes(q.mid).map(function (k) { return Math.abs(k - q.mid); }));
        var selC = S.optSel && S.optSel.type === 'C' && S.optSel.K === r.K, selP = S.optSel && S.optSel.type === 'P' && S.optSel.K === r.K;
        tb.appendChild(h('tr', { cls: atm ? 'atm' : '' },
          h('td', { cls: 'cell' + (selC ? ' sel' : '') + (q.mid > r.K ? ' itm' : ''), on: { click: function () { S.optSel = { type: 'C', K: r.K }; render(); } } }, r.C.ask.toFixed(2)),
          h('td', { cls: 'small', text: r.C.delta.toFixed(2) }), h('td', { cls: 'k', text: r.K.toFixed(r.K % 1 ? 1 : 0) }),
          h('td', { cls: 'cell' + (selP ? ' sel' : '') + (q.mid < r.K ? ' itm' : ''), on: { click: function () { S.optSel = { type: 'P', K: r.K }; render(); } } }, r.P.ask.toFixed(2)),
          h('td', { cls: 'small', text: r.P.delta.toFixed(2) })));
      });
      b.appendChild(tb);
      b.appendChild(h('div', { cls: 'small mute', text: 'Green shading = in the money. The gold row is at the money.' }));
      if (S.optSel) {
        var sel = S.optSel, oq = O.quote(sel.type, q.mid, sel.K, exp, S.dayIdx, S.m, sym, ivMult(sym)), n = Math.max(1, Math.floor(parseNum(S.OT.qty)));
        var be = sel.type === 'C' ? sel.K + oq.ask : sel.K - oq.ask, cost = oq.ask * 100 * n;
        var panel = h('div', { cls: 'sizer selectable' }, h('b', { text: sym + ' $' + sel.K + (sel.type === 'C' ? ' Call' : ' Put') }),
          h('div', { html: 'Premium <b>' + oq.ask.toFixed(2) + '</b> x 100 x ' + n + ' = <b>' + fmt.usd(cost) + '</b> (max loss, ' + (cost / equity() * 100).toFixed(1) + '% of account)<br>Intrinsic ' + oq.intrinsic.toFixed(2) + ' + time value ' + oq.timeVal.toFixed(2) + '<br>Breakeven at expiry: <b>' + be.toFixed(2) + '</b>' }));
        b.appendChild(panel);
        var qi = h('input', { type: 'text', inputmode: 'numeric', value: S.OT.qty, 'aria-label': 'Contracts' }); qi.addEventListener('input', function () { S.OT.qty = qi.value; });
        var si = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Exit if premium falls to', value: S.OT.stop, 'aria-label': 'Option stop' }); si.addEventListener('input', function () { S.OT.stop = si.value; });
        var ti = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Take profit at premium', value: S.OT.tp, 'aria-label': 'Option target' }); ti.addEventListener('input', function () { S.OT.tp = ti.value; });
        var rs = h('select', {}, REASONS.map(function (r) { return h('option', { value: r[0], text: r[1], selected: r[0] === S.OT.reason }); })); rs.addEventListener('change', function () { S.OT.reason = rs.value; });
        var cv = h('canvas', { style: { height: '150px', width: '100%', borderRadius: '12px' } });
        b.appendChild(h('label', { cls: 'small', text: 'Contracts' })); b.appendChild(qi);
        b.appendChild(h('div', { cls: 'two', style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' } }, si, ti));
        b.appendChild(rs);
        b.appendChild(h('div', { cls: 'chartbox', style: { marginTop: '8px' } }, cv));
        b.appendChild(h('button', { cls: 'btn lg green', style: { width: '100%', marginTop: '8px' }, text: 'Buy to open', on: { click: buyOption } }));
        if (S.P.coach >= 2) b.appendChild(h('div', { cls: 'coach', text: 'Buying options can lose 100% of the premium. Keep it small (about 1-2% of your account) and watch the days left. Theta melts the ice cream!' }));
        setTimeout(function () {
          if (!cv.isConnected) return;
          var spot = q.mid, rng = spot * 0.25;
          G.Chart.payoff(cv, function (s) { var v = O.intrinsic(sel.type, s, sel.K); return (v - oq.ask) * 100 * n; }, { xmin: spot - rng, xmax: spot + rng, cur: spot, marks: [{ x: sel.K, label: 'strike', color: '#FFC94A' }, { x: be, label: 'breakeven', color: '#fff', row: 1 }] });
        }, 0);
      }
    }
    D.render = render; S.render = render;
  };

  // journal note modal
  D.journalNote = function (idx) {
    var t = ST.d.trades[idx]; if (!t) return;
    var ta = h('textarea', { rows: 4, placeholder: 'What did you feel? What would you do differently?', text: t.usernote || '' }); ta.value = t.usernote || '';
    UI.modal({
      title: 'Journal: ' + t.sym, node: h('div', {}, h('p', { cls: 'small selectable', text: 'Grade ' + t.letter + '. ' + t.note }), ta), actions: [{ label: 'Cancel', cls: 'ghost' }, {
        label: 'Save', cls: 'pink', onClick: function () {
          var had = !!t.usernote; t.usernote = ta.value.trim();
          if (t.usernote && !had) { ST.d.stats.notes++; ST.addXP(5); if (ST.d.stats.notes >= 5) ST.badge('journaler'); }
          ST.save(); UI.toast('Saved to your journal', 'good');
        }
      }]
    });
  };
  D.exit = function () { if (G.Main) G.Main.map(); };
})();
