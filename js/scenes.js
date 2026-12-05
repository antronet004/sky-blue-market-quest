/* Story scenes: inline SVG backdrops for UI.say. Game.Scenes.render(name) -> SVG string (800x400 viewBox, slice). */
(function () {
  'use strict';
  var G = window.Game;
  var Sc = G.Scenes = {};
  var uidN = 0;

  // ---------- injected CSS (animations respect body.reduce and prefers-reduced-motion) ----------
  var CSS = [
    '.sc-svg{position:absolute;left:0;top:0;width:100%;height:100%;display:block;max-width:none}',
    '.sc-bob,.sc-sway,.sc-flag,.sc-spin,.sc-flap,.sc-burst,.sc-ripple,.sc-pulse,.sc-fall,.sc-scroll{transform-box:fill-box;transform-origin:50% 50%}',
    '.sc-drift{animation:scDrift 46s ease-in-out infinite alternate}',
    '@keyframes scDrift{from{transform:translateX(-70px)}to{transform:translateX(70px)}}',
    '.sc-tw{animation:scTw 3.2s ease-in-out infinite}',
    '@keyframes scTw{0%,100%{opacity:.2}50%{opacity:1}}',
    '.sc-glow{animation:scGlow 4.5s ease-in-out infinite}',
    '@keyframes scGlow{0%,100%{opacity:.55}50%{opacity:1}}',
    '.sc-bob{animation:scBob 4.2s ease-in-out infinite}',
    '@keyframes scBob{0%,100%{transform:translateY(0) rotate(-.6deg)}50%{transform:translateY(4px) rotate(.8deg)}}',
    '.sc-wave{animation:scWave 7s ease-in-out infinite alternate}',
    '@keyframes scWave{from{transform:translateX(-16px)}to{transform:translateX(16px)}}',
    '.sc-steam{animation:scSteam 3.4s ease-out infinite}',
    '@keyframes scSteam{0%{transform:translateY(0) scale(.7);opacity:0}25%{opacity:.75}100%{transform:translateY(-26px) scale(1.4);opacity:0}}',
    '.sc-spin{animation:scSpin 90s linear infinite}',
    '@keyframes scSpin{to{transform:rotate(360deg)}}',
    '.sc-flag{transform-origin:0 50%;animation:scFlag 2.2s ease-in-out infinite}',
    '@keyframes scFlag{0%,100%{transform:skewY(-5deg) scaleX(1)}50%{transform:skewY(5deg) scaleX(.9)}}',
    '.sc-sway{transform-origin:50% 100%;animation:scSway 5s ease-in-out infinite alternate}',
    '@keyframes scSway{from{transform:rotate(-1.6deg)}to{transform:rotate(1.6deg)}}',
    '.sc-scroll{animation:scScroll 22s linear infinite}',
    '@keyframes scScroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}',
    '.sc-fall{animation:scFall 7s linear infinite}',
    '@keyframes scFall{from{transform:translateY(-420px) rotate(0)}to{transform:translateY(40px) rotate(540deg)}}',
    '.sc-burst{animation:scBurst 3.6s ease-out infinite}',
    '@keyframes scBurst{0%{transform:scale(.15);opacity:0}8%{opacity:1}70%{opacity:.9}100%{transform:scale(1.1);opacity:0}}',
    '.sc-flash{animation:scFlash 7s linear infinite}',
    '@keyframes scFlash{0%,86%,100%{opacity:0}87%{opacity:.85}88%{opacity:.1}89.5%{opacity:.7}93%{opacity:0}}',
    '.sc-bolt{animation:scBolt 7s linear infinite}',
    '@keyframes scBolt{0%,86%,100%{opacity:0}87%,89.5%{opacity:1}88%{opacity:.2}92%{opacity:0}}',
    '.sc-blink{animation:scBlink 1.6s steps(1) infinite}',
    '@keyframes scBlink{0%{opacity:1}50%{opacity:.1}}',
    '.sc-ripple{transform-origin:50% 50%;animation:scRipple 4.5s ease-out infinite}',
    '@keyframes scRipple{0%{transform:scale(.3);opacity:.8}100%{transform:scale(1.5);opacity:0}}',
    '.sc-fly{animation:scFly 26s linear infinite}',
    '@keyframes scFly{from{transform:translateX(-120px)}to{transform:translateX(980px)}}',
    '.sc-flap{transform-origin:50% 50%;animation:scFlap .9s ease-in-out infinite alternate}',
    '@keyframes scFlap{from{transform:scaleY(1)}to{transform:scaleY(.55)}}',
    '.sc-rain{animation:scRain .9s linear infinite}',
    '@keyframes scRain{from{transform:translate(0,-30px)}to{transform:translate(-12px,40px)}}',
    '.sc-drip{animation:scDrip 3s ease-in infinite}',
    '@keyframes scDrip{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(22px);opacity:0}}',
    '.sc-pulse{transform-origin:50% 50%;animation:scPulse 2.4s ease-in-out infinite}',
    '@keyframes scPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}',
    '.sc-draw{stroke-dasharray:420;stroke-dashoffset:420;animation:scDraw 5s ease-in-out infinite}',
    '@keyframes scDraw{0%{stroke-dashoffset:420}60%,100%{stroke-dashoffset:0}}'
  ].join('');
  (function () {
    var st = document.createElement('style'); st.setAttribute('data-scenes', '1'); st.appendChild(document.createTextNode(CSS));
    document.head.appendChild(st);
  })();

  // ---------- helpers ----------
  function R(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function grad(id, stops, x2, y2) {
    return '<linearGradient id="@@' + id + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 === undefined ? 1 : y2) + '">' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] !== undefined ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join('') + '</linearGradient>';
  }
  function rad(id, stops, cx, cy, r) {
    return '<radialGradient id="@@' + id + '" cx="' + (cx || .5) + '" cy="' + (cy || .5) + '" r="' + (r || .5) + '">' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '" stop-opacity="' + (s[2] === undefined ? 1 : s[2]) + '"/>'; }).join('') + '</radialGradient>';
  }
  function cloud(x, y, s, o, dur, delay, col) {
    col = col || '#fff';
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" opacity="' + o + '"><g class="sc-drift" style="animation-duration:' + dur + 's;animation-delay:-' + delay + 's">' +
      '<ellipse cx="0" cy="4" rx="52" ry="13" fill="' + col + '"/><circle cx="-18" cy="-6" r="17" fill="' + col + '"/><circle cx="6" cy="-14" r="22" fill="' + col + '"/><circle cx="30" cy="-4" r="15" fill="' + col + '"/></g></g>';
  }
  function stars(n, seed, ymax, big) {
    var r = R(seed), s = '';
    for (var i = 0; i < n; i++) {
      var x = f1(r() * 800), y = f1(r() * ymax), rr = f1(.6 + r() * (big ? 1.7 : 1.1));
      s += '<circle class="sc-tw" cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="#fff" style="animation-delay:-' + f1(r() * 3) + 's;animation-duration:' + f1(2 + r() * 3) + 's"/>';
    }
    return s;
  }
  function tree(x, y, s, leaf, leaf2, trunk) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><ellipse cx="0" cy="2" rx="30" ry="6" fill="#14213D" opacity=".14"/>' +
      '<rect x="-5" y="-48" width="10" height="50" rx="4" fill="' + (trunk || '#8a5a3c') + '"/>' +
      '<g class="sc-sway"><circle cx="-18" cy="-62" r="26" fill="' + leaf + '"/><circle cx="18" cy="-64" r="27" fill="' + leaf + '"/><circle cx="0" cy="-86" r="30" fill="' + leaf + '"/><circle cx="-8" cy="-72" r="24" fill="' + leaf2 + '" opacity=".75"/><circle cx="14" cy="-84" r="12" fill="#fff" opacity=".12"/></g></g>';
  }
  function pine(x, y, s, col, snow) {
    var t = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-3" y="-8" width="6" height="12" fill="#5b3b2a"/>';
    [[-34, 28, 24], [-52, 22, 20], [-68, 16, 16]].forEach(function (L, i) {
      t += '<path d="M0 ' + (L[0] - 36 + 4) + ' L' + L[1] + ' ' + L[0] + ' L-' + L[1] + ' ' + L[0] + 'Z" fill="' + col + '"/>';
      if (snow) t += '<path d="M0 ' + (L[0] - 32) + ' L' + (L[1] * .5) + ' ' + (L[0] - 12) + ' Q0 ' + (L[0] - 18) + ' -' + (L[1] * .5) + ' ' + (L[0] - 12) + 'Z" fill="#fff" opacity=".9"/>';
    });
    return t + '</g>';
  }
  // skyline silhouette with optional lit windows
  function skyline(seed, x0, x1, baseY, hMin, hMax, wMin, wMax, fill, lit, litP, extra) {
    var r = R(seed), x = x0, s = '', w, h, wins = '';
    while (x < x1) {
      w = wMin + r() * (wMax - wMin); h = hMin + r() * (hMax - hMin);
      s += '<rect x="' + f1(x) + '" y="' + f1(baseY - h) + '" width="' + f1(w) + '" height="' + f1(h + 4) + '" fill="' + fill + '"/>';
      if (r() < .25) s += '<rect x="' + f1(x + w * .42) + '" y="' + f1(baseY - h - 14) + '" width="' + f1(w * .16) + '" height="14" fill="' + fill + '"/>';
      if (lit) {
        for (var yy = baseY - h + 8; yy < baseY - 8; yy += 11) for (var xx = x + 5; xx < x + w - 7; xx += 9) {
          if (r() < litP) wins += '<rect ' + (r() < .12 ? 'class="sc-tw" style="animation-delay:-' + f1(r() * 3) + 's" ' : '') + 'x="' + f1(xx) + '" y="' + f1(yy) + '" width="4" height="6" rx="1" fill="' + lit + '"/>';
        }
      }
      x += w + (extra || 0) + r() * 4;
    }
    return s + wins;
  }
  function bunting(x1, y1, x2, y2, sag, cols, n, size) {
    var cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 + sag * 2, d = 'M' + x1 + ' ' + y1 + ' Q' + cx + ' ' + cy + ' ' + x2 + ' ' + y2, s = '<path d="' + d + '" fill="none" stroke="#3b2f2f" stroke-width="1.5" opacity=".8"/>';
    size = size || 14;
    for (var i = 1; i <= n; i++) {
      var t = i / (n + 1), a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t, px = a * x1 + b * cx + c * x2, py = a * y1 + b * cy + c * y2;
      s += '<path class="sc-flag" d="M' + f1(px - size / 2) + ' ' + f1(py) + ' L' + f1(px + size / 2) + ' ' + f1(py) + ' L' + f1(px) + ' ' + f1(py + size * 1.25) + 'Z" fill="' + cols[i % cols.length] + '" style="animation-delay:-' + f1(i * .37) + 's"/>';
    }
    return s;
  }
  function lamp(x, y, h, col) {
    return '<g><rect x="' + (x - 2) + '" y="' + (y - h) + '" width="4" height="' + h + '" fill="#2b2f45"/><circle class="sc-glow" cx="' + x + '" cy="' + (y - h) + '" r="16" fill="' + col + '" opacity=".35"/><circle cx="' + x + '" cy="' + (y - h) + '" r="5" fill="' + col + '"/></g>';
  }
  function bird(x, y, s, col, delay) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><g class="sc-fly" style="animation-duration:' + (24 + delay * 3) + 's;animation-delay:-' + delay * 5 + 's"><path class="sc-flap" d="M0 0 q6 -7 12 0 q6 -7 12 0" fill="none" stroke="' + col + '" stroke-width="2" stroke-linecap="round"/></g></g>';
  }
  function candleRock(x, w, top, bot, wt, wb, c1, c2, base) {
    // a rock pillar shaped like a candlestick: wick lines, strata, shadow side
    var s = '<rect x="' + (x + w / 2 - 2.5) + '" y="' + (top - wt) + '" width="5" height="' + (bot - top + wt + wb) + '" rx="2.5" fill="' + c2 + '"/>';
    s += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + (bot - top) + '" rx="7" fill="url(#@@' + base + ')"/>';
    s += '<rect x="' + (x + w * .72) + '" y="' + top + '" width="' + (w * .28) + '" height="' + (bot - top) + '" rx="7" fill="#14213D" opacity=".2"/>';
    for (var y = top + 14; y < bot - 6; y += 13 + (y % 7)) s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="2.2" fill="#fff" opacity=".13"/>';
    s += '<rect x="' + (x + 5) + '" y="' + (top + 4) + '" width="' + (w * .22) + '" height="' + Math.max(8, (bot - top) * .5) + '" rx="3" fill="#fff" opacity=".16"/>';
    return s;
  }
  function wrap(inner, defs) {
    return '<svg class="sc-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>' + (defs || '') + '</defs>' + inner + '</svg>';
  }
  function ground(y, c1, c2, id) {
    return '<rect x="0" y="' + y + '" width="800" height="' + (400 - y) + '" fill="url(#@@' + id + ')"/>';
  }

  // ---------- scenes ----------
  var S = {};

  S.intro = function () {
    var defs = grad('sky', [[0, '#3b6fd0'], [.35, '#8d9be8'], [.6, '#FF7AA2'], [.82, '#ffb06e'], [1, '#FFC94A']]) +
      rad('sun', [[0, '#fff3b0', 1], [.35, '#FFC94A', .55], [1, '#FF7AA2', 0]]) +
      grad('road', [[0, '#2a2f55'], [1, '#14213D']]) + grad('grass', [[0, '#5fbf7a'], [1, '#2f8f5c']]);
    var s = '<rect width="800" height="400" fill="url(#@@sky)"/>' + stars(26, 11, 120);
    s += '<circle cx="400" cy="292" r="230" fill="url(#@@sun)"/>';
    s += '<g transform="translate(400 292)"><g class="sc-spin" style="animation-duration:140s">';
    for (var i = 0; i < 14; i++) s += '<path d="M0 0 L-22 -330 L22 -330Z" transform="rotate(' + (i * 360 / 14) + ')" fill="#fff6c8" opacity=".13"/>';
    s += '</g></g><circle cx="400" cy="292" r="74" fill="#FFE49A"/><circle cx="400" cy="292" r="74" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>';
    s += cloud(150, 92, 1.1, .85, 50, 12, '#ffd7e6') + cloud(640, 70, 1.3, .8, 62, 30, '#ffe3d0') + cloud(470, 130, .8, .7, 44, 5, '#ffd0de') + cloud(60, 160, .7, .6, 55, 20, '#ffd7e6');
    s += bird(60, 140, 1, '#3a2f55', 0) + bird(110, 120, .8, '#3a2f55', 1) + bird(30, 100, .7, '#3a2f55', 2);
    // far skyline (hazy), landmark tower, near skyline
    s += '<g opacity=".9">' + skyline(5, -10, 810, 318, 40, 120, 18, 40, '#9a7ec9', '#ffd9a0', .08) + '</g>';
    s += '<g><path d="M650 318 L650 130 L658 130 L662 96 L666 130 L674 130 L674 318Z" fill="#7d6cc0"/><rect x="661" y="70" width="2" height="30" fill="#7d6cc0"/><circle class="sc-blink" cx="662" cy="68" r="2.6" fill="#FF5A5F"/></g>';
    s += skyline(23, -10, 810, 336, 36, 100, 24, 46, '#4b4f9a', '#FFD27A', .22);
    s += '<rect x="0" y="334" width="800" height="14" fill="#3a3d82"/>';
    // neighborhood: houses, shop with sign, trees
    var hx = [20, 150, 320, 520, 690], cols = ['#FFE3C2', '#CFE8FF', '#ffd0dc', '#d8f3e4', '#FFF0B8'], roofs = ['#d9586f', '#2f6db5', '#7a52a8', '#e0883a', '#2fa876'];
    hx.forEach(function (x, k) {
      var w = 100 + (k % 2) * 14, y = 356;
      s += '<g><rect x="' + x + '" y="' + (y - 48) + '" width="' + w + '" height="52" rx="3" fill="' + cols[k] + '"/><path d="M' + (x - 8) + ' ' + (y - 46) + ' L' + (x + w / 2) + ' ' + (y - 84) + ' L' + (x + w + 8) + ' ' + (y - 46) + 'Z" fill="' + roofs[k] + '"/>' +
        '<rect x="' + (x + 14) + '" y="' + (y - 34) + '" width="18" height="18" rx="3" fill="#FFD27A" class="sc-glow" style="animation-delay:-' + k + 's"/><rect x="' + (x + w - 34) + '" y="' + (y - 34) + '" width="18" height="18" rx="3" fill="#FFD27A"/>' +
        '<rect x="' + (x + w / 2 - 8) + '" y="' + (y - 24) + '" width="16" height="28" rx="3" fill="#7a4a35"/></g>';
    });
    s += '<g transform="translate(440 308)"><rect width="74" height="48" rx="4" fill="#FFF0B8"/><rect x="-4" y="-4" width="82" height="16" rx="3" fill="#FF7AA2"/><text x="37" y="9" font-family="Fredoka,sans-serif" font-size="10" font-weight="700" fill="#fff" text-anchor="middle">BOBA BROS</text><rect x="12" y="20" width="22" height="20" rx="3" fill="#FFD27A" class="sc-glow"/><circle cx="56" cy="30" r="8" fill="#2EC27E" opacity=".85"/></g>';
    s += tree(110, 372, .9, '#3fae6a', '#6fd18f') + tree(610, 372, 1, '#3fae6a', '#6fd18f') + tree(770, 372, .8, '#54b873', '#7fdc9d');
    s += '<rect x="0" y="350" width="800" height="50" fill="url(#@@road)"/><rect x="0" y="350" width="800" height="5" fill="#9aa3c9" opacity=".5"/>';
    for (var d = 10; d < 800; d += 80) s += '<rect x="' + d + '" y="381" width="42" height="5" rx="2" fill="#FFC94A" opacity=".8"/>';
    s += lamp(60, 356, 70, '#FFD27A') + lamp(740, 356, 70, '#FFD27A');
    return wrap(s, defs);
  };

  S.lemonade = function () {
    var defs = grad('sky', [[0, '#4aa8f5'], [.7, '#9ad7ff'], [1, '#e6f6ff']]) + rad('sun', [[0, '#fff7c2', 1], [.4, '#FFE27A', .5], [1, '#FFE27A', 0]]) +
      grad('hill', [[0, '#7fd89a'], [1, '#4fb877']]) + grad('hill2', [[0, '#5cc47f'], [1, '#3da668']]) + grad('walk', [[0, '#e9eef7'], [1, '#c7d2e6']]) + grad('road', [[0, '#6b7390'], [1, '#4a5170']]) +
      grad('wood', [[0, '#d99a5b'], [1, '#b8763c']]);
    var s = '<rect width="800" height="400" fill="url(#@@sky)"/>';
    s += '<circle cx="660" cy="70" r="140" fill="url(#@@sun)"/><g transform="translate(660 70)"><g class="sc-spin" style="animation-duration:60s">';
    for (var i = 0; i < 12; i++) s += '<rect x="-3" y="-64" width="6" height="22" rx="3" fill="#FFD84A" transform="rotate(' + i * 30 + ')"/>';
    s += '</g></g><circle cx="660" cy="70" r="32" fill="#FFE04A"/>';
    s += cloud(130, 70, 1.2, .95, 54, 10) + cloud(380, 110, .8, .85, 48, 28) + cloud(560, 40, .9, .8, 60, 4) + cloud(40, 150, .7, .8, 40, 18);
    s += bird(50, 120, .9, '#34507a', 0) + bird(120, 96, .7, '#34507a', 2);
    s += '<path d="M-20 270 Q120 190 260 250 T560 240 T840 255 L840 330 L-20 330Z" fill="url(#@@hill)"/><path d="M-20 300 Q200 240 420 285 T840 280 L840 340 L-20 340Z" fill="url(#@@hill2)"/>';
    // distant houses
    [[90, 262, '#ffd0dc'], [190, 268, '#FFF0B8'], [300, 270, '#cfe8ff']].forEach(function (H) { s += '<rect x="' + H[0] + '" y="' + H[1] + '" width="44" height="30" fill="' + H[2] + '"/><path d="M' + (H[0] - 5) + ' ' + H[1] + ' L' + (H[0] + 22) + ' ' + (H[1] - 20) + ' L' + (H[0] + 49) + ' ' + H[1] + 'Z" fill="#e0627a"/>'; });
    s += tree(40, 322, 1.1, '#34b062', '#63d08a') + tree(250, 328, .8, '#3fba6c', '#78db9a') + tree(430, 326, .85, '#34b062', '#63d08a');
    // fence
    s += '<g fill="#fff" opacity=".95">';
    for (var f = 0; f < 800; f += 26) s += '<path d="M' + f + ' 334 L' + f + ' 306 L' + (f + 6) + ' 298 L' + (f + 12) + ' 306 L' + (f + 12) + ' 334Z"/>';
    s += '</g><rect x="0" y="312" width="800" height="5" fill="#fff"/><rect x="0" y="324" width="800" height="4" fill="#fff"/>';
    // sidewalk + road
    s += '<rect x="0" y="334" width="800" height="46" fill="url(#@@walk)"/>';
    for (var k = 0; k < 800; k += 64) s += '<rect x="' + k + '" y="334" width="2" height="46" fill="#9fb0cc" opacity=".6"/>';
    s += '<rect x="0" y="378" width="800" height="22" fill="url(#@@road)"/><rect x="0" y="376" width="800" height="4" fill="#d9e1f2"/>';
    // lemonade stand (right)
    s += '<g transform="translate(560 0)">';
    s += '<ellipse cx="108" cy="352" rx="112" ry="9" fill="#14213D" opacity=".16"/>';
    s += '<rect x="14" y="170" width="8" height="184" rx="3" fill="#b8763c"/><rect x="194" y="170" width="8" height="184" rx="3" fill="#b8763c"/>';
    s += '<rect x="8" y="270" width="200" height="82" rx="6" fill="url(#@@wood)"/><rect x="8" y="270" width="200" height="12" rx="5" fill="#f0b97a"/>';
    for (var p = 30; p < 208; p += 34) s += '<rect x="' + p + '" y="284" width="2" height="66" fill="#8a5a2c" opacity=".35"/>';
    // sign
    s += '<g transform="rotate(-2 108 316)"><rect x="34" y="296" width="148" height="44" rx="8" fill="#fff"/><rect x="34" y="296" width="148" height="44" rx="8" fill="none" stroke="#FFC94A" stroke-width="3"/>' +
      '<text x="108" y="315" font-family="Fredoka,sans-serif" font-size="14" font-weight="700" fill="#14213D" text-anchor="middle">SHARES</text><text x="108" y="332" font-family="Fredoka,sans-serif" font-size="14" font-weight="700" fill="#e0577f" text-anchor="middle">FOR SALE</text></g>';
    // awning
    s += '<path d="M-6 178 L222 178 L212 128 L4 128Z" fill="#fff"/>';
    for (var a = 0; a < 6; a++) s += '<path d="M' + (4 + a * 34.7) + ' 128 L' + (4 + a * 34.7 + 17.3) + ' 128 L' + (-6 + a * 38 + 19) + ' 178 L' + (-6 + a * 38) + ' 178Z" fill="#FFC94A"/>';
    for (var sc = 0; sc < 6; sc++) s += '<path d="M' + (-6 + sc * 38) + ' 178 q19 18 38 0Z" fill="' + (sc % 2 ? '#fff' : '#FFC94A') + '"/>';
    s += '<path d="M-6 178 L222 178 L212 128 L4 128Z" fill="none" stroke="#e0a21c" stroke-width="2"/><rect x="0" y="120" width="216" height="10" rx="5" fill="#e0577f"/>';
    // lemon on top
    s += '<g transform="translate(108 112)"><ellipse rx="22" ry="15" fill="#FFE04A"/><path d="M-22 0 q-8 -2 -10 -6 M22 0 q8 -2 10 -6" stroke="#f0c010" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M0 -14 q8 -12 18 -10 q-4 10 -18 10Z" fill="#2EC27E"/></g>';
    // pitcher + cups + lemons
    s += '<g transform="translate(46 220)"><rect x="0" y="0" width="34" height="50" rx="8" fill="#fff" opacity=".55"/><rect x="2" y="14" width="30" height="34" rx="6" fill="#FFE04A"/><rect x="2" y="14" width="30" height="5" fill="#fff" opacity=".6"/><circle cx="12" cy="30" r="7" fill="#FFF3A0" stroke="#f0c010" stroke-width="1.5"/><circle cx="23" cy="38" r="6" fill="#FFF3A0" stroke="#f0c010" stroke-width="1.5"/><path d="M34 8 q16 0 14 20 q-2 10 -14 8" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/><path d="M-3 2 L6 -6 L28 -6 L36 2Z" fill="#fff" opacity=".7"/></g>';
    [[110, 244], [128, 244], [146, 244]].forEach(function (c, i) { s += '<g transform="translate(' + c[0] + ' ' + c[1] + ')"><path d="M0 0 L16 0 L13 26 L3 26Z" fill="#fff" opacity=".85"/><path d="M2 8 L14 8 L13 26 L3 26Z" fill="#FFE04A"/><rect x="' + (i * 2 + 4) + '" y="-8" width="2.4" height="14" fill="#e0577f"/></g>'; });
    s += '<g transform="translate(162 252)"><ellipse rx="18" ry="12" fill="#FFE04A"/><ellipse cx="-4" cy="-4" rx="6" ry="3" fill="#fff" opacity=".5"/></g><g transform="translate(184 258)"><ellipse rx="14" ry="10" fill="#FFD43A"/></g>';
    // coin price tag
    s += '<g transform="translate(6 190) rotate(-8)"><circle r="17" fill="#FFC94A" stroke="#d9a21c" stroke-width="3"/><text y="6" font-family="Fredoka,sans-serif" font-size="18" font-weight="700" fill="#8a5d00" text-anchor="middle">$</text></g>';
    s += '</g>';
    // butterflies
    s += '<g class="sc-bob"><path d="M300 290 q-8 -10 -14 0 q8 6 14 0 M300 290 q8 -10 14 0 q-8 6 -14 0" fill="#FF7AA2"/></g><g class="sc-bob" style="animation-delay:-2s"><path d="M470 258 q-6 -8 -11 0 q6 5 11 0 M470 258 q6 -8 11 0 q-6 5 -11 0" fill="#FFC94A"/></g>';
    return wrap(s, defs);
  };

  S.canyon = function () {
    var defs = grad('sky', [[0, '#2a2f6b'], [.35, '#9a5fb0'], [.62, '#FF7AA2'], [.85, '#ffb066'], [1, '#FFC94A']]) +
      rad('sun', [[0, '#fff1a8', 1], [.4, '#ffc94a', .6], [1, '#ff7aa2', 0]]) +
      grad('gr1', [[0, '#3fd592'], [1, '#1c8a5c']], 1, 0) + grad('gr2', [[0, '#2aa872'], [1, '#14684a']], 1, 0) + grad('gr3', [[0, '#1b7d57'], [1, '#0e4a38']], 1, 0) +
      grad('rd1', [[0, '#ff7770'], [1, '#c23a46']], 1, 0) + grad('rd2', [[0, '#e0505a'], [1, '#8f2638']], 1, 0) + grad('rd3', [[0, '#a8384a'], [1, '#5a1a30']], 1, 0) +
      grad('sand', [[0, '#f2b878'], [1, '#c9805a']]) + grad('mesa', [[0, '#a35e9a'], [1, '#d48aa6']]);
    var s = '<rect width="800" height="400" fill="url(#@@sky)"/>' + stars(30, 77, 100);
    s += '<circle cx="400" cy="250" r="210" fill="url(#@@sun)"/><circle cx="400" cy="250" r="50" fill="#FFF0B0"/>';
    s += cloud(150, 70, 1.2, .55, 60, 8, '#ffb3cc') + cloud(620, 100, 1.3, .5, 56, 20, '#ffb3cc') + cloud(420, 50, .8, .5, 48, 40, '#ffc2d6');
    s += '<g class="sc-fly" style="animation-duration:34s"><g transform="translate(0 90)"><path class="sc-flap" d="M0 0 q10 -10 20 0 q10 -10 20 0" fill="none" stroke="#2a2f55" stroke-width="3" stroke-linecap="round"/></g></g>';
    // far mesas
    s += '<path d="M-10 270 L-10 200 L40 200 L52 188 L120 188 L132 200 L170 200 L170 260Z" fill="url(#@@mesa)" opacity=".8"/><path d="M520 270 L540 190 L600 190 L612 176 L700 176 L716 198 L810 198 L810 270Z" fill="url(#@@mesa)" opacity=".8"/>';
    // far candle pillars, trending up to the right, hazy
    var haze = '<g opacity=".7">', xs = [20, 60, 100, 140, 180, 600, 640, 680, 720, 760], hs = [[200, 262], [190, 250], [205, 262], [186, 240], [176, 236], [196, 262], [184, 250], [176, 256], [158, 244], [140, 238]];
    xs.forEach(function (x, i) { var g = [1, 1, 0, 1, 1, 0, 1, 1, 1, 1][i] ? 'gr3' : 'rd3'; haze += candleRock(x, 28, hs[i][0], hs[i][1], 18, 8, '#0e4a38', i % 2 ? '#2f1a40' : '#4a2a4a', g); });
    s += haze + '</g>';
    // valley floor + winding path
    s += '<path d="M-10 300 Q200 276 400 292 T810 290 L810 410 L-10 410Z" fill="url(#@@sand)"/>';
    s += '<path d="M360 405 Q330 360 400 340 T420 300 T410 288" fill="none" stroke="#ffe3b8" stroke-width="26" stroke-linecap="round" opacity=".5"/><path d="M360 405 Q330 360 400 340 T420 300 T410 288" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 9" stroke-linecap="round" opacity=".6"/>';
    // mid pillars (left wall + right wall)
    var L = [[-10, 52, 150, 300, 30, 16, 'gr2', '#14684a'], [44, 48, 190, 320, 24, 10, 'rd2', '#8f2638'], [96, 46, 120, 300, 28, 14, 'gr1', '#1c8a5c'], [146, 44, 214, 330, 20, 10, 'rd1', '#c23a46'], [196, 38, 176, 316, 22, 12, 'gr2', '#14684a']];
    var Rr = [[566, 40, 202, 322, 18, 12, 'rd2', '#8f2638'], [610, 44, 150, 308, 26, 14, 'gr1', '#1c8a5c'], [660, 46, 110, 312, 34, 12, 'gr2', '#14684a'], [712, 50, 168, 326, 22, 14, 'rd1', '#c23a46'], [764, 52, 96, 300, 30, 18, 'gr1', '#1c8a5c']];
    L.concat(Rr).forEach(function (c) { s += candleRock(c[0], c[1], c[2], c[3], c[4], c[5], c[7], '#5a1a30', c[6]); });
    // near foreground pillars
    s += candleRock(-18, 70, 226, 410, 40, 0, '#0e4a38', '#2c1230', 'gr3') + candleRock(738, 80, 206, 410, 52, 0, '#5a1a30', '#2c1230', 'rd3') + candleRock(690, 52, 262, 410, 28, 0, '#0e4a38', '#2c1230', 'gr3');
    // cacti, rocks, dust
    function cactus(x, y, sc) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')"><rect x="-6" y="-46" width="12" height="48" rx="6" fill="#2fa86a"/><path d="M6 -26 q16 0 16 -14" fill="none" stroke="#2fa86a" stroke-width="9" stroke-linecap="round"/><path d="M-6 -18 q-16 0 -16 -14" fill="none" stroke="#2fa86a" stroke-width="9" stroke-linecap="round"/><rect x="-2" y="-44" width="3" height="40" fill="#fff" opacity=".2"/></g>'; }
    s += cactus(300, 350, 1) + cactus(520, 340, .8) + '<ellipse cx="480" cy="374" rx="22" ry="9" fill="#a85a48"/><ellipse cx="474" cy="370" rx="12" ry="5" fill="#d98b6e"/><ellipse cx="260" cy="384" rx="14" ry="6" fill="#a85a48"/>';
    for (var d = 0; d < 14; d++) s += '<circle class="sc-tw" cx="' + (150 + d * 38) + '" cy="' + (310 + (d * 29) % 70) + '" r="1.6" fill="#ffe3b8" style="animation-delay:-' + (d % 5) + 's"/>';
    return wrap(s, defs);
  };

  S.docks = function () {
    var defs = grad('sky', [[0, '#7fc8ff'], [.6, '#d6ecff'], [1, '#ffe6cf']]) + rad('sun', [[0, '#fff6c8', 1], [.4, '#ffd98a', .5], [1, '#ffd98a', 0]]) +
      grad('sea', [[0, '#7fd0f5'], [.5, '#3f9be0'], [1, '#2467b5']]) + grad('brick', [[0, '#e8695c'], [1, '#b9473f']]) + grad('plank', [[0, '#c98b52'], [1, '#9a6234']]) +
      '<clipPath id="@@tk"><rect x="598" y="148" width="164" height="46" rx="4"/></clipPath>';
    var s = '<rect width="800" height="400" fill="url(#@@sky)"/><circle cx="470" cy="226" r="160" fill="url(#@@sun)"/><circle cx="470" cy="228" r="34" fill="#FFF0B8"/>';
    s += cloud(110, 70, 1.2, .9, 52, 6) + cloud(330, 110, .8, .8, 46, 20) + cloud(700, 54, 1, .85, 60, 12);
    s += bird(30, 70, 1, '#3a4a6a', 0) + bird(90, 50, .8, '#3a4a6a', 3) + bird(150, 96, .7, '#3a4a6a', 5);
    // far shore + cranes
    s += '<g opacity=".55">' + skyline(9, -10, 560, 236, 10, 40, 14, 30, '#7d9bc9', '#ffffff', 0) + '</g>';
    s += '<g stroke="#e8695c" stroke-width="3" fill="none" opacity=".85"><path d="M60 236 L60 160 L110 160 M110 160 L110 176 M60 160 L40 172"/><path d="M360 236 L360 150 L420 150 M420 150 L420 170"/></g>';
    // sea
    s += '<rect x="0" y="236" width="800" height="164" fill="url(#@@sea)"/>';
    s += '<g class="sc-wave" opacity=".55">';
    for (var i = 0; i < 10; i++) s += '<ellipse cx="' + (470 + (i % 2 ? 1 : -1) * (i * 3)) + '" cy="' + (244 + i * 9) + '" rx="' + (62 - i * 3.5) + '" ry="2" fill="#fff0b8"/>';
    s += '</g>';
    for (var w = 0; w < 14; w++) s += '<g class="sc-wave" style="animation-delay:-' + (w % 5) * 1.3 + 's"><path d="M' + ((w * 97) % 800) + ' ' + (262 + (w * 31) % 120) + ' q10 -6 20 0 t20 0" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/></g>';
    // boats with ticker flags
    function boat(x, y, sc, hull, cab, tick, col, dl) {
      return '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')"><g class="sc-bob" style="animation-delay:-' + dl + 's">' +
        '<rect x="-2" y="-120" width="4" height="120" fill="#5a4a3a"/>' +
        '<g class="sc-flag" style="animation-delay:-' + dl + 's"><path d="M2 -118 L52 -118 L44 -105 L52 -92 L2 -92Z" fill="' + col + '"/><text x="8" y="-100" font-family="Fredoka,sans-serif" font-size="11" font-weight="700" fill="#fff">' + tick + '</text></g>' +
        '<path d="M-60 -6 L60 -6 L46 22 L-44 22Z" fill="' + hull + '"/><rect x="-60" y="-10" width="120" height="6" rx="3" fill="#fff"/><rect x="-24" y="-34" width="38" height="26" rx="4" fill="' + cab + '"/><rect x="-18" y="-28" width="12" height="12" rx="2" fill="#bfe6ff"/><rect x="0" y="-28" width="12" height="12" rx="2" fill="#bfe6ff"/>' +
        '<ellipse cx="0" cy="26" rx="60" ry="5" fill="#fff" opacity=".35"/></g></g>';
    }
    s += boat(250, 292, .95, '#14213D', '#fff', 'BOBA ▲', '#2EC27E', 0) + boat(400, 332, 1.1, '#e0577f', '#FFE9A8', 'PIXL ▼', '#FF5A5F', 1.4) + boat(470, 272, .7, '#2f6db5', '#fff', 'ZOOM ▲', '#2EC27E', 2.6);
    // buoys
    s += '<g class="sc-bob" style="animation-delay:-1s"><circle cx="230" cy="276" r="7" fill="#FF5A5F"/><rect x="223" y="272" width="14" height="4" fill="#fff"/></g><g class="sc-bob" style="animation-delay:-3s"><circle cx="560" cy="300" r="6" fill="#FFC94A"/></g>';
    // pier + building
    s += '<rect x="520" y="296" width="290" height="14" fill="url(#@@plank)"/>';
    for (var q = 0; q < 12; q++) s += '<rect x="' + (530 + q * 24) + '" y="296" width="2" height="14" fill="#6e4222" opacity=".6"/>';
    for (var pst = 0; pst < 6; pst++) s += '<rect x="' + (536 + pst * 52) + '" y="310" width="9" height="92" fill="#6e4a2c"/><rect x="' + (536 + pst * 52) + '" y="326" width="9" height="3" fill="#fff" opacity=".2"/>';
    s += '<rect x="560" y="118" width="240" height="180" fill="url(#@@brick)"/><path d="M548 122 L680 84 L812 122Z" fill="#14213D"/><rect x="548" y="120" width="264" height="8" fill="#0d1730"/>';
    for (var by = 134; by < 292; by += 12) s += '<rect x="560" y="' + by + '" width="240" height="1.5" fill="#fff" opacity=".1"/>';
    // LED board
    s += '<rect x="590" y="138" width="180" height="62" rx="8" fill="#0d1730" stroke="#FFC94A" stroke-width="3"/><text x="598" y="147" font-family="Fredoka,sans-serif" font-size="7.5" font-weight="700" fill="#FFC94A" letter-spacing="1.5">LIVE QUOTES</text><circle class="sc-blink" cx="760" cy="143" r="2.5" fill="#FF5A5F"/>';
    var tk = [['BOBA', '24.10', '▲', '#2EC27E'], ['PIXL', '8.45', '▼', '#FF5A5F'], ['ZOOM', '31.77', '▲', '#2EC27E'], ['SNAK', '15.02', '▲', '#2EC27E'], ['KICK', '52.30', '▼', '#FF5A5F'], ['GRWN', '12.64', '▲', '#2EC27E']];
    var line = '';
    tk.forEach(function (t, k) { line += '<text x="' + (k * 112) + '" y="180" font-family="Fredoka,sans-serif" font-size="14" font-weight="700"><tspan fill="#fff">' + t[0] + '</tspan><tspan fill="' + t[3] + '"> ' + t[1] + ' ' + t[2] + '</tspan></text>'; });
    var line2 = line.replace(/x="(\d+)"/g, function (m, n) { return 'x="' + (+n + 672) + '"'; });
    s += '<g clip-path="url(#@@tk)"><g transform="translate(602 0)"><g class="sc-scroll" style="animation-duration:20s">' + '<rect x="0" y="170" width="1344" height="1" fill="none"/>' + line + line2 + '</g></g></g>';
    s += '<g clip-path="url(#@@tk)" opacity=".16"><rect x="598" y="150" width="164" height="3" fill="#fff"/><rect x="598" y="172" width="164" height="2" fill="#fff"/></g>';
    // windows + door + sign
    for (var wy = 214; wy < 280; wy += 36) for (var wx = 584; wx < 780; wx += 44) s += '<rect x="' + wx + '" y="' + wy + '" width="22" height="26" rx="11" fill="#FFE9A8" class="sc-glow" style="animation-delay:-' + ((wx + wy) % 4) + 's"/><rect x="' + (wx + 10.5) + '" y="' + wy + '" width="1.4" height="26" fill="#b9473f"/>';
    s += '<rect x="660" y="244" width="40" height="54" rx="6" fill="#3a2a2a"/><rect x="620" y="226" width="120" height="14" rx="4" fill="#FFC94A"/><text x="680" y="237" font-family="Fredoka,sans-serif" font-size="9" font-weight="700" fill="#14213D" text-anchor="middle">TRADING HALL</text>';
    // lamp posts, gulls, crates
    s += lamp(535, 296, 54, '#FFE9A8') + '<g transform="translate(520 270)"><rect width="30" height="26" fill="#c98b52"/><rect y="12" width="30" height="3" fill="#8a5a2c"/><rect x="13" width="3" height="26" fill="#8a5a2c"/></g>';
    s += '<g transform="translate(570 289)"><ellipse rx="9" ry="6" fill="#fff"/><circle cx="8" cy="-5" r="4" fill="#fff"/><path d="M11 -5 l6 2 l-6 1Z" fill="#FFC94A"/><path d="M-9 0 l-9 3" stroke="#d6dbe8" stroke-width="3"/></g>';
    return wrap(s, defs);
  };

  S.mountain = function () {
    var defs = grad('sky', [[0, '#b7d8ff'], [.55, '#e9defa'], [1, '#ffe6ec']]) + rad('sun', [[0, '#fff', .95], [.5, '#ffeedd', .4], [1, '#ffeedd', 0]]) +
      grad('pk1', [[0, '#dfe9fb'], [1, '#a9b9e0']]) + grad('pk2', [[0, '#b7c6ec'], [1, '#8497c9']]) + grad('pk3', [[0, '#8da0d6'], [1, '#6477b4']]) +
      grad('pond', [[0, '#8fd0f0'], [1, '#4d9fd4']]) + grad('hillm', [[0, '#6fbf8a'], [1, '#3f9468']]) + grad('mist', [[0, '#fff', 0], [.5, '#fff', .75], [1, '#fff', 0]], 1, 0);
    var s = '<rect width="800" height="400" fill="url(#@@sky)"/><circle cx="560" cy="110" r="150" fill="url(#@@sun)"/><circle cx="560" cy="110" r="46" fill="#fff" opacity=".9"/>';
    s += cloud(120, 80, 1.2, .9, 58, 10, '#fff') + cloud(420, 54, .9, .85, 62, 24, '#fff') + cloud(700, 120, 1, .8, 50, 34, '#fff');
    // peaks
    s += '<path d="M-20 270 L90 120 L140 190 L200 100 L300 240 L330 270Z" fill="url(#@@pk3)"/><path d="M200 100 L170 150 L196 142 L208 158 L228 138Z" fill="#fff"/>';
    s += '<path d="M240 280 L400 70 L470 170 L520 120 L690 290Z" fill="url(#@@pk1)"/><path d="M400 70 L352 140 L384 128 L402 150 L424 126 L446 138Z" fill="#fff"/><path d="M400 70 L446 138 L424 126 L470 170 L500 270 L430 200Z" fill="#8da0d6" opacity=".35"/>';
    s += '<path d="M520 290 L650 150 L700 200 L760 130 L830 250 L830 290Z" fill="url(#@@pk2)"/><path d="M760 130 L732 168 L752 160 L764 176 L782 156Z" fill="#fff"/>';
    s += '<path d="M90 120 L66 160 L88 154 L100 168 L118 148Z" fill="#fff"/>';
    // mist bands
    s += '<g class="sc-drift" style="animation-duration:70s"><rect x="-120" y="196" width="1040" height="22" rx="11" fill="url(#@@mist)"/></g><g class="sc-drift" style="animation-duration:56s;animation-delay:-20s"><rect x="-90" y="236" width="980" height="26" rx="13" fill="url(#@@mist)"/></g>';
    // green slopes + pines
    s += '<path d="M-10 296 Q150 236 300 280 T620 270 T810 286 L810 400 L-10 400Z" fill="url(#@@hillm)"/>';
    [[40, 300, 1], [78, 306, .8], [20, 320, .9], [720, 298, 1], [760, 306, .85], [690, 312, .75], [330, 292, .6]].forEach(function (p) { s += pine(p[0], p[1], p[2], '#2e7d5b', true); });
    // winding path
    s += '<path d="M470 402 Q330 372 420 346 T480 310 T430 286 T470 268" fill="none" stroke="#f0dcc0" stroke-width="22" stroke-linecap="round"/><path d="M470 402 Q330 372 420 346 T480 310 T430 286 T470 268" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round" opacity=".7"/>';
    // prayer flags between two poles
    s += '<rect x="196" y="190" width="5" height="130" rx="2" fill="#7a5a3c"/><rect x="598" y="170" width="5" height="150" rx="2" fill="#7a5a3c"/><circle cx="198" cy="188" r="5" fill="#FFC94A"/><circle cx="600" cy="168" r="5" fill="#FFC94A"/>';
    s += bunting(198, 192, 600, 172, 44, ['#5BB8FF', '#fff', '#FF5A5F', '#2EC27E', '#FFC94A'], 18, 18);
    s += bunting(198, 204, 120, 270, 20, ['#FF7AA2', '#FFC94A', '#5BB8FF'], 6, 13);
    // pond (foreground right) + stones + lily pads
    s += '<ellipse cx="610" cy="360" rx="190" ry="42" fill="#fff" opacity=".35"/><ellipse cx="610" cy="360" rx="180" ry="36" fill="url(#@@pond)"/><ellipse cx="610" cy="350" rx="120" ry="12" fill="#fff" opacity=".25"/>';
    s += '<ellipse class="sc-ripple" cx="650" cy="362" rx="40" ry="9" fill="none" stroke="#fff" stroke-width="2"/><ellipse class="sc-ripple" style="animation-delay:-2.2s" cx="650" cy="362" rx="40" ry="9" fill="none" stroke="#fff" stroke-width="2"/>';
    [[540, 372, '#ff9fbd'], [590, 380, '#8be0b0'], [700, 366, '#8be0b0']].forEach(function (l) { s += '<g class="sc-bob"><ellipse cx="' + l[0] + '" cy="' + l[1] + '" rx="18" ry="6" fill="#2EC27E"/><circle cx="' + (l[0] + 3) + '" cy="' + (l[1] - 4) + '" r="5" fill="' + l[2] + '"/></g>'; });
    s += '<g transform="translate(730 340)"><ellipse cx="0" cy="26" rx="34" ry="6" fill="#14213D" opacity=".18"/><ellipse cx="0" cy="16" rx="30" ry="12" fill="#98a2b8"/><ellipse cx="0" cy="2" rx="22" ry="10" fill="#aab4c9"/><ellipse cx="0" cy="-8" rx="14" ry="8" fill="#bcc5d8"/><ellipse cx="-4" cy="-10" rx="5" ry="3" fill="#fff" opacity=".5"/></g>';
    // stone lantern
    s += '<g transform="translate(110 316)"><rect x="-4" y="0" width="8" height="30" fill="#9aa4ba"/><rect x="-14" y="-12" width="28" height="14" rx="3" fill="#b4bdd0"/><rect x="-7" y="-9" width="14" height="8" fill="#FFD27A" class="sc-glow"/><path d="M-20 -12 L0 -26 L20 -12Z" fill="#8a94ac"/></g>';
    s += bird(40, 60, .9, '#6a7aa8', 1) + bird(100, 40, .7, '#6a7aa8', 3);
    return wrap(s, defs);
  };

  S.observatory = function () {
    var defs = grad('sky', [[0, '#0a1230'], [.55, '#1d2a66'], [1, '#4a3a8c']]) + rad('moon', [[0, '#fff8d8', 1], [.3, '#ffeeb0', .35], [1, '#ffeeb0', 0]]) +
      grad('hill', [[0, '#1f3a5c'], [1, '#12233d']]) + grad('dome', [[0, '#eef2ff'], [1, '#aab6e6']], 1, 1) + grad('wall', [[0, '#e4e9fb'], [1, '#b7c1e6']]) + grad('cone', [[0, '#ffb86a'], [1, '#e0883a']]);
    var s = '<rect width="800" height="400" fill="url(#@@sky)"/>' + stars(90, 31, 230, true);
    s += '<circle cx="690" cy="76" r="90" fill="url(#@@moon)"/><circle cx="690" cy="76" r="30" fill="#FFF6D2"/><circle cx="680" cy="68" r="6" fill="#e8dcae" opacity=".7"/><circle cx="700" cy="86" r="4" fill="#e8dcae" opacity=".7"/>';
    // constellations: call hockey stick (gold) and put (pink)
    function con(pts, col, label, lx, ly) {
      var d = 'M' + pts.map(function (p) { return p.join(' '); }).join(' L'), t = '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="1.6" stroke-dasharray="3 5" opacity=".75"/>';
      pts.forEach(function (p, i) { t += '<g class="sc-tw" style="animation-delay:-' + i * .6 + 's"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="' + col + '" opacity=".18"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.2" fill="#fff"/></g>'; });
      return t + '<text x="' + lx + '" y="' + ly + '" font-family="Fredoka,sans-serif" font-size="11" font-weight="700" fill="' + col + '" opacity=".9">' + label + '</text>';
    }
    s += con([[440, 120], [490, 120], [540, 120], [590, 90], [630, 40]], '#FFC94A', 'CALL', 442, 138);
    s += con([[40, 46], [84, 82], [124, 118], [176, 118], [226, 118]], '#FF7AA2', 'PUT', 150, 136);
    s += '<path d="M440 120 L540 120" stroke="#FFC94A" stroke-width="0" /><line x1="425" y1="120" x2="640" y2="120" stroke="#fff" stroke-opacity=".12" stroke-dasharray="2 6"/>';
    // hill + observatory
    s += '<path d="M-10 316 Q200 262 420 300 T810 292 L810 400 L-10 400Z" fill="url(#@@hill)"/>';
    s += '<g transform="translate(330 0)">';
    s += '<rect x="20" y="214" width="150" height="100" rx="4" fill="url(#@@wall)"/><rect x="14" y="304" width="162" height="12" rx="3" fill="#8f9bcb"/>';
    s += '<g transform="translate(95 214)"><g class="sc-sway" style="animation-duration:9s"><rect x="14" y="-80" width="16" height="20" rx="3" fill="#6b78b0" transform="rotate(-38 22 -70)"/><rect x="-6" y="-94" width="34" height="18" rx="4" fill="#4d5a96" transform="rotate(-38 10 -84)"/></g>';
    s += '<path d="M-70 0 A70 70 0 0 1 70 0Z" fill="url(#@@dome)"/><path d="M-70 0 A70 70 0 0 1 70 0Z" fill="none" stroke="#8f9bcb" stroke-width="3"/><path d="M-6 -70 L6 -70 L16 0 L-16 0Z" fill="#14213D" opacity=".9"/><path d="M-6 -69 L6 -69 L16 -2 L-16 -2Z" fill="#2a3a7c"/>';
    for (var r = -50; r < 60; r += 22) s += '<path d="M' + r + ' -4 Q' + (r * .9) + ' -40 ' + (r * .5) + ' -62" fill="none" stroke="#8f9bcb" stroke-width="1.5" opacity=".6"/>';
    s += '<circle cx="0" cy="-74" r="5" fill="#FFC94A"/></g>';
    s += '<rect x="86" y="268" width="38" height="46" rx="19" fill="#2a2f66"/><circle cx="116" cy="292" r="2.5" fill="#FFC94A"/>';
    [[38, 236], [38, 270], [136, 236], [136, 270]].forEach(function (w, i) { s += '<rect x="' + w[0] + '" y="' + w[1] + '" width="22" height="22" rx="11" fill="#FFE9A8" class="sc-glow" style="animation-delay:-' + i * .8 + 's"/>'; });
    s += '</g>';
    // path lights
    s += '<path d="M425 402 Q440 350 425 316" fill="none" stroke="#3a4a7c" stroke-width="22" stroke-linecap="round"/>';
    [[395, 356], [455, 340], [388, 384]].forEach(function (p, i) { s += '<circle class="sc-glow" cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="#FFE9A8" opacity=".35" style="animation-delay:-' + i + 's"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#FFE9A8"/>'; });
    // ice cream cart (right)
    s += '<g transform="translate(620 300)"><ellipse cx="40" cy="64" rx="64" ry="8" fill="#000" opacity=".25"/>';
    s += '<rect x="30" y="-62" width="4" height="70" fill="#d6dcf0"/><path d="M-26 -50 Q40 -100 106 -50Z" fill="#fff"/>';
    for (var u = 0; u < 6; u += 2) s += '<path d="M40 -76 L' + (-26 + u * 22) + ' -50 L' + (-26 + (u + 1) * 22) + ' -50Z" fill="#FF7AA2"/>';
    s += '<path d="M-26 -50 Q40 -100 106 -50Z" fill="none" stroke="#FF7AA2" stroke-width="2"/><rect x="-6" y="-8" width="92" height="52" rx="8" fill="#fff"/><rect x="-6" y="-8" width="92" height="12" rx="6" fill="#FF7AA2"/><rect x="2" y="12" width="76" height="22" rx="4" fill="#bfe6ff"/>';
    s += '<circle cx="8" cy="52" r="12" fill="#2a2f55"/><circle cx="8" cy="52" r="5" fill="#9aa3c9"/><circle cx="72" cy="52" r="12" fill="#2a2f55"/><circle cx="72" cy="52" r="5" fill="#9aa3c9"/>';
    s += '<g transform="translate(12 -34)"><path d="M0 0 L16 0 L8 34Z" fill="url(#@@cone)"/><circle cx="8" cy="-4" r="11" fill="#FF7AA2"/><circle cx="8" cy="-16" r="8" fill="#fff"/><circle cx="5" cy="-18" r="2.5" fill="#fff" opacity=".6"/><path class="sc-drip" d="M14 0 q2 6 0 10" stroke="#FF7AA2" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
    s += '<g transform="translate(52 -26)"><path d="M0 0 L14 0 L7 28Z" fill="url(#@@cone)"/><circle cx="7" cy="-3" r="10" fill="#8be0b0"/><circle cx="7" cy="-13" r="7" fill="#FFE9A8"/></g></g>';
    // fireflies
    for (var ff = 0; ff < 12; ff++) s += '<circle class="sc-tw" cx="' + (30 + ff * 62) + '" cy="' + (290 + (ff * 37) % 90) + '" r="2" fill="#d8ff8a" style="animation-delay:-' + (ff % 4) + 's"/>';
    return wrap(s, defs);
  };

  S.tower = function () {
    var defs = grad('sky', [[0, '#1a1236'], [.45, '#4a2a6a'], [.8, '#b04a6a'], [1, '#ff9a5a']]) + grad('storm', [[0, '#2a2146'], [1, '#463a6e']]) +
      grad('body', [[0, '#4a5f9c'], [.5, '#2d3e72'], [1, '#18244a']], 1, 0) + grad('city', [[0, '#2d2a5e'], [1, '#1a1a42']]) +
      rad('glow', [[0, '#ffd27a', .55], [1, '#ffd27a', 0]]);
    var s = '<rect width="800" height="400" fill="url(#@@sky)"/>';
    // storm clouds
    [[80, 40, 1.8], [330, 20, 2.1], [560, 30, 2], [740, 60, 1.6], [200, 90, 1.5], [450, 84, 1.4]].forEach(function (c, i) {
      s += '<g transform="translate(' + c[0] + ' ' + c[1] + ') scale(' + c[2] + ')"><g class="sc-drift" style="animation-duration:' + (50 + i * 7) + 's;animation-delay:-' + i * 9 + 's"><ellipse cx="0" cy="8" rx="80" ry="22" fill="#241a44"/><circle cx="-30" cy="-6" r="28" fill="#2f2352"/><circle cx="8" cy="-16" r="34" fill="#392c64"/><circle cx="46" cy="-2" r="26" fill="#2f2352"/></g></g>';
    });
    // lightning
    s += '<rect class="sc-flash" width="800" height="400" fill="#fff"/>';
    s += '<g class="sc-bolt"><path d="M170 70 L146 140 L170 138 L140 220 L196 126 L170 128 L190 70Z" fill="#fff6c0"/><path d="M170 70 L146 140 L170 138 L140 220 L196 126 L170 128 L190 70Z" fill="none" stroke="#FFC94A" stroke-width="2"/></g>';
    s += '<g class="sc-bolt" style="animation-delay:-3.4s"><path d="M690 80 L672 134 L690 132 L668 196 L708 120 L690 122 L704 80Z" fill="#fff6c0"/></g>';
    // far city
    s += skyline(41, -10, 810, 352, 50, 150, 22, 44, '#2a2552', '#FFD27A', .2);
    s += skyline(57, -10, 810, 372, 36, 100, 26, 50, '#1a1a42', '#FFC94A', .26);
    // the tower (placed right so cast stands left)
    s += '<g transform="translate(560 0)"><ellipse cx="0" cy="250" rx="150" ry="170" fill="url(#@@glow)"/>';
    s += '<rect x="-4" y="-40" width="8" height="80" fill="#9aa6d0"/><circle class="sc-blink" cx="0" cy="-42" r="4.5" fill="#FF5A5F"/><circle cx="0" cy="-42" r="14" fill="#FF5A5F" opacity=".25" class="sc-blink"/>';
    s += '<path d="M-26 40 L26 40 L34 70 L-34 70Z" fill="#3b4c86"/><rect x="-34" y="70" width="68" height="70" fill="url(#@@body)"/><path d="M-48 140 L48 140 L40 150 L-40 150Z" fill="#5a6fb0"/>';
    s += '<rect x="-48" y="150" width="96" height="120" fill="url(#@@body)"/><rect x="-62" y="270" width="124" height="130" fill="url(#@@body)"/>';
    s += '<rect x="-34" y="70" width="10" height="70" fill="#fff" opacity=".12"/><rect x="-48" y="150" width="10" height="120" fill="#fff" opacity=".1"/><rect x="-62" y="270" width="12" height="130" fill="#fff" opacity=".08"/>';
    var r = R(3), wx, wy;
    function wins(x0, x1, y0, y1, dx, dy) { for (wy = y0; wy < y1; wy += dy) for (wx = x0; wx < x1; wx += dx) { s += '<rect ' + (r() < .08 ? 'class="sc-tw" style="animation-delay:-' + f1(r() * 3) + 's" ' : '') + 'x="' + wx + '" y="' + wy + '" width="7" height="9" rx="1.5" fill="' + (r() < .72 ? '#FFD27A' : '#2a3a70') + '"/>'; } }
    wins(-26, 28, 78, 134, 12, 15); wins(-40, 42, 158, 264, 12, 15); wins(-54, 56, 280, 396, 13, 16);
    s += '<rect x="-12" y="378" width="24" height="22" rx="10" fill="#FFD27A"/>';
    s += '<g transform="translate(0 152)"><rect x="-46" y="-6" width="92" height="12" rx="4" fill="#FF5A5F"/><text y="3.5" font-family="Fredoka,sans-serif" font-size="9" font-weight="700" fill="#fff" text-anchor="middle" letter-spacing="1.5">BOSS TOWER</text></g></g>';
    s += '<rect x="0" y="372" width="800" height="30" fill="#12123a"/>';
    // rain
    s += '<g opacity=".35" stroke="#bcd0ff" stroke-width="1.4" stroke-linecap="round">';
    for (var i = 0; i < 40; i++) s += '<line class="sc-rain" x1="' + ((i * 53) % 800) + '" y1="' + ((i * 71) % 380) + '" x2="' + (((i * 53) % 800) - 5) + '" y2="' + (((i * 71) % 380) + 14) + '" style="animation-delay:-' + f1((i % 9) * .1) + 's"/>';
    s += '</g>';
    return wrap(s, defs);
  };

  S.finale = function () {
    var defs = grad('sky', [[0, '#0a0f2c'], [.5, '#2a2a6e'], [.85, '#8a3a8a'], [1, '#FF7AA2']]) + rad('glow', [[0, '#FF7AA2', .6], [1, '#FF7AA2', 0]]) + grad('roof', [[0, '#3a4170'], [1, '#1c2247']]);
    var s = '<rect width="800" height="400" fill="url(#@@sky)"/>' + stars(70, 5, 220, true) + '<ellipse cx="400" cy="320" rx="520" ry="150" fill="url(#@@glow)"/>';
    s += '<circle cx="90" cy="70" r="26" fill="#FFF3C8"/><circle cx="100" cy="64" r="22" fill="#0a0f2c" opacity=".9"/>';
    // fireworks
    function burst(cx, cy, r, col, col2, delay, n) {
      var t = '<g transform="translate(' + cx + ' ' + cy + ')"><g class="sc-burst" style="animation-delay:-' + delay + 's">';
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), cc = i % 2 ? col : col2;
        t += '<line x1="' + f1(c * r * .35) + '" y1="' + f1(sn * r * .35) + '" x2="' + f1(c * r * .82) + '" y2="' + f1(sn * r * .82) + '" stroke="' + cc + '" stroke-width="3" stroke-linecap="round"/><circle cx="' + f1(c * r) + '" cy="' + f1(sn * r) + '" r="3.4" fill="' + cc + '"/>';
      }
      return t + '</g></g>';
    }
    s += burst(150, 120, 70, '#FFC94A', '#fff', 0, 14) + burst(330, 70, 56, '#FF7AA2', '#fff', 1.2, 12) + burst(560, 110, 78, '#5BB8FF', '#fff', 2.2, 16) + burst(690, 60, 52, '#2EC27E', '#FFC94A', .6, 12) + burst(450, 150, 46, '#FF5A5F', '#FFC94A', 2.9, 10);
    // skyline
    s += skyline(88, -10, 810, 312, 40, 140, 24, 50, '#2a2f66', '#FFD27A', .24) + skyline(91, -10, 810, 348, 28, 90, 28, 52, '#1b1f4d', '#FFC94A', .28);
    // rooftop ledge
    s += '<path d="M0 340 L800 340 L800 400 L0 400Z" fill="url(#@@roof)"/><rect x="0" y="334" width="800" height="12" fill="#4a5290"/><rect x="0" y="334" width="800" height="3" fill="#fff" opacity=".2"/>';
    for (var b = 0; b < 800; b += 40) s += '<rect x="' + b + '" y="346" width="2" height="54" fill="#0e1330" opacity=".4"/>';
    // string lights
    var cols = ['#FFC94A', '#FF7AA2', '#5BB8FF', '#2EC27E', '#FF5A5F'];
    function strand(x1, x2, y, sag) { var t = '<path d="M' + x1 + ' ' + y + ' Q' + ((x1 + x2) / 2) + ' ' + (y + sag * 2) + ' ' + x2 + ' ' + y + '" fill="none" stroke="#14213D" stroke-width="2"/>'; for (var i = 1; i < 12; i++) { var tt = i / 12, px = x1 + (x2 - x1) * tt, py = y + 2 * sag * tt * (1 - tt) * 1 * 1; t += '<circle class="sc-glow" cx="' + f1(px) + '" cy="' + f1(py + 4) + '" r="9" fill="' + cols[i % 5] + '" opacity=".3" style="animation-delay:-' + (i % 4) + 's"/><circle cx="' + f1(px) + '" cy="' + f1(py + 4) + '" r="3.4" fill="' + cols[i % 5] + '"/>'; } return t; }
    s += strand(0, 400, 296, 26) + strand(400, 800, 296, 26);
    s += '<g transform="translate(630 236)"><rect x="-120" y="-20" width="240" height="34" rx="10" fill="#FFC94A"/><rect x="-120" y="-20" width="240" height="34" rx="10" fill="none" stroke="#fff" stroke-width="3"/><text y="3" font-family="Fredoka,sans-serif" font-size="19" font-weight="700" fill="#14213D" text-anchor="middle" letter-spacing="1.5">WALL STREET WIZ</text><path d="M-120 -4 L-136 -4 L-128 6 L-136 16 L-120 16Z" fill="#FF7AA2"/><path d="M120 -4 L136 -4 L128 6 L136 16 L120 16Z" fill="#FF7AA2"/></g>';
    // confetti
    var cr = R(99), cc = ['#FFC94A', '#FF7AA2', '#5BB8FF', '#2EC27E', '#FF5A5F', '#fff'];
    for (var c = 0; c < 46; c++) s += '<rect class="sc-fall" x="' + f1(cr() * 800) + '" y="' + f1(cr() * 330) + '" width="' + f1(5 + cr() * 5) + '" height="' + f1(3 + cr() * 5) + '" rx="1" fill="' + cc[c % 6] + '" style="animation-duration:' + f1(5 + cr() * 5) + 's;animation-delay:-' + f1(cr() * 9) + 's"/>';
    return wrap(s, defs);
  };

  S.desk = function () {
    var defs = grad('wall', [[0, '#7c6cd8'], [1, '#a68cf0']]) + grad('win', [[0, '#101a45'], [1, '#3a3a8c']]) + grad('deskg', [[0, '#d99a5b'], [1, '#a8683a']]) + grad('floor', [[0, '#6a5ab8'], [1, '#4a3d94']]) +
      rad('lamp', [[0, '#ffe9a8', .7], [1, '#ffe9a8', 0]]) + grad('scr', [[0, '#0f1a33'], [1, '#162548']]);
    var s = '<rect width="800" height="400" fill="url(#@@wall)"/>';
    for (var i = 0; i < 800; i += 40) s += '<rect x="' + i + '" y="0" width="14" height="330" fill="#fff" opacity=".05"/>';
    // window with night city + curtains
    s += '<g transform="translate(60 26)"><rect width="190" height="130" rx="10" fill="#fff"/><rect x="8" y="8" width="174" height="114" rx="6" fill="url(#@@win)"/>' + '<g transform="translate(8 8)" clip-path="none">' + stars(14, 3, 50).replace(/cx="(\d+(\.\d)?)"/g, function (m, n) { return 'cx="' + f1((+n) % 170) + '"'; }) + '</g>';
    s += '<g transform="translate(8 8) scale(.217 .25)">' + skyline(3, 0, 800, 456, 80, 280, 30, 56, '#1b1f55', '#FFD27A', .3).replace(/class="sc-tw" /g, '') + '</g>';
    s += '<rect x="95" y="8" width="3" height="114" fill="#fff"/><rect x="8" y="62" width="174" height="3" fill="#fff"/><path d="M-8 -6 Q18 70 -4 140 L30 140 Q40 60 32 -6Z" fill="#FF7AA2"/><path d="M198 -6 Q172 70 194 140 L160 140 Q150 60 158 -6Z" fill="#FF7AA2"/><rect x="-14" y="-12" width="218" height="8" rx="4" fill="#FFC94A"/></g>';
    // shelf with trophy/plant/poster
    s += '<g transform="translate(610 108)"><rect width="110" height="8" rx="3" fill="#b8763c"/><g transform="translate(14 -30)"><path d="M0 0 H22 V12 Q22 22 11 24 Q0 22 0 12Z" fill="#FFC94A"/><rect x="8" y="24" width="6" height="8" fill="#FFC94A"/><rect x="2" y="32" width="18" height="4" rx="2" fill="#d9a21c"/></g><g transform="translate(60 -26)"><rect width="30" height="26" rx="4" fill="#FF7AA2"/><path d="M15 2 q-14 -4 -10 -16 q10 4 10 16 q10 -14 14 -6 q-2 12 -14 6Z" fill="#2EC27E"/></g></g>';
    s += '<g transform="translate(268 30) rotate(-3)"><rect width="84" height="104" rx="6" fill="#fff"/><rect x="6" y="6" width="72" height="92" rx="4" fill="#14213D"/><path d="M14 80 L30 62 L42 70 L58 40 L72 30" fill="none" stroke="#2EC27E" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><text x="42" y="26" font-family="Fredoka,sans-serif" font-size="11" font-weight="700" fill="#FFC94A" text-anchor="middle">TO THE</text><text x="42" y="92" font-family="Fredoka,sans-serif" font-size="10" font-weight="700" fill="#fff" text-anchor="middle">MOON</text></g>';
    // string lights
    s += '<path d="M0 20 Q200 70 400 20 T800 20" fill="none" stroke="#14213D" stroke-width="2" opacity=".6"/>';
    for (var l = 0; l < 14; l++) { var tx = 30 + l * 56, ty = 20 + Math.sin(l * .9) * 0 + (l % 2 ? 22 : 30); s += '<circle class="sc-glow" cx="' + tx + '" cy="' + ty + '" r="8" fill="' + ['#FFC94A', '#FF7AA2', '#5BB8FF', '#2EC27E'][l % 4] + '" opacity=".35" style="animation-delay:-' + (l % 4) + 's"/><circle cx="' + tx + '" cy="' + ty + '" r="3" fill="' + ['#FFC94A', '#FF7AA2', '#5BB8FF', '#2EC27E'][l % 4] + '"/>'; }
    // desk + monitors
    s += '<rect x="0" y="330" width="800" height="70" fill="url(#@@floor)"/><ellipse cx="200" cy="372" rx="190" ry="20" fill="#FF7AA2" opacity=".35"/>';
    s += '<rect x="400" y="268" width="400" height="14" rx="4" fill="url(#@@deskg)"/><rect x="420" y="282" width="12" height="118" fill="#a8683a"/><rect x="770" y="282" width="12" height="118" fill="#a8683a"/><rect x="420" y="282" width="362" height="6" fill="#000" opacity=".15"/>';
    function monitor(x, y, w, h, seed, up) {
      var t = '<g transform="translate(' + x + ' ' + y + ')"><rect x="' + (w / 2 - 5) + '" y="' + h + '" width="10" height="' + (268 - y - h) + '" fill="#2a2f55"/><rect x="' + (w / 2 - 26) + '" y="' + (262 - y) + '" width="52" height="7" rx="3" fill="#2a2f55"/><rect width="' + w + '" height="' + h + '" rx="8" fill="#14213D"/><rect x="5" y="5" width="' + (w - 10) + '" height="' + (h - 10) + '" rx="4" fill="url(#@@scr)"/>', rr = R(seed), px = 14, py = h * .55;
      for (var k = 0; k < 12; k++) {
        var o = py, c = py + (up ? -1 : 1) * (rr() * 10 - 3), hi = Math.min(o, c) - rr() * 6, lo = Math.max(o, c) + rr() * 6, col = c <= o ? '#2EC27E' : '#FF5A5F';
        t += '<line x1="' + px + '" y1="' + f1(hi) + '" x2="' + px + '" y2="' + f1(lo) + '" stroke="' + col + '" stroke-width="1.4"/><rect x="' + (px - 3.5) + '" y="' + f1(Math.min(o, c)) + '" width="7" height="' + f1(Math.max(2, Math.abs(c - o))) + '" fill="' + col + '"/>';
        py = c; px += (w - 28) / 11;
      }
      t += '<path class="sc-draw" d="M12 ' + (h * .6) + ' L' + (w * .3) + ' ' + (h * .5) + ' L' + (w * .5) + ' ' + (h * .56) + ' L' + (w * .72) + ' ' + (h * .36) + ' L' + (w - 12) + ' ' + (h * .26) + '" fill="none" stroke="#FFC94A" stroke-width="2"/><circle class="sc-blink" cx="' + (w - 12) + '" cy="' + (h - 8) + '" r="1.8" fill="#2EC27E"/></g>';
      return t;
    }
    s += monitor(450, 150, 150, 92, 1, true) + monitor(620, 170, 130, 78, 4, false);
    // lamp (glow), mug with steam, plant, headphones, sneakers
    s += '<g transform="translate(748 200)"><circle cx="0" cy="-20" r="80" fill="url(#@@lamp)" class="sc-glow"/><rect x="-2" y="-8" width="4" height="76" fill="#2a2f55"/><path d="M-22 -2 Q0 -34 22 -2Z" fill="#FFC94A"/><rect x="-16" y="64" width="32" height="5" rx="2" fill="#2a2f55"/></g>';
    s += '<g transform="translate(436 246)"><rect width="22" height="22" rx="4" fill="#fff"/><path d="M22 6 q10 0 10 8 q0 6 -10 6" fill="none" stroke="#fff" stroke-width="3"/><rect y="2" width="22" height="4" fill="#FF7AA2" opacity=".6"/>' +
      '<path class="sc-steam" d="M6 -2 q-4 -6 0 -12 q4 -6 0 -12" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path class="sc-steam" style="animation-delay:-1.6s" d="M14 -2 q-4 -6 0 -12 q4 -6 0 -12" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>';
    s += '<g transform="translate(790 340)"><path d="M-14 0 L-18 -22 L18 -22 L14 0Z" fill="#e0883a"/><circle cx="-6" cy="-34" r="14" fill="#2EC27E"/><circle cx="8" cy="-40" r="16" fill="#3fd592"/><circle cx="-2" cy="-52" r="12" fill="#2EC27E"/></g>';
    s += '<g transform="translate(246 350)"><path d="M0 0 Q0 -22 22 -22 Q44 -22 44 0" fill="none" stroke="#14213D" stroke-width="5"/><rect x="-6" y="-8" width="12" height="18" rx="5" fill="#FF7AA2"/><rect x="38" y="-8" width="12" height="18" rx="5" fill="#FF7AA2"/></g>';
    s += '<g transform="translate(330 372)"><path d="M0 0 L8 -14 L22 -14 Q40 -12 44 0Z" fill="#FFC94A"/><rect y="0" width="44" height="6" rx="3" fill="#fff"/></g>';
    return wrap(s, defs);
  };

  // where the on-screen cast should stand so it doesn't cover the scene's focal point
  Sc.meta = {
    intro: { cast: 'c' }, lemonade: { cast: 'l' }, canyon: { cast: 'c' }, docks: { cast: 'l' }, mountain: { cast: 'l' },
    observatory: { cast: 'l' }, tower: { cast: 'l' }, finale: { cast: 'l' }, desk: { cast: 'l' }
  };
  Sc.names = Object.keys(S);
  Sc.has = function (n) { return !!S[n]; };
  Sc.render = function (name) {
    var fn = S[name] || S.intro, id = 'sc' + (++uidN) + '_';
    return fn().replace(/@@/g, id);
  };
})();
