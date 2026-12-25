/*
  The field: snow, trenches, two armies, and what they do to all of it.
  Positions are on the ground: x to the right, y toward you. On the picture everything is seen a little from above, so y is drawn shorter (E).
*/
(function (root) {
  'use strict';
  var E = 0.74, TRENCH = 214, WIRE = 338, WALL = 104, DECK = 68, HIGH = 27, TAU = 6.2832, R = Math.random, Scrap = root.Scrap, Ink = root.Ink, INK = '#17151a', doc = root.document;
  function rnd(a, b) { return a + R() * (b - a); }
  function turn(d) { while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }
  function zig(a) { return TRENCH + ((Math.floor(a / TAU * 28 + 28) % 2) ? 9 : -9); }   // the trench goes in and out, so nobody can shoot along it

  function make(ppu) {
    var f = { t: 0, men: [], things: [], trees: [], wires: [], guns: [], bits: [], smoke: [], pieces: [], streaks: [], shells: [], booms: [], craters: [], flares: [], fires: [], squads: [], heard: [], aim: null, shake: 0, flash: 0, wake: 0, waking: 0, night: 0, truce: 0, war: 0, dead: 0, cool: 0, brass: 0, ppu: ppu, hands: [], charge: 0, tank: null, breath: 0 };
    ground(f); build(f); return f;
  }

  /* ------------------------------------------------------------- the paper */
  var GW = 2300, GH = 1560;
  function ground(f) {
    var k = f.paper = doc.createElement('canvas'), c, i, a; k.width = GW * f.ppu; k.height = GH * f.ppu; c = f.g = k.getContext('2d'); c.fillStyle = '#f3f2ee'; c.fillRect(0, 0, k.width, k.height); c.setTransform(f.ppu, 0, 0, f.ppu, GW / 2 * f.ppu, GH / 2 * f.ppu); c.lineCap = c.lineJoin = 'round';
    for (i = 0; i < 90; i++) { var x = rnd(-GW / 2, GW / 2), y = rnd(-GH / 2, GH / 2), r = rnd(50, 190), g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, R() < 0.5 ? 'rgba(196,205,220,0.22)' : 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.translate(x, y); c.scale(1.6, 0.5); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); }
    c.strokeStyle = '#8f95a3'; for (i = 0; i < 240; i++) { a = [rnd(-GW / 2, GW / 2), rnd(-GH / 2, GH / 2)]; c.lineWidth = 0.7; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + rnd(12, 30), a[1] - rnd(2, 6), a[0] + rnd(36, 80), a[1] + rnd(-2, 3)); c.stroke(); }
    c.globalAlpha = 1; c.strokeStyle = '#4b4238'; for (i = 0; i < 260; i++) { x = rnd(-GW / 2, GW / 2); y = rnd(-GH / 2, GH / 2); c.lineWidth = 0.8; c.beginPath(); for (var s = 0; s < 4; s++) { c.moveTo(x + s * 1.6, y); c.lineTo(x + s * 1.6 + rnd(-2.5, 2.5), y - rnd(3, 7)); } c.stroke(); }
    // the trench and the ways from it to her
    function path(w1, w2, col, dy) { c.strokeStyle = col; c.lineWidth = w1; c.beginPath(); for (var i = 0; i <= 56; i++) { var a = i / 56 * TAU, r = zig((Math.floor(i / 2) + 0.5) / 28 * TAU); if (i % 2) r = (r + zig((Math.floor(i / 2) + 1.5) / 28 * TAU)) / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * E + (dy || 0)); } c.stroke(); c.lineWidth = w2; for (i = 0; i < 6; i++) { a = i / 6 * TAU + 0.35; c.beginPath(); c.moveTo(Math.cos(a) * 120, Math.sin(a) * 120 * E + (dy || 0)); c.quadraticCurveTo(Math.cos(a + 0.12) * 165, Math.sin(a + 0.12) * 165 * E + (dy || 0), Math.cos(a) * 206, Math.sin(a) * 206 * E + (dy || 0)); c.stroke(); } }
    path(27, 17, 'rgba(120,110,100,0.35)', 1); path(22, 13, '#ffffff', -2); path(17.5, 10.5, INK); path(15, 8, '#5d4c40'); path(9, 5, '#3f332b', -2.4);
    c.strokeStyle = '#8b7257'; c.lineWidth = 1.3; for (i = 0; i < 300; i++) { a = i / 300 * TAU; var q = zig(a) + rnd(-1, 1); c.beginPath(); c.moveTo(Math.cos(a) * (q - 4), Math.sin(a) * (q - 4) * E + 1); c.lineTo(Math.cos(a) * (q + 4), Math.sin(a) * (q + 4) * E + 1); c.stroke(); }
    // trodden snow around the machine
    for (i = 0; i < 2600; i++) { a = R() * TAU; q = 70 + R() * 60 + R() * R() * 90; c.fillStyle = R() < 0.5 ? 'rgba(110,98,86,0.22)' : 'rgba(80,72,66,0.16)'; c.beginPath(); c.ellipse(Math.cos(a) * q, Math.sin(a) * q * E, 1.3, 0.65, 0, 0, 7); c.fill(); }
    f.mud = 0;
  }
  function dab(f, x, y, w, h, col) { var c = f.g; c.fillStyle = col; c.beginPath(); c.ellipse(x, y * E, w / 2, h / 2, 0, 0, 7); c.fill(); }
  function stain(f, x, y, r) { var c = f.g, i; c.fillStyle = 'rgba(112,28,24,0.36)'; c.beginPath(); c.ellipse(x, y * E, r * 0.8, r * 0.38, 0, 0, 7); c.fill(); for (i = 0; i < 6; i++) { c.beginPath(); c.arc(x + rnd(-2, 2) * r, y * E + rnd(-1, 1) * r, rnd(0.4, 1.3), 0, 7); c.fill(); } }
  function crater(f, x, y, r) {
    var c = f.g, i, a, n = Math.round(16 + r), q; c.save(); c.translate(x, y * E); c.scale(1, E); c.lineCap = 'round';
    var halo = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 2.5); halo.addColorStop(0, 'rgba(74,60,50,0.42)'); halo.addColorStop(0.5, 'rgba(84,70,60,0.16)'); halo.addColorStop(1, 'rgba(84,70,60,0)'); c.fillStyle = halo; c.fillRect(-r * 2.5, -r * 2.5, r * 5, r * 5);
    var jets = [], J = Math.round(rnd(5, 9)); for (i = 0; i < J; i++) jets.push([R() * TAU, rnd(1.5, 3.1)]);
    for (i = 0; i < n * 2.2; i++) { var jt = jets[i % J]; a = i % 4 ? jt[0] + (R() + R() - 1) * 0.42 : R() * TAU; q = r * (i % 4 ? rnd(1.05, jt[1]) : rnd(1.05, 1.7)); var wd = rnd(0.6, 2.7) * r / 22, tx = -Math.sin(a) * wd, ty = Math.cos(a) * wd; c.fillStyle = R() < 0.55 ? 'rgba(52,41,35,0.8)' : 'rgba(98,79,65,0.75)'; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.85 + tx * 1.7, Math.sin(a) * r * 0.85 + ty * 1.7); c.lineTo(Math.cos(a + 0.03) * q * 0.7 + tx * 1.2, Math.sin(a + 0.03) * q * 0.7 + ty); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); c.lineTo(Math.cos(a) * r * 0.85 - tx * 1.7, Math.sin(a) * r * 0.85 - ty * 1.7); c.fill(); }
    for (i = 0; i < n * 3; i++) { jt = jets[i % J]; a = jt[0] + (R() + R() - 1) * 0.6; q = r * rnd(1.2, jt[1] * 1.35); c.fillStyle = R() < 0.6 ? '#3a2e28' : 'rgba(98,79,65,0.9)'; c.beginPath(); c.ellipse(Math.cos(a) * q, Math.sin(a) * q, rnd(0.4, 2.1), rnd(0.4, 1.5), a, 0, 7); c.fill(); }
    c.fillStyle = '#6a5648'; blot(c, r * 1.22, 15, 0.22); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke(); c.fillStyle = '#2f2622'; c.translate(0, r * 0.06); blot(c, r * 0.92, 13, 0.2); c.fill(); c.stroke(); c.save(); c.clip(); c.fillStyle = '#54443a'; c.beginPath(); c.ellipse(0, r * 0.62, r, r * 0.55, 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.8; c.globalAlpha = 0.7; c.beginPath(); for (i = 0; i < 12; i++) { a = i / 12 * 3.1 + 0.05; c.moveTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96); c.lineTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.5); } c.stroke(); c.restore();
    c.restore(); f.craters.push({ x: x, y: y, r: r }); if (f.craters.length > 90) f.craters.shift(); f.mud++;
  }
  function blot(c, r, n, rough) { c.beginPath(); for (var i = 0; i < n; i++) { var a = i / n * TAU, q = r * (1 - rough / 2 + R() * rough); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }

  /* --------------------------------------------------------- what stands there */
  function rivets(rows, n) { return function (c, t) { c.fillStyle = INK; for (var i = 0; i < n; i++) rows.forEach(function (v) { var p = Scrap.spot(t, (i + 0.5) / n, v); if (p) { c.beginPath(); c.arc(p[0], p[1], 0.75, 0, 7); c.fill(); } }); }; }
  function bricks(c, t) { c.strokeStyle = INK; c.lineWidth = 0.4; c.globalAlpha = 0.5; c.beginPath(); var rows = Math.round(t.h / 4), n = Math.round(t.w / 8); for (var j = 1; j < rows; j++) for (var i = 0; i < n; i++) { var u = (i + (j % 2) * 0.5) / (n + 0.5), v = j / rows, p = Scrap.spot(t, u, v), q = Scrap.spot(t, Math.min(0.999, u + 1 / (n + 0.5)), v), s = Scrap.spot(t, u, Math.min(0.999, v + 1 / rows)); if (p && q) { c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } if (p && s) { c.moveTo(p[0], p[1]); c.lineTo(s[0], s[1]); } } c.stroke(); c.globalAlpha = 1; }
  function sacks(c, t) { if (t.w < 22) return; c.strokeStyle = INK; c.lineWidth = 0.9; var rows = 3, n = Math.round(t.w / 9); c.beginPath(); for (var j = 0; j < rows; j++) for (var i = 0; i < n; i++) { var u = (i + (j % 2) * 0.5) / (n + 0.5), v = j / rows, w = 1 / (n + 0.5), p = Scrap.spot(t, u, v + 0.02), q = Scrap.spot(t, Math.min(0.999, u + w * 0.5), Math.min(0.99, v + 0.04)), s = Scrap.spot(t, u, Math.min(0.999, v + 0.3)); if (p && s) { c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] - 1.4, (p[1] + s[1]) / 2, s[0], s[1]); } if (s && q) { c.moveTo(s[0], s[1]); c.quadraticCurveTo(q[0], s[1] + 1.2, s[0] + t.w * w * 0.92, s[1]); } } c.stroke(); }
  function put(f, o, kind) { var gy = o.y; o.y = gy * E; var t = Scrap.make(o); t.gy = gy; t.kind = kind; f.things.push(t); return t; }
  function build(f) {
    var i, a, k, t;
    function arc(a0, a1, r0, r1, h) { var am = (a0 + a1) / 2, rm = (r0 + r1) / 2, X = Math.cos(am) * rm, Y = Math.sin(am) * rm; return { x: X, y: Y, h: h, w: Math.max(14, Math.abs(Math.cos(a0) * r0 - Math.cos(a1) * r1)), bend: function (u, v) { var a = a0 + (a1 - a0) * u, r = r0 + (r1 - r0) * u; return [Math.cos(a) * r - X, Math.sin(a) * r * E - Y * E + (v - 1) * h]; } }; }
    for (i = 0; i < 28; i++) { var a0 = i / 28 * TAU + 0.012, a1 = (i + 1) / 28 * TAU - 0.012, z0 = zig((i + 0.5) / 28 * TAU) + 11.5; t = arc(a0, a1, z0, z0, 7.5); t.nx = 11; t.ny = 3; t.stuff = 'sack'; t.tint = (function (up) { return function (u, v) { return (v < 0.34 ? 0.75 : v > 0.7 ? -0.3 : 0.1) + up; }; })(Math.sin(a0) < 0 ? -0.35 : 0); t.paint = sacks; t = put(f, t, 'sacks'); t.a = (a0 + a1) / 2; }
    for (i = 0; i < 12; i++) { a0 = i / 12 * TAU + 0.35 + (i % 2 ? 0 : 0.075); a1 = (i + 1) / 12 * TAU + 0.35 - (i % 2 ? 0.075 : 0); t = arc(a0, a1, WALL, WALL, 19); t.nx = 12; t.ny = 6; t.stuff = 'iron'; t.tint = (function (am) { var in1 = Math.sin(am) < 0; return function (u, v) { return (v < 0.17 ? 0.75 : 0) + (in1 ? -0.55 : 0.15 - Math.cos(am) * 0.35) + (Math.floor(u * 12) % 6 === 0 ? -0.3 : 0); }; })((a0 + a1) / 2); t.paint = rivets([0.1, 0.88], 10); t = put(f, t, 'plate'); t.a = (a0 + a1) / 2; }
    [[-520, -250, 104, 78], [560, -330, 88, 66], [480, 420, 96, 70], [-610, 330, 80, 60]].forEach(function (q, n) {
      function shape(u, v) { var roof = n % 2 ? 0.2 + 0.1 * Math.sin(u * 9) : 0.02 + Math.abs(u - 0.5) * 0.66; if (v < roof) return false; if (v > 0.62 && u > 0.43 && u < 0.57) return false; return !(v > 0.42 && v < 0.62 && ((u > 0.16 && u < 0.3) || (u > 0.7 && u < 0.84))); }
      put(f, { x: q[0] + 12, y: q[1] - 34, w: q[2] * 0.92, h: q[3] * 0.8, nx: 16, ny: 11, stuff: 'brick', tint: function () { return -0.6; }, shape: function (u, v) { return v > 0.18 + 0.12 * Math.sin(u * 14 + n); }, paint: bricks }, 'house'); put(f, { x: q[0], y: q[1], w: q[2], h: q[3], nx: 19, ny: 14, stuff: 'brick', shape: shape, paint: bricks }, 'house');
    });
    for (i = 0; i < 46; i++) { a = R() * TAU; k = rnd(365, 900); var x = Math.cos(a) * k, y = Math.sin(a) * k; if (f.things.some(function (h) { return h.kind === 'house' && Math.abs(h.x - x) < 80 && Math.abs(h.gy - y) < 40; })) continue; tree(f, x, y, rnd(46, 92)); }
    for (i = 0; i < 44; i++) { a = (i + 0.5) / 44 * TAU; k = WIRE + rnd(-9, 9); f.wires.push({ a: a + rnd(-0.09, 0.09), x: Math.cos(a) * k, y: Math.sin(a) * k, on: true, s: R() * 9 }); }
    var kinds = [2, 1, 1, 2, 1, 1, 2, 1, 1, 1]; for (i = 0; i < 10; i++) { a = i / 10 * TAU + Math.PI / 2; var G = { i: i, a: a, x: Math.cos(a) * (DECK - 9), y: Math.sin(a) * (DECK - 9), aim: a, kind: kinds[i], heat: 0, wait: R(), burst: 0, kick: 0, out: false, hot: 0 }; G.shield = Scrap.make({ x: 0, y: 0, w: 15, h: 11, nx: 5, ny: 4, stuff: 'iron', tint: function (u, v) { return v < 0.3 ? 0.6 : 0; } }); f.guns.push(G); }
    // the side of her machine, one bent sheet all around the front
    f.skirt = put(f, { x: 0, y: DECK, w: DECK * 2, h: HIGH, nx: 26, ny: 5, stuff: 'iron', bend: function (u, v) { var q = Math.PI * (1 - u); return [Math.cos(q) * DECK, Math.sin(q) * DECK * E - DECK * E + (v - 1) * HIGH]; }, tint: function (u, v) { return (v < 0.2 ? 0.55 : 0) + (0.42 - u) * 0.9 + (Math.floor(u * 26) % 4 === 0 ? -0.35 : 0); }, paint: rivets([0.1, 0.92], 26) }, 'skirt');
    for (i = 0; i < 28 * 4; i++) { a = (i + rnd(0.2, 0.8)) / 112 * TAU; man(f, 0, Math.cos(a) * zig(a), Math.sin(a) * zig(a), 'post', { a: a, home: zig(a) }); }
    for (i = 0; i < 22; i++) { a = R() * TAU; k = rnd(122, 180); man(f, 0, Math.cos(a) * k, Math.sin(a) * k, 'idle', { a: a, medic: i < 10 }); }
  }
  function tree(f, x, y, h) {
    var L = [], lean = rnd(-0.12, 0.12); (function grow(x0, y0, a, len, w, n, at) { var x1 = x0 + Math.sin(a) * len, y1 = y0 - Math.cos(a) * len; L.push([x0, y0, x1, y1, w]); if (n <= 0) return; grow(x1, y1, a + rnd(-0.22, 0.22), len * rnd(0.72, 0.86), w * 0.72, n - 1); if (R() < 0.92) grow(x0 + (x1 - x0) * rnd(0.5, 0.95), y0 + (y1 - y0) * rnd(0.5, 0.95), a + (R() < 0.5 ? -1 : 1) * rnd(0.5, 1.05), len * rnd(0.5, 0.75), w * 0.5, n - 2); if (R() < 0.6) grow(x1, y1, a + (R() < 0.5 ? -1 : 1) * rnd(0.4, 0.9), len * rnd(0.4, 0.7), w * 0.45, n - 2); })(0, 0, lean, h * 0.27, h * 0.075, 5, 0);
    var t = { x: x, y: y, h: h, L: L, cut: h, hurt: [], pic: null, fall: null }; f.trees.push(t); picture(f, t); return t;
  }
  function picture(f, t) {                                // the standing part and, once it broke, the top on its own
    var px = Math.max(2, f.ppu * 2), W = t.h * 1.5, H = t.h * 1.35; function sheet(test) { var k = doc.createElement('canvas'); k.width = W * px; k.height = H * px; var c = k.getContext('2d'); c.scale(px, px); c.translate(W / 2, H - 6); c.lineCap = 'round'; for (var p = 0; p < 2; p++) t.L.forEach(function (q) { var a = -q[1], b = -q[3], k0 = 0, k1 = 1; if (test > 0) { if (a > t.cut && b > t.cut) return; if (b > t.cut) k1 = (t.cut - a) / (b - a); } else if (test < 0) { if (a < t.cut && b < t.cut) return; if (a < t.cut) k0 = (t.cut - a) / (b - a); } c.strokeStyle = p ? '#5a4a40' : INK; c.lineWidth = p ? Math.max(0.3, q[4] - 1.5) : q[4] + 0.6; if (p && q[4] < 2) return; c.beginPath(); c.moveTo(q[0] + (q[2] - q[0]) * k0, q[1] + (q[3] - q[1]) * k0); c.lineTo(q[0] + (q[2] - q[0]) * k1, q[1] + (q[3] - q[1]) * k1); c.stroke(); });
      if (test) { c.strokeStyle = '#d9b98c'; c.lineWidth = 0.9; var w = trunk(t, t.cut); c.beginPath(); for (var i = 0; i < 7; i++) { var u = w[0] + (i / 6 - 0.5) * w[1]; c.moveTo(u, -t.cut + test); c.lineTo(u + rnd(-1, 1), -t.cut - test * rnd(2, 6)); } c.stroke(); } return k; }
    t.pic = sheet(t.cut < t.h ? 1 : 0); t.top = t.cut < t.h && t.fall ? sheet(-1) : null; t.W = W; t.H = H;
  }
  function trunk(t, h) { var b = [0, 4]; t.L.some(function (q) { if (-q[1] <= h && -q[3] >= h) { var k = (h + q[1]) / (q[1] - q[3] || 1); b = [q[0] + (q[2] - q[0]) * k, q[4]]; return true; } }); return b; }
  function chop(f, t, h, dx, force) {
    if (t.cut < 9) return; h = Math.max(5, Math.min(h, t.cut - 4)); t.hurt.push(h); var w = trunk(t, h)[1], n = t.hurt.filter(function (q) { return Math.abs(q - h) < 7; }).length; splinter(f, t.x, t.y, h, dx); if (n * force < w * 1.5) return; t.cut = h; t.hurt = []; t.fall = { a: 0, v: 0.25 * (dx < 0 ? -1 : 1) }; f.heard.push(['wood', t.x, t.y]); picture(f, t);
  }

  /* ------------------------------------------------------------- everybody */
  function man(f, team, x, y, st, o) { var m = { x: x, y: y, team: team, st: st, t: rnd(0, 1.5), step: R() * 6, dir: x > 0 ? 1 : -1, fear: 0, z: 0, vx: 0, vy: 0, track: 0, fire: rnd(0, 3), gx: x, gy: y, v: rnd(0.88, 1.12) }; if (o) for (var k in o) m[k] = o[k]; f.men.push(m); return m; }
  function squad(f, a, n) { var q = { a: a, r: rnd(760, 800), n: n, wait: 0, go: true, x: 0, y: 0, stop: R() }; f.squads.push(q); q.x = Math.cos(a) * q.r; q.y = Math.sin(a) * q.r; for (var i = 0; i < n; i++) man(f, 1, q.x + rnd(-34, 34), q.y + rnd(-34, 34), 'run', { q: q, ox: rnd(-30, 30), oy: rnd(-26, 26) }); leg(f, q); }
  // the next piece of the way: toward her, better into a hole than onto open snow
  function leg(f, q) { q.r = Math.max(f.charge > 0 ? 40 : 236, q.r - (f.charge > 0 ? 400 : rnd(60, 130))); q.a += rnd(-0.1, 0.1); var x = Math.cos(q.a) * q.r, y = Math.sin(q.a) * q.r, best = null, bd = 74; if (f.charge <= 0) f.craters.forEach(function (c) { var d = Math.hypot(c.x - x, c.y - y); if (d < bd && Math.hypot(c.x, c.y) > 232) { bd = d; best = c; } }); q.x = best ? best.x : x; q.y = best ? best.y : y; q.tight = best ? Math.min(0.9, best.r / 34) : 1; q.go = true; q.wait = rnd(1.6, 4.4); }

  function drop(f, m, dx, dy, force) {                     // somebody is hit
    if (m.st === 'dead' || m.st === 'fly' || m.st === 'falls') return; f.dead++; if (m.carry) { m.carry.st = 'crawl'; m.carry.by = null; m.carry = null; } if (m.by) { m.by.carry = null; m.by.st = 'back'; m.by = null; }
    m.dir = dx > 0 ? -1 : 1; if (force > 5) { m.st = 'fly'; m.vx = dx * force * rnd(4, 9) + rnd(-20, 20); m.vy = dy * force * rnd(4, 9) + rnd(-20, 20); m.vz = rnd(60, 130) * Math.min(1.5, force / 14); m.z = 1; m.spin = rnd(-11, 11); m.a = 0; return; }
    m.st = 'falls'; m.t = 0; m.vx = dx * 34; m.vy = dy * 34; m.live = R() < 0.3; for (var i = 0; i < 4; i++) bit(f, m.x, m.y, 11, dx * rnd(20, 90), dy * rnd(20, 90), rnd(10, 50), 3, rnd(0.5, 1.2));
  }
  function lay(f, m) {                                      // he stays where he is. from now on he is part of the drawing
    m.st = 'gone!'; stain(f, m.x, m.y, rnd(3.5, 7)); var at = Ink.AT[(m.team ? 't' : 'u') + 'dead' + Math.floor(R() * 3)], c = f.g; c.save(); c.translate(m.x, m.y * E); c.rotate(rnd(-0.35, 0.35)); if (R() < 0.5) c.scale(-1, 1); c.imageSmoothingQuality = 'high'; c.drawImage(f.sheet, at[0], at[1], Ink.CELL, Ink.CELL, -17.5, -27, 35, 35); c.restore();
  }
  function bit(f, x, y, z, vx, vy, vz, k, s) { if (f.bits.length < 1500) f.bits.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, k: k, s: s, l: 3 }); }
  function splinter(f, x, y, z, dx) { for (var i = 0; i < 5; i++) bit(f, x, y, z, dx * rnd(10, 60) + rnd(-20, 20), rnd(-20, 20), rnd(10, 50), 4, rnd(0.8, 1.6)); }
  function puff(f, x, y, z, r, dark, up) { if (f.smoke.length < 170) f.smoke.push({ x: x, y: y, z: z, r: r, g: rnd(0.5, 1.1), d: dark, t: 0, long: rnd(1.6, 3.4) * (dark ? 1.5 : 0.7), n: Math.floor(R() * 4), a: R() * 6, up: up || 8 }); }
  function scraps(f, L) { L.forEach(function (p) { f.pieces.push(p); }); if (f.pieces.length > 260) f.pieces.splice(0, f.pieces.length - 260); }

  function boom(f, x, y, r, who) {
    var i, a, q; crater(f, x, y, r); f.booms.push({ x: x, y: y, r: r, t: 0 }); f.shake = Math.min(16, f.shake + r * 0.32 * Math.max(0.25, 1 - Math.hypot(x, y) / 900)); f.heard.push(['boom', x, y, r]);
    for (i = 0; i < 26 + r * 1.3; i++) { a = R() * TAU; q = rnd(8, 62) * r / 22; bit(f, x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, 2, Math.cos(a) * q, Math.sin(a) * q, rnd(70, 260) * Math.sqrt(r / 24), R() < 0.72 ? 0 : 1, rnd(0.9, 3.4) * r / 24); } for (i = 0; i < 8; i++) puff(f, x + rnd(-r, r) * 0.6, y + rnd(-r, r) * 0.5, rnd(6, 38), r * rnd(0.5, 0.95), 1, rnd(10, 26)); for (i = 0; i < 5; i++) puff(f, x + rnd(-1.4, 1.4) * r, y + rnd(-1, 1) * r, 3, r * 0.6, 0, 5);
    f.men.forEach(function (m) { var dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy) || 1; if (d < r * 1.5 && !(who === m.team)) drop(f, m, dx / d, dy / d, 8 + 16 * (1 - d / (r * 1.5))); else if (d < r * 5) m.fear = Math.min(3, m.fear + 1.2); });
    f.things.forEach(function (t) { var dx = Math.max(0, Math.abs(t.x - x) - t.w / 2), dy = t.gy - y; if (Math.hypot(dx, dy * 1.3) > r * 1.7) return; var s = t.x > x ? 1 : -1, d = Math.hypot(dx, dy); scraps(f, Scrap.hit(t, x, t.y - rnd(0.1, 0.5) * t.h, 34 * (1 - d / (r * 2.1)) * r / 24, r * 1.35, s * 0.8, -0.35)); f.heard.push([t.m.spark ? 'iron' : 'brick', t.x, t.gy]); });
    f.trees.forEach(function (t) { var d = Math.hypot(t.x - x, t.y - y); if (d < r * 2.2) chop(f, t, rnd(6, 22), t.x - x, 40); }); f.wires.forEach(function (q) { if (q.on && Math.hypot(q.x - x, q.y - y) < r * 1.3) q.on = false; });
    f.guns.forEach(function (G) { if (Math.hypot(G.x - x, G.y - y) < r * 1.2) bash(f, G, 14); });
  }
  function bash(f, G, force) { scraps(f, Scrap.hit(G.shield, rnd(-5, 5), -rnd(2, 9), force, 9, rnd(-0.6, 0.6), 0.4).map(function (p) { p.x += G.x; p.y += G.y * E - HIGH; p.z += HIGH; return p; })); if (G.shield.left < G.shield.all * 0.5) { G.out = true; puff(f, G.x, G.y, HIGH, 8, 1, 14); } }

  /* ---------------------------------------------------------------- bullets */
  // One bullet across the field. It goes on until something is in the way, and whatever that is, it gets a hole.
  function shot(f, x, y, z, a, far, team, force) {
    var c = Math.cos(a), s = Math.sin(a), d = far, who = null, thing = null, wood = null, i, m, k, off, hz = 0;
    for (i = 0; i < f.men.length; i++) { m = f.men[i]; if (m.team === team || m.st === 'fly' || m.st === 'falls' || m.st === 'gone!' || m.friend) continue; k = (m.x - x) * c + (m.y - y) * s; if (k < 6 || k > d) continue; off = Math.abs((m.x - x) * s - (m.y - y) * c); if (off > 14) continue; m.fear = Math.min(3, m.fear + 0.09); if (off < 4.6 && R() < (m.st === 'down' || m.st === 'crawl' ? 0.1 : m.st === 'post' ? 0.1 : k > 330 ? 0.16 : k > 230 ? 0.34 : 0.6)) { d = k; who = m; } }
    f.trees.forEach(function (t) { k = (t.x - x) * c + (t.y - y) * s; if (k < 6 || k > d || t.cut < 9) return; if (Math.abs((t.x - x) * s - (t.y - y) * c) < 2.6) { d = k; wood = t; who = null; } });
    if (Math.abs(s) > 0.02) f.things.forEach(function (t) { if (t.kind === 'skirt' || (team === 0 && (t.kind === 'plate' || t.kind === 'sacks'))) return; k = (t.gy - y) / s; if (k < 4 || k > d) return; var X = x + c * k; if (Math.abs(X - t.x) > t.w / 2 + 2) return; var up = rnd(0.12, 0.8) * t.h; if (!Scrap.solid(t, X, t.y - up)) return; d = k; thing = t; hz = up; wood = who = null; });
    if (f.tank && f.tank.w && team === 0) { var T = f.tank, ax = (T.x - x) * c + (T.gy - y) * s; if (ax > 10 && ax < d && Math.abs((T.x - x) * s - (T.gy - y) * c) < 24 + 14 * Math.abs(s)) { d = ax - 8; thing = T; hz = rnd(3, T.h * 0.92); wood = who = null; } }
    var ex = x + c * d, ey = y + s * d; f.streaks.push({ x: x, y: y, z: z, x2: ex, y2: ey, z2: thing ? hz : who ? 9 : 1, t: 0 });
    if (who) drop(f, who, c, s, 1); else if (wood) chop(f, wood, rnd(6, 26), c, force); else if (thing) { scraps(f, Scrap.hit(thing, thing === f.tank ? T.x + rnd(-0.46, 0.46) * T.w : ex, thing.y - hz, force, thing.m.spark ? 9 : 7, c, s * 0.3)); if (thing.m.spark) { for (i = 0; i < 3; i++) bit(f, ex, ey, hz, -c * rnd(20, 120) + rnd(-50, 50), -s * 40 + rnd(-30, 30), rnd(20, 110), 2, 0.9); if (R() < 0.35) f.heard.push(['clang', ex, ey]); } else for (i = 0; i < 2; i++) bit(f, ex, ey, hz, rnd(-40, 40), rnd(-20, 20), rnd(10, 60), thing.stuff === 'sack' ? 0 : 5, 1); }
    else { bit(f, ex, ey, 1, rnd(-12, 12), rnd(-12, 12), rnd(40, 100), 1, rnd(1, 2.2)); bit(f, ex, ey, 1, rnd(-14, 14), rnd(-12, 12), rnd(30, 80), 0, rnd(0.7, 1.5)); dab(f, ex, ey, rnd(1.4, 3), 1.2, 'rgba(62,50,42,0.5)'); }
  }

  /* ------------------------------------------------------------- every step */
  function step(f, dt) {
    f.t += dt; f.shake = Math.max(0, f.shake - dt * 22); f.breath += dt; f.charge = Math.max(0, f.charge - dt); var i, m, quiet = f.truce > 0 || f.war <= 0;
    guns(f, dt); tank(f, dt); if (f.waking) awake(f, dt);
    for (i = f.squads.length - 1; i >= 0; i--) { var q = f.squads[i]; q.wait -= dt; if (q.n <= 0) { f.squads.splice(i, 1); continue; } if (q.wait <= 0 && f.truce <= 0) leg(f, q); q.n = 0; }
    for (i = 0; i < f.men.length; i++) { m = f.men[i]; m.t += dt; m.fear = Math.max(0, m.fear - dt * 0.7); if (m.q) m.q.n++; live(f, m, dt, quiet); }
    f.men = f.men.filter(function (m) { return m.st !== 'gone!'; });
    f.shells = f.shells.filter(function (s) { s.t += dt; if (s.t < s.long) return true; boom(f, s.x, s.y, s.r, s.who); return false; });
    f.bits = f.bits.filter(function (b) { b.vz -= 330 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.l -= dt; if (b.z > 0 && b.l > 0) return true; if (b.k === 0 || b.k === 5) dab(f, b.x, b.y, b.s * 1.3, b.s * 0.8, b.k ? 'rgba(125,85,70,0.85)' : 'rgba(54,43,37,0.8)'); else if (b.k === 3) dab(f, b.x, b.y, 1.5, 1, 'rgba(122,28,24,0.6)'); else if (b.k === 4) dab(f, b.x, b.y, 2.4, 0.8, 'rgba(120,92,64,0.9)'); return false; });
    f.pieces = f.pieces.filter(function (p) { if (p.rest) return (p.rest += dt) < 0.1 ? true : (bake(f, p), false); p.vz -= 300 * dt; p.x += p.vx * dt; p.ground += p.vy * dt * 0.6; p.z += p.vz * dt; p.a += p.spin * dt; if (p.z <= 0) { p.z = 0; if (p.vz < -45) { p.vz *= -0.3; p.vx *= 0.5; p.spin *= 0.4; } else p.rest = 0.001; } return true; });
    f.smoke = f.smoke.filter(function (s) { s.t += dt; s.x += dt * 7; s.z += s.up * dt; s.up *= Math.pow(0.5, dt); s.r += s.g * dt * 5; return s.t < s.long; }); f.streaks = f.streaks.filter(function (s) { s.t += dt; return s.t < 0.13; }); f.booms = f.booms.filter(function (s) { s.t += dt; return s.t < 0.5; });
    f.trees.forEach(function (t) { if (!t.fall) return; t.fall.v += (t.fall.v < 0 ? -1 : 1) * dt * (0.6 + Math.abs(Math.sin(t.fall.a)) * 5.2); t.fall.a += t.fall.v * dt; if (Math.abs(t.fall.a) > 1.45) { var c = f.g, w = trunk(t, t.cut)[0]; c.save(); c.translate(t.x + w, t.y * E - 1); c.rotate(t.fall.a); c.drawImage(t.top, -t.W / 2 - w, -t.H + 6 + t.cut * 0.98, t.W, t.H); c.restore(); f.heard.push(['thud', t.x, t.y]); for (var i = 0; i < 6; i++) puff(f, t.x + (t.fall.a > 0 ? 1 : -1) * rnd(8, t.h * 0.7), t.y, 2, 6, 0, 6); t.fall = null; t.top = null; } });
    f.things.forEach(function (t) { if (t.m.spark && Scrap.cool(t, dt)) { /* it glows a while */ } });
    f.flares = f.flares.filter(function (s) { s.t += dt; s.z = 230 - s.t * 13; s.x += dt * 9; return s.t < 14; }); f.hands = f.hands.filter(function (h) { h.t += dt; if (!h.hit && h.t >= h.fall) { h.hit = true; crush(f, h); } return h.t < h.fall + 0.6; });
  }
  function bake(f, p) { var c = f.g; c.save(); c.translate(p.x, p.ground); c.rotate(p.a); c.scale(1, 0.72); c.beginPath(); p.pts.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); c.fillStyle = p.col; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.9; c.stroke(); c.restore(); }

  function guns(f, dt) {
    f.guns.forEach(function (G) {
      G.heat = Math.max(0, G.heat - dt * 0.35); G.kick *= Math.pow(0.0005, dt); if (G.out || f.wake > 0.1) return; if ((f.truce > 0 || f.war <= 0) && !f.aim) { G.on = false; G.burst = 0; return; } G.wait -= dt; var a, far, best = null, bd = 1e9, i, m, d, off;
      if (f.aim) { a = Math.atan2(f.aim.y - G.y, f.aim.x - G.x); if (Math.abs(turn(a - G.a)) > 1.5) { G.on = false; } else { G.go = a + rnd(-0.05, 0.05); G.far = Math.hypot(f.aim.x - G.x, f.aim.y - G.y) + rnd(-20, 60); G.on = true; G.burst = 0.2; } }
      else if (G.burst > 0) { G.burst -= dt; G.go += Math.sin(f.t * 3 + G.i * 2) * dt * 0.22; } else if (G.wait <= 0 && f.truce <= 0) {
        G.on = false; G.wait = 0.25; for (i = (f.t * 60 | 0) % 3; i < f.men.length; i += 3) { m = f.men[i]; if (!m.team || m.friend || m.st === 'fly' || m.st === 'falls') continue; d = Math.hypot(m.x - G.x, m.y - G.y); off = Math.abs(turn(Math.atan2(m.y - G.y, m.x - G.x) - G.a)); if (off > 1 || d > 500) continue; d += off * 160 + (m.st === 'down' ? 120 : 0) + (m.st === 'crawl' ? 500 : 0); if (d < bd) { bd = d; best = m; } }
        if (f.tank && f.tank.alive) { d = Math.hypot(f.tank.x - G.x, f.tank.gy - G.y); off = Math.abs(turn(Math.atan2(f.tank.gy - G.y, f.tank.x - G.x) - G.a)); if (off < 1.1 && d < 560 && (d < bd || R() < 0.5)) best = { x: f.tank.x, y: f.tank.gy }; }
        if (best) { G.go = Math.atan2(best.y - G.y, best.x - G.x); G.far = Math.hypot(best.x - G.x, best.y - G.y) + 50; G.on = true; G.burst = rnd(0.7, 2.2); G.wait = rnd(0.3, 1.3); }
      }
      if (G.go !== undefined) G.aim += turn(G.go - G.aim) * Math.min(1, dt * 7); if (!G.on || Math.abs(turn(G.go - G.aim)) > 0.25) { G.on = G.on && !!f.aim; return; }
      G.next = (G.next || 0) - dt; while (G.next <= 0) { G.next += G.kind === 2 ? 0.026 : 0.042; G.heat = Math.min(1, G.heat + 0.02); G.kick = 1; G.flash = 0.05; var muzzle = G.kind === 2 ? 37 : 30; shot(f, G.x + Math.cos(G.aim) * muzzle, G.y + Math.sin(G.aim) * muzzle, HIGH + 7, G.aim + (R() + R() - 1) * 0.055, G.far + rnd(-60, 60), 0, G.kind === 2 ? 2 : 1.2); f.heard.push(['mg', G.x, G.y, G.kind]); if (R() < 0.6) f.bits.push({ x: G.x - Math.cos(G.aim) * 3, y: G.y, z: HIGH + 8, vx: rnd(-30, 30), vy: rnd(-10, 26), vz: rnd(30, 70), k: 6, s: 1.1, l: 0.7 }); }
      if (R() < dt * 2) puff(f, G.x + Math.cos(G.aim) * 36, G.y + Math.sin(G.aim) * 36, HIGH + 6, 3, 0, 14);
    });
  }

  function walkTo(f, m, x, y, v, dt) { var dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (d < 3) return true; v *= m.v; m.x += dx / d * v * dt; m.y += dy / d * v * dt; if (Math.abs(dx) > 2) m.dir = dx > 0 ? 1 : -1; m.step += v * dt * 0.2; m.track += v * dt; if (m.track > 7) { m.track = 0; dab(f, m.x + rnd(-1.5, 1.5), m.y, 2.6, 1.3, R() < 0.5 ? 'rgba(92,78,66,0.3)' : 'rgba(66,54,46,0.24)'); } return false; }
  function nearest(f, m, far, ok) { var b = null, bd = far, i, q, d; for (i = 0; i < f.men.length; i++) { q = f.men[i]; if (q === m || !ok(q)) continue; d = Math.abs(q.x - m.x); if (d > bd) continue; d = Math.hypot(d, q.y - m.y); if (d < bd) { bd = d; b = q; } } return b; }
  function live(f, m, dt, quiet) {
    if (m.st === 'gone!') return; var d = Math.hypot(m.x, m.y), k, foe, a, q = m.q; if (m.flash > 0) m.flash -= dt;
    switch (m.st) {
      case 'falls': m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= 0.9; m.vy *= 0.9; if (m.t > 0.5) { if (m.live) { m.st = 'crawl'; m.t = 0; m.long = rnd(9, 20); stain(f, m.x, m.y, 3); } else lay(f, m); } return;
      case 'fly': m.x += m.vx * dt; m.y += m.vy * dt; m.vz -= 300 * dt; m.z += m.vz * dt; m.a += m.spin * dt; if (m.z <= 0) { m.z = 0; puff(f, m.x, m.y, 1, 4, 0, 4); lay(f, m); } return;
      case 'crawl': if (m.by) return; a = Math.atan2(m.y, m.x) + (m.team ? 0 : Math.PI); if (m.team || d > 130) { m.x += Math.cos(a) * 3.4 * dt; m.y += Math.sin(a) * 3.4 * dt; } m.dir = Math.cos(a) > 0 ? 1 : -1; if (R() < dt * 2.2) dab(f, m.x, m.y, 2.6, 1.2, 'rgba(122,28,24,0.4)'); if (m.t > m.long) lay(f, m); return;
      case 'post':                                          // in the trench
        if (R() < dt * 0.04) { m.look = R(); } if (m.fear > 1.5) { m.duck = 1; } if (m.fear < 0.3) m.duck = 0; m.fire -= dt; if (m.fire <= 0 && !m.duck && f.truce <= 0) { m.fire = rnd(1.2, 3.2); foe = nearest(f, m, 330, function (q) { return q.team && !q.friend && q.st !== 'falls' && q.st !== 'fly' && q.st !== 'crawl'; }); if (foe) rifle(f, m, foe); else m.busy = false; } return;
      case 'idle': if (m.medic && f.t % 1 < dt * 2) { foe = nearest(f, m, 330, function (q) { return !q.team && q.st === 'crawl' && !q.by; }); if (foe) { m.st = 'fetch'; m.carry = foe; foe.by = m; return; } } if (m.t > m.v * 5) { m.t = 0; m.pose = R(); a = m.a + rnd(-0.35, 0.35); var k = rnd(118, 186); m.gx = Math.cos(a) * k; m.gy = Math.sin(a) * k; m.a = a; m.move = R() < 0.5; } if (m.move && walkTo(f, m, m.gx, m.gy, 26, dt)) m.move = false; return;
      case 'fetch': if (!m.carry) { m.st = 'back'; return; } if (walkTo(f, m, m.carry.x, m.carry.y, 66, dt) || Math.hypot(m.carry.x - m.x, m.carry.y - m.y) < 7) m.st = 'haul'; return;
      case 'haul': if (!m.carry) { m.st = 'back'; return; } a = Math.atan2(m.y, m.x); if (walkTo(f, m, Math.cos(a) * 128, Math.sin(a) * 128, 21, dt)) { m.carry.st = 'gone!'; m.carry.by = null; m.carry = null; m.st = 'idle'; m.a = a; f.saved = (f.saved || 0) + 1; return; } m.carry.x = m.x + (m.dir > 0 ? -9 : 9); m.carry.y = m.y + 0.5; m.carry.dir = m.dir; if (R() < dt * 5) dab(f, m.carry.x, m.carry.y, 3, 1.2, 'rgba(122,28,24,0.25)'); return;
      case 'back': a = Math.atan2(m.y, m.x); if (walkTo(f, m, Math.cos(a) * 150, Math.sin(a) * 150, 50, dt)) { m.st = 'idle'; m.a = a; } return;
      case 'meet': if (walkTo(f, m, m.gx, m.gy, m.team ? 24 : 22, dt)) { m.st = 'met'; m.t = 0; m.dir = m.face; } return;
      case 'take': if (walkTo(f, m, Math.cos(m.a) * m.home, Math.sin(m.a) * m.home, 40, dt)) m.st = 'post'; return;
      case 'met': return;
      case 'flee': a = Math.atan2(m.y, m.x); walkTo(f, m, Math.cos(a) * 1200, Math.sin(a) * 1200, 86, dt); if (d > 1000) m.st = 'gone!'; return;
    }
    // theirs: run from hole to hole, lie down when it is too much, and when the whistle blows, everybody
    if (m.st === 'cut') { if (m.t > m.long) { m.wire.on = false; m.st = 'run'; } return; }
    var gx = q.x + m.ox * q.tight, gy = q.y + m.oy * q.tight; if (f.charge > 0 && d < 520) { a = Math.atan2(m.y, m.x); gx = Math.cos(a) * 40; gy = Math.sin(a) * 40; }
    if (m.st === 'down') { m.fire -= dt; if (m.fire <= 0 && m.fear < 1.6) { m.fire = rnd(1.4, 3.6); foe = nearest(f, m, 330, function (q) { return !q.team && q.st !== 'falls' && q.st !== 'fly' && q.st !== 'crawl'; }); if (foe) rifle(f, m, foe); } if (((q.go && Math.hypot(gx - m.x, gy - m.y) > 22) || f.charge > 0) && m.fear < (f.charge > 0 ? 2.8 : 1) && m.t > 0.5) { m.st = 'run'; m.t = -R() * 0.5; } return; }
    if (m.fear > 2.2 + m.v && f.charge <= 0) { m.st = 'down'; m.t = 0; return; }
    if (d < WIRE + 12 && d > WIRE - 6) { a = Math.atan2(m.y, m.x); k = f.wires[Math.floor(((a / TAU) % 1 + 1) % 1 * 44)]; if (k && k.on) { m.st = 'cut'; m.wire = k; m.t = 0; m.long = rnd(1.2, 3.2); return; } }
    if (d < TRENCH + 26 && d > TRENCH - 20) { foe = nearest(f, m, 17, function (q) { return !q.team && q.st !== 'falls' && q.st !== 'fly'; }); if (foe) { m.dir = foe.x > m.x ? 1 : -1; if (m.t > 0.45) { m.t = 0; if (R() < 0.5) drop(f, foe, (foe.x - m.x) / 17, (foe.y - m.y) / 17, 1); else drop(f, m, (m.x - foe.x) / 17, (m.y - foe.y) / 17, 1); } return; } }
    if (d < WALL + 17) { m.dir = m.x < 0 ? 1 : -1; if (m.t > 0.8) { m.t = 0; m.hit = 0.25; var P = null, pd = 1e9; f.things.forEach(function (t) { if (t.kind !== 'plate' && t.kind !== 'skirt') return; k = Math.hypot(t.x - m.x, t.gy - m.y); if (k < pd && t.left > t.all * 0.25) { pd = k; P = t; } }); if (P) { scraps(f, Scrap.hit(P, P.x + rnd(-0.4, 0.4) * P.w, P.y - rnd(3, 16), 5, 12, -m.x / d, -0.2)); f.heard.push(['clang', m.x, m.y]); for (k = 0; k < 4; k++) bit(f, P.x, P.gy, 12, rnd(-60, 60), rnd(-30, 30), rnd(20, 90), 2, 0.9); } f.touch = (f.touch || 0) + 1; } return; }
    if (walkTo(f, m, gx, gy, 62, dt)) { m.st = 'down'; m.t = 0; }
  }
  function rifle(f, m, foe) { var a = Math.atan2(foe.y - m.y, foe.x - m.x) + (R() + R() - 1) * (m.team ? 0.09 : 0.06); m.dir = Math.cos(a) > 0 ? 1 : -1; m.busy = true; m.flash = 0.09; shot(f, m.x + Math.cos(a) * 9, m.y + Math.sin(a) * 9, m.st === 'down' ? 3 : 8, a, Math.hypot(foe.x - m.x, foe.y - m.y) + rnd(-10, 60), m.team, 1); if (R() < 0.5) f.heard.push(['rifle', m.x, m.y]); }

  /* ------------------------------------------------------------- the iron one */
  function sendTank(f, a) {
    if (f.tank) f.things.splice(f.things.indexOf(f.tank), 1); var x = Math.cos(a) * 640, y = Math.sin(a) * 640, s = x > 0 ? -1 : 1;
    f.tank = put(f, { x: x, y: y, w: 96, h: 44, nx: 24, ny: 12, stuff: 'armor', bend: function (u, v) { var q = s < 0 ? 1 - u : u, top, low; top = q < 0.1 ? 0.36 + q * 3.2 : q < 0.3 ? 0.68 + (q - 0.1) * 0.75 : q < 0.35 ? 0.83 + (q - 0.3) * 3 : q < 0.62 ? 0.98 : q < 0.67 ? 0.98 - (q - 0.62) * 2.6 : q < 0.86 ? 0.85 : 0.85 - (q - 0.86) * 2.2; low = q < 0.14 ? (0.14 - q) * 1.5 : q > 0.78 ? (q - 0.78) * 2.1 : 0; return [(u - 0.5) * 98, -46 * (top + (low - top) * v)]; }, tint: function (u, v) { return (v < 0.26 ? 0.55 : v > 0.78 ? -0.75 : 0) + (Math.floor(u * 24) % 6 === 0 ? -0.35 : 0); }, paint: function (c, t) {
      var i, p, q, roll = (f.tank.roll || 0) % 1; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); for (i = 0; i < 20; i++) [0.97, 0.8].forEach(function (v, n) { p = Scrap.spot(t, ((i + (n ? -roll : roll) * s + 1) / 20) % 1, v); q = Scrap.spot(t, ((i + (n ? -roll : roll) * s + 1) / 20) % 1, v - 0.07); if (p && q) { c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } }); c.stroke();
      c.fillStyle = INK; for (i = 0; i < 17; i++) [0.34, 0.7].forEach(function (v) { p = Scrap.spot(t, (i + 0.5) / 17, v); if (p) { c.beginPath(); c.arc(p[0], p[1], 0.7, 0, 7); c.fill(); } }); p = Scrap.spot(t, s > 0 ? 0.56 : 0.44, 0.52); if (p) { c.fillStyle = '#3a3c43'; c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.ellipse(p[0], p[1], 10, 6.5, 0, 0, 7); c.fill(); c.stroke(); c.lineWidth = 4.6; c.beginPath(); c.moveTo(p[0] + s * 6, p[1]); c.lineTo(p[0] + s * 24, p[1] - 1 + (f.tank.alive ? 0 : 6)); c.stroke(); c.strokeStyle = '#767b84'; c.lineWidth = 2; c.stroke(); } p = Scrap.spot(t, s > 0 ? 0.8 : 0.2, 0.3); if (p) { c.fillStyle = INK; c.fillRect(p[0] - 4, p[1] - 1, 8, 2.4); }
    } }, 'tank'); f.tank.alive = true; f.tank.wait = 2; f.tank.s = s; f.tank.roll = 0;
  }
  function tank(f, dt) {
    var T = f.tank; if (!T) return; var low = 0, all = 0, i, k = T.nx * (T.ny - 2); for (i = k; i < T.nx * T.ny; i++) { all++; if (T.on[i]) low++; } var bent = T.holes.length / 95 + (1 - T.left / T.all) * 3.4 + (T.sunk || 0);
    if (T.alive && (low < all * 0.42 || T.left < T.all * 0.6 || bent > 1.9)) { T.alive = false; f.heard.push(['boom', T.x, T.gy, 30]); f.booms.push({ x: T.x, y: T.gy, r: 34, t: 0 }); f.shake = 9; scraps(f, Scrap.hit(T, T.x, T.y - 16, 46, 38, 0, -1)); for (i = 0; i < 9; i++) puff(f, T.x + rnd(-24, 24), T.gy, rnd(10, 40), rnd(9, 18), 1, 30); for (i = 0; i < 4; i++) man(f, 1, T.x + rnd(-30, 30), T.gy + rnd(4, 16), 'flee', {}); f.fires.push({ x: T.x, y: T.gy + 1, z: 5, s: 1 }); }
    if (!T.alive) { if (R() < dt * 5) puff(f, T.x + rnd(-14, 14), T.gy - 1, 24, rnd(6, 12), 1, 34); return; }
    var d = Math.hypot(T.x, T.gy), v = d > 150 ? 15 : 0, x = T.x, y = T.gy; if (f.truce > 0 || f.war <= 0) v = 0; T.x -= x / d * v * dt; T.gy -= y / d * v * dt; T.y = T.gy * E; T.roll += v * dt / 4.6; T.dirty = true; if (v) { dab(f, T.x + rnd(-40, 40), T.gy + rnd(0, 2), 7, 2.4, 'rgba(60,48,41,0.5)'); dab(f, T.x + rnd(-40, 40), T.gy - 14, 7, 2, 'rgba(60,48,41,0.35)'); }
    f.wires.forEach(function (q) { if (q.on && Math.hypot(q.x - T.x, q.y - T.gy) < 44) q.on = false; }); f.trees.forEach(function (t) { if (Math.hypot(t.x - T.x, (t.y - T.gy) * 1.6) < 46) chop(f, t, 7, T.s, 40); }); f.things.forEach(function (t) { if (t !== T && t.kind === 'house' && Math.abs(t.x - T.x) < t.w / 2 + 40 && Math.abs(t.gy - T.gy) < 16) scraps(f, Scrap.hit(t, T.x + T.s * 44, t.y - 14, 9, 16, T.s, 0)); });
    T.wait -= dt; if (T.wait < 0 && f.truce <= 0) { T.wait = rnd(2.2, 3.6); var a = Math.atan2(-T.gy, -T.x) + rnd(-0.12, 0.12), r = d - rnd(96, 224); puff(f, T.x + T.s * 36, T.gy, 20, 8, 0, 14); f.heard.push(['cannon', T.x, T.gy]); f.streaks.push({ x: T.x + T.s * 30, y: T.gy, z: 20, x2: T.x + Math.cos(a) * r, y2: T.gy + Math.sin(a) * r, z2: 8, t: 0, big: 1 }); boom(f, T.x + Math.cos(a) * r, T.gy + Math.sin(a) * r, 13, 1); }
  }

  /* --------------------------------------------------------------- she wakes */
  function awake(f, dt) {
    f.waking -= dt; if (f.waking > 0) { f.slap = (f.slap || 0) - dt; if (f.wake > 0.7 && f.slap <= 0) { f.slap = 0.17; var m = null, i; if (f.aim) m = { x: f.aim.x + rnd(-20, 20), y: f.aim.y + rnd(-20, 20) }; else for (i = 0; i < 14 && !m; i++) { m = f.men[Math.floor(R() * f.men.length)]; if (m && (!m.team || m.st === 'fly')) m = null; } if (f.tank && f.tank.alive && R() < 0.2) m = { x: f.tank.x, y: f.tank.gy }; if (m) f.hands.push({ x: m.x, y: m.y * E, gy: m.y, t: 0, fall: 0.16, r: 34, power: 4, dread: true, hit: false }); } }
    else { f.waking = 0; f.men.forEach(function (m) { if (m.team && m.st !== 'fly' && m.st !== 'falls') { m.st = 'flee'; m.q = null; } }); f.squads.length = 0; }
  }
  function crush(f, h) { f.shake = 12; f.heard.push(['slap', h.x, h.gy]); crater(f, h.x, h.gy, 20); for (var i = 0; i < 26; i++) { var a = R() * TAU; bit(f, h.x, h.gy, 2, Math.cos(a) * rnd(20, 130), Math.sin(a) * rnd(20, 130), rnd(40, 170), R() < 0.6 ? 0 : 1, rnd(1, 2.6)); } f.men.forEach(function (m) { var d = Math.hypot(m.x - h.x, m.y - h.gy); if (m.team && d < 42) drop(f, m, (m.x - h.x) / (d + 1), (m.y - h.gy) / (d + 1), 14); }); f.things.forEach(function (t) { if ((t.kind === 'tank' || t.kind === 'house') && Math.abs(t.x - h.x) < t.w / 2 + 14 && Math.abs(t.gy - h.gy) < 26) { scraps(f, Scrap.hit(t, h.x, t.y - t.h * 0.7, 40, 34, 0, 1)); f.heard.push(['iron', h.x, h.gy]); } }); f.trees.forEach(function (t) { if (Math.hypot(t.x - h.x, t.y - h.gy) < 34) chop(f, t, 8, t.x - h.x, 40); }); }

  /* ------------------------------------------------------------- one quiet night */
  function meet(f) {
    f.truce = 1; f.squads.length = 0; f.men.forEach(function (m) { if (m.team && m.st !== 'fly' && m.st !== 'falls') m.st = 'flee'; }); var spots = [[-250, 150], [262, 118], [40, 296], [-190, -240], [230, -214]];
    spots.forEach(function (s, n) {
      if (n < 3) f.fires.push({ x: s[0], y: s[1], z: 0, s: 0.8, camp: 1 }); var i, mine = f.men.filter(function (m) { return !m.team && (m.st === 'post' || m.st === 'idle'); }).sort(function (a, b) { return Math.hypot(a.x - s[0], a.y - s[1]) - Math.hypot(b.x - s[0], b.y - s[1]); }).slice(0, 7), a = Math.atan2(s[1], s[0]);
      for (i = 0; i < 7; i++) { var k = i < 4, x = s[0] + (k ? (i - 1.5) * 15 + (i % 2) * 3 : rnd(-60, 60)), y = s[1] + (k ? 16 + (i % 2) * 7 : rnd(-34, -18)), him = man(f, 1, Math.cos(a) * 760 + rnd(-60, 60), Math.sin(a) * 760 + rnd(-60, 60), 'meet', { friend: 1, gx: x + 6, gy: y, face: -1, pose: k ? 'sit' : ['offer', 'stand', 'wave'][i % 3], lamp: i % 4 === 0 }), m = mine[i]; if (m) { m.st = 'meet'; m.gx = x - 6; m.gy = y; m.face = 1; m.pose = k ? 'sit' : ['offer', 'offer', 'stand'][i % 3]; m.was = 1; } }
    });
  }
  // new ones come up out of her machine and take the empty places
  function refill(f, n) { n = Math.min(n, 150 - f.men.filter(function (m) { return !m.team; }).length); for (var i = 0; i < 112 && n > 0; i++) { var a = ((i * 37 % 112) + 0.5) / 112 * TAU; if (f.men.some(function (m) { return !m.team && m.home && Math.abs(turn(m.a - a)) < 0.022; })) continue; man(f, 0, Math.cos(a) * 80, Math.sin(a) * 80, 'take', { a: a, home: zig(a) }); n--; } var idle = f.men.filter(function (m) { return !m.team && !m.home; }).length; for (i = idle; i < 20; i++) { a = R() * TAU; man(f, 0, Math.cos(a) * 84, Math.sin(a) * 84, 'back', { a: a, medic: i % 2 }); } }
  function part(f) { f.truce = 0; f.fires = f.fires.filter(function (q) { return !q.camp; }); f.men.forEach(function (m) { if (m.friend) { m.st = 'flee'; m.friend = 0; } else if (m.st === 'meet' || m.st === 'met') { m.st = 'back'; } }); }

  root.Field = { make: make, step: step, squad: squad, boom: boom, sendTank: sendTank, meet: meet, part: part, refill: refill, puff: puff, turn: turn, E: E, HIGH: HIGH, DECK: DECK, TRENCH: TRENCH, WIRE: WIRE, GW: GW, GH: GH, zig: zig, man: man };
})(window);
