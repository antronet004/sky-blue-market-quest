/* Chapter 3: Day Trade Docks, The Trading Desk */
(function () {
  'use strict';
  var G = window.Game, h = G.h, UI = G.UI, fmt = G.fmt, L = G.L, M = G.Market;

  // ---- spread widget ----
  function spreadW(box, ctx) {
    var mid = 24, sp = 0.1, bought = null, out = h('div', { cls: 'callout selectable' }), stat = h('div', { cls: 'row' });
    function quote() { return { bid: Math.round((mid - sp / 2) * 100) / 100, ask: Math.round((mid + sp / 2) * 100) / 100 }; }
    var slider = L.slider('Spread', 0.02, 0.5, 0.02, sp, function (v) { sp = v; bought = null; draw(); }, function (v) { return fmt.usd(v); });
    var buy = h('button', { cls: 'btn green', text: 'Buy 100 at the ASK', on: { click: function () { bought = quote().ask; draw(); UI.sfx('cha'); } } });
    var sell = h('button', { cls: 'btn red', text: 'Sell 100 at the BID', on: { click: function () { if (bought === null) return; var q = quote(), pl = (q.bid - bought) * 100; out.className = 'callout pink selectable'; out.innerHTML = 'You bought at <b>' + fmt.usd(bought) + '</b> and sold at <b>' + fmt.usd(q.bid) + '</b>. The price never moved, yet you are down <b>' + fmt.usd(Math.abs(pl)) + '</b>. That is the <b>spread</b>, the small toll for trading. Wide spreads (volatile stocks, thin trading) cost more.'; bought = null; UI.sfx('lose'); ctx.done(); } } });
    function draw() { var q = quote(); stat.innerHTML = ''; stat.appendChild(L.stat('BID (you sell here)', fmt.usd(q.bid), 'down')); stat.appendChild(L.stat('ASK (you buy here)', fmt.usd(q.ask), 'up')); stat.appendChild(L.stat('SPREAD', fmt.usd(q.ask - q.bid))); sell.className = 'btn red' + (bought === null ? ' off' : ''); }
    box.appendChild(h('p', { cls: 'selectable', html: 'At any moment there are two prices: the <b>bid</b> (the most buyers will pay) and the <b>ask</b> (the least sellers will take). <b>You buy at the ask. You sell at the bid.</b> Try a round trip: buy and immediately sell.' }));
    box.appendChild(stat); box.appendChild(slider.row); box.appendChild(h('div', { cls: 'row' }, buy, sell)); box.appendChild(out); draw();
  }

  // ---- market vs limit playground ----
  function ordersW(box, ctx) {
    var px = 20, hist = [20], timer, limit = null, gotMarket = false, gotLimit = false;
    var cv = h('canvas', { style: { width: '100%', height: '150px', borderRadius: '14px' } }), log = h('div', { cls: 'callout selectable', text: 'Place orders below.' }), inp = h('input', { type: 'text', inputmode: 'decimal', value: '19.50', 'aria-label': 'Limit price' });
    var cur = h('b', { style: { fontSize: '1.4rem', fontFamily: 'Fredoka' } });
    function say(t, c) { log.className = 'callout selectable ' + (c || ''); log.innerHTML = t; }
    function draw() { cur.textContent = 'Price now: ' + fmt.usd(px); G.Chart.line(cv, hist, { slots: 50, lines: limit ? [{ y: limit, color: '#FFC94A', label: 'your limit ' + fmt.usd(limit) }] : [], fmt: function (v) { return '$' + v.toFixed(2); } }); }
    function tick() {
      px = Math.max(15, Math.round((px + (Math.random() - 0.52) * 0.22) * 100) / 100); hist.push(px); if (hist.length > 50) hist.shift();
      if (limit !== null && px <= limit) { say('✅ Your <b>limit order</b> filled at ' + fmt.usd(limit) + '. You waited for YOUR price. (If the price had never come down, it would never have filled!)', 'blue'); limit = null; gotLimit = true; UI.sfx('cha'); }
      draw(); if (gotLimit && gotMarket) ctx.done();
    }
    timer = setInterval(tick, 450);
    box.appendChild(h('p', { cls: 'selectable', html: '<b>Market order</b> = "Buy me shares NOW at whatever the price is." Fast, certain, but you take the current ask. <b>Limit order</b> = "Buy only at THIS price or better." You control the price, but it may never fill.' }));
    box.appendChild(h('div', { cls: 'row sp' }, cur)); box.appendChild(h('div', { cls: 'chartbox', style: { margin: '6px 0' } }, cv));
    box.appendChild(h('div', { cls: 'row' }, h('button', { cls: 'btn green', text: 'Market BUY now', on: { click: function () { gotMarket = true; say('⚡ <b>Market order</b> filled instantly at ~' + fmt.usd(px + 0.03) + '. Speed won, but you took whatever price was there.', 'blue'); UI.sfx('cha'); if (gotLimit) ctx.done(); } } }),
      h('div', { style: { width: '120px' } }, inp), h('button', { cls: 'btn gold', text: 'Limit BUY at my price', on: { click: function () { var v = parseFloat(inp.value); if (!(v > 0)) return; if (v >= px) { say('Your limit is at or above the price, so it would fill right away like a market order. Try a price BELOW ' + fmt.usd(px) + '.', 'pink'); return; } limit = v; say('Limit order placed at ' + fmt.usd(v) + '. Waiting for the price to come to you...'); draw(); UI.sfx('blip'); } } })));
    box.appendChild(log); draw();
    return function () { clearInterval(timer); };
  }

  // ---- bracket simulator ----
  function bracketW(box, ctx) {
    var stop = 1, tgt = 2, runs = 0, big = false;
    var cv = h('canvas', { style: { width: '100%', height: '190px', borderRadius: '14px' } }), res = h('div', { cls: 'callout selectable', text: 'Set your stop and target, then run a trade. Entry = $50.00.' }), rr = h('div', { cls: 'row' });
    var s1 = L.slider('Stop distance', 0.5, 3, 0.25, stop, function (v) { stop = v; draw([50]); }, function (v) { return '-' + fmt.usd(v); });
    var s2 = L.slider('Target distance', 0.5, 6, 0.25, tgt, function (v) { tgt = v; draw([50]); }, function (v) { return '+' + fmt.usd(v); });
    function path() { var p = 50, a = [50], i; for (i = 0; i < 90; i++) { p += (Math.random() - 0.5) * 0.7; a.push(p); if (p <= 50 - stop || p >= 50 + tgt) break; } return a; }
    function draw(a) {
      var r = tgt / stop;
      rr.innerHTML = ''; rr.appendChild(L.stat('RISK : REWARD', '1 : ' + r.toFixed(1))); rr.appendChild(L.stat('BREAKEVEN WIN RATE', (100 / (1 + r)).toFixed(0) + '%')); rr.appendChild(L.stat('YOUR RISK', fmt.usd(stop * 100, 0) + ' / 100 sh'));
      G.Chart.line(cv, a.length > 1 ? a : [50, 50], { slots: 90, color: '#fff', fmt: function (v) { return '$' + v.toFixed(2); }, lines: [{ y: 50 + tgt, color: '#2EC27E', label: 'TAKE-PROFIT' }, { y: 50, color: '#5BB8FF', label: 'entry' }, { y: 50 - stop, color: '#FF5A5F', label: 'STOP-LOSS' }] });
    }
    function once() {
      var a = path(), last = a[a.length - 1], win = last >= 50 + tgt, lose = last <= 50 - stop;
      draw(a); runs++;
      res.className = 'callout ' + (win ? 'blue' : lose ? 'pink' : '') + ' selectable';
      res.innerHTML = win ? '✅ <b>Take-profit hit!</b> +' + fmt.usd(tgt * 100, 0) + ' per 100 shares, locked in automatically.' : lose ? '🛡️ <b>Stop-loss hit.</b> -' + fmt.usd(stop * 100, 0) + '. Painful but capped, the plan worked.' : 'Neither level was hit by the end of the day. Close at the bell.';
      UI.sfx(win ? 'cha' : 'blip');
    }
    function many() {
      var w = 0, l = 0, i, R = 0;
      for (i = 0; i < 200; i++) { var a = path(), last = a[a.length - 1]; if (last >= 50 + tgt) { w++; R += tgt / stop; } else if (last <= 50 - stop) { l++; R -= 1; } }
      var dec = w + l, wr = dec ? w / dec * 100 : 0, needed = 100 / (1 + tgt / stop);
      res.className = 'callout blue selectable';
      res.innerHTML = '<b>200 simulated trades</b> with a ' + (tgt / stop).toFixed(1) + ':1 setup: won <b>' + w + '</b>, lost <b>' + l + '</b> (win rate <b>' + wr.toFixed(0) + '%</b>). Total: <b>' + (R >= 0 ? '+' : '') + R.toFixed(0) + 'R</b>.<br>With ' + (tgt / stop).toFixed(1) + ':1 you only need to win <b>' + needed.toFixed(0) + '%</b> of the time to break even. In a pure random market, nothing beats the odds. Your <b>edge</b> must come from picking better entries, and your <b>stops keep you alive</b> while you find it.';
      big = true; if (runs >= 2 || big) ctx.done();
    }
    box.appendChild(h('p', { cls: 'selectable', html: 'A <b>stop-loss</b> sells automatically if price falls to your exit. A <b>take-profit</b> sells automatically at your goal. Together they are a <b>bracket</b>: your plan on autopilot. Ratio of reward to risk = <b>risk/reward</b>. Aim for <b>2:1</b>.' }));
    box.appendChild(s1.row); box.appendChild(s2.row); box.appendChild(rr); box.appendChild(h('div', { cls: 'chartbox', style: { margin: '8px 0' } }, cv));
    box.appendChild(h('div', { cls: 'row' }, h('button', { cls: 'btn pink', text: 'Run 1 trade', on: { click: once } }), h('button', { cls: 'btn navy', text: 'Run 200 trades', on: { click: many } }))); box.appendChild(res);
    setTimeout(function () { draw([50]); }, 20);
  }

  // ---- position sizing ----
  function sizingW(box, ctx) {
    var acct = 10000, entry = 20, stop = 19.6, q = null, solved = 0;
    var out = h('div', { cls: 'formula selectable' }), qbox = h('div', { cls: 'callout selectable' }), ans = h('input', { type: 'text', inputmode: 'numeric', placeholder: 'shares?', 'aria-label': 'Your answer' }), fb = h('div', { cls: 'selectable' });
    var s1 = L.slider('Account', 1000, 50000, 500, acct, function (v) { acct = v; draw(); }, function (v) { return fmt.usd(v, 0); });
    var s2 = L.slider('Entry price', 5, 100, 0.5, entry, function (v) { entry = v; if (stop >= entry) { stop = Math.round((entry - 0.4) * 100) / 100; s3.set(stop); } draw(); }, function (v) { return fmt.usd(v); });
    var s3 = L.slider('Stop price', 4, 99, 0.1, stop, function (v) { stop = Math.round(v * 100) / 100; draw(); }, function (v) { return fmt.usd(v); });
    function calc(a, e, s) { var r = a * 0.01, d = e - s; return { risk: r, dist: d, sh: d > 0 ? Math.floor(r / d) : 0 }; }
    function draw() {
      var c = calc(acct, entry, stop);
      out.innerHTML = c.dist <= 0 ? 'Your stop must be BELOW your entry for a buy.' : 'Risk $ = ' + fmt.usd(acct, 0) + ' x 1% = <b>' + fmt.usd(c.risk, 0) + '</b><br>Risk per share = ' + fmt.usd(entry) + ' - ' + fmt.usd(stop) + ' = <b>' + fmt.usd(c.dist) + '</b><br>Shares = ' + fmt.usd(c.risk, 0) + ' / ' + fmt.usd(c.dist) + ' = <b>' + c.sh + ' shares</b> (position ' + fmt.usd(c.sh * entry, 0) + (c.sh * entry > acct ? ' - more than you have! Cap it by cash.' : '') + ')';
    }
    function newQ() { var a = [5000, 10000, 20000][Math.floor(Math.random() * 3)], e = [20, 40, 50][Math.floor(Math.random() * 3)], d = [0.5, 1, 0.25, 2][Math.floor(Math.random() * 4)]; q = { a: a, e: e, s: e - d, ans: Math.floor(a * 0.01 / d) }; qbox.innerHTML = '<b>Your turn:</b> Account ' + fmt.usd(a, 0) + ', entry ' + fmt.usd(e) + ', stop ' + fmt.usd(e - d) + '. How many shares keep your risk at 1%?'; ans.value = ''; fb.innerHTML = ''; }
    var chk = h('button', { cls: 'btn green', text: 'Check', on: { click: function () {
      var v = parseInt(ans.value, 10); if (isNaN(v)) return;
      if (v === q.ans) { solved++; UI.sfx('right'); fb.innerHTML = '<div class="okmsg">Correct! ' + q.ans + ' shares. (' + fmt.usd(q.a * 0.01, 0) + ' / ' + fmt.usd(q.e - q.s) + ' = ' + q.ans + ')</div>'; if (solved >= 2) { ctx.done(); } else setTimeout(newQ, 1500); }
      else { UI.sfx('wrong'); G.Skill.hint(); fb.innerHTML = '<div class="warn">Not quite. Risk $ = account x 1% = ' + fmt.usd(q.a * 0.01, 0) + '. Divide by (entry - stop) = ' + fmt.usd(q.e - q.s) + '. Try again!</div>'; }
    } } });
    box.appendChild(h('p', { cls: 'selectable', html: '<b>Position sizing</b> answers "how many shares?" Pros risk only <b>1%</b> of their account on any trade, so even 10 losses in a row barely hurts.' }));
    box.appendChild(h('div', { cls: 'formula', html: 'shares = (account × 1%) ÷ (entry − stop)' }));
    box.appendChild(s1.row); box.appendChild(s2.row); box.appendChild(s3.row); box.appendChild(out); box.appendChild(qbox); box.appendChild(h('div', { cls: 'row' }, h('div', { style: { width: '140px' } }, ans), chk)); box.appendChild(fb);
    draw(); newQ();
  }

  // ---- The Drill ----
  function drillCfg(onEnd) {
    var P = G.Skill.params();
    function stk(S) { return S.lots.concat(S.closed.map(function (t) { return { stop: t.hasStop ? t.stop : 0, tp: t.tp, riskUSD: t.riskUSD, eq0: t.eq0 }; })); }
    return {
      id: 'drill3', mode: 'drill', title: 'Docks Drill', persist: false, account: 10000, rate: 390 / 120, allowOptions: false, allowShort: false, syms: ['GRWN', 'BOBA', 'SNAK'].slice(0, Math.max(3, P.tickers > 3 ? 3 : 3)), defaultSym: 'BOBA',
      eventCount: 1,
      goalsTitle: 'Drill goals (2 of 3 to pass)',
      goals: [
        { id: 'br', text: 'Place a trade with BOTH a stop-loss and a take-profit', check: function (S) { return stk(S).some(function (l) { return l.stop && l.tp; }); } },
        { id: 'sz', text: 'Size a trade so risk is 1% or less of your account', check: function (S) { return stk(S).some(function (l) { return l.stop && l.riskUSD / (l.eq0 || 10000) <= 0.0125; }); } },
        { id: 'gr', text: 'Close a trade with a grade of B or better', check: function (S) { return S.closed.some(function (t) { return t.score >= 70; }); } }
      ],
      brief: '<p class="selectable">Welcome to the Docks! This is a <b>2-minute practice day</b>. Pick a stock, tap <b>Use Sky\'s bracket</b> to fill a stop and target, tap the size helper\'s <b>Use</b> button, then <b>Buy</b>. Let your bracket do the work, or close the trade yourself to see the grade.</p><ul class="selectable"><li>✅ Trade with a stop and a target</li><li>✅ Risk 1% or less</li><li>✅ Close a trade graded B or better</li></ul><p class="small mute">Tap the 💡 Hint button any time. Practice money only!</p>',
      win: function (S) {
        var n = Object.keys(S.goalsOK).length;
        if (n >= 2) { G.Skill.miniResult('drill', n / 3); return { pass: true, text: 'You hit ' + n + ' of 3 goals. ' + (n === 3 ? 'Perfect run!' : 'Nice work.') + ' You are ready for the real desk.' }; }
        G.Skill.miniResult('drill', n / 3); return { pass: false, text: 'You hit ' + n + ' of 3 goals. You need 2. Try again: use Sky\'s bracket, then the size helper, then buy!' };
      },
      onEnd: onEnd
    };
  }

  G.Chapters[3] = {
    n: 3, title: 'Day Trade Docks', sub: 'The Trading Desk', icon: '⚓', color: '#2EC27E',
    blurb: 'Bid/ask, orders, stop-losses, sizing, and your first live trades.',
    steps: function (n) {
      return [
        { t: 'say', scene: 'docks', lines: [
          { who: 'narr', text: 'Seagulls cry over the Day Trade Docks. Screens glow in every window of the old brick trading hall.' },
          { who: 'pearl', expr: 'wise', text: 'This is where I spent my career, Sky. Day trading means opening AND closing trades within one day, so you go home with no overnight surprises.' },
          { who: 'sky', expr: 'excited', scene: 'desk', text: 'The desk is a live simulated market with fake companies. Prices tick, news pops up, and one trading day takes about 3 real minutes!' },
          { who: 'sky', expr: 'thinking', text: 'First, the rules of the road. Today\'s motto: Plan the trade, trade the plan.' }
        ] },
        { t: 'learn', title: 'Bid, ask and the spread', gate: true, xp: 10, words: ['bid', 'ask', 'spread', 'daytrade'], tip: { who: 'sky', expr: 'thinking', text: 'Buy at the ask, sell at the bid. The gap is the market\'s toll booth.' }, build: spreadW },
        { t: 'learn', title: 'Market orders vs limit orders', gate: true, xp: 10, words: ['market_order', 'limit_order'], tip: { who: 'pearl', expr: 'wise', text: 'Impatient? Market order. Patient? Limit order. I like patient.' }, build: ordersW },
        { t: 'learn', title: 'Stop-loss, take-profit and risk/reward', gate: true, xp: 15, words: ['stoploss', 'takeprofit', 'rr', 'pnl'], tip: { who: 'sky', expr: 'proud', text: 'Decide your exit BEFORE you enter. Always.' }, build: bracketW },
        { t: 'learn', title: 'Position sizing: the 1% rule', gate: true, xp: 15, words: ['positionsize'], tip: { who: 'sky', expr: 'excited', text: 'The most important formula in this whole game!' }, build: sizingW },
        { t: 'learn', title: 'Going long, going short, and real life', words: ['long', 'short', 'pdt', 'gap', 'volatility'], tip: { who: 'pearl', expr: 'wise', text: 'Two directions, and some grown-up rules.' },
          html: '<ul><li><b>Long</b> = buy first, hoping the price rises. This is what you will do most.</li><li><b>Short</b> = sell borrowed shares first, hoping the price falls, then buy them back cheaper. Gains are limited (a price can only fall to $0) but losses can be <b>unlimited</b> (a price can rise forever), so shorting is for later. It unlocks after Mindset Mountain.</li><li><b>News</b> can hit any minute and move a price fast. Sometimes it is only a rumor that fades.</li><li><b>Closing bell:</b> day traders close everything before 4:00 PM so overnight news cannot ambush them. The desk does this for you.</li></ul><div class="callout pink"><b>Real-life note (this matters!):</b> In the real world you must be an adult to open a brokerage account. Under 18, a parent can open a <b>custodial account</b> and be involved. There is also the <b>Pattern Day Trader rule</b>: accounts under $25,000 are limited in how often they can day trade. This game is a practice sim, not financial advice. Real money can be lost.</div>' },
        { t: 'learn', title: 'Mini-game: The Docks Drill', gate: true, tip: { who: 'sky', expr: 'excited', text: 'Time for your first live practice day on the desk!' },
          build: function (box, ctx) { if (G.State.d.seen.drill3) { box.appendChild(L.callout('You already passed this drill. Replay it any time for practice, or continue.', 'blue')); ctx.done(); } },
          desk: function (ctx) {
            G.Main.runDesk(drillCfg(function (res) {
              if (res.pass) { if (!G.State.d.seen.drill3) { G.State.d.seen.drill3 = 1; G.State.addXP(40); } G.State.save(); G.Main.openChapter(3, ctx.index + 1); }
              else G.Main.openChapter(3, ctx.index);
            }), function () { G.Main.openChapter(3, ctx.index); });
          }, deskLabel: 'Start the 2-minute drill' },
        { t: 'quiz', chapter: 3, title: 'Day Trade Docks Quiz' }
      ];
    }
  };
})();
