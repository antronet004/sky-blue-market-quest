/* Chapter 6: Boss Tower, Final Challenges */
(function () {
  'use strict';
  var G = window.Game, h = G.h, UI = G.UI, fmt = G.fmt, L = G.L, ST = G.State;

  function T() { return G.Skill.effTier(); }
  function targets() {
    var t = T();
    return { profit: [60, 90, 120, 160][t], dd: [0.06, 0.05, 0.045, 0.04][t], memeEdge: [30, 50, 70, 100][t], crash: [-0.08, -0.09, -0.10, -0.12][t] };
  }
  function challenge(txt, test, xp) { return T() >= 1 ? { text: txt, check: test, xp: xp || 50 } : null; }

  // --- Boss 1: Earnings Day ---
  function earningsCfg(onEnd) {
    var tg = targets(), up = Math.random() < 0.5, mag = 0.11 + Math.random() * 0.04, sh = up ? mag : -mag;
    return {
      id: 'earnings', mode: 'boss', title: 'Boss: Earnings Day', persist: false, account: 10000, rate: 390 / 150, syms: ['KICK', 'BOBA', 'GRWN'], defaultSym: 'KICK',
      allowOptions: true, allowShort: true, eventCount: 0,
      scenario: {
        events: [{ m: 70, sym: 'KICK', shock: 0, kind: 'macro', text: 'KICK will report earnings at 11:30 AM. Expect a BIG move, but nobody knows which way!' },
          { m: 120, sym: 'KICK', gap: true, shock: sh, kind: up ? 'good' : 'bad', text: up ? 'KICK crushes earnings! Sales soared and the stock gaps UP.' : 'KICK misses earnings badly! The stock gaps DOWN.' }],
        iv: function (sym, m) { return sym === 'KICK' ? (m < 121 ? 1.6 : 0.85) : 1; }
      },
      goals: [
        { id: 'p', live: true, text: function (S) { return 'Make at least ' + fmt.usd(tg.profit, 0) + ' profit (now ' + fmt.sgn(S.sessionPnl(), 0) + ')'; }, check: function (S) { return S.sessionPnl() >= tg.profit; } },
        { id: 'd', live: true, text: function (S) { return 'Keep drawdown under ' + (tg.dd * 100).toFixed(1) + '% (now ' + (S.maxDD * 100).toFixed(1) + '%)'; }, check: function (S) { return S.maxDD <= tg.dd; } }
      ],
      goalsTitle: 'Mission goals',
      challenge: challenge('Challenge Up: double the profit target and finish with all trades graded B or better.', function (S) { return S.sessionPnl() >= tg.profit * 2 && S.closed.every(function (t) { return t.score >= 70; }); }),
      brief: '<p class="selectable"><b>KICK reports earnings at 11:30 AM.</b> Earnings are a company\'s report card, and the price can <b>gap</b> 10%+ in a blink. Your stops cannot protect you from a gap: price can jump right past them!</p><ul class="selectable"><li>Goal: make <b>' + fmt.usd(tg.profit, 0) + '</b> profit</li><li>While keeping drawdown under <b>' + (tg.dd * 100).toFixed(1) + '%</b></li><li>Big trap: holding big size through the report</li><li>Ideas: stay small, trade AFTER the gap with a stop, or buy a call AND a put (a straddle) on KICK in the Options tab. Beware <b>IV crush</b>: option prices are pricey before earnings and deflate after.</li></ul>',
      win: function (S) {
        var pnl = S.sessionPnl(), ok = pnl >= tg.profit && S.maxDD <= tg.dd && S.closed.length > 0;
        return { pass: ok, text: ok ? 'You made ' + fmt.sgn(pnl, 0) + ' with only ' + (S.maxDD * 100).toFixed(1) + '% drawdown. You respected the gap.' : (pnl < tg.profit ? 'You finished at ' + fmt.sgn(pnl, 0) + ', short of the ' + fmt.usd(tg.profit, 0) + ' target. ' : '') + (S.maxDD > tg.dd ? 'Your drawdown hit ' + (S.maxDD * 100).toFixed(1) + '%, over the limit. Gaps punish big size. ' : '') + (S.closed.length === 0 ? 'You need to place at least one trade. ' : '') + 'Try again: smaller size, or trade the move after the gap.' };
      },
      onEnd: onEnd
    };
  }

  // --- Boss 2: Flash Crash ---
  function crashCfg(onEnd) {
    var tg = targets(), at = 130 + Math.floor(Math.random() * 40);
    return {
      id: 'crash', mode: 'boss', title: 'Boss: Flash Crash', persist: false, account: 10000, rate: 390 / 150, syms: ['GRWN', 'BOBA', 'SNAK', 'KICK'], defaultSym: 'BOBA',
      allowOptions: true, allowShort: true, eventCount: 0,
      startLots: [{ sym: 'BOBA', qty: 100 }, { sym: 'SNAK', qty: 150 }, { sym: 'GRWN', qty: 100 }],
      scenario: {
        events: [{ m: at - 12, sym: 'ALL', shock: -0.004, kind: 'macro', text: 'Rumors that a big bank is in trouble. Markets are jumpy...' }, { m: at, sym: 'ALL', shock: 0, kind: 'bad', text: 'FLASH CRASH! Computer-driven selling is slamming every stock!' }],
        shocks: [{ start: at, dur: 16, pct: tg.crash }, { start: at + 40, dur: 80, pct: -tg.crash * 0.45 }]
      },
      goals: [
        { id: 'd', live: true, text: function (S) { return 'Never let drawdown pass ' + (tg.dd * 100).toFixed(1) + '% (now ' + (S.maxDD * 100).toFixed(1) + '%)'; }, check: function (S) { return S.maxDD <= tg.dd; } },
        { id: 's', live: true, text: function (S) { var n = S.lots.filter(function (l) { return !l.stop; }).length; return n ? n + ' open position(s) have NO stop-loss!' : 'All positions protected'; }, check: function (S) { return S.lots.every(function (l) { return l.stop; }); } }
      ],
      goalsTitle: 'Survival goals',
      challenge: challenge('Challenge Up: finish the day with a profit (buy the dip with a stop!).', function (S) { return S.sessionPnl() > 0 && S.maxDD <= tg.dd; }),
      brief: '<p class="selectable">You start the day <b>already holding three positions with NO stop-losses</b> (BOBA, SNAK, GRWN). A flash crash is coming sometime this morning, and you do not know when!</p><ul class="selectable"><li>Open the <b>Positions</b> tab and tap <b>Edit stop/target</b> on each position</li><li>Survive with drawdown under <b>' + (tg.dd * 100).toFixed(1) + '%</b></li><li>Remember: <b>a stop is a plan made while you are calm</b></li><li>Bonus: after the crash, stocks rebound. Stay small and buy the dip with a stop!</li></ul>',
      win: function (S) {
        var ok = S.maxDD <= tg.dd;
        return { pass: ok, text: ok ? 'Crash survived! Max drawdown was only ' + (S.maxDD * 100).toFixed(1) + '%. Stops turned a disaster into a bruise.' : 'Max drawdown hit ' + (S.maxDD * 100).toFixed(1) + '% (limit ' + (tg.dd * 100).toFixed(1) + '%). Next time, set your stops right away so a crash cannot get through.' };
      },
      onEnd: onEnd
    };
  }

  // --- Boss 3: Meme Mania ---
  function memeCfg(onEnd) {
    var tg = targets(), start = 10000;
    var cfg = {
      id: 'meme', mode: 'boss', title: 'Boss: Meme Mania', persist: false, account: start, rate: 390 / 150, syms: ['PIXL', 'ZOOM', 'BOBA'], defaultSym: 'PIXL',
      allowOptions: true, allowShort: true, eventCount: 0,
      scenario: {
        events: [{ m: 40, sym: 'PIXL', shock: 0.08, kind: 'rumor', text: 'PIXL goes VIRAL! A video of a PixelPet is everywhere online.' },
          { m: 120, sym: 'PIXL', shock: 0.10, kind: 'rumor', text: 'Influencers say PIXL is the next big thing. Trading volume explodes!' },
          { m: 200, sym: 'PIXL', shock: 0.10, kind: 'rumor', text: '#1 trending: PIXL TO THE MOON. Fomo the Fox yells "ALL IN!"' },
          { m: 270, sym: 'PIXL', gap: true, shock: -0.28, kind: 'bad', text: 'The "buyout rumor" is DEBUNKED. PIXL collapses!' }]
      },
      goals: [
        { id: 'p', live: true, text: function (S) { return 'Finish above Fomo and up at least ' + fmt.usd(tg.memeEdge, 0) + ' (you ' + fmt.sgn(S.sessionPnl(), 0) + ')'; }, check: function (S) { return S.sessionPnl() >= tg.memeEdge && S.eq() > S.cfg.opponent(S).equity; } },
        { id: 'st', live: true, text: function (S) { var n = S.lots.filter(function (l) { return !l.stop; }).length; return n ? 'A position has no stop!' : 'Every trade protected by a stop'; }, check: function (S) { return S.lots.every(function (l) { return l.stop; }) && S.closed.every(function (t) { return t.hasStop; }); } }
      ],
      goalsTitle: 'Beat Fomo with discipline',
      opponent: function (S) {
        var px = S.day.series.PIXL.px, buyM = 200, sellM = 300, b = px[buyM], sh = Math.floor(start / b), rest = start - sh * b, m = Math.min(S.m, 390), eq;
        if (m < buyM) eq = start; else if (m < sellM) eq = rest + sh * px[m]; else eq = rest + sh * px[sellM];
        return { name: 'Fomo the Fox', equity: eq };
      },
      challenge: challenge('Challenge Up: beat Fomo by $1,000 or more.', function (S) { return S.eq() - S.cfg.opponent(S).equity >= 1000 && S.sessionPnl() > 0; }),
      brief: '<p class="selectable"><b>PIXL is going viral.</b> Fomo the Fox goes all-in around 1:00 PM and panic-sells later. Your job: <b>beat Fomo with discipline</b>.</p><ul class="selectable"><li>End the day <b>above Fomo\'s account</b></li><li>And up at least <b>' + fmt.usd(tg.memeEdge, 0) + '</b> yourself</li><li>Every trade needs a <b>stop-loss</b></li><li>Hype can run far, then collapse in seconds. You may <b>short</b> now, but only with a stop!</li></ul>',
      win: function (S) {
        var fe = cfg.opponent(S).equity, pnl = S.sessionPnl(), allStops = S.closed.every(function (t) { return t.hasStop; });
        var ok = S.eq() > fe && pnl >= tg.memeEdge && allStops && S.closed.length > 0;
        return { pass: ok, text: ok ? 'You finished at ' + fmt.usd(S.eq(), 0) + ' versus Fomo\'s ' + fmt.usd(fe, 0) + '. Discipline beat hype!' : 'You finished at ' + fmt.usd(S.eq(), 0) + ' (Fomo ' + fmt.usd(fe, 0) + '). ' + (pnl < tg.memeEdge ? 'You need to be up at least ' + fmt.usd(tg.memeEdge, 0) + '. ' : '') + (!allStops ? 'Some trades had no stop. ' : '') + (S.closed.length === 0 ? 'Place at least one trade. ' : '') + 'Try again!' };
      },
      onEnd: onEnd
    };
    return cfg;
  }

  var BOSSES = {
    earnings: { name: 'Earnings Day', icon: '📊', cfg: earningsCfg, blurb: 'KICK reports earnings and the price will GAP. Trade around it or hedge with options.', badge: 'boss_earnings' },
    crash: { name: 'Flash Crash', icon: '🌪️', cfg: crashCfg, blurb: 'The market drops fast. Protect your positions and keep the drawdown small.', badge: 'boss_crash' },
    meme: { name: 'Meme Mania', icon: '🚀', cfg: memeCfg, blurb: 'PIXL goes viral and Fomo goes all-in. Beat him with discipline.', badge: 'boss_meme' }
  };

  function missionsStep(box, ctx) {
    var t = targets(), allDone = Object.keys(BOSSES).every(function (k) { return ST.d.bosses[k]; });
    box.appendChild(h('p', { cls: 'selectable', html: 'Three boss missions on the live desk. Each starts with a fresh <b>$10,000</b> and its own goals. Targets are tuned to your skill tier (<b>' + G.Skill.icons[G.Skill.tier()] + ' ' + G.Skill.name() + '</b>). If you are finding it tough, the game eases off. Complete all three to continue.' }));
    Object.keys(BOSSES).forEach(function (k) {
      var b = BOSSES[k], done = ST.d.bosses[k];
      box.appendChild(h('div', { cls: 'card tint', style: { margin: '10px 0' } }, h('div', { cls: 'row sp' }, h('h3', { text: b.icon + ' ' + b.name }), done ? h('span', { cls: 'pill gold', text: '✔ Cleared' }) : h('span', { cls: 'pill', text: 'Ready' })),
        h('p', { cls: 'selectable', text: b.blurb }),
        h('button', { cls: 'btn ' + (done ? 'ghost' : 'pink'), text: done ? 'Replay mission' : 'Start mission', on: { click: function () {
          G.Main.runDesk(b.cfg(function (res) {
            if (res.pass) { if (!ST.d.bosses[k]) { ST.d.bosses[k] = true; ST.addXP(60); ST.badge(b.badge); } ST.save(); }
            G.Main.openChapter(6, ctx.index);
          }), function () { G.Main.openChapter(6, ctx.index); });
        } } })));
    });
    if (allDone) ctx.done();
  }

  function checklist(box, ctx) {
    var order = ['Find a setup: trend, support or news', 'Pick your stop-loss price', 'Size it: shares = (account x 1%) / (entry - stop)', 'Check reward:risk is 2:1 or better', 'Place the order and let the bracket work', 'Journal what happened, win or lose'];
    var next = 0, shuffled = UI.shuffle(order.map(function (t, i) { return { t: t, i: i }; })), list = h('div'), msg = h('div', { cls: 'callout selectable', text: 'Tap the steps in the right order, from first to last.' });
    function draw() {
      list.innerHTML = '';
      shuffled.forEach(function (o) {
        var done = o.i < next;
        list.appendChild(h('button', { cls: 'qopt' + (done ? ' right' : ''), text: (done ? (o.i + 1) + '. ' : '') + o.t, disabled: done ? true : null, on: { click: function () {
          if (o.i === next) { next++; UI.sfx('right'); if (next >= order.length) { msg.className = 'callout blue'; msg.innerHTML = '<b>That is the Pre-Flight Checklist.</b> Plan the trade, trade the plan.'; ctx.done(); } } else { UI.sfx('wrong'); G.Skill.hint(); msg.className = 'callout pink'; msg.textContent = 'Not yet! What must come BEFORE that step?'; }
          draw();
        } } }));
      });
    }
    box.appendChild(h('p', { cls: 'selectable', html: 'Before the bosses, lock in your <b>Pre-Flight Checklist</b>. Pilots and traders both survive by following checklists, even when they feel sure.' }));
    box.appendChild(msg); box.appendChild(list); draw();
  }

  function stateChecker() { return null; }
  void stateChecker;

  G.Chapters[6] = {
    n: 6, title: 'Boss Tower', sub: 'Final Challenges', icon: '🏰', color: '#FFC94A',
    blurb: 'Earnings Day, Flash Crash, Meme Mania and the final exam.',
    steps: function () {
      return [
        { t: 'say', scene: 'tower', lines: [
          { who: 'narr', text: 'At the center of the city rises the Boss Tower, its top lost in the clouds. Three trials await inside.' },
          { who: 'pearl', expr: 'wise', text: 'Every trader meets these three days, Sky: the earnings gap, the crash, and the craze. They are not about being clever. They are about being prepared.' },
          { who: 'sky', expr: 'proud', text: 'I have my checklist, my 1% rule and my stops. Let us do this. Plan the trade...' },
          { who: 'pearl', expr: 'happy', text: '...trade the plan.' }
        ] },
        { t: 'learn', title: 'Pre-Flight Checklist', gate: true, xp: 15, tip: { who: 'sky', expr: 'thinking', text: 'Put the steps in order and we are cleared for takeoff.' }, build: checklist },
        { t: 'learn', title: 'Boss missions', gate: true, tip: { who: 'sky', expr: 'excited', text: 'Three missions. Take a breath before each one!' }, build: missionsStep },
        { t: 'quiz', chapter: 6, title: 'Final Exam', count: 5 },
        { t: 'say', scene: 'tower', lines: [
          { who: 'fomo', expr: 'sad', text: 'Sky... I lost money again. But this time I wrote down WHY. And I noticed I do the same thing every time. I buy when I am scared of missing out.' },
          { who: 'sky', expr: 'happy', text: 'That is huge, Fomo. The first step to fixing a habit is seeing it.' },
          { who: 'fomo', expr: 'wise', text: 'I set a stop today. I used the 1% rule. I... skipped a hype stock. I might be a changed fox.' },
          { who: 'pearl', expr: 'wise', text: 'Welcome to the club, young man. The market is a device for transferring money from the impatient to the patient. You are learning patience.' },
          { who: 'sky', expr: 'proud', scene: 'finale', text: 'And as for me... sunglasses down. Plan the trade, trade the plan. Let us go be Wall Street Wizzes.' }
        ], last: 'Claim my title!' }
      ];
    }
  };
})();
