/* Price engine: seeded random walk, intraday smile, mean reversion, news shocks, gaps */
(function () {
  'use strict';
  var G = window.Game;
  var M = G.Market = {};
  var N = 390; // minutes in a trading day (9:30 to 16:00)

  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { var u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  M.rng = mulberry; M.gauss = gauss;
  M.N = N;
  M.timeLabel = function (m) {
    var mm = 570 + Math.min(N, Math.floor(m)), hh = Math.floor(mm / 60), mi = mm % 60, ap = hh >= 12 ? 'PM' : 'AM';
    hh = hh % 12 || 12; return hh + ':' + (mi < 10 ? '0' : '') + mi + ' ' + ap;
  };

  // intraday volatility smile: busy at open and close
  var W = [], K = 1;
  (function () {
    var s = 0, t;
    for (t = 0; t < N; t++) { W[t] = 1 + 1.1 * Math.exp(-t / 22) + 0.7 * Math.exp(-(N - 1 - t) / 28); s += W[t] * W[t]; }
    K = Math.sqrt(N / s);
  })();

  var GOOD = ['{n} beats expectations on weekly sales!', '{n} announces a big new partnership.', 'A top analyst upgrades {n} to "Buy".', '{n} reveals a surprise new product. Fans are cheering.', '{n} signs a deal with a famous influencer.'];
  var BAD = ['{n} warns that sales may be slower than hoped.', 'A top analyst downgrades {n}.', '{n} delays its next product.', 'A rival launches a cheaper copy of {n}.', '{n} recalls a batch of products.'];
  var RUMOR = ['Rumor on social media: {n} is getting bought out!! (Unconfirmed)', 'Viral post says {n} will "go to the moon" (no proof).'];
  var MACRO_UP = 'The central bank keeps rates steady. Markets relax.';
  var MACRO_DN = 'A surprise inflation report worries investors. Everything wobbles.';

  M.autoEvents = function (rng, syms, count) {
    var ev = [], used = [], k, tries = 0;
    count = count === undefined ? 2 : count;
    while (ev.length < count && tries++ < 60) {
      var m = 35 + Math.floor(rng() * 300);
      if (used.some(function (u) { return Math.abs(u - m) < 30; })) continue;
      used.push(m);
      var r = rng(), sym = syms[Math.floor(rng() * syms.length)], c = G.TICKERS[sym];
      var mag = (0.014 + rng() * 0.022) * Math.sqrt(c.vol / 0.02);
      if (r < 0.2) ev.push({ m: m, sym: sym, shock: 0.03 + rng() * 0.025, fade: true, kind: 'rumor', text: RUMOR[Math.floor(rng() * RUMOR.length)].replace('{n}', c.name) });
      else if (r < 0.32) { var up = rng() < 0.5; ev.push({ m: m, sym: 'ALL', shock: (up ? 1 : -1) * (0.008 + rng() * 0.008), kind: 'macro', text: up ? MACRO_UP : MACRO_DN }); }
      else { var good = rng() < 0.52; var arr = good ? GOOD : BAD; ev.push({ m: m, sym: sym, shock: (good ? 1 : -1) * mag, kind: good ? 'good' : 'bad', text: arr[Math.floor(rng() * arr.length)].replace('{n}', c.name) }); }
    }
    return ev.sort(function (a, b) { return a.m - b.m; });
  };

  M.openFor = function (sym, rng) {
    var c = G.TICKERS[sym], prev = G.State.d.prices[sym] || c.base;
    var o = prev * Math.exp(gauss(rng) * c.vol * 0.35 + 0.12 * Math.log(c.base / prev));
    return Math.round(Math.max(c.base * 0.55, Math.min(c.base * 1.6, o)) * 100) / 100;
  };

  /**
   * Generate one whole trading day.
   * o: { seed, syms, events (array or null for auto), eventCount, shocks:[{start,dur,pct}], open:{SYM:price}, volMult, spreadMult, gaps }
   */
  M.newDay = function (o) {
    var rng = mulberry(o.seed || 1), syms = o.syms, P = G.Skill.params();
    var volMult = o.volMult !== undefined ? o.volMult : P.vol;
    var day = { seed: o.seed, syms: syms, series: {}, spreadMult: o.spreadMult !== undefined ? o.spreadMult : P.spread, ivMult: o.ivMult || null };
    var events = o.events || M.autoEvents(rng, syms, o.eventCount !== undefined ? o.eventCount : P.news);
    day.events = events;
    var mkt = [], t, k;
    for (t = 0; t < N; t++) {
      var s = gauss(rng) * 0.00028 * W[t] * K;
      (o.shocks || []).forEach(function (sh) { if (t >= sh.start && t < sh.start + sh.dur) s += sh.pct / sh.dur; });
      mkt[t] = s;
    }
    syms.forEach(function (sym) {
      var c = G.TICKERS[sym], open = (o.open && o.open[sym]) || M.openFor(sym, rng);
      var sigDay = c.vol * volMult, p = open, px = [open], bars = [], prevR = 0, anchor = open * (1 + (rng() - 0.5) * 0.01);
      var evs = events.filter(function (e) { return e.sym === sym || e.sym === 'ALL'; });
      var drift = c.drift + (rng() - 0.5) * 0.0004;
      var evPlus = (o.extra && o.extra[sym]) || null;
      for (t = 0; t < N; t++) {
        var boost = 1, imp = 0;
        for (k = 0; k < evs.length; k++) {
          var e = evs[k], dt = t - e.m, sc = e.sym === 'ALL' ? c.beta : 1;
          if (dt >= 0) boost += 1.2 * Math.exp(-dt / 14);
          if (e.gap) { if (dt === 0) imp += Math.log(1 + e.shock); }
          else {
            if (dt >= 0 && dt < 4) imp += sc * e.shock / 4;
            if (e.fade && dt >= 12 && dt < 52) imp -= 0.95 * e.shock / 40;
          }
        }
        var sig = sigDay / Math.sqrt(N) * W[t] * K * Math.min(boost, 3);
        var z = gauss(rng);
        var r = drift / N * 40 + 0.004 * Math.log(anchor / p) + sig * z + c.mom * prevR + c.beta * mkt[t] + imp;
        if (evPlus && evPlus[t]) r += evPlus[t];
        prevR = sig * z;
        var p2 = p * Math.exp(r);
        var wick = Math.abs(gauss(rng)) * sig * 0.55;
        bars.push({
          o: p, c: p2,
          h: Math.max(p, p2) * (1 + wick * (0.4 + rng())), l: Math.min(p, p2) * (1 - wick * (0.4 + rng())),
          v: Math.round(c.v0 / 20 * W[t] * (0.6 + rng() * 0.8) * (1 + 6 * Math.abs(z) / 3) * (boost > 1.5 ? 2.2 : 1))
        });
        p = p2; px.push(p2);
      }
      day.series[sym] = { open: open, px: px, bars: bars };
    });
    // prior session: separate derived seeds, generated AFTER today so today's path is unchanged
    syms.forEach(function (sym, si) {
      var c = G.TICKERS[sym], s = day.series[sym];
      day.series[sym].prior = M.priorSession(c, s.open, ((o.seed || 1) * 2654435761 + 977 * (si + 1) + 12345) >>> 0, volMult);
    });
    return day;
  };

  /** ~390 minute bars that end near `open` (small overnight gap), same volatility character */
  M.priorSession = function (c, open, seed, volMult) {
    var r = mulberry(seed), gap = Math.max(-0.018, Math.min(0.018, gauss(r) * c.vol * 0.25));
    var sigDay = c.vol * volMult, p = 100, bars = [], prevR = 0, t, anchor = 100 * (1 + (r() - 0.5) * 0.02);
    var drift = c.drift + (r() - 0.5) * 0.0004;
    for (t = 0; t < N; t++) {
      var sig = sigDay / Math.sqrt(N) * W[t] * K, z = gauss(r);
      var ret = drift / N * 40 + 0.004 * Math.log(anchor / p) + sig * z + c.mom * prevR;
      prevR = sig * z;
      var p2 = p * Math.exp(ret), wick = Math.abs(gauss(r)) * sig * 0.55;
      bars.push({ o: p, c: p2, h: Math.max(p, p2) * (1 + wick * (0.4 + r())), l: Math.min(p, p2) * (1 - wick * (0.4 + r())), v: Math.round(c.v0 / 20 * W[t] * (0.6 + r() * 0.8) * (1 + 6 * Math.abs(z) / 3)) });
      p = p2;
    }
    var f = (open / (1 + gap)) / p;
    return bars.map(function (b) { return { o: b.o * f, h: b.h * f, l: b.l * f, c: b.c * f, v: b.v }; });
  };

  M.mid = function (day, sym, m) { return day.series[sym].px[Math.min(N, Math.max(0, Math.floor(m)))]; };
  M.quote = function (day, sym, m) {
    var c = G.TICKERS[sym], mid = M.mid(day, sym, m);
    var sp = Math.max(0.01, Math.round(mid * c.spread * day.spreadMult * 100) / 100);
    var bid = Math.round((mid - sp / 2) * 100) / 100, ask = Math.round((mid + sp / 2) * 100) / 100;
    if (ask <= bid) ask = bid + 0.01;
    var op = day.series[sym].open;
    return { mid: mid, bid: bid, ask: ask, spread: Math.round((ask - bid) * 100) / 100, chg: mid - op, chgPct: (mid - op) / op, open: op };
  };

  /** aggregate minute bars to candles of tf minutes, up through minute m (partial last candle included) */
  M.candles = function (day, sym, m, tf) {
    var bars = day.series[sym].bars, out = [], i, cur = null, end = Math.min(N, Math.floor(m));
    for (i = 0; i < end; i++) {
      var b = bars[i];
      if (!cur || i % tf === 0) { cur = { o: b.o, h: b.h, l: b.l, c: b.c, v: b.v, i: i }; out.push(cur); }
      else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; }
    }
    return out;
  };

  /** yesterday's candles aggregated to tf, indexes i = -1000 + minute (distinct from today's >= 0), flagged p:true */
  M.priorCandles = function (day, sym, tf) {
    var bars = day.series[sym].prior || [], out = [], cur = null, i;
    for (i = 0; i < bars.length; i++) {
      var b = bars[i];
      if (!cur || i % tf === 0) { cur = { o: b.o, h: b.h, l: b.l, c: b.c, v: b.v, i: i - 1000, p: true }; out.push(cur); }
      else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; }
    }
    return out;
  };
  /** prior session tail (constant length so indexes stay stable) + today's candles. extra = prior candles to keep (>= window + MA length) */
  M.deskCandles = function (day, sym, m, tf, extra) {
    var pr = M.priorCandles(day, sym, tf);
    if (extra !== undefined) pr = pr.slice(Math.max(0, pr.length - extra));
    return pr.concat(M.candles(day, sym, m, tf));
  };
  /** label for a candle index: "Yday 3:45" for prior candles */
  M.candleLabel = function (i) { return i < 0 ? 'Yday ' + M.timeLabel(i + 1000).replace(/ [AP]M/, '') : M.timeLabel(i).replace(/ [AP]M/, ''); };

  M.dayStats = function (day, sym) { var s = day.series[sym]; return { close: s.px[N], open: s.open }; };
  M.commit = function (day) { day.syms.forEach(function (s) { G.State.d.prices[s] = Math.round(day.series[s].px[N] * 100) / 100; }); };
  M.seedFor = function (n) { return (n * 7919 + 104729) >>> 0; };
})();
