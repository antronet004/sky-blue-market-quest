/* Chapter 1: Lemonade Lane, What Is a Stock? (also defines shared lesson helpers) */
(function () {
  'use strict';
  var G = window.Game, h = G.h, UI = G.UI, fmt = G.fmt;
  G.Chapters = G.Chapters || {};

  // ---- shared helpers for lesson widgets ----
  var L = G.L = {};
  L.slider = function (label, min, max, step, val, onChange, fmtFn) {
    var out = h('b', { text: fmtFn ? fmtFn(val) : val, style: { minWidth: '70px', textAlign: 'right' } });
    var inp = h('input', { type: 'range', min: min, max: max, step: step, value: val, 'aria-label': label });
    inp.addEventListener('input', function () { var v = parseFloat(inp.value); out.textContent = fmtFn ? fmtFn(v) : v; onChange(v); });
    var row = h('div', { cls: 'slider-row' }, h('label', { text: label }), inp, out);
    return { row: row, input: inp, set: function (v) { inp.value = v; out.textContent = fmtFn ? fmtFn(v) : v; } };
  };
  L.stat = function (label, val, cls) { var b = h('b', { text: val, cls: cls || '' }); var el = h('div', { cls: 'stat' }, b, h('span', { text: label })); el.set = function (v, c) { b.textContent = v; b.className = c || ''; }; return el; };
  L.callout = function (txt, kind) { return h('div', { cls: 'callout ' + (kind || '') + ' selectable', html: txt }); };
  L.W = function (key, label) { return UI.word(key, label); };

  // ---- Widget: slice the pie ----
  function pieWidget(box, ctx) {
    var sold = 0, bought = false;
    var pie = h('div', { style: { width: '150px', height: '150px', borderRadius: '50%', border: '4px solid #fff', boxShadow: '0 4px 0 rgba(0,0,0,.12)', flex: '0 0 150px' } });
    var info = h('div', { cls: 'selectable grow' });
    var sl = L.slider('Sell shares', 0, 60, 5, 0, function (v) { sold = v; draw(); }, function (v) { return v + ' shares'; });
    var btn = h('button', { cls: 'btn gold', text: 'Buy a bigger lemon squeezer ($300)', on: { click: function () { bought = true; btn.disabled = true; draw(); UI.sfx('cha'); } } });
    var res = h('div');
    function draw() {
      var value = bought ? 1700 : 1000, price = value / 100, cash = sold * 10, mine = 100 - sold;
      pie.style.background = 'conic-gradient(#FFC94A 0 ' + mine + '%, #FF7AA2 ' + mine + '% 100%)';
      btn.disabled = bought || cash < 300;
      info.innerHTML = '<p><span style="color:#d9a21c">●</span> <b>You</b> own ' + mine + ' of 100 shares (<b>' + mine + '%</b>)<br><span style="color:#FF7AA2">●</span> <b>Friends</b> own ' + sold + ' shares (' + sold + '%)</p>' +
        '<p>Stand value: <b>' + fmt.usd(value, 0) + '</b> → each share = <b>' + fmt.usd(price) + '</b><br>Cash raised from friends: <b>' + fmt.usd(cash, 0) + '</b><br>Your slice is worth: <b>' + fmt.usd(mine * price, 0) + '</b></p>';
      if (bought) {
        res.innerHTML = '';
        res.appendChild(L.callout('The squeezer makes lemonade twice as fast, so the stand is now worth more! You own a smaller slice (' + mine + '%), but of a much bigger pie. <b>That is why companies sell stock: to grow.</b> ' + (mine * price > 1000 ? 'Your slice is worth ' + fmt.usd(mine * price, 0) + ', more than the $1,000 you started with!' : 'Try selling fewer shares and compare.'), 'blue'));
        ctx.done();
      }
    }
    box.appendChild(h('p', { cls: 'selectable', html: 'You own <b>100%</b> of Sky\'s Lemonade Stand: 100 shares, each worth <b>$10</b> (stand value $1,000). You want a $300 squeezer but have no cash. <b>Sell shares to your friends</b> to raise it, then buy the squeezer.' }));
    box.appendChild(h('div', { cls: 'row', style: { flexWrap: 'nowrap' } }, pie, info));
    box.appendChild(sl.row); box.appendChild(btn); box.appendChild(res);
    draw();
  }

  // ---- Widget: drag buyers / sellers ----
  function supplyDemand(box, ctx) {
    var base = 10, hist = [10], goalHi = false, goalLo = false, price = 10;
    var tray = h('div', { cls: 'people', 'aria-label': 'Waiting people' }), zone = h('div', { cls: 'people dropzone', style: { minHeight: '90px' }, 'aria-label': 'The market' });
    var priceEl = h('div', { cls: 'stat' }), cv = h('canvas', { style: { width: '100%', height: '130px', borderRadius: '14px' } });
    var task = h('div', { cls: 'callout selectable' }), toks = [];
    function mk(kind) {
      var t = h('div', { cls: 'token ' + kind, text: kind === 'buy' ? '🛒' : '🍋', 'aria-label': kind === 'buy' ? 'Buyer' : 'Seller', role: 'button', tabindex: '0' });
      t._in = false; t._kind = kind;
      UI.drag(t, {
        onDrop: function (x, y) { var r = zone.getBoundingClientRect(); setIn(t, x >= r.left && x <= r.right && y >= r.top && y <= r.bottom); },
        onTap: function () { setIn(t, !t._in); }
      });
      toks.push(t); return t;
    }
    function setIn(t, on) { if (t._in === on) return; t._in = on; (on ? zone : tray).appendChild(t); UI.sfx('blip'); recompute(); }
    function recompute() {
      var b = toks.filter(function (t) { return t._in && t._kind === 'buy'; }).length, s = toks.filter(function (t) { return t._in && t._kind === 'sell'; }).length;
      price = Math.max(3, Math.round(base * (1 + 0.12 * (b - s)) * 100) / 100);
      hist.push(price); if (hist.length > 40) hist.shift();
      priceEl.innerHTML = '<b>' + fmt.usd(price) + '</b><span>SHARE PRICE · ' + b + ' buyers vs ' + s + ' sellers</span>';
      if (price >= 13) goalHi = true; if (price <= 7.5) goalLo = true;
      task.innerHTML = (goalHi ? '✅' : '⬜') + ' <b>Job 1:</b> Drag buyers into the market to push the price to <b>$13</b> or more.<br>' + (goalLo ? '✅' : '⬜') + ' <b>Job 2:</b> Now bring in sellers and push it below <b>$7.50</b>.';
      G.Chart.line(cv, hist, { fmt: function (v) { return '$' + v.toFixed(1); }, fill: true, slots: 40, lines: [{ y: 10, color: 'rgba(255,255,255,.4)', label: 'start $10' }] });
      if (goalHi && goalLo) { task.innerHTML += '<br><b>Both done!</b> Buyers (<b>demand</b>) push prices up. Sellers (<b>supply</b>) push them down. The price is simply where they meet.'; ctx.done(); }
    }
    var i; for (i = 0; i < 6; i++) tray.appendChild(mk('buy')); for (i = 0; i < 6; i++) tray.appendChild(mk('sell'));
    box.appendChild(h('p', { cls: 'selectable', html: 'Stock prices move because of <b>buyers</b> (demand) and <b>sellers</b> (supply). Drag tokens into the market (or just tap them!). 🛒 = buyer, 🍋 = seller.' }));
    box.appendChild(h('b', { text: 'Waiting outside' })); box.appendChild(tray);
    box.appendChild(h('b', { text: 'The Market' })); box.appendChild(zone);
    box.appendChild(priceEl); box.appendChild(h('div', { cls: 'chartbox', style: { margin: '8px 0' } }, cv)); box.appendChild(task);
    setTimeout(recompute, 30);
  }

  // ---- Widget: market cap ----
  function capWidget(box, ctx) {
    var a = { p: 50, s: 300 }, b = { p: 4, s: 10000 }, touched = 0;
    var out = h('div', { cls: 'row' }), note = h('div');
    function draw() {
      var ca = a.p * a.s, cb = b.p * b.s;
      out.innerHTML = '';
      out.appendChild(h('div', { cls: 'stat' }, h('b', { text: fmt.usd(ca, 0) }), h('span', { text: 'Stand A market cap' })));
      out.appendChild(h('div', { cls: 'stat' }, h('b', { text: fmt.usd(cb, 0) }), h('span', { text: 'Stand B market cap' })));
      note.innerHTML = '';
      note.appendChild(L.callout((ca > cb ? 'Stand A is bigger' : cb > ca ? 'Stand B is bigger' : 'They are the same size') + ' even though ' + (a.p > b.p ? 'A has the higher share price' : b.p > a.p ? 'B has the higher share price' : 'prices match') + '. <b>Price alone does not tell you how big a company is. Price x shares does.</b>', 'blue'));
      if (touched >= 3) ctx.done();
    }
    function sl(label, o, k, min, max, step, f) { return L.slider(label, min, max, step, o[k], function (v) { o[k] = v; touched++; draw(); }, f); }
    box.appendChild(h('p', { cls: 'selectable', html: '<b>Market cap</b> = share price x number of shares. It is the price tag on the WHOLE company. Play with two lemonade stands.' }));
    box.appendChild(h('b', { text: 'Stand A' })); box.appendChild(sl('Price', a, 'p', 1, 100, 1, function (v) { return '$' + v; }).row); box.appendChild(sl('Shares', a, 's', 100, 20000, 100, function (v) { return v.toLocaleString(); }).row);
    box.appendChild(h('b', { text: 'Stand B' })); box.appendChild(sl('Price', b, 'p', 1, 100, 1, function (v) { return '$' + v; }).row); box.appendChild(sl('Shares', b, 's', 100, 20000, 100, function (v) { return v.toLocaleString(); }).row);
    box.appendChild(out); box.appendChild(note); draw();
  }

  // ---- Mini-game: Run the Stand ----
  function runStand(box, ctx) {
    var day = 0, cash = 0, shares = 100, profit = 40, adDays = 0, hist = [10], log = [];
    var EV = [['☀️ Heat wave! Everybody is thirsty.', 1.5], ['🌧️ Rainy day. Hardly anyone walks by.', 0.5], ['🍋 A rival stand opens next door.', 0.8], ['🎉 Block party on your street!', 1.7], ['🙂 A normal day.', 1], ['🙂 A normal day.', 1]];
    var evs = UI.shuffle(EV);
    var stat = h('div', { cls: 'row' }), cv = h('canvas', { style: { width: '100%', height: '140px', borderRadius: '14px' } }), actions = h('div', { cls: 'col' }), logEl = h('div', { cls: 'selectable small' });
    function price(mult) { var v = 25 * profit + cash; return Math.max(1, Math.round(v / shares * (1 + 0.3 * ((mult || 1) - 1)) * 100) / 100); }
    function draw() {
      stat.innerHTML = '';
      [['DAY', Math.min(day + 1, 6) + ' / 6'], ['CASH', fmt.usd(cash, 0)], ['SHARES OUT', shares], ['PRICE', fmt.usd(hist[hist.length - 1])]].forEach(function (x) { stat.appendChild(L.stat(x[0], x[1])); });
      G.Chart.line(cv, hist, { fmt: function (v) { return '$' + v.toFixed(1); }, fill: true, slots: 7, lines: [{ y: 10, color: 'rgba(255,255,255,.4)', label: 'start $10' }] });
      logEl.innerHTML = log.slice(-4).reverse().join('<br>');
      actions.innerHTML = '';
      if (day >= 6) return finish();
      var ev = evs[day], p = price();
      actions.appendChild(h('b', { text: 'Day ' + (day + 1) + ': what do you do before opening?' }));
      var opts = [
        ['Sell 20 new shares at ' + fmt.usd(p) + ' (raise ' + fmt.usd(20 * p, 0) + ')', function () { cash += 20 * p; shares += 20; log.push('You sold 20 shares for ' + fmt.usd(20 * p, 0) + '. More slices means each slice is a little smaller (dilution).'); }, true],
        ['Buy a juicer for $150 (+$25 profit a day, forever)', function () { cash -= 150; profit += 25; log.push('Juicer bought! Permanent profit boost.'); }, cash >= 150],
        ['Print flyers for $60 (+$20 profit for 2 days only)', function () { cash -= 60; adDays = 2; log.push('Flyers out. They only help for 2 days.'); }, cash >= 60],
        ['Just sell lemonade', function () { log.push('Steady as she goes.'); }, true]];
      opts.forEach(function (o) { actions.appendChild(h('button', { cls: 'btn ' + (o[2] ? 'ghost' : 'off'), text: o[0], on: { click: function () { o[1](); play(ev); } } })); });
    }
    function play(ev) {
      var dayProfit = (profit + (adDays > 0 ? 20 : 0)) * ev[1];
      if (adDays > 0) adDays--;
      cash += dayProfit;
      log.push(ev[0] + ' Profit: ' + fmt.usd(dayProfit, 0) + '.');
      day++; hist.push(price(ev[1])); UI.sfx(dayProfit >= 40 ? 'cha' : 'blip'); draw();
    }
    function finish() {
      var fin = hist[hist.length - 1], sc = Math.max(0, Math.min(1, (fin - 8) / 10));
      G.Skill.miniResult('lemon', sc);
      actions.innerHTML = '';
      actions.appendChild(L.callout('<b>Final share price: ' + fmt.usd(fin) + '</b> (started at $10). ' + (fin >= 14 ? 'Excellent! You raised money AND spent it on something that grows profit.' : fin >= 10 ? 'Not bad! Raising money only helps if you spend it on things that grow the business.' : 'Ouch. Selling shares without growing the business just dilutes everybody. Try again, and invest in the juicer early!') + '<br>Prices reacted to events (rain, heat) in the short run, but long run they followed <b>how much profit the business makes</b>.', 'blue'));
      actions.appendChild(h('div', { cls: 'row' }, h('button', { cls: 'btn ghost', text: 'Play again', on: { click: function () { box.innerHTML = ''; runStand(box, ctx); } } })));
      if (fin >= 10 || true) ctx.done(sc);
    }
    box.appendChild(h('p', { cls: 'selectable', html: 'Run Sky\'s Lemonade Stand for <b>6 days</b>. Start: 100 shares, all yours, worth $10 each. Share price follows <b>profit</b> (and a little day-to-day mood). Beat $10!' }));
    box.appendChild(stat); box.appendChild(h('div', { cls: 'chartbox', style: { margin: '8px 0' } }, cv)); box.appendChild(actions); box.appendChild(logEl);
    draw();
  }

  G.Chapters[1] = {
    n: 1, title: 'Lemonade Lane', sub: 'What Is a Stock?', icon: '🍋', color: '#FFC94A',
    blurb: 'Own a slice of a lemonade stand and watch prices move.',
    steps: function () {
      return [
        { t: 'say', scene: 'lemonade', lines: [
          { who: 'narr', text: 'Saturday morning on Lemonade Lane. The smell of fresh lemons is in the air...' },
          { who: 'sky', expr: 'happy', text: 'Hey, I am Sky Blue! Welcome to Market Quest. You and I are going to learn how the stock market REALLY works. No boring lectures, I promise.' },
          { who: 'pearl', expr: 'wise', text: 'And I am Grandma Pearl. I spent thirty years on a trading floor, sweetheart. Let me tell you my first rule: the market is a device for transferring money from the impatient to the patient.' },
          { who: 'sky', expr: 'excited', text: 'Everything here is practice money, called Sky Bucks, and made-up companies. You can make every mistake for free. Let us start with my lemonade stand!' },
          { who: 'sky', expr: 'thinking', text: 'Imagine I want to grow my stand but I do not have the cash. What if my friends could own a tiny slice of it? That slice is called a share.' }
        ] },
        { t: 'learn', title: 'What is a stock?', tip: { who: 'sky', expr: 'happy', text: 'A stock is just a tiny slice of a company. Own a slice, own a piece!' }, words: ['stock', 'share', 'ipo', 'exchange', 'ticker'],
          html: '<p>A company is like a giant pizza. Cut it into 1,000 equal slices and each slice is one <b>share</b>. Own 10 slices and you own 1% of the whole pizza. When the pizza business makes money, your slices get more valuable.</p><ul><li><b>Why do companies sell shares?</b> To raise cash for growing: more shops, better machines, new products. This first big sale is called an <b>IPO</b> (Initial Public Offering).</li><li><b>Where do people trade them?</b> On an <b>exchange</b>: a giant organized marketplace that matches buyers with sellers.</li><li><b>How do you find a stock?</b> Every company has a short code called a <b>ticker</b>, like <b>BOBA</b> for Boba Bros or <b>KICK</b> for KickVault.</li></ul><div class="callout">Tap the dotted-underlined words anywhere in this game to see their meaning. They also get saved to <b>Sky\'s Dictionary</b>!</div>' },
        { t: 'learn', title: 'Slice the pie', gate: true, xp: 10, tip: { who: 'sky', expr: 'excited', text: 'Let us raise money from friends. Slide to sell shares, then buy a squeezer!' }, words: ['ownership'], build: pieWidget },
        { t: 'learn', title: 'Buyers vs. sellers', gate: true, xp: 10, tip: { who: 'pearl', expr: 'wise', text: 'Price is not magic. It is just where buyers and sellers meet.' }, words: ['price', 'supply', 'demand'], build: supplyDemand },
        { t: 'learn', title: 'How big is a company?', gate: true, xp: 10, tip: { who: 'sky', expr: 'thinking', text: 'Careful, a $50 stock is not "bigger" than a $4 stock!' }, words: ['marketcap'], build: capWidget },
        { t: 'learn', title: 'Mini-game: Run the Stand', gate: true, xp: 25, tip: { who: 'sky', expr: 'proud', text: 'Six days. Raise cash, invest wisely, survive the weather!' }, words: ['bull', 'bear'], build: runStand },
        { t: 'quiz', chapter: 1, title: 'Lemonade Lane Quiz' }
      ];
    }
  };
})();
