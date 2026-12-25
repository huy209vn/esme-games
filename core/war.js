/*
  The Core: the fight. No drawing in here.
  Two sides, thousands of little guys, five sizes. The core is the sixth.

  - Machine guns do most of the killing. A bullet stops at the first body it meets, so big ones are walking cover.
  - The dead stay where they fall. Piles stop bullets too, so killing in one place slowly blinds your own guns.
  - The other side is not a timer. It remembers where its people died, and sends the next lot somewhere else, or behind something big.
  - The core can swallow bodies, and whoever is too close, and spit it all back out as one ball.
*/
(function (root) {
  'use strict';
  var MAX = 5200, DEAD = 5200, CELL = 14, SIZE = 1500, N = Math.ceil(SIZE * 2 / CELL), CORE = 92;
  //        nothing  little  shield  beast  walker  titan
  var TALL = [0, 9, 17, 30, 56, 108], HP = [0, 1, 9, 46, 260, 1500], FAST = [0, 34, 24, 40, 17, 9], REACH = [0, 5, 8, 14, 26, 46], HIT = [0, 0.5, 2, 6, 22, 70], WIDE = [0, 2.6, 5, 9, 16, 30], MASS = [0, 1, 4, 14, 60, 260];

  function make(random) {
    var w = { t: 0, n: 0, x: new Float32Array(MAX), y: new Float32Array(MAX), vx: new Float32Array(MAX), vy: new Float32Array(MAX), hp: new Float32Array(MAX), team: new Uint8Array(MAX), size: new Uint8Array(MAX), run: new Float32Array(MAX), cool: new Float32Array(MAX), mob: new Int16Array(MAX), hurt: new Float32Array(MAX),
      dn: 0, dx: new Float32Array(DEAD), dy: new Float32Array(DEAD), ds: new Uint8Array(DEAD), dt: new Uint8Array(DEAD), da: new Float32Array(DEAD), dl: new Float32Array(DEAD), free: [],
      pile: new Float32Array(N * N), head: new Int32Array(N * N), link: new Int32Array(MAX), guns: [], shots: [], balls: [], blasts: [], bits: [], mobs: [], fear: new Float32Array(12), belly: 0, mouth: 0, look: -Math.PI / 2, suck: false, hurt6: 0, shake: 0, kills: 0, lost: 0, want: 3600, next: 0.2, ours: 0, theirs: 0, thought: '', heard: [], random: random || Math.random, recoil: 0 };
    for (var i = 0; i < 14; i++) { var a = i / 14 * 6.2832 + 0.2, big = i % 5 === 0 ? 2 : i % 2; w.guns.push({ x: Math.cos(a) * (CORE + 62 + big * 14), y: Math.sin(a) * (CORE + 62 + big * 14), a: a, home: a, kind: big, hp: 60 + 60 * big, cool: random ? random() : Math.random(), heat: 0, down: 0 }); }
    return w;
  }
  function cellOf(x, y) { var i = (x + SIZE) / CELL | 0, j = (y + SIZE) / CELL | 0; return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; }
  function add(w, team, size, x, y, mob) {
    if (w.n >= MAX) return -1; var i = w.n++; w.x[i] = x; w.y[i] = y; w.vx[i] = w.vy[i] = 0; w.hp[i] = HP[size]; w.team[i] = team; w.size[i] = size; w.run[i] = w.random() * 6; w.cool[i] = w.random(); w.mob[i] = mob; w.hurt[i] = 0; return i;
  }
  function drop(w, i) { var l = --w.n; if (i === l) return; ['x', 'y', 'vx', 'vy', 'hp', 'team', 'size', 'run', 'cool', 'mob', 'hurt'].forEach(function (k) { w[k][i] = w[k][l]; }); }
  function body(w, x, y, size, team, a) {
    var c = cellOf(x, y), k; if (w.dn < DEAD) k = w.dn++; else k = Math.floor(w.random() * DEAD);
    if (w.dl[k] > 0) { var o = cellOf(w.dx[k], w.dy[k]); if (o >= 0) w.pile[o] = Math.max(0, w.pile[o] - MASS[w.ds[k]]); }
    w.dx[k] = x; w.dy[k] = y; w.ds[k] = size; w.dt[k] = team; w.da[k] = a; w.dl[k] = 1; if (c >= 0) w.pile[c] += MASS[size];
  }
  function kill(w, i, why) {
    var s = w.size[i], x = w.x[i], y = w.y[i], tm = w.team[i]; if (tm) { w.kills++; if (why !== 2) { var f = Math.floor((Math.atan2(y, x) / 6.2832 + 1) * 12) % 12; w.fear[f] += MASS[s] * 0.7; } } else w.lost++;
    if (why === 2) { w.belly += MASS[s]; } else body(w, x, y, s, tm, w.random() * 6.28);
    if (why !== 2 && (s > 1 || w.bits.length < 260)) for (var k = 0, m = s === 1 ? 2 : 4 + s * 4; k < m; k++) w.bits.push({ x: x, y: y, vx: (w.random() - 0.5) * 60 * Math.sqrt(s), vy: (w.random() - 0.5) * 60 * Math.sqrt(s), l: 0.3 + w.random() * 0.35, t: tm, r: 0.8 + w.random() * s * 0.6 });
    if (s > 3) { w.shake = Math.max(w.shake, s === 5 ? 16 : 6); w.heard.push({ type: 'fall', x: x, size: s }); }
    w.hp[i] = -999;
  }

  /* ---------------------------------------------------- the other side thinks */
  var NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  function side(a) { return NAMES[(Math.round((a / 6.2832 + 0.25 + 1) * 8)) % 8]; }
  function think(w) {
    var r = w.random, best = 0, score = 1e9, k, i; for (k = 0; k < 12; k++) { var guns = 0; w.guns.forEach(function (g) { if (!g.down && Math.abs(turn(g.home - (k + 0.5) / 12 * 6.2832)) < 0.6) guns += 6 + g.kind * 8; }); var s = w.fear[k] * 0.35 + guns + r() * 34; if (s < score) { score = s; best = k; } }
    var a = (best + 0.5) / 12 * 6.2832, roll = r(), how = w.t < 4 ? 0 : roll < 0.3 ? 0 : roll < 0.56 ? 1 : roll < 0.76 ? 2 : roll < 0.9 ? 3 : 4, m = { a: a, how: how, turn: r() < 0.5 ? 1 : -1, id: w.mobs.length }, left = Math.max(0, w.want - w.theirs), count = Math.min(left, 240 + r() * 380 | 0); if (count < 60) return;
    w.mobs.push(m); var far = 560 + r() * 160, c = Math.cos(a), q = Math.sin(a);
    function ring(n, size, deep, wide) { for (var j = 0; j < n; j++) { var o = (r() - 0.5) * wide, d = far + deep + r() * 90; add(w, 1, size, c * d - q * o, q * d + c * o, m.id); } }
    if (how === 0) { ring(count, 1, 0, 300); ring(count / 26 | 0, 2, -10, 260); w.thought = 'everyone, ' + side(a) + ' side, now'; }
    else if (how === 1) { ring(22, 2, -40, 190); ring(3 + r() * 3 | 0, 4, -30, 150); ring(count, 1, 70, 170); w.thought = 'big ones in front. little ones, stay behind them'; }
    else if (how === 2) { ring(count * 0.7 | 0, 1, 0, 160); ring(10 + r() * 14 | 0, 3, 40, 200); w.thought = 'go around. they are thin on the ' + side(a + m.turn * 2.2) + ' side'; }
    else if (how === 3) { ring(count * 0.35 | 0, 1, 0, 420); m.fake = true; var b = { a: a + Math.PI * (0.7 + 0.6 * r()), how: 0, id: w.mobs.length, turn: 1 }; w.mobs.push(b); c = Math.cos(b.a); q = Math.sin(b.a); far += 80; m = b; ring(count, 1, 0, 220); ring(8, 3, 0, 200); w.thought = 'make noise on the ' + side(a) + ' side. the real one is behind them'; }
    else { ring(1, 5, 0, 10); ring(count * 0.6 | 0, 1, 60, 150); ring(14, 2, 0, 140); w.thought = 'send the titan'; }
    w.heard.push({ type: 'thought' });
  }
  function turn(d) { while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return d; }

  /* ------------------------------------------------------------------- guns */
  // A bullet walks along its line until it meets a body, or a pile high enough to stop it.
  function shoot(w, x, y, a, dmg, reach) {
    var c = Math.cos(a), s = Math.sin(a), d = 10; for (; d < reach; d += 7) {
      var px = x + c * d, py = y + s * d, k = cellOf(px, py); if (k < 0) break; var p = w.pile[k];
      if (p > 9 && d > 26 && w.random() < Math.min(0.42, (p - 9) * 0.02)) { w.pile[k] = p - 0.05; if (w.random() < 0.3) w.bits.push({ x: px, y: py, vx: -c * 20, vy: -s * 20 - 10, l: 0.2, t: 1, r: 0.9 }); return d; }
      for (var j = -1; j < 2; j++) for (var i = -1; i < 2; i++) { var q = w.head[k + j * N + i]; while (q >= 0) { if (w.team[q] && w.hp[q] > 0) { var dx = w.x[q] - px, dy = w.y[q] - py, r = WIDE[w.size[q]] + 2.2; if (dx * dx + dy * dy < r * r) { w.hp[q] -= dmg; w.hurt[q] = 0.12; w.vx[q] += c * 9 / w.size[q]; w.vy[q] += s * 9 / w.size[q]; if (w.hp[q] <= 0) kill(w, q, 0); return d; } } q = w.link[q]; } }
    } return d;
  }
  function blast(w, x, y, r, dmg, all) {
    w.blasts.push({ x: x, y: y, r: r, t: 0 }); w.shake = Math.max(w.shake, r / 9); w.heard.push({ type: 'boom', x: x, size: r });
    var c = Math.ceil(r / CELL), k = cellOf(x, y); if (k < 0) return; for (var j = -c; j <= c; j++) for (var i = -c; i <= c; i++) { var q = k + j * N + i; if (q < 0 || q >= N * N) continue; q = w.head[q]; while (q >= 0) { if ((all || w.team[q]) && w.hp[q] > 0) { var dx = w.x[q] - x, dy = w.y[q] - y, d = Math.hypot(dx, dy); if (d < r) { w.hp[q] -= dmg * (1.2 - d / r); w.hurt[q] = 0.15; w.vx[q] += dx / (d + 1) * 160 / w.size[q]; w.vy[q] += dy / (d + 1) * 160 / w.size[q]; if (w.hp[q] <= 0) kill(w, q, 0); } } q = w.link[q]; } }
  }
  function guns(w, dt) {
    w.guns.forEach(function (g) {
      if (g.down > 0) { g.down -= dt; if (g.down <= 0) { g.hp = 60 + 60 * g.kind; g.heat = 0; } return; }
      g.cool -= dt; g.heat = Math.max(0, g.heat - dt); g.look = (g.look || 0) - dt;
      if (g.look <= 0) {                                 // find the thickest crowd it can see
        g.look = 0.35 + w.random() * 0.3; var best = -1, ba = g.a; for (var k = 0; k < 22; k++) { var a = g.home + (w.random() - 0.5) * 2.3, n = 0; for (var d = 40; d < 400; d += 26) { var c = cellOf(g.x + Math.cos(a) * d, g.y + Math.sin(a) * d); if (c < 0) break; var q = w.head[c], z = 0; while (q >= 0 && z < 8) { if (w.team[q]) n += (1 + w.size[q] * 0.7) * (420 - d) / 400; q = w.link[q]; z++; } } if (n > best) { best = n; ba = a; } } g.go = ba; g.busy = best > 0.4;
      }
      if (g.go !== undefined) g.a += turn(g.go - g.a) * Math.min(1, dt * 6);
      if (!g.busy) return; var gap = [0.055, 0.04, 0.026][g.kind];
      while (g.cool <= 0) {
        g.cool += gap; g.heat = 0.06; var sp = [0.1, 0.13, 0.2][g.kind], aa = g.a + (w.random() - 0.5) * sp, d = shoot(w, g.x, g.y, aa, [0.8, 1.2, 1.6][g.kind], 420); if (w.shots.length < 420) w.shots.push({ x: g.x + Math.cos(aa) * 12, y: g.y + Math.sin(aa) * 12, a: aa, d: d, t: 0 });
        if (g.kind === 2 && w.random() < 0.02) { var dd = 170 + w.random() * 200; w.balls.push({ kind: 'shell', x: g.x, y: g.y, x2: g.x + Math.cos(aa) * dd, y2: g.y + Math.sin(aa) * dd, t: 0, long: 0.7, r: w.random() < 0.07 ? 78 : 26 }); }
      } if (w.random() < dt * 8) w.heard.push({ type: 'gun', x: g.x, size: g.kind });
    });
  }

  /* ------------------------------------------------------------------- core */
  function core(w, dt) {
    w.mouth += ((w.suck ? 1 : 0) - w.mouth) * Math.min(1, dt * 7); w.recoil *= Math.pow(0.02, dt); w.hurt6 = Math.max(0, w.hurt6 - dt); if (w.mouth < 0.3) return;
    var c = Math.cos(w.look), s = Math.sin(w.look), k, d, dx, dy, f, FAR = 400;
    for (k = 0; k < w.dn; k++) {                         // the dead slide in first
      if (w.dl[k] <= 0) continue; dx = w.dx[k]; dy = w.dy[k]; d = Math.hypot(dx, dy); if (d > FAR || (dx * c + dy * s) / d < 0.6) continue; var a = cellOf(dx, dy), m = MASS[w.ds[k]]; f = (FAR - d + 60) * 1.5 * dt * w.mouth / Math.sqrt(w.ds[k]) * (0.6 + 0.4 * w.random()); w.dx[k] -= dx / d * f; w.dy[k] -= dy / d * f; w.da[k] += dt * 5; var b = cellOf(w.dx[k], w.dy[k]);
      if (d < CORE + 12) { w.dl[k] = 0; w.belly += m; if (a >= 0) w.pile[a] = Math.max(0, w.pile[a] - m); w.heard.push({ type: 'gulp', size: w.ds[k] }); } else if (a !== b) { if (a >= 0) w.pile[a] = Math.max(0, w.pile[a] - m); if (b >= 0) w.pile[b] += m; }
    }
  }
  function spit(w) {
    if (w.belly < 6) return; var m = Math.min(2600, w.belly), r = 9 + Math.pow(m, 0.44) * 2.1; w.belly = 0; w.recoil = 1; w.shake = Math.max(w.shake, 4 + r / 5); w.balls.push({ kind: 'ball', x: Math.cos(w.look) * (CORE + r * 0.6), y: Math.sin(w.look) * (CORE + r * 0.6), vx: Math.cos(w.look) * 430, vy: Math.sin(w.look) * 430, r: r, m: m, t: 0, roll: 0 }); w.heard.push({ type: 'spit', size: r });
  }
  function balls(w, dt) {
    w.balls = w.balls.filter(function (b) {
      b.t += dt; if (b.kind === 'shell') { if (b.t >= b.long) { blast(w, b.x2, b.y2, b.r, b.r > 50 ? 120 : 9, false); return false; } return true; }
      var v = Math.hypot(b.vx, b.vy); b.x += b.vx * dt; b.y += b.vy * dt; b.roll += v * dt / b.r; b.vx *= Math.pow(0.62, dt); b.vy *= Math.pow(0.62, dt);
      var c = Math.ceil((b.r + 30) / CELL), k = cellOf(b.x, b.y); if (k < 0 || v < 60 || b.t > 4) { blast(w, b.x, b.y, b.r * 2.1, 60, false); for (var z = 0, m = Math.min(90, b.m / 3); z < m; z++) { var q0 = w.random() * 6.28, e = Math.sqrt(w.random()) * b.r * 2.2; body(w, b.x + Math.cos(q0) * e, b.y + Math.sin(q0) * e, 1, 1, w.random() * 6.28); } return false; }
      for (var j = -c; j <= c; j++) for (var i = -c; i <= c; i++) { var q = k + j * N + i; if (q < 0 || q >= N * N) continue; q = w.head[q]; while (q >= 0) { if (w.hp[q] > 0) { var dx = w.x[q] - b.x, dy = w.y[q] - b.y, r = b.r + WIDE[w.size[q]] * 0.7; if (dx * dx + dy * dy < r * r) { var s = w.size[q], pow = b.m * 0.5 + 8; if (w.hp[q] <= pow) { kill(w, q, 0); if (s > 2) { b.vx *= 1 - s * 0.03; b.vy *= 1 - s * 0.03; } } else { w.hp[q] -= pow; b.vx *= 0.2; b.vy *= 0.2; w.shake = Math.max(w.shake, 10); } } } q = w.link[q]; } }
      return true;
    });
  }

  function step(w, dt) {
    var i, j, n, k, r = w.random; w.t += dt; w.next -= dt; w.ours = w.theirs = 0;
    w.head.fill(-1); for (i = 0; i < w.n; i++) { if (w.team[i]) w.theirs++; else w.ours++; k = cellOf(w.x[i], w.y[i]); if (k < N + 1 || k >= N * N - N - 1) { w.link[i] = -1; continue; } w.link[i] = w.head[k]; w.head[k] = i; }
    if (w.next <= 0) { w.next = 1.2 + r() * 1.5; think(w); for (k = 0; k < 12; k++) w.fear[k] *= 0.8; }
    if (w.ours < 620) for (k = 0; k < 7; k++) { var o = r() * 6.28; add(w, 0, r() < 0.9 ? 1 : r() < 0.75 ? 2 : r() < 0.93 ? 3 : 4, Math.cos(o) * (CORE + 10), Math.sin(o) * (CORE + 10), -1); }
    var pull = w.mouth > 0.3, lc = Math.cos(w.look), ls = Math.sin(w.look);
    for (i = 0; i < w.n; i++) {
      if (w.hp[i] <= 0) continue; var s = w.size[i], x = w.x[i], y = w.y[i], d = Math.hypot(x, y) || 1, tm = w.team[i], gx, gy, m; w.hurt[i] = Math.max(0, w.hurt[i] - dt); w.cool[i] -= dt;
      if (tm) {
        gx = -x / d; gy = -y / d; m = w.mobs[w.mob[i]];
        if (m && d > 210) { var a = Math.atan2(y, x); if (m.how === 2) { var off = turn(m.a + m.turn * 2.2 - a); if (Math.abs(off) > 0.5 && d < 520) { var tx = -Math.sin(a) * m.turn, ty = Math.cos(a) * m.turn; gx = gx * 0.25 + tx; gy = gy * 0.25 + ty; if (d < 380) { gx += x / d * 0.7; gy += y / d * 0.7; } } } else if (m.fake && d < 400) { gx = -gx * 0.6 + Math.sin(a * 3 + w.t) * 0.7; gy = -gy * 0.6 + Math.cos(a * 3 + w.t) * 0.7; } }
      } else { var h = 205 + (i % 7) * 12 + s * 10; k = (h - d) / 40; k = k > 1 ? 1 : k < -1 ? -1 : k; gx = x / d * k - y / d * 0.25 * ((i & 1) * 2 - 1); gy = y / d * k + x / d * 0.25 * ((i & 1) * 2 - 1); }
      // who is near me: push friends apart, fight the others
      var c = cellOf(x, y), foe = -1, fd = 1e9, seen = 0, px = 0, py = 0, span = s > 3 ? 3 : s > 2 ? 2 : 1; if (c > N * span + span && c < N * N - N * span - span) for (var v = -span; v <= span; v++) for (var u = -span; u <= span; u++) { n = w.head[c + v * N + u]; var lim = 0; while (n >= 0 && lim < 5) { lim++; if (n !== i && w.hp[n] > 0) { var ex = x - w.x[n], ey = y - w.y[n], e = ex * ex + ey * ey; if (w.team[n] === tm) { var gap = (WIDE[s] + WIDE[w.size[n]]) * 1.05; if (e < gap * gap && w.size[n] >= s) { e = Math.sqrt(e) + 0.01; px += ex / e * (gap - e); py += ey / e * (gap - e); } } else { e = Math.sqrt(e) - WIDE[w.size[n]]; if (e < fd) { fd = e; foe = n; } } } n = w.link[n]; } }
      var sp = FAST[s] * (tm ? 1 : 0.8); if (c >= 0 && s < 4 && w.pile[c] > 8) sp *= 0.6; if (foe >= 0 && fd < REACH[s] + 3) { gx *= 0.12; gy *= 0.12; if (w.cool[i] <= 0) { w.cool[i] = 0.55 + r() * 0.5; if (s > 3) { var hx = w.x[foe], hy = w.y[foe]; for (var z = 0; z < s * 3; z++) { n = w.head[cellOf(hx + (r() - 0.5) * 40, hy + (r() - 0.5) * 40)]; if (n >= 0 && w.team[n] !== tm && w.hp[n] > 0) { w.hp[n] -= HIT[s]; if (w.hp[n] <= 0) kill(w, n, 0); } } } else { w.hp[foe] -= HIT[s] * (0.6 + r()); w.hurt[foe] = 0.1; if (w.hp[foe] <= 0) kill(w, foe, 0); } } } else if (foe >= 0 && fd < 34) { var fx = w.x[foe] - x, fy = w.y[foe] - y, fl = Math.hypot(fx, fy) + 0.01; gx = gx * 0.4 + fx / fl; gy = gy * 0.4 + fy / fl; }
      var ax = gx * sp, ay = gy * sp, soft = Math.min(1, dt * (s > 3 ? 3 : 7)); w.vx[i] += (ax - w.vx[i]) * soft; w.vy[i] += (ay - w.vy[i]) * soft;
      if (pull && d < 330 && (x * lc + y * ls) / d > 0.6) { var g = (380 - d) * 3.4 * w.mouth * dt / (s * s * 0.8); w.vx[i] -= x / d * g * 6; w.vy[i] -= y / d * g * 6; if (d < CORE + 14 && s < 4) { kill(w, i, 2); w.heard.push({ type: 'gulp', size: s }); continue; } }
      w.x[i] += w.vx[i] * dt + px * 0.35; w.y[i] += w.vy[i] * dt + py * 0.35; w.run[i] += dt * (Math.hypot(w.vx[i], w.vy[i]) * 0.32 / Math.sqrt(s) + 0.6);
      d = Math.hypot(w.x[i], w.y[i]); var edge = CORE + WIDE[s] * 0.6 + 4; if (d < edge) { w.x[i] *= edge / d; w.y[i] *= edge / d; if (tm && w.cool[i] <= 0) { w.cool[i] = 0.7; w.hurt6 = 0.15; } }
      if (tm && s < 5) { n = i % w.guns.length; var G = w.guns[n]; if (!G.down && Math.abs(G.x - x) + Math.abs(G.y - y) < 16 + WIDE[s]) { G.hp -= HIT[s] * dt * 5; if (G.hp <= 0) { G.down = 7; blast(w, G.x, G.y, 34, 6, true); } } }
    }
    guns(w, dt); core(w, dt); balls(w, dt);
    for (i = w.n - 1; i >= 0; i--) if (w.hp[i] <= 0) drop(w, i);
    w.shots = w.shots.filter(function (q) { q.t += dt; return q.t < 0.13; }); w.blasts = w.blasts.filter(function (q) { q.t += dt; return q.t < 0.45; }); w.bits = w.bits.filter(function (q) { q.l -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.92; q.vy *= 0.92; return q.l > 0; }); w.shake = Math.max(0, w.shake - dt * 26);
  }
  root.War = { make: make, step: step, spit: spit, TALL: TALL, CORE: CORE, WIDE: WIDE, blast: blast };
})(typeof window === 'undefined' ? module.exports : window);
