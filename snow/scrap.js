/*
  Scrap: things that really break. Nothing in here has a health number.
  A thing is a sheet of small patches held together at the corners. A hit pushes the corners near it, for good.
  When a patch is stretched too far it tears off and becomes a loose piece. What holds nothing up any more falls down.
  Materials differ only in how far they give before they tear:
    iron bends a lot, brick and stone do not bend at all, wood splinters, sacks sag.
*/
(function (root) {
  'use strict';
  var INK = '#17151a', doc = root.document;
  var STUFF = {
    iron: { give: 1, tear: 1.35, soak: 0.42, fold: 1, tones: ['#2e3036', '#565a62', '#8b9098', '#c3c7cc'], line: 1.3, spark: 1 },
    armor: { give: 1, tear: 0.85, soak: 2.7, fold: 0.42, slow: 0.45, tones: ['#2b2c30', '#54565a', '#83868a', '#b9bbbb'], line: 1.4, spark: 1 },
    brick: { give: 0.05, tear: 0.17, soak: 1.7, rough: 0.34, tones: ['#4b3a35', '#7d5a4d', '#a37a68', '#c9a793'], line: 0.8, heavy: 1 },
    stone: { give: 0.05, tear: 0.2, soak: 2.6, rough: 0.4, tones: ['#4f4f52', '#86868a', '#b3b3b4', '#d9d8d5'], line: 0.9, heavy: 1 },
    wood: { give: 0.22, tear: 0.24, soak: 1, rough: 0.16, tones: ['#33261f', '#5c4636', '#86694f', '#b2947a'], line: 0.9 },
    sack: { give: 0.75, tear: 0.95, soak: 1.2, fold: 0.6, tones: ['#4b4539', '#7f765f', '#a89d80', '#cdc4a9'], line: 1 }
  };
  // o: { x, y feet, w, h, nx, ny, stuff, shape(u,v) -> false for holes, tint(u,v) -> -1..1, paint(c, thing) drawn on top, lean }
  function make(o) {
    var k; var nx = o.nx, ny = o.ny, n = (nx + 1) * (ny + 1), t = { x: o.x, y: o.y, w: o.w, h: o.h, nx: nx, ny: ny, m: STUFF[o.stuff], stuff: o.stuff, bx: new Float32Array(n), by: new Float32Array(n), px: new Float32Array(n), py: new Float32Array(n), on: new Uint8Array(nx * ny), dark: new Float32Array(nx * ny), hot: new Float32Array(nx * ny), tired: new Float32Array(nx * ny), luck: new Float32Array(nx * ny), nudge: new Float32Array(n * 2), holes: [], left: 0, all: 0, dirty: true, canvas: null, o: o, vx: 0, sink: 0, fell: false }, i, j;
    for (k = 0; k < nx * ny; k++) t.luck[k] = 0.6 + Math.random() * 0.8; for (k = 0; k < n * 2; k++) t.nudge[k] = (Math.random() - 0.5) * 2;
    for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) { k = j * (nx + 1) + i; var u = i / nx, v = j / ny, q = o.bend ? o.bend(u, v) : [(u - 0.5) * o.w, (v - 1) * o.h]; if (t.m.rough && !o.neat) { var g = t.m.rough; if (i > 0 && i < nx) q[0] += (Math.random() - 0.5) * g * o.w / nx * 1.6; if (j > 0 && j < ny) q[1] += (Math.random() - 0.5) * g * o.h / ny * 1.6; } t.bx[k] = t.px[k] = q[0]; t.by[k] = t.py[k] = q[1]; }
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) if (!o.shape || o.shape((i + 0.5) / nx, (j + 0.5) / ny)) { t.on[j * nx + i] = 1; t.all++; } t.left = t.all; t.X0 = t.Y0 = 1e9; t.X1 = t.Y1 = -1e9; for (k = 0; k < n; k++) { t.X0 = Math.min(t.X0, t.px[k]); t.X1 = Math.max(t.X1, t.px[k]); t.Y0 = Math.min(t.Y0, t.py[k]); t.Y1 = Math.max(t.Y1, t.py[k]); } return t;
  }
  // how much a patch is pulled out of its first shape, 0 = as new
  function strain(t, i, j) {
    var a = j * (t.nx + 1) + i, b = a + 1, c = a + t.nx + 2, d = a + t.nx + 1, P = t.px, Q = t.py, R = t.bx, S = t.by; function side(p, q) { var l = Math.hypot(R[p] - R[q], S[p] - S[q]) + 0.01; return Math.abs(Math.hypot(P[p] - P[q], Q[p] - Q[q]) / l - 1); } return Math.max(side(a, b), side(b, c), side(c, d), side(d, a), side(a, c) * 0.8, side(b, d) * 0.8);
  }
  // Something hits it at x,y (world). force 1 = one bullet, 40 = a shell. dx,dy: where it was going. Gives back loose pieces.
  function hit(t, x, y, force, r, dx, dy) {
    var m = t.m, X = x - t.x, Y = y - t.y, out = [], i, j, k, nx = t.nx, ny = t.ny, push = Math.min(r * 0.62, force / m.soak * (force < 6 ? 0.8 : 0.5)); t.dirty = true; t.hitAt = 1;
    for (k = 0; k < t.px.length; k++) { var ex = t.px[k] - X, ey = t.py[k] - Y, d = Math.sqrt(ex * ex + ey * ey), f = 1 - d / r; if (f <= 0) continue; f = f * f * push * m.give; var foot = k >= (nx + 1) * ny ? 0.12 : 1, l = d + 2; t.px[k] += (dx * 0.45 - ex / l * 0.35 - t.px[k] / t.w * 0.7 + t.nudge[k * 2] * 0.9) * f * foot; t.py[k] += (dy * 0.4 + 0.3 - ey / l * 0.3 + t.nudge[k * 2 + 1] * 0.9) * f * foot; }
    if (m.fold && (t.sunk = t.sunk || 0) < 0.62) { var g = Math.min(0.5, force * 0.011 * m.fold * 70 / (t.w + 20)); g = Math.min(g, 0.62 - t.sunk); t.sunk += g * 0.5; for (k = 0; k < t.px.length; k++) { var up = Math.min(1, -t.py[k] / t.h); if (up <= 0) continue; ex = Math.max(0, 1 - Math.abs(t.px[k] - X) / (t.w * 0.75)); t.px[k] += dx * g * up * up * t.h * 0.3 * (0.4 + ex); t.py[k] += g * up * t.h * 0.42 * ex * ex * (0.75 + 0.5 * Math.random()); } }
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      k = j * nx + i; if (!t.on[k]) continue; var a = j * (nx + 1) + i, cx = (t.px[a] + t.px[a + nx + 2]) / 2, cy = (t.py[a] + t.py[a + nx + 2]) / 2, dd = Math.hypot(cx - X, cy - Y); if (dd > r * 1.1) continue; var near = Math.max(0, 1 - dd / r);
      t.dark[k] = Math.min(m.slow ? 0.72 : 1, t.dark[k] + near * force * 0.05 * (m.slow || 1) / m.soak); if (m.spark) t.hot[k] = Math.min(1, t.hot[k] + near * force * 0.05);
      t.tired[k] += near * Math.min(9, force) * 0.075 / m.soak; var crack = m.give < 0.3 ? t.dark[k] * 0.9 * near * (0.6 + Math.random() * 0.8) : (strain(t, i, j) * (0.4 + 0.6 * near * Math.min(1, force / 3)) + t.tired[k] * 0.6) / t.luck[k]; if (crack > m.tear) out.push(tear(t, i, j, dx, dy, force));
    }
    if (force < 6 && t.holes.length < 95) { var bk = -1, bd = 1e9; for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { if (!t.on[j * nx + i]) continue; a = j * (nx + 1) + i; dd = Math.hypot((t.px[a] + t.px[a + nx + 2]) / 2 - X, (t.py[a] + t.py[a + nx + 2]) / 2 - Y); if (dd < bd) { bd = dd; bk = j * nx + i; } } if (bk >= 0) t.holes.push({ k: bk, u: 0.2 + Math.random() * 0.6, v: 0.2 + Math.random() * 0.6, s: 0.7 + Math.random() * 0.8 }); }
    if (m.heavy) settle(t, out); else if (out.length) loose(t, out, dx); return out;
  }
  // whatever is no longer joined to the ground comes off
  function loose(t, out, dx) { var nx = t.nx, ny = t.ny, seen = new Uint8Array(nx * ny), L = [], k, i, j; for (i = 0; i < nx; i++) if (t.on[(ny - 1) * nx + i]) { L.push((ny - 1) * nx + i); seen[(ny - 1) * nx + i] = 1; } while (L.length) { k = L.pop(); i = k % nx; j = (k - i) / nx; [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].forEach(function (q) { var n = q[1] * nx + q[0]; if (q[0] < 0 || q[1] < 0 || q[0] >= nx || q[1] >= ny || seen[n] || !t.on[n]) return; seen[n] = 1; L.push(n); }); } for (k = 0; k < nx * ny; k++) if (t.on[k] && !seen[k]) out.push(tear(t, k % nx, Math.floor(k / nx), dx * 0.4, 0, 3)); }
  function tear(t, i, j, dx, dy, force) {
    var k = j * t.nx + i, a = j * (t.nx + 1) + i, L = [a, a + 1, a + t.nx + 2, a + t.nx + 1], cx = 0, cy = 0, pts; t.on[k] = 0; t.left--; t.dirty = true; L.forEach(function (q) { cx += t.px[q] / 4; cy += t.py[q] / 4; }); pts = L.map(function (q) { return [(t.px[q] - cx) * (0.8 + Math.random() * 0.4), (t.py[q] - cy) * (0.8 + Math.random() * 0.4)]; }); var v = Math.min(1, force / 20);
    return { x: t.x + cx, y: t.y + Math.max(cy, -2) + 0, z: Math.max(0, -cy), ground: t.y + (Math.random() - 0.3) * 10, vx: dx * (20 + v * 90 * Math.random()) + (Math.random() - 0.5) * (30 + v * 90), vy: dy * 26 * v + (Math.random() - 0.4) * 24, vz: 20 + Math.random() * (40 + v * 130), a: 0, spin: (Math.random() - 0.5) * 16, pts: pts, col: t.m.tones[1 + Math.floor(Math.random() * 2)], hot: t.m.spark ? t.hot[k] : 0, stuff: t.stuff };
  }
  // stone on nothing comes down
  function settle(t, out) { var i, j, k, again = true, turns = 0; while (again && turns++ < 6) { again = false; for (j = t.ny - 2; j >= 0; j--) for (i = 0; i < t.nx; i++) { k = j * t.nx + i; if (!t.on[k]) continue; var under = t.on[k + t.nx] + (i > 0 ? t.on[k + t.nx - 1] * 0.5 : 0) + (i < t.nx - 1 ? t.on[k + t.nx + 1] * 0.5 : 0); if (under < 0.6) { out.push(tear(t, i, j, 0, 0.1, 2)); again = true; } } } }

  function shade(t, i, j) {                               // a bent patch catches the light differently
    var a = j * (t.nx + 1) + i, P = t.px, Q = t.py, ux = P[a + 1] - P[a], uy = Q[a + 1] - Q[a], vx = P[a + t.nx + 1] - P[a], vy = Q[a + t.nx + 1] - Q[a], R = t.bx, S = t.by, k = 1.45 + (t.o.tint ? t.o.tint((i + 0.5) / t.nx, (j + 0.5) / t.ny) : 0);
    k += (uy - (S[a + 1] - S[a])) * -0.13 * 14 / (t.w / t.nx + 4) + (vx - (R[a + t.nx + 1] - R[a])) * 0.12 * 14 / (t.h / t.ny + 4); var big = Math.abs(ux * vy - uy * vx) / (t.w / t.nx * t.h / t.ny + 0.01); k += (big - 1) * 0.7; k -= t.dark[j * t.nx + i] * (t.m.give < 0.3 ? 0.4 : 1.1); return Math.max(0, Math.min(3, k));
  }
  function mix(a, b, k) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = function (s) { var x = p >> s & 255, y = q >> s & 255; return Math.round(x + (y - x) * k); }; return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')'; }
  function tone(m, k) { var i = Math.min(2, Math.floor(k)); return mix(m.tones[i], m.tones[i + 1], k - i); }
  function redraw(t, px) {
    var pad = Math.min(34, 10 + t.h * 0.7), W = t.X1 - t.X0 + pad * 2, H = t.Y1 - t.Y0 + pad * 2, k = t.canvas || (t.canvas = doc.createElement('canvas')); if (k.width !== Math.ceil(W * px)) { k.width = Math.ceil(W * px); k.height = Math.ceil(H * px); } var c = k.getContext('2d'), i, j, q; c.setTransform(px, 0, 0, px, 0, 0); c.clearRect(0, 0, W, H); c.translate(pad - t.X0, pad - t.Y0); c.lineJoin = c.lineCap = 'round'; t.pad = pad; t.dirty = false; t.at = px;
    var nx = t.nx, P = t.px, Q = t.py; function path(i, j) { var a = j * (nx + 1) + i; c.beginPath(); c.moveTo(P[a], Q[a]); c.lineTo(P[a + 1], Q[a + 1]); c.lineTo(P[a + nx + 2], Q[a + nx + 2]); c.lineTo(P[a + nx + 1], Q[a + nx + 1]); c.closePath(); }
    c.strokeStyle = INK; c.lineWidth = 3.2; for (j = 0; j < t.ny; j++) for (i = 0; i < nx; i++) if (t.on[j * nx + i]) { path(i, j); c.stroke(); }
    for (j = 0; j < t.ny; j++) for (i = 0; i < nx; i++) { q = j * nx + i; if (!t.on[q]) continue; path(i, j); c.fillStyle = c.strokeStyle = tone(t.m, shade(t, i, j)); c.lineWidth = 0.5; c.fill(); c.stroke(); }
    // ink: scratches where it is dark or folded, and an edge along every hole
    c.strokeStyle = INK; for (j = 0; j < t.ny; j++) for (i = 0; i < nx; i++) {
      q = j * nx + i; if (!t.on[q]) continue; var a = j * (nx + 1) + i, k2 = shade(t, i, j), st = strain(t, i, j); c.lineWidth = 0.55; c.globalAlpha = Math.min(0.9, 0.25 + (1.4 - k2) * 0.5 + st); var lines = k2 < 0.5 ? 3 : k2 < 1.15 ? 2 : st > 0.16 ? 1 : 0; c.beginPath(); for (var s = 1; s <= lines; s++) { var f = s / (lines + 1); c.moveTo(P[a] + (P[a + 1] - P[a]) * f, Q[a] + (Q[a + 1] - Q[a]) * f); c.lineTo(P[a + nx + 1] + (P[a + nx + 2] - P[a + nx + 1]) * (f - 0.18), Q[a + nx + 1] + (Q[a + nx + 2] - Q[a + nx + 1]) * f); } c.stroke();
      c.globalAlpha = 1; c.lineWidth = t.m.line; c.beginPath(); if (j > 0 && !t.on[q - nx]) { c.moveTo(P[a], Q[a]); c.lineTo(P[a + 1], Q[a + 1]); } if (j < t.ny - 1 && !t.on[q + nx]) { c.moveTo(P[a + nx + 1], Q[a + nx + 1]); c.lineTo(P[a + nx + 2], Q[a + nx + 2]); } if (i > 0 && !t.on[q - 1]) { c.moveTo(P[a], Q[a]); c.lineTo(P[a + nx + 1], Q[a + nx + 1]); } if (i < nx - 1 && !t.on[q + 1]) { c.moveTo(P[a + 1], Q[a + 1]); c.lineTo(P[a + nx + 2], Q[a + nx + 2]); } c.stroke();
    }
    if (t.o.paint) t.o.paint(c, t);
    t.holes.forEach(function (h) { if (!t.on[h.k]) return; var A = Math.floor(h.k / nx) * (nx + 1) + h.k % nx, hx = P[A] + (P[A + 1] - P[A]) * h.u + (P[A + nx + 1] - P[A]) * h.v, hy = Q[A] + (Q[A + 1] - Q[A]) * h.u + (Q[A + nx + 1] - Q[A]) * h.v; c.fillStyle = '#0c0b0e'; c.beginPath(); c.ellipse(hx, hy, h.s, h.s * 0.85, 0, 0, 7); c.fill(); if (t.m.spark) { c.strokeStyle = '#e9ecef'; c.lineWidth = 0.5; c.beginPath(); c.arc(hx, hy, h.s + 0.5, 0.3, 2.4); c.stroke(); } });
  }
  function owner(t, X, Y) { var i = Math.floor((X / t.w + 0.5) * t.nx), j = Math.floor((Y / t.h + 1) * t.ny); return i < 0 || j < 0 || i >= t.nx || j >= t.ny || !t.on[j * t.nx + i] ? -1 : j * t.nx + i; }
  // is there still something at this spot (world)
  function solid(t, x, y) { if (t.o.bend) { for (var k = 0; k < t.on.length; k++) { if (!t.on[k]) continue; var a = Math.floor(k / t.nx) * (t.nx + 1) + k % t.nx; if (Math.hypot(t.x + (t.px[a] + t.px[a + t.nx + 2]) / 2 - x, t.y + (t.py[a] + t.py[a + t.nx + 2]) / 2 - y) < 7) return true; } return false; } return owner(t, x - t.x, y - t.y) >= 0; }
  // a point that was painted on the sheet, where it is now. used for rivets, windows, wheels
  function spot(t, u, v) { var i = Math.min(t.nx - 1, Math.floor(u * t.nx)), j = Math.min(t.ny - 1, Math.floor(v * t.ny)), f = u * t.nx - i, g = v * t.ny - j, a = j * (t.nx + 1) + i, n = t.nx + 1; if (!t.on[j * t.nx + i]) return null; return [(t.px[a] * (1 - f) + t.px[a + 1] * f) * (1 - g) + (t.px[a + n] * (1 - f) + t.px[a + n + 1] * f) * g, (t.py[a] * (1 - f) + t.py[a + 1] * f) * (1 - g) + (t.py[a + n] * (1 - f) + t.py[a + n + 1] * f) * g]; }
  function draw(c, t, px) { if (t.dirty || !t.canvas || t.at !== px) redraw(t, px); c.drawImage(t.canvas, t.x + t.X0 - t.pad, t.y + t.Y0 - t.pad, t.canvas.width / px, t.canvas.height / px); }
  function cool(t, dt) { for (var k = 0, any = false; k < t.hot.length; k++) if (t.hot[k] > 0) { t.hot[k] = Math.max(0, t.hot[k] - dt * 0.5); any = true; } return any; }
  root.Scrap = { make: make, hit: hit, draw: draw, solid: solid, spot: spot, cool: cool, strain: strain, STUFF: STUFF };
})(window);
