/* Chapter 5: Options Observatory, Calls and Puts */
(function () {
  'use strict';
  var G = window.Game, h = G.h, UI = G.UI, fmt = G.fmt, L = G.L, O = G.Options;

  // ---- A: coupon and insurance analogies ----
  function analogies(box, ctx) {
    var tab = 'call', mk = 120, ph = 400, seenC = false, seenP = false;
    var seg = h('div', { cls: 'seg' }, h('button', { text: '🎫 Call = presale coupon', cls: 'on', on: { click: function () { tab = 'call'; draw(); } } }), h('button', { text: '📱 Put = phone insurance', on: { click: function () { tab = 'put'; draw(); } } }));
    var body = h('div');
    function draw() {
      Array.prototype.forEach.call(seg.children, function (b, i) { b.className = (i === 0) === (tab === 'call') ? 'on' : ''; });
      body.innerHTML = '';
      if (tab === 'call') {
        seenC = seenC || false;
        var val = Math.max(0, mk - 80), net = val - 5;
        body.appendChild(h('p', { cls: 'selectable', html: 'A band you love announces a concert. A <b>presale coupon</b> costs <b>$5</b> and lets you buy a ticket for <b>$80</b> before <b>Friday</b>, no matter how high the price goes. That is a <b>CALL option</b>: the right (not the obligation) to BUY at a locked price (the <b>strike = $80</b>) before an <b>expiration</b> date. The $5 is the <b>premium</b>.' }));
        body.appendChild(L.slider('Ticket market price', 40, 200, 5, mk, function (v) { mk = v; seenC = true; draw(); if (seenC && seenP) ctx.done(); }, function (v) { return fmt.usd(v, 0); }).row);
        body.appendChild(h('div', { cls: 'row' }, L.stat('COUPON LETS YOU BUY AT', '$80'), L.stat('COUPON WORTH', fmt.usd(val, 0), val > 0 ? 'up' : ''), L.stat('YOUR PROFIT (after $5)', fmt.sgn(net, 0), net >= 0 ? 'up' : 'down')));
        body.appendChild(L.callout(mk > 85 ? 'Tickets are selling for ' + fmt.usd(mk, 0) + ' but your coupon locks in $80. You win the difference! <b>Calls gain when the stock rises.</b>' : mk > 80 ? 'The coupon saves you a little, but not enough to cover the $5 you paid.' : 'The market price is under $80. Your coupon is useless, you just buy a ticket normally. You lose only the <b>$5 premium</b>. That is the most a call buyer can lose.', 'blue'));
      } else {
        var vl = Math.max(0, 600 - ph), nt = vl - 20;
        body.appendChild(h('p', { cls: 'selectable', html: 'Your phone is worth $600. <b>Phone insurance</b> costs <b>$20</b> and promises you can "sell" the broken phone for <b>$600</b> within the policy period. That is a <b>PUT option</b>: the right to SELL at a locked price (<b>strike = $600</b>). Puts gain when the value <b>falls</b>.' }));
        body.appendChild(L.slider('Phone value after an accident', 0, 700, 25, ph, function (v) { ph = v; seenP = true; draw(); if (seenC && seenP) ctx.done(); }, function (v) { return fmt.usd(v, 0); }).row);
        body.appendChild(h('div', { cls: 'row' }, L.stat('INSURANCE PAYS', fmt.usd(vl, 0), vl > 0 ? 'up' : ''), L.stat('YOUR PROFIT (after $20)', fmt.sgn(nt, 0), nt >= 0 ? 'up' : 'down')));
        body.appendChild(L.callout(ph < 580 ? 'The phone lost value, but the policy lets you sell at $600. The put pays off!' : 'Nothing bad happened, so you never use the policy. You lost the $20 premium, like car insurance when you do not crash. Many traders also use puts to <b>protect</b> shares they own.', 'blue'));
      }
    }
    box.appendChild(seg); box.appendChild(body); draw();
    G.State.learn(['option', 'call', 'put', 'strike', 'premium', 'expiration']);
  }

  // ---- B: ITM / ATM / OTM classifier ----
  function moneyness(box, ctx) {
    var rounds = [], i, ri = 0, score = 0;
    for (i = 0; i < 6; i++) { var K = [40, 50, 60][i % 3], type = i % 2 ? 'P' : 'C', S = K + [-8, 0, 7, -3, 12, 0][i]; if (i === 3) S = K - 6; rounds.push({ S: S, K: K, type: type }); }
    rounds = UI.shuffle(rounds);
    var q = h('h3', { cls: 'selectable' }), fb = h('div', { cls: 'selectable' }), btns = h('div', { cls: 'row' });
    function show() { var r = rounds[ri]; q.innerHTML = 'Stock = <b>' + fmt.usd(r.S, 0) + '</b>. A <b>' + fmt.usd(r.K, 0) + ' ' + (r.type === 'C' ? 'CALL' : 'PUT') + '</b>. Is it...?'; fb.innerHTML = ''; btns.style.display = ''; }
    [['itm', 'In the money'], ['atm', 'At the money'], ['otm', 'Out of the money']].forEach(function (o) {
      btns.appendChild(h('button', { cls: 'btn ghost', text: o[1], on: { click: function () {
        var r = rounds[ri], truth = r.S === r.K ? 'atm' : (r.type === 'C' ? (r.S > r.K ? 'itm' : 'otm') : (r.S < r.K ? 'itm' : 'otm')), ok = truth === o[0];
        if (ok) score++; UI.sfx(ok ? 'right' : 'wrong'); btns.style.display = 'none';
        var intr = O.intrinsic(r.type, r.S, r.K);
        fb.innerHTML = '<div class="explain">' + (ok ? '✅ Yes! ' : '❌ It is ' + { itm: 'in the money', atm: 'at the money', otm: 'out of the money' }[truth] + '. ') + (r.type === 'C' ? 'Call intrinsic = max(0, ' + r.S + ' - ' + r.K + ')' : 'Put intrinsic = max(0, ' + r.K + ' - ' + r.S + ')') + ' = <b>' + fmt.usd(intr, 0) + '</b>.</div>';
        fb.appendChild(h('button', { cls: 'btn pink', style: { marginTop: '8px' }, text: ri < rounds.length - 1 ? 'Next ▶' : 'Done', on: { click: function () { ri++; if (ri >= rounds.length) { G.Skill.miniResult('moneyness', score / rounds.length); fb.innerHTML = '<div class="callout blue">' + score + ' / ' + rounds.length + '! <b>In the money</b> = has real value right now (intrinsic value > 0). <b>Out of the money</b> = no real value yet, only hope (time value). Remember: <b>call</b> ITM when stock > strike, <b>put</b> ITM when stock < strike.</div>'; ctx.done(); G.State.learn(['itm', 'atm', 'otm', 'intrinsic']); } else show(); } } }));
      } } }));
    });
    box.appendChild(h('p', { cls: 'selectable', html: '<b>Strike</b>: the locked price. <b>Premium</b>: what the option costs. <b>Expiration</b>: when it dies. And the "moneyness" check:' }));
    box.appendChild(h('div', { cls: 'formula', html: 'Call intrinsic = <b>max(0, Stock − Strike)</b><br>Put intrinsic = <b>max(0, Strike − Stock)</b>' }));
    box.appendChild(q); box.appendChild(btns); box.appendChild(fb); show();
  }

  // ---- C: intrinsic vs time value ----
  function intrinsicW(box, ctx) {
    var S = 100, days = 20, K = 100, moved = 0;
    var bar = h('div', { style: { display: 'flex', height: '44px', borderRadius: '12px', overflow: 'hidden', border: '2px solid var(--line)' } }), out = h('div', { cls: 'row' }), note = h('div');
    function draw() {
      var p = O.price('C', S, K, days / 252, 0.4), iv = O.intrinsic('C', S, K), tv = Math.max(0, p - iv), tot = Math.max(p, 0.01);
      bar.innerHTML = '';
      bar.appendChild(h('div', { style: { width: (iv / tot * 100) + '%', background: '#2EC27E', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '.8rem' }, text: iv > 0.05 ? 'Intrinsic ' + fmt.usd(iv) : '' }));
      bar.appendChild(h('div', { style: { width: (tv / tot * 100) + '%', background: '#FFC94A', color: '#14213D', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '.8rem' }, text: 'Time ' + fmt.usd(tv) }));
      out.innerHTML = ''; out.appendChild(L.stat('OPTION PRICE', fmt.usd(p))); out.appendChild(L.stat('INTRINSIC', fmt.usd(iv), 'up')); out.appendChild(L.stat('TIME VALUE', fmt.usd(tv)));
      note.innerHTML = ''; note.appendChild(L.callout('<b>Premium = Intrinsic value + Time value.</b> Intrinsic is what the call is worth if used right now. Time value is the extra people pay for the <i>chance</i> of a bigger move. It is largest when the option is at the money with lots of time left, and it shrinks to $0 at expiration.', 'blue'));
      moved++; if (moved > 6) ctx.done();
    }
    box.appendChild(h('p', { cls: 'selectable', html: 'Meet a <b>$100 call</b> on a stock. Move the sliders and watch the price split into two parts.' }));
    box.appendChild(L.slider('Stock price', 80, 120, 1, S, function (v) { S = v; draw(); }, function (v) { return fmt.usd(v, 0); }).row);
    box.appendChild(L.slider('Days to expiry', 1, 60, 1, days, function (v) { days = v; draw(); }, function (v) { return v + ' days'; }).row);
    box.appendChild(bar); box.appendChild(out); box.appendChild(note); draw(); moved = 0;
  }

  // ---- D: melting ice cream ----
  function iceCream(box, ctx) {
    var days = 30, playing = null, TV30 = O.price('C', 100, 100, 30 / 252, 0.4), touched = false;
    var svg = h('div', { style: { width: '220px', flex: '0 0 220px' } }), side = h('div', { cls: 'grow selectable' }), cv = h('canvas', { style: { width: '100%', height: '150px', borderRadius: '14px' } });
    function cone(f, d) {
      var r = 14 + 46 * f, cy = 128 - r * 0.62, melt = 1 - f;
      var drips = melt > 0.25 ? '<ellipse cx="' + (100 - r * 0.8) + '" cy="132" rx="4" ry="9" fill="#ff9ec0" class="cone-drip"/>' : '';
      if (melt > 0.5) drips += '<ellipse cx="' + (100 + r * 0.7) + '" cy="132" rx="4" ry="10" fill="#ff9ec0" class="cone-drip" style="animation-delay:.5s"/>';
      return '<svg viewBox="0 0 200 280" aria-label="Ice cream cone, ' + Math.round(f * 100) + ' percent left"><path d="M62 132 L138 132 L100 252Z" fill="#E0A458"/><path d="M62 132 L138 132 L100 252Z" fill="none" stroke="#b9792f" stroke-width="3" stroke-linejoin="round"/><path d="M72 150 L116 150 M80 168 L122 168 M88 186 L112 190 M80 134 L110 190 M96 134 L120 176 M112 134 L130 160 M86 134 L100 164" stroke="#b9792f" stroke-width="2"/>' +
        '<ellipse cx="100" cy="266" rx="' + (10 + melt * 70) + '" ry="' + (4 + melt * 9) + '" fill="#ff9ec0" opacity=".8"/>' +
        '<ellipse cx="100" cy="134" rx="' + (r * 0.95) + '" ry="10" fill="#ff7aa2"/><circle cx="100" cy="' + cy + '" r="' + r + '" fill="#ffb3cd"/><circle cx="' + (100 - r * 0.3) + '" cy="' + (cy - r * 0.3) + '" r="' + (r * 0.22) + '" fill="#fff" opacity=".55"/>' + drips +
        (f > 0.6 ? '<circle cx="100" cy="' + (cy - r) + '" r="7" fill="#e0383e"/><path d="M100 ' + (cy - r - 5) + ' q8 -14 14 -12" stroke="#2a8a3f" stroke-width="3" fill="none"/>' : '') + '</svg>';
    }
    function draw() {
      var p = O.price('C', 100, 100, days / 252, 0.4), f = Math.max(0, p / TV30), pPrev = O.price('C', 100, 100, Math.max(0, days - 1) / 252, 0.4);
      svg.innerHTML = cone(f, days);
      side.innerHTML = '<div class="row"><div class="stat"><b>' + days + '</b><span>DAYS LEFT</span></div><div class="stat"><b>' + fmt.usd(p) + '</b><span>OPTION PRICE (ATM call)</span></div><div class="stat"><b class="down">-' + fmt.usd(Math.max(0, p - pPrev)) + '</b><span>THETA: LOST TODAY</span></div></div>' +
        '<p>The stock has not moved at all ($100, strike $100), yet this option has lost <b>' + Math.round((1 - f) * 100) + '%</b> of its value. That is <b>theta</b>: time decay.</p>' + (days <= 5 ? '<div class="callout pink"><b>Look how fast it melts at the end!</b> Decay is slow at first and speeds up near expiration. That is why buying options with only a day or two left is so risky.</div>' : '');
      var arr = [], d; for (d = 30; d >= 0; d--) arr.push(O.price('C', 100, 100, d / 252, 0.4));
      G.Chart.line(cv, arr, { slots: 31, fill: true, color: '#ff9ec0', fmt: function (v) { return '$' + v.toFixed(1); } });
      var c = cv.getContext('2d'), m = cv._m; c.fillStyle = '#FFC94A'; c.beginPath(); c.arc(m.X(30 - days), m.Y(p), 6, 0, 6.3); c.fill();
      if (touched && days <= 2) { ctx.done(); G.State.badge('theta'); G.State.learn(['theta', 'timevalue']); }
    }
    var sl = L.slider('Days until expiry', 0, 30, 1, days, function (v) { days = v; touched = true; draw(); }, function (v) { return v + ' days'; });
    var play = h('button', { cls: 'btn pink', text: '▶ Let it melt', on: { click: function () { if (playing) return; days = 30; touched = true; playing = setInterval(function () { days--; sl.set(days); draw(); if (days <= 0) { clearInterval(playing); playing = null; } }, 260); } } });
    box.appendChild(h('p', { cls: 'selectable', html: 'An option\'s <b>time value</b> is like a scoop of ice cream on a warm day: it melts as the expiration date gets closer, <b>even if the stock does nothing</b>. Slide the days down or press play.' }));
    box.appendChild(h('div', { cls: 'row', style: { flexWrap: 'nowrap', alignItems: 'flex-start' } }, svg, side));
    box.appendChild(sl.row); box.appendChild(play); box.appendChild(h('div', { cls: 'chartbox', style: { marginTop: '8px' } }, cv));
    draw(); touched = false;
    return function () { if (playing) clearInterval(playing); };
  }

  // ---- E: payoff builder ----
  function payoff(box, ctx) {
    var strat = 'longcall', K = 100, prem = 4, S = 100, tried = {}, X0 = 100;
    var cv = h('canvas', { style: { width: '100%', height: '260px', borderRadius: '14px' } }), info = h('div', { cls: 'row' }), note = h('div', { cls: 'selectable' });
    var names = { longcall: 'Buy a call', longput: 'Buy a put', covered: 'Covered call', protect: 'Protective put' };
    var sel = h('div', { cls: 'row' }, Object.keys(names).map(function (k) { return h('button', { cls: 'chip', 'data-k': k, text: names[k], on: { click: function () { strat = k; tried[k] = 1; draw(); } } }); }));
    function legs() {
      if (strat === 'longcall') return [{ type: 'C', K: K, prem: prem, dir: 1 }];
      if (strat === 'longput') return [{ type: 'P', K: K, prem: prem, dir: 1 }];
      if (strat === 'covered') return [{ kind: 'stock', entry: X0, dir: 1 }, { type: 'C', K: K, prem: prem, dir: -1 }];
      return [{ kind: 'stock', entry: X0, dir: 1 }, { type: 'P', K: K, prem: prem, dir: 1 }];
    }
    var texts = {
      longcall: 'You pay the premium and profit if the stock rises above <b>strike + premium</b>. Worst case: lose the premium. Best case: unlimited.',
      longput: 'You pay the premium and profit if the stock falls below <b>strike − premium</b>. Worst case: lose the premium. Best case: big, up to a stock price of $0.',
      covered: 'You own 100 shares and SELL a call: you collect the premium as <b>rent</b>, but if the stock soars past the strike, your gains are <b>capped</b> (someone else buys at the strike). Your downside is still the stock\'s downside, softened by the rent.',
      protect: 'You own shares and BUY a put as <b>insurance</b>. If the stock crashes, the put pays so your loss is limited to about (stock cost − strike + premium). Costs the premium if nothing bad happens.'
    };
    function draw() {
      Array.prototype.forEach.call(sel.children, function (b) { b.className = 'chip' + (b.getAttribute('data-k') === strat ? ' on' : ''); });
      var lg = legs(), fn = function (s) { return O.strategyPL(lg, s) * 100; }, pl = fn(S);
      var hiS = 300, lo = fn(0), hi = fn(hiS), mid = fn(K), minV = Math.min(lo, hi, fn(K), fn(X0)), be = [];
      var prev = fn(40), s2;
      for (s2 = 40.5; s2 <= 200; s2 += 0.5) { var v = fn(s2); if ((prev < 0 && v >= 0) || (prev > 0 && v <= 0)) be.push(s2); prev = v; }
      G.Chart.payoff(cv, fn, { xmin: 50, xmax: 150, cur: S, marks: [{ x: K, label: 'strike', color: '#FFC94A' }].concat(be.slice(0, 1).map(function (b) { return { x: b, label: 'breakeven', color: '#fff', row: 1 }; })) });
      var maxLoss, maxGain;
      if (strat === 'longcall') { maxLoss = prem * 100; maxGain = 'Unlimited'; }
      else if (strat === 'longput') { maxLoss = prem * 100; maxGain = fmt.usd((K - prem) * 100, 0); }
      else if (strat === 'covered') { maxLoss = (X0 - prem) * 100; maxGain = fmt.usd((K - X0 + prem) * 100, 0); }
      else { maxLoss = (X0 - K + prem) * 100; maxGain = 'Unlimited'; }
      info.innerHTML = ''; info.appendChild(L.stat('P/L AT THAT PRICE', fmt.sgn(pl, 0), pl >= 0 ? 'up' : 'down')); info.appendChild(L.stat('MAX LOSS', '-' + fmt.usd(maxLoss, 0), 'down')); info.appendChild(L.stat('MAX GAIN', maxGain, 'up')); info.appendChild(L.stat('BREAKEVEN', be.length ? fmt.usd(be[0], 2) : '-'));
      note.innerHTML = ''; note.appendChild(L.callout(texts[strat], 'blue'));
      if (Object.keys(tried).length >= 3) ctx.done();
      if (strat === 'longcall' && pl > 0) note.appendChild(L.callout('Intrinsic math: at $' + S + ' the call is worth max(0, ' + S + ' − ' + K + ') = ' + fmt.usd(Math.max(0, S - K)) + ' per share × 100 shares = ' + fmt.usd(Math.max(0, S - K) * 100, 0) + ', minus the ' + fmt.usd(prem * 100, 0) + ' premium.', ''));
    }
    tried.longcall = 1;
    box.appendChild(h('p', { cls: 'selectable', html: 'The <b>payoff diagram</b> shows profit or loss <b>at expiration</b> for every possible stock price. Pick a strategy and slide the numbers. (Each contract = 100 shares. Stock-owning strategies assume you bought at $100.)' }));
    box.appendChild(sel); box.appendChild(L.slider('Strike', 70, 130, 5, K, function (v) { K = v; draw(); }, function (v) { return fmt.usd(v, 0); }).row);
    box.appendChild(L.slider('Premium', 0.5, 15, 0.5, prem, function (v) { prem = v; draw(); }, function (v) { return fmt.usd(v); }).row);
    box.appendChild(L.slider('Stock price at expiry', 50, 150, 1, S, function (v) { S = v; draw(); }, function (v) { return fmt.usd(v, 0); }).row);
    box.appendChild(h('div', { cls: 'chartbox', style: { margin: '8px 0' } }, cv)); box.appendChild(info); box.appendChild(note);
    G.State.learn(['coveredcall', 'protectiveput']);
    setTimeout(draw, 20);
  }

  // ---- F: leverage honesty ----
  function leverage(box, ctx) {
    var S = 100, lo = false, hi = false, prem = O.price('C', 100, 100, 30 / 252, 0.4);
    var contracts = Math.round(1000 / (prem * 100) * 10) / 10, out = h('div', { cls: 'row' }), note = h('div');
    function draw() {
      var stockPL = (S - 100) * 10, optPL = (O.intrinsic('C', S, 100) - prem) * 100 * contracts, sp = stockPL / 1000, op = optPL / 1000;
      out.innerHTML = ''; out.appendChild(L.stat('10 SHARES ($1,000)', fmt.pct(sp, 0), sp >= 0 ? 'up' : 'down')); out.appendChild(L.stat('CALLS ($1,000)', fmt.pct(op, 0), op >= 0 ? 'up' : 'down'));
      note.innerHTML = ''; note.appendChild(L.callout(S >= 120 ? 'Big move up: the calls multiply your money. This is why options are exciting.' : S > 100 + prem ? 'The calls beat the shares in % terms, thanks to <b>leverage</b>.' : S >= 100 ? 'The stock is slightly UP, but the calls are down: they need to clear strike + premium to profit.' : 'The stock fell and the calls are at <b>' + fmt.pct(Math.max(-1, op), 0) + '</b>. <b>Options can go to $0.</b> Leverage works in both directions, and a stock can survive a bad month while an option simply expires.', S <= 100 ? 'pink' : 'blue'));
      if (S <= 95) lo = true; if (S >= 115) hi = true; if (lo && hi) ctx.done();
    }
    box.appendChild(h('p', { cls: 'selectable', html: '<b>Leverage</b> means controlling a lot with a little. Compare spending $1,000 two ways on a $100 stock: buy <b>10 shares</b>, or buy about <b>' + contracts.toFixed(1) + ' call contracts</b> (strike $100, 30 days, ' + fmt.usd(prem) + ' premium each). Slide the price at <b>expiration</b> from low to high.' }));
    box.appendChild(L.slider('Stock price at expiry', 80, 130, 1, S, function (v) { S = v; draw(); }, function (v) { return fmt.usd(v, 0); }).row);
    box.appendChild(out); box.appendChild(note); draw(); lo = hi = false;
    box.appendChild(L.callout('<b>Honest talk:</b> Most beginners who buy cheap, far-out options lose most of what they spend. They are great tools in the right hands, with small size. In this game, keep option purchases to about <b>1-2%</b> of your account.', ''));
    G.State.learn(['leverage']);
  }

  // ---- G: Pick the Contract mini-game ----
  var SCEN = [
    { sym: 'KICK', S: 100, days: 5, text: 'KICK is at $100. A big sneaker drop launches in a few days and you think it will RALLY.', final: 109, best: 'C', why: 'It rallied to $109. A call near the money gains. A far out-of-the-money call may expire worthless even though you were right on direction!' },
    { sym: 'PIXL', S: 64, days: 5, text: 'PIXL at $64 looks exhausted after a huge run. You think it will DROP.', final: 57, best: 'P', why: 'It fell to $57. A put gains when the stock falls.' },
    { sym: 'BOBA', S: 40, days: 5, text: 'BOBA at $40 has been dead flat all week, and nothing is scheduled. You expect NOTHING to happen.', final: 40.3, best: 'skip', why: 'Nothing happened and theta melted every option. When you expect no move, the best option trade is no trade. Buyers need movement.' },
    { sym: 'ZOOM', S: 29, days: 20, text: 'ZOOM at $29 faces an announcement. It could jump, so you buy a call, but the move is only a modest +4%.', final: 30.2, best: 'C', why: 'It rose only to $30.20. With 20 days and a modest move, in-the-money or at-the-money calls hold up better than far-out ones.' },
    { sym: 'SNAK', S: 18, days: 5, text: 'SNAK at $18 is trending down, and you want protection-style exposure: you expect a DROP to around $16.', final: 16.2, best: 'P', why: 'It fell to $16.20. A put with a strike near the money profited most per dollar.' }
  ];
  function pickGame(box, ctx) {
    var qs = SCEN.slice(), i = 0, score = 0, area = h('div');
    function show() {
      area.innerHTML = '';
      if (i >= qs.length) { var sc = score / qs.length; G.Skill.miniResult('pick', sc); area.appendChild(L.callout('<b>' + score + ' / ' + qs.length + '</b>. Choosing the right option means the right <b>direction</b>, enough <b>move</b>, and the right <b>time</b>, all three!', 'blue')); ctx.done(sc); return; }
      var s = qs[i], sig = O.sigma(s.sym), T = s.days / 252, ks = O.strikes(s.S);
      area.appendChild(h('div', { cls: 'row sp' }, h('b', { text: 'Scenario ' + (i + 1) + ' / ' + qs.length }), h('span', { cls: 'pill', text: '🎯 ' + score })));
      area.appendChild(h('p', { cls: 'selectable', html: s.text + ' <b>' + s.days + ' days</b> to expiry. Pick a contract (1 contract, price per share x 100) or skip.' }));
      var tb = h('table', { cls: 'tbl chain' }, h('tr', {}, h('th', { text: 'CALL cost' }), h('th', { text: 'Strike' }), h('th', { text: 'PUT cost' })));
      var res = h('div'), picked = false;
      function choose(type, K) {
        if (picked) return; picked = true;
        var prem = O.price(type, s.S, K, T, sig) * 1.03 + 0.02, pl = (O.intrinsic(type, s.final, K) - prem) * 100;
        var good = pl > 0 && (s.best === type); if (good) score++; UI.sfx(pl > 0 ? 'cha' : 'lose');
        res.innerHTML = '<div class="callout ' + (pl > 0 ? 'blue' : 'pink') + '">You bought the $' + K + (type === 'C' ? ' call' : ' put') + ' for <b>' + fmt.usd(prem * 100, 0) + '</b>. Stock ended at <b>' + fmt.usd(s.final) + '</b> → worth <b>' + fmt.usd(O.intrinsic(type, s.final, K) * 100, 0) + '</b>. Result: <b>' + fmt.sgn(pl, 0) + '</b>.<br>' + s.why + '</div>';
        res.appendChild(h('button', { cls: 'btn pink', text: 'Next ▶', on: { click: function () { i++; show(); } } }));
      }
      ks.forEach(function (K) {
        var c = O.price('C', s.S, K, T, sig) * 1.03 + 0.02, p = O.price('P', s.S, K, T, sig) * 1.03 + 0.02;
        tb.appendChild(h('tr', {}, h('td', { cls: 'cell', text: fmt.usd(c * 100, 0), on: { click: function () { choose('C', K); } } }), h('td', { cls: 'k', text: '$' + K }), h('td', { cls: 'cell', text: fmt.usd(p * 100, 0), on: { click: function () { choose('P', K); } } })));
      });
      area.appendChild(tb);
      area.appendChild(h('button', { cls: 'btn ghost', text: 'Skip, no trade', on: { click: function () { if (picked) return; picked = true; var ok = s.best === 'skip'; if (ok) score++; UI.sfx(ok ? 'right' : 'blip'); res.innerHTML = '<div class="callout ' + (ok ? 'blue' : '') + '">' + (ok ? '✅ Smart skip! ' : 'You skipped, and the stock ended at ' + fmt.usd(s.final) + '. ') + s.why + '</div>'; res.appendChild(h('button', { cls: 'btn pink', text: 'Next ▶', on: { click: function () { i++; show(); } } })); } } }));
      area.appendChild(res);
    }
    box.appendChild(h('p', { cls: 'selectable', html: '<b>Pick the Contract.</b> Each scenario gives a story. Tap a cost in the chain to buy. Then the stock "expires" and you see how you did.' }));
    box.appendChild(area); show();
  }

  G.Chapters[5] = {
    n: 5, title: 'Options Observatory', sub: 'Calls and Puts', icon: '🔭', color: '#FF7AA2',
    blurb: 'Coupons, insurance, melting ice cream and payoff diagrams.',
    steps: function () {
      return [
        { t: 'say', scene: 'observatory', lines: [
          { who: 'narr', text: 'On top of the hill, a glowing observatory. Inside, the telescope points at a sky full of numbers.' },
          { who: 'pearl', expr: 'wise', text: 'Options, Sky. People think they are magic or gambling. They are neither. They are tools, like a hammer. Useful in careful hands.' },
          { who: 'sky', expr: 'thinking', text: 'An option is a contract giving you a RIGHT, not a duty, to buy or sell 100 shares at a locked price before a date.' },
          { who: 'sky', expr: 'excited', text: 'Let me explain with a concert coupon and a cracked phone!' }
        ] },
        { t: 'learn', title: 'Calls = coupons, Puts = insurance', gate: true, xp: 15, tip: { who: 'sky', expr: 'excited', text: 'Slide the price both ways in each tab to see who wins.' }, build: analogies },
        { t: 'learn', title: 'Strike, premium, expiry, and "the money"', gate: true, xp: 15, tip: { who: 'pearl', expr: 'wise', text: 'Four words you will use every day. Learn them well.' }, build: moneyness },
        { t: 'learn', title: 'Intrinsic value vs. time value', gate: true, xp: 10, tip: { who: 'sky', expr: 'thinking', text: 'Every option price is two ingredients mixed together.' }, build: intrinsicW },
        { t: 'learn', title: 'Theta: the melting ice cream', gate: true, xp: 15, tip: { who: 'sky', expr: 'worried', text: 'Time is the option buyer\'s enemy. Watch it melt!' }, build: iceCream },
        { t: 'learn', title: 'Payoff diagram builder', gate: true, xp: 20, tip: { who: 'sky', expr: 'proud', text: 'Four strategies. Try them all and read the shape of each.' }, build: payoff },
        { t: 'learn', title: 'Leverage: honest talk', gate: true, xp: 10, tip: { who: 'pearl', expr: 'wise', text: 'Options can double your money, or leave you with $0. Both are true.' }, build: leverage },
        { t: 'learn', title: 'Mini-game: Pick the Contract', gate: true, xp: 25, tip: { who: 'sky', expr: 'excited', text: 'Right direction, enough move, enough time. All three!' }, build: pickGame },
        { t: 'quiz', chapter: 5, title: 'Options Observatory Quiz' },
        { t: 'say', scene: 'observatory', lines: [{ who: 'sky', expr: 'proud', text: 'The Options tab is now open on the trading desk. Buy small, watch theta, and always know your max loss.' }, { who: 'pearl', expr: 'wise', text: 'And remember, dear: just because you CAN trade options does not mean you SHOULD every day.' }] }
      ];
    }
  };
})();
