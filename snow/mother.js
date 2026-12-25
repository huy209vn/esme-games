/*
  Come Home: how she looks. Only drawing, no rules.
  She is white porcelain on the outside and night on the inside. A second pair of hands always holds her robe shut.
  When she uses her real power those hands let go, the little gold marks in her mantle turn out to be closed eyes,
  and the arms that reach down to the plane turn out to have been hers all along. Her face never changes.
  Units: page units, she stands at 0,0. y goes down. Light comes from the upper left.
  Things that cost a lot are painted once into small hidden canvases ("pieces"), the rest is drawn live.
*/
(function (root) {
  'use strict';
  var TAU = 6.283185, LX = -0.5, LY = -0.866, doc = root.document;
  function one(x) { return x < 0 ? 0 : x > 1 ? 1 : x || 0; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function ease(x) { x = one(x); return x * x * (3 - 2 * x); }
  function part(x, a, b) { return ease((x - a) / (b - a)); }
  function dice(seed) { return function () { seed = (seed * 16807 + 11) % 2147483647; return (seed & 0xffffff) / 0x1000000; }; }

  /* ---------------------------------------------------------------- colours */
  // each row runs from the shadow side to the light. first the day, then the night
  var ROWS = {
    skin: [['#6f6c80', '#a5a2b2', '#cfccd4', '#e9e6e8', '#f8f5f2', '#fffefb'], ['#0f0d16', '#2f2b3a', '#6d6675', '#aaa1a4', '#ded3c8', '#fff8e8']],
    cloth: [['#73748a', '#a8a8b9', '#cfced8', '#e7e6ea', '#f6f4f3', '#fffefc'], ['#0b0a12', '#211f2c', '#4b4856', '#837d86', '#bdb4b0', '#efe6d8']],
    far: [['#5d5b70', '#8f8da1', '#b9b7c4', '#d6d4da', '#e9e7e8', '#f7f5f2'], ['#0a0910', '#1d1a26', '#474250', '#7f777e', '#b7ada6', '#e9dfcf']],
    ink: [['#08080d', '#0e0d15', '#171622', '#232232', '#34334a', '#5a5a78'], ['#000000', '#030206', '#08070d', '#121019', '#2a2530', '#8d7a55']],
    gold: [['#4a2f0a', '#8a5a17', '#c08a2c', '#e2b04a', '#f7d782', '#fff6d2'], ['#3b2204', '#8a5510', '#d9962a', '#ffc04a', '#ffe08c', '#fffbe6']]
  }, made = {};
  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function blend(a, b, k) { return 'rgb(' + Math.round(mix(a[0], b[0], k)) + ',' + Math.round(mix(a[1], b[1], k)) + ',' + Math.round(mix(a[2], b[2], k)) + ')'; }
  function tones(name, night) {
    var q = Math.round(one(night) * 12), key = name + q, r = made[key], k = q / 12; if (r) return r;
    var mid = ROWS[name][0].map(function (d, i) { var a = rgb(d), b = rgb(ROWS[name][1][i]); return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; }); r = mid.map(function (a) { return blend(a, a, 0); }); r.fine = []; for (var i = 0; i <= 20; i++) { var j = Math.min(4, i / 4 | 0); r.fine.push(blend(mid[j], mid[j + 1], i / 4 - j)); } return (made[key] = r);
  }

  /* ------------------------------------------- a soft round limb along a line */
  // P is flat: x, y, radius, x, y, radius ... a smooth line runs through the points
  var MAXP = 96, X = new Float32Array(MAXP), Y = new Float32Array(MAXP), U = new Float32Array(MAXP), V = new Float32Array(MAXP), R = new Float32Array(MAXP), M = 0;
  function cat(a, b, c, d, f) { return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); }
  function bend(P, n) {
    var k = P.length / 3, i, s, f, a, b, d, e; M = n;
    for (i = 0; i < n; i++) { f = i / (n - 1) * (k - 1); s = Math.min(k - 2, f | 0); f -= s; a = Math.max(0, s - 1) * 3; b = s * 3; d = b + 3; e = Math.min(k - 1, s + 2) * 3; X[i] = cat(P[a], P[b], P[d], P[e], f); Y[i] = cat(P[a + 1], P[b + 1], P[d + 1], P[e + 1], f); R[i] = Math.max(0.01, cat(P[a + 2], P[b + 2], P[d + 2], P[e + 2], f)); }
    for (i = 0; i < n; i++) { a = Math.max(0, i - 1); b = Math.min(n - 1, i + 1); s = X[b] - X[a]; f = Y[b] - Y[a]; d = Math.sqrt(s * s + f * f) || 1; U[i] = -f / d; V[i] = s / d; }
  }
  // w: how much of the thickness this layer fills. it slides toward the light as it gets thinner
  function skinPath(c, w, ends) {
    var i, o, h, x, y, qx, qy, sh = (1 - w) * 0.82, n = M - 1, side, j; c.beginPath();
    for (side = 1; side > -2; side -= 2) {
      for (j = 0; j <= n; j++) { i = side > 0 ? j : n - j; o = sh * (U[i] * LX + V[i] * LY) * R[i] + side * R[i] * w; x = X[i] + U[i] * o; y = Y[i] + V[i] * o; if (!j) c[side > 0 ? 'moveTo' : 'lineTo'](x, y); else if (j < n) c.quadraticCurveTo(qx, qy, (qx + x) / 2, (qy + y) / 2); else { c.quadraticCurveTo(qx, qy, x, y); } qx = x; qy = y; }
      if (ends & (side > 0 ? 2 : 1)) { i = side > 0 ? n : 0; h = R[i] * w; o = sh * (U[i] * LX + V[i] * LY) * R[i]; var vx = V[i] * h * 1.33 * side, vy = -U[i] * h * 1.33 * side, ex = X[i] + U[i] * (o - side * h), ey = Y[i] + V[i] * (o - side * h); c.bezierCurveTo(x + vx, y + vy, ex + vx, ey + vy, ex, ey); }
    }
    c.closePath();
  }
  function round(c, row, ends, steps) { var k, n = steps || 5, f = row.fine || (row.fine = ROWfine(row)); for (k = 0; k < n; k++) { skinPath(c, 1 - k / n * 0.92, ends); c.fillStyle = f[Math.round(k / (n - 1) * 20)]; c.fill(); } }
  function ROWfine(row) { var r = [], i, j; if (row[0][0] !== '#') return row; for (i = 0; i <= 20; i++) { j = Math.min(4, i / 4 | 0); r.push(blend(rgb(row[j]), rgb(row[j + 1]), i / 4 - j)); } return r; }
  function edge(c, ink, wide, ends) { skinPath(c, 1, ends); c.strokeStyle = ink; c.lineWidth = wide * 2; c.lineJoin = 'round'; c.stroke(); }
  // a gold band around the limb at sample i
  function band(c, i, thick, row) { var a = X[i], b = Y[i], u = U[i], v = V[i], r = R[i] * 1.06, t = thick / 2, bow = R[i] * 0.3; c.beginPath(); c.moveTo(a + u * r - v * t, b + v * r + u * t); c.quadraticCurveTo(a + v * (bow - t), b - u * (bow - t), a - u * r - v * t, b - v * r + u * t); c.lineTo(a - u * r + v * t, b - v * r - u * t); c.quadraticCurveTo(a + v * (bow + t), b - u * (bow + t), a + u * r + v * t, b + v * r - u * t); c.closePath(); c.fillStyle = row[3]; c.fill(); c.strokeStyle = row[0]; c.lineWidth = thick * 0.16; c.stroke(); }

  /* ------------------------------------------------------------------ hands */
  // the wrist is at 0,0, the fingers point to +x, the thumb is on the -y side, 100 units long.
  // finger: x, y, angle, bend at each joint, length, radius. thumb last
  var HANDS = {
    open: [[46, -15, -0.2, 0.05, 41, 5.0], [50, -5, -0.02, 0.03, 47, 5.2], [48.5, 5.5, 0.07, 0.06, 43, 5.0], [43, 14.5, 0.3, 0.02, 34, 4.3], [13, -13, -0.92, 0.26, 41, 6.0]],
    cup: [[46, -15, -0.18, -0.22, 40, 5.0], [50, -5, -0.1, -0.2, 45, 5.2], [48.5, 5.5, -0.02, -0.2, 41, 5.0], [43, 14.5, 0.08, -0.24, 32, 4.3], [15, -13, -0.62, -0.1, 38, 6.0]],
    hold: [[46, -15, 0.16, 0.42, 36, 5.0], [50, -5, 0.14, 0.5, 40, 5.2], [48.5, 5.5, 0.12, 0.56, 36, 5.0], [43, 14.5, 0.1, 0.62, 28, 4.3], [17, -14, -0.42, 0.24, 36, 5.6]],
    reach: [[46, -15, -0.36, 0.2, 60, 4.7], [50, -5, -0.11, 0.12, 70, 4.9], [48.5, 5.5, 0.14, -0.05, 66, 4.7], [43, 14.5, 0.44, -0.12, 54, 4.1], [13, -13, -1.05, 0.4, 56, 5.8]],
    pat: [[46, -16, -0.17, 0.05, 40, 6.2], [50, -5.5, -0.035, 0.03, 45, 6.5], [48.5, 6, 0.09, 0.0, 42, 6.2], [43, 16, 0.26, -0.03, 33, 5.3], [12, -13, -0.78, 0.26, 42, 7.0]]
  }, FP = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mixed = [[], [], [], [], []];
  function pose(a, b, k) { if (k <= 0) return a; if (k >= 1) return b; for (var i = 0; i < 5; i++) for (var j = 0; j < 6; j++) mixed[i][j] = mix(a[i][j], b[i][j], k); return mixed; }
  function finger(f, n) { var a = f[2], x = f[0], y = f[1], l = f[4], r = f[5]; FP[0] = x - Math.cos(a) * r; FP[1] = y - Math.sin(a) * r; FP[2] = r * 1.06; x += Math.cos(a) * l * 0.42; y += Math.sin(a) * l * 0.42; a += f[3]; FP[3] = x; FP[4] = y; FP[5] = r * 0.98; x += Math.cos(a) * l * 0.32; y += Math.sin(a) * l * 0.32; a += f[3]; FP[6] = x; FP[7] = y; FP[8] = r * 0.84; x += Math.cos(a) * l * 0.26; y += Math.sin(a) * l * 0.26; FP[9] = x; FP[10] = y; FP[11] = r * 0.55; bend(FP, n); }
  function palmPath(c, r, open) { c.beginPath(); c.moveTo(-5, -r); c.bezierCurveTo(4, -r, 8, -r - 5, 17, -18); c.bezierCurveTo(27, -21, 38, -21.5, 49, -20.4); c.bezierCurveTo(55, -19, 57, -13, 55.5, -10.5); c.bezierCurveTo(60, -8, 60, -2, 57.5, 0.4); c.bezierCurveTo(60, 3, 59, 9, 55, 11); c.bezierCurveTo(56, 15, 53, 19.5, 47, 19.6); c.bezierCurveTo(30, 21.5, 14, 17, 5, r + 1.5); c.bezierCurveTo(1, r, -2, r, -5, r); if (!open) c.closePath(); }
  function hand(c, x, y, ang, size, flip, P, row, ink, wide, look) {
    look = look || {}; var i, n = look.fine ? 16 : 9, steps = look.steps || (look.fine ? 14 : 4), sx = LX, sy = LY, ca = Math.cos(ang), sa = Math.sin(ang), wrist = look.wrist || 10; c.save(); c.translate(x, y); c.rotate(ang); if (flip === true) flip = -1; else if (!flip) flip = 1; if (Math.abs(flip) < 0.45) flip = flip < 0 ? -0.45 : 0.45; c.scale(size, flip * size); LX = sx * ca + sy * sa; LY = (-sx * sa + sy * ca) * (flip < 0 ? -1 : 1); wide /= size;
    for (i = 0; i < 5; i++) { finger(P[i], n); edge(c, ink, wide, 2); } palmPath(c, wrist, true); c.strokeStyle = ink; c.lineWidth = wide * 2; c.lineCap = 'butt'; c.stroke(); c.lineCap = 'round';
    finger(P[4], n); round(c, row, 2, steps); for (i = 3; i >= 0; i--) { finger(P[i], n); if (i < 3) edge(c, row[1], wide * 0.8, 2); round(c, row, 2, steps); }
    var k = look.dark ? 1 : 0, g = c.createLinearGradient(24 + LX * 26, LY * 26, 24 - LX * 24, -LY * 24); g.addColorStop(0, row[4]); g.addColorStop(0.3, row[5]); g.addColorStop(0.66, row[4]); g.addColorStop(0.9, row[3 - k]); g.addColorStop(1, row[2 - k]); palmPath(c, wrist); c.fillStyle = g; c.fill();
    c.beginPath(); c.moveTo(56, -10.4); c.quadraticCurveTo(50, -9.8, 45, -8); c.moveTo(58, 0.4); c.quadraticCurveTo(52, 0.4, 46, 0.8); c.moveTo(55.5, 11); c.quadraticCurveTo(50, 9.6, 44, 9); c.moveTo(17, -17.5); c.quadraticCurveTo(24, -13, 26, -5); c.strokeStyle = row[2]; c.lineWidth = 0.9; c.stroke();
    if (look.after) look.after(c, P);
    if (look.ring) { P6[0] = -6; P6[1] = 0; P6[2] = wrist; P6[3] = -2; P6[4] = 0; P6[5] = wrist; P6[6] = 2; P6[7] = 0; P6[8] = wrist; bend(P6, 3); band(c, 1, 4.8, look.ring); }
    c.restore(); LX = sx; LY = sy;
  }

  /* ----------------------------------------------- pieces painted only once */
  var bank = {}, LIST = {}, budget = 1, HARD = 2100, lastPx = 0, calmAt = 0;
  function canvas(w, h) { var k = doc.createElement('canvas'); k.width = Math.max(1, Math.ceil(w)); k.height = Math.max(1, Math.ceil(h)); return k; }
  function piece(name, x, y, w, h, top, paint) { LIST[name] = { x: x, y: y, w: w, h: h, top: top, paint: paint }; }
  function bake(name, px) { var L = LIST[name], s = Math.max(0.5, Math.min(px * 1.06, L.top, HARD / L.w, HARD / L.h)), b = bank[name], k = canvas(L.w * s, L.h * s), c = k.getContext('2d'); c.scale(s, s); c.translate(-L.x, -L.y); c.lineCap = c.lineJoin = 'round'; L.paint(c, s); if (b) { b.k.width = b.k.height = 1; } return (bank[name] = { k: k, s: s, L: L }); }
  function stamp(c, name, px, alpha) {
    if (alpha !== undefined && alpha <= 0.004) return; var b = bank[name], L = LIST[name], o; if (!b) b = bake(name, px); else if (budget > 0 && (px > b.s * 1.2 && b.s < Math.min(L.top, HARD / L.w, HARD / L.h) - 0.01 || px < b.s * 0.38 && b.s > 1.6)) { budget--; b = bake(name, px); }
    if (alpha !== undefined && alpha < 1) { o = c.globalAlpha; c.globalAlpha = o * alpha; c.drawImage(b.k, L.x, L.y, b.k.width / b.s, b.k.height / b.s); c.globalAlpha = o; } else c.drawImage(b.k, L.x, L.y, b.k.width / b.s, b.k.height / b.s);
  }
  // one new piece per frame, and only when the zoom has stood still for a moment
  function settle(px) { var n = root.performance ? root.performance.now() : 0; if (Math.abs(px - lastPx) > lastPx * 0.01) { calmAt = n + 160; lastPx = px; } budget = n >= calmAt ? 1 : 0; }
  function scaleOf(c, s) { if (c.getTransform) { var m = c.getTransform(); return Math.sqrt(m.a * m.a + m.b * m.b) || 1; } return (s.zoom || 1) * (root.devicePixelRatio || 1); }
  // paint something small and stretch it, which makes it soft. no filters, so it works on every phone
  function soft(c, x, y, w, h, blur, alpha, paint) {
    var s = 1.7 / blur, k = canvas(w * s + 4, h * s + 4), g = k.getContext('2d'), i, b; g.lineCap = g.lineJoin = 'round'; g.translate(2, 2); g.scale(s, s); g.translate(-x, -y); paint(g);
    for (i = 0; i < 3; i++) { b = canvas(k.width * 2, k.height * 2); g = b.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(k, 0, 0, b.width, b.height); k = b; s *= 2; }
    var o = c.globalAlpha, f = Math.pow(2, 3) * 2; c.globalAlpha = o * alpha; c.imageSmoothingEnabled = true; c.drawImage(k, x - f / s, y - f / s, k.width / s, k.height / s); c.globalAlpha = o;
  }
  function fillAll(c, paint) { c.fillStyle = paint; c.fillRect(-900, -900, 1800, 1800); }
  function line(c, p, close) { c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 6) c.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); if (close) c.closePath(); }
  // a line that swells in the middle, like a brush
  function brush(c, x0, y0, x1, y1, x2, y2, thick, colour) { var dx = x2 - x0, dy = y2 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1, u = -dy / l * thick, v = dx / l * thick; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1 + u, y1 + v, x2, y2); c.quadraticCurveTo(x1 - u, y1 - v, x0, y0); c.fillStyle = colour; c.fill(); }

  piece('dark', -50, -50, 100, 100, 1.5, function (c) { var g = c.createRadialGradient(0, 0, 0, 0, 0, 50), i; for (i = 0; i <= 10; i++) g.addColorStop(i / 10, 'rgba(12,11,24,' + Math.pow(Math.cos(i / 10 * 1.5708), 2) + ')'); c.fillStyle = g; c.fillRect(-50, -50, 100, 100); });
  piece('warm', -50, -50, 100, 100, 1.5, function (c) { var g = c.createRadialGradient(0, 0, 0, 0, 0, 50), i; for (i = 0; i <= 10; i++) g.addColorStop(i / 10, 'rgba(' + Math.round(mix(255, 236, i / 10)) + ',' + Math.round(mix(214, 132, i / 10)) + ',' + Math.round(mix(120, 20, i / 10)) + ',' + Math.pow(Math.cos(i / 10 * 1.5708), 2) + ')'); c.fillStyle = g; c.fillRect(-50, -50, 100, 100); });
  piece('white', -50, -50, 100, 100, 1.5, function (c) { var g = c.createRadialGradient(0, 0, 0, 0, 0, 50), i; for (i = 0; i <= 10; i++) g.addColorStop(i / 10, 'rgba(255,' + Math.round(mix(253, 226, i / 10)) + ',' + Math.round(mix(240, 160, i / 10)) + ',' + Math.pow(Math.cos(i / 10 * 1.5708), 3) + ')'); c.fillStyle = g; c.fillRect(-50, -50, 100, 100); });
  piece('red', -50, -50, 100, 100, 1.5, function (c) { var g = c.createRadialGradient(0, 0, 0, 0, 0, 50), i; for (i = 0; i <= 10; i++) g.addColorStop(i / 10, 'rgba(176,34,16,' + Math.pow(Math.cos(i / 10 * 1.5708), 2) + ')'); c.fillStyle = g; c.fillRect(-50, -50, 100, 100); });
  piece('fog', -50, -50, 100, 100, 1.5, function (c) { var g = c.createRadialGradient(0, 0, 0, 0, 0, 50), i; for (i = 0; i <= 10; i++) g.addColorStop(i / 10, 'rgba(150,140,130,' + Math.pow(Math.cos(i / 10 * 1.5708), 2) * 0.8 + ')'); c.fillStyle = g; c.fillRect(-50, -50, 100, 100); });
  function blot(c, name, x, y, w, h, alpha) { if (alpha <= 0.004) return; var b = bank[name] || bake(name, 1.4), o = c.globalAlpha; c.globalAlpha = o * Math.min(1, alpha); c.drawImage(b.k, x - w, y - h, w * 2, h * 2); c.globalAlpha = o; }

  /* ---------------------------------------------------------- the great robe */
  var FOLDS = (function () { var r = dice(4711), L = [], sum = 0, i; for (i = 0; i < 27; i++) { var v = r(), w = 0.35 + v * v * 2.3; L.push({ w: w, d: 0.4 + 0.35 * r() + 0.25 * Math.min(1, w / 1.6), s: r() }); sum += w; } var a = 0; L.forEach(function (f) { f.a = a / sum; a += f.w; f.b = a / sum; f.wide = (f.b - f.a) * 27; }); return L; })();
  var LEFT = Math.PI + 0.16, RIGHT = -0.16;
  function foldAt(u) { for (var i = 0; i < FOLDS.length; i++) if (u <= FOLDS[i].b) return FOLDS[i]; return FOLDS[FOLDS.length - 1]; }
  function hemR(u) { var f = foldAt(u), k = (u - f.a) / (f.b - f.a); return 90.2 + (Math.sin(k * Math.PI) * 2.7 - 0.9) * Math.min(1.35, 0.45 + f.wide * 0.5) * f.d; }
  function thread(u, calm) { var a = mix(LEFT, RIGHT, u), r = mix(hemR(u), 90.4, calm || 0), x = Math.cos(a) * r, y = Math.sin(a) * r, p = u * 2 - 1, wx = 21 * Math.sin(p * 1.5708); return [wx, -98, wx * 1.12, -62, x * (0.46 + 0.2 * Math.abs(p)), mix(-98, y, 0.52), x, y]; }
  function along(t, k) { var a = 1 - k; return [a * a * a * t[0] + 3 * a * a * k * t[2] + 3 * a * k * k * t[4] + k * k * k * t[6], a * a * a * t[1] + 3 * a * a * k * t[3] + 3 * a * k * k * t[5] + k * k * k * t[7]]; }
  function robeOutline(c) { var i, t; c.beginPath(); t = thread(0); c.moveTo(t[0], t[1]); c.bezierCurveTo(t[2], t[3], t[4], t[5], t[6], t[7]); for (i = 1; i <= 260; i++) { t = thread(i / 260); c.lineTo(t[6], t[7]); } c.bezierCurveTo(t[4], t[5], t[2], t[3], t[0], t[1]); c.closePath(); }
  function hemLine(c, inset, wide, colour, from, to) { var i, t, n = 260; c.beginPath(); for (i = 0; i <= n; i++) { t = along(thread(mix(from || 0, to === undefined ? 1 : to, i / n), 0.55), inset); c[i ? 'lineTo' : 'moveTo'](t[0], t[1]); } c.strokeStyle = colour; c.lineWidth = wide; c.stroke(); }
  function robe(night) {
    return function (c) {
      var i, k, n = 12, row = ROWS.cloth[night], gold = ROWS.gold[night], f, a, b, ta, tb, tone; robeOutline(c); c.strokeStyle = night ? '#000' : '#2b2a3c'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = row[2]; c.fill();
      function shade(v) { v = one(v) * 4.999; var j = v | 0, p = rgb(row[j]), q = rgb(row[Math.min(5, j + 1)]); v -= j; return 'rgb(' + Math.round(mix(p[0], q[0], v)) + ',' + Math.round(mix(p[1], q[1], v)) + ',' + Math.round(mix(p[2], q[2], v)) + ')'; }
      for (i = 0; i < FOLDS.length; i++) { f = FOLDS[i]; for (k = 0; k < n; k++) { a = mix(f.a, f.b, k / n); b = f.b; ta = thread(a); tb = thread(b); var p = (k + 0.5) / n, lit = p < 0.42 ? mix(0.55, 1, p / 0.42) : mix(1, 0.62 - f.d * 0.62, (p - 0.42) / 0.58); lit = mix(lit, 0.86, 0.12); c.beginPath(); c.moveTo(ta[0], ta[1]); c.bezierCurveTo(ta[2], ta[3], ta[4], ta[5], ta[6], ta[7]); for (var q = 1; q <= 4; q++) { var tq = thread(mix(a, b, q / 4)); c.lineTo(tq[6], tq[7]); } c.bezierCurveTo(tb[4], tb[5], tb[2], tb[3], tb[0], tb[1]); c.closePath(); c.fillStyle = shade(lit); c.fill(); } }
      // sharp dark lines deep in the folds, finer near the waist
      for (i = 0; i < FOLDS.length; i++) { f = FOLDS[i]; ta = thread(f.b); c.beginPath(); c.moveTo(ta[0], ta[1]); c.bezierCurveTo(ta[2], ta[3], ta[4], ta[5], ta[6], ta[7]); c.strokeStyle = night ? 'rgba(0,0,0,' + (0.35 + f.d * 0.5) + ')' : 'rgba(52,50,76,' + (0.1 + f.d * 0.42) + ')'; c.lineWidth = 0.35 + f.d * 0.55; c.stroke(); }
      c.globalCompositeOperation = 'source-atop';
      // big soft shapes: she sits, so two knees catch the light, and the sides fall away
      soft(c, -110, -115, 220, 225, 26, night ? 0.95 : 0.62, function (g) { var d = night ? '#000' : '#3f3f5e'; g.fillStyle = d; g.beginPath(); g.moveTo(-120, -110); g.lineTo(-20, -110); g.bezierCurveTo(-46, -40, -62, 0, -70, 40); g.bezierCurveTo(-60, 78, -30, 92, 0, 96); g.lineTo(0, 130); g.lineTo(-130, 130); g.fill(); g.beginPath(); g.moveTo(120, -110); g.lineTo(18, -110); g.bezierCurveTo(34, -50, 44, 0, 50, 34); g.bezierCurveTo(44, 72, 20, 88, 0, 92); g.lineTo(0, 130); g.lineTo(130, 130); g.fill(); });
      soft(c, -110, -115, 220, 225, 20, night ? 0.75 : 0.42, function (g) { g.fillStyle = night ? '#000' : '#3f3f5e'; g.beginPath(); g.ellipse(0, -96, 40, 34, 0, 0, 7); g.fill(); g.fillRect(-3, -60, 7, 130); });
      soft(c, -110, -115, 220, 225, 18, night ? 0.4 : 0.85, function (g) { g.fillStyle = night ? '#ffe9c4' : '#ffffff'; g.beginPath(); g.ellipse(-30, 8, 20, 34, 0.25, 0, 7); g.fill(); g.beginPath(); g.ellipse(25, 14, 15, 28, -0.22, 0, 7); g.fill(); });
      // the hem: gold thread, and a row of tiny shut eyes
      hemLine(c, 0.956, 2.3, gold[1]); hemLine(c, 0.956, 1.6, gold[3]); hemLine(c, 0.959, 0.5, gold[5]); hemLine(c, 0.908, 0.6, gold[2]); hemLine(c, 0.9, 0.35, gold[2]);
      for (i = 0; i < 64; i++) { a = (i + 0.5) / 64; ta = along(thread(a, 0.55), 0.931); tb = along(thread(a, 0.55), 0.96); var an = Math.atan2(tb[1] - ta[1], tb[0] - ta[0]) - 1.5708; c.save(); c.translate(ta[0], ta[1]); c.rotate(an); c.beginPath(); c.moveTo(-1.7, -0.5); c.quadraticCurveTo(0, 1.1, 1.7, -0.5); c.strokeStyle = gold[2]; c.lineWidth = 0.55; c.stroke(); c.restore(); }
      if (night) { robeOutline(c); c.strokeStyle = '#b08a4a'; c.globalAlpha = 0.75; c.lineWidth = 1.6; c.stroke(); c.globalAlpha = 1; }
      c.globalCompositeOperation = 'source-over';
    };
  }
  piece('robe', -100, -102, 200, 200, 6, robe(0)); piece('robeN', -100, -102, 200, 200, 6, robe(1));

  /* ------------------------------------------------------ shoulders and chest */
  function bust(night) {
    return function (c) {
      var skin = ROWS.skin[night], row = ROWS.cloth[night], gold = ROWS.gold[night], i, a, ink = night ? '#000' : '#2b2a3c', dark = night ? '#000' : '#46425e';
      function outline() { line(c, [-5, -206, -7, -200, -10, -196, -17, -192, -27, -189, -38, -187.5, -43, -176, -44, -152, -35, -141, -31, -126, -26, -116, -20.5, -109, -21.5, -87.6, -10, -86.2, 10, -86.2, 21.5, -87.6, 20.5, -109, 26, -116, 31, -126, 35, -141, 44, -152, 43, -176, 38, -187.5, 27, -189, 17, -192, 10, -196, 7, -200, 5, -206], true); }
      outline(); c.strokeStyle = ink; c.lineWidth = 1.4; c.stroke(); c.fillStyle = skin[4]; c.fill(); c.globalCompositeOperation = 'source-atop';
      // bare skin first: collar bones and the hollow of the throat
      soft(c, -60, -215, 120, 130, 7, night ? 0.8 : 0.5, function (g) { g.fillStyle = night ? '#1b1722' : '#8d879c'; g.beginPath(); g.ellipse(0, -207, 17, 13, 0, 0, 7); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-34, -183); g.quadraticCurveTo(-14, -186, -4, -179); g.moveTo(34, -183); g.quadraticCurveTo(14, -186, 4, -179); g.stroke(); g.fillRect(-1.2, -181, 2.4, 9); g.lineWidth = 8; g.beginPath(); g.moveTo(26, -190); g.quadraticCurveTo(46, -184, 45, -160); g.stroke(); });
      soft(c, -60, -215, 120, 130, 5, 0.9, function (g) { g.strokeStyle = skin[5]; g.lineWidth = 2; g.beginPath(); g.moveTo(-36, -186); g.quadraticCurveTo(-16, -189.5, -5, -182.5); g.moveTo(34, -186); g.quadraticCurveTo(16, -189, 6, -182.5); g.stroke(); });
      // the bodice: fine pleats that run from the collar to the waist
      function bodice() { c.beginPath(); c.moveTo(-60, -182); c.lineTo(-40, -180.5); c.bezierCurveTo(-26, -171, -12, -167, 0, -166.5); c.bezierCurveTo(12, -167, 26, -171, 40, -180.5); c.lineTo(60, -182); c.lineTo(60, -80); c.lineTo(-60, -80); c.closePath(); }
      c.save(); bodice(); c.clip(); fillAll(c, row[4]); var N = 30;
      for (i = -N; i <= N; i++) { a = i / N; var x0 = a * 46, y0 = -164 - Math.pow(Math.abs(a), 2.2) * 18, x2 = a * 22, r = (i * 7919 % 13 + 13) % 13 / 13; c.beginPath(); c.moveTo(x0, y0 - 4); c.bezierCurveTo(x0 * 1.06, -144, x0 * 0.72, -122, x2, -86); c.strokeStyle = night ? 'rgba(0,0,0,' + (0.3 + r * 0.5) + ')' : 'rgba(70,68,98,' + (0.12 + r * 0.32) + ')'; c.lineWidth = 0.4 + r * 0.5; c.stroke(); c.beginPath(); c.moveTo(x0 - 0.7, y0 - 4); c.bezierCurveTo(x0 * 1.06 - 0.7, -144, x0 * 0.72 - 0.6, -122, x2 - 0.5, -86); c.strokeStyle = row[5]; c.globalAlpha = 0.7; c.lineWidth = 0.5; c.stroke(); c.globalAlpha = 1; }
      soft(c, -60, -215, 120, 130, 13, night ? 0.95 : 0.5, function (g) { g.fillStyle = dark; g.beginPath(); g.moveTo(60, -190); g.lineTo(30, -176); g.bezierCurveTo(30, -150, 18, -128, 13, -84); g.lineTo(60, -84); g.fill(); g.beginPath(); g.ellipse(-46, -136, 14, 34, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, -122, 34, 5, 0, 0, 7); g.fill(); });
      soft(c, -60, -215, 120, 130, 11, night ? 0.5 : 0.9, function (g) { g.fillStyle = night ? '#ffefd2' : '#fff'; g.beginPath(); g.ellipse(-19, -147, 11, 13, 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(16, -147, 8, 11, -0.2, 0, 7); g.fill(); }); c.restore();
      // gold edge of the collar
      function collar(d) { c.beginPath(); c.moveTo(-46, -183 + d); c.bezierCurveTo(-26, -171 + d, -12, -167 + d, 0, -166.5 + d); c.bezierCurveTo(12, -167 + d, 26, -171 + d, 46, -183 + d); }
      collar(-0.6); c.strokeStyle = gold[0]; c.lineWidth = 3; c.stroke(); collar(-0.6); c.strokeStyle = gold[3]; c.lineWidth = 2.2; c.stroke(); collar(-1.1); c.strokeStyle = gold[5]; c.lineWidth = 0.6; c.stroke(); collar(3); c.strokeStyle = gold[2]; c.lineWidth = 0.6; c.stroke();
      // the belt
      c.beginPath(); c.moveTo(-40, -102); c.quadraticCurveTo(0, -94, 40, -102); c.lineTo(40, -91); c.quadraticCurveTo(0, -83, -40, -91); c.closePath(); c.fillStyle = night ? '#050409' : '#1b1a28'; c.fill(); [[-102, -94], [-91, -83]].forEach(function (q) { c.beginPath(); c.moveTo(-40, q[0]); c.quadraticCurveTo(0, q[1], 40, q[0]); c.strokeStyle = gold[3]; c.lineWidth = 1.1; c.stroke(); });
      c.globalCompositeOperation = 'source-over';
    };
  }
  piece('bust', -52, -210, 104, 132, 9, bust(0)); piece('bustN', -52, -210, 104, 132, 9, bust(1));

  /* ------------------------------------------------------------------- head */
  // origin between the eyes. the face is about 40 wide
  function facePath(c) { line(c, [0, -27, 12, -27, 19.5, -18, 20, -4, 20.4, 5, 19, 13, 15.4, 20.5, 12.4, 26, 7, 32, 0, 32.6, -7, 32, -12.4, 26, -15.4, 20.5, -19, 13, -20.4, 5, -20, -4, -19.5, -18, -12, -27, 0, -27], true); }
  function hairBack(night) {
    return function (c) { var ink = ROWS.ink[night], gold = ROWS.gold[night], i, a, s; line(c, [0, -41, 18, -42, 31, -28, 31, -6, 31.5, 14, 35, 34, 37, 62, 37, 84, 30, 100, 24, 112, 12, 100, -12, 100, -24, 112, -30, 100, -37, 84, -37, 62, -35, 34, -31.5, 14, -31, -6, -31, -28, -18, -42, 0, -41], true); c.fillStyle = ink[1]; c.fill(); c.globalCompositeOperation = 'source-atop';
      for (s = -1; s < 2; s += 2) for (i = 0; i < 15; i++) { a = i / 14; c.beginPath(); c.moveTo(s * mix(4, 29, a), -10); c.bezierCurveTo(s * mix(9, 31, a), 20, s * mix(4, 37, a), 52, s * mix(6, 32, a), 112); c.strokeStyle = i % 5 === 2 ? gold[1] : ink[i % 2 ? 4 : 3]; c.globalAlpha = i % 5 === 2 ? 0.6 : 0.8; c.lineWidth = i % 5 === 2 ? 0.4 : 0.7; c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
  }
  piece('hair', -44, -50, 88, 166, 8, hairBack(0)); piece('hairN', -44, -50, 88, 166, 8, hairBack(1));
  function head(night) {
    return function (c) {
      var skin = ROWS.skin[night], ink = ROWS.ink[night], gold = ROWS.gold[night], i, a, m = night ? '#050308' : '#7d7890';
      line(c, [0, -40, 17, -41, 30, -28, 30, -8, 30, 0, 0, 0, 0, 0, -30, 0, -30, -8, -30, -28, -17, -41, 0, -40], true); c.fillStyle = ink[1]; c.fill();
      facePath(c); c.fillStyle = skin[4]; c.fill(); c.save(); facePath(c); c.clip();
      // form: light on the brow, cheek and chin, shadow under and on her left
      soft(c, -34, -44, 68, 90, 10, night ? 0.95 : 0.8, function (g) { g.fillStyle = m; g.beginPath(); g.moveTo(34, -40); g.lineTo(15.5, -26); g.bezierCurveTo(17, -8, 16, 6, 12, 17); g.bezierCurveTo(9, 26, 4, 30, -4, 34); g.lineTo(34, 46); g.fill(); g.beginPath(); g.moveTo(-34, 0); g.lineTo(-19.5, 2); g.bezierCurveTo(-18, 14, -12, 26, -4, 33); g.lineTo(-34, 46); g.fill(); g.fillRect(-34, -44, 68, 17); });
      soft(c, -34, -44, 68, 90, 5, night ? 0.95 : 0.6, function (g) { g.fillStyle = m; [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(s * 2.6, -3); g.quadraticCurveTo(s * 5, -7.6, s * 12.5, -6.6); g.quadraticCurveTo(s * 7, -4, s * 4.4, 0.6); g.fill(); }); g.beginPath(); g.moveTo(1.4, -5); g.lineTo(4.6, 11); g.lineTo(1.2, 12.5); g.fill(); g.beginPath(); g.ellipse(0, 14.2, 4.6, 1.3, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 24.2, 5.2, 1.3, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(9.5, 5.4, 6, 1.2, 0.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(-9.5, 5.6, 6, 1.0, -0.1, 0, 7); g.fill(); });
      soft(c, -34, -44, 68, 90, 5, night ? 0.75 : 1, function (g) { g.fillStyle = skin[5]; g.beginPath(); g.ellipse(-3.6, -15, 9, 5.5, 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(-0.7, 3, 1.1, 8.5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-0.5, 10.4, 2, 1.8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-11.4, 10.4, 4.2, 3, 0.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(9.8, 10.2, 3, 2.4, -0.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(-1.2, 28.4, 3, 1.8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-9.4, 0.7, 4, 1.8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(9, 0.8, 3.6, 1.6, 0, 0, 7); g.fill(); });
      if (!night) soft(c, -34, -44, 68, 90, 9, 0.2, function (g) { g.fillStyle = '#e0765c'; g.beginPath(); g.ellipse(-12, 11, 5, 3.4, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(12, 11, 5, 3.4, 0, 0, 7); g.fill(); });
      c.restore(); facePath(c); c.strokeStyle = night ? '#000' : '#4a475e'; c.lineWidth = 0.5; c.stroke();
      // hair: two smooth wings from a middle parting, combed like carved black stone
      [1, -1].forEach(function (s) {
        c.save(); c.scale(s, 1); line(c, [0, -40, 17, -41, 30, -28, 30.5, -8, 31, 8, 30, 26, 27.6, 48, 25, 49, 23, 49, 21.4, 47, 20, 38, 20, 30, 21, 14, 20.6, 3, 18.4, -10, 12.4, -18.2, 8, -22, 3.4, -23.6, 0, -25.4], true); c.fillStyle = ink[2]; c.fill(); c.save(); c.clip(); for (i = 0; i < 17; i++) { a = i / 16; line(c, [0.2, mix(-25.5, -40, a), mix(11, 18, a), mix(-18.5, -41, a), mix(19, 30, a), mix(-10, -28, a), mix(20, 30.4, a), mix(0, -8, a), mix(21, 31, a), mix(14, 10, a), mix(20, 29.6, a), mix(30, 26, a), mix(22, 27, a), 49]); c.strokeStyle = i % 4 === 1 ? gold[1] : i % 2 ? ink[4] : ink[3]; c.globalAlpha = i % 4 === 1 ? 0.75 : 0.9; c.lineWidth = i % 4 === 1 ? 0.35 : 0.5; c.stroke(); } c.globalAlpha = 1;
        soft(c, 0, -46, 34, 98, 6, s < 0 ? 0.7 : 0.36, function (g) { g.strokeStyle = night ? '#a88a55' : '#8f92b8'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(21, -20); g.quadraticCurveTo(27, -8, 26, 14); g.stroke(); }); c.restore();
        // the braid that crowns her
        for (i = 0; i < 9; i++) { a = mix(-1.5, 0.05, i / 8); var x = Math.cos(a) * 28.5, y = -13 + Math.sin(a) * 27; c.save(); c.translate(x, y); c.rotate(a + 1.5708 + 0.62); c.beginPath(); c.ellipse(0, 0, 5.4, 3.1, 0, 0, 7); c.fillStyle = ink[1]; c.fill(); c.strokeStyle = night ? '#6b5328' : '#4c4c70'; c.lineWidth = 0.5; c.stroke(); for (var j = -1; j < 2; j++) { c.beginPath(); c.moveTo(-4.2, j * 1.2); c.quadraticCurveTo(0, j * 2.3 - 0.3, 4.2, j * 1.2); c.strokeStyle = j < 0 && s < 0 ? (night ? '#c9a55e' : '#a3a5cc') : ink[4]; c.lineWidth = 0.45; c.stroke(); } c.restore(); } c.restore();
      });
      // a thin gold circlet over the brow
      c.beginPath(); c.moveTo(-27, -17.5); c.bezierCurveTo(-16, -13.5, -7, -15.5, 0, -19); c.bezierCurveTo(7, -15.5, 16, -13.5, 27, -17.5); c.strokeStyle = gold[0]; c.lineWidth = 1.7; c.stroke(); c.strokeStyle = gold[3]; c.lineWidth = 1.1; c.stroke(); c.translate(0, -0.25); c.strokeStyle = gold[5]; c.lineWidth = 0.3; c.stroke(); c.translate(0, 0.25);
    };
  }
  piece('head', -40, -50, 80, 104, 14, head(0)); piece('headN', -40, -50, 80, 104, 14, head(1));
  function features(night) {
    return function (c) {
      var skin = ROWS.skin[night], gold = ROWS.gold[night], d = night ? '#1a1420' : '#5b5468', s;
      for (s = -1; s < 2; s += 2) { brush(c, 3.2 * s, -7.2, 9.2 * s, -11.6, 16.6 * s, -6.6, 0.62, night ? '#6e5526' : '#6a5a55'); brush(c, 4.4 * s, -1.0, 9.6 * s, -4.9, 15.4 * s, -0.6, 0.24, d); }
      // nose: one side line, the wings and two small shadows
      line(c, [2.0, 3, 2.4, 7, 4.4, 9.4, 4.3, 11.4, 4.2, 12.6, 3.2, 12.8, 2.6, 12.6]); c.strokeStyle = d; c.globalAlpha = 0.5; c.globalAlpha = 0.3; c.lineWidth = 0.4; c.stroke(); line(c, [-3.4, 9.8, -4.5, 10.6, -4.5, 12.6, -2.6, 12.5]); c.stroke(); c.globalAlpha = 0.85; brush(c, -3.1, 12.5, -1.9, 11.7, -0.8, 12.9, 0.5, d); brush(c, 3.1, 12.5, 1.9, 11.7, 0.8, 12.9, 0.5, d); c.globalAlpha = 1;
      // mouth: a smile you are not sure about
      line(c, [-5.8, 18.8, -3.8, 17.8, -2, 16.9, -1, 17.0, -0.5, 17.2, 0.5, 17.2, 1, 17.0, 2, 16.9, 3.8, 17.8, 5.8, 18.8, 4, 19.4, 2, 19.2, 0, 19.5, -2, 19.2, -4, 19.4, -5.8, 18.8], true); c.fillStyle = night ? '#7a4a22' : '#a5685f'; c.fill();
      var lip = c.createLinearGradient(0, 19, 0, 23); lip.addColorStop(0, night ? '#8f5f2c' : '#b67d72'); lip.addColorStop(0.5, night ? '#c8944c' : '#d6a598'); lip.addColorStop(1, night ? '#7d5126' : '#b8857a'); line(c, [-5.4, 18.9, -4, 19.4, -2, 19.2, 0, 19.5, 2, 19.2, 4, 19.4, 5.4, 18.9, 4, 21.4, 2.2, 22.6, 0, 22.6, -2.2, 22.6, -4, 21.4, -5.4, 18.9], true); c.fillStyle = lip; c.fill();
      brush(c, -2.4, 20.7, -0.6, 21.3, 1.6, 20.7, 0.34, night ? '#ffdf9a' : '#fff1ea'); brush(c, -6.8, 18.1, 0, 20.9, 6.8, 18.1, 0.42, night ? '#1c0c06' : '#5e3336');
      c.fillStyle = skin[5];
    };
  }
  piece('features', -22, -16, 44, 44, 16, features(0)); piece('featuresN', -22, -16, 44, 44, 16, features(1));
  // her eyes when they are shut
  piece('lids', -22, -8, 44, 20, 16, function (c) { var m, k, q, x, y; for (m = -1; m < 2; m += 2) { c.beginPath(); c.moveTo(3.9 * m, 0.9); c.quadraticCurveTo(9.4 * m, 5.0, 16.6 * m, -0.7); c.quadraticCurveTo(10.4 * m, 6.7, 3.9 * m, 0.9); c.fillStyle = '#17131d'; c.fill(); for (k = 0; k < 11; k++) { q = 0.3 + k * 0.066; x = mix(mix(3.9, 9.6, q), mix(9.6, 16.4, q), q) * m; y = mix(mix(0.9, 5.7, q), mix(5.7, -0.5, q), q); brush(c, x, y, x + m * (0.1 + k * 0.1), y + 1.2 + k * 0.05, x + m * (0.35 + k * 0.27), y + 1.9 + Math.sin(k / 10 * 3.1) * 0.9 - k * 0.09, 0.22, '#17131d'); } } });
  // one mark in her mantle: shut it is a small gold stitch, open it is an eye. 10 wide
  piece('stitch', -6, -4, 12, 9, 12, function (c) { var i, g = ROWS.gold[0]; c.beginPath(); c.moveTo(-4.6, -0.6); c.quadraticCurveTo(0, 3.4, 4.6, -0.6); c.strokeStyle = g[3]; c.lineWidth = 0.95; c.stroke(); for (i = -2; i < 3; i++) { c.beginPath(); c.moveTo(i * 1.5, 1.35 - i * i * 0.3); c.lineTo(i * 2.05, 3.2 - i * i * 0.36); c.lineWidth = 0.55; c.stroke(); } });
  piece('eyeball', -6, -5, 12, 10, 12, function (c) { c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(0, -5.6, 5, 0); c.quadraticCurveTo(0, 5.6, -5, 0); c.fillStyle = '#fff3cf'; c.fill(); c.strokeStyle = '#e8a52e'; c.lineWidth = 0.8; c.stroke(); });
  piece('pins', -70, -70, 140, 90, 8, function (c) { var i, a, l, g = ROWS.gold[0], x, y; for (i = -5; i <= 5; i++) { a = -1.5708 + i * 0.235; l = [66, 52, 60, 48, 54, 45][Math.abs(i)]; x = Math.cos(a); y = Math.sin(a); c.beginPath(); c.moveTo(x * 26, y * 26); c.lineTo(x * l, y * l); c.strokeStyle = '#1a1206'; c.lineWidth = 1.7; c.stroke(); c.strokeStyle = g[3]; c.lineWidth = 0.95; c.stroke(); c.beginPath(); c.arc(x * l, y * l, i % 2 ? 1.2 : 1.7, 0, 7); c.fillStyle = g[4]; c.fill(); c.strokeStyle = '#3a250a'; c.lineWidth = 0.35; c.stroke(); } });
  piece('rays', -130, -130, 260, 260, 4, function (c) { var i, a, l, g = ROWS.gold[1]; for (i = 0; i < 48; i++) { a = i / 48 * TAU; l = i % 4 === 0 ? 1 : i % 2 === 0 ? 0.7 : 0.48; var r0 = 26, r1 = 40 + 88 * l, rm = mix(r0, r1, 0.3), x = Math.cos(a), y = Math.sin(a), w = i % 4 === 0 ? 1.0 : 0.55; c.beginPath(); c.moveTo(x * r0, y * r0); c.lineTo(x * rm - y * w, y * rm + x * w); c.lineTo(x * r1, y * r1); c.lineTo(x * rm + y * w, y * rm - x * w); c.closePath(); c.fillStyle = i % 4 === 0 ? g[4] : g[3]; c.fill(); } });

  /* ------------------------------------------------------------ gun barrels */
  // all point to +x from the ring at 0,0. long: where the muzzle is
  var GUNS = [{ long: 24, r: 2.5 }, { long: 35, r: 3.3 }, { long: 50, r: 5 }, { long: 92, r: 11 }];
  function tube(c, prof, row, flat) { // a turned shape: x, half width, x, half width ...
    var i, k, n = 7; for (k = -1; k < n; k++) { var w = k < 0 ? 1 : 1 - k / n * 0.92, o = k < 0 ? 0 : -(1 - w) * 0.45; c.beginPath(); for (i = 0; i < prof.length; i += 2) c[i ? 'lineTo' : 'moveTo'](prof[i], prof[i + 1] * (o + w)); for (i = prof.length - 2; i >= 0; i -= 2) c.lineTo(prof[i], prof[i + 1] * (o - w)); c.closePath(); if (k < 0) { c.strokeStyle = flat || '#241703'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.stroke(); } else { c.fillStyle = row[Math.min(5, Math.round(k / (n - 1) * 5))]; c.fill(); } }
  }
  function ringAt(c, x, w, h, row) { var g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, row[2]); g.addColorStop(0.3, row[5]); g.addColorStop(0.55, row[3]); g.addColorStop(1, row[0]); c.fillStyle = g; c.strokeStyle = '#241703'; c.lineWidth = 0.6; c.beginPath(); c.rect(x - w / 2, -h, w, h * 2); c.fill(); c.stroke(); }
  function hole(c, x, y, r) { c.beginPath(); c.ellipse(x, y, r * 0.42, r, 0, 0, 7); c.fillStyle = '#0d0803'; c.fill(); c.strokeStyle = ROWS.gold[0][4]; c.lineWidth = r * 0.28; c.stroke(); }
  function leaf(c, x0, y0, x1, y1, w, row) { var dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy), u = -dy / l * w, v = dx / l * w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + dx * 0.35 + u, y0 + dy * 0.35 + v, x1, y1); c.quadraticCurveTo(x0 + dx * 0.35 - u, y0 + dy * 0.35 - v, x0, y0); c.fillStyle = row[3]; c.fill(); c.strokeStyle = '#241703'; c.lineWidth = 0.7; c.stroke(); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = row[5]; c.lineWidth = 0.45; c.stroke(); }
  function gunPaint(kind, broken) {
    return function (c) {
      var row = broken ? ['#17120c', '#33291c', '#574934', '#7a6a50', '#a39274', '#cbbd9f'] : ROWS.gold[0], i, y;
      if (kind === 0) { leaf(c, -2, 0, -13, 0, 2.4, row); tube(c, [-3, 3.6, 1, 4.6, 4, 2.6, 18, 1.7, 21, 1.6, 22, 2.6, 24, 2.6], row); ringAt(c, 5, 1.6, 3.4, row); ringAt(c, 12, 1, 2.5, row); hole(c, 24, 0, 1.6); }
      if (kind === 1) { leaf(c, -2, -1, -17, -6, 2.6, row); leaf(c, -2, 1, -17, 6, 2.6, row); for (i = 1; i >= -1; i -= 2) { c.save(); c.translate(0, i * 2.7); tube(c, [0, 2.4, 6, 2.5, 28, 1.7, 31, 1.7, 32, 2.5, 35, 2.4], row); hole(c, 35, 0, 1.5); c.restore(); } tube(c, [-5, 4, -1, 7, 4, 6.4, 8, 5], row); ringAt(c, 10, 2, 6.2, row); ringAt(c, 20, 1.6, 5.4, row); }
      if (kind === 2) { leaf(c, -3, 0, -26, 0, 4.4, row); leaf(c, -2, -3, -20, -12, 3.4, row); leaf(c, -2, 3, -20, 12, 3.4, row); [[-4.6, 0], [4.6, 0], [0, 1]].forEach(function (q) { c.save(); c.translate(q[1] * 2, q[0]); tube(c, [0, 3, 8, 3, 38, 2.1, 43, 2.1, 45, 3.2, 48, 3], row); hole(c, 48, 0, 1.9); c.restore(); }); tube(c, [-8, 5, -3, 10.5, 5, 9.8, 11, 7.6], row); ringAt(c, 13, 2.6, 9.4, row); ringAt(c, 27, 2.2, 8, row); ringAt(c, 39, 1.6, 7.4, row); c.beginPath(); c.arc(0, -1.2, 3.4, 0, 7); c.fillStyle = '#140d04'; c.fill(); c.strokeStyle = row[4]; c.lineWidth = 0.9; c.stroke(); }
      if (kind === 3) {
        // the great one: a cathedral that happens to be a machine gun
        for (i = -3; i <= 3; i++) if (i) leaf(c, -8, i * 2.6, -34 + Math.abs(i) * 3, i * 13, 5.4 - Math.abs(i) * 0.6, row); leaf(c, -8, 0, -46, 0, 6.5, row);
        for (i = 0; i < 2; i++) { var s = i ? 1 : -1; leaf(c, 20, s * 13, 58, s * 27, 5.4, row); leaf(c, 10, s * 14, 36, s * 31, 5.4, row); leaf(c, 0, s * 14, 13, s * 33, 5, row); }
        [[-11.5, 0], [11.5, 0], [-7.8, 2], [7.8, 2], [-3.9, 4], [3.9, 4], [0, 6]].forEach(function (q) { c.save(); c.translate(q[1], q[0]); tube(c, [0, 3.4, 16, 3.4, 68, 2.5, 74, 2.5, 77, 4, 82, 3.7], row); hole(c, 82, 0, 2.5); c.restore(); });
        tube(c, [-16, 8, -9, 17, 4, 18.5, 14, 17, 22, 14], row); [[24, 4, 17.5], [44, 3, 15.5], [62, 3, 14.6]].forEach(function (q) { ringAt(c, q[0], q[1], q[2], row); }); for (i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(-6, i * 3.6); c.quadraticCurveTo(6, i * 4.3, 18, i * 3.5); c.strokeStyle = i % 2 ? row[0] : row[5]; c.lineWidth = 0.7; c.stroke(); }
        // the socket. the eye in it is drawn live, see breech()
        c.beginPath(); c.ellipse(2, 0, 7.5, 10, 0, 0, 7); c.fillStyle = '#0f0903'; c.fill(); c.strokeStyle = row[4]; c.lineWidth = 1.4; c.stroke();
      }
      if (broken) { var L = GUNS[kind]; c.globalCompositeOperation = 'source-atop'; c.strokeStyle = '#0a0705'; c.lineWidth = L.r * 0.34; c.beginPath(); c.moveTo(L.long * 0.42, -L.r * 4); c.lineTo(L.long * 0.5, -L.r * 0.5); c.lineTo(L.long * 0.43, L.r * 0.5); c.lineTo(L.long * 0.52, L.r * 4); c.stroke(); c.globalCompositeOperation = 'source-over'; }
    };
  }
  GUNS.forEach(function (G, k) { var b = G.r * 3.6 + 4, a = -(G.r * 4.6 + 6); piece('gun' + k, a, -b, G.long - a + 6, b * 2, 9, gunPaint(k, false)); piece('jam' + k, a, -b, G.long - a + 6, b * 2, 9, gunPaint(k, true)); piece('gunShade' + k, a, -b, G.long - a + 6, b * 2, 2, function (c) { gunPaint(k, false)(c); c.globalCompositeOperation = 'source-in'; fillAll(c, '#14121e'); }); });
  piece('flash', -8, -20, 60, 40, 6, function (c) {
    function tongue(a, l, w, one) { c.save(); c.rotate(a); var g = c.createLinearGradient(0, 0, l, 0); g.addColorStop(0, one ? '#fffef6' : '#ffe690'); g.addColorStop(0.45, one ? '#fff6cf' : '#ffc23e'); g.addColorStop(1, one ? 'rgba(255,240,190,0)' : 'rgba(244,120,14,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-1, 0); c.bezierCurveTo(l * 0.12, -w * 1.5, l * 0.45, -w, l, 0); c.bezierCurveTo(l * 0.45, w, l * 0.12, w * 1.5, -1, 0); c.fill(); c.restore(); }
    tongue(0.95, 15, 2.2); tongue(-0.95, 15, 2.2); tongue(0.42, 27, 3.4); tongue(-0.42, 27, 3.4); tongue(0, 50, 5.4); tongue(0.42, 17, 1.6, 1); tongue(-0.42, 17, 1.6, 1); tongue(0, 34, 3, 1); });

  // the great barrel has an eye. shut when it rests, open when it is awake, wide and burning when the big one is ready
  function breech(c, open, nuke, t) {
    var h = 8 * open, g = ROWS.gold[0]; if (open < 0.06) { c.beginPath(); c.moveTo(1, -7); c.quadraticCurveTo(6.5, 0, 1, 7); for (var i = -2; i < 3; i++) { c.moveTo(3.4 - i * i * 0.35, i * 2.6); c.lineTo(6.4 - i * i * 0.3, i * 3.3); } c.strokeStyle = g[4]; c.lineWidth = 1.1; c.stroke(); return; }
    c.beginPath(); c.moveTo(2, -8.4); c.quadraticCurveTo(2 + h, 0, 2, 8.4); c.quadraticCurveTo(2 - h, 0, 2, -8.4); c.fillStyle = blend([255, 243, 207], [255, 255, 255], nuke); c.fill(); c.strokeStyle = '#e8a52e'; c.lineWidth = 0.8; c.stroke(); c.beginPath(); c.ellipse(2.4, 0, Math.min(2.8, h * 0.46), 2.8 - nuke * 1.4, 0, 0, TAU); c.fillStyle = blend([12, 5, 4], [200, 40, 0], nuke); c.fill();
  }
  var BOW = new Float32Array(32), BOWT = -1, BOWD = 0;   // how far each one has bowed, softly
  function barrel(c, G, s) {
    var k = G.kind || 0, L = GUNS[k], n = (G.i || 0) & 31, px = scaleOf(c, s), T = s.t || 0, H = root.War ? root.War.HALO : 168, x = Math.cos(G.a) * H, y = Math.sin(G.a) * H, t = one(s.terror), jam = G.jam > 0, spin = G.spin === undefined ? 1 : one(G.spin), climb = one(G.climb), blind = one(G.blind), nuke = k === 3 && !jam ? one(G.nuke) : 0, hot = jam || G.hush ? 0 : one((G.heat || 0) / 0.06), beat, bow, kick, a, i, q, u, v;
    if (T !== BOWT) { BOWD = BOWT < 0 || T < BOWT || T - BOWT > 0.5 ? 1 : 1 - Math.exp((BOWT - T) * 11); BOWT = T; } BOW[n] += ((G.hush ? 1 : 0) - BOW[n]) * BOWD; bow = BOW[n]; beat = hot > 0 ? Math.abs(Math.sin(T * 71 + n * 2.4)) : 0; kick = hot * beat * (1.4 + k * 0.9);
    a = G.aim + (jam ? Math.sin(T * 23 + k) * 0.03 + 0.22 : 0) + (climb > 0.02 ? Math.sin(T * 31 + n) * 0.07 * climb : 0); c.save(); c.translate(x, y);
    if (G.held) { blot(c, 'warm', 0, 0, L.r * 5 + 16, L.r * 5 + 16, 0.85); c.beginPath(); c.arc(0, 0, L.r * 3 + 9 + Math.sin(T * 6) * 1.2, 0, TAU); c.strokeStyle = '#c98a1e'; c.lineWidth = 1.6; c.stroke(); }
    if (nuke > 0.25) { q = part(nuke, 0.25, 1); v = q * (0.85 + 0.15 * Math.sin(T * (3 + nuke * 9))); blot(c, 'warm', Math.cos(a) * 26, Math.sin(a) * 26, 44 + q * 40, 44 + q * 40, v * 0.9); if (nuke > 0.6) { q = part(nuke, 0.6, 1); c.save(); c.translate(Math.cos(a) * 4, Math.sin(a) * 4); c.rotate(T * 0.5); c.scale(0.4 + q * 0.4, 0.4 + q * 0.4); stamp(c, 'rays', px, q); c.restore(); } }
    else if (t > 0.05) blot(c, 'warm', Math.cos(a) * L.long * 0.4, Math.sin(a) * L.long * 0.4, L.long * 0.7, L.long * 0.7, t * 0.34 * (1 - bow * 0.7));
    if (t < 0.95) { c.save(); c.translate(1.5 + k * (1 - bow * 0.6), (5 + k * 2.2) * (1 - bow * 0.5)); c.rotate(a); c.scale(1 - bow * 0.24, 1); stamp(c, 'gunShade' + k, px, 0.24 * (1 - t)); c.restore(); }
    // silent: it bows, so it looks shorter, and goes dim
    c.rotate(a); c.scale(1 - bow * 0.24 - (1 - spin) * 0.07 * (1 - bow), 1); c.translate(-kick, 0); if (jam) stamp(c, 'jam' + k, px); else { stamp(c, 'gun' + k, px); if (bow > 0.02) stamp(c, 'jam' + k, px, bow * 0.62); if (k === 3) breech(c, one((0.42 * spin * (1 - bow) + nuke * 0.75) * (1 - blind * 0.7)), part(nuke, 0.7, 1), t); }
    if (hot > 0) { blot(c, 'red', L.long * 0.8, 0, L.long * 0.34, L.r * 1.6, 0.34 * hot); var f = [0.62, 0.8, 1.1, 1.75][k] * (0.7 + beat * 0.55); blot(c, 'warm', L.long + 8 * f, 0, 26 * f, 20 * f, 0.62); c.save(); c.translate(L.long - 1, 0); c.scale(f, f * (k > 1 ? 1.35 : 1) * (0.75 + 0.5 * Math.abs(Math.sin(T * 113 + k)))); stamp(c, 'flash', px); c.restore(); }
    // smoke when it is broken, a grey haze before the muzzle when the dead lie in its way
    if (jam) for (i = 0; i < 3; i++) { q = (T * 0.7 + i / 3) % 1; blot(c, 'dark', L.long * 0.5 - q * 5, 0, 5 + q * 9 + k * 2, 5 + q * 9 + k * 2, 0.4 * (1 - q)); }
    else if (blind > 0.3 && bow < 0.5) { q = part(blind, 0.3, 0.9); blot(c, t > 0.5 ? 'fog' : 'dark', L.long * 1.05, Math.sin(T * 1.3 + n) * 2, 8 + L.r * 2.2, 7 + L.r * 2, q * 0.6); }
    // little ones climbing on it
    if (climb > 0.08) { q = Math.ceil(climb * (4 + k * 2)); c.beginPath(); for (i = 0; i < q; i++) { u = L.long * (0.12 + 0.76 * ((i * 0.618 + 0.1) % 1)); v = (i % 2 ? 1 : -1) * L.r * (0.5 + 0.3 * Math.sin(T * 9 + i * 2)); c.moveTo(u - 1.9, v - 0.7); c.lineTo(u + 0.6, v); c.lineTo(u - 1.7, v + 1.1); c.moveTo(u + 0.6, v); c.lineTo(u + 1.9, v + Math.sin(T * 14 + i) * 1.3); c.moveTo(u + 2.6, v); c.arc(u + 1.9, v, 0.7, 0, TAU); } c.strokeStyle = '#8e2412'; c.lineWidth = 1.9; c.stroke(); c.strokeStyle = '#e0492c'; c.lineWidth = 1.1; c.stroke(); }
    c.restore();
    // winding up again: a thin gold ring closes around its foot
    if (spin < 0.97 && !jam && bow < 0.6) { c.beginPath(); c.arc(x, y, L.r * 1.9 + 5, -1.5708, -1.5708 + spin * TAU); c.strokeStyle = t > 0.5 ? '#ffe08c' : '#b57a18'; c.lineWidth = 1.5; c.globalAlpha = (1 - bow) * 0.9; c.stroke(); c.globalAlpha = 1; }
  }

  /* --------------------------------------------------- behind the whole crowd */
  function halo(c, night, thin) {
    var i, a, gold = ROWS.gold[night], H = 168; if (night) { c.beginPath(); c.arc(0, 0, H, 0, TAU); c.strokeStyle = 'rgba(255,190,80,0.16)'; c.lineWidth = 12; c.stroke(); c.lineWidth = 6; c.stroke(); }
    c.beginPath(); c.arc(0, 0, H, 0, TAU); c.strokeStyle = gold[1]; c.lineWidth = Math.max(2.2, thin); c.stroke(); c.strokeStyle = gold[3]; c.lineWidth = Math.max(1.3, thin); c.stroke();
    c.beginPath(); c.arc(0, 0, H - 6, 0, TAU); c.moveTo(H + 5, 0); c.arc(0, 0, H + 5, 0, TAU); for (i = 0; i < 120; i++) { a = i / 120 * TAU; var r1 = i % 10 === 0 ? H - 15 : i % 5 === 0 ? H - 11 : H - 8.5; c.moveTo(Math.cos(a) * (H - 6), Math.sin(a) * (H - 6)); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); } c.strokeStyle = gold[2]; c.lineWidth = Math.max(0.55, thin * 0.8); c.stroke();
    c.beginPath(); for (i = 0; i < 12; i++) { a = i / 12 * TAU; c.moveTo(Math.cos(a) * (H - 18) + 1.6, Math.sin(a) * (H - 18)); c.arc(Math.cos(a) * (H - 18), Math.sin(a) * (H - 18), 1.6, 0, TAU); } c.fillStyle = gold[2]; c.fill();
  }
  function shade(c) { blot(c, 'dark', 26, 34, 164, 118, 0.2); blot(c, 'dark', 9, 16, 116, 108, 0.62); }
  piece('shade', -140, -100, 332, 256, 2, shade); piece('halo', -176, -176, 352, 352, 6, function (c, k) { halo(c, 0, 1 / k); }); piece('ground', -176, -176, 370, 352, 6, function (c, k) { shade(c); halo(c, 0, 1 / k); });
  piece('haloN', -176, -176, 352, 352, 6, function (c, k) { halo(c, 1, 1 / k); }); piece('light', -330, -360, 660, 660, 0.5, function (c) { blot(c, 'warm', 0, -30, 330, 330, 0.2); blot(c, 'white', 0, 20, 150, 130, 0.22); });
  function back(c, s) {
    var t = one(s.terror), px = scaleOf(c, s), z = one(s.sleep), H = root.War ? root.War.HALO / 168 : 1; settle(px);
    if (t < 0.01 && z < 0.01) stamp(c, 'ground', px); else { stamp(c, 'shade', px, 1 - t); stamp(c, 'light', px, t); c.save(); c.scale(H, H); stamp(c, 'halo', px, (1 - t) * (1 - z * 0.75)); stamp(c, 'haloN', px, t * (1 - z * 0.75)); c.restore(); }
    if (s.belly > 0.03 && t < 0.9) blot(c, 'warm', 0, 30, 130 + s.belly * 60, 110 + s.belly * 50, s.belly * 0.4 * (1 - t));
    if (s.hurt > 0.01) blot(c, 'red', 0, 14, 138, 128, one(s.hurt) * 0.5);
  }

  /* --------------------------------------------------------------- her body */
  // the edge of her mantle, from the curled tip over her head down to the ground, like one big petal.
  // x, y, thickness of the porcelain. left side, right side
  var REST = [[17, -358, 0.8, -13, -334, 7.5, -41, -298, 10, -56, -248, 9.5, -62, -198, 8, -72, -148, 7, -83, -94, 6, -92, -40, 5, -86, 16, 3], [17, -358, 0.8, 21, -331, 5, 42, -298, 8, 56, -248, 9.5, 62, -198, 8, 72, -148, 7, 83, -94, 6, 92, -40, 5, 86, 16, 3]];
  var OPEN = [[14, -364, 0.8, -17, -338, 7, -46, -302, 9, -66, -262, 8, 0, 0, 6, 0, 0, 5, 0, 0, 5, 0, 0, 4.5, -86, 16, 3], [14, -364, 0.8, 23, -335, 5, 47, -302, 8, 66, -262, 8, 0, 0, 6, 0, 0, 5, 0, 0, 5, 0, 0, 4.5, 86, 16, 3]];
  var N1 = 41, HEM = 26, EX = [new Float32Array(N1), new Float32Array(N1)], EY = [new Float32Array(N1), new Float32Array(N1)], EU = [new Float32Array(N1), new Float32Array(N1)], EV = [new Float32Array(N1), new Float32Array(N1)], ET = [new Float32Array(N1), new Float32Array(N1)], tmp = new Array(27);
  // the little eyes. along the edge: how far down, how far in. in the open wings: across, down
  var MARKS = (function () { var L = [], r = dice(5), side, i, k, x, y; for (side = 0; side < 2; side++) { for (i = 0; i < 10; i++) L.push({ s: side, u: 0.105 + i * 0.044, d: 8.5, z: 0.86, p: r(), w: 0 }); for (i = 0; i < 4; i++) L.push({ s: side, u: 0.3 + i * 0.047, d: 18.5, z: 0.7, p: r(), w: 0 }); for (i = 0; i < 9; i++) L.push({ s: side, u: 0.56 + i * 0.045, d: 8.5, z: 0.8, p: r(), w: 0 });
    var W = []; for (k = 0; k < 900 && W.length < 24; k++) { x = 0.07 + r() * 0.8; y = r(); if (W.every(function (q) { return Math.hypot((q.x - x) * 92, (q.y - y) * 176) > 17.5; })) W.push({ s: side, x: x, y: y, z: 0.8 + r() * r() * 0.9, p: r(), w: 1 }); } L = L.concat(W); } return L; })();
  // everybody she ever took in, far down inside her
  var SOULS = (function () { var L = [], r = dice(99), i; for (i = 0; i < 90; i++) L.push(r(), r(), 0.35 + r() * r() * 1.1, 0.4 + r()); return L; })();
  var P6 = new Array(9), P9 = new Array(12), P12 = new Array(15), P18 = new Array(18);
  function elbow(sx, sy, wx, wy, a, b, side) { var dx = wx - sx, dy = wy - sy, l = Math.sqrt(dx * dx + dy * dy) || 1, d = Math.min(a + b - 0.5, l), q = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - q * q)); q *= l / d; return [sx + dx / l * q - dy / l * h * side, sy + dy / l * q + dx / l * h * side]; }

  function mantleEdge(side, o, wx, wy, grow, z, lean) {
    var m = side ? 1 : -1, i, x, y, A = REST[side], B = OPEN[side]; for (i = 0; i < 27; i += 3) {
      x = B[i]; y = B[i + 1]; if (i === 12) { x = mix(B[9], wx, 0.5); y = mix(B[10], wy - 10, 0.5) + 9; } else if (i === 15) { x = wx + m * 7; y = wy - 8; } else if (i === 18) { x = mix(wx, m * 92, 0.12) + m * 4; y = mix(wy, 16, 0.4); } else if (i === 21) { x = mix(wx, m * 92, 0.6) + m * 3; y = mix(wy, 16, 0.78); }
      x = mix(A[i], x, o); y = mix(A[i + 1], y, o); if (z) x *= 1 - z * 0.12; if (y < -96 && (i < 12 || o < 1)) y -= grow * one((-96 - y) / 100) * (i < 12 ? 1 : 1 - o); tmp[i] = x + lean * one(-y / 200) * (i < 12 ? 1 : 1 - o); tmp[i + 1] = y + z * 14 * one(-y / 300); tmp[i + 2] = mix(A[i + 2], B[i + 2], o);
    }
    bend(tmp, N1); for (i = 0; i < N1; i++) { EX[side][i] = X[i]; EY[side][i] = Y[i]; EU[side][i] = U[i] * -m; EV[side][i] = V[i] * -m; ET[side][i] = R[i]; }
  }
  function mantlePath(c, out) {
    var j, i, side, x, y, qx, qy, n = N1 * 2 - 1; c.beginPath(); for (j = 0; j < n; j++) { side = j < N1 ? 0 : 1; i = side ? j - N1 + 1 : N1 - 1 - j; x = EX[side][i] + EU[side][i] * ET[side][i] * out; y = EY[side][i] + EV[side][i] * ET[side][i] * out; if (!j) c.moveTo(x, y); else if (i === 0) c.lineTo(x, y); else if (side && i === 1) c.lineTo((qx + x) / 2, (qy + y) / 2); else c.quadraticCurveTo(qx, qy, (qx + x) / 2, (qy + y) / 2); qx = x; qy = y; } c.lineTo(qx, qy); c.closePath();
  }
  function edgeAt(side, y) { for (var i = N1 - 1; i > 0; i--) if (EY[side][i - 1] <= y) { var a = EY[side][i - 1], b = EY[side][i]; return mix(EX[side][i - 1], EX[side][i], b - a > 0.01 ? one((y - a) / (b - a)) : 0); } return EX[side][0]; }

  // two outer petals behind the mantle
  var PETAL = [[233, 231, 232], [185, 183, 196]];
  function petals(c, o, t, z, grow, lean, breath, far, gold, thin) {
    for (var side = 0; side < 2; side++) {
      var m = side ? 1 : -1, tx = m * (mix(110, 142, o) + t * 26 - z * 34) + lean * 0.7, ty = mix(-246, -304, o) - grow * 0.9 + breath * 1.2 + z * 10, i, k, bx0 = m * 86, ix = m * 18, iy = -110;
      var qx = tx - m * 11, qy = ty + 40, ax = m * (mix(116, 128, o) - z * 14), ay = -50, cx = m * (mix(88, 106, o) - z * 12) + (tx - m * 110) * 0.2, cy = qy + 76; function outer() { c.bezierCurveTo(ax, ay, cx, cy, qx, qy); c.quadraticCurveTo(tx - m * 6, ty + 16, tx + m * 7, ty); }
      c.beginPath(); c.moveTo(bx0, 14); outer(); c.bezierCurveTo(tx - m * 16, ty + 5, m * 40, -200 - grow * 0.6, ix, iy); c.closePath(); c.strokeStyle = blend([51, 49, 74], [130, 104, 58], t); c.lineWidth = Math.max(1.5, thin * 1.5); c.stroke();
      var g = c.createLinearGradient(tx, ty, m * 40, -60); g.addColorStop(0, far[5]); g.addColorStop(0.3, blend(PETAL[0], [71, 66, 80], t)); g.addColorStop(0.62, blend(PETAL[1], [18, 15, 26], t)); g.addColorStop(1, far[0]); c.fillStyle = g; c.fill(); c.save(); c.clip();
      c.beginPath(); for (i = 0; i < 6; i++) { k = i / 5; k = 0.12 + k * 0.8; c.moveTo(mix(bx0, ix, k), mix(14, iy, k)); c.bezierCurveTo(mix(ax, m * 40, k), mix(ay, -200 - grow * 0.6, k), mix(cx, tx - m * 16, k), mix(cy - 20, ty + 5, k), tx + m * 3, ty + 4); } c.strokeStyle = t < 0.5 ? far[1] : far[2]; c.globalAlpha = 0.6; c.lineWidth = 0.7; c.stroke(); c.restore();
      c.beginPath(); c.moveTo(bx0, 14); outer(); c.strokeStyle = gold[1]; c.lineWidth = 1.7; c.stroke(); c.strokeStyle = gold[4]; c.lineWidth = 0.7; c.stroke();
    }
  }

  // calm is most of the game, so then she is only a few pictures: the still parts, the breathing parts, her head
  var STILL = { t: 0, open: 0, eyes: 0, terror: 0, look: 0, belly: 0, hurt: 0, hp: 1, recoil: 0, sleep: 0 };
  piece('calm1', -128, -364, 256, 462, 6, function (c) { live(c, STILL, 1); }); piece('calm2', -50, -240, 100, 158, 8, function (c) { live(c, STILL, 2); }); piece('calm3', -80, -214, 160, 158, 8, function (c) { live(c, STILL, 4); });
  piece('calm4', -40, -50, 80, 104, 14, function (c, k) { stamp(c, 'head', k); c.translate(0, 0.5); stamp(c, 'features', k); stamp(c, 'lids', k); });
  function front(c, s) {
    var px = scaleOf(c, s); if (px > 7 || s.open > 0.04 || s.terror > 0.004 || s.eyes > 0.004 || s.sleep > 0.004 || s.recoil > 0.02) { live(c, s, 7); return; }
    var T = s.t || 0, breath = Math.sin(T * 1.05), belly = one(s.belly), low = 1 - one(s.hp === undefined ? 1 : s.hp), hurt = one(s.hurt), lean = hurt * Math.sin(T * 37) * 0.7, k = 1 - breath * 0.014, hx = lean, hy = -96 - 104 * k - 46 + belly * 1.5, tilt = 0.075 + Math.sin(T * 0.52) * 0.012;
    stamp(c, 'calm1', px); if (hurt > 0.01) { c.save(); c.beginPath(); c.arc(0, 0, 90, 0, Math.PI); c.clip(); blot(c, 'red', 0, 96, 120, 62, hurt * 0.75); c.restore(); }
    c.save(); c.translate(hx, hy - 8); c.rotate(tilt); stamp(c, 'pins', px); c.restore(); c.save(); c.translate(hx, hy); c.rotate(tilt * 0.6); stamp(c, 'hair', px); c.restore();
    c.save(); c.transform(1, 0, -lean / 100, k, -0.96 * lean, -96 + 96 * k); stamp(c, 'calm2', px); c.restore(); var gx = hx * 0.3, gy = -137 + breath * 1.2; if (belly > 0.004) glowBack(c, gx, gy, belly, 0);
    c.save(); c.transform(1, 0, -lean / 100, k, -0.96 * lean, -96 + 96 * k); stamp(c, 'calm3', px); c.restore(); if (belly > 0.004) glowFront(c, gx, gy, belly, T);
    c.save(); c.translate(hx, hy); c.rotate(tilt); stamp(c, 'calm4', px); if (belly > 0.05) blot(c, 'warm', 0, 34, 24, 26, belly * 0.5); c.restore();
    if (low > 0.02) { c.save(); mantleEdge(0, 0, -25, -115, 0, 0, 0); mantleEdge(1, 0, 25, -117, 0, 0, 0); cracks(c, low, 0, T, function (x, y) { return x + lean * one((-96 - y) / 100); }, function (x, y) { return y < -96 ? -96 + (y + 96) * k : y; }, hx, hy, tilt, 1, 1 / px); c.restore(); }
  }
  function glowBack(c, x, y, belly, o) { var q = Math.sqrt(belly); blot(c, 'warm', x, y, 26 + q * 54 + o * 16, 24 + q * 46 + o * 12, 0.35 + q * 0.6); }
  function glowFront(c, x, y, belly, T) {
    var q = Math.sqrt(belly), k = 1 + Math.sin(T * 2.1) * 0.04, i; blot(c, 'warm', x, y, (14 + q * 40) * k, (13 + q * 34) * k, 0.45 * q + 0.2); blot(c, 'white', x, y, (6 + q * 24) * k, (6 + q * 22) * k, 0.95);
    c.fillStyle = '#fffbe9'; c.beginPath(); for (i = 0; i < 16; i++) { var a = SOULS[i * 4] * TAU + T * (0.35 + SOULS[i * 4 + 1] * 0.5) * (i % 2 ? 1 : -1), r = (7 + q * 30) * (0.35 + 0.65 * SOULS[i * 4 + 1]), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.66, w = 0.45 + q * 0.6; c.moveTo(px + w, py); c.arc(px, py, w, 0, TAU); } c.fill();
  }

  // which: 1 what stands still, 2 chest and neck, 4 arms and locks, 7 everything
  function live(c, s, which) {
    var t = one(s.terror), z = ease(one(s.sleep)), px = scaleOf(c, s), look = s.look || 0, o = ease(one(s.open)) * (1 - z), e = one(s.eyes) * (1 - z), T = s.t || 0, belly = one(s.belly) * (1 - z * 0.7), low = 1 - one(s.hp === undefined ? 1 : s.hp), hurt = one(s.hurt), rec = one(s.recoil), thin = 1 / px, i, k, m, q, side, up = part(t, 0.2, 1);
    var breath = Math.sin(T * 1.05), grow = part(t, 0.1, 1) * 44 + o * 4, lx = Math.cos(look), ly = Math.sin(look), shiver = hurt * Math.sin(T * 37) * 0.7, lean = (lx * o * 12 - lx * rec * 13) + shiver, dip = (ly * o * 5 - ly * rec * 7) + breath * 0.9 + z * 5;
    var big = 1 + up * 0.2, skin = tones('skin', t), cloth = tones('cloth', t), far = tones('far', t), ink = tones('ink', t), gold = tones('gold', t), inkline = blend([38, 37, 58], [0, 0, 0], t), wide = Math.max(0.85, thin * 0.9), stretch = 1 + (grow - breath * 0.5 - z * 7) / 100;
    function bx(x, y) { return x + lean * one((-96 - y) / 100); } function by(x, y) { return y < -96 ? -96 + (y + 96) * stretch + dip * one((-96 - y) / 100) : y; }
    // her wrists: a bowl in front of her at rest, then down, out and up through a wide curve
    var ws = []; for (side = 0; side < 2; side++) { m = side ? 1 : -1; var b = 1 - o, rx = m * (25 - z * 9), ry = by(0, -115 - side * 2 - z * 10), reach = one(m * lx) * 20 - one(-m * lx) * 14, ox = m * (146 + reach - up * 14) + lx * 6, oy = -214 + ly * 34 - one(m * lx) * 10 + up * 30 + breath * 1.6; ws.push(b * b * rx + 2 * b * o * m * 112 + o * o * ox + lean * b, b * b * ry + 2 * b * o * -36 + o * o * oy + b * (breath * 0.8 + ly * -rec * 8)); }
    var hx = bx(0, -205) + lx * o * 5, hy = by(0, -200) - 46 - up * 17 + z * 13 + belly * (1 - o) * 1.5, tilt = (1 - o) * 0.075 * (1 - t) + lx * o * 0.09 + z * 0.17 + Math.sin(T * 0.52) * 0.012 - lx * rec * 0.07;
    c.save(); c.lineCap = c.lineJoin = 'round';

    var nx = bx(0, -194), ny = by(0, -194), fine = (t > 0.4 ? 7 : 5) + (px > 1.8 ? 2 : 0) + (px > 5 ? 5 : 0), gx = mix(mix(hx, 0, 0.7), nx, o), gy = mix(by(0, -134) - 3, by(0, -150), o) + breath * 0.8;
    if (which & 1) {
    // 1. her mantle: night inside, porcelain outside
    if (t > 0.02) { q = part(t, 0.15, 0.95); c.save(); c.translate(hx, hy - 8); c.scale(0.4 + q * 1.35, 0.4 + q * 1.35); c.rotate(T * 0.03); stamp(c, 'rays', px, q * 0.9); c.restore(); }
    petals(c, o, t, z, grow, lean, breath, far, gold, thin);
    mantleEdge(0, o, ws[0], ws[1], grow, z, lean); mantleEdge(1, o, ws[2], ws[3], grow, z, lean);
    mantlePath(c, 1); c.strokeStyle = blend([51, 49, 74], [150, 124, 72], t); c.lineWidth = Math.max(1.5, thin * 1.5); c.stroke(); c.fillStyle = cloth[2]; c.fill(); mantlePath(c, 0.8); c.fillStyle = cloth[4]; c.fill(); mantlePath(c, 0.56); c.fillStyle = cloth[5]; c.fill(); mantlePath(c, 0.24); c.fillStyle = cloth[3]; c.fill(); mantlePath(c, 0.1); c.fillStyle = cloth[1]; c.fill();
    var g = c.createRadialGradient(hx, hy + 30, 10, hx, hy + 60, 230); g.addColorStop(0, blend([42, 40, 64], [12, 9, 18], t)); g.addColorStop(0.5, blend([21, 20, 31], [5, 3, 8], t)); g.addColorStop(1, blend([11, 10, 18], [0, 0, 0], t)); mantlePath(c, 0); c.fillStyle = g; c.fill(); c.strokeStyle = gold[1]; c.lineWidth = 1.9; c.stroke(); c.strokeStyle = gold[4]; c.lineWidth = 0.8; c.stroke();
    // soft folds inside it
    c.beginPath(); for (side = 0; side < 2; side++) { m = side ? 1 : -1; for (i = 0; i < 7; i++) { q = Math.round(25 + i * 1.7); c.moveTo(bx(m * 16, -190), by(0, -190)); c.quadraticCurveTo(mix(EX[side][q], m * 20, 0.35), mix(EY[side][q], -190, 0.4) + 34 * o, EX[side][q], EY[side][q]); } } c.strokeStyle = t > 0.5 ? '#1d1826' : '#3a3856'; c.lineWidth = 0.8; c.globalAlpha = 0.6 * o; c.stroke(); c.globalAlpha = 1;
    c.save(); c.translate(hx, hy - 8); c.rotate(tilt); c.scale(big, big); c.scale(1 - z * 0.14, 1 - z * 0.14); if (which === 7) stamp(c, 'pins', px, 1 - part(t, 0.2, 0.7)); c.restore();
    marks(c, o, t, T, lx, ly, px, by);
    if (t > 0.03) great(c, t, T, lx, ly, bx(0, -186), by(0, -186), px);
    if (which === 7) { c.save(); c.translate(hx, hy); c.rotate(tilt * 0.6); c.scale(big, big); stamp(c, 'hair', px); stamp(c, 'hairN', px, t); c.restore(); }

    // 2. the robe on the ground, and what it hides
    stamp(c, 'robe', px); stamp(c, 'robeN', px, t);
    if (hurt > 0.01) { c.save(); c.beginPath(); c.arc(0, 0, 90, 0, Math.PI); c.clip(); blot(c, 'red', 0, 96, 120, 62, hurt * 0.75); c.restore(); }
    seam(c, t, T, gold, cloth, px);

    }
    // 3. chest and neck
    if (which & 2) {
    c.save(); c.transform(1, 0, -lean / 100, stretch, -0.96 * lean, -96 + 96 * stretch + dip * 0.6); stamp(c, 'bust', px); stamp(c, 'bustN', px, t); c.restore();
    P6[0] = nx; P6[1] = ny + 4; P6[2] = 10.5; P6[3] = mix(nx, hx, 0.5); P6[4] = mix(ny, hy + 24, 0.55); P6[5] = 7.8; P6[6] = hx + tilt * -14; P6[7] = hy + 20; P6[8] = 9; bend(P6, 10); round(c, skin, 0, fine); blot(c, 'dark', P6[6] + 2, hy + 35, 19, 13, mix(0.62, 0.85, t));

    }
    // 4. the glow she keeps
    if (belly > 0.004) glowBack(c, gx, gy, belly, o);

    if (which & 4) {
    // 5. her arms
    arm(c, 1, bx(38, -181), by(0, -181), ws[2], ws[3], o, t, cloth, skin, gold, inkline, wide, T, lx, fine); arm(c, 0, bx(-38, -181), by(0, -181), ws[0], ws[1], o, t, cloth, skin, gold, inkline, wide, T, lx, fine);
    // two long dark locks in front of her shoulders
    for (side = 0; side < 2; side++) { m = side ? 1 : -1; var y2 = by(0, -160), sw = Math.sin(T * 0.8 + side) * 0.7 + lean * 0.05, ca = Math.cos(tilt) * big, sa = Math.sin(tilt) * big; P18[0] = hx + m * 24.8 * ca - 42 * sa; P18[1] = hy + 42 * ca + m * 24.8 * sa; P18[2] = 3.3 * big; P18[3] = hx + m * 25.4 * ca - 53 * sa; P18[4] = hy + 53 * ca + m * 25.4 * sa; P18[5] = 3.9; P18[6] = mix(P18[3], nx + m * 22, 0.55) + m * 1.4; P18[7] = mix(P18[4], y2, 0.52); P18[8] = 4.2; P18[9] = nx + m * 22 + sw; P18[10] = y2; P18[11] = 4; P18[12] = m * 19.5 + sw * 1.6 + lean * 0.5; P18[13] = by(0, -143); P18[14] = 3.7; P18[15] = m * 18.4 + sw * 2 + lean * 0.4; P18[16] = by(0, -127); P18[17] = 1.5; bend(P18, 24); edge(c, t > 0.5 ? 'rgba(200,155,80,0.6)' : 'rgba(20,18,32,0.4)', 0.5, 2); round(c, ink, 2, 4); for (k = 0; k < 3; k++) band(c, [11, 15, 19][k], 2.2, gold); }
    }
    if (which !== 7) { c.restore(); return; }
    if (belly > 0.004) glowFront(c, gx, gy, belly, T);

    // 6. her face
    face(c, hx, hy, tilt, big, e, t, z, o, T, lx, ly, belly, px);
    if (low > 0.02 || t > 0.3) cracks(c, low, t, T, bx, by, hx, hy, tilt, big, thin);
    if (z > 0.01) closing(c, z, t, by, cloth, gold, inkline, wide);
    c.restore();
  }

  // the end: the petals close over her like a bud, only her face stays
  function closing(c, z, t, by, cloth, gold, inkline, wide) {
    for (var side = 1; side >= 0; side--) {
      var m = side ? 1 : -1, k = part(z, side ? 0 : 0.12, side ? 0.88 : 1), top = by(0, -206) + 14, inx = m * mix(66, side ? -20 : -9, k), i, a; function shape() { c.beginPath(); c.moveTo(m * 86, 17); c.bezierCurveTo(m * 90, -40, m * 72, -120, m * mix(60, 50, z), top); c.bezierCurveTo(m * mix(62, 40, k), top + 46, mix(m * 66, inx, 0.8), -96, inx, -40); c.bezierCurveTo(inx - (m * 66 - inx) * 0.17, 8, mix(m * 80, inx, 0.8), 58, mix(m * 72, inx * 0.4, k), mix(56, 91.4, k)); c.quadraticCurveTo(m * 72, 84, m * 86, 17); c.closePath(); }
      if (k < 0.02) continue; shape(); c.strokeStyle = inkline; c.lineWidth = wide * 2.4; c.stroke(); var g = c.createLinearGradient(inx, 0, m * 92, 0); g.addColorStop(0, cloth[5]); g.addColorStop(0.45, cloth[4]); g.addColorStop(0.8, cloth[2]); g.addColorStop(1, cloth[0]); c.fillStyle = g; c.fill(); c.save(); shape(); c.clip(); c.beginPath(); for (i = 1; i < 9; i++) { a = i / 9; c.moveTo(m * mix(50, 60, a), top + a * 4); c.bezierCurveTo(mix(m * 40, m * 74, a), top + 60, mix(inx, m * 90, a), -70, mix(inx, m * 90, a), -20); c.quadraticCurveTo(mix(inx, m * 88, a), 50, mix(inx * 0.4, m * 86, a), 92 - a * a * 70); } c.strokeStyle = cloth[1]; c.globalAlpha = 0.55; c.lineWidth = 0.8; c.stroke(); c.restore();
      c.beginPath(); c.moveTo(m * mix(60, 50, z), top); c.bezierCurveTo(m * mix(62, 40, k), top + 46, mix(m * 66, inx, 0.8), -96, inx, -40); c.bezierCurveTo(inx - (m * 66 - inx) * 0.17, 8, mix(m * 80, inx, 0.8), 58, mix(m * 72, inx * 0.4, k), mix(56, 91.4, k)); c.strokeStyle = gold[1]; c.lineWidth = 2.2; c.stroke(); c.strokeStyle = gold[4]; c.lineWidth = 1; c.stroke();
    }
  }

  function tiny(c, b, x, y, z, tall, alpha) { var L = b.L; c.globalAlpha = alpha; c.drawImage(b.k, x + L.x * z, y + L.y * z * tall, L.w * z, L.h * z * tall); c.globalAlpha = 1; }
  function marks(c, o, t, T, lx, ly, px, by) {
    var i, L, side, f, j, x, y, a, op, tip, wake = part(t, 0.12, 0.85), iris = [], z, wing = part(o, 0.35, 0.95), st = bank.stitch || bake('stitch', px), ey = bank.eyeball || bake('eyeball', px); if (budget > 0 && px > st.s * 1.2 && st.s < 11.9) { budget--; st = bake('stitch', px); ey = bake('eyeball', px); }
    for (i = 0; i < MARKS.length; i++) {
      L = MARKS[i]; side = L.s; z = L.z; if (L.w) { if (wing <= 0.01) continue; y = mix(by(0, -196), 2, L.y); a = edgeAt(side, y); f = side ? 1 : -1; tip = 26 + one((y + 60) / 60) * 50; x = f * mix(tip, Math.abs(a) - 9, L.x); if (Math.abs(a) - tip < 24) continue; a = wing; tip = 0; }
      else { f = L.u * (N1 - 1); j = Math.min(N1 - 2, f | 0); f -= j; x = mix(EX[side][j], EX[side][j + 1], f) - EU[side][j] * L.d; y = mix(EY[side][j], EY[side][j + 1], f) - EV[side][j] * L.d; a = 1; tip = L.u < 0.5 ? (side ? 1 : -1) * mix(0.1, 0.35, L.u * 2) : 0; }
      op = ease(one(wake * 1.9 - L.p * 0.9)); if (op > 0.5 && (T * 0.31 + L.p * 7) % 1 > 0.965) op = 0.1;
      f = a * (1 - op) * (L.w ? 0.8 : 1); if (tip) { c.save(); c.translate(x, y); c.rotate(tip); if (op < 0.99) tiny(c, st, 0, 0, z, 1, f); if (op > 0.02) tiny(c, ey, 0, 0, z, 0.12 + op * 0.88, a * one(op * 2)); c.restore(); } else { if (op < 0.99) tiny(c, st, x, y, z, 1, f); if (op > 0.02) tiny(c, ey, x, y, z, 0.12 + op * 0.88, a * one(op * 2)); } if (op > 0.25) iris.push(x + lx * 1.5 * z, y + ly * 0.9 * z, 1.75 * z * op);
    }
    if (iris.length) { c.beginPath(); for (i = 0; i < iris.length; i += 3) { c.moveTo(iris[i] + iris[i + 2], iris[i + 1]); c.arc(iris[i], iris[i + 1], iris[i + 2], 0, TAU); } c.fillStyle = '#080305'; c.fill(); }
  }

  // the six arms nobody was meant to see. elbows over her head, hands on the plane
  var GREAT = [{ e: [86, -446], w: [194, -440], a: 0.8, d: 0.04, r: 0.92 }, { e: [172, -368], w: [258, -200], a: 0.14, d: 0.14, r: 1 }, { e: [214, -262], w: [234, -16], a: 0.02, d: 0.26, r: 1.06 }], DARK = 'rgba(0,0,0,0.92)';
  function bone(P, n, bands) { return function (c) { var x = LX, y = LY, row = tones('skin', 1); LX = 0.3; LY = -0.9; bend(P, n); edge(c, DARK, 1.8, 3); round(c, row, 3, 11); bands.forEach(function (b) { band(c, b[0], b[1], tones('gold', 1)); }); LX = x; LY = y; }; }
  piece('upper', -14, -28, 276, 44, 5, bone([0, 0, 8, 75, -12, 9.4, 175, -12, 7, 248, 0, 6.6], 40, [])); piece('lower', -14, -34, 226, 48, 5, bone([0, 0, 6.6, 42, -14, 8, 105, -13.5, 6.8, 165, -5.5, 4.6, 200, 0, 4], 40, [[2, 3], [35, 1.6], [32, 1.1]]));
  piece('claw', -10, -40, 100, 72, 8, function (c) { var x = LX, y = LY; LX = 0.3; LY = -0.9; hand(c, 0, 0, 0, 0.6, 1, HANDS.reach, tones('skin', 1), DARK, 1.2, { wrist: 6.8, steps: 10, ring: tones('gold', 1) }); LX = x; LY = y; });
  function limb(c, name, x0, y0, x1, y1, long, fat, px) { var dx = x1 - x0, dy = y1 - y0; c.save(); c.translate(x0, y0); c.rotate(Math.atan2(dy, dx)); c.scale(Math.sqrt(dx * dx + dy * dy) / long, fat); stamp(c, name, px); c.restore(); }
  function great(c, t, T, lx, ly, sx, sy, px) {
    var i, side, m, G, k, b, ex, ey, wx, wy, q; c.save(); c.globalAlpha = one(t * 2.4);
    for (i = 0; i < 3; i++) for (side = 0; side < 2; side++) {
      m = side ? 1 : -1; G = GREAT[i]; k = part(t, G.d, G.d + 0.62); if (k <= 0.01) continue; q = Math.pow(k, 1.4); b = Math.sin(T * 0.7 + i * 1.3 + side * 0.8); ex = sx + m * mix(24, G.e[0], k) + b * 2; ey = mix(sy - 30, G.e[1], k) + b * 2.5; wx = sx + m * mix(14, G.w[0], q) + lx * 13 * k + b * 1.5; wy = mix(sy - 70, G.w[1], q) + ly * 12 * k - b * 2;
      limb(c, 'upper', sx + m * 10, sy + 4 + i * 12, ex, ey, 248, m * G.r, px); limb(c, 'lower', ex, ey, wx, wy, 200, m * G.r, px); c.save(); c.translate(wx, wy); c.rotate(1.5708 - m * G.a + b * 0.03); q = G.r * mix(0.5, 1, k); c.scale(q, q * m); stamp(c, 'claw', px); c.restore();
    } c.restore();
  }

  function arm(c, side, sx, sy, wx, wy, o, t, cloth, skin, gold, inkline, wide, T, lx, fine) {
    var m = side ? 1 : -1, far = Math.sqrt((wx - sx) * (wx - sx) + (wy - sy) * (wy - sy)), el = elbow(sx, sy, wx, wy, mix(50, far * 0.53, o), mix(41, far * 0.53, o), m * mix(-1, 1, part(o, 0.2, 0.62))), ex = el[0], ey = el[1], dx = wx - ex, dy = wy - ey, l = Math.sqrt(dx * dx + dy * dy) || 1, i, k, g, n = 7, bx = [], by = [], kx, ky; dx /= l; dy /= l;
    // the bare forearm comes out as the sleeve falls back. px,py points down across the sleeve
    var pull = mix(7, 24, o), cx = wx - dx * pull, cy = wy - dy * pull, hang = mix(34, 96, o), sway = Math.sin(T * 0.9 + side * 2) * 2.2, px = -dy, py = dx; if (py < 0) { px = -px; py = -py; }
    var rc = mix(9.5, 11, o), ax = cx - px * rc, ay = cy - py * rc, lowx = cx + px * rc, lowy = cy + py * rc, tipx = lowx + mix(m * 7, m * 5 + sway, o), tipy = lowy + hang, mx = mix(ex, sx, mix(0, 0.55, o)), my = mix(ey, sy, mix(0, 0.55, o)) + mix(5, 9, o), qx = mix(tipx, mx, 0.3), qy = mix(tipy, my, 0.92);
    for (i = 0; i <= n; i++) { k = i / n; bx.push((1 - k) * (1 - k) * tipx + 2 * k * (1 - k) * qx + k * k * mx); by.push((1 - k) * (1 - k) * tipy + 2 * k * (1 - k) * qy + k * k * my); }
    function lip() { c.bezierCurveTo(ax + dx * 7, ay + dy * 7 + 10, lowx + m * mix(-1, 9, o), lowy + hang * 0.42, tipx, tipy); }
    function low() { for (var j = 1; j <= n; j++) c.quadraticCurveTo((bx[j - 1] + bx[j]) / 2 - m * 1.4 * o, (by[j - 1] + by[j]) / 2 + 3.4 - j * 0.3, bx[j], by[j]); }
    function drape() { c.beginPath(); c.moveTo(ax, ay); lip(); low(); c.lineTo(ex, ey - 4); c.closePath(); }
    drape(); c.strokeStyle = inkline; c.lineWidth = wide * 2; c.stroke(); g = c.createLinearGradient(tipx, tipy, mx, my); g.addColorStop(0, cloth[t > 0.5 ? 3 : 4]); g.addColorStop(0.35, cloth[t > 0.5 ? 4 : 5]); g.addColorStop(0.8, cloth[3]); g.addColorStop(1, cloth[1]); c.fillStyle = g; c.fill();
    // folds: dark wedges that fan out from the arm
    for (kx = 0; kx < 2; kx++) { c.beginPath(); for (i = 0; i < n; i++) { k = i / n; var topx = mix(lowx, mx, k * 0.9), topy = mix(lowy, my, k * 0.9) - 3, e0 = mix(kx ? 0.62 : 0.4, 1, 0), x0 = mix(bx[i], bx[i + 1], e0), y0 = mix(by[i], by[i + 1], e0) + 1.4, x1 = mix(bx[i], bx[i + 1], kx ? 0.9 : 1), y1 = mix(by[i], by[i + 1], kx ? 0.9 : 1) + 0.8, bow = m * 5 * (1 - k) * o; c.moveTo(topx, topy); c.quadraticCurveTo((topx + x0) / 2 + bow, (topy + y0) / 2 + 3, x0, y0); c.lineTo(x1, y1); c.quadraticCurveTo((topx + x1) / 2 + bow, (topy + y1) / 2 + 3, topx - m * 1.5, topy); } c.fillStyle = cloth[kx ? 0 : 1]; c.globalAlpha = kx ? 0.4 : 0.5; c.fill(); } c.globalAlpha = 1;
    c.beginPath(); c.moveTo(ax, ay); lip(); low(); c.strokeStyle = gold[1]; c.lineWidth = 1.8; c.stroke(); c.strokeStyle = gold[4]; c.lineWidth = 0.85; c.stroke();
    // the dark inside of the cuff, then arm and hand
    c.save(); c.translate(cx, cy); c.rotate(Math.atan2(dy, dx)); c.beginPath(); c.ellipse(0, 0, 3.6, rc, 0, 0, 7); c.fillStyle = t > 0.5 ? '#030206' : '#17161f'; c.fill(); c.restore();
    P9[0] = mix(cx, ex, 0.5); P9[1] = mix(cy, ey, 0.5); P9[2] = 6.8; P9[3] = cx; P9[4] = cy; P9[5] = 6; P9[6] = mix(cx, wx, 0.6); P9[7] = mix(cy, wy, 0.6); P9[8] = 4.8; P9[9] = wx; P9[10] = wy; P9[11] = 4.2; bend(P9, 10); edge(c, inkline, wide, 0); round(c, skin, 0, fine);
    k = part(o, 0.3, 0.7); hand(c, wx, wy, Math.atan2(dy, dx) + m * mix(0.3, 0.3, o), 0.42 + 0.06 * o + t * 0.06, side ? mix(-1, 1, k) : mix(1, -1, k), pose(HANDS.cup, HANDS.open, part(o, 0.3, 0.9)), skin, inkline, wide * 0.8, { wrist: 9.2, ring: gold, steps: fine - 1 });
    // the sleeve: it starts thin at the collar, so shoulder and arm are one line
    P12[0] = sx - m * 10; P12[1] = sy - 4; P12[2] = 1.6; P12[3] = sx - m * 1; P12[4] = sy + 1.5; P12[5] = 9.2; P12[6] = mix(sx, ex, 0.52); P12[7] = mix(sy, ey, 0.52); P12[8] = 10.2; P12[9] = ex; P12[10] = ey; P12[11] = 9; P12[12] = cx; P12[13] = cy; P12[14] = rc; bend(P12, 26); edge(c, inkline, wide, 0); round(c, cloth, 0, fine + 1);
    c.beginPath(); for (i = 7; i < 23; i += 2) { k = (i * 7 % 5) / 5 * 0.7 + 0.2; c.moveTo(X[i] + U[i] * R[i] * 0.96, Y[i] + V[i] * R[i] * 0.96); c.quadraticCurveTo(X[i + 1] + U[i] * R[i] * 0.1, Y[i + 1] + V[i] * R[i] * 0.1, X[i + 1] - U[i] * R[i] * k, Y[i + 1] - V[i] * R[i] * k); } c.strokeStyle = cloth[1]; c.globalAlpha = 0.55 - t * 0.35; c.lineWidth = 0.7; c.stroke(); c.globalAlpha = 1; band(c, 24, 2.4, gold);
  }

  // the front of her robe. two more hands keep it shut. on terror they pull it open
  function seam(c, t, T, gold, cloth, px) {
    var w = part(t, 0.15, 1) * 42, y0 = -84, i, hy = mix(-26, -12, w / 42), breath = Math.sin(T * 1.05) * 0.5, x, y, r, m; function side(m) { var x = m * w; c.bezierCurveTo(x * 0.2, y0 + 30, x * 1.3, hy - 18, x * 1.12, hy + 6); c.bezierCurveTo(x * 1.0, hy + 34, x * 0.9, 62, x * 0.86, Math.sqrt(Math.max(0, 92 * 92 - x * x * 0.74)) - 0.5); }
    if (w > 0.5) {
      c.save(); c.beginPath(); c.moveTo(0, y0); side(-1); c.quadraticCurveTo(-w * 0.44, 92.6, 0, 92.6); c.lineTo(0, y0); c.moveTo(0, y0); side(1); c.quadraticCurveTo(w * 0.44, 92.6, 0, 92.6); c.lineTo(0, y0); c.fillStyle = '#000'; c.fill(); c.clip(); blot(c, 'red', 0, 66, 58, 74, 0.55 * t); blot(c, 'warm', 0, 92, 46, 34, 0.55 * t);
      for (m = 0; m < 2; m++) { c.beginPath(); for (i = m; i < 90; i += 2) { y = (SOULS[i * 4 + 1] + T * 0.016 * SOULS[i * 4 + 3]) % 1; x = (SOULS[i * 4] - 0.5) * 84 * (1.05 - y * 0.75) + Math.sin(T * 0.6 + i) * 1.2; y = 92 - y * 158; r = SOULS[i * 4 + 2]; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fillStyle = m ? '#ffdf9c' : '#c8752a'; c.fill(); } c.restore();
    }
    for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(0, y0); side(i); if (w > 0.5) { c.strokeStyle = gold[1]; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = gold[4]; c.lineWidth = 1; c.stroke(); } else { c.strokeStyle = i < 0 ? '#33314a' : gold[3]; c.lineWidth = i < 0 ? 2 : 0.7; c.stroke(); } }
    for (i = 1; i >= -1; i -= 2) { c.save(); c.translate(i * (19 + w * 0.94), hy - 24 + (i > 0 ? 0 : 5) + breath); c.scale(i, 1); stamp(c, 'keeper', px); stamp(c, 'keeperN', px, t); c.restore(); }
  }
  function keeper(night) { return function (c) { c.save(); c.translate(3, -5); c.rotate(0.42); c.beginPath(); c.moveTo(0, -15); c.quadraticCurveTo(8, 0, 0, 13); c.quadraticCurveTo(-7, 0, 0, -15); c.fillStyle = night ? '#030206' : '#1a1926'; c.fill(); c.strokeStyle = ROWS.gold[night][2]; c.lineWidth = 0.9; c.stroke(); c.restore(); hand(c, 0, 0, 2.3, 0.4, 1, HANDS.hold, ROWS.skin[night], night ? '#000' : '#2b2a3c', 0.8, { wrist: 8.6, steps: 9, ring: ROWS.gold[night] }); }; }
  piece('keeper', -36, -24, 54, 66, 10, keeper(0)); piece('keeperN', -36, -24, 54, 66, 10, keeper(1));

  function face(c, hx, hy, tilt, big, e, t, z, o, T, lx, ly, belly, px) {
    var i, m, q, turnx = lx * o * 1.7, turny = ly * o * 1.1 + z * 2.4 + (1 - o) * 0.5; c.save(); c.translate(hx, hy); c.rotate(tilt); c.scale(big, big * (1 - z * 0.05)); stamp(c, 'head', px); stamp(c, 'headN', px, t);
    if (belly > 0.05) blot(c, 'warm', 0, 34, 24, 26, belly * 0.5 * (1 - o * 0.4)); c.save(); c.translate(turnx, turny); stamp(c, 'features', px); stamp(c, 'featuresN', px, t); stamp(c, 'lids', px, 1 - part(e, 0, 0.3));
    // eyes. shut they are one dark line each. open there is a ring of light in the dark, like her halo
    if (e > 0.01) for (i = 0; i < 2; i++) {
      m = i ? 1 : -1; var a = 4.1 * m, b = 15.6 * m, mid = 9.7 * m, up = mix(4.6, -6.4, e), dn = 4.4 + e * 1.8, ix = mid + lx * 1.5, iy = 0.2 + ly * 0.7; q = e * t; if (q > 0.05) blot(c, 'warm', mid, 1, 13, 9, q * 0.55);
      c.beginPath(); c.moveTo(a, 1.3); c.quadraticCurveTo(mid, up, b, 0.2); c.quadraticCurveTo(mid, dn, a, 1.3); c.closePath(); c.fillStyle = blend([10, 6, 8], [255, 250, 232], part(q, 0.25, 0.95)); c.fill(); c.save(); c.clip(); c.beginPath(); c.arc(ix, iy, 3.0, 0, TAU); c.strokeStyle = blend([255, 176, 48], [120, 52, 4], part(q, 0.4, 1)); c.lineWidth = 1.5; c.stroke(); c.strokeStyle = blend([255, 246, 216], [24, 8, 2], part(q, 0.4, 1)); c.lineWidth = 0.7; c.stroke(); c.restore();
      c.beginPath(); c.moveTo(a - m * 0.5, 1.4); c.quadraticCurveTo(mid - m * 0.6, up - 1.0, b + m * 1.5, mix(-0.7, -1.7, e)); c.quadraticCurveTo(mid + m * 1.4, up + mix(1.9, 1.0, e), a - m * 0.5, 1.4); c.fillStyle = '#120d16'; c.fill();
      // light runs down her cheeks like tears
      if (q > 0.2) { q = part(q, 0.2, 1); var fl = 0.9 + 0.1 * Math.sin(T * 23 + i); blot(c, 'white', mid, 0.4, 7.5, 4.6, q * 0.75 * fl); for (var w = 0; w < 2; w++) { c.beginPath(); c.moveTo(ix, iy - 2.4); c.quadraticCurveTo(ix - 1.5 + w * 0.7, iy + 3, ix - m * 0.7, (w ? 21 : 26) * q + 2); c.quadraticCurveTo(ix + 1.5 - w * 0.7, iy + 3, ix, iy - 2.4); c.fillStyle = w ? '#fffdf0' : '#ffc65a'; c.fill(); } }
    } c.restore(); c.restore();
  }

  // where she would break. fractions of face and body units. gold runs in every crack
  var FACE = [[8.5, -21, 11, -16, 13, -11, 9.5, -7, 11.5, -2, 8, 3], [11.5, -2, 15, 3, 13, 9, 16, 14, 12, 19], [13, 9, 8, 11, 7, 15, 4, 16], [-18, 8, -13, 9, -11, 14, -7, 15, -8, 21, -5, 26], [-11, 14, -15, 18, -13, 23], [13, -11, 18, -9]];
  var BODY = [[3, -203, 0, -195, 5, -187, -1, -178, 6, -170, 1, -160, 8, -152, 4, -142], [-1, -178, -8, -173, -14, -176, -20, -170], [1, -160, -6, -154, -9, -145], [5, -187, 13, -184, 18, -188]], ROBE = [[-62, 60, -54, 40, -60, 26, -48, 10, -52, -8, -40, -20], [-48, 10, -34, 14, -28, 6], [58, 62, 48, 46, 54, 30, 42, 16, 46, 0], [54, 30, 66, 22, 68, 10]];
  [[FACE, 1.1, 3], [BODY, 2.2, 5], [ROBE, 3.4, 8]].forEach(function (G) { G[0].forEach(function (L, n) { var r = dice(n * 77 + 13), pass, i, q; for (pass = 0; pass < 2; pass++) { q = [L[0], L[1]]; for (i = 2; i < L.length; i += 2) { var dx = L[i] - L[i - 2], dy = L[i + 1] - L[i - 1], j = (r() - 0.5) * 0.55, f = 0.35 + r() * 0.3; q.push(L[i - 2] + dx * f - dy * j, L[i - 1] + dy * f + dx * j, L[i], L[i + 1]); } L = q; } G[0][n] = L; }); });
  var STEPS = 4, SPLIT = (function () { var r = dice(31), L = []; [[0, 12.2, 0.2], [1, 16.4, -0.16], [0, 19.6, 0.12], [1, 9.2, 0.2], [0, 7.1, -0.2], [1, 24.3, 0.14], [0, 27.8, -0.1], [1, 13.1, 0.1]].forEach(function (q) { var f = q[1], P = [f, 1], k = 1; while (k > -0.35) { k -= 0.12 + r() * 0.26; f += q[2] * (0.4 + r()) + (r() - 0.5) * 0.42; P.push(f, k); } L.push([q[0], P]); }); return L; })();
  // adds the part of every crack that has this thickness class
  function trace(c, L, k, fn, cls) { var n = L.length / 2 - 1, last = Math.floor(one(k) * n), i, p, from = Math.floor(last * cls / STEPS), to = Math.floor(last * (cls + 1) / STEPS); if (last < 1) return; for (i = from; i <= to; i++) { p = fn(L[i * 2], L[i * 2 + 1]); c[i > from ? 'lineTo' : 'moveTo'](p[0], p[1]); } }
  function cracks(c, low, t, T, bx, by, hx, hy, tilt, big, thin) {
    var ca = Math.cos(tilt) * big, sa = Math.sin(tilt) * big, deep = part(low, 0.12, 0.95), light = part(t, 0.55, 1), k = Math.max(deep, light * 0.5), i, a, b, w, cls; if (k < 0.01) return;
    function onFace(x, y) { return [hx + x * ca - y * sa, hy + x * sa + y * ca]; } function onBody(x, y) { return [bx(x, y), by(x, y)]; } function same(x, y) { return [x, y]; }
    c.save(); c.lineJoin = 'bevel'; c.lineCap = 'round';
    for (cls = 0; cls < STEPS; cls++) {
      w = 1 - cls / STEPS * 0.8; c.beginPath(); for (i = 0; i < FACE.length; i++) trace(c, FACE[i], k * 1.7 - i * 0.12, onFace, cls); for (i = 0; i < BODY.length; i++) trace(c, BODY[i], k * 1.6 - i * 0.15, onBody, cls); for (i = 0; i < ROBE.length; i++) if (t < 0.3 || i !== 1) trace(c, ROBE[i], k * 1.5 - i * 0.1, same, cls);
      c.strokeStyle = t > 0.5 ? '#100804' : '#2b1a0a'; c.lineWidth = Math.max((0.95 + deep * 0.45) * w + 0.2, thin * 1.5); c.stroke(); c.strokeStyle = t > 0.5 ? '#ffcf66' : '#d5952a'; c.lineWidth = Math.max((0.5 + deep * 0.34) * w, thin * 0.75); c.stroke(); if (cls < 2) { c.strokeStyle = '#fff4cf'; c.lineWidth = 0.24 * w; c.stroke(); }
    }
    // the shell over her head splits too
    if (deep > 0.05) { c.beginPath(); for (i = 0; i < SPLIT.length; i++) { a = SPLIT[i]; if (deep < i * 0.09) break; b = one((deep - i * 0.09) * 3); var S = a[0], P = a[1], q, f, out, r; for (q = 0; q < P.length; q += 2) { out = P[q + 1]; if (out < 1 - 1.4 * b) break; f = P[q]; r = Math.min(N1 - 2, f | 0); f -= r; c[q ? 'lineTo' : 'moveTo'](mix(EX[S][r], EX[S][r + 1], f) + EU[S][r] * ET[S][r] * out, mix(EY[S][r], EY[S][r + 1], f) + EV[S][r] * ET[S][r] * out); } } c.strokeStyle = '#2b1a0a'; c.lineWidth = Math.max(1.2, thin * 1.5); c.stroke(); c.strokeStyle = '#d5952a'; c.lineWidth = Math.max(0.6, thin * 0.75); c.stroke(); }
    // gold leaks out and runs down, along the folds of the robe
    if (deep > 0.2) { var D = [[-13, 9, 0], [-5, 26, 0], [4, 16, 0], [4, -142, 1], [-9, -145, 1], [-20, -170, 1], [-28, 6, 2], [68, 10, 2]], ux, uy, l, run, fat, m; for (m = 0; m < 3; m++) { c.beginPath(); for (i = 0; i < D.length; i++) { a = D[i]; b = (a[2] === 0 ? onFace : a[2] === 1 ? onBody : same)(a[0], a[1]); l = (deep - 0.12) * [9, 20, 34][a[2]] * (0.55 + 0.45 * Math.sin(i * 5.1)); run = (T * 0.23 + i * 0.37) % 1; fat = [0.5, 0.75, 0.95][a[2]]; ux = a[2] === 2 ? b[0] : 0; uy = a[2] === 2 ? b[1] + 98 : 1; q = Math.sqrt(ux * ux + uy * uy); ux /= q; uy /= q; var ex = b[0] + ux * l, ey = b[1] + uy * l; if (m === 2) { ex = b[0] + ux * l * run; ey = b[1] + uy * l * run; c.moveTo(ex + fat * 0.7, ey); c.arc(ex, ey, fat * 0.7, 0, TAU); continue; } var th = fat * (m ? 1 : 1.45); c.moveTo(b[0] - uy * th * 0.4, b[1] + ux * th * 0.4); c.lineTo(ex - uy * th * 0.5, ey + ux * th * 0.5); c.arc(ex + ux * th, ey + uy * th, th * 1.15, Math.atan2(ux, -uy) , Math.atan2(-ux, uy), true); c.lineTo(b[0] + uy * th * 0.4, b[1] - ux * th * 0.4); c.closePath(); } c.fillStyle = m === 0 ? '#6e420c' : m === 1 ? '#e6a834' : '#fff3c4'; c.fill(); } }
    c.restore();
  }

  /* ------------------------------------------------- the hand that comes down */
  // painted like porcelain: one clean outline, then only soft light and shadow, so hand and fingers are one piece
  function bigHand(night, P) {
    return function (c) {
      var row = ROWS.skin[night], gold = ROWS.gold[night], i, k, f, a, lx = LX, ly = LY, deep = night ? '#0a0810' : '#6d6982', mid = night ? '#3a3440' : '#a9a5b8', B = [-130, -46, 250, 92]; LX = -0.866; LY = 0.5; c.save(); c.translate(-46, 0); c.scale(0.92, 0.92);
      function wristPath() { c.beginPath(); c.moveTo(-90, -13); c.bezierCurveTo(-50, -13.5, -24, -11, -3, -13); c.lineTo(-3, 13); c.bezierCurveTo(-24, 11.5, -50, 15, -90, 15); c.closePath(); }
      function every(fn) { for (var j = 0; j < 5; j++) { finger(P[j], 22); fn(j); } }
      wristPath(); c.strokeStyle = night ? '#000' : '#4a475e'; c.lineWidth = 1.6; c.stroke(); every(function () { edge(c, c.strokeStyle, 0.8, 2); }); palmPath(c, 13); c.stroke(); c.fillStyle = row[4]; wristPath(); c.fill(); palmPath(c, 13); c.fill(); every(function () { skinPath(c, 1, 2); c.fillStyle = row[4]; c.fill(); }); c.globalCompositeOperation = 'source-atop';
      // thin shade where one finger lies over the next, then the shaded side of each finger
      function runAlong(g, from, to, off) { g.beginPath(); for (var j = from; j <= to; j++) g[j > from ? 'lineTo' : 'moveTo'](X[j] + U[j] * R[j] * off, Y[j] + V[j] * R[j] * off); }
      var shade = LY > 0 ? -1 : 1; soft(c, B[0], B[1], B[2], B[3], 4.5, night ? 1 : 0.85, function (g) { every(function (j) { var o = (U[10] * LX + V[10] * LY) > 0 ? -1 : 1; runAlong(g, 3, 21, o * 0.92); g.strokeStyle = mid; g.lineWidth = j === 4 ? 6 : 5; g.stroke(); runAlong(g, 5, 21, o * 1.05); g.strokeStyle = deep; g.lineWidth = 2.6; g.stroke(); }); });
      // the back of the hand
      soft(c, B[0], B[1], B[2], B[3], 10, night ? 0.95 : 0.75, function (g) { g.strokeStyle = mid; g.lineWidth = 9; g.beginPath(); g.moveTo(-90, -15); g.lineTo(-4, -15); g.quadraticCurveTo(10, -20, 20, -21); g.lineTo(44, -23); g.stroke(); g.fillStyle = mid; g.beginPath(); g.ellipse(47, 1, 5, 19, 0, 0, 7); g.fill(); g.strokeStyle = deep; g.globalAlpha = 0.5; g.lineWidth = 7; g.beginPath(); g.moveTo(-100, -17); g.lineTo(-10, -15.5); g.stroke(); });
      soft(c, B[0], B[1], B[2], B[3], 4, night ? 0.7 : 0.55, function (g) { g.strokeStyle = mid; g.lineWidth = 2; for (i = 0; i < 3; i++) { a = [-10, 0.5, 10.5][i]; g.beginPath(); g.moveTo(54, a * 1.04); g.quadraticCurveTo(38, a * 0.9, 16, a * 0.5); g.stroke(); } });
      soft(c, B[0], B[1], B[2], B[3], 5, 1, function (g) { g.strokeStyle = g.fillStyle = row[5]; g.lineWidth = 2.4; for (i = 0; i < 4; i++) { f = P[i]; g.beginPath(); g.moveTo(f[0] - 2, f[1]); g.quadraticCurveTo(30, f[1] * 0.78, 8, f[1] * 0.45); g.stroke(); g.beginPath(); g.ellipse(f[0] + 1, f[1] + 0.8, 4.6, 3.6, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(22, -12, 10, 3, 0.35, 0, 7); g.fill(); every(function (j) { var o = (U[10] * LX + V[10] * LY) > 0 ? 1 : -1; runAlong(g, 5, 20, o * 0.42); g.lineWidth = 2; g.stroke(); }); });
      // crisp small things: webs, creases, nails
      c.strokeStyle = night ? '#1a1622' : '#7b7790'; c.lineWidth = 0.7; c.globalAlpha = 0.8; c.beginPath(); [[58.5, -10.3, 51, -9.3], [60.5, 0.5, 53, 0.6], [57, 11.4, 50, 10.4]].forEach(function (q) { c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); }); c.stroke(); c.globalAlpha = 1;
      every(function (j) { [[8, 0.5], [9, 0.62], [15, 0.5]].forEach(function (q) { k = q[0]; if (j === 4) k -= 1; c.beginPath(); c.moveTo(X[k] + U[k] * R[k] * q[1], Y[k] + V[k] * R[k] * q[1]); c.quadraticCurveTo(X[k] + V[k] * 1.5, Y[k] - U[k] * 1.5, X[k] - U[k] * R[k] * q[1], Y[k] - V[k] * R[k] * q[1]); c.strokeStyle = mid; c.globalAlpha = 0.8; c.lineWidth = 0.45; c.stroke(); c.globalAlpha = 1; });
        var r = R[18] * 0.72, n = c.createLinearGradient(-3, -3, 5, 4); n.addColorStop(0, '#fffefa'); n.addColorStop(1, night ? '#cdbba6' : '#ebdfe0'); c.save(); c.translate(X[18], Y[18]); c.rotate(Math.atan2(Y[21] - Y[17], X[21] - X[17])); c.beginPath(); c.moveTo(-3.6, -r); c.bezierCurveTo(1.6, -r * 1.05, 4.4, -r * 0.9, 5.4, 0); c.bezierCurveTo(4.4, r * 0.9, 1.6, r * 1.05, -3.6, r); c.quadraticCurveTo(-5.4, 0, -3.6, -r); c.fillStyle = n; c.fill(); c.strokeStyle = night ? '#6d5f62' : '#b3a9b6'; c.lineWidth = 0.45; c.stroke(); c.beginPath(); c.moveTo(-2.6, -r * 0.45); c.quadraticCurveTo(0.5, -r * 0.62, 3.2, -r * 0.4); c.strokeStyle = '#fff'; c.lineWidth = 0.7; c.stroke(); c.restore(); });
      c.globalCompositeOperation = 'source-over'; bend([-16, 0, 11.6, -10, 0, 11.8, -4, 0, 12.6], 9); band(c, 2, 3.6, gold); band(c, 5, 1.5, gold); c.restore(); LX = lx; LY = ly;
      // the arm is too high up to see
      c.globalCompositeOperation = 'destination-out'; var g = c.createLinearGradient(-122, 0, -66, 0); g.addColorStop(0, '#000'); g.addColorStop(0.15, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-140, -60, 74, 120); c.globalCompositeOperation = 'source-over';
    };
  }
  piece('pat', -130, -40, 182, 80, 8, bigHand(0, HANDS.pat)); piece('patN', -130, -40, 182, 80, 8, bigHand(1, HANDS.pat)); piece('dread', -130, -56, 208, 104, 8, bigHand(1, HANDS.reach));
  ['pat', 'reach'].forEach(function (n) { piece(n + 'Shade', -76, -66, 170, 126, 1, function (c) { var k = '#0c0b18', row = [k, k, k, k, k, k]; soft(c, -76, -66, 170, 126, 9, 1, function (g) { hand(g, -46, 0, 0, 0.92, false, HANDS[n], row, k, 1, { wrist: 13 }); }); }); });
  // it touches the plane exactly when h.t is h.fall. h.r is the circle it hits: palm and knuckles cover it
  function patting(c, h, s) {
    var t = one(s.terror), px = scaleOf(c, s), land = h.fall || 0.28, u = h.t, after = u - land, r = h.r || 23, pow = h.power || 0, fall = one(u / land), high = after < 0 ? 1 - fall * fall * (2.2 - 1.2 * fall) : part(after, 0.24, 0.6), a = Math.atan2(h.y + 190, h.x), press = after >= 0 ? Math.exp(-after * 13) : 0, alpha = one(u / Math.min(0.1, land * 0.45)) * (1 - part(after, 0.36, 0.59)), size = r / 21, k = size * (1 + high * 0.5 - press * 0.05), m = h.x < 0 ? -1 : 1, i, q, f, cs = Math.cos(a), sn = Math.sin(a);
    c.save(); c.translate(h.x, h.y); if (h.dread) blot(c, 'warm', 0, 0, r * 2.6, r * 2.6, 0.55 * (1 - high) * alpha); else if (t > 0.05) blot(c, 'warm', 0, 0, 76, 76, (1 - high) * t * 0.5);
    // gold on the ground when it lands: one thin ring for each beat, petals on the fourth
    if (after >= 0 && !h.dread) {
      if (pow) blot(c, 'warm', 0, 0, r * (1.5 + pow * 0.16), r * (1.5 + pow * 0.16), (0.3 + pow * 0.13) * (1 - part(after, 0, 0.5)));
      for (i = 0; i < Math.max(1, pow); i++) { q = one((after - i * 0.045) / 0.42); if (q <= 0 || q >= 1) continue; f = 1 - (1 - q) * (1 - q); c.beginPath(); c.arc(0, 0, r * (0.9 + f * (0.42 + i * 0.3)), 0, TAU); c.globalAlpha = (1 - q) * (pow ? 0.95 : 0.3); c.strokeStyle = pow ? (t > 0.5 ? '#ffe08c' : '#c8881c') : t > 0.5 ? '#ffe0a0' : '#2b2a3c'; c.lineWidth = (pow ? 2.4 : 1.8) * (1 - q * 0.7); c.stroke(); }
      if (pow > 3) { q = one(after / 0.5); f = 1 - (1 - q) * (1 - q); c.beginPath(); for (i = 0; i < 16; i++) { var b = i / 16 * TAU, r0 = r * (0.95 + f * 0.75), r1 = r0 + r * 0.62 * (1 - q * 0.6), w = r * 0.085 * (1 - q), x = Math.cos(b), y = Math.sin(b); c.moveTo(x * r0, y * r0); c.quadraticCurveTo(x * (r0 + r1) / 2 - y * w * 2, y * (r0 + r1) / 2 + x * w * 2, x * r1, y * r1); c.quadraticCurveTo(x * (r0 + r1) / 2 + y * w * 2, y * (r0 + r1) / 2 - x * w * 2, x * r0, y * r0); } c.globalAlpha = 1 - q; c.fillStyle = t > 0.5 ? '#ffd982' : '#dba032'; c.fill(); } c.globalAlpha = 1;
    }
    // the shadow waits on the ground and grows sharp
    c.save(); c.translate(high * 24 + 1, high * 32 + 4); c.rotate(a); q = size * (1 + high * 0.35); c.scale(q, q * m); c.translate(13, 0); stamp(c, h.dread ? 'reachShade' : 'patShade', px, (0.66 - high * 0.46) * one(u / 0.05) * (after > 0 ? 1 - high : 1) * (h.dread ? 0.9 : 1 - t * 0.5)); c.restore();
    c.translate(-cs * high * 34, -high * 70); c.rotate(a); c.scale(k * (1 + press * 0.04), k * m * (1 + press * 0.08)); c.translate(13, 0); if (h.dread) stamp(c, 'dread', px, alpha); else { stamp(c, 'pat', px, alpha); stamp(c, 'patN', px, alpha * t); } c.restore();
  }

  /* ----------------------------------------------- the sun made of everybody */
  // three ways to lie: head, back, arms, legs. x runs from hip to head
  var LIE = [[[1.3, 0], [0.85, 0, -0.1, 0.05, -0.75, 0.45, -1.35, 0.3], [-0.1, 0.05, -0.7, -0.4, -1.3, -0.65], [0.75, 0, 0.5, 0.65, 0.05, 0.95], [0.75, 0, 1.0, -0.6, 1.5, -0.85]], [[1.2, 0.15], [0.8, 0, -0.1, -0.1, -0.5, 0.55, -1.1, 0.25], [-0.1, -0.1, -0.75, -0.3, -1.25, -0.05], [0.75, 0, 0.85, 0.65, 1.45, 0.9], [0.75, 0, 0.35, -0.5, 0.75, -0.95]], [[1.25, -0.2], [0.8, 0, -0.1, 0.1, -0.8, -0.1, -1.3, 0.4], [-0.1, 0.1, -0.55, 0.6, -1.2, 0.95], [0.75, 0, 1.2, 0.55, 1.85, 0.6], [0.75, 0, 0.3, -0.55, -0.3, -0.6]]];
  var DULL = [[58, 14, 12], [112, 28, 20], [168, 50, 34], [214, 92, 70], [240, 160, 138], [58, 84, 158], [128, 156, 226]], LIT = [[150, 52, 6], [186, 78, 10], [224, 116, 18], [244, 152, 40], [255, 196, 92], [96, 84, 120], [206, 176, 160]];
  function sun(c, b, s) {
    var r = b.r, dir = Math.atan2(b.vy || 0, b.vx || 0), glow = part(b.m, 450, 1150), t = one(s.terror), roll = b.roll || 0, n = Math.min(330, 44 + r * 4.2) | 0, ca = Math.cos(dir), sa = Math.sin(dir), i, j, k, B, T = s.t || 0, size = Math.max(1.35, r * mix(0.15, 0.082, one((r - 14) / 50))), px = scaleOf(c, s), q, g; c.save(); c.translate(b.x, b.y); blot(c, 'dark', r * 0.12, r * 0.72, r * 1.35, r * 0.72, 0.8 * (1 - t) * (1 - glow * 0.6)); c.translate(0, -r * 0.18);
    if (glow > 0.01) {
      blot(c, 'warm', 0, 0, r * 2.7, r * 2.7, glow * 0.8); blot(c, 'warm', 0, 0, r * 1.75, r * 1.75, glow);
      q = r / 26 * (0.94 + 0.02 * Math.sin(T * 11)); c.save(); c.scale(q, q); c.rotate(T * 0.35); q = c.globalAlpha; c.scale(0.62, 0.62); stamp(c, 'rays', px * r / 42, glow * 0.95); c.rotate(-T * 0.8 + 0.07); c.scale(0.8, 0.8); stamp(c, 'rays', px * r / 42, glow * 0.8); c.restore(); blot(c, 'white', 0, 0, r * 1.5, r * 1.5, glow * 0.9);
    }
    g = c.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.05, 0, 0, r); g.addColorStop(0, blend([74, 24, 18], [255, 253, 240], glow)); g.addColorStop(0.55, blend([44, 12, 10], [255, 224, 138], glow)); g.addColorStop(0.88, blend([22, 6, 7], [255, 160, 36], glow)); g.addColorStop(1, blend([12, 3, 5], [196, 78, 6], glow)); c.beginPath(); c.arc(0, 0, r * 0.985, 0, TAU); c.fillStyle = g; c.fill();
    // little bodies on the skin of a turning ball, in heaps of one colour so it stays cheap
    c.lineCap = c.lineJoin = 'round'; for (B = 0; B < 7; B++) { var heads = []; c.beginPath(); for (i = 0; i < n; i++) {
      var y = 1 - (i + 0.5) / n * 2, rr = Math.sqrt(1 - y * y), ph = i * 2.39996 + roll, zz = Math.cos(ph) * rr; if (zz < 0.02) continue; var xx = Math.sin(ph) * rr, X0 = ca * xx - sa * y, Y0 = sa * xx + ca * y, lit = -0.42 * X0 - 0.58 * Y0 + 0.62 * zz, blue = i % 8 === 0, bin = blue ? (lit > 0.45 ? 6 : 5) : Math.max(0, Math.min(4, (lit * 5.4 - 0.1 + (i % 3 - 1) * 0.4) | 0)); if (bin !== B) continue;
      var an = i * 1.7 + roll * 0.4, h = size * (0.6 + zz * 0.5), cx = Math.cos(an) * h, cy = Math.sin(an) * h, L = LIE[i % 3], m = i % 2 ? 1 : -1; X0 *= r * 0.96; Y0 *= r * 0.96; q = L[0]; heads.push(X0 + q[0] * cx - q[1] * m * cy, Y0 + q[0] * cy + q[1] * m * cx, h * 0.44); for (j = 1; j < L.length; j++) { q = L[j]; for (k = 0; k < q.length; k += 2) c[k ? 'lineTo' : 'moveTo'](X0 + q[k] * cx - q[k + 1] * m * cy, Y0 + q[k] * cy + q[k + 1] * m * cx); } }
      if (!heads.length) continue; c.strokeStyle = c.fillStyle = blend(DULL[B], LIT[B], glow); c.lineWidth = Math.max(0.6, size * 0.33); c.stroke(); c.beginPath(); for (i = 0; i < heads.length; i += 3) { c.moveTo(heads[i] + heads[i + 2], heads[i + 1]); c.arc(heads[i], heads[i + 1], heads[i + 2], 0, TAU); } c.fill(); }
    if (glow > 0.01) { blot(c, 'white', 0, 0, r * 0.98, r * 0.98, glow * 0.92); blot(c, 'white', -r * 0.1, -r * 0.1, r * 0.6, r * 0.6, glow); } blot(c, 'white', -r * 0.38, -r * 0.42, r * 0.55, r * 0.48, 0.2 * (1 - glow));
    c.restore();
  }

  // call it while the page loads, with how many real pixels a unit has (cam.z * ratio). it paints all pieces, so nothing
  // stutters later. with a number of milliseconds it stops after about that long and says false: call it again next frame
  function ready(px, ms) { var L = Object.keys(LIST), i, t = root.performance.now(); for (i = 0; i < L.length; i++) if (!bank[L[i]]) { bake(L[i], px || 2); if (ms && root.performance.now() - t > ms) return false; } return true; }
  root.Mother = { back: back, front: front, barrel: barrel, hand: patting, sun: sun, ready: ready };
})(typeof window === 'undefined' ? globalThis : window);
