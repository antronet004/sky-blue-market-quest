/* Router and screens: title -> map -> chapter -> desk, plus dictionary, journal, closet, settings */
(function () {
  'use strict';
  var G = window.Game, h = G.h, UI = G.UI, fmt = G.fmt, ST = G.State;
  var Main = G.Main = {};
  var app;
  var DISCLAIMER = 'Educational simulation, not financial advice. All companies are fictional and all money is pretend "Sky Bucks". Real investing requires an adult (under 18, a parent can open a custodial account) and real money can be lost.';

  function music(n) { if (G.Music) G.Music.play(n); }
  function clear() { UI.closeModals(); if (G.Desk && G.Desk.S) G.Desk.stop(); app.innerHTML = ''; window.scrollTo(0, 0); }

  // ---------- skyline art ----------
  function skylineSVG(w, layers) {
    var s = '<svg viewBox="0 0 ' + w + ' 200" preserveAspectRatio="none" aria-hidden="true">';
    layers.forEach(function (L, li) {
      var x = 0, seed = li * 31 + 7;
      function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
      while (x < w) {
        var bw = 30 + rnd() * 50, bh = L.min + rnd() * (L.max - L.min);
        s += '<rect x="' + x + '" y="' + (200 - bh) + '" width="' + bw + '" height="' + bh + '" fill="' + L.fill + '"/>';
        if (L.win) { var wy; for (wy = 200 - bh + 8; wy < 190; wy += 14) { var wx; for (wx = x + 6; wx < x + bw - 8; wx += 12) if (rnd() > 0.55) s += '<rect x="' + wx + '" y="' + wy + '" width="5" height="7" fill="' + L.win + '" opacity=".8"/>'; } }
        x += bw + rnd() * 6;
      }
    });
    return s + '</svg>';
  }

  // ---------- TITLE ----------
  Main.title = function () {
    clear(); music('title');
    var started = ST.d.started;
    var clouds = [];
    [[8, 120, 28, 70], [22, 90, 22, 95], [40, 150, 34, 60], [15, 70, 18, 120]].forEach(function (c) { clouds.push(h('div', { cls: 'cloud', style: { top: c[0] + '%', width: c[1] + 'px', height: c[2] + 'px', animationDuration: c[3] + 's', animationDelay: (-c[3] / 2) + 's' } })); });
    var hero = h('div', { cls: 'title-hero', html: G.Sky.svg({ expr: 'happy', view: 'full' }) });
    var play = h('button', { cls: 'btn gold lg pulse', text: started ? '▶ Continue Quest' : '▶ Start Quest', on: { click: function () { UI.sfx('win'); if (!ST.d.started) intro(); else Main.map(); } } });
    var scr = h('div', { cls: 'title-screen' }, clouds, h('div', { cls: 'sun' }), h('div', { cls: 'skyline', html: skylineSVG(1200, [{ min: 40, max: 110, fill: '#3d5a9a' }, { min: 30, max: 80, fill: '#14213D', win: '#FFC94A' }]) }),
      h('div', { cls: 'stack' }, h('div', { cls: 'logo', html: '<small>Market Quest</small>Sky Blue' }), hero,
        h('p', { text: 'Learn how the stock market, day trading and options really work, with pretend money.', style: { color: '#14213D', fontWeight: '800', maxWidth: '460px' } }), play,
        h('div', { cls: 'row', style: { justifyContent: 'center' } },
          started ? h('button', { cls: 'btn ghost sm', text: 'Settings', on: { click: Main.settings } }) : null)),
      h('div', { cls: 'disclaimer', text: DISCLAIMER }));
    app.appendChild(scr);
  };

  function intro() {
    clear(); music('story');
    ST.d.started = true; ST.save();
    var root = h('div', { cls: 'screen' }); app.appendChild(root);
    root.appendChild(h('div', { style: { height: '20px' } }));
    UI.say(root, [
      { who: 'sky', expr: 'happy', text: 'Hi! I am Sky Blue, and this is Market Quest. Together we will explore the stock market, one district at a time.' },
      { who: 'sky', expr: 'thinking', text: 'Quick heads up: this is a simulation. The companies are made up, and all the money is pretend Sky Bucks. Real investing is for adults, and I am not a financial advisor!' },
      { who: 'pearl', expr: 'wise', scene: 'desk', text: 'The game also learns how YOU play. Start at Beginner with lots of help. As you improve, the questions get trickier and the markets get faster.' },
      { who: 'sky', expr: 'excited', scene: 'intro', text: 'Plan the trade, trade the plan. Let us go!' }
    ], function () { Main.map(); }, { last: 'To the city map ▶', scene: 'intro' });
  }

  // ---------- MAP ----------
  function musicBtn() {
    var b = h('button', { cls: 'iconbtn', 'aria-label': 'Music on or off', title: 'Music' });
    function paint() { var on = G.Music ? G.Music.isOn() : false; b.textContent = on ? '\uD83C\uDFB5' : '\uD83D\uDD07'; b.style.opacity = on ? '1' : '0.55'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    b.addEventListener('click', function () { if (G.Music) { G.Music.setOn(!G.Music.isOn()); paint(); } });
    paint();
    return b;
  }

  Main.map = function () {
    clear(); music('map');
    var lv = ST.level(), p = G.Skill.params();
    var root = h('div', { cls: 'screen' }); app.appendChild(root);
    var hud = h('div', { cls: 'topbar' },
      h('div', { style: { width: '64px', flex: '0 0 64px', background: '#d9eeff', borderRadius: '16px', overflow: 'hidden', border: '2px solid #fff' }, html: G.Sky.svg({ expr: 'happy' }) }),
      h('div', { cls: 'hud' },
        h('div', { cls: 'lvl' }, h('div', {}, h('b', { text: lv.name }), h('div', { cls: 'small mute', text: ST.d.xp + ' XP' + (lv.next ? ' · ' + lv.toNext + ' to ' + lv.next : '') })), h('div', { cls: 'bar gold' }, h('i', { style: { width: Math.round(lv.pct * 100) + '%' } }))),
        h('span', { cls: 'pill gold', text: '🪙 ' + ST.d.coins }), UI.tierChip()),
      h('div', { cls: 'grow' }),
      h('button', { cls: 'iconbtn', 'aria-label': 'Sky\'s Dictionary', text: '📖', on: { click: Main.glossary } }),
      h('button', { cls: 'iconbtn', 'aria-label': 'Trading journal', text: '📓', on: { click: Main.journal } }),
      h('button', { cls: 'iconbtn', 'aria-label': 'Leaderboard', text: '🏆', on: { click: function () { Main.leaderboard(); } } }),
      h('button', { cls: 'iconbtn', 'aria-label': 'Sky\'s closet and badges', text: '👗', on: { click: Main.wardrobe } }),
      musicBtn(),
      h('button', { cls: 'iconbtn', 'aria-label': 'Settings', text: '⚙️', on: { click: Main.settings } }));
    root.appendChild(hud);

    var next = 1; while (next <= 6 && ST.chapterDone(next)) next++;
    var tipTxt = next > 6 ? 'You did it, Wall Street Wiz! Head to Free Trade Mode and keep practicing. Or replay any district.' : next === 1 ? 'Start with Lemonade Lane. Tap the glowing card!' : 'Next up: ' + G.Chapters[next].title + '. Tap it!';
    var hero = h('div', { cls: 'map-hero' }, h('div', { cls: 'par', html: skylineSVG(1200, [{ min: 50, max: 140, fill: 'rgba(61,90,154,.55)' }, { min: 40, max: 100, fill: 'rgba(20,33,61,.8)', win: '#FFC94A' }]).replace('viewBox="0 0 1200 200"', 'viewBox="0 0 1200 200"') }));
    var grid = h('div', { cls: 'district-grid' });
    for (var n = 1; n <= 6; n++) (function (n) {
      var c = G.Chapters[n], unlocked = ST.chapterUnlocked(n), done = ST.chapterDone(n);
      grid.appendChild(h('div', { cls: 'district' + (unlocked ? '' : ' locked') + (done ? ' done' : ''), role: 'button', tabindex: '0', 'aria-label': c.title, style: { borderTop: '8px solid ' + c.color, outline: n === next ? '4px solid var(--pink)' : 'none' }, on: { click: function () { if (!unlocked) { UI.toast('Finish ' + G.Chapters[n - 1].title + ' first!', 'info'); UI.sfx('wrong'); return; } UI.sfx('click'); Main.openChapter(n); } } },
        h('div', { cls: 'num', text: done ? '✔' : n }), h('div', { cls: 'ic', text: unlocked ? c.icon : '🔒' }), h('h3', { text: c.title }), h('div', { cls: 'small mute', text: c.sub }), h('div', { cls: 'small', text: c.blurb })));
    })(n);
    hero.appendChild(h('div', { cls: 'tipbox', style: { position: 'relative', zIndex: 2 } }, h('div', { cls: 'mini', html: G.Sky.svg({ expr: next > 6 ? 'proud' : 'excited' }) }), h('p', { text: tipTxt })));
    hero.appendChild(grid);
    root.appendChild(hero);
    var free = ST.chapterDone(3);
    var freeTxt = free ? 'An endless trading desk. ' + (ST.chapterDone(4) ? 'Short selling unlocked. ' : 'Short selling unlocks after Mindset Mountain. ') + (ST.chapterDone(5) ? 'Options unlocked.' : 'Options unlock after the Observatory.') + ' Account: ' + fmt.usd(ST.d.cash, 0) + ' \u00B7 Day ' + (ST.d.day + 1) : 'Unlocks after Day Trade Docks (Chapter 3).';
    var left = h('div', {}, h('h3', { text: '\uD83D\uDCC8 Free Trade Mode' }), h('p', { cls: 'small mute', text: freeTxt }),
      h('div', { cls: 'small', text: 'Desk difficulty: ' + G.Skill.icons[G.Skill.effTier()] + ' ' + G.Skill.names[G.Skill.effTier()] + ' (' + p.tickers + ' tickers)' }));
    root.appendChild(h('div', { cls: 'card tint' }, h('div', { cls: 'row sp' }, left, h('button', { cls: 'btn pink lg' + (free ? '' : ' off'), text: 'Open the desk', on: { click: Main.free } }))));
    root.appendChild(h('p', { cls: 'small mute center', style: { marginTop: '14px' }, text: DISCLAIMER }));
    root.appendChild(h('div', { cls: 'center' }, h('button', { cls: 'btn ghost sm', text: '◀ Title screen', on: { click: Main.title } })));
  };

  // ---------- CHAPTER ----------
  Main.openChapter = function (n, start) {
    clear();
    music('story');
    var c = G.Chapters[n], root = h('div', { cls: 'screen' });
    app.appendChild(root);
    root.appendChild(h('div', { cls: 'topbar' }, h('button', { cls: 'btn ghost sm', text: '◀ Map', on: { click: function () { Main.map(); } } }), h('h2', { text: c.icon + ' Chapter ' + n + ': ' + c.title }), UI.tierChip()));
    var stage = h('div'); root.appendChild(stage);
    UI.steps(stage, c.steps(n), { start: start || 0, onFinish: function () { Main.completeChapter(n); } });
  };

  Main.completeChapter = function (n) {
    var first = !ST.chapterDone(n);
    ST.d.chapters[n] = { done: true, at: Date.now() };
    if (n === 1) ST.badge('lemon');
    var all = [1, 2, 3, 4, 5, 6].every(ST.chapterDone);
    if (all) ST.badge('scholar');
    var xp = first ? 60 : 10;
    ST.addXP(xp); ST.save();
    if (G.Leaderboard) G.Leaderboard.snap();
    var msgs = { 1: 'You know what a stock is!', 2: 'You can read the charts!', 3: 'Free Trade Mode is now open!', 4: 'Short selling is now unlocked on the desk!', 5: 'Options are now open on the desk!', 6: 'You are a Wall Street Wiz!' };
    UI.reward({
      title: G.Chapters[n].title + ' complete!', text: msgs[n], xp: xp, button: n === 6 ? 'See my title ▶' : 'Back to the map',
      onClose: function () { if (n === 6) Main.finale(); else Main.map(); }
    });
  };

  Main.finale = function () {
    clear();
    ST.d.finale = true; ST.badge('wiz'); ST.save();
    UI.confetti(300); UI.sfx('win'); music('title'); if (G.Music) G.Music.sting('victory');
    var st = ST.d.stats, root = h('div', { cls: 'screen center' });
    var fsc = h('div', { cls: 'sayscene', style: { marginTop: '10px' } }, h('div', { cls: 'sc-layer in', html: G.Scenes.render('finale') }), h('div', { cls: 'sc-cast side-l' }, h('div', { cls: 'sc-char sky on', html: G.Sky.svg({ expr: 'proud' }) }), h('div', { cls: 'sc-char pearl dim', html: G.Sky.pearl('happy') }), h('div', { cls: 'sc-char fomo dim', html: G.Sky.fomo('wise') })));
    root.appendChild(fsc);
    root.appendChild(h('h1', { text: '👑 Wall Street Wiz' }));
    root.appendChild(h('p', { cls: 'selectable', style: { maxWidth: '560px', margin: '0 auto 12px' }, text: 'Sky Blue earned the title! Fomo the Fox now keeps a journal, uses stops, and has started skipping hype. Grandma Pearl is very proud.' }));
    root.appendChild(h('div', { cls: 'row', style: { justifyContent: 'center', marginBottom: '12px' } },
      h('div', { cls: 'stat' }, h('b', { text: ST.d.xp }), h('span', { text: 'XP' })), h('div', { cls: 'stat' }, h('b', { text: st.trades }), h('span', { text: 'TRADES' })),
      h('div', { cls: 'stat' }, h('b', { text: Object.keys(ST.d.badges).length }), h('span', { text: 'BADGES' })), h('div', { cls: 'stat' }, h('b', { text: G.Skill.icons[G.Skill.tier()] + ' ' + G.Skill.name() }), h('span', { text: 'SKILL TIER' }))));
    root.appendChild(h('p', { cls: 'small mute', text: 'The adventure is not over: Free Trade Mode, replaying bosses, and the Challenge Up goals are waiting. Plan the trade, trade the plan!' }));
    root.appendChild(h('button', { cls: 'btn gold lg', text: 'Back to the city', on: { click: Main.map } }));
    app.appendChild(root);
  };

  // ---------- DESK ----------
  Main.runDesk = function (cfg, onLeave) {
    clear(); cfg.onLeave = onLeave;
    music(cfg.mode === 'boss' ? 'boss' : 'desk'); if (G.Music) G.Music.setIntensity(cfg.mode === 'boss' ? 0.5 : 0.1);
    var root = h('div'); app.appendChild(root);
    G.Desk.start(cfg, root);
  };
  Main.free = function () {
    if (!ST.chapterDone(3)) { UI.toast('Unlocks after Day Trade Docks!', 'info'); return; }
    Main.runDesk({ id: 'free', mode: 'free', title: 'Free Trade', persist: true, allowShort: ST.chapterDone(4), allowOptions: ST.chapterDone(5), onLeave: Main.map }, Main.map);
  };

  // ---------- DICTIONARY ----------
  Main.glossary = function () {
    clear(); music('map');
    var root = h('div', { cls: 'screen' }); app.appendChild(root);
    var keys = Object.keys(G.GLOSSARY).sort(function (a, b) { return G.GLOSSARY[a].word.localeCompare(G.GLOSSARY[b].word); }), got = keys.filter(function (k) { return ST.d.words[k]; }).length;
    root.appendChild(h('div', { cls: 'topbar' }, h('button', { cls: 'btn ghost sm', text: '◀ Map', on: { click: Main.map } }), h('h2', { text: '📖 Sky\'s Dictionary' }), h('span', { cls: 'pill', text: got + ' / ' + keys.length + ' words' })));
    var q = h('input', { type: 'text', placeholder: 'Search words...', 'aria-label': 'Search' }), list = h('div');
    function draw() { var t = q.value.toLowerCase(); list.innerHTML = ''; keys.forEach(function (k) { var g = G.GLOSSARY[k], has = ST.d.words[k]; if (t && g.word.toLowerCase().indexOf(t) < 0) return; list.appendChild(h('div', { cls: 'gl-item selectable' + (has ? '' : ' lock') }, h('b', { text: has ? g.word : '🔒 ???' }), h('div', { text: has ? g.def : 'Keep learning to unlock this word.' }))); }); }
    q.addEventListener('input', draw); root.appendChild(q); root.appendChild(list); draw();
  };

  // ---------- JOURNAL ----------
  Main.journal = function () {
    clear(); music('map');
    var root = h('div', { cls: 'screen' }); app.appendChild(root);
    var tr = ST.d.trades, wins = tr.filter(function (t) { return t.pnl > 0; }).length, avg = tr.length ? tr.reduce(function (a, t) { return a + t.score; }, 0) / tr.length : 0, pnl = tr.reduce(function (a, t) { return a + t.pnl; }, 0);
    root.appendChild(h('div', { cls: 'topbar' }, h('button', { cls: 'btn ghost sm', text: '◀ Map', on: { click: Main.map } }), h('h2', { text: '📓 Trading Journal' })));
    root.appendChild(h('div', { cls: 'row' }, h('div', { cls: 'stat' }, h('b', { text: tr.length }), h('span', { text: 'TRADES' })), h('div', { cls: 'stat' }, h('b', { text: tr.length ? Math.round(wins / tr.length * 100) + '%' : '-' }), h('span', { text: 'WIN RATE' })),
      h('div', { cls: 'stat' }, h('b', { text: tr.length ? Math.round(avg) : '-' }), h('span', { text: 'AVG PROCESS SCORE' })), h('div', { cls: 'stat' }, h('b', { cls: fmt.cls(pnl), text: fmt.sgn(pnl, 0) }), h('span', { text: 'TOTAL P&L' }))));
    root.appendChild(h('div', { cls: 'callout blue selectable', text: 'A great journal tracks process, not just profit. Win rate matters less than following your rules. Tap a trade to add what you felt and learned.' }));
    if (!tr.length) root.appendChild(h('p', { cls: 'mute', text: 'No trades yet. Open the trading desk after Chapter 3!' }));
    tr.slice().reverse().forEach(function (t) {
      var idx = tr.indexOf(t);
      root.appendChild(h('div', { cls: 'card', style: { margin: '8px 0', padding: '12px' } }, h('div', { cls: 'row sp' }, h('div', { cls: 'row' }, h('span', { cls: 'grade ' + t.letter, text: t.letter }), h('b', { text: (t.side === 1 ? '▲ ' : '▼ ') + t.sym }), h('span', { cls: 'tag', text: t.why })), h('b', { cls: fmt.cls(t.pnl), text: fmt.sgn(t.pnl) })),
        h('div', { cls: 'small selectable', text: t.note }), t.usernote ? h('div', { cls: 'callout selectable', text: '✍ ' + t.usernote }) : null,
        h('button', { cls: 'btn sm ghost', style: { marginTop: '6px' }, text: t.usernote ? 'Edit note' : 'Add note', on: { click: function () { G.Desk.journalNote(idx); setTimeout(function () { }, 0); } } })));
    });
  };

  // ---------- LEADERBOARD ----------
  Main.leaderboard = function () {
    clear(); music('map');
    var root = h('div', { cls: 'screen' }); app.appendChild(root);
    G.Leaderboard.screen(root, Main.map);
  };

  // ---------- CLOSET + BADGES ----------
  Main.wardrobe = function () {
    clear(); music('map');
    var root = h('div', { cls: 'screen' }); app.appendChild(root);
    root.appendChild(h('div', { cls: 'topbar' }, h('button', { cls: 'btn ghost sm', text: '◀ Map', on: { click: Main.map } }), h('h2', { text: '👗 Sky\'s Closet & Badges' }), h('span', { cls: 'pill gold', id: 'coins', text: '🪙 ' + ST.d.coins })));
    var prev = h('div', { style: { background: 'linear-gradient(180deg,#d9eeff,#fff)', borderRadius: '22px', padding: '10px', border: '3px solid #fff' } });
    var grid = h('div', { cls: 'outfit-grid' });
    var wr = h('div', { cls: 'wardrobe' }, prev, grid);
    function draw() {
      prev.innerHTML = G.Sky.svg({ expr: 'happy', view: 'full' });
      grid.innerHTML = '';
      Object.keys(G.OUTFITS).forEach(function (id) {
        var o = G.OUTFITS[id], own = ST.owns(id), on = ST.d.outfits.equip[o.slot] === id;
        grid.appendChild(h('div', { cls: 'badge-tile' }, h('div', { cls: 'em', text: o.icon }), h('b', { text: o.name }),
          h('button', { cls: 'btn sm ' + (own ? (on ? 'gold' : 'ghost') : (ST.d.coins >= o.cost ? 'pink' : 'off')), style: { marginTop: '6px' }, text: own ? (on ? 'Wearing ✔' : 'Wear') : '🪙 ' + o.cost, on: { click: function () {
            if (own) ST.equip(id, !on); else if (ST.buy(id)) { UI.sfx('cha'); UI.toast('New style unlocked!', 'good'); } else return;
            document.getElementById('coins').textContent = '🪙 ' + ST.d.coins; draw();
          } } })));
      });
    }
    root.appendChild(wr); draw();
    root.appendChild(h('h2', { text: '🏅 Badges', style: { marginTop: '18px' } }));
    var bg = h('div', { cls: 'badge-grid' });
    Object.keys(G.BADGES).forEach(function (k) { var b = G.BADGES[k], has = ST.d.badges[k]; bg.appendChild(h('div', { cls: 'badge-tile' + (has ? '' : ' lock') }, h('div', { cls: 'em', text: b[1] }), h('b', { text: b[0] }), h('div', { cls: 'small mute', text: b[2] }))); });
    root.appendChild(bg);
    root.appendChild(h('p', { cls: 'small mute', text: 'Earn XP coins by learning and trading well, then spend them on style. Hint: Gold sneakers and the trader jacket are worth saving for!' }));
  };

  // ---------- SETTINGS + PARENT VIEW ----------
  Main.settings = function () {
    clear(); if (!G.Music || G.Music.current() !== 'title') music('map');
    var root = h('div', { cls: 'screen wide' }); app.appendChild(root);
    var s = ST.d.settings;
    root.appendChild(h('div', { cls: 'topbar' }, h('button', { cls: 'btn ghost sm', text: '◀ Back', on: { click: function () { Main.map(); } } }), h('h2', { text: '⚙️ Settings' })));
    var c = h('div', { cls: 'card col' });
    var mute = h('button', { cls: 'btn ' + (s.mute ? 'ghost' : 'pink'), text: s.mute ? '🔇 Sound off' : '🔊 Sound on', on: { click: function () { s.mute = !s.mute; ST.save(); mute.className = 'btn ' + (s.mute ? 'ghost' : 'pink'); mute.textContent = s.mute ? '🔇 Sound off' : '🔊 Sound on'; if (!s.mute) UI.sfx('cha'); } } });
    var rm = h('button', { cls: 'btn ' + (s.reduceMotion ? 'pink' : 'ghost'), text: s.reduceMotion ? 'Reduced motion: ON' : 'Reduced motion: OFF', on: { click: function () { s.reduceMotion = !s.reduceMotion; ST.save(); document.body.classList.toggle('reduce', s.reduceMotion); rm.className = 'btn ' + (s.reduceMotion ? 'pink' : 'ghost'); rm.textContent = s.reduceMotion ? 'Reduced motion: ON' : 'Reduced motion: OFF'; } } });
    var sp = h('select', { 'aria-label': 'Default market speed' }, [0.5, 1, 2, 4].map(function (v) { return h('option', { value: v, text: v + 'x', selected: v === s.speed }); }));
    sp.addEventListener('change', function () { s.speed = parseFloat(sp.value); ST.save(); });
    var mus = h('button', { cls: 'btn ' + (G.Music.isOn() ? 'pink' : 'ghost'), text: G.Music.isOn() ? '\uD83C\uDFB5 Music on' : '\uD83C\uDFB5 Music off', on: { click: function () { var on = !G.Music.isOn(); G.Music.setOn(on); mus.className = 'btn ' + (on ? 'pink' : 'ghost'); mus.textContent = on ? '\uD83C\uDFB5 Music on' : '\uD83C\uDFB5 Music off'; } } });
    var mv = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(G.Music.getVolume()), 'aria-label': 'Music volume', style: { width: '100%' } });
    mv.addEventListener('input', function () { G.Music.setVolume(parseFloat(mv.value)); });
    c.appendChild(h('div', { cls: 'row' }, mute, mus, rm)); c.appendChild(h('label', { text: 'Music volume' })); c.appendChild(mv); c.appendChild(h('label', { text: 'Default market speed on the trading desk (one day is about 3 minutes at 1x)' })); c.appendChild(sp);
    c.appendChild(h('div', { cls: 'row' },
      h('button', { cls: 'btn ghost', text: 'Reset trading portfolio', on: { click: function () { UI.modal({ title: 'Reset portfolio?', html: '<p>Your cash goes back to $10,000 and option positions are cleared. Your XP, badges and progress stay.</p>', actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Reset', cls: 'red', onClick: function () { ST.resetPortfolio(); UI.toast('Portfolio reset to $10,000', 'good'); } }] }); } } }),
      h('button', { cls: 'btn red', text: 'Reset ALL progress', on: { click: function () { UI.modal({ title: 'Erase everything?', html: '<p>This deletes ALL XP, badges, chapters, journal and skill history. It cannot be undone.</p>', actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Erase all', cls: 'red', onClick: function () { ST.resetAll(); document.body.classList.remove('reduce'); Main.title(); } }] }); } } })));
    root.appendChild(c);
    var tiers = h('div', { cls: 'card', style: { marginTop: '12px' } }, h('h3', { text: 'Skill tier: ' + G.Skill.icons[G.Skill.tier()] + ' ' + G.Skill.name() }), h('p', { cls: 'small mute selectable', text: 'The game adapts quiz difficulty, market speed, volatility, spreads, news frequency, ticker count, coaching and boss targets to how you play.' }), UI.tierChip());
    root.appendChild(tiers);
    root.appendChild(h('div', { cls: 'card', style: { marginTop: '12px' } }, h('h3', { text: 'Disclaimer' }), h('p', { cls: 'selectable', text: DISCLAIMER })));
    // parent gate
    var gate = h('div', { cls: 'card', style: { marginTop: '12px' } }), bar = h('div', { cls: 'bar' }, h('i', { style: { width: '0%' } })), timer = null, t0 = 0;
    var btn = h('button', { cls: 'btn navy', text: '🔒 Parent view: press and hold for 3 seconds' });
    function stopHold() { clearInterval(timer); timer = null; bar.firstChild.style.width = '0%'; }
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); t0 = Date.now(); clearInterval(timer); timer = setInterval(function () { var p = (Date.now() - t0) / 3000; bar.firstChild.style.width = Math.min(100, p * 100) + '%'; if (p >= 1) { stopHold(); parentView(); } }, 50); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { btn.addEventListener(ev, stopHold); });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    gate.appendChild(h('h3', { text: 'For grown-ups' })); gate.appendChild(h('p', { cls: 'small mute', text: 'Accuracy by topic, tier history and weak spots.' })); gate.appendChild(btn); gate.appendChild(bar);
    root.appendChild(gate);
    var pv = h('div'); root.appendChild(pv);
    function parentView() {
      pv.innerHTML = '';
      var sk = ST.d.skill, topics = G.Skill.topicStats().sort(function (a, b) { return a.acc - b.acc; }), acc = G.Skill.accuracy();
      var box = h('div', { cls: 'card', style: { marginTop: '12px', borderColor: 'var(--sky)' } }, h('h3', { text: '👪 Parent view' }));
      box.appendChild(h('div', { cls: 'row' }, h('div', { cls: 'stat' }, h('b', { text: G.Skill.icons[sk.tier] + ' ' + G.Skill.names[sk.tier] }), h('span', { text: 'CURRENT TIER' })), h('div', { cls: 'stat' }, h('b', { text: acc === null ? '-' : Math.round(acc * 100) + '%' }), h('span', { text: 'RECENT QUIZ ACCURACY' })),
        h('div', { cls: 'stat' }, h('b', { text: sk.grades.length ? Math.round(sk.grades.reduce(function (a, b) { return a + b; }, 0) / sk.grades.length) : '-' }), h('span', { text: 'AVG TRADE PROCESS SCORE' })), h('div', { cls: 'stat' }, h('b', { text: sk.hints }), h('span', { text: 'HINTS USED' })), h('div', { cls: 'stat' }, h('b', { text: sk.challenges }), h('span', { text: 'CHALLENGES DONE' }))));
      box.appendChild(h('h4', { text: 'Accuracy by topic' }));
      if (!topics.length) box.appendChild(h('p', { cls: 'mute', text: 'No quiz data yet.' }));
      else { var tb = h('table', { cls: 'tbl' }, h('tr', {}, h('th', { text: 'Topic' }), h('th', { text: 'Right / asked' }), h('th', { text: 'Accuracy' }))); topics.forEach(function (t) { tb.appendChild(h('tr', {}, h('td', { text: t.topic }), h('td', { text: t.c + ' / ' + t.n }), h('td', { text: Math.round(t.acc * 100) + '%', cls: t.acc < 0.6 ? 'down' : 'up' }))); }); box.appendChild(tb); }
      var weak = topics.filter(function (t) { return t.n >= 2 && t.acc < 0.6; });
      box.appendChild(h('h4', { text: 'Weak spots' }));
      box.appendChild(h('p', { cls: 'selectable', text: weak.length ? weak.map(function (t) { return t.topic; }).join(', ') + '. A good idea: replay those chapters\' lessons together.' : 'None flagged yet. Nice!' }));
      box.appendChild(h('h4', { text: 'Tier history' }));
      sk.history.forEach(function (e) { box.appendChild(h('div', { cls: 'small', text: new Date(e.at).toLocaleDateString() + ': ' + G.Skill.icons[e.tier] + ' ' + G.Skill.names[e.tier] })); });
      box.appendChild(h('h4', { text: 'Mini-game results (recent)' }));
      box.appendChild(h('p', { cls: 'small selectable', text: sk.mini.length ? sk.mini.slice(-10).map(function (m) { return m.id + ' ' + Math.round(m.s * 100) + '%'; }).join(' · ') : 'None yet.' }));
      box.appendChild(h('p', { cls: 'small mute selectable', text: 'Reminder: this is a pretend-money learning game. It is not investment advice.' }));
      pv.appendChild(box);
    }
  };

  // ---------- init ----------
  function boot() {
    app = document.getElementById('app');
    ST.load();
    if (ST.d.settings.reduceMotion) document.body.classList.add('reduce');
    UI.guards();
    Main.title();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
