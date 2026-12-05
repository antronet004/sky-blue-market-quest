/* Chapter 4: Mindset Mountain, Trader Psychology */
(function () {
  'use strict';
  var G = window.Game, h = G.h, UI = G.UI, fmt = G.fmt, L = G.L;

  // ---- FOMO rocket replay ----
  function rocket(box, ctx) {
    var path = [], i, p = 20;
    for (i = 0; i < 70; i++) { if (i < 20) p += (Math.random() - 0.5) * 0.15; else if (i < 44) p += 0.28 + Math.random() * 0.22; else if (i < 50) p += (Math.random() - 0.5) * 0.3; else p -= 0.34 + Math.random() * 0.2; path.push(Math.round(p * 100) / 100); }
    var pk = Math.max.apply(null, path), pkI = path.indexOf(pk), at = 0, timer = null, myBuy = null, mySell = null, fomoBuy = pkI - 3;
    var cv = h('canvas', { style: { width: '100%', height: '210px', borderRadius: '14px' } }), msg = h('div', { cls: 'callout selectable', text: 'Press Play. PIXL is about to go viral. You can BUY once and SELL once. Fomo the Fox is watching...' });
    var play = h('button', { cls: 'btn pink', text: '▶ Play', on: { click: start } }), buy = h('button', { cls: 'btn green off', text: 'BUY', on: { click: function () { if (myBuy === null && at > 0) { myBuy = { i: at - 1, p: path[at - 1] }; UI.sfx('cha'); msg.textContent = 'You bought at ' + fmt.usd(myBuy.p) + '. Now pick your moment to sell...'; } } } }), sell = h('button', { cls: 'btn red off', text: 'SELL', on: { click: function () { if (myBuy && mySell === null) { mySell = { i: at - 1, p: path[at - 1] }; UI.sfx('cha'); finish(); } } } });
    function draw() { G.Chart.line(cv, path.slice(0, Math.max(2, at)), { slots: 70, fmt: function (v) { return '$' + v.toFixed(1); }, lines: myBuy ? [{ y: myBuy.p, color: '#5BB8FF', label: 'your buy' }] : [] }); }
    function start() { if (timer) return; at = 0; myBuy = null; mySell = null; play.className = 'btn pink off'; buy.className = 'btn green'; sell.className = 'btn red'; timer = setInterval(function () { at++; draw(); if (at === Math.round(fomoBuy) + 1) msg.textContent = '🦊 Fomo: "EVERYONE is buying! I am going ALL IN!!" (Fomo buys at ' + fmt.usd(path[fomoBuy]) + ')'; if (at >= path.length) finish(); }, 130); }
    function finish() {
      clearInterval(timer); timer = null; at = path.length; draw(); buy.className = 'btn green off'; sell.className = 'btn red off';
      var fomoPL = (path[path.length - 1] - path[fomoBuy]) / path[fomoBuy], t;
      if (myBuy && !mySell) { mySell = { p: path[path.length - 1] }; }
      if (!myBuy) t = 'You sat it out, and <b>skipping is a real trade</b>: zero risk, zero regret. ';
      else { var pl = (mySell.p - myBuy.p) / myBuy.p; t = 'You bought ' + fmt.usd(myBuy.p) + ', sold ' + fmt.usd(mySell.p) + ': <b>' + fmt.pct(pl) + '</b>. '; }
      msg.className = 'callout pink selectable';
      msg.innerHTML = t + 'Fomo bought near the very top (' + fmt.usd(path[fomoBuy]) + ') and held the whole way down: <b>' + fmt.pct(fomoPL) + '</b>. Hype spikes feel amazing on the way up, but by the time everyone is shouting, the early buyers are selling to the late ones. That is <b>FOMO</b>.';
      G.State.learn(['fomo']); ctx.done(); play.className = 'btn ghost'; play.textContent = '↺ Replay'; play.on = null; play.onclick = function () { draw(); start(); };
    }
    box.appendChild(h('p', { cls: 'selectable', html: '<b>FOMO</b> (Fear Of Missing Out) is the itch to jump on something because everyone else is. Watch it happen.' }));
    box.appendChild(h('div', { cls: 'chartbox', style: { margin: '8px 0' } }, cv)); box.appendChild(h('div', { cls: 'row' }, play, buy, sell)); box.appendChild(msg); draw();
    return function () { clearInterval(timer); };
  }

  // ---- revenge trading ----
  function revenge(box, ctx) {
    var n = 3, max = 0, cv = h('canvas', { style: { width: '100%', height: '200px', borderRadius: '14px' } }), out = h('div', { cls: 'row' });
    function draw() {
      var plan = [10000], rev = [10000], k;
      for (k = 1; k <= 6; k++) {
        plan.push(plan[k - 1] * (k <= n ? 0.99 : 1));
        rev.push(Math.max(0, rev[k - 1] * (k <= n ? (1 - 0.01 * Math.pow(2, k - 1)) : 1)));
      }
      var pl = plan[6], rv = rev[6];
      out.innerHTML = ''; out.appendChild(L.stat('PLAN: 1% each time', fmt.usd(pl, 0), 'up')); out.appendChild(L.stat('REVENGE: double each time', fmt.usd(rv, 0), 'down'));
      G.Chart.line(cv, plan, { slots: 7, color: '#2EC27E', fmt: function (v) { return '$' + Math.round(v / 100) / 10 + 'k'; }, lines: [{ y: rev[6], color: '#FF5A5F', label: 'revenge path ends here' }] });
      var c = cv.getContext('2d'), m = cv._m; c.strokeStyle = '#FF5A5F'; c.lineWidth = 2.4; c.beginPath(); rev.forEach(function (v, j) { var x = m.X(j), y = m.Y(v); if (!j) c.moveTo(x, y); else c.lineTo(x, y); }); c.stroke();
      if (n >= 5) ctx.done();
    }
    box.appendChild(h('p', { cls: 'selectable', html: '<b>Revenge trading</b>: after a loss you want it back NOW, so you trade bigger. Here is the math of a losing streak. Green: you risk 1% every time. Red: you <b>double your risk</b> after each loss (1%, 2%, 4%, 8%, 16%...).' }));
    box.appendChild(L.slider('Losses in a row', 1, 6, 1, n, function (v) { n = v; draw(); }, function (v) { return v + ' losses'; }).row);
    box.appendChild(h('div', { cls: 'chartbox', style: { margin: '8px 0' } }, cv)); box.appendChild(out);
    box.appendChild(L.callout('Slide to <b>5 or 6</b> losses. A losing streak is normal for every trader. With the 1% rule it is a bruise. With revenge doubling it is a knockout. <b>Also:</b> a 50% loss needs a 100% gain just to get back to even!', 'pink'));
    setTimeout(draw, 20);
  }

  // ---- coin flips (overconfidence) ----
  function flips(box, ctx) {
    var runs = 0, out = h('div', { cls: 'callout selectable', text: 'Flip 20 coins. 🟩 = win, 🟥 = loss. These are pure luck, 50/50.' }), seq = h('div', { style: { fontSize: '1.4rem', letterSpacing: '2px', wordBreak: 'break-all', margin: '8px 0' } });
    box.appendChild(h('p', { cls: 'selectable', html: 'After a few wins in a row it is easy to think "I am unbeatable!" That is <b>overconfidence</b>. But even pure coin flips make streaks.' }));
    box.appendChild(h('button', { cls: 'btn gold', text: 'Flip 20 coins', on: { click: function () {
      var s = '', best = 0, cur = 0, i; for (i = 0; i < 20; i++) { var w = Math.random() < 0.5; s += w ? '🟩' : '🟥'; cur = w ? cur + 1 : 0; best = Math.max(best, cur); }
      seq.textContent = s; runs++; UI.sfx('blip'); out.className = 'callout blue selectable';
      out.innerHTML = 'Longest win streak: <b>' + best + '</b>. ' + (best >= 5 ? 'Look at that hot streak, and it was PURE LUCK. A streak does not mean skill. ' : 'Try again to see how streaks pop up. ') + 'Keep your rules and your size the same whether you are hot or cold.'; if (runs >= 3) { G.State.learn(['overconf']); ctx.done(); }
    } } }));
    box.appendChild(seq); box.appendChild(out);
  }

  // ---- journal ----
  function journalCard(box, ctx) {
    box.appendChild(h('div', { cls: 'row' },
      h('div', { cls: 'callout pink selectable grow', html: '<b>❌ Weak entry</b><br>"Lost money. Market is rigged."' }),
      h('div', { cls: 'callout blue selectable grow', html: '<b>✅ Strong entry</b><br>"Bought PIXL after a bounce off support at 62.40. Stop at 61.80, target 63.60 (2:1). I felt nervous and almost skipped my stop. Lesson: set the stop BEFORE the order."' })));
    box.appendChild(h('p', { cls: 'selectable', html: 'Every trade on the desk can be journaled. Open the <b>Trades</b> tab, tap <b>Journal note</b>, and write why you traded and how you felt. Your <b>Journal</b> screen on the map shows your win rate, average grade and notes. Write 5 notes to earn the <b>Dear Diary</b> badge!' }));
    box.appendChild(h('button', { cls: 'btn gold', text: 'Got it', on: { click: function () { G.State.learn(['journal']); ctx.done(); } } }));
  }

  // ---- rapid scenarios ----
  var SC = [
    { q: 'PIXL just jumped 30% on a rumor everyone is hyping online. What do you do?', o: [['Buy with all your cash right now', 0, 'Chasing a spike with everything is the FOMO classic. Early buyers are often the ones selling to you.'], ['Wait. Check the news is real, and only trade a clean setup with a stop', 1, 'Patience and a plan. Skipping a hype spike costs nothing.'], ['Short it instantly with no stop', 0, 'Hype can run much further than you expect, and shorts have unlimited risk without a stop.']] },
    { q: 'You got stopped out, and then the stock reversed back up. You are annoyed. Next?', o: [['Jump back in with DOUBLE size to win it back', 0, 'Revenge trading. Bigger size plus anger is how accounts blow up.'], ['Take a short break, journal it, and only re-enter if there is a fresh setup', 1, 'A stop that gets hit is a normal cost of business. Reset your head.'], ['Skip the stop next time', 0, 'The stop did its job. Removing it removes your safety net.']] },
    { q: 'You have won 5 trades in a row. What now?', o: [['Double your size, you are hot!', 0, 'Overconfidence. Streaks end, and big size makes the end hurt.'], ['Keep the same rules and the same 1% size', 1, 'Perfect. Your rules work for hot AND cold streaks.'], ['Stop using stop-losses', 0, 'Stops matter MOST when you feel invincible.']] },
    { q: 'Your trade is down a little. Your stop is still 1% away. Your gut says "bail NOW!"', o: [['Stay with the plan; the stop is already protecting you', 1, 'You made the plan when you were calm. Trust it.'], ['Move the stop wider so it will not trigger', 0, 'Moving stops away turns small losses into big ones.'], ['Add more shares to average down', 0, 'Adding to a loser raises your risk when you are already wrong.']] },
    { q: 'A friend says KICK "will definitely double tomorrow."', o: [['Buy as much as possible', 0, 'Nobody can promise that. Hype is not a plan.'], ['Ask for the reason, do your own chart check and plan, then decide', 1, 'Tips are ideas to research, not orders to follow.'], ['Buy and tell everyone else to buy too', 0, 'Spreading hype just feeds more FOMO.']] },
    { q: 'It is 3:50 PM. You are in profit but your target has not hit. The closing bell is near.', o: [['Take the profit and go home flat, as a day trader should', 1, 'Day traders avoid overnight gap risk. A profit in hand is real.'], ['Hold overnight just in case it pops', 0, 'Overnight news can gap price right through your stop.'], ['Double the position to hit your target', 0, 'Adding risk at the last minute is gambling, not planning.']] },
    { q: 'You hit your daily loss limit of 2%. What now?', o: [['Stop for the day, journal, and come back fresh', 1, 'The loss limit protects your account AND your head.'], ['One more bigger trade to win it back', 0, 'This is the textbook revenge trade.'], ['Switch to the most volatile stock', 0, 'Wilder stocks make a bad day worse, not better.']] },
    { q: 'Your take-profit hit, and then the stock kept going another 5%.', o: [['Accept it. The plan worked, and you booked a win', 1, 'You will never sell the exact top. A planned win is a good win.'], ['Chase back in at the higher price', 0, 'Regret-chasing is FOMO wearing a different hat.'], ['Cancel all targets forever', 0, 'One missed move is not a reason to drop a plan that works over time.']] },
    { q: 'A stock keeps falling and you are in at a loss. You think "it MUST bounce soon."', o: [['Buy more to lower your average price', 0, 'Averaging down on a falling stock increases risk. "Must bounce" is hope, not a plan.'], ['Let the stop-loss do its job', 1, 'You decided your exit before you entered. Honor it.'], ['Cancel the stop and wait', 0, 'No stop means no limit on the loss.']] },
    { q: 'Headline: "Everyone is buying ZOOM!" It is already up 20% today and sitting under resistance.', o: [['Chase it right at resistance', 0, 'Buying where sellers have stepped in before is a low-odds spot.'], ['Wait for a pullback toward support, with a stop and a target', 1, 'Good entries are near support, with a clear stop. Let the trade come to you.'], ['Ignore stops, it is a sure thing', 0, 'There are no sure things.']] }
  ];
  function scenarios(box, ctx) {
    var q = UI.shuffle(SC).slice(0, 8), i = 0, score = 0, area = h('div');
    function show() {
      area.innerHTML = '';
      if (i >= q.length) return done();
      var s = q[i], order = UI.shuffle(s.o);
      area.appendChild(h('div', { cls: 'row sp' }, h('b', { text: 'Scenario ' + (i + 1) + ' of ' + q.length }), h('span', { cls: 'pill', text: '🧠 ' + score })));
      area.appendChild(h('div', { cls: 'dialog', style: { alignItems: 'center', margin: '8px 0' } }, h('div', { cls: 'portrait fomo', html: G.Sky.fomo(i % 2 ? 'hyped' : 'sad'), style: { width: '90px' } }), h('h3', { cls: 'selectable', text: s.q })));
      var fb = h('div');
      order.forEach(function (o) {
        var b = h('button', { cls: 'qopt', text: o[0] });
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(area.querySelectorAll('.qopt'), function (x) { x.disabled = true; });
          b.classList.add(o[1] ? 'right' : 'wrong'); if (o[1]) score++; UI.sfx(o[1] ? 'right' : 'wrong');
          fb.appendChild(h('div', { cls: 'explain selectable' }, h('b', { text: o[1] ? 'Disciplined! ' : 'Fomo would do that. ' }), o[2]));
          fb.appendChild(h('div', { cls: 'row', style: { justifyContent: 'flex-end', marginTop: '8px' } }, h('button', { cls: 'btn pink', text: i < q.length - 1 ? 'Next ▶' : 'Finish', on: { click: function () { i++; show(); } } })));
        });
        area.appendChild(b);
      });
      area.appendChild(fb);
    }
    function done() {
      var sc = score / q.length; G.Skill.miniResult('mindset', sc);
      area.appendChild(L.callout('<b>' + score + ' / ' + q.length + ' disciplined choices.</b> ' + (sc >= 0.75 ? 'Fomo is taking notes from YOU now.' : 'Everyone feels these urges. Noticing them is the skill.'), 'blue'));
      if (sc >= 0.75) G.State.badge('fomo_fixer'); G.State.learn(['revenge']); ctx.done(sc);
    }
    box.appendChild(h('p', { cls: 'selectable', html: '<b>Rapid scenarios</b>: pick the disciplined move. No timer, but trust your first instinct, because that is what the market tests.' }));
    box.appendChild(area); show();
  }

  G.Chapters[4] = {
    n: 4, title: 'Mindset Mountain', sub: 'Trader Psychology', icon: '⛰️', color: '#a77bff',
    blurb: 'FOMO, revenge trading, overconfidence and the trading journal.',
    steps: function () {
      return [
        { t: 'say', scene: 'mountain', lines: [
          { who: 'narr', text: 'Fog hugs Mindset Mountain. At the trailhead, a fox in a neon-green hoodie is yelling at his phone.' },
          { who: 'fomo', expr: 'hyped', text: 'SKY! Have you SEEN PIXL?! It is up 30%! I just put my whole account in. Everybody is buying it! I am going to be RICH!' },
          { who: 'sky', expr: 'worried', text: 'Fomo... did you set a stop-loss? Do you have a plan?' },
          { who: 'fomo', expr: 'hyped', text: 'A plan?! The plan is: it goes UP. Duh.' },
          { who: 'pearl', expr: 'wise', text: 'Oh dear. Trading is 20% charts and 80% what is between your ears, sweetheart. Let us climb this mountain together and learn why smart people make silly mistakes.' }
        ] },
        { t: 'learn', title: 'The FOMO rocket', gate: true, xp: 10, words: ['fomo'], tip: { who: 'sky', expr: 'thinking', text: 'Watch what Fomo does. Then try to do better.' }, build: rocket },
        { t: 'learn', title: 'Revenge trading', gate: true, xp: 10, words: ['revenge', 'drawdown'], tip: { who: 'pearl', expr: 'wise', text: 'Losses happen. Doubling down in anger is the real disaster.' }, build: revenge },
        { t: 'learn', title: 'Overconfidence and lucky streaks', gate: true, xp: 10, words: ['overconf'], tip: { who: 'sky', expr: 'proud', text: 'Even sunglasses-down mode needs the same rules.' }, build: flips },
        { t: 'learn', title: 'The trading journal', gate: true, xp: 10, words: ['journal'], tip: { who: 'sky', expr: 'happy', text: 'Your future self is your best coach. Write to them!' }, build: journalCard },
        { t: 'learn', title: 'Mini-game: Fomo\'s Rapid Scenarios', gate: true, xp: 25, tip: { who: 'fomo', expr: 'sad', text: 'Help me not do what I always do...' }, build: scenarios },
        { t: 'quiz', chapter: 4, title: 'Mindset Mountain Quiz' },
        { t: 'say', scene: 'mountain', lines: [{ who: 'sky', expr: 'excited', text: 'Short selling is now unlocked on the desk (Free Trade and boss missions)! Remember: shorting is risky, so keep that stop on.' }, { who: 'fomo', expr: 'sad', text: 'I lost 80% of my account today. Maybe... maybe I should write my stuff down like you do.' }, { who: 'sky', expr: 'happy', text: 'That is the best idea you have had all week.' }] }
      ];
    }
  };
})();
