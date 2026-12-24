/*
  No Horses: the rules and the bot.
  No drawing in here. A battle is a plain object, step(battle, dt) moves it forward,
  and order(battle, squadId, command) is the only way anyone, human or bot, can act.
  The bot sees what a player sees and gives the same orders.
*/
(function (root) {
  'use strict';

  var W = 360, H = 600, BASE = 46;           // the field, and how deep each home strip is
  var BLUE = 0, RED = 1;                     // Blue lives at the bottom, Red at the top

  var KIND = {
    musket: { max: 12, speed: 37, range: 128, cone: 1.05, turn: 1.9, reload: 1.7, volley: 0.17, melee: 0.09 },
    runner: { max: 8, speed: 84, range: 0, turn: 12, melee: 0.34 },
    bomber: { max: 5, speed: 49, range: 170, near: 34, turn: 8, reload: 2.8, melee: 0.08, blast: 36, hit: 6.2, edge: 1.6 }
  };
  var ARMY = ['musket', 'musket', 'runner', 'runner', 'bomber', 'bomber'];
  var REACH = 24, FLANK = 2, WIN = 3;
  var NAMES = {
    musket: ['The Gregs', 'Uncle Bob x12', 'Line Cooks', 'The Straight Guys', 'Queue Lovers', 'Dads'],
    runner: ['Interns', 'Late For Bus', 'The Zoomies', 'Wet Socks', 'Gym Class', 'Free Pizza'],
    bomber: ['Oops', 'Kevin No', 'Chemistry Set', 'My Bad', 'Loud Boys', 'Hold This']
  };

  // Every map is the same when you turn the page upside down, so nobody gets the better side.
  function mirror(list) {
    return list.concat(list.map(function (o) {
      return o.r ? { x: W - o.x, y: H - o.y, r: o.r, kind: o.kind } :
        { x: W - o.x - o.w, y: H - o.y - o.h, w: o.w, h: o.h, kind: o.kind, turned: true };
    }));
  }
  var MAPS = [
    { name: 'Maths', walls: mirror([{ x: 78, y: 214, w: 74, h: 26, kind: 'eraser' }, { x: 286, y: 118, w: 14, h: 104, kind: 'pencil' }]),
      woods: mirror([{ x: 62, y: 318, r: 40 }, { x: 196, y: 150, r: 34 }]) },
    { name: 'History', walls: mirror([{ x: 112, y: 206, w: 14, h: 112, kind: 'pencil' }, { x: 190, y: 116, w: 60, h: 30, kind: 'sharpener' }]),
      woods: mirror([{ x: 44, y: 262, r: 38 }, { x: 112, y: 128, r: 32 }]) },
    { name: 'Art', walls: mirror([{ x: 0, y: 236, w: 104, h: 20, kind: 'ruler' }, { x: 228, y: 196, w: 46, h: 30, kind: 'sharpener' }]),
      woods: mirror([{ x: 150, y: 206, r: 36 }, { x: 318, y: 250, r: 30 }]) }
  ];

  /* ---------------------------------------------------------------- helpers */

  function hyp(x, y) { return Math.sqrt(x * x + y * y); }
  function dist(a, b) { return hyp(a.x - b.x, a.y - b.y); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function goalY(side) { return side === BLUE ? BASE : H - BASE; }         // where this side carries the flag
  function homeY(side) { return side === BLUE ? H - BASE / 2 : BASE / 2; }
  function atHome(side, y) { return side === BLUE ? y > H - BASE : y < BASE; }

  function boxHit(ax, ay, bx, by, w, pad) {          // does the line a-b touch wall w?
    var x0 = w.x - pad, x1 = w.x + w.w + pad, y0 = w.y - pad, y1 = w.y + w.h + pad;
    var t0 = 0, t1 = 1, dx = bx - ax, dy = by - ay;
    var p = [-dx, dx, -dy, dy], q = [ax - x0, x1 - ax, ay - y0, y1 - ay];
    for (var i = 0; i < 4; i++) {
      if (!p[i]) { if (q[i] < 0) return false; continue; }
      var r = q[i] / p[i];
      if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return true;
  }
  function clear(map, a, b, pad) {
    return !map.walls.some(function (w) { return boxHit(a.x, a.y, b.x, b.y, w, pad || 0); });
  }
  function inWoods(map, p) {
    return map.woods.some(function (w) { return hyp(p.x - w.x, p.y - w.y) < w.r; });
  }

  /* Walking around walls: a small grid search, then the corners are cut off again. */
  var CELL = 12, GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL), PAD = 11;
  function gridOf(map) {
    if (map.grid) return map.grid;
    var g = [];
    for (var y = 0; y < GH; y++) for (var x = 0; x < GW; x++) {
      var cx = (x + 0.5) * CELL, cy = (y + 0.5) * CELL;
      g.push(map.walls.some(function (w) {
        return cx > w.x - PAD && cx < w.x + w.w + PAD && cy > w.y - PAD && cy < w.y + w.h + PAD;
      }) ? 1 : 0);
    }
    return (map.grid = g);
  }
  function openCell(g, x, y) {                        // the nearest free cell
    var bx = clamp(Math.floor(x / CELL), 0, GW - 1), by = clamp(Math.floor(y / CELL), 0, GH - 1);
    for (var r = 0; r < 12; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      var cx = bx + dx, cy = by + dy;
      if (cx >= 0 && cy >= 0 && cx < GW && cy < GH && !g[cy * GW + cx]) return cy * GW + cx;
    }
    return by * GW + bx;
  }
  function route(map, a, b) {
    b = { x: clamp(b.x, 12, W - 12), y: clamp(b.y, 12, H - 12) };
    if (clear(map, a, b, PAD - 1)) return [b];
    var g = gridOf(map), s = openCell(g, a.x, a.y), e = openCell(g, b.x, b.y);
    var cost = {}, from = {}, open = [[0, s]], ex = e % GW, ey = Math.floor(e / GW);
    cost[s] = 0;
    while (open.length) {
      var best = 0;
      for (var i = 1; i < open.length; i++) if (open[i][0] < open[best][0]) best = i;
      var c = open.splice(best, 1)[0][1];
      if (c === e) break;
      var x = c % GW, y = Math.floor(c / GW);
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        var nx = x + dx, ny = y + dy, n = ny * GW + nx;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || g[n]) continue;
        if (dx && dy && (g[y * GW + nx] || g[ny * GW + x])) continue;
        var step = cost[c] + (dx && dy ? 1.41 : 1);
        if (cost[n] !== undefined && cost[n] <= step) continue;
        cost[n] = step; from[n] = c;
        open.push([step + hyp(nx - ex, ny - ey), n]);
      }
    }
    var pts = [], at = e;
    while (at !== undefined && at !== s) { pts.unshift({ x: (at % GW + 0.5) * CELL, y: (Math.floor(at / GW) + 0.5) * CELL }); at = from[at]; }
    if (!g[openCell(g, b.x, b.y)] && clear(map, pts[pts.length - 1] || a, b, 2)) pts.push(b);
    var out = [], here = a;
    for (var k = 0; k < pts.length; k++) {
      if (k < pts.length - 1 && clear(map, here, pts[k + 1], PAD - 2)) continue;
      out.push(pts[k]); here = pts[k];
    }
    return out;
  }

  /* ----------------------------------------------------------------- battle */

  function newBattle(mapIndex, seed) {
    var b = {
      map: MAPS[mapIndex % MAPS.length], mapIndex: mapIndex % MAPS.length, seed: seed || 1, time: 0, round: 0,
      score: [0, 0], phase: 'ready', clock: 2.2, winner: -1, squads: [], bombs: [], events: [],
      flag: { x: W / 2, y: H / 2, by: -1, idle: 0 }
    };
    [BLUE, RED].forEach(function (side) {
      var used = {};
      ARMY.forEach(function (kind, i) {
        var pool = NAMES[kind], pickAt = Math.floor(rnd(b) * pool.length);
        while (used[kind + pickAt]) pickAt = (pickAt + 1) % pool.length;
        used[kind + pickAt] = true;
        b.squads.push({ id: b.squads.length, side: side, slot: i, kind: kind, name: pool[pickAt], did: 0 });
      });
    });
    lineUp(b);
    return b;
  }
  function rnd(b) {                                   // small seeded random, so a battle can be replayed
    b.seed = (b.seed + 0x6D2B79F5) | 0;
    var t = Math.imul(b.seed ^ (b.seed >>> 15), 1 | b.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function spawn(s) {
    var col = [2, 3, 0, 5, 1, 4][s.slot];
    s.x = 40 + col * 56;
    if (s.side === RED) s.x = W - s.x;
    s.y = homeY(s.side);
    s.hp = KIND[s.kind].max;
    s.face = s.side === BLUE ? -Math.PI / 2 : Math.PI / 2;
    s.path = []; s.still = 1; s.cd = 0.6; s.dead = 0; s.vx = 0; s.vy = 0; s.seen = 0; s.want = null; s.fight = 0; s.hurt = 0; s.chase = -1;
  }
  function lineUp(b) {
    b.squads.forEach(spawn);
    b.bombs = [];
    b.flag = { x: W / 2, y: H / 2, by: -1, idle: 0 };
  }
  function wait(b) { return Math.min(20, 7 + b.time * 0.09); }  // how long the dead sit out. It grows.
  function men(s) { return s.dead ? 0 : Math.ceil(s.hp - 0.001); }
  function carrying(b, s) { return b.flag.by === s.id; }
  function tell(b, e) { e.t = b.time; b.events.push(e); }

  // Can this side see that squad? Scribbles hide you until someone is close, or you make noise.
  function visible(b, s, side) {
    if (s.side === side || s.seen > 0 || carrying(b, s) || !inWoods(b.map, s)) return true;
    return b.squads.some(function (o) { return o.side === side && !o.dead && dist(o, s) < 58; });
  }

  function order(b, id, cmd) {
    var s = b.squads[id];
    if (!s || s.dead || b.phase !== 'fight' && b.phase !== 'ready') return false;
    s.chase = -1;
    if (cmd.type === 'go') { s.path = route(b.map, s, cmd); s.want = null; return true; }
    if (cmd.type === 'path') {
      var out = [], here = s;
      // a finger can cross a pencil, a squad cannot: skip those points and walk round
      var g = gridOf(b.map), ok = cmd.points.filter(function (p, i) {
        return i === cmd.points.length - 1 || !g[clamp(Math.floor(p.y / CELL), 0, GH - 1) * GW + clamp(Math.floor(p.x / CELL), 0, GW - 1)];
      });
      ok.forEach(function (p, i) {
        if (i < ok.length - 1 && hyp(p.x - here.x, p.y - here.y) < 14) return;
        route(b.map, here, p).forEach(function (q) { out.push(q); });
        here = out[out.length - 1] || here;
      });
      s.path = out; s.want = null;
      return true;
    }
    if (cmd.type === 'throw' && s.kind === 'bomber') { s.want = { x: clamp(cmd.x, 0, W), y: clamp(cmd.y, 0, H) }; return true; }
    if (cmd.type === 'chase') { s.chase = cmd.id; s.want = null; s.next = 0; return true; }     // go and get that squad
    if (cmd.type === 'stop') { s.path = []; s.want = null; return true; }
    return false;
  }

  function flight(d) { return 0.55 + d / 270; }

  function hurt(b, s, amount, by, how) {
    if (s.dead) return;
    if (by && by.side !== s.side) by.did += Math.min(s.hp, amount);
    s.hp -= amount; s.hurt = 0.25;
    if (s.hp > 0.05) return;
    s.hp = 0; s.dead = wait(b); s.path = []; s.want = null;
    if (carrying(b, s)) { b.flag.by = -1; b.flag.idle = 0; tell(b, { type: 'drop', x: s.x, y: s.y, side: s.side }); }
    tell(b, { type: 'dead', id: s.id, by: by ? by.id : -1, how: how, x: s.x, y: s.y, side: s.side });
    if (b.squads.every(function (o) { return o.side !== s.side || o.dead; })) tell(b, { type: 'wipe', side: s.side });
  }
  // From the front it counts once, from the side or behind it counts twice.
  function behind(target, from) {
    return Math.abs(wrap(Math.atan2(from.y - target.y, from.x - target.x) - target.face)) > 1.75;
  }

  function step(b, dt) {
    b.events = [];
    if (b.phase === 'over') return;
    if (b.phase === 'ready') { b.clock -= dt; if (b.clock <= 0) { b.phase = 'fight'; tell(b, { type: 'start' }); } return; }
    if (b.phase === 'scored') {
      b.clock -= dt;
      if (b.clock <= 0) {
        if (Math.max(b.score[0], b.score[1]) >= WIN) { b.phase = 'over'; b.winner = b.score[0] >= WIN ? 0 : 1; tell(b, { type: 'over', side: b.winner }); }
        else { lineUp(b); b.round++; b.phase = 'ready'; b.clock = 1.6; }
      }
      return;
    }
    b.time += dt;
    var alive = b.squads.filter(function (s) { return !s.dead; });

    b.squads.forEach(function (s) {
      if (!s.dead) return;
      s.dead -= dt;
      if (s.dead <= 0) { spawn(s); tell(b, { type: 'back', id: s.id }); }
    });

    alive.forEach(function (s) {
      var k = KIND[s.kind], flag = carrying(b, s), ox = s.x, oy = s.y;
      s.cd = Math.max(0, s.cd - dt); s.seen = Math.max(0, s.seen - dt); s.hurt = Math.max(0, s.hurt - dt); s.fight = Math.max(0, s.fight - dt);
      if (atHome(s.side, s.y) && s.hp < k.max) s.hp = Math.min(k.max, s.hp + 1.6 * dt);
      if (s.chase >= 0 && !(s.next > b.time)) {
        var o = b.squads[s.chase];
        s.next = b.time + 0.25;
        if (o.dead || !visible(b, o, s.side)) s.chase = -1;
        else if (s.kind === 'musket' && dist(s, o) < k.range - 14 && clear(b.map, s, o, 0)) s.path = [];
        else s.path = route(b.map, s, { x: o.x + o.vx * 0.25, y: o.y + o.vy * 0.25 });
      }
      // walk
      if (s.path.length) {
        var speed = k.speed * (flag ? 0.85 : 1) * (s.fight ? 0.55 : 1), left = speed * dt;
        while (left > 0 && s.path.length) {
          var p = s.path[0], d = hyp(p.x - s.x, p.y - s.y);
          if (d <= left) { s.x = p.x; s.y = p.y; left -= d; s.path.shift(); }
          else { s.x += (p.x - s.x) / d * left; s.y += (p.y - s.y) / d * left; left = 0; }
          if (d > 0.5) turn(s, Math.atan2(p.y - oy, p.x - ox), Math.max(k.turn, 5) * dt);
        }
        s.still = 0;
      } else s.still += dt;
      s.ox = ox; s.oy = oy;
    });

    // nobody walks through walls or through the other army
    for (var i = 0; i < alive.length; i++) for (var j = i + 1; j < alive.length; j++) {
      var a = alive[i], c = alive[j], foe = a.side !== c.side, need = foe ? 21 : 20, gap = dist(a, c);
      if (gap >= need) continue;
      var nx = gap ? (c.x - a.x) / gap : 1, ny = gap ? (c.y - a.y) / gap : 0.3;
      var push = (need - gap) / 2 * (foe ? 1 : a.path.length || c.path.length ? 0.03 : 0.12);
      a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
    }
    alive.forEach(function (s) {
      b.map.walls.forEach(function (w) {
        var px = clamp(s.x, w.x, w.x + w.w), py = clamp(s.y, w.y, w.y + w.h), d = hyp(s.x - px, s.y - py);
        if (d >= 9) return;
        if (d > 0.01) { s.x = px + (s.x - px) / d * 9; s.y = py + (s.y - py) / d * 9; }
        else {
          var out = [[s.x - w.x, -1, 0], [w.x + w.w - s.x, 1, 0], [s.y - w.y, 0, -1], [w.y + w.h - s.y, 0, 1]].sort(function (m, n) { return m[0] - n[0]; })[0];
          s.x += out[1] * (out[0] + 9); s.y += out[2] * (out[0] + 9);
        }
      });
      s.x = clamp(s.x, 10, W - 10); s.y = clamp(s.y, 10, H - 10);
      s.vx = (s.x - s.ox) / dt; s.vy = (s.y - s.oy) / dt;
    });

    // fight
    alive.forEach(function (s) {
      if (s.dead) return;
      var k = KIND[s.kind], flag = carrying(b, s), near = null, nd = 1e9, shot = null, sd = 1e9;
      alive.forEach(function (o) {
        if (o.side === s.side || o.dead) return;
        var d = dist(s, o);
        if (d < nd) { nd = d; near = o; }
        if (s.kind === 'musket' && d < k.range && d < sd && visible(b, o, s.side) && clear(b.map, s, o, 0)) { sd = d; shot = o; }
      });
      if (near && nd < REACH + 2) {
        var twice = behind(near, s);
        s.fight = near.fight = 0.2; s.seen = near.seen = 0.6;
        hurt(b, near, k.melee * men(s) * (flag ? 0.5 : 1) * (twice ? FLANK : 1) * dt, s, 'hands');
        if (twice && s.kind === 'runner' && !(s.shout > b.time)) { s.shout = b.time + 1.6; tell(b, { type: 'flank', x: near.x, y: near.y, side: s.side }); }
        if (!s.path.length) turn(s, Math.atan2(near.y - s.y, near.x - s.x), k.turn * dt);
      }
      if (s.kind === 'musket' && !flag && !s.path.length) {
        if (shot) {
          var to = Math.atan2(shot.y - s.y, shot.x - s.x);
          turn(s, to, k.turn * dt);
          if (!s.cd && s.still > 0.45 && Math.abs(wrap(to - s.face)) < 0.35) {
            var back = behind(shot, s), cover = inWoods(b.map, shot) ? 0.5 : 1;
            s.cd = k.reload; s.seen = 1;
            tell(b, { type: 'volley', id: s.id, x: s.x, y: s.y, tx: shot.x, ty: shot.y, side: s.side, flank: back, n: men(s) });
            hurt(b, shot, k.volley * men(s) * cover * (back ? FLANK : 1), s, 'shot');
          }
        }
      }
      if (s.kind === 'bomber' && s.want && !flag) {
        var d2 = hyp(s.want.x - s.x, s.want.y - s.y);
        if (d2 > k.range) { if (!s.path.length) s.path = route(b.map, s, s.want); }
        else if (!s.cd) {
          var tx = s.want.x, ty = s.want.y;
          if (d2 < k.near) { var f = k.near / Math.max(d2, 1); tx = s.x + (tx - s.x) * f; ty = s.y + (ty - s.y) * f; d2 = k.near; }
          var air = flight(d2);
          b.bombs.push({ x0: s.x, y0: s.y, x: tx, y: ty, t: air, air: air, side: s.side, by: s.id });
          s.cd = k.reload; s.seen = 1; s.path = []; s.face = Math.atan2(ty - s.y, tx - s.x);
          s.want = null;
          tell(b, { type: 'throw', x: s.x, y: s.y, side: s.side });
        } else if (d2 < k.range - 6) s.path = [];
      }
    });

    b.bombs = b.bombs.filter(function (m) {
      m.t -= dt;
      if (m.t > 0) return true;
      var k = KIND.bomber, got = 0;
      tell(b, { type: 'boom', x: m.x, y: m.y, side: m.side });
      b.squads.forEach(function (s) {
        if (s.dead) return;
        var d = hyp(s.x - m.x, s.y - m.y);
        if (d > k.blast) return;
        var hit = k.hit + (k.edge - k.hit) * d / k.blast;
        if (s.side === m.side) hit *= 0.6; else got++;
        hurt(b, s, hit, b.squads[m.by], s.side === m.side ? 'own' : 'bomb');
        if (d > 1) { s.x = clamp(s.x + (s.x - m.x) / d * 7, 10, W - 10); s.y = clamp(s.y + (s.y - m.y) / d * 7, 10, H - 10); }
      });
      if (got > 1) tell(b, { type: 'multi', n: got, x: m.x, y: m.y, side: m.side });
      return false;
    });

    // the flag
    var F = b.flag;
    if (F.by >= 0) { var c2 = b.squads[F.by]; F.x = c2.x; F.y = c2.y; }
    else {
      if (hyp(F.x - W / 2, F.y - H / 2) > 1) { F.idle += dt; if (F.idle > 9) { F.x = W / 2; F.y = H / 2; F.idle = 0; tell(b, { type: 'reset' }); } }
      var who = null, wd = 17;
      b.squads.forEach(function (s) { if (!s.dead && hyp(s.x - F.x, s.y - F.y) < wd) { wd = hyp(s.x - F.x, s.y - F.y); who = s; } });
      if (who) { F.by = who.id; F.idle = 0; tell(b, { type: 'take', id: who.id, side: who.side }); }
    }
    if (F.by >= 0) {
      var car = b.squads[F.by];
      if (atHome(1 - car.side, car.y)) {
        b.score[car.side]++;
        b.phase = 'scored'; b.clock = 2.4;
        tell(b, { type: 'score', side: car.side, id: car.id, x: car.x, y: car.y });
      }
    }
  }
  function turn(s, to, most) { s.face = wrap(s.face + clamp(wrap(to - s.face), -most, most)); }

  /* -------------------------------------------------------------------- bot */

  var BOTS = [
    { name: 'Gary', line: 'has never won anything', think: 1.2, lead: 0.1, miss: 52, dodge: 0.05, flank: false, care: false, throwAt: 3.6, dozy: 0.45 },
    { name: 'Brenda', line: 'reads the manual', think: 0.45, lead: 0.8, miss: 15, dodge: 0.5, flank: true, care: true, throwAt: 2.8 },
    { name: 'Substitute Teacher', line: 'did not come to teach', think: 0.2, lead: 1, miss: 5, dodge: 0.88, flank: true, care: true, throwAt: 2.4 }
  ];

  function newBot(side, level) { return { side: side, level: BOTS[level], wait: 0, duck: {} }; }

  function botStep(b, bot, dt) {
    if (b.phase !== 'fight') return;
    var L = bot.level, side = bot.side;
    // ducking under bombs happens between thoughts, but only if the bot noticed
    b.bombs.forEach(function (m) {
      if (!m.looked) m.looked = {};
      if (m.looked[side]) return;
      if (m.air - m.t < 0.14 + L.think * 0.3) return;
      m.looked[side] = true;
      b.squads.forEach(function (s) {
        if (s.side !== side || s.dead || rnd(b) > L.dodge) return;
        var ax = s.x + s.vx * m.t, ay = s.y + s.vy * m.t, d = hyp(ax - m.x, ay - m.y);
        if (d > KIND.bomber.blast + 5) return;
        var a = d > 3 ? Math.atan2(ay - m.y, ax - m.x) : rnd(b) * 6.28;
        order(b, s.id, { type: 'go', x: s.x + Math.cos(a) * 46, y: s.y + Math.sin(a) * 46 });
        bot.duck[s.id] = b.time + m.t + 0.1;
      });
    });
    bot.wait -= dt;
    if (bot.wait > 0) return;
    bot.wait = L.think * (0.8 + rnd(b) * 0.4);

    var up = side === BLUE ? -1 : 1;                                        // the way to their base
    var mine = b.squads.filter(function (s) { return s.side === side && !s.dead; });
    var foes = b.squads.filter(function (s) { return s.side !== side && !s.dead && visible(b, s, side); });
    var F = b.flag, holder = F.by >= 0 ? b.squads[F.by] : null;
    var ours = holder && holder.side === side, theirs = holder && holder.side !== side;
    var focus = { x: F.x, y: F.y };

    function strength(list, p, r) {
      return list.reduce(function (n, s) { var d = dist(s, p); return d > r ? n : n + men(s) / KIND[s.kind].max * (s.kind === 'bomber' ? 0.7 : 1); }, 0);
    }
    function go(s, x, y, slack) {
      x = clamp(x, 14, W - 14); y = clamp(y, 14, H - 14);
      var end = s.path.length ? s.path[s.path.length - 1] : s;
      if (hyp(end.x - x, end.y - y) < (slack || 12)) return;
      order(b, s.id, { type: 'go', x: x, y: y });
    }
    // walk to a target, but round the back if it is looking at us
    function hunt(s, o) {
      if (L.flank && o.kind === 'musket' && !behind(o, s) && dist(s, o) < 150 && !(o.fight > 0)) {
        var perp = o.face + (wrap(Math.atan2(s.y - o.y, s.x - o.x) - o.face) > 0 ? 1.9 : -1.9);
        go(s, o.x + Math.cos(perp) * 70, o.y + Math.sin(perp) * 70, 20);
      } else go(s, o.x + o.vx * 0.3, o.y + o.vy * 0.3, 6);
    }

    mine.forEach(function (s) {
      if (bot.duck[s.id] > b.time) return;
      if (L.dozy && rnd(b) < L.dozy) return;                               // Gary was looking out of the window
      var k = KIND[s.kind], full = s.hp / k.max;

      if (s === holder) {                                                    // run it in, by the emptiest side
        var best = null, bs = 1e9;
        [40, 110, 180, 250, 320].forEach(function (x) {
          var mid = { x: x, y: (s.y + goalY(side)) / 2 };
          var v = Math.abs(x - s.x) * 0.5 + strength(foes, mid, 100) * (L.care ? 90 : 20) + strength(foes, { x: x, y: goalY(side) }, 80) * 50;
          if (v < bs) { bs = v; best = x; }
        });
        var danger = strength(foes, { x: s.x, y: s.y + up * 60 }, 85), help = strength(mine, s, 100) - 1;
        if (L.care && danger > 1.3 + help && Math.abs(s.y - goalY(side)) > 70) go(s, s.x, s.y - up * 40, 20);
        else if (Math.abs(s.y - goalY(side)) > 120) go(s, best, (s.y + goalY(side)) / 2, 26);
        else go(s, s.x + (best - s.x) * 0.4, goalY(side) + up * 16, 14);
        return;
      }
      if (L.care && full < 0.34 && !theirs && Math.abs(s.y - homeY(side)) < 260) { go(s, s.x, homeY(side), 30); return; }

      if (s.kind === 'bomber') {
        var pickd = null, ps = L.throwAt;
        if (!s.cd) foes.forEach(function (o) {
          var d = dist(s, o);
          if (d > k.range + 10) return;
          var air = flight(d), p = { x: o.x + o.vx * air * L.lead, y: o.y + o.vy * air * L.lead };
          if (hyp(p.x - s.x, p.y - s.y) > k.range - 2) return;
          var v = 0;
          foes.forEach(function (q) { var e = hyp(q.x + q.vx * air * L.lead - p.x, q.y + q.vy * air * L.lead - p.y); if (e < k.blast) v += Math.min(q.hp, k.hit * (1 - e / k.blast * 0.7)); });
          mine.forEach(function (q) { var e = hyp(q.x + q.vx * air - p.x, q.y + q.vy * air - p.y); if (e < k.blast + 4) v -= L.care ? 4 : 1; });
          if (o === holder) v += 2.5;
          if (v > ps) { ps = v; pickd = p; }
        });
        if (pickd) { order(b, s.id, { type: 'throw', x: pickd.x + (rnd(b) - 0.5) * 2 * L.miss, y: pickd.y + (rnd(b) - 0.5) * 2 * L.miss }); return; }
        if (s.want) return;
        var scary = foes.filter(function (o) { return o.kind === 'runner' && dist(o, s) < 70; })[0];
        if (scary && L.care) { go(s, s.x + (s.x - scary.x), s.y - up * 60, 10); return; }
        go(s, focus.x + (s.slot === 4 ? -62 : 62), focus.y - up * (ours ? 60 : 118), 34);
        return;
      }
      if (s.kind === 'musket') {
        var sideX = s.slot === 0 ? -44 : 44, y;
        var held = foes.some(function (o) { return dist(o, s) < k.range - 6 && clear(b.map, s, o, 0); });
        if (held && !(ours && holder && (s.y - holder.y) * up < -50)) { if (s.path.length && s.still === 0 && !theirs) order(b, s.id, { type: 'stop' }); if (!theirs) return; if (Math.abs(focus.y - s.y) < 110) { if (s.path.length) order(b, s.id, { type: 'stop' }); return; } }
        if (theirs) y = focus.y - up * 84; else if (ours) y = focus.y + up * 58; else y = focus.y - up * 58;
        go(s, focus.x + sideX, clamp(y, 30, H - 30), 24);
        return;
      }
      // runners
      if (theirs) { hunt(s, holder); return; }
      var target = null, ts = 1e9;
      foes.forEach(function (o) {
        var d = dist(s, o);
        if (d > (ours ? 150 : 175)) return;
        var v = d + (o.kind === 'bomber' ? -70 : o.kind === 'runner' ? 0 : behind(o, s) || o.fight > 0 ? -45 : L.care ? 75 : 0) + strength(foes, o, 70) * (L.care ? 26 : 0) - strength(mine, o, 90) * 18;
        if (v < ts) { ts = v; target = o; }
      });
      if (!holder) {
        var closest = mine.filter(function (o) { return o.kind === 'runner'; }).sort(function (p, q) { return dist(p, F) - dist(q, F); })[0] === s;
        if (closest) {
          var ok = strength(foes, F, 105) <= strength(mine, F, 135) + (L.care ? 0.3 : 5) || dist(s, F) < 26;
          if (ok) go(s, F.x, F.y, 4); else if (target && ts < 60) hunt(s, target); else go(s, F.x + (s.slot === 2 ? -30 : 30), F.y - up * 88, 20);
          return;
        }
      }
      if (target && ts < 130) hunt(s, target);
      else if (ours) go(s, holder.x + (s.slot === 2 ? -34 : 34), holder.y + up * 34, 14);
      else go(s, F.x + (s.slot === 2 ? -80 : 80), F.y - up * 40, 20);
    });
  }

  root.NoHorses = {
    W: W, H: H, BASE: BASE, BLUE: BLUE, RED: RED, KIND: KIND, MAPS: MAPS, BOTS: BOTS, WIN: WIN,
    newBattle: newBattle, step: step, order: order, newBot: newBot, botStep: botStep,
    visible: visible, men: men, wait: wait, carrying: carrying, dist: dist, route: route, inWoods: inWoods
  };
})(typeof window === 'undefined' ? module.exports : window);
