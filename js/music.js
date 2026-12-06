/* Procedural background music (Web Audio only, no audio files).
 * Lookahead scheduler: every 100ms, schedule notes up to 0.3s ahead on a 16th-note grid.
 * Tracks: title, map, story (+bright/mystery/epic), lesson, desk, boss, plus a victory sting.
 * Shares the single AudioContext created in ui.js (UI.audio). */
(function () {
  'use strict';
  var G = window.Game, UI = G.UI, ST = G.State;
  var M = G.Music = {};

  var TICK_MS = 100, AHEAD = 0.3, FADE = 1.5, GAIN = 0.36; // GAIN * volume(0.6) = 0.216 master
  var ctx = null, unlocked = false, unsupported = false;
  var enabled = true, vol = 0.6, wanted = null, pending = null, cur = null;
  var timer = null, active = 0, I = 0, stinging = false, saveT = null, lastI = -1;
  var bus, stingDuck, duck, comp, master, dly, stingBus, nbuf;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function settings() { return (ST && ST.d && ST.d.settings) || {}; }
  function readSettings() {
    var s = settings();
    enabled = s.musicOn !== false;
    vol = typeof s.musicVol === 'number' && isFinite(s.musicVol) ? clamp(s.musicVol, 0, 1) : 0.6;
  }

  // ---------- chords / data ----------
  var Q = { maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], dom7: [0, 4, 7, 10], M: [0, 4, 7], m: [0, 3, 7] };
  function mp(str) { // "step,idx,len step,idx,len" -> [[step, idx, len, n], ...]
    if (!str) return [];
    return str.split(' ').map(function (s, n) { var p = s.split(','); return [+p[0], +p[1], +p[2], n]; });
  }
  function bars(a) { return a.map(mp); }
  function kinds(o) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = bars(o[k]); }); return r; }

  var T_ = {};
  T_.title = {
    bpm: 80, swing: 0.05, key: 5, lp: 4500, delay: 0.35, drumsFrom: 1,
    progs: { A: [[0, 'maj7'], [4, 'm7'], [5, 'maj7'], [7, 'dom7']], B: [[9, 'm7'], [5, 'maj7'], [2, 'm7'], [7, 'dom7']], C: [[0, 'maj7'], [4, 'm7'], [5, 'maj7'], [5, 'm']] },
    form: ['A', 'A', 'B', 'C'],
    drums: { kick: 'x.....o.........', snare: '....o.......o...', hat: 'o.o.o.o.o.o.o.o.', k: 0.35, s: 0.5, h: 0.5 },
    bass: { pat: 'r.......r.5.....', level: 0.2 },
    pad: { level: 0.04, att: 0.5, rel: 1.2, center: 60 },
    keys: { pat: 'x.....x.....h...', level: 0.05, voice: 'rhodes' },
    mel: { voice: 'bell', level: 0.075, bars: kinds({
      A: ['0,7,4 6,6,2 8,5,6', '', '2,5,2 4,6,4 10,7,6', '4,6,2 6,7,6'],
      B: ['0,8,6 8,7,2 10,6,2 12,5,4', '4,6,2 6,7,6', '0,8,6 8,7,2 10,6,2 12,5,4', '0,5,8 12,3,4'],
      C: ['2,5,2 4,6,4 10,7,6', '', '0,7,4 6,6,2 8,5,6', '0,4,3 4,5,3 8,7,8'] }) }
  };
  T_.map = {
    bpm: 85, swing: 0.15, key: 2, lp: 4200, delay: 0.25, drumsFrom: 0,
    progs: { A: [[0, 'm7'], [5, 'dom7'], [10, 'maj7'], [3, 'maj7']], B: [[8, 'maj7'], [7, 'm7'], [5, 'm7'], [7, 'dom7']], C: [[0, 'm7'], [5, 'dom7'], [10, 'maj7'], [7, 'dom7']] },
    form: ['A', 'B', 'A', 'C'],
    drums: { kick: 'x.....x..x......', kickF: 'x.....x..x...x.x', snare: '....x.......x...', snareF: '....x.......x.xx', hat: 'xoxoxoxoxoxoxoxo', k: 0.5, s: 0.3, h: 0.06 },
    bass: { pat: 'r..g..r...5.r...', level: 0.22 },
    pad: { level: 0.025, att: 0.3, rel: 0.8, center: 60 },
    keys: { pat: 'x..x.....x....h.', level: 0.05, voice: 'rhodes' },
    mel: { voice: 'pluck', level: 0.08, bars: kinds({
      A: ['2,4,2 6,5,2 10,6,4', '', '0,3,2 3,4,2 6,5,3 12,4,4', ''],
      B: ['4,5,2 7,6,2 10,5,2 13,4,3', '2,4,2 6,5,2 10,6,4', '0,6,6 8,5,2 10,4,6', ''],
      C: ['0,3,2 3,4,2 6,5,3 12,4,4', '', '2,4,2 6,5,2 10,6,4', '0,6,6 8,5,2 10,4,6'] }) }
  };
  T_.story = {
    bpm: 70, swing: 0, key: 0, lp: 3800, delay: 0.4, drumsFrom: 2,
    progs: { A: [[0, 'maj7'], [4, 'm7'], [5, 'maj7'], [7, 'dom7']], B: [[9, 'm7'], [5, 'maj7'], [0, 'maj7'], [7, 'dom7']], C: [[0, 'maj7'], [9, 'm7'], [2, 'm7'], [7, 'dom7']] },
    form: ['A', 'B', 'A', 'C'],
    drums: { hat: '..o...o...o...o.', h: 0.35 },
    bass: { pat: 'r.......5.......', level: 0.16 },
    pad: { level: 0.045, att: 0.6, rel: 1.5, center: 60 },
    keys: { pat: 'x.......h.......', level: 0.035, voice: 'rhodes' },
    mel: { voice: 'bell', level: 0.06, bars: kinds({
      A: ['0,7,6 8,6,8', '', '4,5,4 8,6,4 12,7,4', ''],
      B: ['4,5,4 8,6,4 12,7,4', '', '0,7,6 8,6,8', '0,6,12'],
      C: ['0,6,12', '', '4,5,4 8,6,4 12,7,4', '0,7,6 8,6,8'] }) }
  };
  T_.story_bright = {
    bpm: 92, swing: 0.08, key: 7, lp: 5200, delay: 0.25, drumsFrom: 0,
    progs: { A: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], B: [[5, 'M'], [0, 'M'], [7, 'M'], [9, 'm']], C: [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M']] },
    form: ['A', 'A', 'B', 'C'],
    drums: { kick: 'x.......x.......', snare: '....o.......o...', hat: 'o.o.o.o.o.o.o.o.', k: 0.35, s: 0.3, h: 0.35 },
    bass: { pat: 'r.....r...5..r..', level: 0.2 },
    pad: { level: 0.03, att: 0.3, rel: 0.8, center: 62 },
    keys: { pat: 'x..x..x...x.x...', level: 0.045, voice: 'pluck' },
    mel: { voice: 'pluck', level: 0.08, bars: kinds({
      A: ['0,5,2 2,6,2 4,7,4 8,6,2 10,5,4', '0,7,2 2,6,2 4,5,4 8,4,4 12,5,4', '0,5,2 2,6,2 4,7,4 8,6,2 10,5,4', '0,5,2 3,5,2 6,7,6 12,6,4'],
      B: ['0,7,2 2,6,2 4,5,4 8,4,4 12,5,4', '0,5,2 3,5,2 6,7,6 12,6,4', '0,5,2 2,6,2 4,7,4 8,6,2 10,5,4', '0,7,2 2,6,2 4,5,4 8,4,4 12,5,4'],
      C: ['0,5,2 3,5,2 6,7,6 12,6,4', '0,5,2 2,6,2 4,7,4 8,6,2 10,5,4', '0,7,2 2,6,2 4,5,4 8,4,4 12,5,4', '0,6,8 8,5,8'] }) }
  };
  T_.story_mystery = {
    bpm: 64, swing: 0, key: 9, lp: 3000, delay: 0.5, drumsFrom: 99,
    progs: { A: [[0, 'm7'], [8, 'maj7'], [3, 'maj7'], [7, 'm7']], B: [[0, 'm7'], [10, 'M'], [8, 'maj7'], [7, 'dom7']], C: [[0, 'm7'], [8, 'maj7'], [5, 'm7'], [7, 'dom7']] },
    form: ['A', 'B', 'A', 'C'],
    bass: { pat: 'r...............', level: 0.14 },
    pad: { level: 0.05, att: 1.2, rel: 2, center: 58 },
    mel: { voice: 'bell', level: 0.06, bars: kinds({
      A: ['4,7,6 12,8,4', '', '0,6,4 8,8,8', ''],
      B: ['2,6,2 6,7,2 10,8,6', '', '4,7,6 12,8,4', '0,6,4 8,8,8'],
      C: ['0,6,4 8,8,8', '', '2,6,2 6,7,2 10,8,6', ''] }) }
  };
  T_.story_epic = {
    bpm: 78, swing: 0, key: 2, lp: 2600, delay: 0.3, drumsFrom: 1,
    progs: { A: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], B: [[8, 'M'], [3, 'M'], [10, 'M'], [7, 'dom7']], C: [[0, 'm'], [10, 'M'], [8, 'M'], [7, 'dom7']] },
    form: ['A', 'A', 'B', 'C'],
    drums: { kick: 'x.......x.......', snare: '............x...', k: 0.55, s: 0.2 },
    bass: { pat: 'r.......r.....o.', level: 0.26 },
    pad: { level: 0.04, att: 0.8, rel: 1.5, center: 60, voice: 'strings' },
    mel: { voice: 'lead', level: 0.05, bars: kinds({
      A: ['0,5,8 8,7,4 12,6,4', '', '0,7,6 6,6,2 8,5,8', ''],
      B: ['0,5,8 8,7,4 12,6,4', '0,6,4 4,7,4 8,8,8', '0,7,6 6,6,2 8,5,8', '0,8,12'],
      C: ['0,8,12', '', '0,6,4 4,7,4 8,8,8', '0,7,6 6,6,2 8,5,8'] }) }
  };
  T_.lesson = {
    bpm: 76, swing: 0.05, key: 0, lp: 2600, delay: 0.3, drumsFrom: 3,
    progs: { A: [[0, 'maj7'], [9, 'm7'], [2, 'm7'], [7, 'dom7']], B: [[5, 'maj7'], [4, 'm7'], [2, 'm7'], [7, 'dom7']] },
    form: ['A', 'A', 'B', 'A'],
    drums: { hat: 'o...o...o...o...', h: 0.25 },
    bass: { pat: 'r...............', level: 0.14 },
    pad: { level: 0.03, att: 0.7, rel: 1.4, center: 60 },
    keys: { pat: 'x.......h.......', level: 0.035, voice: 'rhodes' },
    mel: { voice: 'bell', level: 0.05, bars: kinds({
      A: ['', '6,5,4', '', '0,6,4 8,5,4'],
      B: ['10,7,6', '', '6,5,4', '']  }) }
  };
  T_.desk = {
    bpm: 98, swing: 0.05, key: 4, lp: 1400, lpHi: 5200, delay: 0.2, drumsFrom: 0,
    react: { hat: 0.45, arp: 0.3, dense: 0.65 },
    progs: { A: [[0, 'm7'], [8, 'maj7'], [5, 'm7'], [7, 'dom7']], B: [[3, 'M'], [10, 'M'], [8, 'maj7'], [7, 'dom7']] },
    form: ['A', 'A', 'B', 'A'],
    drums: { kick: 'x...x...x...x...', snare: '....o.......o...', hat: 'xoxoxoxoxoxoxoxo', k: 0.45, s: 0.25, h: 0.06 },
    bass: { pat: 'r.r.r.r.r.r.r.o.', level: 0.2 },
    pad: { level: 0.03, att: 0.4, rel: 0.9, center: 60 },
    keys: { pat: '..x...x...x...x.', level: 0.04, voice: 'rhodes' },
    arp: { pat: '0...2...4...2...', dense: '0.2.4.2.0.2.4.5.', level: 0.05, voice: 'pluck' },
    mel: { voice: 'bell', level: 0.05, bars: kinds({ A: ['', '', '2,6,2 6,7,2 10,6,4', ''], B: ['0,5,4 6,6,2 12,7,4', '', '2,6,2 6,7,2 10,6,4', ''] }) }
  };
  T_.boss = {
    bpm: 110, swing: 0, key: 9, lp: 1800, lpHi: 4200, delay: 0.15, drumsFrom: 0,
    progs: { A: [[0, 'm'], [8, 'M'], [5, 'm'], [7, 'dom7']], B: [[0, 'm'], [10, 'M'], [8, 'M'], [7, 'dom7']], C: [[5, 'm'], [0, 'm'], [8, 'M'], [7, 'dom7']] },
    form: ['A', 'A', 'B', 'C'],
    drums: { kick: 'x.....x.x.x.....', kickF: 'x.....x.x.x.x.x.', snare: '....x.......x...', snareF: '....x.......xxxx', hat: 'xoxoxoxoxoxoxoxo', k: 0.5, s: 0.35, h: 0.08 },
    bass: { pat: 'r.rr.r.rr.r.rr.o', level: 0.24 },
    pad: { level: 0.035, att: 0.15, rel: 0.6, center: 60, voice: 'strings' },
    keys: { pat: 'x..x..x.x..x..x.', level: 0.035, voice: 'pluck' },
    arp: { pat: '0.1.2.1.0.1.2.4.', dense: '0.1.2.1.0.1.2.4.', level: 0.04, voice: 'lead' },
    mel: { voice: 'lead', level: 0.045, bars: kinds({
      A: ['', '0,5,2 3,5,1 4,6,2 8,5,4 12,4,2', '', '0,6,2 2,5,2 4,4,2 6,5,2 8,4,8'],
      B: ['0,5,2 3,5,1 4,6,2 8,5,4 12,4,2', '0,6,2 2,5,2 4,4,2 6,5,2 8,4,8', '0,5,2 3,5,1 4,6,2 8,5,4 12,4,2', '0,6,2 2,5,2 4,4,2 6,5,2 8,4,8'],
      C: ['0,5,2 3,5,1 4,6,2 8,5,4 12,4,2', '', '0,6,2 2,5,2 4,4,2 6,5,2 8,4,8', '0,6,2 2,5,2 4,4,2 6,5,2 8,4,8'] }) }
  };

  // scene name -> story variant
  var SCENE_TRACK = { lemonade: 'story_bright', observatory: 'story_mystery', tower: 'story_epic', finale: 'story_epic' };

  // ---------- audio graph ----------
  function build() {
    var c = ctx, i, d;
    nbuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    d = nbuf.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    bus = c.createGain(); stingDuck = c.createGain(); duck = c.createGain(); comp = c.createDynamicsCompressor(); master = c.createGain(); stingBus = c.createGain();
    comp.threshold.value = -16; comp.knee.value = 24; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    master.gain.value = 0;
    bus.connect(stingDuck); stingDuck.connect(duck); stingBus.connect(duck); duck.connect(comp); comp.connect(master); master.connect(c.destination);
    // short feedback delay for space (shared, fed by per-track sends)
    dly = c.createDelay(1.0); dly.delayTime.value = 0.35;
    var fb = c.createGain(), lpf = c.createBiquadFilter();
    fb.gain.value = 0.32; lpf.type = 'lowpass'; lpf.frequency.value = 2200;
    dly.connect(lpf); lpf.connect(fb); fb.connect(dly); lpf.connect(bus);
    // sting echo
    var sd = c.createDelay(0.6), sf = c.createGain(), sw = c.createGain();
    sd.delayTime.value = 0.28; sf.gain.value = 0.3; sw.gain.value = 0.5;
    stingBus.connect(sw); sw.connect(sd); sd.connect(sf); sf.connect(sd); sd.connect(duck);
    applyGain(true);
  }
  function applyGain(now) {
    if (!ctx || !master) return;
    var g = enabled ? GAIN * vol : 0;
    if (now) master.gain.setValueAtTime(g, ctx.currentTime); else master.gain.setTargetAtTime(g, ctx.currentTime, 0.1);
  }

  // ---------- voices ----------
  function V(out, type, f, t, att, hold, rel, vol, det) {
    var o = ctx.createOscillator(), g = ctx.createGain(), h = Math.max(att, hold), end = t + h + rel;
    o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att);
    if (hold > att) g.gain.setValueAtTime(vol, t + h);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(g); g.connect(out); o.start(t); o.stop(end + 0.03); active++;
    o.onended = function () { active--; try { g.disconnect(); } catch (e) { /* gone */ } };
  }
  function noise(out, t, dur, ftype, freq, q, vol, att) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = nbuf; f.type = ftype; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (att || 0.002)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.03); active++;
    s.onended = function () { active--; try { f.disconnect(); g.disconnect(); } catch (e) { /* gone */ } };
  }
  function kick(out, t, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.37); active++;
    o.onended = function () { active--; try { g.disconnect(); } catch (e) { /* gone */ } };
  }
  function snare(out, t, vol) { noise(out, t, 0.17, 'bandpass', 2100, 0.7, vol * 0.8); V(out, 'triangle', 185, t, 0.002, 0, 0.09, vol * 0.5); }
  function hat(out, t, vol, open) { noise(out, t, open ? 0.14 : 0.035, 'highpass', 7500, 0.5, vol); }

  var VOICES = {
    rhodes: function (o, f, t, len, v) { V(o, 'sine', f, t, 0.005, 0, len, v); V(o, 'triangle', f * 2, t, 0.003, 0, len * 0.35, v * 0.28, 3); },
    bell: function (o, f, t, len, v) { V(o, 'sine', f, t, 0.004, 0, len, v); V(o, 'sine', f * 2.76, t, 0.002, 0, len * 0.22, v * 0.16); },
    pluck: function (o, f, t, len, v) { V(o, 'triangle', f, t, 0.004, 0, Math.min(len, 0.7), v); V(o, 'sine', f * 2, t, 0.002, 0, 0.25, v * 0.3); },
    lead: function (o, f, t, len, v) { V(o, 'sawtooth', f, t, 0.012, len * 0.5, 0.22, v, -7); V(o, 'sawtooth', f, t, 0.012, len * 0.5, 0.22, v, 7); },
    pad: function (o, f, t, len, v, att, rel) { V(o, 'triangle', f, t, att, len, rel, v, -5); V(o, 'triangle', f, t, att, len, rel, v, 5); },
    strings: function (o, f, t, len, v, att, rel) { V(o, 'sawtooth', f, t, att, len, rel, v * 0.45, -9); V(o, 'sawtooth', f, t, att, len, rel, v * 0.45, 9); }
  };

  // ---------- pattern engine ----------
  function nextHit(pat, st) { var n = 1; while (n < 16 && pat[(st + n) % 16] === '.') n++; return n; }
  function chordInfo(d, c) {
    var rootPc = (d.key + c[0]) % 12, ints = Q[c[1]], center = d.pad && d.pad.center || 60, i, pcs = {};
    ints.forEach(function (x) { pcs[x % 12] = 1; }); pcs[2] = 1;
    var sorted = Object.keys(pcs).map(Number).sort(function (a, b) { return a - b; });
    var mbase = 55 + (((rootPc - 55) % 12) + 12) % 12, ladder = [];
    for (i = 0; i < sorted.length * 3; i++) ladder.push(mbase + sorted[i % sorted.length] + 12 * ((i / sorted.length) | 0));
    var voicing = ints.map(function (x) { var pc = (rootPc + x) % 12; return pc + 12 * Math.round((center - pc) / 12); }).sort(function (a, b) { return a - b; });
    return { root: 31 + (((rootPc - 31) % 12) + 12) % 12, ladder: ladder, voicing: voicing };
  }
  function hum() { return (Math.random() - 0.5) * 0.012; }

  function schedStep(T, s, t) {
    var d = T.def, sd = 60 / d.bpm / 4, bar = (s / 16) | 0, st = s % 16, barIn = bar % 4,
      phr = ((bar / 4) | 0) % d.form.length, loop = (bar / (4 * d.form.length)) | 0, kind = d.form[phr], i, ch, ev;
    if (T.bar !== bar) { T.bar = bar; T.ch = chordInfo(d, d.progs[kind][barIn]); T.rnd = rng(loop * 977 + bar * 31 + 7); }
    ch = T.ch;
    var tt = t + ((st & 1) ? d.swing * sd : 0), out = T.lp, vel = 0.85 + Math.random() * 0.3;
    var fill = barIn === 3 && (phr & 1), dr = d.drums;

    if (st === 0 && d.pad) {
      var pv = VOICES[d.pad.voice || 'pad'];
      ch.voicing.forEach(function (n) { pv(out, mtof(n), t, sd * 16, d.pad.level, d.pad.att, d.pad.rel); });
    }
    if (d.keys && (d.keys.pat[st] === 'x' || d.keys.pat[st] === 'h')) {
      var kl = clamp(nextHit(d.keys.pat, st) * sd * 1.1, 0.3, 1.6), kv = d.keys.level * (d.keys.pat[st] === 'h' ? 0.6 : 1) * vel, kf = VOICES[d.keys.voice];
      ch.voicing.forEach(function (n, k) { kf(out, mtof(n), tt + k * 0.011 + hum(), kl, kv); });
    }
    if (d.bass && d.bass.pat[st] !== '.') {
      var bc = d.bass.pat[st], bn = ch.root + (bc === '5' ? 7 : bc === 'o' ? 12 : 0), bl = clamp(nextHit(d.bass.pat, st) * sd * 0.92, 0.12, 1.8), bv = d.bass.level * (bc === 'g' ? 0.5 : 1) * (0.92 + Math.random() * 0.16);
      V(out, 'sine', mtof(bn), tt, 0.01, 0, bl, bv); V(out, 'triangle', mtof(bn + 12), tt, 0.01, 0, bl * 0.6, bv * 0.22);
    }
    // drums
    if (dr && phr >= (d.drumsFrom || 0)) {
      var dOut = T.drumIn;
      var pat = function (n) { return (fill && dr[n + 'F']) || dr[n]; }, hit = function (n, st2) { var p = pat(n); return p ? p[st2] : '.'; };
      var kc = hit('kick', st), sc = hit('snare', st), hc = hit('hat', st);
      if (kc !== '.') kick(dOut, t, dr.k * (kc === 'o' ? 0.55 : 1) * (0.9 + Math.random() * 0.1));
      if (sc !== '.') snare(dOut, tt + hum(), dr.s * (sc === 'o' ? 0.55 : 1) * vel);
      if (hc !== '.' && (!d.react || I > d.react.hat || !d.react.hat)) hat(dOut, tt + hum(), dr.h * (hc === 'o' ? 0.55 : 1) * vel, false);
    }
    // arp
    if (d.arp && (!d.react || I > d.react.arp)) {
      var ap = (d.react && I > d.react.dense) ? d.arp.dense : d.arp.pat, ac = ap[st];
      if (ac !== '.') VOICES[d.arp.voice](out, mtof(ch.ladder[Math.min(+ac, ch.ladder.length - 1)] - (d.arp.oct || 0)), tt + hum(), sd * 2, d.arp.level * vel);
    }
    // melody with seeded variation per loop
    if (d.mel && d.mel.bars[kind]) {
      var evs = d.mel.bars[kind][barIn];
      for (i = 0; i < evs.length; i++) {
        ev = evs[i]; if (ev[0] !== st) continue;
        var r1 = T.rnd(), r2 = T.rnd(), idx = ev[1];
        if (ev[3] > 0 && r1 < 0.12) continue;
        if (r2 < 0.15) idx += r2 < 0.075 ? -1 : 1;
        if (loop % 2 === 1 && phr === d.form.length - 1 && d.mel.voice !== 'bell') idx += 3;
        idx = clamp(idx, 0, ch.ladder.length - 1);
        VOICES[d.mel.voice](out, mtof(ch.ladder[idx]), tt + hum(), clamp(ev[2] * sd, 0.2, 2.5), d.mel.level * vel);
      }
    }
  }

  function tick() {
    if (!ctx || !cur) return;
    var now = ctx.currentTime, T = cur, sd = 60 / T.def.bpm / 4;
    if (T.next < now - 0.1) T.next = now + 0.05; // skip catch-up after a stall
    while (T.next < now + AHEAD) { schedStep(T, T.step, T.next); T.next += sd; T.step++; }
  }
  function startTimer() { if (!timer) timer = setInterval(tick, TICK_MS); }
  function stopTimer() { clearInterval(timer); timer = null; }

  // ---------- track lifecycle ----------
  function disposeTrack(T, ms) {
    T.dead = true;
    setTimeout(function () { [T.g, T.lp, T.drumIn, T.send].forEach(function (n) { try { n.disconnect(); } catch (e) { /* gone */ } }); }, ms);
  }
  function fadeOut(T, secs) {
    var now = ctx.currentTime;
    T.g.gain.cancelScheduledValues(now); T.g.gain.setValueAtTime(T.g.gain.value, now); T.g.gain.linearRampToValueAtTime(0, now + secs);
    disposeTrack(T, secs * 1000 + 400);
  }
  function lpTarget(T) { var d = T.def; return d.lpHi ? d.lp + (d.lpHi - d.lp) * I : d.lp; }
  function startTrack(name) {
    var d = T_[name], now = ctx.currentTime, old = cur; if (!d) return;
    var T = { name: name, def: d, step: 0, next: now + 0.06, bar: -1 };
    T.lp = ctx.createBiquadFilter(); T.lp.type = 'lowpass'; T.lp.Q.value = 0.5; T.lp.frequency.value = lpTarget(T);
    T.drumIn = ctx.createGain(); T.g = ctx.createGain(); T.send = ctx.createGain(); T.send.gain.value = d.delay || 0;
    T.g.gain.setValueAtTime(0.0001, now); T.g.gain.linearRampToValueAtTime(1, now + FADE);
    T.lp.connect(T.g); T.drumIn.connect(T.g); T.lp.connect(T.send); T.send.connect(dly); T.g.connect(bus);
    dly.delayTime.setTargetAtTime(60 / d.bpm * 0.75, now, 0.3);
    if (old) fadeOut(old, FADE);
    cur = T; startTimer(); tick();
  }
  function applyWanted() {
    pending = null;
    if (ctx) { var was = enabled; readSettings(); if (was !== enabled) applyGain(); }
    if (!ctx || !unlocked || !enabled || !wanted) return;
    if (cur && cur.name === wanted && !cur.dead) return;
    startTrack(wanted);
  }

  // ---------- unlock / lifecycle ----------
  function gesture() {
    if (unsupported) return;
    if (!ctx) {
      ctx = UI.audio ? UI.audio() : null;
      if (!ctx) { unsupported = true; return; }
      readSettings(); build();
    }
    unlocked = true;
    if (ctx.state !== 'running' && !document.hidden) { try { ctx.resume(); } catch (e) { /* ignore */ } }
    if (wanted && enabled && (!cur || cur.dead)) applyWanted();
  }
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { document.addEventListener(ev, gesture, true); });

  document.addEventListener('visibilitychange', function () {
    if (!ctx || !unlocked) return;
    if (document.hidden) {
      stopTimer();
      if (ctx.state === 'running') { try { ctx.suspend(); } catch (e) { /* ignore */ } }
    } else {
      try { ctx.resume(); } catch (e) { /* ignore */ }
      if (cur && enabled) { cur.next = ctx.currentTime + 0.05; startTimer(); }
    }
  });

  // ---------- public API ----------
  M.play = function (name) {
    if (!T_[name]) return;
    wanted = name;
    if (!pending) pending = setTimeout(applyWanted, 0); // coalesce back-to-back calls in the same tick
  };
  M.scene = function (scene) { M.play(SCENE_TRACK[scene] || 'story'); };
  M.current = function () { return wanted; };
  M.stop = function () {
    wanted = null;
    if (cur && ctx) { fadeOut(cur, 0.5); cur = null; setTimeout(function () { if (!cur) stopTimer(); }, 600); }
  };
  M.setVolume = function (v) {
    v = clamp(+v || 0, 0, 1); settings().musicVol = v; vol = v; applyGain();
    clearTimeout(saveT); saveT = setTimeout(function () { ST.save(); }, 400);
  };
  M.getVolume = function () { readSettings(); return vol; };
  M.isOn = function () { readSettings(); return enabled; };
  M.setOn = function (on) {
    settings().musicOn = !!on; enabled = !!on; ST.save();
    if (!ctx || !unlocked) { if (on) gesture(); return; }
    applyGain();
    if (on) { try { ctx.resume(); } catch (e) { /* ignore */ } applyWanted(); }
    else setTimeout(function () { if (!enabled && cur) { fadeOut(cur, 0.05); cur = null; stopTimer(); } }, 450);
  };
  M.setIntensity = function (x) {
    I = clamp(+x || 0, 0, 1);
    if (cur && ctx && cur.def.lpHi) cur.lp.frequency.setTargetAtTime(lpTarget(cur), ctx.currentTime, 1.2);
  };
  // desk helper: open positions and P&L fraction of starting equity -> 0..1
  M.desk = function (open, pnlFrac) {
    var x = clamp((open ? 0.55 : 0.1) + 0.35 * clamp(pnlFrac / 0.02, -1, 1), 0, 1);
    if (Math.abs(x - lastI) > 0.03) { lastI = x; M.setIntensity(x); }
  };
  M.duck = function () {
    if (!ctx || !duck) return;
    var n = ctx.currentTime;
    duck.gain.cancelScheduledValues(n); duck.gain.setTargetAtTime(0.65, n, 0.02); duck.gain.setTargetAtTime(1, n + 0.25, 0.25);
  };
  M.sting = function (name) {
    if (name !== 'victory' || !ctx || !unlocked || !enabled || stinging || document.hidden || ctx.state !== 'running') return;
    stinging = true;
    var now = ctx.currentTime, t0 = now + 0.06, b = 0.46, lp = ctx.createBiquadFilter(), out = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 3400; lp.Q.value = 0.4; lp.connect(out); out.connect(stingBus);
    stingDuck.gain.cancelScheduledValues(now); stingDuck.gain.setTargetAtTime(0, now, 0.1);
    var lead = [[67, 0, 0.5], [72, 0.5, 0.5], [76, 1, 0.5], [79, 1.5, 0.5], [81, 2, 0.75], [79, 2.75, 0.25], [77, 3, 0.5], [81, 3.5, 0.5], [79, 4, 0.5], [83, 4.5, 0.5], [86, 5, 0.5], [84, 6, 3]];
    lead.forEach(function (n) { var t = t0 + n[1] * b; VOICES.lead(lp, mtof(n[0]), t, n[2] * b, 0.07); VOICES.bell(lp, mtof(n[0] + 12), t, n[2] * b + 0.4, 0.04); });
    [[60, 64, 67], [57, 60, 65], [59, 62, 67], [60, 64, 67, 74]].forEach(function (c, k) {
      var t = t0 + k * 2 * b, len = (k === 3 ? 3.5 : 2) * b;
      c.forEach(function (n) { VOICES.rhodes(lp, mtof(n), t, len, 0.05); if (k === 3) VOICES.pad(lp, mtof(n), t, len, 0.03, 0.05, 1.0); });
    });
    [[36, 0, 2], [41, 2, 2], [43, 4, 2], [36, 6, 3.5]].forEach(function (n) { var t = t0 + n[1] * b; V(lp, 'sine', mtof(n[0]), t, 0.01, 0, n[2] * b, 0.2); V(lp, 'triangle', mtof(n[0] + 12), t, 0.01, 0, n[2] * b * 0.5, 0.05); });
    [0, 2, 4, 6].forEach(function (bt) { kick(out, t0 + bt * b, 0.5); });
    var k; for (k = 0; k < 12; k++) hat(out, t0 + k * 0.5 * b, 0.05, false);
    for (k = 0; k < 8; k++) snare(out, t0 + (5 + k * 0.125) * b, 0.12 + k * 0.025);
    snare(out, t0 + 4 * b, 0.2); snare(out, t0 + 2 * b, 0.12);
    noise(out, t0 + 6 * b, 1.5, 'highpass', 5000, 0.5, 0.1, 0.01);
    setTimeout(function () {
      try { lp.disconnect(); out.disconnect(); } catch (e) { /* gone */ }
      stinging = false; if (ctx) stingDuck.gain.setTargetAtTime(1, ctx.currentTime, 0.6);
    }, 5400);
  };
  M.debug = function () {
    return { track: cur && !cur.dead ? cur.name : null, want: wanted, volume: vol, on: enabled, active: active, state: ctx ? ctx.state : 'none', intensity: I, stinging: stinging, step: cur ? cur.step : 0 };
  };
})();
