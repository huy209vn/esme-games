/*
  Come Home: the crowd. Thousands of little guys, five sizes, the dead, the pillars, and her health.
  This file only knows bodies. mind.js decides what the other side wants, arms.js is what she can do.
  Units: everything is in "page" units. She sits at 0,0. A little guy is 9 tall. Her dress is a circle of 92.
*/
(function (root) {
  'use strict';
  var MAX = 5200, DEAD = 5200, CELL = 14, SIZE = 1500, N = Math.ceil(SIZE * 2 / CELL), CORE = 92, HALO = 168, VEIL = 2, THICK = 0.015;
  //        nothing  little  shield  beast  walker  titan
  var TALL = [0, 9, 17, 30, 56, 108], HP = [0, 1, 9, 46, 260, 1500], FAST = [0, 34, 24, 40, 17, 9], REACH = [0, 5, 8, 14, 26, 46], HIT = [0, 0.5, 2, 6, 22, 70], WIDE = [0, 2.6, 5, 9, 16, 30], MASS = [0, 1, 4, 14, 60, 260], BITE = [0, 0.012, 0.03, 0.08, 0.3, 1.4];
  var LISTS = ['x', 'y', 'vx', 'vy', 'hp', 'team', 'size', 'run', 'cool', 'mob', 'hurt', 'ox', 'oy'];

  function make(o) {
    o = o || {}; var random = o.random || Math.random, w = {
      t: 0, random: random, state: 'play', her: 100, left: o.souls || 9000, souls: o.souls || 9000, children: 620, level: o.level === undefined ? 1 : o.level,
      n: 0, x: new Float32Array(MAX), y: new Float32Array(MAX), vx: new Float32Array(MAX), vy: new Float32Array(MAX), hp: new Float32Array(MAX), team: new Uint8Array(MAX), size: new Uint8Array(MAX), run: new Float32Array(MAX), cool: new Float32Array(MAX), mob: new Int16Array(MAX), hurt: new Float32Array(MAX), ox: new Float32Array(MAX), oy: new Float32Array(MAX),
      dn: 0, dx: new Float32Array(DEAD), dy: new Float32Array(DEAD), ds: new Uint8Array(DEAD), dt: new Uint8Array(DEAD), da: new Float32Array(DEAD), dl: new Float32Array(DEAD),
      pile: new Float32Array(N * N), head: new Int32Array(N * N), link: new Int32Array(MAX), stone: new Uint8Array(N * N), pillars: [],
      mobs: [], bits: [], blasts: [], heard: [], fear: new Float32Array(12), ours: 0, theirs: 0, kills: 0, lost: 0, home: 0, shake: 0, touch: 0
    };
    var want = 6 + Math.floor(random() * 4), tries = 0;    // broken marble. it stops feet and bullets
    while (w.pillars.length < want && tries++ < 200) { var a = random() * 6.283, d = 255 + random() * 230, r = 13 + random() * 17, x = Math.cos(a) * d, y = Math.sin(a) * d; if (w.pillars.every(function (p) { return Math.hypot(p.x - x, p.y - y) > 95; })) pillar(w, x, y, r); }
    if (root.Arms) root.Arms.make(w); if (root.Mind) root.Mind.make(w); return w;
  }
  function pillar(w, x, y, r) { w.pillars.push({ x: x, y: y, r: r, hp: 260 + r * 10, kind: Math.floor(w.random() * 3) }); stones(w); }
  function stones(w) { w.stone.fill(0); w.pillars.forEach(function (p) { var c = Math.ceil(p.r / CELL) + 1, k = cellOf(p.x, p.y); if (k < 0) return; for (var j = -c; j <= c; j++) for (var i = -c; i <= c; i++) { var q = k + j * N + i; if (q >= 0 && q < N * N && Math.hypot((q % N + 0.5) * CELL - SIZE - p.x, (Math.floor(q / N) + 0.5) * CELL - SIZE - p.y) < p.r + 3) w.stone[q] = 1; } }); }
  function breakPillar(w, p) { var i = w.pillars.indexOf(p); if (i < 0) return; w.pillars.splice(i, 1); stones(w); for (var k = 0; k < 26; k++) w.bits.push({ x: p.x, y: p.y, vx: (w.random() - 0.5) * 190, vy: (w.random() - 0.5) * 190, l: 0.5 + w.random() * 0.5, t: 2, r: 1.5 + w.random() * 3 }); w.heard.push({ type: 'stone', x: p.x, y: p.y, size: p.r }); w.shake = Math.max(w.shake, 8); }
  function cellOf(x, y) { var i = (x + SIZE) / CELL | 0, j = (y + SIZE) / CELL | 0; return x < -SIZE || y < -SIZE || i >= N || j >= N ? -1 : j * N + i; }
  function add(w, team, size, x, y, mob) {
    if (w.n >= MAX) return -1; var i = w.n++; w.x[i] = x; w.y[i] = y; w.vx[i] = w.vy[i] = 0; w.hp[i] = HP[size]; w.team[i] = team; w.size[i] = size; w.run[i] = w.random() * 6; w.cool[i] = w.random(); w.mob[i] = mob; w.hurt[i] = 0; w.ox[i] = w.oy[i] = 0; return i;
  }
  function drop(w, i) { var l = --w.n; if (i !== l) for (var k = 0; k < LISTS.length; k++) w[LISTS[k]][i] = w[LISTS[k]][l]; }
  function body(w, x, y, size, team, a) {
    var c = cellOf(x, y), k; if (w.dn < DEAD) k = w.dn++; else { k = Math.floor(w.random() * DEAD); for (var z = 0; z < 12 && w.dl[k] > 0; z++) k = (k + 1) % DEAD; }
    if (w.dl[k] > 0) { var o = cellOf(w.dx[k], w.dy[k]); if (o >= 0) w.pile[o] = Math.max(0, w.pile[o] - MASS[w.ds[k]]); }
    w.dx[k] = x; w.dy[k] = y; w.ds[k] = size; w.dt[k] = team; w.da[k] = a; w.dl[k] = 1; if (c >= 0) w.pile[c] += MASS[size];
  }
  // why: 0 killed (leaves a body), 2 taken home by her (no body)
  function kill(w, i, why) {
    if (w.hp[i] <= -900) return; var s = w.size[i], x = w.x[i], y = w.y[i], tm = w.team[i], m = w.mobs[w.mob[i]];
    if (tm) { w.kills++; if (m) { m.dead += MASS[s]; } if (why !== 2) w.fear[Math.floor((Math.atan2(y, x) / 6.2832 + 1) * 12) % 12] += MASS[s]; } else w.lost++;
    if (why !== 2) { body(w, x, y, s, tm, w.random() * 6.28); if (s > 1 || w.bits.length < 260) for (var k = 0, n = s === 1 ? 2 : 4 + s * 4; k < n; k++) w.bits.push({ x: x, y: y, vx: (w.random() - 0.5) * 60 * Math.sqrt(s), vy: (w.random() - 0.5) * 60 * Math.sqrt(s), l: 0.3 + w.random() * 0.35, t: tm, r: 0.8 + w.random() * s * 0.6 }); }
    if (s > 3) { w.shake = Math.max(w.shake, s === 5 ? 16 : 6); w.heard.push({ type: 'fall', x: x, y: y, size: s, team: tm }); }
    w.hp[i] = -999;
  }
  function harm(w, i, dmg, px, py) { w.hp[i] -= dmg; w.hurt[i] = 0.12; w.vx[i] += px / w.size[i]; w.vy[i] += py / w.size[i]; if (w.hp[i] <= 0) kill(w, i, 0); }
  // fn(i, distance) for everyone alive within r of a point
  function near(w, x, y, r, fn) { var c = Math.ceil((r + 32) / CELL), k = cellOf(x, y); if (k < 0) return; var cx = k % N, cy = Math.floor(k / N); for (var j = Math.max(0, cy - c); j <= Math.min(N - 1, cy + c); j++) for (var i = Math.max(0, cx - c); i <= Math.min(N - 1, cx + c); i++) { var q = w.head[j * N + i]; while (q >= 0) { var nx = w.link[q]; if (w.hp[q] > 0) { var d = Math.hypot(w.x[q] - x, w.y[q] - y); if (d < r + WIDE[w.size[q]] * 0.6) fn(q, d); } q = nx; } } }
  function blast(w, x, y, r, dmg, all) { w.blasts.push({ x: x, y: y, r: r, t: 0 }); w.shake = Math.max(w.shake, r / 9); w.heard.push({ type: 'boom', x: x, y: y, size: r }); near(w, x, y, r, function (i, d) { if (all || w.team[i]) harm(w, i, dmg * (1.2 - d / r), (w.x[i] - x) / (d + 1) * 160, (w.y[i] - y) / (d + 1) * 160); }); w.pillars.slice().forEach(function (p) { if (Math.hypot(p.x - x, p.y - y) < r + p.r) { p.hp -= dmg * 2; if (p.hp <= 0) breakPillar(w, p); } }); }
  // One bullet: walks its line until it meets a body, a pillar or a tall enough pile. Gives back how far it got.
  function ray(w, x, y, a, dmg, reach) {
    var c = Math.cos(a), s = Math.sin(a), d = 10; for (; d < reach; d += 7) {
      var px = x + c * d, py = y + s * d, k = cellOf(px, py); if (k < N + 1 || k > N * N - N - 2) break; if (w.stone[k]) { if (w.random() < 0.15) w.bits.push({ x: px, y: py, vx: -c * 30, vy: -s * 30, l: 0.25, t: 2, r: 0.9 }); return d; } var p = w.pile[k];
      if (p > VEIL && d > 26 && w.random() < Math.min(0.42, (p - VEIL) * THICK)) { w.pile[k] = p - 0.05; if (w.random() < 0.3) w.bits.push({ x: px, y: py, vx: -c * 20, vy: -s * 20 - 10, l: 0.2, t: 1, r: 0.9 }); return d; }
      for (var j = -1; j < 2; j++) for (var i = -1; i < 2; i++) { var q = w.head[k + j * N + i]; while (q >= 0) { if (w.team[q] && w.hp[q] > 0) { var dx = w.x[q] - px, dy = w.y[q] - py, r = WIDE[w.size[q]] + 2.2; if (dx * dx + dy * dy < r * r) { harm(w, q, dmg, c * 9, s * 9); return d; } } q = w.link[q]; } }
    } return d;
  }
  function turn(d) { while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return d; }

  function step(w, dt) {
    var i, n, k, r = w.random; w.t += dt; w.ours = w.theirs = 0; w.touch = Math.max(0, w.touch - dt * 1.5);
    w.head.fill(-1); for (i = 0; i < w.n; i++) { if (w.team[i]) w.theirs++; else w.ours++; k = cellOf(w.x[i], w.y[i]); if (k < N + 1 || k >= N * N - N - 1) { w.link[i] = -1; continue; } w.link[i] = w.head[k]; w.head[k] = i; }
    if (w.state === 'play' && root.Mind) root.Mind.step(w, dt);
    if (w.ours < w.children) for (k = 0; k < 5; k++) { var o = r() * 6.28; add(w, 0, r() < 0.9 ? 1 : r() < 0.75 ? 2 : r() < 0.93 ? 3 : 4, Math.cos(o) * (CORE + 8), Math.sin(o) * (CORE + 8), -1); }
    for (i = 0; i < w.n; i++) {
      if (w.hp[i] <= 0) continue; var s = w.size[i], x = w.x[i], y = w.y[i], d = Math.hypot(x, y) || 1, tm = w.team[i], gx, gy, m, sp = FAST[s] * (tm ? 1 : 0.8); w.hurt[i] = Math.max(0, w.hurt[i] - dt); w.cool[i] -= dt;
      if (tm) {                                           // what a mob can want: see mind.js
        gx = -x / d; gy = -y / d; m = w.mobs[w.mob[i]];
        if (m) {
          sp *= m.pace;
          if (m.goal === 'point' || m.goal === 'hold') { gx = m.gx + w.ox[i] - x; gy = m.gy + w.oy[i] - y; k = Math.hypot(gx, gy) + 0.01; var slow = Math.min(1, k / 24); gx = gx / k * slow; gy = gy / k * slow; }
          else if (m.goal === 'orbit') { k = Math.max(-1, Math.min(1, (m.r + w.ox[i] * 0.5 - d) / 40)); gx = -y / d * m.dir + x / d * k; gy = x / d * m.dir + y / d * k; }
          else if (m.goal === 'flee') { gx = -gx; gy = -gy; }
          else if (m.goal === 'behind' && s < 3 && m.lead >= 0) { gx = m.lx + x / d * 0 + w.ox[i] * 0.6 - x; gy = m.ly + w.oy[i] * 0.6 - y; k = Math.hypot(gx, gy) + 0.01; gx /= k; gy /= k; sp = Math.min(sp, FAST[4] * 1.5); }
        }
      } else { var h = 205 + (i % 7) * 12 + s * 10; k = (h - d) / 40; k = k > 1 ? 1 : k < -1 ? -1 : k; gx = x / d * k - y / d * 0.25 * ((i & 1) * 2 - 1); gy = y / d * k + x / d * 0.25 * ((i & 1) * 2 - 1); }
      var c = cellOf(x, y), foe = -1, fd = 1e9, px = 0, py = 0, span = s > 3 ? 3 : s > 2 ? 2 : 1; if (c > N * span + span && c < N * N - N * span - span) for (var v = -span; v <= span; v++) for (var u = -span; u <= span; u++) { n = w.head[c + v * N + u]; var lim = 0; while (n >= 0 && lim < 5) { lim++; if (n !== i && w.hp[n] > 0) { var ex = x - w.x[n], ey = y - w.y[n], e = ex * ex + ey * ey; if (w.team[n] === tm) { var gap = (WIDE[s] + WIDE[w.size[n]]) * 1.05; if (e < gap * gap && w.size[n] >= s) { e = Math.sqrt(e) + 0.01; px += ex / e * (gap - e); py += ey / e * (gap - e); } } else { e = Math.sqrt(e) - WIDE[w.size[n]]; if (e < fd) { fd = e; foe = n; } } } n = w.link[n]; } }
      if (c >= 0 && s < 4 && w.pile[c] > 8) sp *= 0.6;
      if (foe >= 0 && fd < REACH[s] + 3) { gx *= 0.12; gy *= 0.12; if (w.cool[i] <= 0) { w.cool[i] = 0.55 + r() * 0.5; if (s > 3) { var hx = w.x[foe], hy = w.y[foe]; for (var z = 0; z < s * 3; z++) { k = cellOf(hx + (r() - 0.5) * 40, hy + (r() - 0.5) * 40); n = k < 0 ? -1 : w.head[k]; if (n >= 0 && w.team[n] !== tm && w.hp[n] > 0) harm(w, n, HIT[s], 0, 0); } } else harm(w, foe, HIT[s] * (0.6 + r()), 0, 0); } } else if (foe >= 0 && fd < 34 && !(tm && m && m.goal === 'hold')) { var fx = w.x[foe] - x, fy = w.y[foe] - y, fl = Math.hypot(fx, fy) + 0.01; gx = gx * 0.4 + fx / fl; gy = gy * 0.4 + fy / fl; }
      for (k = 0; k < w.pillars.length; k++) { var P = w.pillars[k], qx = x - P.x, qy = y - P.y, qd = Math.hypot(qx, qy) || 1, lim2 = P.r + WIDE[s] * 0.7 + 3; if (qd < lim2) { px += qx / qd * (lim2 - qd) * 2; py += qy / qd * (lim2 - qd) * 2; if (s === 5) { P.hp -= dt * 260; if (P.hp <= 0) breakPillar(w, P); } } else if (qd < lim2 + 16 && qx * gx + qy * gy < 0) { var sgn = qx * gy - qy * gx > 0 ? 1 : -1; gx += -qy / qd * -sgn * 0.9; gy += qx / qd * -sgn * 0.9; } }
      var soft = Math.min(1, dt * (s > 3 ? 3 : 7)); w.vx[i] += (gx * sp - w.vx[i]) * soft; w.vy[i] += (gy * sp - w.vy[i]) * soft;
      w.x[i] += w.vx[i] * dt + px * 0.35; w.y[i] += w.vy[i] * dt + py * 0.35; w.run[i] += dt * (Math.hypot(w.vx[i], w.vy[i]) * 0.32 / Math.sqrt(s) + 0.6);
      d = Math.hypot(w.x[i], w.y[i]); var edge = CORE + WIDE[s] * 0.6 + 2; if (d < edge) { w.x[i] *= edge / d; w.y[i] *= edge / d; if (tm && w.state === 'play') { w.her -= BITE[s] * dt * 5; w.touch = Math.min(1, w.touch + BITE[s] * dt * 2.5); if (m) m.hurt += BITE[s] * dt * 5; } }
    }
    if (root.Arms) root.Arms.step(w, dt);
    for (i = w.n - 1; i >= 0; i--) if (w.hp[i] <= 0) drop(w, i);
    w.blasts = w.blasts.filter(function (q) { q.t += dt; return q.t < 0.45; }); w.bits = w.bits.filter(function (q) { q.l -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.92; q.vy *= 0.92; return q.l > 0; }); w.shake = Math.max(0, w.shake - dt * 26);
    if (w.state === 'play') { if (w.her <= 0) { w.her = 0; w.state = 'lost'; w.heard.push({ type: 'lost' }); } else if (w.left <= 0 && w.theirs === 0) { w.state = 'won'; w.heard.push({ type: 'won' }); } }
  }
  root.War = { make: make, step: step, add: add, kill: kill, harm: harm, body: body, near: near, blast: blast, ray: ray, turn: turn, cellOf: cellOf, breakPillar: breakPillar, N: N, CELL: CELL, SIZE: SIZE, CORE: CORE, HALO: HALO, VEIL: VEIL, THICK: THICK, TALL: TALL, WIDE: WIDE, MASS: MASS, HP: HP, FAST: FAST };
})(typeof window === 'undefined' ? globalThis : window);
