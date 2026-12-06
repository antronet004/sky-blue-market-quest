/* Sky Blue character + supporting cast, hand-built inline SVG */
(function () {
  'use strict';
  var G = window.Game, uid = 0;
  var SKIN = '#B9794C', SKIN_D = '#9A603A';

  function braid(sx, sy, ex, ey, wob, bead, idx, cls) {
    // curve outward (away from the face) first, then fall in toward the chest
    var dir = sx < 120 ? -1 : 1;
    var c1x = sx + dir * 12 + wob, c1y = sy + 60, c2x = ex + dir * 6 - wob, c2y = ey - 60;
    var d = 'M' + sx + ' ' + sy + ' C' + c1x + ' ' + c1y + ' ' + c2x + ' ' + c2y + ' ' + ex + ' ' + ey;
    var bc = bead === 'rainbow' ? ['#FF5A5F', '#FFC94A', '#2EC27E', '#5BB8FF', '#a77bff', '#FF7AA2'][idx % 6] : bead;
    return '<g class="sk-braid ' + cls + '" style="transform-origin:' + sx + 'px ' + sy + 'px">' +
      '<path d="' + d + '" fill="none" stroke="#0e0a09" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="' + d + '" fill="none" stroke="#3a302b" stroke-width="7" stroke-dasharray="2.4 2.6"/>' +
      '<path d="' + d + '" fill="none" stroke="#6b5c54" stroke-width="1.2" stroke-dasharray="2.4 2.6" transform="translate(-1.6,0)" opacity=".55"/>' +
      '<circle cx="' + ex + '" cy="' + (ey + 3) + '" r="4.2" fill="' + bc + '" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>' +
      '<circle cx="' + (ex - 1.2) + '" cy="' + (ey + 1.8) + '" r="1.2" fill="#fff" opacity=".7"/>' +
      '<path d="M' + ex + ' ' + (ey + 7) + ' l0 5" stroke="#0e0a09" stroke-width="3.4" stroke-linecap="round"/></g>';
  }

  function eyes(expr, id) {
    var o = '';
    function eye(cx, look) {
      var lx = look ? look[0] : 0, ly = look ? look[1] : 0, big = (expr === 'shocked' || expr === 'excited') ? 1.15 : 1;
      var rx = 5.4 * big, ry = 6.4 * big;
      var s = '';
      if (expr === 'shocked') s += '<ellipse cx="' + cx + '" cy="99" rx="8" ry="9" fill="#fff" stroke="#3b2418" stroke-width="1"/>';
      s += '<ellipse cx="' + (cx + lx) + '" cy="' + (99 + ly) + '" rx="' + (expr === 'shocked' ? 3.6 : rx) + '" ry="' + (expr === 'shocked' ? 4.4 : ry) + '" fill="url(#' + id + 'eye)"/>';
      s += '<circle cx="' + (cx + lx - 1.8) + '" cy="' + (96.5 + ly) + '" r="' + (expr === 'excited' ? 2.2 : 1.9) + '" fill="#fff"/><circle cx="' + (cx + lx + 2) + '" cy="' + (101.5 + ly) + '" r="1" fill="#fff" opacity=".8"/>';
      if (expr === 'excited') s += '<path d="M' + (cx + lx + 1.5) + ' 94 l.9 1.9 2 .3 -1.5 1.4 .4 2 -1.8 -1 -1.8 1 .4 -2 -1.5 -1.4 2 -.3z" fill="#fff" opacity=".9" transform="scale(.7) translate(' + ((cx + lx + 1.5) * .43) + ' ' + 40 + ')" style="display:none"/>';
      // upper lid / lashes
      s += '<path d="M' + (cx - 7) + ' ' + (95.5 + (expr === 'worried' ? 1 : 0)) + ' Q' + cx + ' ' + (91 - (big > 1 ? 3 : 0)) + ' ' + (cx + 7) + ' ' + (95.5) + '" fill="none" stroke="#150c08" stroke-width="2.2" stroke-linecap="round"/>';
      s += '<path d="M' + (cx + (cx < 120 ? -7 : 7)) + ' 95.5 l' + (cx < 120 ? -2.6 : 2.6) + ' -1.6" stroke="#150c08" stroke-width="1.6" stroke-linecap="round"/>';
      return s;
    }
    var look = expr === 'thinking' ? [2.2, -2.4] : null;
    o += eye(105, look) + eye(135, look);
    return '<g class="sk-eyes">' + o + '</g>';
  }

  function brows(expr) {
    var p = {
      happy: ['M96 84 Q104 79 113 82', 'M127 82 Q136 79 144 84'],
      thinking: ['M96 82 Q104 78 113 81', 'M127 75 Q136 70 144 77'],
      excited: ['M96 80 Q104 74 113 78', 'M127 78 Q136 74 144 80'],
      worried: ['M96 88 Q105 85 113 79', 'M127 79 Q135 85 144 88'],
      shocked: ['M96 78 Q104 72 113 76', 'M127 76 Q136 72 144 78'],
      proud: ['M96 80 Q104 76 113 79', 'M127 79 Q136 76 144 80']
    }[expr] || [];
    return '<g fill="none" stroke="#1b110c" stroke-width="3.2" stroke-linecap="round">' + p.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</g>';
  }

  function mouth(expr) {
    var lip = '#8a3d3a';
    switch (expr) {
      case 'excited':
        return '<path d="M105 115 Q120 136 135 115 Q120 121 105 115Z" fill="#7a2626"/><path d="M107 116 Q120 121.5 133 116 L131.5 119 Q120 124 108.5 119Z" fill="#fff"/><path d="M112 128 Q120 124 128 128 Q120 134 112 128Z" fill="#ff7a8c"/>';
      case 'shocked':
        return '<ellipse cx="120" cy="124" rx="5.2" ry="7.2" fill="#6b2323"/><ellipse cx="120" cy="127" rx="3" ry="3.2" fill="#e8687a"/>';
      case 'worried':
        return '<path d="M110 124 Q115 119.5 120 122.5 Q125 125.5 131 121" fill="none" stroke="' + lip + '" stroke-width="2.6" stroke-linecap="round"/>';
      case 'thinking':
        return '<path d="M112 121 Q120 119 129 118" fill="none" stroke="' + lip + '" stroke-width="2.6" stroke-linecap="round"/><path d="M129 118 q2.5 -1 3 -3" stroke="' + lip + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
      case 'proud':
        return '<path d="M105 116 Q120 133 136 112" fill="none" stroke="' + lip + '" stroke-width="3" stroke-linecap="round"/><path d="M135 112 q3 1 3.4 4.4" fill="none" stroke="' + lip + '" stroke-width="1.8" stroke-linecap="round"/><path d="M110 119 Q120 126 132 117" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>';
      default: // happy: confident half-smile
        return '<path d="M108 119 Q119 125.5 133 116" fill="none" stroke="' + lip + '" stroke-width="2.8" stroke-linecap="round"/><path d="M133 116 q3.2 .6 3.6 4" fill="none" stroke="' + lip + '" stroke-width="1.7" stroke-linecap="round"/><path d="M113 125 Q120 128 127 124" fill="none" stroke="#d98a70" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>';
    }
  }

  function glasses(dy) {
    var lens = '<path d="M92 37 Q92 33 97 33 L114 33 Q120 33 119 39 L117 47 Q116 52 110 52 L100 52 Q95 52 94 46Z" fill="#161827" stroke="#a9b2d4" stroke-width="2"/>' +
      '<path d="M98 37 L106 37 L99 48 L96 48Z" fill="#8fd0ff" opacity=".6"/><path d="M108 37 L111 37 L106 46 L104 46Z" fill="#fff" opacity=".4"/>';
    return '<g class="sk-shades" transform="translate(0,' + dy + ')">' +
      '<path d="M91 39 L83 42" stroke="#0b0b10" stroke-width="3" stroke-linecap="round"/><path d="M149 39 L157 42" stroke="#0b0b10" stroke-width="3" stroke-linecap="round"/>' +
      lens + '<g transform="translate(240,0) scale(-1,1)">' + lens + '</g>' +
      '<path d="M119 39 Q120 36.5 121 39" stroke="#0b0b10" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M91 36.5 Q104 31 119 35.5 M121 35.5 Q136 31 149 36.5" stroke="#a9b2d4" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
  }

  function freckles() {
    var pts = [[93, 108], [98, 112], [103, 109], [96, 105], [101, 114], [90, 111], [137, 109], [142, 112], [147, 108], [139, 106], [134, 113], [150, 110], [118, 103], [122, 104], [114, 105], [126, 106], [120, 107]];
    return '<g fill="#7a4526" opacity=".62">' + pts.map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 3 === 0 ? 1.1 : 0.85) + '"/>'; }).join('') + '</g>';
  }

  function sparkle(x, y, s, d) {
    return '<path class="sk-spark" style="animation-delay:' + d + 's;transform-origin:' + x + 'px ' + y + 'px" d="M' + x + ' ' + (y - s) + ' Q' + x + ' ' + y + ' ' + (x + s) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + s) + ' Q' + x + ' ' + y + ' ' + (x - s) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y - s) + 'Z" fill="#FFC94A" stroke="#fff" stroke-width=".8"/>';
  }

  /** Draw Sky. opts: expr, view('bust'|'full'), outfit(optional override) */
  function svg(opts) {
    opts = opts || {};
    var expr = opts.expr || 'happy', view = opts.view || 'bust';
    var eq = opts.outfit || (G.State ? G.State.d.outfits.equip : {}) || {};
    var id = 'sk' + (++uid);
    var beadId = eq.beads, bead = '#5BB8FF';
    if (beadId && G.OUTFITS[beadId]) bead = G.OUTFITS[beadId].color;
    var jacket = eq.jacket === 'jacket', phones = eq.neck === 'headphones', gold = eq.shoes === 'goldkicks';
    var down = expr === 'proud';
    var h = view === 'full' ? 345 : 262;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" class="sky-svg sky-' + expr + '" viewBox="0 0 240 ' + h + '" role="img" aria-label="Sky Blue, ' + expr + '" preserveAspectRatio="xMidYMin meet">';
    s += '<defs>' +
      '<radialGradient id="' + id + 'sk" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#D39A6B"/><stop offset=".55" stop-color="#BC7C50"/><stop offset="1" stop-color="#9A603A"/></radialGradient>' +
      '<radialGradient id="' + id + 'eye" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#6a3d27"/><stop offset=".6" stop-color="#2f180d"/><stop offset="1" stop-color="#170b05"/></radialGradient>' +
      '<linearGradient id="' + id + 'pu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BCD4FA"/><stop offset="1" stop-color="#97B4EC"/></linearGradient>' +
      '<linearGradient id="' + id + 'je" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93B4DE"/><stop offset="1" stop-color="#6D92C6"/></linearGradient>' +
      '</defs>';
    s += '<g class="sk-fig">';
    if (view === 'full') s += '<ellipse cx="120" cy="341" rx="64" ry="4.5" fill="#14213D" opacity=".16"/>';
    // back hair
    s += '<path d="M72 96 C56 40 90 18 120 18 C150 18 184 40 168 96 C171 120 167 138 160 148 L80 148 C73 138 69 120 72 96Z" fill="#0e0a09"/>';
    // back braids: hang behind the shoulders for volume (mostly hidden by arms/torso)
    for (var bi = 0; bi < 4; bi++) {
      s += braid(84 - bi * 3, 66 + bi * 9, 74 - bi * 4, 214 + (bi % 2) * 14, 1.5, bead, bi + 2, 'bw' + (bi % 3) + ' l');
      s += braid(156 + bi * 3, 68 + bi * 9, 166 + bi * 4, 220 + ((bi + 1) % 2) * 12, -1.5, bead, bi + 3, 'bw' + (bi % 3) + ' r');
    }
    if (view === 'full') {
      // legs + shoes (left drawn, right mirrored)
      var leg = '<path d="M82 244 L119 244 L118 322 Q101 327 84 322Z" fill="url(#' + id + 'je)"/>' +
        '<ellipse cx="101" cy="272" rx="9" ry="22" fill="#B4CCEA" opacity=".4"/><ellipse cx="100" cy="304" rx="7" ry="9" fill="#B4CCEA" opacity=".3"/>' +
        '<path d="M84 311 L118 312" stroke="#5A80B2" stroke-width="1.2" stroke-dasharray="3 2"/><path d="M84 316 Q101 321 118 316" stroke="#7FA2D2" stroke-width="3" fill="none" opacity=".7"/>' +
        '<path d="M83 246 L85 322" stroke="#5A80B2" stroke-width="1" stroke-dasharray="3 2" fill="none"/>';
      var shoe = '<path d="M82 320 L118 320 L119 334 Q119 340 112 340 L78 340 Q69 340 71 331 Q74 324 82 320Z" fill="' + (gold ? '#FFC94A' : '#fff') + '" stroke="#C7D2E6" stroke-width="1"/>' +
        '<path d="M70 334 L119 334 L119 340 Q119 341 112 341 L77 341 Q68 341 70 334Z" fill="' + (gold ? '#d79a1e' : '#E3E8F0') + '"/>' +
        '<path d="M96 322 L112 323 M94 326 L112 327" stroke="' + (gold ? '#b57d10' : '#9fb3d4') + '" stroke-width="1.4"/><path d="M73 330 Q84 326 92 332" stroke="#5BB8FF" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        (gold ? '<path d="M80 324 l14 -2" stroke="#fff" stroke-width="1.6" opacity=".7"/>' : '');
      s += leg + '<g transform="translate(240,0) scale(-1,1)">' + leg + '</g>';
      s += shoe + '<g transform="translate(240,0) scale(-1,1)">' + shoe + '</g>';
    }
    // sleeves + cuffs + hands (mirrored)
    var sleeveFill = jacket ? '#14213D' : 'url(#' + id + 'pu)';
    var arm = '<path d="M76 154 C62 158 54 178 52 204 L50 234 L72 238 L76 210 C78 190 84 172 92 160Z" fill="' + sleeveFill + '"/>' +
      '<path d="M60 176 Q62 200 58 226" stroke="' + (jacket ? '#243659' : '#86A4DC') + '" stroke-width="1.6" fill="none" opacity=".7"/><path d="M70 190 Q70 206 68 222" stroke="' + (jacket ? '#243659' : '#86A4DC') + '" stroke-width="1.2" fill="none" opacity=".6"/>' +
      '<path d="M49 232 L73 237 L72 249 L47 244Z" fill="' + (jacket ? '#FFC94A' : '#8EA9E0') + '"/>' +
      '<path d="M53 233 L52 245 M58 234 L57 246 M63 235 L62 247 M68 236 L67 248" stroke="' + (jacket ? '#d79a1e' : '#7690CB') + '" stroke-width="1"/>' +
      '<path d="M48 245 L72 249 C74 262 70 273 61 275 C51 275 45 264 48 245Z" fill="' + SKIN + '"/><path d="M52 262 q4 3 9 2 M54 268 q4 2 8 0" stroke="' + SKIN_D + '" stroke-width="1" fill="none"/>';
    s += arm + '<g transform="translate(240,0) scale(-1,1)">' + arm + '</g>';
    // tee hem + torso
    s += '<path d="M70 230 L170 230 L171 252 Q120 259 69 252Z" fill="#E3A3B5"/><path d="M80 246 Q120 252 160 246" stroke="#c98398" stroke-width="1.2" fill="none"/>';
    s += '<path d="M88 150 C72 154 66 166 66 190 L68 238 Q120 249 172 238 L174 190 C174 166 168 154 152 150 Q120 162 88 150Z" fill="url(#' + id + 'pu)"/>';
    s += '<path d="M66 190 L68 238 Q75 241 82 242 L80 190Z" fill="#7F9DD8" opacity=".25"/><path d="M174 190 L172 238 Q165 241 158 242 L160 190Z" fill="#7F9DD8" opacity=".3"/>';
    s += '<path d="M68 231 Q120 242 172 231 L172 240 Q120 251 68 240Z" fill="#8EA9E0"/><path d="M80 234 l0 11 M90 236 l0 11 M100 238 l0 11 M110 239 l0 11 M120 239.5 l0 11 M130 239 l0 11 M140 238 l0 11 M150 236 l0 11 M160 234 l0 11" stroke="#7690CB" stroke-width="1"/>';
    s += '<path d="M92 172 Q100 196 94 222 M148 172 Q140 196 146 222" stroke="#86A4DC" stroke-width="1.5" fill="none" opacity=".6"/>';
    s += '<path d="M114 160 L126 160 L126 234 L114 234Z" fill="#A9C3F1" stroke="#86A4DC" stroke-width=".8"/>';
    [176, 194, 212, 228].forEach(function (y) {
      s += '<circle cx="120" cy="' + y + '" r="3.6" fill="#EAF2FF" stroke="#6A88C6" stroke-width="1.1"/><circle cx="119" cy="' + (y - 1) + '" r="1.1" fill="#fff"/>';
    });
    // neck
    s += '<path d="M108 122 L108 154 Q120 163 132 154 L132 122Z" fill="' + SKIN_D + '"/>';
    // collar flaps
    s += '<path d="M92 147 Q106 139 119 149 L121 172 Q103 170 95 158Z" fill="#AFCAF6" stroke="#86A4DC" stroke-width="1"/><path d="M148 147 Q134 139 121 149 L119 172 Q137 170 145 158Z" fill="#A5C1F2" stroke="#86A4DC" stroke-width="1"/>';
    s += '<circle cx="120" cy="167" r="3.2" fill="#EAF2FF" stroke="#6A88C6" stroke-width="1.1"/>';
    // jacket over pullover
    if (jacket) {
      s += '<path d="M86 148 C68 152 62 166 62 190 L64 246 L109 248 L109 168 Q99 156 86 148Z" fill="#14213D"/><path d="M154 148 C172 152 178 166 178 190 L176 246 L131 248 L131 168 Q141 156 154 148Z" fill="#14213D"/>' +
        '<path d="M64 238 L109 240 M176 238 L131 240" stroke="#FFC94A" stroke-width="4"/><path d="M109 168 L109 248 M131 168 L131 248" stroke="#FFC94A" stroke-width="1.8"/>' +
        '<path d="M88 146 Q100 140 112 152 L109 170Z M152 146 Q140 140 128 152 L131 170Z" fill="#1d2f55" stroke="#2a4070"/>' +
        '<path d="M80 184 l3 6 6 1 -4.5 4 1.2 6 -5.7 -3 -5.7 3 1.2 -6 -4.5 -4 6 -1z" fill="#FFC94A"/><path d="M70 170 Q68 200 69 230" stroke="#34507f" stroke-width="1.4" fill="none"/>';
    }
    // headphones around neck
    if (phones) {
      s += '<path d="M86 166 C80 146 88 132 100 126 M154 166 C160 146 152 132 140 126" fill="none" stroke="#14213D" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="76" y="164" width="20" height="28" rx="9" fill="#14213D"/><rect x="80" y="168" width="12" height="20" rx="6" fill="#FF7AA2"/><rect x="144" y="164" width="20" height="28" rx="9" fill="#14213D"/><rect x="148" y="168" width="12" height="20" rx="6" fill="#FF7AA2"/>' +
        '<path d="M82 172 q3 -3 7 -2" stroke="#fff" stroke-width="1.4" fill="none" opacity=".6"/>';
    }
    // ears + face
    s += '<ellipse cx="82" cy="99" rx="6" ry="9.5" fill="' + SKIN_D + '"/><ellipse cx="158" cy="99" rx="6" ry="9.5" fill="' + SKIN_D + '"/><circle cx="82" cy="106" r="1.8" fill="#FFC94A"/><circle cx="158" cy="106" r="1.8" fill="#FFC94A"/>';
    s += '<path d="M82 90 C82 62 100 48 120 48 C140 48 158 62 158 90 C158 118 142 140 120 140 C98 140 82 118 82 90Z" fill="url(#' + id + 'sk)"/>';
    s += '<path d="M104 134 Q120 144 136 134 Q120 140 104 134Z" fill="#7d4a2c" opacity=".35"/>';
    s += '<ellipse cx="98" cy="113" rx="9" ry="5.5" fill="#FF7AA2" opacity=".22"/><ellipse cx="142" cy="113" rx="9" ry="5.5" fill="#FF7AA2" opacity=".22"/>';
    s += '<path d="M96 70 Q106 62 118 62" stroke="#E2AD82" stroke-width="3" fill="none" stroke-linecap="round" opacity=".35"/>';
    s += freckles();
    // nose
    s += '<path d="M117 104 Q114 112 117.5 114 Q120 115.2 122.5 114 Q126 112 123 104" fill="none" stroke="#7d4a2c" stroke-width="1.4" stroke-linecap="round" opacity=".7"/><path d="M119 103 Q120 108 120.5 109" stroke="#E3B38C" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"/>';
    // features
    s += brows(expr) + eyes(expr, id) + mouth(expr);
    if (expr === 'worried') s += '<path d="M156 66 q-4 7 0 10 q4 -3 0 -10z" fill="#9fd6ff" stroke="#5BB8FF" stroke-width=".8"/>';
    // hair cap
    s += '<path d="M76 100 C66 52 94 30 120 30 C146 30 174 52 164 100 L158 88 C152 66 140 58 122 55 L118 55 C100 58 88 66 82 88Z" fill="#0e0a09"/>';
    s += '<path d="M120 55 L120 33" stroke="#8d5936" stroke-width="2.2"/>';
    s += '<g fill="none" stroke="#3b312c" stroke-width="1.5" stroke-linecap="round" opacity=".85"><path d="M118 55 C110 46 98 42 88 47"/><path d="M118 52 C108 40 96 36 84 40"/><path d="M118 58 C106 53 94 54 85 60"/><path d="M122 55 C130 46 142 42 152 47"/><path d="M122 52 C132 40 144 36 156 40"/><path d="M122 58 C134 53 146 54 155 60"/></g>';
    s += '<path d="M92 38 C104 31 118 31 130 32" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".16"/>';
    // front braids: frame the face, drape over the shoulders onto the chest (like the photo)
    var lX = [106, 100, 94, 88, 81], lE = [236, 252, 242, 256, 232], rX = [134, 141, 147, 153, 159], rE = [246, 234, 254, 240, 250], i;
    for (i = 4; i >= 0; i--) {
      s += braid(152 + i * 2.6, 60 + i * 8.5, rX[i], rE[i], -(i % 2 ? 2 : -1.5), bead, i + 5, 'bw' + (i % 3) + ' r');
      s += braid(88 - i * 2.6, 58 + i * 8.5, lX[i], lE[i], (i % 2 ? 2 : -1.5), bead, i, 'bw' + (i % 3) + ' l');
    }
    // sunglasses (on head, or flipped down in boss mode)
    s += glasses(down ? 57 : 3);
    if (expr === 'excited') s += sparkle(48, 50, 9, 0) + sparkle(194, 40, 11, .4) + sparkle(200, 96, 7, .8) + sparkle(36, 104, 6, 1.1);
    if (expr === 'proud') s += sparkle(176, 60, 8, 0) + sparkle(62, 52, 6, .6) + '<path d="M104 90 L109 92 M137 90 L142 92" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>';
    if (expr === 'thinking') s += '<g class="sk-think"><circle cx="176" cy="60" r="3" fill="#fff" stroke="#9fb3d4"/><circle cx="188" cy="46" r="5" fill="#fff" stroke="#9fb3d4"/><ellipse cx="206" cy="24" rx="19" ry="13" fill="#fff" stroke="#9fb3d4"/><text x="206" y="30" font-size="16" font-weight="700" text-anchor="middle" fill="#5BB8FF" font-family="Fredoka,sans-serif">?</text></g>';
    if (expr === 'shocked') s += '<path d="M60 56 l-10 -6 M58 70 l-12 0 M180 56 l10 -6 M182 70 l12 0" stroke="#FFC94A" stroke-width="3" stroke-linecap="round"/>';
    s += '</g></svg>';
    return s;
  }

  // ---------- Grandma Pearl ----------
  function pearl(expr) {
    var smile = expr === 'wise' ? 'M86 126 Q100 138 114 126' : 'M88 128 Q100 136 112 128';
    return '<svg class="sky-svg" viewBox="0 0 200 230" role="img" aria-label="Grandma Pearl"><g class="sk-fig">' +
      '<circle cx="100" cy="30" r="24" fill="#d8dde8"/><circle cx="100" cy="30" r="24" fill="none" stroke="#b9c0d0" stroke-width="2" stroke-dasharray="3 4"/>' +
      '<path d="M54 100 C48 50 78 34 100 34 C122 34 152 50 146 100Z" fill="#e4e8f0"/>' +
      '<path d="M46 232 L46 190 Q50 160 100 158 Q150 160 154 190 L154 232Z" fill="#b99be8"/><path d="M100 160 L100 232" stroke="#9c7fd0" stroke-width="2"/>' +
      '<circle cx="100" cy="190" r="3" fill="#fff"/><circle cx="100" cy="210" r="3" fill="#fff"/>' +
      '<rect x="88" y="128" width="24" height="34" fill="#7f4f33"/>' +
      '<ellipse cx="100" cy="98" rx="42" ry="46" fill="#94603f"/><ellipse cx="58" cy="102" rx="6" ry="9" fill="#7f4f33"/><ellipse cx="142" cy="102" rx="6" ry="9" fill="#7f4f33"/>' +
      '<path d="M58 92 C58 56 80 46 100 46 C122 46 142 56 142 92 C132 74 118 66 100 66 C82 66 68 74 58 92Z" fill="#e4e8f0"/>' +
      '<g fill="none" stroke="#2a1a12" stroke-width="3" stroke-linecap="round"><path d="M72 88 Q80 83 90 87"/><path d="M110 87 Q120 83 128 88"/></g>' +
      '<circle cx="81" cy="100" r="13" fill="rgba(255,255,255,.35)" stroke="#8a6a2a" stroke-width="3"/><circle cx="119" cy="100" r="13" fill="rgba(255,255,255,.35)" stroke="#8a6a2a" stroke-width="3"/><path d="M94 99 Q100 95 106 99" stroke="#8a6a2a" stroke-width="3" fill="none"/>' +
      '<g class="sk-eyes"><ellipse cx="81" cy="101" rx="4.2" ry="5" fill="#2a160d"/><ellipse cx="119" cy="101" rx="4.2" ry="5" fill="#2a160d"/><circle cx="79.6" cy="99" r="1.4" fill="#fff"/><circle cx="117.6" cy="99" r="1.4" fill="#fff"/></g>' +
      '<path d="M96 108 Q100 118 104 108" stroke="#6b3f26" stroke-width="2" fill="none"/><ellipse cx="68" cy="116" rx="8" ry="5" fill="#ff7aa2" opacity=".28"/><ellipse cx="132" cy="116" rx="8" ry="5" fill="#ff7aa2" opacity=".28"/>' +
      '<path d="' + smile + '" stroke="#8a3d3a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M72 164 Q100 188 128 164" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="1 7" stroke-linecap="round"/><path d="M72 164 Q100 188 128 164" fill="none" stroke="#f1ece4" stroke-width="5" stroke-dasharray="0.1 7.8" stroke-linecap="round" opacity="0"/>' +
      '</g></svg>';
  }

  // ---------- Fomo the Fox ----------
  function fomo(expr) {
    var mouth = { hyped: '<path d="M84 120 Q100 142 116 120Z" fill="#7a2626"/><path d="M92 130 Q100 126 108 130 Q100 138 92 130Z" fill="#ff7a8c"/>', sad: '<path d="M88 130 Q100 118 112 130" stroke="#5b2a1a" stroke-width="3" fill="none" stroke-linecap="round"/>', wise: '<path d="M88 122 Q100 132 112 122" stroke="#5b2a1a" stroke-width="3" fill="none" stroke-linecap="round"/>' }[expr] || '<path d="M88 124 Q100 134 112 124" stroke="#5b2a1a" stroke-width="3" fill="none" stroke-linecap="round"/>';
    var eyeR = expr === 'hyped' ? 7 : 5;
    var sweat = expr === 'sad' ? '<path d="M150 72 q-4 8 0 11 q4 -3 0 -11z" fill="#9fd6ff"/>' : '';
    return '<svg class="sky-svg" viewBox="0 0 200 220" role="img" aria-label="Fomo the Fox"><g class="sk-fig">' +
      '<path d="M40 232 L44 186 Q50 164 100 160 Q150 164 156 186 L160 232Z" fill="#2EC27E"/><path d="M82 160 Q100 178 118 160" fill="#1c9a62"/><circle cx="100" cy="192" r="9" fill="#fff"/><text x="100" y="197" text-anchor="middle" font-size="13">🚀</text>' +
      '<path d="M44 62 L56 14 L88 46Z" fill="#f08a2e"/><path d="M156 62 L144 14 L112 46Z" fill="#f08a2e"/><path d="M54 52 L60 26 L78 46Z" fill="#3b2214"/><path d="M146 52 L140 26 L122 46Z" fill="#3b2214"/>' +
      '<path d="M40 100 C40 56 70 42 100 42 C130 42 160 56 160 100 C160 134 132 158 100 158 C68 158 40 134 40 100Z" fill="#f08a2e"/>' +
      '<path d="M40 112 C54 104 74 112 100 138 C126 112 146 104 160 112 C158 140 132 158 100 158 C68 158 42 140 40 112Z" fill="#fff4e6"/>' +
      '<g class="sk-eyes"><ellipse cx="76" cy="94" rx="' + eyeR + '" ry="' + (eyeR + 2) + '" fill="#fff" stroke="#3b2214" stroke-width="1.5"/><ellipse cx="124" cy="94" rx="' + eyeR + '" ry="' + (eyeR + 2) + '" fill="#fff" stroke="#3b2214" stroke-width="1.5"/><circle cx="76" cy="95" r="3" fill="#1d1008"/><circle cx="124" cy="95" r="3" fill="#1d1008"/></g>' +
      '<path d="M64 80 Q76 ' + (expr === 'sad' ? 86 : 74) + ' 88 80 M112 80 Q124 ' + (expr === 'sad' ? 86 : 74) + ' 136 80" stroke="#3b2214" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="100" cy="112" rx="8" ry="6" fill="#2b1810"/>' + mouth + sweat +
      '<path d="M60 150 Q100 176 140 150 L136 166 Q100 186 64 166Z" fill="#FF5A5F"/>' +
      '</g></svg>';
  }

  function mount(el, o) { if (el) el.innerHTML = svg(o); }
  G.Sky = { svg: svg, mount: mount, pearl: pearl, fomo: fomo };
})();
