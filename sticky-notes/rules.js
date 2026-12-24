/*
  Sticky Notes: the rules and the bot. No drawing in here.
  Two guys, Blue (0) and Red (1). step(game, dt) moves everything forward.
  A guy can only do three things: launch(vx, vy), toss(x, y) and boom().
  The bot plays with the same three, and it has to wait for its reactions.
*/
(function (root) {
  'use strict';

  var W = 450, H = 720, R = 10;                       // the page, and how big a guy is
  var G = 640, LAUNCH = 470, HOPS = 2;                // gravity, strongest launch, launches before you must touch something
  var NOTES = 3, ARM = 0.45, RELOAD = 0.75, KILL = 52, PUSH = 112, SHOVE = 560;
  var WIN = 7, BACK = 1.3, SAFE = 1.2;

  // Shapes are listed for the left half and copied to the right, so both sides are equal.
  function both(list) {
    return list.concat(list.filter(function (o) { return o.x + o.w <= W / 2; }).map(function (o) {
      return { x: W - o.x - o.w, y: o.y, w: o.w, h: o.h, kind: o.kind, turned: true };
    }));
  }
  var MAPS = [
    { name: 'Desk', solid: both([
        { x: 52, y: 588, w: 104, h: 16, kind: 'ruler' }, { x: 165, y: 470, w: 120, h: 24, kind: 'book' }, { x: 0, y: 392, w: 92, h: 16, kind: 'ruler' },
        { x: 190, y: 268, w: 70, h: 24, kind: 'eraser' }, { x: 74, y: 196, w: 88, h: 14, kind: 'pencil' }, { x: 118, y: 330, w: 14, h: 66, kind: 'stick' }]),
      ink: [], donuts: [[225, 448], [225, 246], [104, 564], [346, 564], [46, 368], [404, 368], [225, 690]] },
    { name: 'Spill', solid: both([
        { x: 0, y: 560, w: 84, h: 16, kind: 'ruler' }, { x: 122, y: 484, w: 76, h: 24, kind: 'eraser' }, { x: 183, y: 366, w: 84, h: 24, kind: 'book' },
        { x: 36, y: 330, w: 86, h: 14, kind: 'pencil' }, { x: 134, y: 204, w: 60, h: 20, kind: 'eraser' }]),
      ink: [{ x: 130, w: 190 }], donuts: [[225, 344], [160, 460], [290, 460], [42, 536], [408, 536], [79, 306], [371, 306]] },
    { name: 'Tower', solid: both([
        { x: 218, y: 420, w: 14, h: 190, kind: 'stick' }, { x: 150, y: 396, w: 150, h: 24, kind: 'book' }, { x: 40, y: 520, w: 98, h: 14, kind: 'pencil' },
        { x: 0, y: 282, w: 100, h: 16, kind: 'ruler' }, { x: 184, y: 172, w: 82, h: 24, kind: 'eraser' }]),
      ink: [], donuts: [[225, 374], [225, 150], [89, 496], [361, 496], [50, 258], [400, 258], [170, 690], [280, 690]] }
  ];

  function hyp(x, y) { return Math.sqrt(x * x + y * y); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function rnd(g) {
    g.seed = (g.seed + 0x6D2B79F5) | 0;
    var t = Math.imul(g.seed ^ (g.seed >>> 15), 1 | g.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function blocked(map, ax, ay, bx, by) {              // is there something solid between two points?
    return map.solid.some(function (o) {
      var t0 = 0, t1 = 1, dx = bx - ax, dy = by - ay, p = [-dx, dx, -dy, dy], q = [ax - o.x, o.x + o.w - ax, ay - o.y, o.y + o.h - ay];
      for (var i = 0; i < 4; i++) {
        if (!p[i]) { if (q[i] < 0) return false; continue; }
        var r = q[i] / p[i];
        if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
      }
      return t1 - t0 > 0.001;
    });
  }

  // Moves a round thing and keeps it out of the furniture. Returns what it touched.
  function slide(map, o, r, dt) {
    var hit = { floor: false, wall: 0, roof: false, any: false };
    o.x += o.vx * dt; o.y += o.vy * dt;
    if (o.x < r) { o.x = r; hit.wall = -1; } if (o.x > W - r) { o.x = W - r; hit.wall = 1; }
    if (o.y < r) { o.y = r; hit.roof = true; } if (o.y > H - r) { o.y = H - r; hit.floor = true; }
    for (var i = 0; i < map.solid.length; i++) {
      var s = map.solid[i], px = clamp(o.x, s.x, s.x + s.w), py = clamp(o.y, s.y, s.y + s.h), dx = o.x - px, dy = o.y - py, d = hyp(dx, dy);
      if (d >= r) continue;
      if (d < 0.01) {
        var out = [[o.x - s.x, -1, 0], [s.x + s.w - o.x, 1, 0], [o.y - s.y, 0, -1], [s.y + s.h - o.y, 0, 1]].sort(function (a, b) { return a[0] - b[0]; })[0];
        dx = out[1]; dy = out[2]; o.x += dx * (out[0] + r); o.y += dy * (out[0] + r); d = 1;
      } else { dx /= d; dy /= d; o.x = px + dx * r; o.y = py + dy * r; }
      if (dy < -0.6) hit.floor = true; else if (dy > 0.6) hit.roof = true; else hit.wall = dx > 0 ? -1 : 1;
    }
    hit.any = hit.floor || hit.roof || !!hit.wall;
    return hit;
  }

  /* ------------------------------------------------------------------- game */

  function newGame(mapIndex, seed) {
    var g = { map: MAPS[mapIndex % MAPS.length], seed: seed || 1, time: 0, score: [0, 0], winner: -1, notes: [], events: [], donut: null, next: 2.5, last: -1, plays: [[], []] };
    g.guys = [0, 1].map(function (i) { return { id: i, x: i ? W - 40 : 40, y: H - R, vx: 0, vy: 0, dead: 0, safe: SAFE, hops: HOPS, ammo: NOTES, load: 0, floor: true, wall: 0, air: 0, flip: !!i, spin: 0, pushed: 0 }; });
    return g;
  }
  function say(g, e) { g.events.push(e); }

  function launch(g, id, vx, vy) {
    var a = g.guys[id];
    if (a.dead || g.winner >= 0 || a.hops < 1) return false;
    var v = hyp(vx, vy), k = v > LAUNCH ? LAUNCH / v : 1;
    a.vx = vx * k; a.vy = vy * k; a.hops--; a.floor = false; a.wall = 0; a.pushed = 0; a.air = 0.001;
    if (Math.abs(vx) > 20) a.flip = vx < 0;
    // a quick launch shakes off a sticky that has not set yet
    g.notes.forEach(function (n) { if (n.on === id && n.age < ARM + 0.12) { n.on = -1; n.stuck = false; n.vx = -a.vx * 0.3; n.vy = -120; n.shook = true; say(g, { type: 'shake', x: a.x, y: a.y, id: id }); } });
    say(g, { type: 'launch', id: id, x: a.x, y: a.y });
    return true;
  }
  function aim(a, x, y) {                              // the throw that lands on (x, y)
    var dx = x - a.x, dy = y - (a.y - 6), d = hyp(dx, dy), t = 0.26 + d / 640;
    return { vx: dx / t, vy: dy / t - G * 0.72 * t / 2, t: t };
  }
  function toss(g, id, x, y) {
    var a = g.guys[id];
    if (a.dead || g.winner >= 0 || a.ammo < 1) return false;
    var v = aim(a, x, y);
    a.ammo--; a.flip = x < a.x;
    g.notes.push({ by: id, x: a.x, y: a.y - 6, vx: v.vx, vy: v.vy, age: 0, stuck: false, on: -1, ox: 0, oy: 0, tilt: rnd(g) - 0.5 });
    say(g, { type: 'toss', id: id, x: a.x, y: a.y });
    return true;
  }
  function ready(g, id) { return g.notes.some(function (n) { return n.by === id && n.age >= ARM; }); }
  function boom(g, id) {
    if (g.winner >= 0 || !ready(g, id)) return false;
    var mine = g.notes.filter(function (n) { return n.by === id && n.age >= ARM; });
    g.notes = g.notes.filter(function (n) { return mine.indexOf(n) < 0; });
    mine.forEach(function (n) { blast(g, n); });
    return true;
  }
  function blast(g, n) {
    say(g, { type: 'boom', x: n.x, y: n.y, by: n.by });
    g.guys.forEach(function (a) {
      if (a.dead) return;
      var dx = a.x - n.x, dy = a.y - n.y, d = hyp(dx, dy);
      if (d > PUSH || (d > 16 && blocked(g.map, n.x, n.y, a.x, a.y))) return;
      if (a.id !== n.by && d < KILL && a.safe <= 0) { die(g, a, n); return; }
      var k = (1 - d / PUSH) * 0.55 + 0.45; if (d < 1) { dx = 0; dy = -1; d = 1; }
      a.vx = a.vx * 0.35 + dx / d * SHOVE * k; a.vy = Math.min(a.vy, 0) * 0.35 + (dy / d - 0.35) * SHOVE * k;
      a.floor = false; a.hops = Math.max(a.hops, 1); a.pushed = 1.2; a.air = a.air || 0.001;
    });
    // a blast also blows away the other guy's stickies, whose ammo comes back by itself
    g.notes = g.notes.filter(function (m) {
      if (m.by === n.by || hyp(m.x - n.x, m.y - n.y) > KILL) return true;
      say(g, { type: 'clear', x: m.x, y: m.y, by: n.by }); return false;
    });
  }

  // Every kill gets a name. That is the point of the whole game.
  function named(g, a, n) {
    var list = [];
    if (n) {
      var killer = g.guys[n.by];
      if (n.on === a.id) list.push('STUCK');
      if (a.air > 0.22 && n.on !== a.id) list.push('AIRSHOT');
      if (killer.air > 0.3 && killer.pushed > 0) list.push('BOMB JUMP');
      if (n.age > 3.2 && n.on !== a.id) list.push('TRAP');
      if (g.donut && hyp(a.x - g.donut.x, a.y - g.donut.y) < 46) list.push('DONUT BAIT');
      if (killer.dead) list.push('FROM THE GRAVE');
      if (hyp(killer.x - a.x, killer.y - a.y) > 300) list.push('LONG DISTANCE');
    }
    return list;
  }
  function die(g, a, n) {
    var by = 1 - a.id, list = named(g, a, n);
    if (!n) list = [a.pushed > 0 ? 'DUNKED' : 'SELF OWN'];
    a.dead = BACK; a.safe = 0;
    g.notes = g.notes.filter(function (m) { return m.on !== a.id; });
    g.score[by]++; g.plays[by].push(list);
    say(g, { type: 'kill', id: a.id, by: by, x: a.x, y: a.y, plays: list, ink: !n });
    over(g, by);
  }
  function over(g, side) { if (g.score[side] >= WIN && g.winner < 0) { g.winner = side; say(g, { type: 'over', side: side }); } }

  function events(g) { var e = g.events; g.events = []; return e; }      // what happened since you last asked
  function step(g, dt) {
    if (g.winner >= 0) return;
    g.time += dt;
    g.guys.forEach(function (a) {
      if (a.dead) {
        a.dead -= dt;
        if (a.dead <= 0) {                             // come back far from the other guy
          var o = g.guys[1 - a.id];
          a.dead = 0; a.x = o.x > W / 2 ? 40 : W - 40; a.y = 24; a.vx = a.vy = 0; a.safe = SAFE; a.hops = HOPS; a.ammo = NOTES; a.air = 0; a.pushed = 0;
          say(g, { type: 'back', id: a.id, x: a.x, y: a.y });
        }
        return;
      }
      a.safe = Math.max(0, a.safe - dt); a.pushed = Math.max(0, a.pushed - dt);
      var out = g.notes.filter(function (n) { return n.by === a.id; }).length;
      if (a.ammo + out < NOTES) { a.load += dt; if (a.load >= RELOAD) { a.load = 0; a.ammo++; } } else a.load = 0;
      a.vy += G * dt;
      if (a.wall && a.vy > 90) a.vy = 90;              // slide down walls slowly
      var hit = slide(g.map, a, R, dt);
      a.floor = hit.floor; a.wall = hit.floor ? 0 : hit.wall;
      if (hit.floor) { if (a.vy > 0) a.vy = 0; a.vx *= Math.pow(0.0009, dt); a.hops = HOPS; }
      if (hit.roof && a.vy < 0) a.vy = 0;
      if (hit.wall) { a.vx = 0; a.hops = Math.max(a.hops, HOPS - 1); }
      a.air = hit.floor || hit.wall ? 0 : a.air + dt;
      if (hit.any && !hit.roof) a.pushed = Math.min(a.pushed, 0.25);
      if (hit.floor && a.y > H - R - 1 && a.safe <= 0 && g.map.ink.some(function (k) { return a.x > k.x && a.x < k.x + k.w; })) die(g, a, null);
      if (g.donut && !a.dead && hyp(a.x - g.donut.x, a.y - g.donut.y) < R + 13) {
        g.score[a.id]++; say(g, { type: 'donut', id: a.id, x: g.donut.x, y: g.donut.y }); g.donut = null; g.next = 5; over(g, a.id);
      }
    });
    g.notes.forEach(function (n) {
      n.age += dt;
      if (n.on >= 0) { var a = g.guys[n.on]; n.x = a.x + n.ox; n.y = a.y + n.oy; return; }
      if (n.stuck) return;
      n.vy += G * 0.72 * dt;
      var hit = slide(g.map, n, 5, dt), foe = g.guys[1 - n.by];
      if (!foe.dead && !n.shook && hyp(foe.x - n.x, foe.y - n.y) < R + 7) {
        foe.hops = Math.max(foe.hops, 1);              // you always get one chance to shake it off
        n.on = foe.id; n.stuck = true; n.ox = (n.x - foe.x) * 0.6; n.oy = (n.y - foe.y) * 0.6; n.age = Math.min(n.age, 0.1); say(g, { type: 'stuck', id: foe.id, x: n.x, y: n.y }); return;
      }
      if (hit.any) { n.stuck = true; n.vx = n.vy = 0; say(g, { type: 'stick', x: n.x, y: n.y }); }
    });
    if (!g.donut) {
      g.next -= dt;
      if (g.next <= 0) {
        var spots = g.map.donuts, i; do i = Math.floor(rnd(g) * spots.length); while (i === g.last);
        g.last = i; g.donut = { x: spots[i][0], y: spots[i][1] }; say(g, { type: 'fresh', x: g.donut.x, y: g.donut.y });
      }
    }
  }

  /* -------------------------------------------------------------------- bot */

  var BOTS = [
    { name: 'Gary', line: 'ate the glue once', think: 0.85, react: 0.55, miss: 46, lead: 0.2, dodge: 0.15, bait: 0.1, greedy: 1 },
    { name: 'Brenda', line: 'has a plan for this', think: 0.42, react: 0.26, miss: 20, lead: 0.8, dodge: 0.6, bait: 0.5, greedy: 0.8 },
    { name: 'Substitute Teacher', line: 'played this in the 90s', think: 0.2, react: 0.12, miss: 7, lead: 1, dodge: 0.93, bait: 0.8, greedy: 0.65 }
  ];
  function newBot(id, level) { return { id: id, L: BOTS[level], wait: 0.6, press: -1, shake: -1 }; }

  // Where would a launch take me? Follow it until it lands.
  function follow(g, a, vx, vy, most) {
    var o = { x: a.x, y: a.y, vx: vx, vy: vy }, pts = [], t = 0, d = 1 / 30;
    while (t < most) { o.vy += G * d; var h = slide(g.map, o, R, d); t += d; pts.push([o.x, o.y]); if (t > 0.12 && (h.floor || h.wall)) break; if (h.roof && o.vy < 0) o.vy = 0; }
    o.pts = pts; o.t = t; return o;
  }
  function botStep(g, bot, dt) {
    var a = g.guys[bot.id], foe = g.guys[1 - bot.id], L = bot.L;
    if (a.dead || g.winner >= 0) { bot.press = -1; bot.shake = -1; return; }
    // finger on the button: only fires after the reaction time has passed
    var good = !foe.dead && foe.safe <= 0 && g.notes.some(function (n) { return n.by === a.id && n.age >= ARM - 0.05 && hyp(n.x - foe.x, n.y - foe.y) < KILL - 5 && (hyp(n.x - foe.x, n.y - foe.y) < 16 || !blocked(g.map, n.x, n.y, foe.x, foe.y)); });
    if (good) { if (bot.press < 0) bot.press = L.react * (0.7 + rnd(g) * 0.6); bot.press -= dt; if (bot.press <= 0 && boom(g, a.id)) { bot.press = -1; } }
    else bot.press = -1;
    // something is stuck to me!
    var onMe = g.notes.some(function (n) { return n.on === a.id && n.age < ARM; });
    if (onMe && bot.shake < 0) bot.shake = rnd(g) < L.dodge ? L.react * (0.6 + rnd(g) * 0.5) : 99;
    if (!onMe) bot.shake = -1;
    else if ((bot.shake -= dt) <= 0) { launch(g, a.id, (a.x < W / 2 ? 1 : -1) * 260, -330); bot.shake = 99; }

    bot.wait -= dt;
    if (bot.wait > 0) return;
    bot.wait = L.think * (0.7 + rnd(g) * 0.6);

    var danger = g.notes.filter(function (n) { return n.by !== a.id; });
    function risk(x, y) { return danger.reduce(function (s, n) { var d = hyp(n.x - x, n.y - y); return s + (d < KILL + 14 && n.on < 0 ? 1.4 - d / (KILL + 14) : 0); }, 0); }

    // throw: at where he is going, or around the donut before he gets there
    if (a.ammo > 0 && !foe.dead) {
      var d = hyp(foe.x - a.x, foe.y - a.y), tx, ty;
      var gone = aim(a, foe.x, foe.y).t, f = foe.floor ? { x: foe.x, y: foe.y } : follow(g, foe, foe.vx, foe.vy, gone);
      if (g.donut && rnd(g) < L.bait && hyp(foe.x - g.donut.x, foe.y - g.donut.y) < 230 && !g.notes.some(function (n) { return n.by === a.id && hyp(n.x - g.donut.x, n.y - g.donut.y) < 40; })) { tx = g.donut.x + (rnd(g) - 0.5) * 24; ty = g.donut.y + 16; }
      else if (d < 330 && foe.safe < gone) { tx = foe.x + (f.x - foe.x) * L.lead; ty = foe.y + (f.y - foe.y) * L.lead; }
      if (tx !== undefined && (a.ammo > 1 || d < 200 || rnd(g) < 0.3)) {
        tx += (rnd(g) - 0.5) * 2 * L.miss; ty += (rnd(g) - 0.5) * 2 * L.miss;
        if (!blocked(g.map, a.x, a.y - 8, tx, ty - 8) || rnd(g) < 0.25) toss(g, a.id, tx, ty);
      }
    } else if (!a.ammo && !good && ready(g, a.id) && rnd(g) < 0.3) boom(g, a.id);

    // move: try a handful of launches in my head and take the one that ends well
    if (a.hops < 1 || (!a.floor && !a.wall && a.vy < 60 && rnd(g) < 0.8)) return;
    var here = risk(a.x, a.y), goal = g.donut && (rnd(g) < L.greedy || hyp(a.x - g.donut.x, a.y - g.donut.y) < hyp(foe.x - g.donut.x, foe.y - g.donut.y)) ? g.donut : null;
    if (!goal && !here && rnd(g) < 0.35) return;
    var best = null, bs = 1e9, i;
    for (i = 0; i < 26; i++) {
      var ang = -Math.PI * (0.06 + 0.88 * rnd(g)), v = LAUNCH * (0.45 + 0.55 * rnd(g)), vx = Math.cos(ang) * v, vy = Math.sin(ang) * v, o = follow(g, a, vx, vy, 1.5), s = 0;
      if (goal) { var near = o.pts.reduce(function (m, p) { return Math.min(m, hyp(p[0] - goal.x, p[1] - goal.y)); }, 1e9); s += near < R + 12 ? -120 : Math.min(near, hyp(o.x - goal.x, o.y - goal.y) * 0.9 + 10); }
      else s += Math.abs(hyp(o.x - foe.x, o.y - foe.y) - 170) * 0.6 + rnd(g) * 60;
      s += risk(o.x, o.y) * (L.dodge * 260) + (L.dodge > 0.3 && hyp(o.x - foe.x, o.y - foe.y) < 50 ? 40 : 0);
      if (o.y > H - R - 2 && g.map.ink.some(function (k) { return o.x > k.x - 6 && o.x < k.x + k.w + 6; })) s += 900;
      if (s < bs) { bs = s; best = [vx, vy]; }
    }
    if (here > 0 && rnd(g) > L.dodge && !goal) return;
    if (best && bs < 600) launch(g, a.id, best[0] + (rnd(g) - 0.5) * L.miss * 2, best[1] + (rnd(g) - 0.5) * L.miss * 2);
  }

  root.Sticky = { W: W, H: H, R: R, G: G, LAUNCH: LAUNCH, NOTES: NOTES, ARM: ARM, KILL: KILL, WIN: WIN, HOPS: HOPS, MAPS: MAPS, BOTS: BOTS, newGame: newGame, step: step, events: events, launch: launch, toss: toss, boom: boom, ready: ready, aim: aim, follow: follow, slide: slide, newBot: newBot, botStep: botStep };
})(typeof window === 'undefined' ? module.exports : window);
