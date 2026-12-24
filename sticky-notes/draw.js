/*
  Sticky Notes: everything you see, hear and touch.
  rules.js knows the game. This file draws it, turns fingers into launches and throws,
  slows time while you aim, and shouts the name of every play.
*/
(function () {
  'use strict';

  var N = window.Sticky, W = N.W, H = N.H, R = N.R;
  var INK = ['#2440c8', '#d3222f'], DARK = ['#1a2f9e', '#a81824'], FONT = '"Patrick Hand","Comic Neue",cursive', FAT = '900 1px "Rubik","Arial Black",sans-serif';
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('c'), ctx = canvas.getContext('2d'), paper = document.createElement('canvas'), marks = document.createElement('canvas');
  var SPEEDS = [['Chill', 0.55], ['Normal', 0.78], ['Chaos', 1]], pace = 0, THINK = 0.1, rate = 0;
  var scale = 1, game = null, bot = null, level = 0, mapPick = 0, running = false, asleep = true, last = 0, extra = 0, now = 0;
  var finger = null, words = [], puffs = [], rings = [], shake = 0, hold = 0, cam = null, trail = [[], []], nope = 0;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var MOVED = 15, FULL = 105;                          // px of wobble that still counts as a tap, and a full-power swipe

  var wins = {}, sound = true;
  try { wins = JSON.parse(localStorage.getItem('sticky.wins') || '{}') || {}; sound = localStorage.getItem('sticky.sound') !== 'off'; pace = Math.min(2, Math.max(0, +localStorage.getItem('sticky.pace') || 0)); } catch (e) { wins = {}; }
  function keep(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* private window: just forget */ } }

  /* ------------------------------------------------------------------ sound */

  var ear = null, noise = null;
  function listen() {
    if (ear || !sound) { if (ear && ear.state === 'suspended') ear.resume(); return; }
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ear = new A(); noise = ear.createBuffer(1, ear.sampleRate, ear.sampleRate);
    var d = noise.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(from, to, long, loud, shape, late) {
    if (!ear || !sound) return;
    var t = ear.currentTime + (late || 0), o = ear.createOscillator(), g = ear.createGain();
    o.type = shape || 'triangle'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + long);
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + long);
    o.connect(g).connect(ear.destination); o.start(t); o.stop(t + long);
  }
  function hiss(long, loud, low) {
    if (!ear || !sound) return;
    var t = ear.currentTime, s = ear.createBufferSource(), f = ear.createBiquadFilter(), g = ear.createGain();
    s.buffer = noise; f.type = 'lowpass'; f.frequency.value = low; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + long);
    s.connect(f).connect(g).connect(ear.destination); s.start(t, Math.random() * 0.5, long);
  }
  var SAY = {
    launch: function () { tone(260, 560, 0.13, 0.07); }, toss: function () { tone(520, 380, 0.08, 0.05); },
    stick: function () { tone(210, 150, 0.05, 0.1, 'square'); }, stuck: function () { tone(880, 880, 0.06, 0.09, 'square'); tone(1175, 1175, 0.1, 0.09, 'square', 0.07); },
    shake: function () { tone(500, 1300, 0.12, 0.08); }, boom: function () { hiss(0.5, 0.42, 560); tone(140, 36, 0.36, 0.36, 'sine'); },
    donut: function () { [660, 880, 990].forEach(function (f, i) { tone(f, f, 0.1, 0.09, 'square', i * 0.07); }); }, fresh: function () { tone(990, 990, 0.08, 0.05, 'square'); },
    yes: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.13, 0.1, 'square', i * 0.08); }); }, no: function () { [330, 262, 196].forEach(function (f, i) { tone(f, f, 0.17, 0.09, 'square', i * 0.12); }); },
    nope: function () { tone(150, 120, 0.09, 0.09, 'square'); }
  };
  function play(name) { if (SAY[name]) SAY[name](); }

  /* ------------------------------------------------------------- the desk */

  function box(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function rough(seed) { var s = seed || 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function longPencil(g, w, h) {                        // lying down, point to the right
    g.fillStyle = '#ff8fa3'; box(g, 0, 0, 14, h, 4); g.fill(); g.fillStyle = '#b9bfcb'; g.fillRect(9, 0, 8, h);
    g.fillStyle = '#f6b81d'; g.fillRect(17, 0, w - 35, h); g.fillStyle = '#ffd458'; g.fillRect(17, 0, w - 35, h * 0.33); g.fillStyle = '#d79a10'; g.fillRect(17, h * 0.72, w - 35, h * 0.28);
    g.fillStyle = '#f3dcb4'; g.beginPath(); g.moveTo(w - 18, 0); g.lineTo(w, h / 2); g.lineTo(w - 18, h); g.fill();
    g.fillStyle = '#30323c'; g.beginPath(); g.moveTo(w - 6, h * 0.33); g.lineTo(w, h / 2); g.lineTo(w - 6, h * 0.67); g.fill();
  }
  var BOOKS = ['Physics, sadly', 'Poems (loud)', 'How to nap'];
  var THINGS = {
    ruler: function (g, w, h) {
      g.fillStyle = '#ffd96b'; box(g, 0, 0, w, h, 2); g.fill(); g.fillStyle = '#ffeaa8'; g.fillRect(0, h * 0.7, w, h * 0.3);
      g.strokeStyle = g.fillStyle = '#5b4a1c'; g.lineWidth = 0.9; g.beginPath();
      for (var i = 1; i * 5 < w; i++) { g.moveTo(i * 5, 0); g.lineTo(i * 5, i % 5 ? 4 : 7); }
      g.stroke(); g.font = '8px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      for (i = 1; i * 25 < w; i++) g.fillText(i, i * 25, h - 2);
    },
    eraser: function (g, w, h) {
      g.fillStyle = '#ff9db0'; box(g, 0, 0, w, h, 6); g.fill(); g.fillStyle = '#2a4bd8'; box(g, w * 0.34, 0, w * 0.66, h, 3); g.fill();
      g.fillStyle = '#fff'; g.fillRect(w * 0.34, h * 0.27, w * 0.66, h * 0.46); g.fillStyle = '#ffffff70'; g.fillRect(6, 3, w - 12, 2.5);
      g.fillStyle = '#2a4bd8'; g.font = h * 0.44 + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('oops', w * 0.67, h * 0.51);
    },
    pencil: longPencil,
    stick: function (g, w, h) { g.save(); g.translate(w, 0); g.rotate(Math.PI / 2); longPencil(g, h, w); g.restore(); },
    book: function (g, w, h, k) {
      g.fillStyle = '#1f8f7a'; box(g, 0, 0, w, h, 4); g.fill(); g.fillStyle = '#fff'; g.fillRect(w - 9, 4, 9, h - 8); g.strokeStyle = '#c9cfdd'; g.lineWidth = 1; g.beginPath();
      for (var i = 1; i < 4; i++) { g.moveTo(w - 9, 4 + i * (h - 8) / 4); g.lineTo(w, 4 + i * (h - 8) / 4); } g.stroke();
      g.fillStyle = '#ffffff30'; g.fillRect(4, 3, w - 16, 3); g.fillStyle = '#fff'; g.font = '14px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(BOOKS[k % BOOKS.length], (w - 9) / 2, h / 2 + 1);
    }
  };
  function drawPaper() {
    var g = paper.getContext('2d'), i, n = rough(77), map = game.map;
    paper.width = marks.width = canvas.width; paper.height = marks.height = canvas.height;
    g.setTransform(scale, 0, 0, scale, 0, 0); g.fillStyle = '#fbfcff'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#cfdcf4'; g.lineWidth = 1; g.beginPath();
    for (i = 18; i < W; i += 18) { g.moveTo(i, 0); g.lineTo(i, H); } for (i = 18; i < H; i += 18) { g.moveTo(0, i); g.lineTo(W, i); } g.stroke();
    map.ink.forEach(function (k) {                      // somebody knocked the ink over
      g.fillStyle = '#1c2036'; g.beginPath(); g.moveTo(k.x - 8, H); g.quadraticCurveTo(k.x - 4, H - 13, k.x + 12, H - 12);
      for (i = 0; i < 6; i++) { var s = k.w / 6; g.quadraticCurveTo(k.x + s * (i + 0.5), H - 12 - 7 * n(), k.x + s * (i + 1) - (i === 5 ? 10 : 0), H - 11 - 4 * n()); }
      g.quadraticCurveTo(k.x + k.w + 5, H - 12, k.x + k.w + 8, H); g.fill();
      [[-24, 3], [k.w + 20, 4], [k.w + 34, 2]].forEach(function (d) { g.beginPath(); g.arc(k.x + d[0], H - 6, d[1], 0, 7); g.fill(); });
      g.fillStyle = '#ffffff30'; g.beginPath(); g.ellipse(k.x + k.w * 0.3, H - 9, 22, 2.4, 0, 0, 7); g.fill();
    });
    map.solid.forEach(function (o, k) {
      g.save(); g.translate(o.x, o.y); g.fillStyle = '#1c203630'; box(g, 3, 5, o.w, o.h, 4); g.fill();
      if (o.turned && o.kind !== 'eraser') { g.translate(o.w, 0); g.scale(-1, 1); }
      if (o.turned && o.kind === 'ruler') { g.scale(-1, 1); g.translate(-o.w, 0); }
      THINGS[o.kind](g, o.w, o.h, k + map.solid.length); g.restore();
    });
  }
  function scorch(x, y, side) {
    var g = marks.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, 0); g.strokeStyle = INK[side]; g.globalAlpha = 0.13; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath();
    for (var i = 0; i < 14; i++) { var a = i / 14 * 6.28 + Math.random() * 0.3, r = 11 + Math.random() * 6; g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r + 10 + Math.random() * 12), y + Math.sin(a) * (r + 10 + Math.random() * 12)); }
    g.stroke();
  }

  /* ------------------------------------------------------------ the people */

  // A guy, drawn around the middle of his body. hair picks who he is.
  function guy(g, a, hair, t) {
    var ink = INK[a.id], run = Math.sin(t * 16) * 3, air = a.air > 0.02, up = a.vy < 0, k = a.wall ? 1 : 0;
    g.save(); g.translate(a.x, a.y); if (a.flip) g.scale(-1, 1);
    if (a.pushed > 0 && air && !calm) g.rotate(t * 11); else if (air) g.rotate(Math.max(-0.5, Math.min(0.5, a.vx * (a.flip ? -1 : 1) / 900)));
    g.strokeStyle = ink; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 2.3; g.beginPath();
    if (air) { g.moveTo(0, 2); g.lineTo(-6, up ? 9 : 5); g.lineTo(-10, up ? 6 : 9); g.moveTo(0, 2); g.lineTo(6, up ? 8 : 6); g.lineTo(8, up ? 13 : 1); g.moveTo(0, -4); g.lineTo(-8, up ? 2 : -9); g.moveTo(0, -4); g.lineTo(9, up ? -8 : -9); }
    else { var w = Math.abs(a.vx) > 25 ? run : 0; g.moveTo(0, 2); g.lineTo(-4 + w, 10); g.moveTo(0, 2); g.lineTo(4 - w, 10); g.moveTo(0, -4); g.lineTo(-6, k ? -9 : 2); g.moveTo(0, -4); g.lineTo(7, k ? -9 : 1); }
    g.moveTo(0, 3); g.lineTo(0, -6); g.stroke();
    g.beginPath(); g.arc(0, -11, 6.4, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke();
    g.fillStyle = ink; g.beginPath(); g.arc(2.6, -11.6, 1.2, 0, 7); g.fill();
    g.beginPath();
    if (hair === -1) { var f = Math.sin(t * 9) * 2; g.lineWidth = 2; g.moveTo(-6, -13); g.quadraticCurveTo(-12, -16 + f, -17, -12 + f); g.moveTo(-6, -12); g.quadraticCurveTo(-11, -11 - f, -15, -7 - f); g.moveTo(-6.2, -13); g.lineTo(6, -14.500); g.stroke(); }
    else if (hair === 0) { g.arc(0, -12.500, 7, Math.PI, 0); g.lineTo(6.500, -12); g.quadraticCurveTo(0, -14, -7, -11); g.fill(); }
    else if (hair === 1) { [[-5, -16], [0, -18.500], [5, -16], [-8, -11.500]].forEach(function (p) { g.moveTo(p[0] + 3.4, p[1]); g.arc(p[0], p[1], 3.4, 0, 7); }); g.fill(); g.lineWidth = 1.4; g.beginPath(); g.arc(3, -11.500, 2.9, 0, 7); g.stroke(); }
    else { g.lineWidth = 1.8; g.moveTo(0.500, -15); g.lineTo(5.500, -13); g.moveTo(-5, -16.500); g.lineTo(-2, -18); g.stroke(); g.beginPath(); g.moveTo(-1.500, -4.500); g.lineTo(1.500, -4.500); g.lineTo(2.400, 2); g.lineTo(0, 4); g.lineTo(-2.400, 2); g.fill(); }
    g.restore();
  }
  function sticky(g, x, y, side, tilt, set, t) {
    g.save(); g.translate(x, y); g.rotate(tilt * 0.8 + (set && !calm ? Math.sin(t * 22) * 0.07 : 0));
    g.fillStyle = '#ffe23d'; g.strokeStyle = INK[side]; g.lineWidth = 2; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-7.500, -7.500); g.lineTo(7.500, -7.500); g.lineTo(7.500, 3.500); g.lineTo(3.500, 7.500); g.lineTo(-7.500, 7.500); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK[side]; g.beginPath(); g.arc(-0.500, 1, 3.300, 0, 7); g.fill(); g.lineWidth = 1.300; g.beginPath(); g.moveTo(1.400, -1.400); g.lineTo(3.400, -4.200); g.stroke();
    if (set && Math.sin(t * 14) > -0.2) { g.fillStyle = '#ff7a00'; g.beginPath(); g.arc(3.900, -4.900, 1.900, 0, 7); g.fill(); }
    g.restore();
  }
  function donut(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#f3b26b'; g.strokeStyle = '#1c2036'; g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#ff8fb5'; g.beginPath(); g.moveTo(-11.500, 0); g.bezierCurveTo(-12, -14, 12, -14, 11.500, 0); g.bezierCurveTo(10, 6, 7, 2, 4, 6); g.bezierCurveTo(1, 9, -2, 3, -5, 6); g.bezierCurveTo(-9, 8, -11, 4, -11.500, 0); g.fill(); g.lineWidth = 1.200; g.stroke();
    g.fillStyle = '#fbfcff'; g.lineWidth = 1.600; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#2440c8'; g.lineCap = 'round'; g.lineWidth = 1.700; g.beginPath(); g.moveTo(-7, -4); g.lineTo(-5.500, -6); g.moveTo(3, -8); g.lineTo(5.500, -7); g.moveTo(8, -1); g.lineTo(7.500, 1.500); g.stroke(); g.restore();
  }

  /* ---------------------------------------------------------------- drawing */

  function text(t, x, y, size, color, fat) {
    ctx.font = fat ? FAT.replace('1px', size + 'px') : size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    var w = ctx.measureText(t).width, k = Math.min(1, (W - 16) / w); if (k < 1) { ctx.font = ctx.font.replace(/[\d.]+px/, size * k + 'px'); w *= k; }
    x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
    ctx.lineWidth = size / 3.6; ctx.strokeStyle = '#fbfcff'; ctx.strokeText(t, x, y); ctx.fillStyle = color; ctx.fillText(t, x, y);
  }
  function swipe() {                                   // what the finger is asking for
    var dx = finger.x - finger.x0, dy = finger.y - finger.y0, d = Math.hypot(dx, dy), v = Math.min(1, d / FULL) * N.LAUNCH;
    return d < 1 ? null : { vx: dx / d * v, vy: dy / d * v, k: Math.min(1, d / FULL) };
  }
  function draw(real, dt) {
    var g = game, me = g.guys[0], i;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (shake > 0 && !calm) ctx.translate((Math.random() - 0.5) * shake * scale, (Math.random() - 0.5) * shake * scale);
    shake = Math.max(0, shake - real * 18);
    if (cam && !calm) {                                // lean in on a kill
      cam.t += real; var z = cam.t < 0.12 ? cam.t / 0.12 : Math.max(0, 1 - (cam.t - 0.5) / 0.3); z = 1 + Math.min(1, z) * 0.28;
      if (cam.t > 0.8) cam = null; else { ctx.translate(cam.x * scale, cam.y * scale); ctx.scale(z, z); ctx.translate(-cam.x * scale, -cam.y * scale); }
    }
    ctx.drawImage(paper, 0, 0); ctx.drawImage(marks, 0, 0); ctx.scale(scale, scale);
    if (g.donut) { ctx.fillStyle = '#ffe23d99'; ctx.beginPath(); ctx.arc(g.donut.x, g.donut.y, 21 + (calm ? 0 : Math.sin(now * 5) * 2), 0, 7); ctx.fill(); donut(ctx, g.donut.x, g.donut.y + (calm ? 0 : Math.sin(now * 3) * 2), 1); }
    g.notes.forEach(function (n) {                     // the ring is exactly how far it kills
      var set = n.age >= N.ARM; ctx.strokeStyle = INK[n.by]; ctx.globalAlpha = set ? 0.42 : 0.16; ctx.lineWidth = 1.6; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(n.x, n.y, N.KILL, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      if (set) { ctx.globalAlpha = 0.07; ctx.fillStyle = INK[n.by]; ctx.fill(); } ctx.globalAlpha = 1;
    });
    rings = rings.filter(function (r) { r.t += dt; if (r.t > 0.3) return false; var k = r.t / 0.3; ctx.globalAlpha = 1 - k; ctx.fillStyle = k < 0.35 ? '#ffe23d' : '#fff'; ctx.strokeStyle = INK[r.side]; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); for (i = 0; i < 24; i++) { var a = i / 24 * 6.283, q = N.KILL * (0.55 + 0.5 * k) * (i % 2 ? 0.78 : 1.08); ctx[i ? 'lineTo' : 'moveTo'](r.x + Math.cos(a) * q, r.y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; return true; });
    g.guys.forEach(function (a) {
      var T = trail[a.id]; if (a.dead) { T.length = 0; return; }
      if (dt > 0) { T.push([a.x, a.y]); if (T.length > 13) T.shift(); }
      if (a.air && T.length > 2) { ctx.strokeStyle = INK[a.id]; ctx.lineCap = 'round'; for (i = 1; i < T.length; i++) { ctx.globalAlpha = i / T.length * 0.3; ctx.lineWidth = i / T.length * 4; ctx.beginPath(); ctx.moveTo(T[i - 1][0], T[i - 1][1]); ctx.lineTo(T[i][0], T[i][1]); ctx.stroke(); } ctx.globalAlpha = 1; }
      if (a.safe > 0 && Math.sin(now * 26) > 0) ctx.globalAlpha = 0.35;
      guy(ctx, a, a.id ? level : -1, now); ctx.globalAlpha = 1;
    });
    g.notes.forEach(function (n) { sticky(ctx, n.x, n.y, n.by, n.tilt, n.age >= N.ARM, now); });
    if (finger && !me.dead) aiming(me);
    puffs = puffs.filter(function (p) { p.t += dt; if (p.t >= p.long) return false; var k = p.t / p.long; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = 1 - k; if (p.bit) { ctx.strokeStyle = p.color; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke(); } else { ctx.strokeStyle = p.color; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + k), 0, 7); ctx.fill(); ctx.stroke(); } ctx.globalAlpha = 1; return true; });
    var mine = g.notes.some(function (n) { return n.on === 0; });
    if (mine && !me.dead) text(g.notes.some(function (n) { return n.on === 0 && n.age < N.ARM + 0.1; }) ? 'SWIPE!!' : 'uh oh', me.x, me.y - 36, 22, INK[1], true);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    words = words.filter(function (w) { w.t += real; if (w.t < 0) return true; if (w.t >= w.long) return false; var pop = calm ? 1 : Math.min(1, w.t / 0.09) * (1 + 0.25 * Math.max(0, 1 - w.t / 0.2)); ctx.globalAlpha = Math.min(1, (w.long - w.t) * 4); text(w.say, w.x, w.y - (calm ? 0 : w.t * 10), w.size * pop, w.color, w.fat); ctx.globalAlpha = 1; return true; });
    if (asleep) { text('swipe to jump, tap to throw', W / 2, 98, 27, '#1a2f9e'); text('nothing moves until you do', W / 2, 128, 20, '#1a2f9e'); }
    if (me.dead) text('back in a sec', W / 2, 40, 20, '#1a2f9e');
  }
  function aiming(me) {
    var i;
    if (finger.moved) {
      var s = swipe(); if (!s) return;
      var can = me.hops > 0, o = N.follow(game, me, s.vx, s.vy, 1.3);
      ctx.fillStyle = can ? '#2440c8' : '#8b93a8';
      for (i = 1; i < o.pts.length; i += 2) { ctx.globalAlpha = 1 - i / o.pts.length * 0.6; ctx.beginPath(); ctx.arc(o.pts[i][0], o.pts[i][1], 2.8, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(o.x, o.y, R + 3, 0, 7); ctx.stroke();
      if (!can) text('touch something first', me.x, me.y - 34, 18, '#5b6278');
      return;
    }
    if (performance.now() - finger.since < 130) return;
    var v = N.aim(me, finger.x, finger.y), p = { x: me.x, y: me.y - 6, vx: v.vx, vy: v.vy }, ok = me.ammo > 0; ctx.fillStyle = ok ? '#1c2036' : '#8b93a8';
    for (i = 0; i < 60; i++) { p.vy += N.G * 0.72 / 40; var h = N.slide(game.map, p, 5, 1 / 40); if (i % 2) { ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, 7); ctx.fill(); } if (h.any) break; }
    ctx.strokeStyle = ok ? INK[0] : '#8b93a8'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(p.x, p.y, N.KILL, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    if (!ok) text('no stickies left', me.x, me.y - 34, 18, '#5b6278');
  }

  /* ------------------------------------------------------------ what happens */

  function shout(say, x, y, color, size, fat, late, long) { words.push({ say: say, x: x, y: y, color: color, size: size, fat: fat, t: -(late || 0), long: long || 1.2 }); }
  function react(e) {
    var i, a;
    if (e.type === 'boom') {
      rings.push({ x: e.x, y: e.y, t: 0, side: e.by }); scorch(e.x, e.y, e.by); shake = Math.min(12, shake + 7);
      for (i = 0; i < 10; i++) { a = i / 10 * 6.28; puffs.push({ x: e.x + Math.cos(a) * 14, y: e.y + Math.sin(a) * 14, vx: Math.cos(a) * 90, vy: Math.sin(a) * 80, r: 9, t: 0, long: 0.45, color: INK[e.by] }); }
    } else if (e.type === 'kill') {
      hold = 0.16; cam = { x: e.x, y: e.y, t: 0 };
      for (i = 0; i < 16; i++) { a = Math.random() * 6.28; puffs.push({ bit: true, x: e.x, y: e.y, vx: Math.cos(a) * (80 + Math.random() * 190), vy: Math.sin(a) * 190 - 90, g: 520, t: 0, long: 0.8, color: e.ink ? '#1c2036' : INK[e.id] }); }
      var y = Math.max(70, Math.min(H - 140, e.y - 60)), c = INK[e.by], list = e.plays;
      if (!list.length) shout(['got him', 'boom', 'bye'][Math.floor(Math.random() * 3)], e.x, y, c, 30, true);
      list.forEach(function (p, k) { shout(p + (k === list.length - 1 ? '!' : ''), e.x, y + k * 38, c, list.length > 2 ? 32 : 38, true, k * 0.16, 1.35 + k * 0.1); });
      score(); play(e.by === 0 ? 'yes' : 'no');
      if (e.id === 0) finger = null;
      return;
    } else if (e.type === 'launch') { for (i = 0; i < 4; i++) puffs.push({ x: e.x + (i - 1.5) * 5, y: e.y + 9, vx: (i - 1.5) * 26, vy: 14, r: 5, t: 0, long: 0.3, color: '#8b93a8' }); if (e.id) return; }
    else if (e.type === 'donut') { shout(e.id ? 'he ate it' : 'yum +1', e.x, e.y - 22, INK[e.id], 24); score(); }
    else if (e.type === 'stuck') shout('stuck!', e.x, e.y - 24, INK[1 - e.id], 19, false, 0, 0.7);
    else if (e.type === 'shake') shout(e.id ? 'he shook it off' : 'shook it off!', e.x, e.y - 30, INK[e.id], 19, false, 0, 0.8);
    else if (e.type === 'over') { setTimeout(finish, 1300); return; }
    play(e.type);
  }

  /* ----------------------------------------------------------------- fingers */

  function at(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  canvas.addEventListener('pointerdown', function (e) {
    if (!running || finger || game.winner >= 0) return;
    e.preventDefault(); listen(); var p = at(e);
    finger = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, since: performance.now(), moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!finger || e.pointerId !== finger.id) return;
    var p = at(e); finger.x = p.x; finger.y = p.y;
    if (Math.hypot(p.x - finger.x0, p.y - finger.y0) > MOVED) finger.moved = true;
  });
  function up(e) {
    if (!finger || e.pointerId !== finger.id) return;
    var f = finger, p = at(e), done; f.x = p.x; f.y = p.y;
    var s = f.moved ? swipe() : null; finger = null;
    if (e.type === 'pointercancel' || !running || game.guys[0].dead) return;
    if (f.moved) { if (!s || s.k < 0.14) return; done = N.launch(game, 0, s.vx, s.vy); } else done = N.toss(game, 0, p.x, p.y);
    if (done) { asleep = false; N.events(game).forEach(react); } else { play('nope'); nope = 0.3; }
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  function press(e) {
    if (e) e.preventDefault(); listen();
    if (!running || game.winner >= 0 || game.guys[0].dead) return;
    if (N.boom(game, 0)) { asleep = false; N.events(game).forEach(react); } else play('nope');
  }
  $('boom').addEventListener('pointerdown', press);
  document.addEventListener('touchmove', function (e) { if (!e.target.closest || !e.target.closest('.page')) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', function (e) {
    if (!game || !$('title').hidden) return;
    if (e.key === ' ' && running && !e.repeat) press(e);
    if (e.key === 'Escape' || e.key === 'p') { if (running) pause(); else if (!$('note').hidden && game.winner < 0) resume(); }
  });

  /* ---------------------------------------------------------------- screens */

  function score() { $('sb').textContent = game.score[0]; $('sr').textContent = game.score[1]; }
  function chrome() {
    var a = game.guys[0], out = game.notes.filter(function (n) { return n.by === 0; }).length, set = N.ready(game, 0) && !a.dead, el = $('boom');
    el.classList.toggle('on', set); $('out').textContent = out ? out + ' out there' : '';
    [].forEach.call($('ammo').children, function (c, i) { c.className = i < a.ammo ? 'full' : ''; });
  }
  function size() {
    var f = $('field').getBoundingClientRect(), w = Math.min(f.width, f.height * W / H, 640);
    if (w < 40) return;
    canvas.style.width = w + 'px'; canvas.style.height = w * H / W + 'px';
    var s = w / W * Math.min(window.devicePixelRatio || 1, 2.5);
    if (Math.abs(s - scale) < 0.001 && canvas.width > 300) return;
    scale = s; canvas.width = Math.round(W * s); canvas.height = Math.round(H * s);
    if (game) drawPaper();
  }
  function begin(lv) {
    listen(); level = lv; game = N.newGame(mapPick, Math.floor(Math.random() * 1e9)); bot = N.newBot(1, lv);
    words = []; puffs = []; rings = []; trail = [[], []]; finger = null; extra = 0; hold = 0; cam = null; asleep = true; rate = 0;
    $('title').hidden = true; $('note').hidden = true; $('game').removeAttribute('aria-hidden'); $('who').textContent = N.BOTS[lv].name.split(' ').pop();
    size(); drawPaper(); score(); running = true; last = 0;
  }
  function home() { running = false; $('note').hidden = true; $('title').hidden = false; $('game').setAttribute('aria-hidden', 'true'); foes(); }
  function note(head, line, one, two, lost) {
    running = false; finger = null; $('nh').textContent = head; $('np').textContent = line; $('stats').textContent = '';
    $('n1').textContent = one[0]; $('n1').onclick = one[1]; $('n2').textContent = two[0]; $('n2').onclick = two[1]; $('note').classList.toggle('lost', !!lost); $('note').hidden = false;
  }
  function resume() { $('note').hidden = true; running = true; last = 0; listen(); }
  function pause() { if (running && game.winner < 0) note('Paused', 'everyone hold that pose', ['Back to it', resume], ['Give up', home]); }
  function finish() {
    if (!game || game.winner < 0 || !running) return;
    var won = game.winner === 0, name = N.BOTS[level].name, count = {}, best = [];
    if (won) { wins[level] = (wins[level] || 0) + 1; keep('sticky.wins', JSON.stringify(wins)); }
    note(won ? 'You win' : 'You lost', game.score[0] + ' to ' + game.score[1] + (won ? '. ' + name + ' wants the bin moved.' : '. ' + name + ' is drawing a moustache on you.'), ['Again', function () { begin(level); }], ['Pick someone else', home], !won);
    game.plays[0].forEach(function (list) { if (list.length > best.length) best = list; list.forEach(function (p) { count[p] = (count[p] || 0) + 1; }); });
    var rows = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; }).slice(0, 5).map(function (p) { return [p.toLowerCase(), 'x' + count[p]]; });
    if (best.length > 1) rows.unshift(['best play', best.join(' + ').toLowerCase()]);
    if (!rows.length) rows = [['plays', 'none yet. next one']];
    rows.forEach(function (r) { var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = r[0]; b.textContent = r[1]; li.append(a, b); $('stats').append(li); });
  }
  var FACES = [
    '<path d="M14 26C13 10 51 9 50 27C52 46 44 56 32 56S12 46 14 26Z" fill="#fff"/><path d="M12 27C10 6 54 5 52 27C44 24 40 21 35 22S20 24 12 27Z" fill="#d3222f"/><circle cx="25" cy="34" r="2.2" fill="#d3222f"/><circle cx="41" cy="32" r="3.4"/><path d="M26 46C30 42 37 42 40 46C36 50 30 50 26 46Z" fill="#d3222f"/>',
    '<path d="M15 28C14 12 50 12 49 28C50 46 43 56 32 56S14 46 15 28Z" fill="#fff"/><path d="M14 30C8 8 30 4 33 12C40 4 58 10 50 32C46 22 42 20 32 19S18 22 14 30Z" fill="#d3222f"/><circle cx="24.500" cy="33" r="6.500" fill="#fff"/><circle cx="40" cy="33" r="6.500" fill="#fff"/><path d="M31 32H33.500M18 31L14 29M46.500 31L50 29M27 47C30 49 35 49 38 46"/><circle cx="25" cy="33" r="1.700" fill="#d3222f"/><circle cx="39.500" cy="33" r="1.700" fill="#d3222f"/>',
    '<path d="M14 24C14 8 50 8 50 24L48 42C46 52 40 56 32 56S18 52 16 42Z" fill="#fff"/><path d="M14 22C18 12 26 12 30 10M50 22C46 12 38 12 34 10M19 27L29 32M45 27L35 32M26 48H39M23 40l2 1M41 40l-2 1" stroke-width="3.200"/><path d="M22 34H28M36 34H42"/><path d="M29 56L32 60L35 56M32 60L29 66H35Z" fill="#d3222f"/>'
  ];
  function foes() {
    $('foes').textContent = '';
    N.BOTS.forEach(function (o, i) {
      var el = document.createElement('button');
      el.innerHTML = '<svg viewBox="4 2 56 66" fill="none" stroke="#d3222f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + FACES[i] + '</svg><span></span><small></small>';
      el.children[1].textContent = o.name; el.children[2].textContent = wins[i] ? 'beaten ' + wins[i] + (wins[i] === 1 ? ' time' : ' times') : o.line; if (wins[i]) el.children[2].className = 'won';
      el.onclick = function () { begin(i); }; $('foes').append(el);
    });
  }
  function pills(id, names, on, pick) {
    names.forEach(function (n, i) { var el = document.createElement('button'); el.textContent = n; el.setAttribute('aria-pressed', String(i === on)); el.onclick = function () { pick(i); [].forEach.call($(id).children, function (c, k) { c.setAttribute('aria-pressed', String(k === i)); }); }; $(id).append(el); });
  }
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    if (!running || !game) return;
    var goal = SPEEDS[pace][1] * (finger && !game.guys[0].dead ? THINK : 1);
    rate += (goal - rate) * Math.min(1, dt * (goal < rate ? 22 : 9));     // brakes fast, speeds up gently
    hold = Math.max(0, hold - dt);
    var slow = asleep || hold > 0 ? 0 : dt * rate; now += asleep ? dt * 0.5 : slow; extra += slow;
    while (extra >= 1 / 90) { extra -= 1 / 90; N.botStep(game, bot, 1 / 90); N.step(game, 1 / 90); N.events(game).forEach(react); if (hold > 0) { extra = 0; break; } }
    draw(dt, slow); chrome();
  }

  $('pause').onclick = pause;
  $('snd').onclick = function () { sound = !sound; keep('sticky.sound', sound ? 'on' : 'off'); $('snd').textContent = 'Sound: ' + (sound ? 'on' : 'off'); if (sound) { listen(); play('donut'); } };
  $('snd').textContent = 'Sound: ' + (sound ? 'on' : 'off');
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  [].forEach.call(document.querySelectorAll('#how canvas'), function (c) {
    c.width = 138; c.height = 114; var g = c.getContext('2d'); g.scale(3, 3);
    if (c.dataset.k === 'swipe') guy(g, { id: 0, x: 24, y: 25, vx: 200, vy: -200, air: 1, pushed: 0 }, -1, 1);
    else if (c.dataset.k === 'note') { g.translate(23, 19); g.scale(1.5, 1.5); sticky(g, 0, 0, 0, 0.2, true, 1); }
    else { g.translate(23, 19); g.fillStyle = '#ffe23d'; g.strokeStyle = '#d3222f'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath(); for (var i = 0; i < 18; i++) { var a = i / 18 * 6.283, r = i % 2 ? 9 : 17; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }
  });
  new ResizeObserver(size).observe($('field'));
  foes(); pills('maps', N.MAPS.map(function (m) { return m.name; }), 0, function (i) { mapPick = i; }); pills('pace', SPEEDS.map(function (s) { return s[0]; }), pace, function (i) { pace = i; keep('sticky.pace', i); });
  requestAnimationFrame(frame);
  window.__sticky = { get game() { return game; }, get rate() { return rate; }, get asleep() { return asleep; }, get finger() { return finger; }, set bot(v) { bot = v; }, begin: begin, N: N, wake: function () { asleep = false; } };
})();
