/* UI helpers: DOM, dialogs, modals, toasts, confetti, sounds, step runner, quiz */
(function () {
  'use strict';
  var G = window.Game;
  var UI = G.UI = {};

  function h(tag, a) {
    var el = document.createElement(tag), i, k;
    a = a || {};
    for (k in a) {
      var v = a[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'cls') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style' && typeof v === 'object') { for (var s in v) el.style[s] = v[s]; }
      else if (k === 'on') { for (var ev in v) el.addEventListener(ev, v[ev]); }
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { add(el, x); });
    else if (typeof c === 'string' || typeof c === 'number') el.appendChild(document.createTextNode(c));
    else el.appendChild(c);
  }
  G.h = h; UI.h = h;
  G.$ = function (s, r) { return (r || document).querySelector(s); };

  var fmt = UI.fmt = {
    usd: function (n, d) { d = d === undefined ? 2 : d; var s = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); return (n < 0 ? '-$' : '$') + s; },
    sgn: function (n, d) { d = d === undefined ? 2 : d; return (n >= 0 ? '+' : '-') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); },
    pct: function (n, d) { d = d === undefined ? 1 : d; return (n >= 0 ? '+' : '') + (n * 100).toFixed(d) + '%'; },
    arrow: function (n) { return n > 0 ? '▲' : n < 0 ? '▼' : '▬'; },
    cls: function (n) { return n > 0 ? 'up' : n < 0 ? 'down' : ''; }
  };
  G.fmt = fmt;
  UI.reduced = function () {
    return (G.State && G.State.d.settings.reduceMotion) || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  UI.rand = function (a, b) { return a + Math.random() * (b - a); };
  UI.shuffle = function (arr) { var a = arr.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

  // ---------- Sound (WebAudio synth) ----------
  var actx = null;
  function ac() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = false; } }
    if (actx && actx.state === 'suspended') { try { actx.resume(); } catch (e) { /* ignore */ } }
    return actx;
  }
  UI.audio = ac; // shared AudioContext (music.js reuses it)
  function tone(f, t0, dur, type, vol, f2) {
    var c = ac(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  // filtered noise burst (drums, register drawer, shimmer)
  var noiseBuf = null;
  function noise(t0, dur, vol, freq, type) {
    var c = ac(); if (!c) return;
    if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0;
    src.buffer = noiseBuf; f.type = type || 'bandpass'; f.frequency.value = freq || 3000; f.Q.value = 0.9;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(c.destination); src.start(t); src.stop(t + dur + 0.05);
  }
  function coin(t0, v) { tone(1976, t0, 0.07, 'square', 0.05 * (v || 1)); tone(2637, t0 + 0.06, 0.28, 'triangle', 0.07 * (v || 1)); }
  function chime(t0, f, v) { tone(f, t0, 0.5, 'sine', 0.09 * (v || 1)); tone(f * 2.01, t0, 0.35, 'sine', 0.03 * (v || 1)); }
  UI.sfx = function (name) {
    if (G.State.d.settings.mute) return;
    if (G.Music) G.Music.duck();
    try {
      switch (name) {
        case 'blip': tone(660, 0, .08, 'square', .06); break;
        case 'click': tone(440, 0, .05, 'triangle', .08); break;
        case 'cha': tone(1320, 0, .09, 'square', .09); tone(1760, .09, .22, 'square', .09); tone(2640, .2, .3, 'triangle', .07); break;
        case 'whoosh': tone(900, 0, .3, 'sawtooth', .05, 120); break;
        case 'win': tone(523, 0, .12, 'triangle', .12); tone(659, .1, .12, 'triangle', .12); tone(784, .2, .12, 'triangle', .12); tone(1047, .3, .3, 'triangle', .12); break;
        case 'lose': tone(330, 0, .18, 'sawtooth', .07, 200); tone(220, .15, .3, 'sawtooth', .07, 120); break;
        case 'right': tone(784, 0, .1, 'triangle', .1); tone(1175, .09, .18, 'triangle', .1); break;
        case 'wrong': tone(240, 0, .22, 'square', .06, 160); break;
        // ---- trading desk ----
        case 'buy': tone(392, 0, .06, 'triangle', .1); tone(587, .06, .1, 'triangle', .1); noise(0, .05, .05, 1800); coin(.12, .8); break;
        case 'short': tone(587, 0, .06, 'triangle', .1); tone(392, .06, .12, 'triangle', .1); noise(0, .05, .05, 1200); break;
        case 'order': tone(880, 0, .04, 'sine', .07); tone(660, .12, .05, 'sine', .06); break; // limit order waiting: tick-tock
        case 'fill': chime(0, 1319, .9); coin(.08, .7); break; // limit order filled
        case 'option': tone(700, 0, .25, 'sine', .05, 1800); noise(0, .3, .03, 6000, 'highpass'); chime(.18, 1568, .8); chime(.26, 2093, .6); break;
        case 'profit': coin(0); coin(.11, .8); break;
        case 'target': noise(0, .08, .09, 900); tone(160, 0, .08, 'square', .05); chime(.08, 2093); chime(.08, 2637, .7); coin(.22); coin(.32, .8); coin(.42, .6); break; // cha-ching register
        case 'bigwin': [0, .07, .14, .21, .28, .35, .42, .5].forEach(function (d, k) { coin(d, 1 - k * .08); }); chime(.55, 1568); chime(.62, 2093); break;
        case 'stop': tone(220, 0, .12, 'sine', .14, 140); noise(0, .09, .06, 500, 'lowpass'); tone(523, .1, .16, 'triangle', .07); break; // shield thunk: the stop protected you
        case 'loss': tone(392, 0, .16, 'triangle', .07, 330); tone(311, .15, .26, 'triangle', .07, 262); break; // gentle, not punishing
        case 'expire': tone(600, 0, .4, 'sine', .05, 150); noise(0, .35, .02, 2500); break; // fizzle
        case 'bell': [0, .32, .64].forEach(function (d) { chime(d, 1175, 1.1); tone(1175 * 2.76, d, .25, 'sine', .015); }); break; // opening/closing bell
        case 'gradeA': chime(0, 1760, .7); chime(.09, 2349, .6); noise(.05, .3, .02, 8000, 'highpass'); break;
        // ---- rewards ----
        case 'badge': [523, 659, 784, 1047, 1319].forEach(function (f, k) { chime(k * .07, f, .9); }); noise(.3, .6, .025, 9000, 'highpass'); tone(2093, .42, .6, 'sine', .05); break;
        case 'levelup': [392, 494, 587, 784].forEach(function (f, k) { tone(f, k * .08, .1, 'square', .06); }); tone(988, .32, .4, 'triangle', .1); chime(.34, 1976, .6); break;
        default: tone(500, 0, .06, 'sine', .06);
      }
    } catch (e) { /* audio blocked */ }
  };

  // ---------- Confetti ----------
  var cfRunning = false;
  UI.confetti = function (n) {
    if (UI.reduced()) return;
    var cv = document.getElementById('confetti'); if (!cv) return;
    var ctx = cv.getContext('2d'), W = cv.width = window.innerWidth, H = cv.height = window.innerHeight;
    var cols = ['#5BB8FF', '#FF7AA2', '#FFC94A', '#2EC27E', '#fff', '#a77bff'], ps = [], i;
    for (i = 0; i < (n || 140); i++) ps.push({ x: Math.random() * W, y: -20 - Math.random() * H * .4, vx: (Math.random() - .5) * 4, vy: 2 + Math.random() * 4, r: 4 + Math.random() * 6, c: cols[i % cols.length], a: Math.random() * 6, va: (Math.random() - .5) * .3 });
    var t0 = performance.now();
    if (cfRunning) return; cfRunning = true;
    (function frame(t) {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += .05; p.a += p.va; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); });
      if (t - t0 < 3200) requestAnimationFrame(frame); else { ctx.clearRect(0, 0, W, H); cfRunning = false; }
    })(t0);
  };

  // ---------- Toasts & floating XP ----------
  UI.toast = function (msg, kind, ms) {
    var box = document.getElementById('layer-toast'); if (!box) return;
    var t = h('div', { cls: 'toast ' + (kind || ''), text: msg });
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms || 3200);
  };
  UI.floatXP = function (n, why) {
    var e = h('div', { cls: 'floatxp', text: '+' + n + ' XP' + (why ? ' ' : '') });
    document.body.appendChild(e); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 1500);
  };

  // ---------- Modal ----------
  UI.modal = function (o) {
    var layer = document.getElementById('layer-modal');
    var body = h('div', {});
    if (o.html) body.innerHTML = o.html;
    if (o.node) body.appendChild(o.node);
    var acts = h('div', { cls: 'actions' });
    var bg = h('div', { cls: 'modal-bg' });
    var box = h('div', { cls: 'modal' + (o.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true' }, o.title ? h('h2', { text: o.title }) : null, body, acts);
    bg.appendChild(box);
    var api = {
      el: box, body: body,
      close: function () { if (bg.parentNode) bg.parentNode.removeChild(bg); if (o.onClose) o.onClose(); }
    };
    (o.actions || [{ label: 'OK' }]).forEach(function (a) {
      acts.appendChild(h('button', { cls: 'btn ' + (a.cls || ''), text: a.label, on: { click: function () { UI.sfx('click'); if (a.onClick) a.onClick(api); if (!a.keep) api.close(); } } }));
    });
    if (o.dismiss !== false) bg.addEventListener('click', function (e) { if (e.target === bg) api.close(); });
    layer.appendChild(bg);
    return api;
  };
  UI.closeModals = function () { var l = document.getElementById('layer-modal'); if (l) l.innerHTML = ''; };

  // ---------- Characters ----------
  UI.portrait = function (who, expr) {
    if (who === 'pearl') return G.Sky.pearl(expr);
    if (who === 'fomo') return G.Sky.fomo(expr);
    return G.Sky.svg({ expr: expr || 'happy', view: 'bust' });
  };
  UI.names = { sky: 'Sky Blue', pearl: 'Grandma Pearl', fomo: 'Fomo the Fox', narr: '' };

  UI.say = function (root, lines, onDone, o) {
    o = o || {};
    var i = 0, timer = null, full = '', fadeT = null;
    var Sc = G.Scenes, norm = lines.map(function (L) { return typeof L === 'string' ? { who: 'sky', text: L } : L; });
    var hasScene = !!(Sc && (o.scene || norm.some(function (L) { return L.scene; })));
    var port = h('div', { cls: 'portrait' }), who = h('div', { cls: 'who' }), txt = h('div', { cls: 'txt selectable' });
    var btn = h('button', { cls: 'btn pink', text: 'Next ▶' });
    var back = h('button', { cls: 'btn ghost sm', text: '◀' });
    var wrap = h('div', { cls: 'dialog' + (hasScene ? ' noport' : '') }, hasScene ? null : port, h('div', { cls: 'bubble' }, who, txt, h('div', { cls: 'next' }, back, btn)));
    var panel = null, castEl = null, curScene = null, chars = {}, order = [];
    if (hasScene) {
      panel = h('div', { cls: 'sayscene' });
      castEl = h('div', { cls: 'sc-cast' });
      panel.appendChild(castEl);
      root.appendChild(panel);
      norm.forEach(function (L) { var w = L.who || 'sky'; if (w !== 'narr' && order.indexOf(w) < 0) order.push(w); });
    }
    root.appendChild(wrap);
    function setScene(name) {
      if (!hasScene || !name || name === curScene) return;
      var first = curScene === null, layer = h('div', { cls: 'sc-layer' + (first ? ' in' : ''), html: Sc.render(name) }), olds = panel.querySelectorAll('.sc-layer');
      panel.insertBefore(layer, castEl);
      curScene = name;
      if (G.Music) G.Music.scene(name);
      var side = (Sc.meta[name] && Sc.meta[name].cast) || 'c';
      castEl.className = 'sc-cast side-' + side;
      if (!first) {
        void layer.offsetWidth; layer.classList.add('in');
        clearTimeout(fadeT);
        fadeT = setTimeout(function () { Array.prototype.forEach.call(olds, function (n) { if (n.parentNode) n.parentNode.removeChild(n); }); }, 700);
      }
    }
    function updateCast(idx) {
      var L = norm[idx], w = L.who || 'sky', seen = {}, k;
      for (k = 0; k <= idx; k++) { var ww = norm[k].who || 'sky'; if (ww !== 'narr') seen[ww] = norm[k]; }
      order.forEach(function (c) {
        var el = chars[c];
        if (!seen[c]) { if (el) { el.className = 'sc-char ' + c + ' gone'; } return; }
        var isNew = !el;
        if (!el) { el = chars[c] = h('div', { cls: 'sc-char ' + c }); el._expr = null; castEl.appendChild(el); }
        var expr = (c === w) ? L.expr : (el._expr || seen[c].expr);
        if (el._expr !== expr || !el.firstChild) { el.innerHTML = UI.portrait(c, expr); el._expr = expr; }
        var state = w === 'narr' ? 'idle' : (c === w ? 'on' : 'dim');
        var cls = 'sc-char ' + c + ' ' + state + (isNew || el.classList.contains('gone') ? ' enter' : '');
        var was = el._state; el.className = cls; el._state = state;
        if (c === w && was !== 'on' || (c === w && el._line !== idx)) { el.classList.remove('talk'); void el.offsetWidth; el.classList.add('talk'); }
        if (c === w) el._line = idx;
      });
    }
    function show() {
      var L = norm[i];
      var w = L.who || 'sky';
      if (hasScene) { var sn = o.scene, q; for (q = 0; q <= i; q++) if (norm[q].scene) sn = norm[q].scene; setScene(sn || 'intro'); updateCast(i); }
      else { port.className = 'portrait ' + w; port.innerHTML = UI.portrait(w, L.expr); }
      who.textContent = UI.names[w] || '';
      who.style.display = (hasScene && !who.textContent) ? 'none' : '';
      full = L.text; txt.textContent = '';
      btn.textContent = i === lines.length - 1 ? (o.last || 'Continue ▶') : 'Next ▶';
      back.style.visibility = i === 0 ? 'hidden' : 'visible';
      clearInterval(timer);
      if (UI.reduced()) { txt.textContent = full; return; }
      var n = 0; txt.textContent = '';
      timer = setInterval(function () { n += 2; txt.textContent = full.slice(0, n); if (n >= full.length) clearInterval(timer); }, 18);
    }
    btn.addEventListener('click', function () {
      if (txt.textContent.length < full.length) { clearInterval(timer); txt.textContent = full; return; }
      UI.sfx('blip');
      if (i < lines.length - 1) { i++; show(); } else { clearInterval(timer); if (onDone) onDone(); }
    });
    back.addEventListener('click', function () { if (i > 0) { i--; show(); } });
    show();
    return { destroy: function () { clearInterval(timer); clearTimeout(fadeT); } };
  };

  UI.tip = function (who, expr, text) {
    return h('div', { cls: 'tipbox' }, h('div', { cls: 'mini ' + who, html: UI.portrait(who, expr) }), h('p', { cls: 'selectable', text: text }));
  };

  UI.word = function (key, label) {
    var g = G.GLOSSARY[key];
    return h('span', {
      cls: 'word', tabindex: '0', role: 'button', text: label || (g ? g.word : key), on: {
        click: function () { G.State.learn([key]); UI.modal({ title: g.word, html: '<p class="selectable">' + g.def + '</p>', actions: [{ label: 'Got it', cls: 'pink' }] }); }
      }
    });
  };

  // ---------- Tier visuals ----------
  UI.tierChip = function (onclick) {
    var t = G.Skill.tier();
    return h('div', { cls: 'tierchip', role: 'button', tabindex: '0', title: 'Your skill tier', on: { click: onclick || function () { UI.tierInfo(); } } },
      h('span', { text: G.Skill.icons[t] + ' ' + G.Skill.name() }), t < 3 ? h('div', { cls: 'bar' }, h('i', { style: { width: Math.round(G.Skill.progress() * 100) + '%' } })) : h('span', { text: '★' }));
  };
  UI.tierInfo = function () {
    var t = G.Skill.tier(), acc = G.Skill.accuracy();
    UI.modal({
      title: G.Skill.icons[t] + ' Skill Tier: ' + G.Skill.name(),
      html: '<p class="selectable">The game watches how you do on quizzes, mini-games and trade grades, then adjusts. Higher tiers mean tougher questions, faster markets and less hand-holding. Hints and flubs do not hurt you much, they just keep things comfortable.</p>' +
        '<div class="row"><div class="stat"><b>' + (acc === null ? '-' : Math.round(acc * 100) + '%') + '</b><span>RECENT QUIZ ACCURACY</span></div><div class="stat"><b>' + Math.round(G.Skill.composite()) + '</b><span>SKILL SCORE</span></div></div>' +
        '<p class="small mute">Tiers: Beginner → Explorer → Challenger → Pro</p>',
      actions: [{ label: 'Nice', cls: 'pink' }]
    });
  };
  UI.tierUp = function (t) {
    UI.sfx('win'); UI.confetti(220); if (G.Music) G.Music.sting('victory');
    var node = h('div', { cls: 'tierup' }, h('div', { style: { width: '170px', margin: '0 auto' }, html: G.Sky.svg({ expr: 'proud' }) }), h('div', { cls: 'big', text: G.Skill.icons[t] }),
      h('h2', { text: 'Tier up: ' + G.Skill.names[t] + '!' }),
      h('p', { text: 'You have been playing like a real pro. The game just got a little tougher, with faster markets and sneakier questions, because you are ready.' }));
    setTimeout(function () { UI.modal({ node: node, actions: [{ label: 'Bring it on!', cls: 'pink' }] }); }, 500);
  };

  // ---------- Quiz ----------
  UI.quiz = function (root, o) {
    var bank = (G.Bank && G.Bank[o.chapter]) || [];
    var count = o.count || 5, p = G.Skill.params(), mix = p.mix;
    var used = {}, qs = [], asked = 0, correct = 0, lastMiss = null, box = h('div', { cls: 'w-box' });
    root.appendChild(box);
    function pick() {
      var diff;
      if (lastMiss) diff = 'easy'; else { var r = Math.random(); diff = r < mix[0] ? 'easy' : r < mix[0] + mix[1] ? 'medium' : 'hard'; }
      var pool = bank.filter(function (q) { return !used[q.id] && q.d === diff && (!lastMiss || q.topic === lastMiss); });
      if (!pool.length) pool = bank.filter(function (q) { return !used[q.id] && q.d === diff; });
      if (!pool.length) pool = bank.filter(function (q) { return !used[q.id]; });
      lastMiss = null;
      if (!pool.length) return null;
      var q = pool[Math.floor(Math.random() * pool.length)]; used[q.id] = 1; return q;
    }
    function next() {
      box.innerHTML = '';
      if (asked >= count) return finish();
      var q = pick(); if (!q) return finish();
      asked++;
      var order = UI.shuffle(q.o.map(function (t, i) { return { t: t, i: i }; }));
      box.appendChild(h('div', { cls: 'row sp' }, h('b', { text: 'Question ' + asked + ' of ' + count }), h('span', { cls: 'tag ' + q.d, text: q.d })));
      box.appendChild(h('h3', { cls: 'selectable', text: q.q }));
      var fb = h('div');
      order.forEach(function (op) {
        var b = h('button', { cls: 'qopt', text: op.t });
        b.addEventListener('click', function () {
          var ok = op.i === q.a;
          Array.prototype.forEach.call(box.querySelectorAll('.qopt'), function (x) { x.disabled = true; });
          b.classList.add(ok ? 'right' : 'wrong');
          if (!ok) Array.prototype.forEach.call(box.querySelectorAll('.qopt'), function (x) { if (x.textContent === q.o[q.a]) x.classList.add('right'); });
          G.Skill.quizAnswer(q.topic || ('ch' + o.chapter), ok, q.d);
          UI.sfx(ok ? 'right' : 'wrong');
          if (ok) correct++; else lastMiss = q.topic;
          fb.appendChild(h('div', { cls: 'explain selectable' }, h('b', { text: ok ? 'Yes! ' : 'Not quite. ' }), q.why,
            (!ok ? h('div', { cls: 'small mute', text: 'No stress, mistakes are how traders learn. Here comes an easier one on the same idea.' }) : null)));
          fb.appendChild(h('div', { cls: 'row', style: { justifyContent: 'flex-end', marginTop: '10px' } }, h('button', { cls: 'btn pink', text: asked >= count ? 'See results' : 'Next ▶', on: { click: next } })));
        });
        box.appendChild(b);
      });
      box.appendChild(fb);
    }
    function finish() {
      var pass = correct / Math.max(1, asked) >= 0.6;
      box.innerHTML = '';
      box.appendChild(h('div', { cls: 'center' },
        h('div', { style: { width: '150px', margin: '0 auto' }, html: G.Sky.svg({ expr: pass ? 'excited' : 'thinking' }) }),
        h('h2', { text: correct + ' / ' + asked + (pass ? ' — Quiz passed!' : ' — Almost!') }),
        h('p', { text: pass ? 'Plan the trade, trade the plan. Nice work!' : 'You need 3 right to pass. No pressure, let us try a fresh set with some warm-up questions.' }),
        h('button', { cls: 'btn ' + (pass ? 'green' : 'pink'), text: pass ? 'Continue ▶' : 'Try again', on: { click: function () { if (pass) o.onDone(correct, asked, true); else { used = {}; asked = 0; correct = 0; lastMiss = 'x'; lastMiss = null; next(); } } } })));
      if (pass) { UI.sfx('win'); UI.confetti(80); if (G.Music) G.Music.sting('victory'); } else UI.sfx('lose');
      if (o.onResult) o.onResult(correct, asked, pass);
    }
    next();
  };

  // ---------- Step runner ----------
  UI.steps = function (root, steps, o) {
    o = o || {};
    var i = o.start || 0, cleanup = null, finished = {};
    var dots = h('div', { cls: 'dots' }), stage = h('div', { cls: 'stage' }), nav = h('div', { cls: 'stepnav' });
    var backBtn = h('button', { cls: 'btn ghost', text: '◀ Back', on: { click: function () { go(i - 1); } } });
    var nextBtn = h('button', { cls: 'btn pink', text: 'Next ▶', on: { click: function () { advance(); } } });
    nav.appendChild(backBtn); nav.appendChild(nextBtn);
    root.innerHTML = '';
    root.appendChild(h('div', { cls: 'stepwrap' }, dots, stage, nav));
    function advance() { UI.sfx('click'); if (i >= steps.length - 1) { if (cleanup) cleanup(); if (o.onFinish) o.onFinish(); } else go(i + 1); }
    function go(n) {
      if (n < 0 || n >= steps.length) return;
      if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
      i = n; stage.innerHTML = '';
      dots.innerHTML = '';
      steps.forEach(function (s, k) { dots.appendChild(h('i', { cls: k === i ? 'on' : (k < i || finished[k]) ? 'done' : '' })); });
      var s = steps[i];
      if (G.Music) { if (s.t === 'say') G.Music.scene(s.scene); else G.Music.play('lesson'); }
      backBtn.style.visibility = (i === 0 || s.noBack) ? 'hidden' : 'visible';
      var gated = !!s.gate && !finished[i];
      nextBtn.disabled = gated; nextBtn.className = 'btn pink' + (gated ? '' : ' pulse');
      nextBtn.textContent = i === steps.length - 1 ? 'Finish ✔' : 'Next ▶';
      nav.style.display = (s.hideNav || s.t === 'say') ? 'none' : 'flex';
      var ctx = {
        done: function (score) {
          if (finished[i] === true && s._xpDone) return;
          finished[i] = true; nextBtn.disabled = false; nextBtn.className = 'btn pink pulse';
          if (s.xp && !s._xpDone) { s._xpDone = true; G.State.addXP(s.xp); }
          if (s.onDone) s.onDone(score);
          if (s.hideNav) advance();
        },
        next: advance, step: s, index: i,
        onCleanup: function (fn) { cleanup = fn; }
      };
      if (s.words) G.State.learn(s.words);
      if (s.tip) stage.appendChild(UI.tip(s.tip.who || 'sky', s.tip.expr || 'happy', s.tip.text));
      if (s.t === 'say') {
        var c = UI.say(stage, s.lines, function () { finished[i] = true; if (s.xp && !s._xpDone) { s._xpDone = true; G.State.addXP(s.xp); } advance(); }, { last: s.last, scene: s.scene });
        cleanup = function () { c.destroy(); };
      } else if (s.t === 'quiz') {
        stage.appendChild(h('h2', { text: s.title || 'Quiz Time!' }));
        UI.quiz(stage, { chapter: s.chapter, count: s.count, onDone: function () { finished[i] = true; if (s.onPass) s.onPass(); advance(); } });
      } else {
        var card = h('div', { cls: 'card' });
        if (s.title) card.appendChild(h('h2', { text: s.title }));
        if (s.html) card.appendChild(h('div', { cls: 'lesson-html', html: s.html }));
        stage.appendChild(card);
        if (s.build) { var r = s.build(card, ctx); if (typeof r === 'function') cleanup = r; }
        if (s.desk) {
          card.appendChild(h('button', { cls: 'btn pink lg', text: s.deskLabel || 'Open the Trading Desk', on: { click: function () { s.desk(ctx); } } }));
        }
      }
      window.scrollTo(0, 0);
    }
    go(i);
    return { go: go, destroy: function () { if (cleanup) cleanup(); } };
  };

  // ---------- Reward modal ----------
  UI.reward = function (o) {
    UI.sfx('win'); UI.confetti(160); if (G.Music) G.Music.sting('victory');
    var node = h('div', { cls: 'center' }, h('div', { style: { width: '170px', margin: '0 auto' }, html: G.Sky.svg({ expr: 'proud' }) }),
      h('h2', { text: o.title }), h('p', { text: o.text || '' }),
      h('div', { cls: 'row', style: { justifyContent: 'center' } }, h('span', { cls: 'pill gold', text: '+' + o.xp + ' XP' }), h('span', { cls: 'pill gold', text: '+' + o.xp + ' coins' })));
    UI.modal({ node: node, dismiss: false, actions: [{ label: o.button || 'Awesome!', cls: 'pink', onClick: o.onClose }] });
  };

  // ---------- Pointer drag helper ----------
  UI.drag = function (el, o) {
    var ghost = null, moved = false, sx = 0, sy = 0;
    el.addEventListener('pointerdown', function (e) {
      sx = e.clientX; sy = e.clientY; moved = false;
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      function mv(ev) {
        if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 8) {
          moved = true; ghost = el.cloneNode(true); ghost.classList.add('ghost'); document.body.appendChild(ghost);
        }
        if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; }
      }
      function up(ev) {
        el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        if (ghost) { ghost.parentNode.removeChild(ghost); ghost = null; }
        if (moved) o.onDrop(ev.clientX, ev.clientY); else if (o.onTap) o.onTap();
      }
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  };

  // ---------- iPad guards: no double-tap zoom or pinch ----------
  UI.guards = function () {
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) { document.addEventListener(ev, function (e) { e.preventDefault(); }); });
    document.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
    document.addEventListener('dblclick', function (e) { if (!(e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) e.preventDefault(); });
    document.addEventListener('contextmenu', function (e) { if (e.target && e.target.tagName === 'CANVAS') e.preventDefault(); });
  };
})();
