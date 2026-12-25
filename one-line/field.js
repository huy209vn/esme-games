/*
  One Line: the board, and the part that knows what can be figured out.

  Minesweeper with no coin flips:
    - if a square can be proved safe from what you can see, opening it is always fine
    - if nothing on the board can be proved safe, any square is a free pick (unless it is surely a mine)
    - if something could be proved safe and you guessed anyway, the guess is a mine

  To keep that promise the mines you cannot see may quietly move, but never against a number you can see.
*/
(function (root) {
  'use strict';

  function make(w, h, m, random) {
    var n = w * h, near = [], x, y, i, j;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var list = []; for (j = -1; j < 2; j++) for (i = -1; i < 2; i++) if ((i || j) && x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) list.push((y + j) * w + x + i); near.push(list); }
    return { w: w, h: h, m: m, n: n, near: near, random: random || Math.random, mine: new Uint8Array(n), num: new Int8Array(n), open: new Uint8Array(n), flag: new Uint8Array(n), proof: new Uint8Array(n), opened: 0, started: false, dead: -1, why: '', won: false, fresh: true, free: false };
  }
  function shuffle(g, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(g.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ------------------------------------------------- what can be figured out */

  // proof: 0 not sure, 1 surely safe, 2 surely a mine. Once something is proved it stays proved.
  function clues(g) {
    var out = [], c, i, d;
    for (c = 0; c < g.n; c++) {
      if (!g.open[c] || !g.num[c]) continue;
      var S = [], k = g.num[c];
      for (i = 0; i < g.near[c].length; i++) { d = g.near[c][i]; if (g.open[d]) continue; if (g.proof[d] === 2) k--; else if (!g.proof[d]) S.push(d); }
      if (S.length) out.push({ S: S, k: k, at: c });
    }
    return out;
  }
  // The quick rules people use: one number alone, and two numbers next to each other.
  function quick(g) {
    var again = true;
    function mark(list, v) { list.forEach(function (d) { if (!g.proof[d]) { g.proof[d] = v; again = true; } }); }
    while (again) {
      again = false; var C = clues(g), by = {}, a, b, i;
      for (a = 0; a < C.length; a++) { if (C[a].k === 0) mark(C[a].S, 1); else if (C[a].k === C[a].S.length) mark(C[a].S, 2); by[C[a].at] = C[a]; }
      if (again) continue;
      for (i = 0; i < C.length && !again; i++) {
        var A = C[i], ax = A.at % g.w, ay = Math.floor(A.at / g.w);
        for (var dy = -2; dy < 3; dy++) for (var dx = -2; dx < 3; dx++) {
          if (ax + dx < 0 || ax + dx >= g.w || !(b = by[(ay + dy) * g.w + ax + dx]) || b === A) continue;
          var onlyB = b.S.filter(function (d) { return A.S.indexOf(d) < 0; }); if (onlyB.length === b.S.length) continue;
          if (b.k - A.k === onlyB.length && onlyB.length) { mark(onlyB, 2); mark(A.S.filter(function (d) { return b.S.indexOf(d) < 0; }), 1); }
        }
      }
    }
  }

  var LF = [0]; for (var q = 1; q < 1200; q++) LF[q] = LF[q - 1] + Math.log(q);
  function choose(n, k) { return k < 0 || k > n || n < 0 ? 0 : Math.exp(LF[n] - LF[k] - LF[n - k]); }
  function conv(a, b) { var out = new Array(a.length + b.length - 1).fill(0); for (var i = 0; i < a.length; i++) if (a[i]) for (var j = 0; j < b.length; j++) if (b[j]) out[i + j] += a[i] * b[j]; return out; }

  // Everything at once: every way the hidden mines could be laid out, counted without listing them one by one.
  // force = { c, v } asks "and what if square c is (not) a mine?"
  function count(g, force) {
    var C = clues(g), cells = [], c, i, j, sure = 0;
    for (c = 0; c < g.n; c++) if (!g.open[c]) { if (g.proof[c] === 2) sure++; else if (!g.proof[c]) cells.push(c); }
    if (force) C.push({ S: [force.c], k: force.v, at: -1 });
    var on = {}; C.forEach(function (con, k) { con.S.forEach(function (d) { (on[d] || (on[d] = [])).push(k); }); });
    var groups = [], keyed = {}, loose = [];
    cells.forEach(function (d) { if (!on[d]) { loose.push(d); return; } var key = on[d].join(); if (!keyed[key]) { keyed[key] = { cells: [], cons: on[d] }; groups.push(keyed[key]); } keyed[key].cells.push(d); });
    // split into parts that do not touch each other
    var boss = C.map(function (_, k) { return k; }); function top(k) { while (boss[k] !== k) k = boss[k] = boss[boss[k]]; return k; }
    groups.forEach(function (G) { G.cons.forEach(function (k) { boss[top(k)] = top(G.cons[0]); }); });
    var parts = {}; groups.forEach(function (G) { var t = top(G.cons[0]); (parts[t] || (parts[t] = [])).push(G); });
    parts = Object.keys(parts).map(function (t) { return walk(C, parts[t]); });
    var R = g.m - sure, F = loose.length, before = [[1]], after = [[1]];
    for (i = 0; i < parts.length; i++) before.push(conv(before[i], parts[i].ways));
    for (i = parts.length - 1; i >= 0; i--) after.unshift(conv(parts[i].ways, after[0]));
    return { parts: parts, loose: loose, R: R, F: F, before: before, after: after, all: after[0] };
  }
  // One part: go through its squares in order, only remembering what the numbers still need.
  function walk(C, G) {
    var left = G.slice(), order = [], live = {}, i, room = {}, size = 0;
    G.forEach(function (x) { size += x.cells.length; x.cons.forEach(function (k) { room[k] = (room[k] || 0) + x.cells.length; }); });
    var cap = Object.assign({}, room);
    while (left.length) {                               // next: whatever opens the fewest new numbers and finishes the most
      var best = 0, score = 1e9;
      left.forEach(function (x, k) { var s = 0; x.cons.forEach(function (q) { if (!live[q]) s += 2; if (cap[q] === x.cells.length) s -= 1.5; }); if (order.length && !x.cons.some(function (q) { return live[q]; })) s += 50; if (s < score) { score = s; best = k; } });
      var x = left.splice(best, 1)[0]; order.push(x); x.cons.forEach(function (q) { live[q] = true; cap[q] -= x.cells.length; });
    }
    var start = {}; Object.keys(room).forEach(function (k) { start[k] = C[k].k; });
    var layers = [new Map([['', { need: start, pre: [1], out: [] }]])], space = Object.assign({}, room);
    for (i = 0; i < order.length; i++) {
      var X = order[i], s = X.cells.length, next = new Map(); X.cons.forEach(function (k) { space[k] -= s; });
      var alive = Object.keys(room).filter(function (k) { return space[k] > 0 && space[k] < room[k]; });
      layers[i].forEach(function (st) {
        for (var v = 0; v <= s; v++) {
          var ok = true, need = Object.assign({}, st.need), k;
          for (var z = 0; z < X.cons.length; z++) { k = X.cons[z]; need[k] -= v; if (need[k] < 0 || need[k] > space[k]) { ok = false; break; } }
          if (!ok) continue;
          var key = ''; for (z = 0; z < alive.length; z++) key += need[alive[z]] + ',';
          var to = next.get(key); if (!to) next.set(key, to = { need: need, pre: [], out: [] });
          var ways = choose(s, v); st.out.push({ v: v, to: to, ways: ways });
          for (z = 0; z < st.pre.length; z++) if (st.pre[z]) to.pre[z + v] = (to.pre[z + v] || 0) + st.pre[z] * ways;
        }
      });
      layers.push(next);
    }
    layers[order.length].forEach(function (st) { st.suf = [1]; });
    for (i = order.length - 1; i >= 0; i--) layers[i].forEach(function (st) { st.suf = []; st.out.forEach(function (e) { for (var z = 0; z < e.to.suf.length; z++) if (e.to.suf[z]) st.suf[z + e.v] = (st.suf[z + e.v] || 0) + e.to.suf[z] * e.ways; }); });
    var first = layers[0].get(''), total = []; for (i = 0; i <= size; i++) total.push(first.suf[i] || 0);
    return { order: order, layers: layers, ways: total, first: first };
  }
  function fits(M, i) {                                 // how many ways the rest of the board works if part i holds t mines
    var others = conv(M.before[i], M.after[i + 1]);
    return function (t) { var s = 0; for (var k = 0; k < others.length; k++) if (others[k]) s += others[k] * choose(M.F, M.R - t - k); return s; };
  }
  function full(g) {
    quick(g);
    var M = count(g), some = 0, none = 0, k;
    M.parts.forEach(function (P, pi) {
      var fit = fits(M, pi), memo = P.ways.map(function (w, t) { return w ? fit(t) : 0; });
      P.order.forEach(function (X, li) {
        var can0 = false, can1 = false, s = X.cells.length;
        P.layers[li].forEach(function (st) {
          st.out.forEach(function (e) {
            if (e.v === 0 ? can0 : e.v === s ? can1 : can0 && can1) return;
            for (var a = 0; a < st.pre.length; a++) if (st.pre[a]) for (var b = 0; b < e.to.suf.length; b++) if (e.to.suf[b] && memo[a + b + e.v] > 0) { if (e.v < s) can0 = true; if (e.v > 0) can1 = true; return; }
          });
        });
        if (can0 !== can1) X.cells.forEach(function (d) { g.proof[d] = can1 ? 2 : 1; });
      });
    });
    if (M.F) {
      for (k = 0; k < M.all.length; k++) if (M.all[k]) { some += M.all[k] * choose(M.F - 1, M.R - k - 1); none += M.all[k] * choose(M.F - 1, M.R - k); }
      if (!some !== !none) M.loose.forEach(function (d) { g.proof[d] = some ? 2 : 1; });
    }
  }
  function sureOnes(g) { var out = []; for (var c = 0; c < g.n; c++) if (!g.open[c] && g.proof[c] === 1) out.push(c); return out; }
  function pick(g, weights) { var sum = weights.reduce(function (a, b) { return a + (b || 0); }, 0), r = g.random() * sum, i; for (i = 0; i < weights.length; i++) { r -= weights[i] || 0; if (weights[i] && r <= 0) return i; } for (i = weights.length - 1; i >= 0; i--) if (weights[i]) return i; return -1; }

  // Lay the unseen mines out again, with square c a mine or not, and every number still true.
  function relay(g, c, v) {
    var M = count(g, { c: c, v: v }), R = M.R, i, d;
    for (d = 0; d < g.n; d++) if (!g.open[d]) g.mine[d] = g.proof[d] === 2 ? 1 : 0;
    for (i = 0; i < M.parts.length; i++) {
      var P = M.parts[i], rest = M.after[i + 1], t = pick(g, P.ways.map(function (w, t2) { if (!w) return 0; var s = 0; for (var k = 0; k < rest.length; k++) if (rest[k]) s += rest[k] * choose(M.F, R - t2 - k); return w * s; }));
      if (t < 0) return false;
      R -= t; var st = P.first;
      P.order.forEach(function (X) { var e = st.out[pick(g, st.out.map(function (o) { return o.ways * (o.to.suf[t - o.v] || 0); }))]; shuffle(g, X.cells.slice()).slice(0, e.v).forEach(function (q) { g.mine[q] = 1; }); t -= e.v; st = e.to; });
    }
    shuffle(g, M.loose.slice()).slice(0, R).forEach(function (q) { g.mine[q] = 1; });
    return g.mine[c] === v;
  }

  /* ------------------------------------------------------------------ moves */

  function show(g, c, out) {                            // open c, and everything around it if it is empty
    var todo = [c], i, k;
    while (todo.length) {
      c = todo.pop(); if (g.open[c]) continue;
      for (k = i = 0; i < g.near[c].length; i++) k += g.mine[g.near[c][i]];
      g.open[c] = 1; g.flag[c] = 0; g.num[c] = k; g.proof[c] = 1; g.opened++; out.push(c);
      if (!k) for (i = 0; i < g.near[c].length; i++) if (!g.open[g.near[c][i]]) todo.push(g.near[c][i]);
    }
    g.fresh = true;
  }
  // Open one square. Gives back the squares that opened. Look at g.dead and g.won after.
  function open(g, c) {
    var out = [];
    if (g.dead >= 0 || g.won || g.open[c] || g.flag[c]) return out;
    if (!g.started) {
      var spots = []; for (var d = 0; d < g.n; d++) if (d !== c && g.near[c].indexOf(d) < 0) spots.push(d);
      shuffle(g, spots).slice(0, g.m).forEach(function (q) { g.mine[q] = 1; }); g.started = true;
    } else {
      if (g.proof[c] !== 1) quick(g);
      if (!g.proof[c]) full(g);
      if (g.proof[c] === 2) { g.dead = c; g.why = 'mine'; return out; }
      if (!g.proof[c]) {
        if (sureOnes(g).length) { if (!g.mine[c]) relay(g, c, 1); g.dead = c; g.why = 'guess'; return out; }
        if (g.mine[c]) relay(g, c, 0);
      }
    }
    show(g, c, out);
    if (g.opened === g.n - g.m) g.won = true;
    return out;
  }
  // Is there really nothing left to figure out? Then every square that is not surely a mine is free.
  function look(g) {
    if (!g.fresh || !g.started || g.dead >= 0 || g.won) { if (g.dead >= 0 || g.won || !g.started) g.free = false; return g.free; }
    g.fresh = false; quick(g); if (!sureOnes(g).length) full(g);
    return g.free = !sureOnes(g).length;
  }
  function around(g, c) { return g.near[c].reduce(function (s, d) { return s + (g.flag[d] ? 1 : 0); }, 0); }
  // How much work the board was: one for each empty patch, one for each number not touching one.
  function work(g) {
    var seen = new Uint8Array(g.n), v = 0, c, num = [];
    for (c = 0; c < g.n; c++) num.push(g.mine[c] ? -1 : g.near[c].reduce(function (s, d) { return s + g.mine[d]; }, 0));
    for (c = 0; c < g.n; c++) if (num[c] === 0 && !seen[c]) { v++; var todo = [c]; while (todo.length) { var d = todo.pop(); if (seen[d]) continue; seen[d] = 1; if (num[d] === 0) g.near[d].forEach(function (e) { if (!seen[e]) todo.push(e); }); } }
    for (c = 0; c < g.n; c++) if (num[c] > 0 && !seen[c]) v++;
    return v;
  }
  root.Field = { make: make, open: open, look: look, around: around, work: work, sure: sureOnes, quick: quick, full: full, relay: relay };
})(typeof window === 'undefined' ? module.exports : window);
