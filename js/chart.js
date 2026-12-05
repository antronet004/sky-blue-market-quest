/* Custom canvas charts: candles, line, payoff */
(function () {
  'use strict';
  var G = window.Game;
  var C = G.Chart = {};
  var UP = '#2EC27E', DN = '#FF5A5F', BG = '#0F1A33', GRID = 'rgba(255,255,255,.08)', TXT = 'rgba(255,255,255,.7)';
  C.colors = { up: UP, down: DN, bg: BG };

  C.fit = function (cv) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5), w = cv.clientWidth || cv.parentNode.clientWidth || 300, h = cv.clientHeight || 200;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  };
  function nice(min, max, n) {
    var span = Math.max(1e-9, max - min), step = Math.pow(10, Math.floor(Math.log(span / n) / Math.LN10)), err = span / n / step;
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var a = []; for (var v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) a.push(v);
    return a;
  }
  function dec(v) { return v >= 100 ? 2 : 2; }

  /** bars: [{o,h,l,c,v}] */
  C.candles = function (cv, bars, o) {
    o = o || {};
    var f = C.fit(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.fillStyle = o.bg || BG; ctx.fillRect(0, 0, W, H);
    var padL = 8, padR = 56, padT = 10, padB = o.volume ? 16 : 20, volH = o.volume ? Math.round(H * 0.16) : 0;
    var ph = H - padT - padB - volH, pw = W - padL - padR;
    var show = o.window || 60, start = Math.max(0, bars.length - show), vis = bars.slice(start);
    var slots = o.slots || show;
    if (!vis.length) { ctx.fillStyle = TXT; ctx.font = '14px Nunito,sans-serif'; ctx.fillText('Waiting for the opening bell...', 20, H / 2); return null; }
    var min = Infinity, max = -Infinity, i;
    vis.forEach(function (b) { if (b.l < min) min = b.l; if (b.h > max) max = b.h; });
    (o.lines || []).forEach(function (L) { if (L.fit && L.y) { min = Math.min(min, L.y); max = Math.max(max, L.y); } });
    if (o.range) { min = Math.min(min, o.range[0]); max = Math.max(max, o.range[1]); }
    var padp = (max - min) * 0.08 || 0.1; min -= padp; max += padp;
    function Y(p) { return padT + (max - p) / (max - min) * ph; }
    var bw = pw / slots, cw = Math.max(1.5, bw * 0.66);
    function X(k) { return padL + (k + 0.5) * bw; }
    // grid + axis
    ctx.font = '11px Nunito,sans-serif'; ctx.textBaseline = 'middle'; ctx.lineWidth = 1;
    nice(min, max, 5).forEach(function (v) {
      var y = Math.round(Y(v)) + 0.5; ctx.strokeStyle = GRID; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillStyle = TXT; ctx.textAlign = 'left'; ctx.fillText(v.toFixed(dec(v)), W - padR + 4, y);
    });
    // prior-session tint + boundary
    var bIdx = -1;
    if (o.boundary) { for (i = 1; i < vis.length; i++) if (vis[i - 1].p && !vis[i].p) { bIdx = i; break; } }
    if (o.boundary && bIdx < 0 && vis.length && vis[vis.length - 1].p) bIdx = vis.length;
    if (bIdx > 0) { ctx.fillStyle = 'rgba(255,255,255,.03)'; ctx.fillRect(padL, padT, bIdx * bw, ph + (o.volume ? volH : 0)); }
    // time labels
    if (o.timeLabel) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = TXT;
      var every = Math.max(1, Math.round(slots / 5));
      vis.forEach(function (b, k) { if ((start + k) % every === 0 && k > 0) var tl = o.timeLabel(b, start + k), tw = ctx.measureText(tl).width / 2 + 2; ctx.fillText(tl, Math.max(tw, Math.min(W - padR - tw + 20, X(k))), H - 3); });
    }
    // volume
    if (o.volume) {
      var vmax = Math.max.apply(null, vis.map(function (b) { return b.v || 0; })) || 1, vb = H - padB;
      vis.forEach(function (b, k) { var hh = (b.v || 0) / vmax * (volH - 4); ctx.globalAlpha = b.p ? 0.5 : 1; ctx.fillStyle = b.c >= b.o ? 'rgba(46,194,126,.45)' : 'rgba(255,90,95,.45)'; ctx.fillRect(X(k) - cw / 2, vb - hh, cw, hh); });
      ctx.globalAlpha = 1;
    }
    // moving average
    if (o.ma) {
      var all = bars.map(function (b) { return b.c; });
      ctx.strokeStyle = '#FFC94A'; ctx.lineWidth = 2; ctx.beginPath(); var began = false;
      vis.forEach(function (b, k) {
        var idx = start + k; if (idx + 1 < o.ma) return;
        var s = 0, j; for (j = idx - o.ma + 1; j <= idx; j++) s += all[j];
        var y = Y(s / o.ma); if (!began) { ctx.moveTo(X(k), y); began = true; } else ctx.lineTo(X(k), y);
      });
      ctx.stroke();
    }
    // candles
    vis.forEach(function (b, k) {
      var up = b.c >= b.o, col = up ? UP : DN, x = X(k);
      ctx.globalAlpha = b.p ? 0.5 : 1;
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, Y(b.h)); ctx.lineTo(x, Y(b.l)); ctx.stroke();
      var y1 = Y(Math.max(b.o, b.c)), y2 = Y(Math.min(b.o, b.c)), bh = Math.max(1.5, y2 - y1);
      if (up) { ctx.fillStyle = BG; ctx.fillRect(x - cw / 2, y1, cw, bh); ctx.strokeRect(x - cw / 2 + .5, y1 + .5, cw - 1, Math.max(1, bh - 1)); ctx.fillStyle = 'rgba(46,194,126,.55)'; ctx.fillRect(x - cw / 2, y1, cw, bh); }
      else ctx.fillRect(x - cw / 2, y1, cw, bh);
    });
    ctx.globalAlpha = 1;
    if (bIdx > 0) {
      var bx = Math.round(padL + bIdx * bw) + 0.5;
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(bx, padT); ctx.lineTo(bx, padT + ph + (o.volume ? volH : 0)); ctx.stroke(); ctx.setLineDash([]);
      var bl = o.boundary === true ? 'Today' : o.boundary;
      ctx.font = '800 11px Nunito,sans-serif'; var bwid = ctx.measureText(bl).width + 12, lx = (bIdx >= vis.length) ? bx - 4 - bwid : bx + 4;
      ctx.fillStyle = 'rgba(91,184,255,.9)'; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx, padT + 16, bwid, 17, 8); else ctx.rect(lx, padT + 16, bwid, 17);
      ctx.fill();
      ctx.fillStyle = '#0F1A33'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(bl, lx + 6, padT + 25);
    }
    // overlay lines
    (o.lines || []).forEach(function (L) {
      if (!L.y || L.y < min || L.y > max) return;
      var y = Math.round(Y(L.y)) + 0.5;
      ctx.strokeStyle = L.color; ctx.lineWidth = 1.6; ctx.setLineDash(L.dash === false ? [] : [6, 4]);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke(); ctx.setLineDash([]);
      var label = (L.label || '') + ' ' + L.y.toFixed(2), tw = ctx.measureText(label).width + 8;
      ctx.fillStyle = L.color; ctx.fillRect(W - padR - tw, y - 8, tw, 16);
      ctx.fillStyle = '#0F1A33'; ctx.font = '700 11px Nunito,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, W - padR - tw + 4, y);
    });
    // last price tag
    var last = vis[vis.length - 1];
    if (!o.noLast) {
      var ly = Math.round(Y(last.c)) + 0.5; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(padL, ly); ctx.lineTo(W - padR, ly); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = last.c >= last.o ? UP : DN; ctx.fillRect(W - padR, ly - 9, padR - 2, 18);
      ctx.fillStyle = '#0F1A33'; ctx.font = '800 12px Nunito,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(last.c.toFixed(2), W - padR + 4, ly);
    }
    if (o.title) { ctx.fillStyle = '#fff'; ctx.font = '700 13px Fredoka,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(o.title, padL + 6, padT - 2); }
    // markers
    (o.markers || []).forEach(function (mk) {
      var k = mk.i - start; if (k < 0 || k >= vis.length) return;
      ctx.fillStyle = mk.color; ctx.font = '800 14px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(mk.text, X(k), Y(mk.price) + (mk.dy || 0));
    });
    var map = { padL: padL, padT: padT, pw: pw, ph: ph, min: min, max: max, bw: bw, start: start, count: vis.length, slots: slots, vis: vis };
    map.Y = Y; map.X = X; map.pOf = function (y) { return max - (y - padT) / ph * (max - min); };
    map.kOf = function (x) { return Math.floor((x - padL) / bw); };
    cv._m = map;
    return map;
  };

  C.line = function (cv, vals, o) {
    o = o || {};
    var f = C.fit(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.fillStyle = o.bg || BG; ctx.fillRect(0, 0, W, H);
    var padL = 8, padR = 52, padT = 12, padB = 14, ph = H - padT - padB, pw = W - padL - padR;
    var min = Infinity, max = -Infinity;
    vals.forEach(function (v) { if (v < min) min = v; if (v > max) max = v; });
    (o.lines || []).forEach(function (L) { min = Math.min(min, L.y); max = Math.max(max, L.y); });
    var pp = (max - min) * 0.1 || 1; min -= pp; max += pp;
    function Y(p) { return padT + (max - p) / (max - min) * ph; }
    var n = Math.max(2, o.slots || vals.length);
    function X(i) { return padL + i / (n - 1) * pw; }
    ctx.font = '11px Nunito,sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    nice(min, max, 4).forEach(function (v) { var y = Math.round(Y(v)) + .5; ctx.strokeStyle = GRID; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke(); ctx.fillStyle = TXT; ctx.fillText(o.fmt ? o.fmt(v) : v.toFixed(2), W - padR + 4, y); });
    if (o.fill) { ctx.beginPath(); vals.forEach(function (v, i) { if (!i) ctx.moveTo(X(i), Y(v)); else ctx.lineTo(X(i), Y(v)); }); ctx.lineTo(X(vals.length - 1), H - padB); ctx.lineTo(X(0), H - padB); ctx.closePath(); ctx.fillStyle = 'rgba(91,184,255,.18)'; ctx.fill(); }
    if (o.ma) {
      ctx.strokeStyle = '#FFC94A'; ctx.lineWidth = 2; ctx.beginPath(); var b = false;
      vals.forEach(function (v, i) { if (i + 1 < o.ma) return; var s = 0, j; for (j = i - o.ma + 1; j <= i; j++) s += vals[j]; if (!b) { ctx.moveTo(X(i), Y(s / o.ma)); b = true; } else ctx.lineTo(X(i), Y(s / o.ma)); });
      ctx.stroke();
    }
    ctx.strokeStyle = o.color || '#5BB8FF'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.beginPath();
    vals.forEach(function (v, i) { if (!i) ctx.moveTo(X(i), Y(v)); else ctx.lineTo(X(i), Y(v)); }); ctx.stroke();
    (o.lines || []).forEach(function (L) {
      var y = Math.round(Y(L.y)) + .5; ctx.strokeStyle = L.color; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke(); ctx.setLineDash([]);
      if (L.label) { ctx.fillStyle = L.color; ctx.font = '700 11px Nunito,sans-serif'; ctx.textAlign = 'left'; ctx.fillText(L.label, padL + 4, y - 7); }
    });
    var lastI = vals.length - 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X(lastI), Y(vals[lastI]), 4, 0, 6.3); ctx.fill();
    var map = { padL: padL, padT: padT, pw: pw, ph: ph, min: min, max: max, n: n };
    map.X = X; map.Y = Y; map.pOf = function (y) { return max - (y - padT) / ph * (max - min); };
    cv._m = map; return map;
  };

  /** payoff diagram: fn(S) -> P/L; o: {xmin,xmax,marks:[{x,label,color}], cur:S} */
  C.payoff = function (cv, fn, o) {
    var f = C.fit(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    var padL = 46, padR = 12, padT = 14, padB = 24, pw = W - padL - padR, ph = H - padT - padB, i, n = 120, pts = [];
    var ymin = Infinity, ymax = -Infinity;
    for (i = 0; i <= n; i++) { var s = o.xmin + (o.xmax - o.xmin) * i / n, v = fn(s); pts.push([s, v]); if (v < ymin) ymin = v; if (v > ymax) ymax = v; }
    ymin = Math.min(ymin, 0); ymax = Math.max(ymax, 0); var pp = (ymax - ymin) * 0.12 || 1; ymin -= pp; ymax += pp;
    function X(s) { return padL + (s - o.xmin) / (o.xmax - o.xmin) * pw; }
    function Y(v) { return padT + (ymax - v) / (ymax - ymin) * ph; }
    ctx.font = '11px Nunito,sans-serif'; ctx.textBaseline = 'middle';
    nice(ymin, ymax, 4).forEach(function (v) { var y = Math.round(Y(v)) + .5; ctx.strokeStyle = GRID; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke(); ctx.fillStyle = TXT; ctx.textAlign = 'right'; ctx.fillText((v < 0 ? '-$' : '$') + Math.abs(Math.round(v)), padL - 4, y); });
    nice(o.xmin, o.xmax, 5).forEach(function (v) { ctx.fillStyle = TXT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('$' + (Math.round(v * 100) / 100), X(v), H - 6); });
    var zy = Y(0);
    // fills
    ctx.save(); ctx.beginPath(); ctx.rect(padL, padT, pw, ph); ctx.clip();
    [['rgba(46,194,126,.28)', 1], ['rgba(255,90,95,.28)', -1]].forEach(function (c) {
      ctx.beginPath(); ctx.moveTo(X(pts[0][0]), zy);
      pts.forEach(function (p) { var v = c[1] > 0 ? Math.max(0, p[1]) : Math.min(0, p[1]); ctx.lineTo(X(p[0]), Y(v)); });
      ctx.lineTo(X(pts[n][0]), zy); ctx.closePath(); ctx.fillStyle = c[0]; ctx.fill();
    });
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(padL, zy); ctx.lineTo(W - padR, zy); ctx.stroke();
    ctx.strokeStyle = '#5BB8FF'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(function (p, k) { if (!k) ctx.moveTo(X(p[0]), Y(p[1])); else ctx.lineTo(X(p[0]), Y(p[1])); }); ctx.stroke();
    (o.marks || []).forEach(function (mk) {
      if (mk.x < o.xmin || mk.x > o.xmax) return;
      ctx.strokeStyle = mk.color; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(X(mk.x), padT); ctx.lineTo(X(mk.x), H - padB); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = mk.color; ctx.font = '800 11px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(mk.label, X(mk.x), padT + (mk.row || 0) * 13);
    });
    if (o.cur !== undefined) { var cv2 = fn(o.cur); ctx.fillStyle = '#FFC94A'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(o.cur), Y(cv2), 7, 0, 6.3); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = TXT; ctx.font = '11px Nunito,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText('Stock price at expiration →', padL + 4, H - 18 + 0);
    var map = { X: X, Y: Y, sOf: function (x) { return o.xmin + (x - padL) / pw * (o.xmax - o.xmin); }, padL: padL, pw: pw };
    cv._m = map; return map;
  };
})();
