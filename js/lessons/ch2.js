/* Chapter 2: Chart Canyon, Reading Charts */
(function () {
  'use strict';
  var G = window.Game, h = G.h, UI = G.UI, fmt = G.fmt, L = G.L, M = G.Market;

  function genBars(n, start, drift, sig, vol0) {
    var p = start, out = [], i;
    for (i = 0; i < n; i++) {
      var o = p, z = M.gauss(Math.random), c = o * (1 + drift + sig * z);
      var hi = Math.max(o, c) * (1 + Math.abs(M.gauss(Math.random)) * sig * 0.5), lo = Math.min(o, c) * (1 - Math.abs(M.gauss(Math.random)) * sig * 0.5);
      out.push({ o: o, h: hi, l: lo, c: c, v: Math.round((vol0 || 1000) * (0.6 + Math.random() * 0.9) * (1 + Math.abs(z) * 0.6)), i: i });
      p = c;
    }
    return out;
  }
  function range(n, mid, amp, noise) {
    var out = [], i, prev = mid;
    for (i = 0; i < n; i++) {
      var c = mid + amp * Math.sin(i / 4.3 + 0.5) + (Math.random() - 0.5) * noise, o = prev;
      var hi = Math.max(o, c) + Math.random() * 0.5, lo = Math.min(o, c) - Math.random() * 0.5;
      out.push({ o: o, h: hi, l: lo, c: c, v: Math.round(800 + Math.random() * 700), i: i }); prev = c;
    }
    return out;
  }

  // ---- A: line vs candles ----
  function lineVsCandle(box, ctx) {
    var bars = genBars(40, 50, 0.002, 0.012), mode = 'line', taps = 0, toggled = false;
    var cv = h('canvas', { style: { width: '100%', height: '260px', borderRadius: '14px' } }), ro = h('div', { cls: 'selectable mute small', text: 'Tap the chart to inspect a candle.', style: { minHeight: '22px' } });
    var seg = h('div', { cls: 'seg' }, h('button', { text: 'Line', cls: 'on', on: { click: function () { mode = 'line'; toggled = true; draw(); } } }), h('button', { text: 'Candlesticks', on: { click: function () { mode = 'candle'; toggled = true; draw(); } } }));
    function draw() {
      Array.prototype.forEach.call(seg.children, function (b, i) { b.className = (i === 0) === (mode === 'line') ? 'on' : ''; });
      if (mode === 'line') G.Chart.line(cv, bars.map(function (b) { return b.c; }), { fill: true, slots: 40 });
      else G.Chart.candles(cv, bars, { window: 40, slots: 40, volume: true, title: 'BOBA' });
      if (toggled && taps) ctx.done();
    }
    cv.addEventListener('pointerdown', function (e) {
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, m = cv._m, k;
      if (mode === 'line') k = Math.round((x - m.padL) / m.pw * (m.n - 1)); else k = m.start + m.kOf(x);
      k = Math.max(0, Math.min(bars.length - 1, k)); var b = bars[k]; taps++;
      ro.innerHTML = 'Candle ' + (k + 1) + ': <b>Open</b> ' + b.o.toFixed(2) + ' · <b>High</b> ' + b.h.toFixed(2) + ' · <b>Low</b> ' + b.l.toFixed(2) + ' · <b>Close</b> ' + b.c.toFixed(2) + ' · ' + (b.c >= b.o ? '▲ up (green)' : '▼ down (red)'); draw();
    });
    box.appendChild(h('p', { cls: 'selectable', html: 'A <b>line chart</b> connects closing prices, simple and clean. <b>Candlesticks</b> pack four prices into each shape. Switch views and tap around!' }));
    box.appendChild(seg); box.appendChild(h('div', { cls: 'chartbox', style: { margin: '8px 0' } }, cv)); box.appendChild(ro);
    box.appendChild(L.callout('<b>▲ Green = price went UP</b> (close above open). <b>▼ Red = price went DOWN</b>. Thin lines are <b>wicks</b>: the highest and lowest prices reached. The bars at the bottom are <b>volume</b>: how many shares traded.', 'blue'));
    setTimeout(draw, 20);
  }

  // ---- B: build a candle ----
  function buildCandle(box, ctx) {
    var tasks = [
      { o: 50, h: 56, l: 47, c: 54, txt: 'Price opened at $50, climbed as high as $56, dipped as low as $47, and closed at $54.' },
      { o: 52, h: 53, l: 44, c: 46, txt: 'Price opened at $52, peaked at $53, crashed to $44 and closed at $46.' },
      { o: 48, h: 51, l: 42, c: 50, txt: 'Price opened at $48, reached $51, plunged to $42, then recovered to close at $50.' }
    ], ti = 0, v, active = null, msg = h('div', { cls: 'callout selectable' });
    var cv = h('canvas', { style: { width: '100%', height: '300px', borderRadius: '14px', touchAction: 'none' } });
    var txt = h('p', { cls: 'selectable' });
    var MIN = 40, MAX = 60;
    function reset() { var t = tasks[ti]; v = { o: 50, h: 52, l: 48, c: 50 }; txt.innerHTML = '<b>Candle ' + (ti + 1) + ' of 3:</b> ' + t.txt + ' Drag the 4 handles.'; msg.className = 'callout'; msg.textContent = 'Handles: O = open, H = high, L = low, C = close.'; draw(); }
    function geom() { var f = G.Chart.fit(cv); return { f: f, top: 20, bot: f.h - 20, cx: f.w / 2 }; }
    function Y(g, p) { return g.top + (MAX - p) / (MAX - MIN) * (g.bot - g.top); }
    function P(g, y) { return Math.max(MIN, Math.min(MAX, MAX - (y - g.top) / (g.bot - g.top) * (MAX - MIN))); }
    function pos(g, k) { var dx = { o: -46, c: 46, h: 0, l: 0 }[k]; return [g.cx + dx, Y(g, v[k])]; }
    function draw() {
      var g = geom(), ctx2 = g.f.ctx, i;
      ctx2.fillStyle = '#0F1A33'; ctx2.fillRect(0, 0, g.f.w, g.f.h);
      ctx2.font = '11px Nunito'; ctx2.fillStyle = 'rgba(255,255,255,.7)'; ctx2.textAlign = 'left';
      for (i = MIN; i <= MAX; i += 4) { var y = Y(g, i); ctx2.strokeStyle = 'rgba(255,255,255,.08)'; ctx2.beginPath(); ctx2.moveTo(0, y); ctx2.lineTo(g.f.w, y); ctx2.stroke(); ctx2.fillText('$' + i, 4, y - 3); }
      var up = v.c >= v.o, col = up ? '#2EC27E' : '#FF5A5F';
      ctx2.strokeStyle = col; ctx2.fillStyle = col; ctx2.lineWidth = 3; ctx2.beginPath(); ctx2.moveTo(g.cx, Y(g, v.h)); ctx2.lineTo(g.cx, Y(g, v.l)); ctx2.stroke();
      var y1 = Y(g, Math.max(v.o, v.c)), y2 = Y(g, Math.min(v.o, v.c));
      ctx2.globalAlpha = .9; ctx2.fillRect(g.cx - 26, y1, 52, Math.max(3, y2 - y1)); ctx2.globalAlpha = 1;
      ctx2.fillStyle = '#fff'; ctx2.font = '800 13px Nunito'; ctx2.textAlign = 'center';
      ctx2.fillText(up ? '▲ UP candle' : '▼ DOWN candle', g.cx, 14);
      ['o', 'c', 'h', 'l'].forEach(function (k) {
        var p = pos(g, k); ctx2.fillStyle = k === active ? '#FFC94A' : '#FF7AA2'; ctx2.strokeStyle = '#fff'; ctx2.lineWidth = 3; ctx2.beginPath(); ctx2.arc(p[0], p[1], 18, 0, 6.3); ctx2.fill(); ctx2.stroke();
        ctx2.fillStyle = '#14213D'; ctx2.font = '800 14px Fredoka'; ctx2.textBaseline = 'middle'; ctx2.fillText(k.toUpperCase(), p[0], p[1] + 1);
        ctx2.fillStyle = '#fff'; ctx2.font = '700 12px Nunito'; ctx2.textAlign = k === 'o' ? 'right' : 'left'; ctx2.fillText('$' + v[k].toFixed(1), p[0] + (k === 'o' ? -24 : 24), p[1]); ctx2.textAlign = 'center'; ctx2.textBaseline = 'alphabetic';
      });
    }
    function handle(e) {
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, g = geom();
      if (e.type === 'pointerdown') {
        var best = null, bd = 1e9; ['o', 'c', 'h', 'l'].forEach(function (k) { var p = pos(g, k), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = k; } });
        if (bd < 44) active = best; else active = null;
        try { cv.setPointerCapture(e.pointerId); } catch (z) { /* ignore */ }
      }
      if (active && (e.type === 'pointermove' || e.type === 'pointerdown')) { v[active] = Math.round(P(g, y) * 2) / 2; var hi = Math.max(v.o, v.c, v.h), lo = Math.min(v.o, v.c, v.l); v.h = Math.max(v.h, hi); v.l = Math.min(v.l, lo); if (active === 'h') v.h = Math.max(v.h, v.o, v.c); if (active === 'l') v.l = Math.min(v.l, v.o, v.c); draw(); }
      if (e.type === 'pointerup' || e.type === 'pointercancel') active = null;
    }
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (ev) { cv.addEventListener(ev, handle); });
    var check = h('button', { cls: 'btn green', text: 'Check my candle', on: { click: function () {
      var t = tasks[ti], ok = ['o', 'h', 'l', 'c'].every(function (k) { return Math.abs(v[k] - t[k]) <= 1; });
      if (ok) {
        UI.sfx('right'); msg.className = 'callout blue'; msg.innerHTML = '✅ <b>Perfect!</b> ' + (t.c >= t.o ? 'Close above open makes it a green UP candle.' : 'Close below open makes it a red DOWN candle.') + (t.l < t.o - 4 ? ' That long lower wick shows sellers pushed hard but buyers fought back.' : '');
        ti++; if (ti >= tasks.length) { G.Skill.miniResult('candle', 1); ctx.done(); check.disabled = true; } else setTimeout(reset, 1400);
      } else { UI.sfx('wrong'); msg.className = 'callout pink'; msg.innerHTML = 'Not quite. Remember: <b>H</b> is the highest price and <b>L</b> is the lowest. <b>O</b> and <b>C</b> make the body.'; G.Skill.hint(); }
    } } });
    box.appendChild(txt); box.appendChild(h('div', { cls: 'chartbox' }, cv)); box.appendChild(msg); box.appendChild(h('div', { cls: 'row', style: { marginTop: '8px' } }, check));
    reset();
  }

  // ---- C: support & resistance + MA ----
  function supportRes(box, ctx) {
    var bars = range(60, 52, 4, 1.6), maOn = false, step = 0, found = {};
    var lows = Math.min.apply(null, bars.map(function (b) { return b.l; })), highs = Math.max.apply(null, bars.map(function (b) { return b.h; }));
    var cv = h('canvas', { style: { width: '100%', height: '280px', borderRadius: '14px' } }), msg = h('div', { cls: 'callout selectable' }), marks = [];
    function draw() { G.Chart.candles(cv, bars, { window: 60, slots: 60, volume: true, ma: maOn ? 10 : 0, lines: marks, noLast: true, title: 'ZOOM sideways chart' }); }
    cv.addEventListener('pointerdown', function (e) {
      var r = cv.getBoundingClientRect(), p = cv._m.pOf(e.clientY - r.top), want = step === 0 ? lows : highs;
      if (step > 1) return;
      var ok = Math.abs(p - want) <= 1.4, col = step === 0 ? '#2EC27E' : '#FF5A5F';
      marks.push({ y: want, color: col, label: step === 0 ? 'Support' : 'Resistance', dash: false, fit: true });
      if (ok) { UI.sfx('right'); msg.className = 'callout blue'; msg.innerHTML = '✅ Nice eye! ' + (step === 0 ? 'The price kept bouncing UP off this <b>floor</b>. That is <b>support</b>. Now tap where the price keeps bumping its head: <b>resistance</b>.' : 'Price kept getting rejected at this <b>ceiling</b>. That is <b>resistance</b>. Tip: broken support often becomes new resistance!'); step++; if (step > 1) ctx.done(); }
      else { UI.sfx('wrong'); marks.pop(); msg.className = 'callout pink'; msg.innerHTML = 'Close! Look for a price level where the lows ' + (step === 0 ? 'keep bouncing (the floor)' : 'keep stalling (the ceiling)') + ' and try again. I will show you:'; marks.push({ y: want, color: col, label: step === 0 ? 'Support' : 'Resistance', dash: true, fit: true }); G.Skill.hint(); setTimeout(function () { marks.pop(); draw(); }, 2400); }
      draw();
    });
    msg.innerHTML = '<b>Job:</b> Tap the chart where you think <b>support</b> (the floor) is.';
    var maBtn = h('button', { cls: 'chip', text: 'Show 10-candle moving average', on: { click: function () { maOn = !maOn; maBtn.classList.toggle('on', maOn); draw(); } } });
    box.appendChild(h('p', { cls: 'selectable', html: '<b>Support</b> is a price floor where buyers keep stepping in. <b>Resistance</b> is a ceiling where sellers keep stepping in. The <b>moving average</b> (gold line) smooths price into a clean trend line.' }));
    box.appendChild(h('div', { cls: 'chartbox', style: { margin: '8px 0' } }, cv)); box.appendChild(maBtn); box.appendChild(msg);
    setTimeout(draw, 20);
  }

  // ---- C2: name the trend ----
  function trends(box, ctx) {
    var rounds = UI.shuffle(['up', 'down', 'side', 'up', 'down', 'side']).slice(0, 4), ri = 0, score = 0, vals;
    var cv = h('canvas', { style: { width: '100%', height: '200px', borderRadius: '14px' } }), msg = h('div', { cls: 'callout selectable', text: 'What is the trend?' }), btns = h('div', { cls: 'row' });
    function gen() { var t = rounds[ri], b = genBars(40, 50, t === 'up' ? 0.006 : t === 'down' ? -0.006 : 0, 0.008); vals = b; draw(); }
    function draw() { G.Chart.candles(cv, vals, { window: 40, slots: 40, ma: 8, noLast: true, title: 'Round ' + (ri + 1) + ' of ' + rounds.length }); }
    [['up', '▲ Uptrend'], ['down', '▼ Downtrend'], ['side', '▬ Sideways']].forEach(function (o) {
      btns.appendChild(h('button', { cls: 'btn ghost', text: o[1], on: { click: function () {
        var ok = rounds[ri] === o[0]; if (ok) score++; UI.sfx(ok ? 'right' : 'wrong');
        msg.className = 'callout ' + (ok ? 'blue' : 'pink'); msg.textContent = ok ? 'Yes! ' + { up: 'Higher highs and higher lows.', down: 'Lower highs and lower lows.', side: 'Bouncing in a range, going nowhere.' }[rounds[ri]] : 'It was a ' + { up: 'uptrend (higher highs, higher lows)', down: 'downtrend (lower highs, lower lows)', side: 'sideways range' }[rounds[ri]] + '.';
        ri++; if (ri >= rounds.length) { G.Skill.miniResult('trend', score / rounds.length); msg.textContent += ' Done: ' + score + ' / ' + rounds.length + '!'; ctx.done(); btns.style.display = 'none'; } else setTimeout(function () { gen(); msg.className = 'callout'; msg.textContent = 'What is the trend?'; }, 1200);
      } } }));
    });
    box.appendChild(h('p', { cls: 'selectable', html: 'A <b>trend</b> is the general direction: <b>up</b> (higher highs and higher lows), <b>down</b> (lower highs and lower lows) or <b>sideways</b>. "The trend is your friend," traders say, until it ends.' }));
    box.appendChild(h('div', { cls: 'chartbox', style: { margin: '8px 0' } }, cv)); box.appendChild(msg); box.appendChild(btns);
    setTimeout(gen, 20);
  }

  // ---- D: Candle Crystal Ball ----
  function crystal(box, ctx) {
    var round = 0, N = 10, score = 0, bars, future, trendDir, stage = 'pick';
    var cv = h('canvas', { style: { width: '100%', height: '280px', borderRadius: '14px' } }), msg = h('div', { cls: 'callout selectable' }), btns = h('div', { cls: 'row' }), head = h('div', { cls: 'row sp' });
    function gen() {
      trendDir = Math.random() < 0.5 ? 1 : -1;
      var all = genBars(35, 50, trendDir * 0.004, 0.012); // trend present, but noisy
      // next 5 candles continue trend with ~60% odds, else reverse
      var cont = Math.random() < 0.6, last = all[29].c;
      bars = all.slice(0, 30); future = genBars(5, last, (cont ? trendDir : -trendDir) * 0.007, 0.01);
      future.forEach(function (f, i) { f.i = 30 + i; });
      stage = 'pick'; draw();
      head.innerHTML = ''; head.appendChild(h('b', { text: 'Round ' + (round + 1) + ' / ' + N })); head.appendChild(h('span', { cls: 'pill', text: '🔮 Score ' + score }));
      msg.className = 'callout'; msg.innerHTML = 'After <b>5 more candles</b>, will the price close <b>above</b> the last close (the dotted line)?'; btns.style.display = '';
    }
    function draw(reveal) {
      var shown = reveal ? bars.concat(future) : bars, last = bars[bars.length - 1].c;
      G.Chart.candles(cv, shown, { window: 35, slots: 35, ma: 10, volume: true, noLast: !reveal, lines: [{ y: last, color: '#FFC94A', label: 'last close', fit: true }], title: 'Candle Crystal Ball' });
    }
    function pick(up) {
      if (stage !== 'pick' || !future) return; stage = 'done';
      var end = future[future.length - 1].c, last = bars[bars.length - 1].c, wentUp = end > last, ok = wentUp === up;
      if (ok) score++; draw(true); UI.sfx(ok ? 'right' : 'wrong'); btns.style.display = 'none';
      msg.className = 'callout ' + (ok ? 'blue' : 'pink');
      msg.innerHTML = (ok ? '✅ Right! ' : '❌ Not this time. ') + 'Price went ' + (wentUp ? '▲ up' : '▼ down') + ' (' + fmt.pct((end - last) / last, 1) + '). ' + (round < N - 1 ? '' : '');
      var nxt = h('button', { cls: 'btn pink', text: round < N - 1 ? 'Next chart ▶' : 'See result', on: { click: function () { round++; if (round >= N) finish(); else gen(); } } });
      msg.appendChild(h('div', { style: { marginTop: '8px' } }, nxt));
    }
    function finish() {
      G.Skill.miniResult('crystal', score / N); if (score >= 7) G.State.badge('crystal');
      head.innerHTML = ''; btns.style.display = 'none'; msg.className = 'callout blue';
      msg.innerHTML = '<b>You scored ' + score + ' / ' + N + '.</b> ' + (score >= 7 ? 'Wow, sharp eyes! ' : score >= 5 ? 'Solid, better than chance! ' : 'Totally normal. ') + 'Here is the secret: even with a clear trend, the next few candles only follow it about <b>6 times out of 10</b>. Patterns are <b>probabilities, not guarantees</b>. That is why every trade needs a stop-loss, and why we think in odds, not certainties.';
      ctx.done(score / N);
    }
    btns.appendChild(h('button', { cls: 'btn green lg', text: '▲ Higher', on: { click: function () { pick(true); } } })); btns.appendChild(h('button', { cls: 'btn red lg', text: '▼ Lower', on: { click: function () { pick(false); } } }));
    box.appendChild(h('p', { cls: 'selectable', html: 'Peek into the <b>Crystal Ball</b>: read the chart and the gold moving average, then predict. You get 10 charts.' }));
    box.appendChild(head); box.appendChild(h('div', { cls: 'chartbox', style: { margin: '8px 0' } }, cv)); box.appendChild(btns); box.appendChild(msg);
    setTimeout(gen, 20);
  }

  G.Chapters[2] = {
    n: 2, title: 'Chart Canyon', sub: 'Reading Charts', icon: '📊', color: '#5BB8FF',
    blurb: 'Candles, wicks, trends, support and a crystal ball.',
    steps: function () {
      return [
        { t: 'say', scene: 'canyon', lines: [
          { who: 'narr', text: 'A red-rock canyon stretches ahead. Every cliff face looks like a giant chart.' },
          { who: 'sky', expr: 'excited', text: 'Welcome to Chart Canyon! Charts are the market\'s diary: they show where the price has been.' },
          { who: 'pearl', expr: 'wise', text: 'Charts do not tell the future, dear. They tell you what happened, and how the crowd behaved. Learn to read the crowd.' },
          { who: 'sky', expr: 'thinking', text: 'Ready? Let us decode candlesticks. Each one tells a tiny story.' }
        ] },
        { t: 'learn', title: 'Line charts and candles', gate: true, xp: 10, words: ['candle', 'ohlc', 'wick', 'volume'], tip: { who: 'sky', expr: 'happy', text: 'Green = up, red = down. And the arrows ▲▼ always back up the colors!' }, build: lineVsCandle },
        { t: 'learn', title: 'Build a candle', gate: true, xp: 15, tip: { who: 'sky', expr: 'excited', text: 'Open, High, Low, Close. Drag the pink handles to build each candle!' }, build: buildCandle },
        { t: 'learn', title: 'Trends', gate: true, xp: 10, words: ['trend'], tip: { who: 'pearl', expr: 'wise', text: 'Up, down, or sideways. Always know which one you are in.' }, build: trends },
        { t: 'learn', title: 'Support, resistance and moving averages', gate: true, xp: 15, words: ['support', 'resistance', 'ma'], tip: { who: 'sky', expr: 'thinking', text: 'Floors and ceilings. Find them before the crowd does.' }, build: supportRes },
        { t: 'learn', title: 'Mini-game: Candle Crystal Ball', gate: true, xp: 25, tip: { who: 'sky', expr: 'proud', text: 'Can you out-guess the market? Spoiler: nobody gets it right every time.' }, build: crystal },
        { t: 'quiz', chapter: 2, title: 'Chart Canyon Quiz' }
      ];
    }
  };
})();
