/*
  The look: an ink drawing on snow. This file draws every little figure and thing once, onto one sheet.
  Everybody is made of the same small skeleton, so a new pose is one line of numbers.
*/
(function (root) {
  'use strict';
  var CELL = 112, COLS = 18, ROWS = 14, INK = '#17151a', doc = root.document;
  // coat, coat in the shade, trousers, hat, skin, scarf
  var US = { coat: '#5b7192', dark: '#37475f', leg: '#3b414b', hat: '#2f3745', skin: '#e6d3c1', strap: '#d9d2bf' }, THEM = { coat: '#b05a42', dark: '#7a3b2c', leg: '#4a3a35', hat: '#3b2b29', skin: '#e0cab8', strap: '#2b2224' };
  function dice(seed) { return function () { seed = (seed * 16807 + 11) % 2147483647; return (seed & 0xffffff) / 0x1000000; }; }

  /* ------------------------------------------------------------- one man
     The feet are at 0,0 and he is 60 tall. Angles are in turns from straight down, + is forward (to the right).
     p: { y hip height, lean, l: [thigh, shin] front leg, r: back leg, a: [upper, fore] front arm, b: back arm, gun: angle of the rifle or null, head } */
  function man(c, T, p, o) {
    o = o || {}; var hipY = -(p.y === undefined ? 26 : p.y), hx = p.x || 0, lean = p.lean || 0, S = 19, sx = hx + Math.sin(lean) * S, sy = hipY - Math.cos(lean) * S, foe = T === THEM;
    function limb(x, y, q, L1, L2, w, col, foot) {
      var x1 = x + Math.sin(q[0]) * L1, y1 = y + Math.cos(q[0]) * L1, x2 = x1 + Math.sin(q[1]) * L2, y2 = y1 + Math.cos(q[1]) * L2, k; c.lineCap = c.lineJoin = 'round';
      for (k = 0; k < 2; k++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x1, y1); c.lineTo(x2, y2); if (foot) c.lineTo(x2 + Math.cos(q[1]) * 5.5, y2 - Math.sin(q[1]) * 5.5 + 0.6); c.strokeStyle = k ? col : INK; c.lineWidth = k ? w : w + 3.4; c.stroke(); } return [x2, y2];
    }
    var back = p.b && limb(sx - 1, sy + 3, p.b, 9.5, 9.5, 5, T.dark); limb(hx - 1, hipY, p.r, 13, 13, 6, T.dark, 1);
    if (p.gun !== null && p.gun !== undefined && p.under) rifle();
    limb(hx + 1, hipY, p.l, 13, 13, 6.4, T.leg, 1);
    // the coat: chest and a skirt that swings with the legs
    var fx = Math.sin(lean), fy = Math.cos(lean), swing = (p.l[0] + p.r[0]) * 5, open = Math.min(11, Math.abs(p.l[0] - p.r[0]) * 9) + 7, long = p.short ? 5 : 15; function coat() { c.beginPath(); c.moveTo(sx - fy * 6, sy - 3 + fx * 6); c.quadraticCurveTo(sx, sy - 6, sx + fy * 6.5, sy - 2 - fx * 6); c.lineTo(hx + fy * 7, hipY - fx * 7); c.lineTo(hx + swing * 0.6 + open, hipY + long); c.lineTo(hx + swing * 0.6 - open, hipY + long + 1.5); c.lineTo(hx - fy * 7.4, hipY + fx * 7); c.closePath(); } coat(); c.fillStyle = T.coat; c.fill();
    c.save(); c.clip(); c.fillStyle = T.dark; c.beginPath(); c.moveTo(sx - fy * 9, sy - 8); c.lineTo(sx - fy * 1.5, sy); c.lineTo(hx - 1.5, hipY); c.lineTo(hx + swing * 0.6 - 2, hipY + long + 4); c.lineTo(hx - 30, hipY + 18); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.globalAlpha = 0.6; c.beginPath(); for (var i = 0; i < 7; i++) { c.moveTo(hx - 13, hipY - 16 + i * 5); c.lineTo(hx - 3, hipY - 20 + i * 5); } c.stroke(); c.globalAlpha = 1; c.restore();
    coat(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(hx - fy * 7.4, hipY - 1 + fx * 7); c.lineTo(hx + fy * 7, hipY - 1 - fx * 7); c.lineWidth = 3; c.strokeStyle = T.strap; c.stroke(); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
    if (o.pack !== false) { c.beginPath(); c.rect(-5, -7, 8, 13); c.save(); c.translate(sx - fy * 8.5 + fx * 5, sy + 7); c.rotate(-lean); c.beginPath(); c.rect(-4.5, -6, 8, 13); c.fillStyle = foe ? '#6d5a4c' : '#8b8672'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.beginPath(); c.ellipse(-0.6, -7, 5.4, 2.6, 0, 0, 7); c.fillStyle = foe ? '#584a42' : '#a39d86'; c.fill(); c.stroke(); c.restore(); }
    // head: theirs is a pot with a neck guard and a mask of cloth, ours a wide brim and a pale scarf
    var tilt = p.head === undefined ? lean * 0.5 : p.head, qx = sx + Math.sin(lean) * 8 + 1, qy = sy - Math.cos(lean) * 8; c.save(); c.translate(qx, qy); c.rotate(tilt); c.scale(0.84, 0.84); c.beginPath(); c.moveTo(-6, 6); c.lineTo(6, 5); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4.4; c.strokeStyle = foe ? '#5b4038' : '#cfc7b2'; c.stroke();
    c.beginPath(); c.ellipse(1, -1, 6, 6.6, 0, 0, 7); c.fillStyle = T.skin; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fillStyle = INK; if (foe) { c.beginPath(); c.arc(4, -1.5, 2, 0, 7); c.fill(); c.fillRect(-1, 1.6, 8, 3.6); } else { c.fillRect(3.2, -2.6, 1.9, 2.8); }
    if (!o.bare) { c.beginPath(); if (foe) { c.moveTo(-8.6, 1.5); c.quadraticCurveTo(-9, -12.5, 0.5, -12.5); c.quadraticCurveTo(8.5, -12, 8.6, -4); c.lineTo(3, -4.4); c.lineTo(-3.4, -2.4); c.closePath(); } else { c.moveTo(-11.5, -3); c.quadraticCurveTo(-7, -5.5, -6.6, -7); c.quadraticCurveTo(-5, -12.6, 1, -12.6); c.quadraticCurveTo(7, -12.4, 8, -7); c.quadraticCurveTo(9, -5, 13, -4.4); c.quadraticCurveTo(1, -1.4, -11.5, -3); } c.fillStyle = T.hat; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(-1, -10.2); c.quadraticCurveTo(3, -10.6, 5, -8); c.lineWidth = 1.4; c.strokeStyle = '#ffffff55'; c.stroke(); }
    c.restore();
    var hand = p.a && [sx + 1 + Math.sin(p.a[0]) * 9.5 + Math.sin(p.a[1]) * 9.5, sy + 3 + Math.cos(p.a[0]) * 9.5 + Math.cos(p.a[1]) * 9.5]; if (p.gun !== null && p.gun !== undefined && !p.under) rifle();
    if (p.a) { limb(sx + 1, sy + 3, p.a, 9.5, 9.5, 5.4, T.coat); c.beginPath(); c.arc(hand[0], hand[1], 2.7, 0, 7); c.fillStyle = T.skin; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke(); }
    function rifle() { var h = p.a ? [sx + 1 + Math.sin(p.a[0]) * 9.5 + Math.sin(p.a[1]) * 9.5, sy + 3 + Math.cos(p.a[0]) * 9.5 + Math.cos(p.a[1]) * 9.5] : [sx, sy]; c.save(); c.translate(h[0], h[1]); c.rotate(p.gun); c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(-17, 3); c.lineTo(-9, 0); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(-10, 0); c.lineTo(13, 0); c.stroke(); c.lineWidth = 1.9; c.beginPath(); c.moveTo(12, -0.4); c.lineTo(23, -0.4); c.stroke(); c.strokeStyle = '#8a5a34'; c.lineWidth = 2; c.beginPath(); c.moveTo(-16, 2.6); c.lineTo(-9, 0); c.lineTo(8, 0); c.stroke(); c.strokeStyle = '#dfe3e6'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(24, -0.6); c.lineTo(33, -0.6); c.stroke(); c.restore(); }
    if (o.after) o.after(c, sx, sy, hand);
  }

  /* --------------------------------------------------------------- poses */
  var P = {};
  (function () {
    var i, k, f; for (i = 0; i < 6; i++) { k = Math.sin(i / 6 * 6.283); f = Math.cos(i / 6 * 6.283);
      P['walk' + i] = { y: 25 + Math.abs(k) * 1.4, lean: 0.1, l: [k * 0.5, k * 0.5 - Math.max(0, f) * 0.7], r: [-k * 0.5, -k * 0.5 - Math.max(0, -f) * 0.7], a: [0.5, 1.25], b: [0.3, 1.5], gun: -0.75 };
      P['run' + i] = { y: 24 + Math.abs(k) * 3, lean: 0.46, l: [k * 0.95 + 0.15, k * 0.8 - Math.max(0, f) * 1.4], r: [-k * 0.95 + 0.15, -k * 0.8 - Math.max(0, -f) * 1.4], a: [0.35, 1.7], b: [0.1 - k * 0.4, 1.6], gun: 0.12 };
      P['haul' + i] = { y: 22 + Math.abs(k) * 1.2, lean: -0.42, l: [k * 0.5 + 0.1, k * 0.4 - Math.max(0, f) * 0.6], r: [-k * 0.5 + 0.1, -k * 0.4 - Math.max(0, -f) * 0.6], a: [0.9, 1.1], b: [0.7, 1.1], gun: null, head: 0.1 }; }
    P.stand = { y: 26, lean: 0.02, l: [0.12, 0.05], r: [-0.14, -0.12], a: [0.2, 0.6], b: [-0.1, 0.2], gun: -1.45 };
    P.aim = { y: 25, lean: 0.12, l: [0.35, 0.15], r: [-0.4, -0.45], a: [1.15, 1.6], b: [0.6, 2.2], gun: -0.03, head: 0.1 }; P.shoot = { y: 25, lean: 0.02, l: [0.35, 0.15], r: [-0.4, -0.45], a: [1.1, 1.5], b: [0.5, 2.2], gun: -0.1, head: 0.05 };
    P.kneel = { y: 14, lean: 0.14, l: [1.35, 0], r: [-0.1, -1.5], a: [1.15, 1.6], b: [0.6, 2.2], gun: -0.03, head: 0.1 }; P.kshoot = { y: 14, lean: 0.04, l: [1.35, 0], r: [-0.1, -1.5], a: [1.1, 1.5], b: [0.5, 2.2], gun: -0.1, head: 0.05 };
    P.prone = { y: 6, x: -12, lean: 1.36, l: [-1.5, -1.62], r: [-1.35, -1.5], a: [1.1, 1.75], b: [0.9, 2], gun: 0, head: 0.3, short: 1 }; P.pshoot = { y: 6.4, x: -14, lean: 1.33, l: [-1.5, -1.62], r: [-1.35, -1.5], a: [1.1, 1.7], b: [0.9, 2], gun: -0.05, head: 0.2, short: 1 };
    P.crawl0 = { y: 5, x: -10, lean: 1.42, l: [-1.1, -1.8], r: [-1.5, -1.5], a: [1.7, 1.9], b: [1.0, 1.2], gun: null, head: 0.35, short: 1 }; P.crawl1 = { y: 5, x: -8, lean: 1.45, l: [-1.5, -1.5], r: [-1.1, -1.8], a: [1.0, 1.3], b: [1.7, 1.9], gun: null, head: 0.5, short: 1 };
    P.duck = { y: 12, lean: 0.7, l: [1.5, -0.2], r: [1.1, -0.6], a: [1.9, 2.9], b: [1.7, 2.8], gun: null, head: 0.9 };
    P.hit = { y: 24, lean: -0.5, l: [0.6, 0.1], r: [0.1, -0.5], a: [2.1, 2.5], b: [-1.4, -1.9], gun: null, head: -0.7 }; P.fall = { y: 14, lean: 0.95, l: [-0.3, -0.9], r: [-0.8, -1.2], a: [1.6, 1.8], b: [2, 2.3], gun: null, head: 1.1 };
    P.dead0 = { y: 5, x: 8, lean: -1.5, l: [1.4, 1.6], r: [1.75, 1.45], a: [-2.2, -1.7], b: [-0.6, -1.2], gun: null, head: -1.6, short: 1 }; P.dead1 = { y: 5, x: -8, lean: 1.52, l: [-1.45, -1.6], r: [-1.2, -1.75], a: [2.1, 1.6], b: [0.9, 1.5], gun: null, head: 1.5, short: 1 }; P.dead2 = { y: 6, x: -2, lean: 1.35, l: [0.9, -1.2], r: [0.7, -1.5], a: [0.4, 1.4], b: [0.6, 1.3], gun: null, head: 1.7, short: 1 };
    P.dig0 = { y: 23, lean: 0.55, l: [0.5, 0.05], r: [-0.3, -0.35], a: [0.5, 0.9], b: [0.2, 0.7], gun: null }; P.dig1 = { y: 25, lean: 0.1, l: [0.4, 0.05], r: [-0.3, -0.35], a: [1.5, 2.1], b: [1.2, 1.9], gun: null };
    P.sit = { y: 7, lean: 0.15, l: [2.1, 0.35], r: [2.0, 0.2], a: [0.9, 1.7], b: [0.7, 1.6], gun: null, head: 0.35 }; P.gone = { y: 7, lean: 0.55, l: [2.2, 0.3], r: [2.1, 0.2], a: [1.7, 2.9], b: [1.6, 2.8], gun: null, head: 1.1 };
    P.call = { y: 26, lean: -0.05, l: [0.4, 0.2], r: [-0.3, -0.3], a: [1.9, 2.1], b: [0.8, 2.6], gun: null, head: -0.1 }; P.offer = { y: 26, lean: 0.12, l: [0.2, 0.05], r: [-0.2, -0.2], a: [1.1, 1.5], b: [0, 0.2], gun: null, head: 0.05 }; P.wave = { y: 26, lean: 0, l: [0.1, 0.05], r: [-0.14, -0.12], a: [2.6, 2.9], b: [0, 0.3], gun: null };
    P.give = { y: 14, lean: 0.4, l: [1.4, 0], r: [-0.1, -1.5], a: [0.8, 1], b: [0.6, 1], gun: null, head: 0.6 };
  })();
  var NAMES = Object.keys(P), AT = {};

  function sheet() {
    var k = doc.createElement('canvas'); k.width = CELL * COLS; k.height = CELL * ROWS; var c = k.getContext('2d'), n = 0;
    function put(name, paint) { var x = n % COLS, y = Math.floor(n / COLS); AT[name] = [x * CELL, y * CELL]; n++; c.save(); c.beginPath(); c.rect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2); c.clip(); c.translate(x * CELL + CELL / 2, y * CELL + CELL * 0.86); paint(c); c.restore(); }
    [['u', US], ['t', THEM]].forEach(function (q) {
      NAMES.forEach(function (name) {
        var o = {}; if (name === 'hit' || name.indexOf('dead') === 0) o.bare = name !== 'dead1'; if (name.indexOf('dig') === 0) o.after = function (c, sx, sy, h) { c.save(); c.translate(h[0], h[1]); c.rotate(name === 'dig0' ? 0.9 : -0.6); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(-14, 0); c.lineTo(16, 0); c.stroke(); c.fillStyle = '#5a5a62'; c.beginPath(); c.moveTo(14, -4.5); c.lineTo(25, -4); c.lineTo(28, 0); c.lineTo(25, 4); c.lineTo(14, 4.5); c.closePath(); c.fill(); c.lineWidth = 1.8; c.stroke(); c.restore(); };
        if (name === 'offer' ) o.after = function (c, sx, sy, h) { c.fillStyle = '#efe7d2'; c.strokeStyle = INK; c.lineWidth = 1.4; c.fillRect(h[0] - 1, h[1] - 5, 5, 6); c.strokeRect(h[0] - 1, h[1] - 5, 5, 6); };
        put(q[0] + name, function (c) { man(c, q[1], P[name], o); });
      });
    });
    return k;
  }
  root.Ink = { sheet: sheet, AT: AT, CELL: CELL, INK: INK, US: US, THEM: THEM, dice: dice, man: man, P: P };
})(window);
