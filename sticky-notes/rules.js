/*
  Sticky Notes: the rules, the maps and the bots. No drawing and no sound in here.

  A guy can only do three things: launch(), toss() and boom(). Bots use the same three.
  tick(game, dt) moves everything forward. events(game) says what happened since you last asked.

  Modes: duel (first to 7), team (2v2, first to 10), detention (one life, they keep coming),
  jump (just you, a tall page and a clock).
*/
(function (root) {
  'use strict';

  var VW = 450, VH = 720, R = 10;                      // how much page you see at once, and how big a guy is
  var G = 640, LAUNCH = 470, HOPS = 2;                 // gravity, strongest launch, launches before you must touch something
  var NOTES = 3, ARM = 0.45, RELOAD = 0.7, KILL = 52, PUSH = 112, SHOVE = 560, GUM = 660;
  var BACK = 1.3, SAFE = 1.2, BURST = 0.15, WIN = { duel: 7, team: 10 };

  /* ------------------------------------------------------------------- maps */

  // Shapes are listed for the left half and copied to the right, so both sides are equal.
  function both(w, list) {
    return list.concat(list.filter(function (o) { return o.x + o.w <= w / 2; }).map(function (o) { return { x: w - o.x - o.w, y: o.y, w: o.w, h: o.h, kind: o.kind, turned: true }; }));
  }
  function S(kind, x, y, w, h) { return { kind: kind, x: x, y: y, w: w, h: h || { ruler: 16, pencil: 14, gum: 18 }[kind] || 24 }; }
  function I(x, y, w, h) { return { x: x, y: y, w: w, h: h || 9 }; }
  function corners(w, h) { return [[40, h - R], [w - 40, h - R], [40, 24], [w - 40, 24]]; }

  var MAPS = [
    { name: 'Desk', w: 450, h: 720, spawns: corners(450, 720), ink: [],
      solid: both(450, [S('ruler', 52, 588, 104), S('book', 165, 470, 120), S('ruler', 0, 392, 92), S('eraser', 190, 268, 70), S('pencil', 74, 196, 88), S('stick', 118, 330, 14, 66)]),
      donuts: [[225, 448], [225, 246], [104, 564], [346, 564], [46, 368], [404, 368], [225, 690]] },
    { name: 'Spill', w: 450, h: 720, spawns: corners(450, 720), ink: [I(130, 713, 190, 7)],
      solid: both(450, [S('ruler', 0, 560, 84), S('eraser', 122, 484, 76), S('book', 183, 366, 84), S('pencil', 36, 330, 86), S('eraser', 134, 204, 60, 20)]),
      donuts: [[225, 344], [160, 460], [290, 460], [42, 536], [408, 536], [79, 306], [371, 306]] },
    { name: 'Tower', w: 450, h: 720, spawns: corners(450, 720), ink: [],
      solid: both(450, [S('stick', 218, 420, 14, 190), S('book', 150, 396, 150), S('pencil', 40, 520, 98), S('ruler', 0, 282, 100), S('eraser', 184, 172, 82)]),
      donuts: [[225, 374], [225, 150], [89, 496], [361, 496], [50, 258], [400, 258], [170, 690], [280, 690]] },
    { name: 'Gum', w: 450, h: 720, spawns: [[116, 710], [334, 710], [40, 24], [410, 24]], ink: [],
      solid: both(450, [S('gum', 0, 702, 74), S('gum', 188, 560, 74), S('ruler', 84, 470, 80), S('pencil', 0, 330, 70), S('book', 160, 300, 130), S('eraser', 70, 170, 66)]),
      donuts: [[225, 276], [124, 446], [326, 446], [36, 306], [414, 306], [103, 146], [347, 146], [225, 450]] },
    { name: 'Big', w: 900, h: 980, spawns: corners(900, 980), ink: [I(330, 973, 240, 7)],
      solid: both(900, [S('ruler', 60, 846, 130), S('book', 236, 740, 120), S('eraser', 405, 830, 90), S('ruler', 0, 640, 110), S('stick', 200, 500, 14, 130), S('pencil', 150, 484, 114), S('book', 375, 570, 150), S('gum', 300, 962, 0.1, 0.1),
        S('eraser', 316, 380, 76), S('ruler', 40, 340, 110), S('pencil', 200, 210, 100), S('book', 390, 190, 120), S('gum', 118, 962, 70)]).filter(function (o) { return o.w > 1; }),
      donuts: [[450, 546], [450, 166], [450, 806], [125, 822], [775, 822], [296, 716], [604, 716], [95, 316], [805, 316], [207, 460], [693, 460], [250, 186], [650, 186]] }
  ];

  // Jump pages. The sides are taped, so only solid things give your launches back.
  var COURSES = [
    { name: 'Stairs', w: 450, h: 1700, start: [60, 1690], goal: [225, 84], slick: true, ink: [], tabs: [[125, 520]],
      solid: [S('book', 250, 1490, 130), S('ruler', 50, 1250, 120), S('eraser', 240, 1010, 110), S('book', 60, 520, 130), S('book', 165, 110, 120)],
      words: [[165, 1590, 'swipe up. then swipe again in the air'], [225, 940, 'too far to jump, so:'], [225, 912, '1. sticky at your feet'], [225, 884, '2. jump'], [225, 856, '3. BOOM'], [225, 430, 'same thing again. you got it']] },
    { name: 'Drain', w: 450, h: 2300, start: [75, 2190], goal: [90, 174], slick: true, tabs: [[90, 1760], [120, 1230], [355, 540]],
      ink: [I(0, 2291, 450), I(170, 1514, 250), I(30, 1244, 230), I(170, 345, 150, 12)],
      solid: [S('book', 20, 2200, 110), S('gum', 330, 2060, 90), S('ruler', 40, 1760, 100), S('pencil', 140, 1500, 310), S('pencil', 0, 1230, 300), S('book', 300, 540, 110), S('ruler', 40, 200, 100)],
      words: [[230, 2130, 'black stuff bad. pink stuff bouncy'], [225, 900, 'really send it']] },
    { name: 'Nope', w: 450, h: 3000, start: [225, 2890], goal: [85, 104], slick: true, tabs: [[65, 2050], [230, 1560], [380, 800]],
      ink: [I(0, 2991, 450), I(180, 2450, 270, 12), I(0, 1200, 140, 12), I(310, 1200, 140, 12), I(160, 420, 150, 12), I(0, 700, 120, 12)],
      solid: [S('book', 170, 2900, 110), S('ruler', 20, 2050, 90), S('gum', 350, 1900, 80), S('eraser', 195, 1560, 70), S('stick', 140, 900, 14, 420), S('stick', 296, 900, 14, 420), S('book', 330, 800, 100), S('ruler', 40, 130, 90)],
      words: [[225, 2760, 'two stickies go higher than one'], [225, 1470, 'walls give your jumps back'], [225, 640, 'almost']] }
  ];

  /* ------------------------------------------------------------------- math */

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
  function inInk(map, x, y, r) { return map.ink.some(function (k) { var dx = x - clamp(x, k.x, k.x + k.w), dy = y - clamp(y, k.y, k.y + k.h); return dx * dx + dy * dy < r * r; }); }

  // Moves a round thing, keeps it out of the furniture, and says what it is leaning on.
  var NEAR = 0.7;
  function slide(map, o, r, dt) {
    var hit = { floor: false, wall: 0, roof: false, any: false, on: null };
    o.x += o.vx * dt; o.y += o.vy * dt;
    if (o.x < r + NEAR) { o.x = Math.max(r, o.x); if (map.slick) { if (o.x === r) o.vx = Math.max(0, o.vx); } else hit.wall = -1; }
    if (o.x > map.w - r - NEAR) { o.x = Math.min(map.w - r, o.x); if (map.slick) { if (o.x === map.w - r) o.vx = Math.min(0, o.vx); } else hit.wall = 1; }
    if (o.y < r) { o.y = r; hit.roof = true; } if (o.y > map.h - r - NEAR) { o.y = Math.min(map.h - r, o.y); hit.floor = true; }
    for (var i = 0; i < map.solid.length; i++) {
      var s = map.solid[i], px = clamp(o.x, s.x, s.x + s.w), py = clamp(o.y, s.y, s.y + s.h), dx = o.x - px, dy = o.y - py, d = hyp(dx, dy);
      if (d >= r + NEAR) continue;
      if (d < 0.01) {
        var out = [[o.x - s.x, -1, 0], [s.x + s.w - o.x, 1, 0], [o.y - s.y, 0, -1], [s.y + s.h - o.y, 0, 1]].sort(function (a, b) { return a[0] - b[0]; })[0];
        dx = out[1]; dy = out[2]; o.x += dx * (out[0] + r); o.y += dy * (out[0] + r);
      } else { dx /= d; dy /= d; if (d < r) { o.x = px + dx * r; o.y = py + dy * r; } }
      if (dy < -0.6) { hit.floor = true; hit.on = s; } else if (dy > 0.6) { if (d < r) hit.roof = true; } else hit.wall = dx > 0 ? -1 : 1;
    }
    if (hit.floor && o.vy < -1) { hit.floor = false; hit.on = null; }     // already leaving
    hit.any = hit.floor || hit.roof || !!hit.wall;
    return hit;
  }
  // One step of a guy in the air or on the floor. The dotted line you see while aiming uses this too, so it never lies.
  function glide(map, a, dt) {
    a.vy += G * dt;
    if (a.wall && a.vy > 90) a.vy = 90;                // hang on to walls, slide down slowly
    var hit = slide(map, a, R, dt); hit.speed = a.vy;
    if (hit.floor && hit.on && hit.on.kind === 'gum') { a.vy = -GUM; hit.gum = true; hit.floor = false; }
    if (hit.floor) { if (a.vy > 0) a.vy = 0; a.vx *= Math.pow(0.0009, dt); }
    if (hit.roof && a.vy < 0) a.vy = 0;
    if (hit.wall && a.vx * hit.wall > 0) a.vx = 0;
    a.wall = hit.floor ? 0 : hit.wall; a.floor = hit.floor;
    return hit;
  }
  function fly(map, n, dt) { n.vy += G * 0.72 * dt; return slide(map, n, 5, dt); }

  /* ------------------------------------------------------------------- game */

  function addGuy(g, team, level, spot) {
    var a = { id: g.guys.length, team: team, level: level, x: spot[0], y: spot[1], vx: 0, vy: 0, dead: 0, safe: SAFE, hops: HOPS, ammo: NOTES, load: 0, floor: true, wall: 0, air: 0, flip: spot[0] > g.map.w / 2, pushed: 0, pushedBy: -1, burst: 0, born: 0, armor: 0 };
    g.guys.push(a); if (level >= 0) g.bots.push(newBot(a.id));
    return a;
  }
  // what = { mode, map, level, seed }
  function newGame(what) {
    var jump = what.mode === 'jump', map = jump ? COURSES[what.map % COURSES.length] : MAPS[what.map % MAPS.length], L = what.level || 0, s = jump ? [map.start] : map.spawns;
    var g = { mode: what.mode, map: map, seed: what.seed || 1, time: 0, score: [0, 0], win: WIN[what.mode] || Infinity, winner: -1, guys: [], bots: [], notes: [], happened: [], donut: null, next: jump ? Infinity : 2.5, last: -1, plays: [], tab: -1, falls: 0, combo: 0 };
    addGuy(g, 0, -1, s[0]);
    if (what.mode === 'team') { addGuy(g, 0, 0, [s[0][0] + 50, s[0][1]]); addGuy(g, 1, L, s[1]); addGuy(g, 1, Math.max(0, L - 1), [s[1][0] - 50, s[1][1]]); }
    else if (!jump) addGuy(g, 1, what.mode === 'detention' ? 0 : L, s[1]);
    return g;
  }
  function say(g, e) { e.time = g.time; g.happened.push(e); }
  function events(g) { var e = g.happened; g.happened = []; return e; }
  function against(g, a) { return g.guys.filter(function (b) { return b.team !== a.team && !b.dead; }); }

  function launch(g, id, vx, vy) {
    var a = g.guys[id];
    if (a.dead || g.winner >= 0 || a.hops < 1) return false;
    var v = hyp(vx, vy), k = v > LAUNCH ? LAUNCH / v : 1;
    a.vx = vx * k; a.vy = vy * k; a.hops--; a.floor = false; a.wall = 0; a.pushed = 0; a.air = 0.001; a.burst = BURST;
    if (Math.abs(vx) > 20) a.flip = vx < 0;
    // a quick launch shakes off a sticky that has not set yet
    g.notes.forEach(function (n) { if (n.on === id && n.age < ARM + 0.12) { n.on = -1; n.stuck = false; n.vx = -a.vx * 0.3; n.vy = -120; n.shook = true; say(g, { type: 'shake', x: a.x, y: a.y, id: id }); } });
    say(g, { type: 'launch', id: id, x: a.x, y: a.y, power: Math.min(1, v / LAUNCH) });
    return true;
  }
  function aim(a, x, y) {                              // the throw that lands on (x, y)
    var dx = x - a.x, dy = y - (a.y - 6), t = 0.26 + hyp(dx, dy) / 640;
    return { vx: dx / t, vy: dy / t - G * 0.72 * t / 2, t: t };
  }
  function toss(g, id, x, y) {
    var a = g.guys[id];
    if (a.dead || g.winner >= 0 || a.ammo < 1) return false;
    var v = aim(a, x, y);
    a.ammo--; if (Math.abs(x - a.x) > 8) a.flip = x < a.x;
    g.notes.push({ by: id, team: a.team, x: a.x, y: a.y - 6, vx: v.vx, vy: v.vy, age: 0, stuck: false, on: -1, ox: 0, oy: 0, tilt: rnd(g) - 0.5 });
    say(g, { type: 'toss', id: id, x: a.x, y: a.y });
    return true;
  }
  function ready(g, id) { return g.notes.some(function (n) { return n.by === id && n.age >= ARM; }); }
  function boom(g, id) {
    if (g.winner >= 0 || !ready(g, id)) return false;
    var mine = g.notes.filter(function (n) { return n.by === id && n.age >= ARM; });
    g.notes = g.notes.filter(function (n) { return mine.indexOf(n) < 0; });
    g.combo = 0;
    mine.forEach(function (n, i) { blast(g, n, mine, i); });
    return true;
  }
  function blast(g, n, group, order) {
    say(g, { type: 'boom', x: n.x, y: n.y, by: n.by, team: n.team, order: order });
    g.guys.forEach(function (a) {
      if (a.dead) return;
      var dx = a.x - n.x, dy = a.y - n.y, d = hyp(dx, dy);
      if (d > PUSH || (d > 16 && blocked(g.map, n.x, n.y, a.x, a.y))) return;
      if (a.team !== n.team && d < KILL && a.safe <= 0) {
        if (!a.armor) { die(g, a, n, group); return; }
        a.armor = 0; a.safe = 0.9; say(g, { type: 'saved', id: a.id, x: a.x, y: a.y });
      }
      var k = (1 - d / PUSH) * 0.55 + 0.45; if (d < 1) { dx = 0; dy = -1; d = 1; }
      a.vx = a.vx * 0.35 + dx / d * SHOVE * k; a.vy = Math.min(a.vy, 0) * 0.35 + (dy / d - 0.35) * SHOVE * k;
      a.floor = false; a.wall = 0; a.hops = Math.max(a.hops, 1); a.pushed = 1.2; a.pushedBy = n.team; a.air = a.air || 0.001;
      say(g, { type: 'pushed', id: a.id, x: a.x, y: a.y, own: n.by === a.id });
    });
    // a blast also blows away the other side's stickies, whose ammo comes back by itself
    g.notes = g.notes.filter(function (m) {
      if (m.team === n.team || hyp(m.x - n.x, m.y - n.y) > KILL) return true;
      say(g, { type: 'clear', x: m.x, y: m.y, team: n.team }); return false;
    });
  }

  // Every kill gets a name. That is the point of the whole game. The number is how fancy it is.
  var PLAYS = {
    'STUCK': [1, 'stick one on them'], 'AIRSHOT': [2, 'get them mid-air, not stuck'], 'TRAP': [2, 'with a sticky that was waiting a while'], 'LONG DISTANCE': [1, 'from far away'],
    'BOMB JUMP': [2, 'while you are flying from a blast'], 'DONUT BAIT': [3, 'when they go for the donut'], 'OVERKILL': [2, 'three stickies, one guy'], 'RETURN TO SENDER': [4, 'with their own sticky'],
    'FROM THE GRAVE': [4, 'after you already died'], 'PAYBACK': [2, 'right after you come back'], 'CLUTCH': [2, 'when they only need one more'], 'DOUBLE': [3, 'two guys, one BOOM'], 'TRIPLE': [5, 'three guys, one BOOM'], 'DUNKED': [3, 'blow them into the ink']
  };
  function named(g, a, n, group) {
    var list = [], k = g.guys[n.by], other = g.score[1 - k.team];
    g.combo++;
    if (n.on === a.id) list.push('STUCK');
    else if (a.air > 0.22) list.push('AIRSHOT');
    if (n.returned) list.push('RETURN TO SENDER');
    if (k.dead) list.push('FROM THE GRAVE');
    else {
      if (k.air > 0.3 && k.pushed > 0) list.push('BOMB JUMP');
      if (hyp(k.x - a.x, k.y - a.y) > 310) list.push('LONG DISTANCE');
      if (k.born && g.time - k.born < 2.5) list.push('PAYBACK');
    }
    if (n.age > 3.2 && n.on !== a.id) list.push('TRAP');
    if (g.donut && hyp(a.x - g.donut.x, a.y - g.donut.y) < 46) list.push('DONUT BAIT');
    if (group.filter(function (m) { return hyp(m.x - a.x, m.y - a.y) < KILL; }).length > 2) list.push('OVERKILL');
    if (g.win < 99 && other === g.win - 1) list.push('CLUTCH');
    if (g.combo === 2) list.push('DOUBLE'); if (g.combo > 2) list.push('TRIPLE');
    return list;
  }
  function worth(list) { return list.reduce(function (s, p) { return s + (PLAYS[p] ? PLAYS[p][0] : 0); }, 0); }
  function die(g, a, n, group) {
    var ink = !n, own = ink && !(a.pushed > 0 && a.pushedBy >= 0 && a.pushedBy !== a.team), list = n ? named(g, a, n, group) : [own ? 'SELF OWN' : 'DUNKED'], team = 1 - a.team;
    a.dead = g.mode === 'jump' ? 0.55 : BACK; a.safe = 0; a.armor = 0;
    g.notes = g.notes.filter(function (m) { return m.on !== a.id; });
    if (g.mode === 'jump') { g.falls++; g.notes = []; say(g, { type: 'kill', id: a.id, by: -1, team: 1, x: a.x, y: a.y, plays: [], ink: true, own: true }); return; }
    if (g.winner < 0) g.score[team]++; g.plays.push({ team: team, by: n ? n.by : -1, list: list });
    say(g, { type: 'kill', id: a.id, by: n ? n.by : -1, team: team, x: a.x, y: a.y, plays: list, ink: ink, own: own });
    if (g.mode === 'detention') { if (!a.id) over(g, 1); } else over(g, g.score[team] >= g.win ? team : -1);
  }
  function over(g, side) { if (side >= 0 && g.winner < 0) { g.winner = side; say(g, { type: 'over', side: side }); } }

  function comeBack(g, a) {
    var spot;
    if (g.mode === 'jump') spot = g.tab < 0 ? g.map.start : [g.map.tabs[g.tab][0], g.map.tabs[g.tab][1] - R];
    else { var them = against(g, a); spot = g.map.spawns.slice().sort(function (p, q) { function far(s) { return them.reduce(function (m, b) { return Math.min(m, hyp(b.x - s[0], b.y - s[1])); }, 1e9); } return far(q) - far(p); })[0]; }
    a.dead = 0; a.x = spot[0]; a.y = spot[1]; a.vx = a.vy = 0; a.safe = g.mode === 'jump' ? 0 : SAFE; a.hops = HOPS; a.air = 0; a.pushed = 0; a.pushedBy = -1; a.wall = 0; a.born = g.time; a.flip = a.x > g.map.w / 2; a.load = 0;
    a.ammo = Math.max(0, NOTES - g.notes.filter(function (n) { return n.by === a.id; }).length);
    if (g.mode === 'detention' && a.team) { var k = g.score[0], r = rnd(g); a.level = r < Math.min(0.55, k / 30) ? 2 : r < Math.min(0.95, k / 9) ? 1 : 0; }
    say(g, { type: 'back', id: a.id, x: a.x, y: a.y });
  }

  function step(g, dt) {
    g.time += dt;
    if (g.mode === 'detention' && g.guys.length - 1 < Math.min(4, 1 + Math.floor(g.score[0] / 4))) { var fresh = addGuy(g, 1, 0, [0, 0]); comeBack(g, fresh); }
    g.guys.forEach(function (a) {
      if (a.dead) { a.dead -= dt; if (a.dead <= 0) { a.dead = 0.001; if (g.winner < 0) comeBack(g, a); } return; }
      a.safe = Math.max(0, a.safe - dt); a.pushed = Math.max(0, a.pushed - dt); a.burst = Math.max(0, a.burst - dt);
      var out = g.notes.filter(function (n) { return n.by === a.id; }).length;
      if (a.ammo + out < NOTES) { a.load += dt; if (a.load >= RELOAD) { a.load = 0; a.ammo++; say(g, { type: 'reload', id: a.id }); } } else a.load = 0;
      var was = a.air, hit = glide(g.map, a, dt);
      if (hit.gum) { a.hops = HOPS; a.air = 0.001; say(g, { type: 'gum', id: a.id, x: a.x, y: a.y }); }
      else if (hit.floor) { a.hops = HOPS; if (was > 0.12) say(g, { type: 'land', id: a.id, x: a.x, y: a.y, speed: hit.speed }); }
      else if (hit.wall) { a.hops = Math.max(a.hops, HOPS - 1); if (was > 0.12) say(g, { type: 'grab', id: a.id, x: a.x, y: a.y }); }
      a.air = hit.floor || hit.wall ? 0 : a.air + dt;
      if (hit.floor || hit.wall) a.pushed = Math.min(a.pushed, 0.25);
      if (a.safe <= 0 && g.winner < 0 && inInk(g.map, a.x, a.y, R - 2)) { die(g, a, null); return; }
      if (g.winner >= 0) return;
      if (g.donut && hyp(a.x - g.donut.x, a.y - g.donut.y) < R + 13) {
        if (g.mode === 'detention') { if (!a.team) a.armor = 1; } else g.score[a.team]++;
        say(g, { type: 'donut', id: a.id, team: a.team, x: g.donut.x, y: g.donut.y }); g.donut = null; g.next = g.mode === 'detention' ? 9 : 5;
        if (g.score[a.team] >= g.win) over(g, a.team);
      }
      if (g.mode === 'jump') {
        g.map.tabs.forEach(function (t, i) { if (i > g.tab && a.floor && Math.abs(a.x - t[0]) < 70 && Math.abs(a.y + R - t[1]) < 4) { g.tab = i; say(g, { type: 'tab', x: t[0], y: t[1] }); } });
        if (hyp(a.x - g.map.goal[0], a.y - g.map.goal[1]) < R + 18) { say(g, { type: 'goal', x: g.map.goal[0], y: g.map.goal[1] }); over(g, 0); }
      }
    });
    g.notes.forEach(function (n) {
      n.age += dt;
      if (n.on >= 0) { var a = g.guys[n.on]; n.x = a.x + n.ox; n.y = a.y + n.oy; }
      if (n.age >= ARM && !n.set) { n.set = true; say(g, { type: 'set', x: n.x, y: n.y, by: n.by }); }
      if (n.on >= 0 || n.stuck) return;
      var hit = fly(g.map, n, dt), i, b, d;
      for (i = 0; i < g.guys.length; i++) {
        b = g.guys[i]; if (b.dead || b.team === n.team) continue;
        d = hyp(b.x - n.x, b.y - n.y);
        if (b.burst > 0 && !n.shook && d < R + 14) {   // launched right into it: it is yours now
          var owner = g.guys[n.by], v = aim({ x: n.x, y: n.y + 6 }, owner.x, owner.y);
          n.by = b.id; n.team = b.team; n.vx = v.vx; n.vy = v.vy; n.age = 0; n.set = false; n.returned = true; say(g, { type: 'return', id: b.id, x: n.x, y: n.y }); return;
        }
        if (!n.shook && d < R + 7) {
          b.hops = Math.max(b.hops, 1);                // you always get one chance to shake it off
          n.on = b.id; n.stuck = true; n.ox = (n.x - b.x) * 0.6; n.oy = (n.y - b.y) * 0.6; n.age = Math.min(n.age, 0.1); n.set = false; say(g, { type: 'stuck', id: b.id, by: n.by, x: n.x, y: n.y }); return;
        }
      }
      if (hit.any) { n.stuck = true; n.vx = n.vy = 0; say(g, { type: 'stick', x: n.x, y: n.y, by: n.by }); }
    });
    if (!g.donut && g.winner < 0) {
      g.next -= dt;
      if (g.next <= 0) {
        var spots = g.map.donuts, k; do k = Math.floor(rnd(g) * spots.length); while (k === g.last);
        g.last = k; g.donut = { x: spots[k][0], y: spots[k][1] }; say(g, { type: 'fresh', x: g.donut.x, y: g.donut.y });
      }
    }
  }
  function tick(g, dt) { if (g.winner < 0) g.bots.forEach(function (b) { botStep(g, b, dt); }); step(g, dt); }

  /* ------------------------------------------------------------------- bots */

  // think: seconds between ideas. react: seconds to notice and press. miss: how badly they aim. ret: chance to send your sticky back.
  var BOTS = [
    { name: 'Gary', line: 'ate the glue once', think: 0.85, react: 0.55, miss: 46, lead: 0.2, dodge: 0.15, bait: 0.1, greedy: 1, ret: 0, fly: 0.04, grave: 0 },
    { name: 'Brenda', line: 'has a plan for this', think: 0.42, react: 0.26, miss: 20, lead: 0.8, dodge: 0.6, bait: 0.5, greedy: 0.8, ret: 0.06, fly: 0.2, grave: 0.15 },
    { name: 'Substitute Teacher', line: 'played this in the 90s', think: 0.2, react: 0.12, miss: 7, lead: 1, dodge: 0.93, bait: 0.8, greedy: 0.65, ret: 0.25, fly: 0.2, grave: 0.4 }
  ];
  function newBot(id) { return { id: id, wait: 0.6, press: -1, shake: -1, plan: null, last: null }; }

  // Where would a launch take me? Follow it until it lands. fine is for the line the player sees.
  function follow(g, a, vx, vy, most, fine) {
    var o = { x: a.x, y: a.y, vx: vx, vy: vy, wall: 0 }, pts = [], t = 0, d = fine ? 1 / 90 : 1 / 30, h;
    while (t < most) { h = glide(g.map, o, d); t += d; pts.push([o.x, o.y]); if (t > 0.12 && (h.floor || h.wall || h.gum)) break; }
    o.pts = pts; o.t = t; o.hit = !!h && h.any; return o;
  }
  function hot(g, a, less) {                           // would BOOM get somebody right now?
    return against(g, a).some(function (foe) {
      return foe.safe <= 0 && g.notes.some(function (n) { var d = hyp(n.x - foe.x, n.y - foe.y); return n.by === a.id && n.age >= ARM - 0.05 && d < KILL - less && (d < 16 || !blocked(g.map, n.x, n.y, foe.x, foe.y)); });
    });
  }
  function botStep(g, bot, dt) {
    var a = g.guys[bot.id], L = BOTS[a.level], map = g.map;
    var good = hot(g, a, 5);
    if (a.dead) { if (good && bot.last === null) bot.last = rnd(g) < L.grave; if (good && bot.last && a.dead < BACK - L.react) boom(g, a.id); bot.press = bot.shake = -1; bot.plan = null; return; }
    bot.last = null;
    // finger on the button: only fires after the reaction time has passed
    if (good) { if (bot.press < 0) bot.press = L.react * (0.7 + rnd(g) * 0.6); bot.press -= dt; if (bot.press <= 0 && boom(g, a.id)) bot.press = -1; }
    else bot.press = -1;
    // something is stuck to me!
    var onMe = g.notes.some(function (n) { return n.on === a.id && n.age < ARM; });
    if (onMe && bot.shake < 0) bot.shake = rnd(g) < L.dodge ? L.react * (0.6 + rnd(g) * 0.5) : 99;
    if (!onMe) bot.shake = -1;
    else if ((bot.shake -= dt) <= 0) { launch(g, a.id, (a.x < map.w / 2 ? 1 : -1) * 260, -330); bot.shake = 99; }
    // one coming at me, maybe I can send it back
    if (L.ret && a.hops > 0) g.notes.forEach(function (n) {
      if (n.team === a.team || n.stuck || n.shook || (n.seen || (n.seen = {}))[a.id]) return;
      var d = hyp(n.x - a.x, n.y - a.y); if (d > 58) return;
      n.seen[a.id] = true; if (rnd(g) < L.ret) launch(g, a.id, (n.x - a.x) / d * 330, (n.y - a.y) / d * 330 - 60);
    });
    // in the middle of a bomb jump
    if (bot.plan) {
      var p = bot.plan; p.t += dt;
      if (p.stage === 0 && p.t > ARM - 0.06) { launch(g, a.id, p.vx, -430); p.stage = 1; }
      else if (p.stage === 1 && p.t > ARM + 0.03) { boom(g, a.id); bot.plan = null; bot.wait = Math.max(bot.wait, 0.5); }
      return;
    }
    bot.wait -= dt;
    if (bot.wait > 0) return;
    bot.wait = L.think * (0.7 + rnd(g) * 0.6);

    var danger = g.notes.filter(function (n) { return n.team !== a.team; }), them = against(g, a);
    var foe = them.sort(function (p, q) { return hyp(p.x - a.x, p.y - a.y) - hyp(q.x - a.x, q.y - a.y); })[0];
    function risk(x, y) { return danger.reduce(function (s, n) { var d = hyp(n.x - x, n.y - y); return s + (d < KILL + 14 && n.on < 0 ? 1.4 - d / (KILL + 14) : 0); }, 0); }

    // throw: at where they are going, or around the donut before they get there
    if (a.ammo > 0 && foe) {
      var d = hyp(foe.x - a.x, foe.y - a.y), tx, ty, gone = aim(a, foe.x, foe.y).t, f = foe.floor ? { x: foe.x, y: foe.y } : follow(g, foe, foe.vx, foe.vy, gone), D = g.donut;
      if (D && rnd(g) < L.bait && hyp(foe.x - D.x, foe.y - D.y) < 230 && hyp(a.x - D.x, a.y - D.y) < 420 && !g.notes.some(function (n) { return n.by === a.id && hyp(n.x - D.x, n.y - D.y) < 40; })) { tx = D.x + (rnd(g) - 0.5) * 24; ty = D.y + 16; }
      else if (d < 330 && foe.safe < gone) { tx = foe.x + (f.x - foe.x) * L.lead; ty = foe.y + (f.y - foe.y) * L.lead; }
      if (tx !== undefined && (a.ammo > 1 || d < 200 || rnd(g) < 0.3)) {
        tx += (rnd(g) - 0.5) * 2 * L.miss; ty += (rnd(g) - 0.5) * 2 * L.miss;
        if (!blocked(map, a.x, a.y - 8, tx, ty - 8) || rnd(g) < 0.25) toss(g, a.id, tx, ty);
      }
    } else if (!a.ammo && !good && ready(g, a.id) && rnd(g) < 0.3) boom(g, a.id);

    // move: try a handful of launches in my head and take the one that ends well
    if (a.hops < 1 || (!a.floor && !a.wall && a.vy < 60 && rnd(g) < 0.8)) return;
    var here = risk(a.x, a.y), goal = g.donut && (!foe || rnd(g) < L.greedy || hyp(a.x - g.donut.x, a.y - g.donut.y) < hyp(foe.x - g.donut.x, foe.y - g.donut.y)) ? g.donut : null;
    if (g.mode === 'detention') goal = null;
    if (!goal && !here && rnd(g) < 0.35) return;
    var far = goal || foe;
    if (a.floor && a.ammo > 0 && !here && far && (a.y - far.y > 230 || Math.abs(a.x - far.x) > 330) && rnd(g) < L.fly * 2 && !blocked(map, a.x, a.y, a.x, a.y - 210)) {
      var side = far.x > a.x ? 1 : -1;
      if (toss(g, a.id, a.x - side * 9, a.y + R)) { bot.plan = { t: 0, stage: 0, vx: side * Math.min(200, Math.abs(far.x - a.x) * 0.5) }; return; }
    }
    var best = null, bs = 1e9, i;
    for (i = 0; i < 26; i++) {
      var ang = -Math.PI * (0.06 + 0.88 * rnd(g)), v = LAUNCH * (0.45 + 0.55 * rnd(g)), vx = Math.cos(ang) * v, vy = Math.sin(ang) * v, o = follow(g, a, vx, vy, 1.5), s = 0;
      if (goal) { var near = o.pts.reduce(function (m, q) { return Math.min(m, hyp(q[0] - goal.x, q[1] - goal.y)); }, 1e9); s += near < R + 12 ? -120 : Math.min(near, hyp(o.x - goal.x, o.y - goal.y) * 0.9 + 10); }
      else if (foe) s += Math.abs(hyp(o.x - foe.x, o.y - foe.y) - 170) * 0.6 + rnd(g) * 60 + (o.y > map.h - 40 ? 30 : 0);
      s += risk(o.x, o.y) * (L.dodge * 260) + (foe && L.dodge > 0.3 && hyp(o.x - foe.x, o.y - foe.y) < 50 ? 40 : 0);
      if (inInk(map, o.x, o.y, R + 6)) s += 900;
      if (s < bs) { bs = s; best = [vx, vy]; }
    }
    if (here > 0 && rnd(g) > L.dodge && !goal) return;
    if (best && bs < 800) launch(g, a.id, best[0] + (rnd(g) - 0.5) * L.miss * 2, best[1] + (rnd(g) - 0.5) * L.miss * 2);
  }

  root.Sticky = { VW: VW, VH: VH, R: R, G: G, LAUNCH: LAUNCH, NOTES: NOTES, ARM: ARM, KILL: KILL, WIN: WIN, HOPS: HOPS, MAPS: MAPS, COURSES: COURSES, BOTS: BOTS, PLAYS: PLAYS, worth: worth, newGame: newGame, tick: tick, step: step, events: events, launch: launch, toss: toss, boom: boom, ready: ready, hot: hot, aim: aim, follow: follow, fly: fly, slide: slide, newBot: newBot };
})(typeof window === 'undefined' ? module.exports : window);
