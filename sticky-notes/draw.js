/*
  Sticky Notes: everything you see and touch.
  rules.js knows the game and sound.js makes the noise. This file draws the page, turns fingers into
  launches and throws, slows time while you aim, follows you around, and replays your best kill.
*/
(function () {
  'use strict';

  var N = window.Sticky, Z = window.Noise, VW = N.VW, UNDER = 26, SHEET = N.VH + UNDER, VH = SHEET, R = N.R, STEP = 1 / 90;
  var INK = ['#2440c8', '#d3222f'], FONT = '"Patrick Hand","Comic Neue",cursive', FAT = '900 1px "Rubik","Arial Black",sans-serif';
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('c'), ctx = canvas.getContext('2d'), sheets = [], shade = null;
  var SPEEDS = [['Chill', 0.55], ['Normal', 0.78], ['Chaos', 1]], THINK = 0.1, MOVED = 15, FULL = 105;     // px of wobble that is still a tap, and a full-power swipe
  var scale = 1, game = null, setup = { mode: 'duel', map: 0, level: 0 }, running = false, asleep = true, last = 0, extra = 0, now = 0, rate = 0, mood = -1;
  var cam = { x: 0, y: 0 }, was = [], finger = null, words = [], puffs = [], rings = [], shake = 0, hold = 0, zoom = null, trail = {}, landed = {}, warned = false;
  var tape = [], tick2 = 0, clip = null, best = null, show = null, ghost = null, path = [], pathNext = 0;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

  // What this phone remembers. If it can't, the game just forgets.
  function load(key, other) { try { var v = JSON.parse(localStorage.getItem('sticky.' + key)); return v === null || typeof v !== typeof other ? other : v; } catch (e) { return other; } }
  function keep(key, value) { try { localStorage.setItem('sticky.' + key, JSON.stringify(value)); } catch (e) { /* private window */ } }
  var wins = load('wins', {}), tally = load('plays', {}), times = load('times', {}), ghosts = load('ghosts', {}), most = load('detention', 0), pace = Math.min(2, Math.max(0, load('pace', 0))), fxOn = load('fx', true), tuneOn = load('tune', true);
  setup.mode = { duel: 1, team: 1, detention: 1, jump: 1 }[load('mode', 'duel')] ? load('mode', 'duel') : 'duel';
  Z.set(fxOn, tuneOn);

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
    gum: function (g, w, h) {
      g.fillStyle = '#ff62b0'; g.beginPath(); g.moveTo(2, h); g.bezierCurveTo(-3, h * 0.3, 6, -3, w * 0.3, 1); g.bezierCurveTo(w * 0.5, 4, w * 0.6, -3, w * 0.76, 1); g.bezierCurveTo(w + 1, 2, w + 2, h * 0.5, w - 1, h); g.closePath(); g.fill();
      g.strokeStyle = '#c92f83'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#ffffffb0'; box(g, w * 0.14, 4, w * 0.26, 3.2, 1.6); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(w / 2 - 5, h * 0.72); g.lineTo(w / 2, h * 0.42); g.lineTo(w / 2 + 5, h * 0.72); g.stroke();
    },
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
  function pool(g, k, map) {                            // ink. do not touch
    var n = rough(Math.round(k.x + k.y) + 5), i, s, steps = Math.max(3, Math.round(k.w / 32));
    g.fillStyle = '#1c2036';
    if (k.y + k.h >= map.h - 1) {
      g.beginPath(); g.moveTo(k.x - 8, map.h); g.quadraticCurveTo(k.x - 4, k.y - 6, k.x + 12, k.y - 4); s = k.w / steps;
      for (i = 0; i < steps; i++) g.quadraticCurveTo(k.x + s * (i + 0.5), k.y - 5 - 7 * n(), k.x + s * (i + 1) - (i === steps - 1 ? 10 : 0), k.y - 3 - 4 * n());
      g.quadraticCurveTo(k.x + k.w + 5, k.y - 4, k.x + k.w + 8, map.h); g.fill();
    } else {
      box(g, k.x, k.y, k.w, k.h, k.h / 2); g.fill();
      for (i = 0; i < steps; i++) { var x = k.x + 6 + n() * (k.w - 12), l = 5 + n() * 13, r = 2.2 + n() * 2; g.fillRect(x - r * 0.6, k.y + k.h - 2, r * 1.2, l); g.beginPath(); g.arc(x, k.y + k.h - 2 + l, r, 0, 7); g.fill(); }
    }
    g.fillStyle = '#ffffff38'; box(g, k.x + 10, k.y + 1.5, Math.min(46, k.w * 0.3), 2.2, 1); g.fill();
  }
  function furnish(g, map) {
    map.ink.forEach(function (k) { pool(g, k, map); });
    map.solid.forEach(function (o, k) {
      g.save(); g.translate(o.x, o.y); g.fillStyle = '#1c203630'; box(g, 3, 5, o.w, o.h, 4); g.fill();
      if (o.turned && o.kind !== 'eraser' && o.kind !== 'ruler' && o.kind !== 'gum') { g.translate(o.w, 0); g.scale(-1, 1); }
      THINGS[o.kind](g, o.w, o.h, k); g.restore();
    });
  }
  // The page is cut into sheets one screen tall, so even the tallest one stays sharp.
  function drawPaper() {
    var map = game.map, tall = map.h + UNDER, count = Math.ceil(tall / SHEET), i, k, g;
    sheets = [];
    for (k = 0; k < count; k++) {
      var c = document.createElement('canvas'), y = k * SHEET; c.width = Math.ceil(map.w * scale); c.height = Math.ceil(Math.min(SHEET, tall - y) * scale);
      g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, -y * scale); g.fillStyle = '#fbfcff'; g.fillRect(0, y, map.w, SHEET);
      g.strokeStyle = '#cfdcf4'; g.lineWidth = 1; g.beginPath();
      for (i = 18; i < map.w; i += 18) { g.moveTo(i, y); g.lineTo(i, y + SHEET); } for (i = Math.ceil(y / 18) * 18; i < y + SHEET; i += 18) { g.moveTo(0, i); g.lineTo(map.w, i); } g.stroke();
      if (map.slick) { g.fillStyle = '#9fd0ea'; g.fillRect(0, y, 5, SHEET); g.fillRect(map.w - 5, y, 5, SHEET); g.fillStyle = '#ffffffa0'; for (i = y; i < y + SHEET; i += 46) { g.fillRect(1, i, 1.5, 26); g.fillRect(map.w - 2.5, i, 1.5, 26); } }
      (map.words || []).forEach(function (w) { g.font = '23px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a2f9e'; g.fillText(w[2], Math.max(g.measureText(w[2]).width / 2 + 12, w[0]), w[1]); });
      furnish(g, map);
      if (y + SHEET > map.h) {                             // the bottom of the page, and what is under it
        var n = rough(9); g.fillStyle = '#e9edf8'; g.fillRect(0, map.h, map.w, UNDER); g.strokeStyle = '#9aa6cf'; g.lineWidth = 1.4; g.beginPath(); for (i = -20; i < map.w; i += 9) { g.moveTo(i + n() * 3, tall); g.lineTo(i + 16 + n() * 5, map.h + 3); } g.stroke();
        g.strokeStyle = '#1c2036'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, map.h + 1); for (i = 30; i <= map.w + 30; i += 30) g.lineTo(i, map.h + 1 + (n() - 0.5) * 1.4); g.stroke();
      }
      sheets.push({ y: y, h: Math.min(SHEET, tall - y), paper: c, marks: null });
    }
  }
  function onSheets(y, reach, draw) {                   // marks that stay on the page
    sheets.forEach(function (s) {
      if (y + reach < s.y || y - reach > s.y + s.h) return;
      if (!s.marks) { s.marks = document.createElement('canvas'); s.marks.width = s.paper.width; s.marks.height = s.paper.height; }
      var g = s.marks.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, -s.y * scale); g.save(); draw(g); g.restore();
    });
  }
  function scorch(x, y, side) {
    var lines = []; for (var i = 0; i < 14; i++) { var a = i / 14 * 6.28 + Math.random() * 0.3, r = 11 + Math.random() * 6, q = r + 10 + Math.random() * 12; lines.push([x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * q, y + Math.sin(a) * q]); }
    onSheets(y, 40, function (g) { g.strokeStyle = INK[side]; g.globalAlpha = 0.13; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); lines.forEach(function (l) { g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); }); g.stroke(); });
  }
  function stain(x, y, color) {
    var dots = [[x, y, 7]]; for (var i = 0; i < 11; i++) { var a = Math.random() * 6.28, d = 5 + Math.random() * 24; dots.push([x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + Math.random() * 4 * (1 - d / 34)]); }
    onSheets(y, 40, function (g) { g.fillStyle = color; g.globalAlpha = 0.32; g.beginPath(); dots.forEach(function (p) { g.moveTo(p[0] + p[2], p[1]); g.arc(p[0], p[1], p[2], 0, 7); }); g.fill(); });
  }

  /* ------------------------------------------------------------ the people */

  // A guy, drawn around the middle of his body. a.level picks who he is, and -1 is you.
  function guy(g, a, t, press) {
    var ink = INK[a.team], run = Math.sin(t * 16) * 3, air = a.air > 0.02, up = a.vy < 0, k = a.wall ? 1 : 0, tall = air && !calm ? 1 + Math.min(0.2, Math.abs(a.vy) / 3200) : 1 - (press || 0) * 0.32;
    g.save(); g.translate(a.x, a.y + (air ? 0 : R * (1 - tall))); g.scale(1.16 / tall * (a.flip ? -1 : 1), 1.16 * tall);
    if (a.pushed > 0 && air && !calm) g.rotate(t * 11); else if (air) g.rotate(Math.max(-0.5, Math.min(0.5, a.vx * (a.flip ? -1 : 1) / 900)));
    g.strokeStyle = ink; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 2.3; g.beginPath();
    if (air) { g.moveTo(0, 1); g.lineTo(-6, up ? 8 : 4); g.lineTo(-10, up ? 5 : 8); g.moveTo(0, 1); g.lineTo(6, up ? 7 : 5); g.lineTo(8, up ? 12 : 0); g.moveTo(0, -5); g.lineTo(-8, up ? 1 : -10); g.moveTo(0, -5); g.lineTo(9, up ? -9 : -10); }
    else { var w = Math.abs(a.vx) > 25 ? run : 0; g.moveTo(0, 1); g.lineTo(-4 + w, 8.5); g.moveTo(0, 1); g.lineTo(4 - w, 8.5); g.moveTo(0, -5); g.lineTo(-6, k ? -10 : 1); g.moveTo(0, -5); g.lineTo(7, k ? -10 : 0); }
    g.moveTo(0, 2); g.lineTo(0, -7); g.stroke();
    g.beginPath(); g.arc(0, -12, 6.4, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke();
    g.fillStyle = ink; g.beginPath(); g.arc(2.6, -12.6, 1.2, 0, 7); g.fill(); g.translate(0, -1);
    g.beginPath();
    if (a.level === -1) { var f = Math.sin(t * 9) * 2; g.lineWidth = 2; g.moveTo(-6, -13); g.quadraticCurveTo(-12, -16 + f, -17, -12 + f); g.moveTo(-6, -12); g.quadraticCurveTo(-11, -11 - f, -15, -7 - f); g.moveTo(-6.2, -13); g.lineTo(6, -14.5); g.stroke(); }
    else if (a.level === 0) { g.arc(0, -12.5, 7, Math.PI, 0); g.lineTo(6.5, -12); g.quadraticCurveTo(0, -14, -7, -11); g.fill(); }
    else if (a.level === 1) { [[-5, -16], [0, -18.5], [5, -16], [-8, -11.5]].forEach(function (p) { g.moveTo(p[0] + 3.4, p[1]); g.arc(p[0], p[1], 3.4, 0, 7); }); g.fill(); g.lineWidth = 1.4; g.beginPath(); g.arc(3, -11.5, 2.9, 0, 7); g.stroke(); }
    else { g.lineWidth = 1.8; g.moveTo(0.5, -15); g.lineTo(5.5, -13); g.moveTo(-5, -16.5); g.lineTo(-2, -18); g.stroke(); g.beginPath(); g.moveTo(-1.5, -4.5); g.lineTo(1.5, -4.5); g.lineTo(2.4, 2); g.lineTo(0, 4); g.lineTo(-2.4, 2); g.fill(); }
    if (a.armor) donut(g, 0, -22, 0.62);
    g.restore();
  }
  function sticky(g, x, y, side, tilt, set, t) {
    g.save(); g.translate(x, y); g.rotate(tilt * 0.8 + (set && !calm ? Math.sin(t * 22) * 0.07 : 0));
    g.fillStyle = '#ffe23d'; g.strokeStyle = INK[side]; g.lineWidth = 2; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-7.5, -7.5); g.lineTo(7.5, -7.5); g.lineTo(7.5, 3.5); g.lineTo(3.5, 7.5); g.lineTo(-7.5, 7.5); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK[side]; g.beginPath(); g.arc(-0.5, 1, 3.3, 0, 7); g.fill(); g.lineWidth = 1.3; g.beginPath(); g.moveTo(1.4, -1.4); g.lineTo(3.4, -4.2); g.stroke();
    if (set && Math.sin(t * 14) > -0.2) { g.fillStyle = '#ff7a00'; g.beginPath(); g.arc(3.9, -4.9, 1.9, 0, 7); g.fill(); }
    g.restore();
  }
  function donut(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#f3b26b'; g.strokeStyle = '#1c2036'; g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#ff8fb5'; g.beginPath(); g.moveTo(-11.5, 0); g.bezierCurveTo(-12, -14, 12, -14, 11.5, 0); g.bezierCurveTo(10, 6, 7, 2, 4, 6); g.bezierCurveTo(1, 9, -2, 3, -5, 6); g.bezierCurveTo(-9, 8, -11, 4, -11.5, 0); g.fill(); g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#fbfcff'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#2440c8'; g.lineCap = 'round'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-7, -4); g.lineTo(-5.5, -6); g.moveTo(3, -8); g.lineTo(5.5, -7); g.moveTo(8, -1); g.lineTo(7.5, 1.5); g.stroke(); g.restore();
  }
  function box5(g, x, y, t) {                           // the box of donuts at the top of a jump page
    g.save(); g.translate(x, y + (calm ? 0 : Math.sin(t * 3) * 1.5)); g.fillStyle = '#ffe23d99'; g.beginPath(); g.arc(0, 0, 32 + (calm ? 0 : Math.sin(t * 5) * 2), 0, 7); g.fill();
    donut(g, -9, -6, 0.72); donut(g, 9, -6, 0.72); g.fillStyle = '#fff'; g.strokeStyle = '#1c2036'; g.lineWidth = 2; box(g, -22, -4, 44, 20, 3); g.fill(); g.stroke(); g.fillStyle = '#d3222f'; g.font = '14px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('mine', 0, 7); g.restore();
  }

  /* ---------------------------------------------------------------- drawing */

  function text(t, x, y, size, color, fat) {            // in screen places, and never off the edge
    ctx.font = fat ? FAT.replace('1px', size + 'px') : size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    var w = ctx.measureText(t).width, k = Math.min(1, (VW - 16) / w); if (k < 1) { ctx.font = ctx.font.replace(/[\d.]+px/, size * k + 'px'); w *= k; }
    x = Math.max(w / 2 + 6, Math.min(VW - w / 2 - 6, x));
    ctx.lineWidth = size / 3.6; ctx.strokeStyle = '#fbfcff'; ctx.strokeText(t, x, y); ctx.fillStyle = color; ctx.fillText(t, x, y);
  }
  function swipe() {                                    // what the finger is asking for
    var dx = finger.x - finger.x0, dy = finger.y - finger.y0, d = Math.hypot(dx, dy), v = Math.min(1, d / FULL) * N.LAUNCH;
    return d < 1 ? null : { vx: dx / d * v, vy: dy / d * v, k: Math.min(1, d / FULL) };
  }
  function follow(x, y, k) {
    var m = game.map, tx = Math.max(0, Math.min(m.w - VW, x - VW / 2)), ty = Math.max(0, Math.min(m.h + UNDER - VH, y - VH * 0.56));
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  }
  // Time can be nearly stopped, so guys are drawn between two steps of the rules. Otherwise slow time looks like a slideshow.
  function between(list, old, k) { return list.map(function (a, i) { var o = old[i]; if (!o || o.key !== (a.born === undefined ? a : a.born) || Math.abs(o.x - a.x) + Math.abs(o.y - a.y) > 60) return a; var b = Object.create(a); b.x = o.x + (a.x - o.x) * k; b.y = o.y + (a.y - o.y) * k; return b; }); }

  function draw(real, dt, view, playing) {
    var me = view.guys[0], i, x0 = cam.x, y0 = cam.y, slow = playing ? 0 : Math.max(0, 1 - rate / SPEEDS[pace][1]);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fbfcff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (shake > 0 && !calm) ctx.translate((Math.random() - 0.5) * shake * scale, (Math.random() - 0.5) * shake * scale);
    shake = Math.max(0, shake - real * 18);
    if (zoom && !calm) {                                // lean in on a kill
      zoom.t += real; var z = zoom.t < 0.12 ? zoom.t / 0.12 : Math.max(0, 1 - (zoom.t - 0.45) / 0.25); z = 1 + Math.min(1, z) * (finger ? 0.06 : 0.24);
      if (zoom.t > 0.7) zoom = null; else { var zx = (zoom.x - x0) * scale, zy = (zoom.y - y0) * scale; ctx.translate(zx, zy); ctx.scale(z, z); ctx.translate(-zx, -zy); }
    }
    sheets.forEach(function (s) { if (s.y > y0 + VH || s.y + s.h < y0) return; var px = -x0 * scale, py = (s.y - y0) * scale; ctx.drawImage(s.paper, px, py); if (s.marks) ctx.drawImage(s.marks, px, py); });
    ctx.scale(scale, scale); ctx.translate(-x0, -y0);
    if (view.mode === 'jump') {
      view.map.tabs.forEach(function (t, k) { var on = k <= view.tab; ctx.strokeStyle = '#1c2036'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(t[0] + 38, t[1]); ctx.lineTo(t[0] + 38, t[1] - 34); ctx.stroke(); ctx.fillStyle = on ? '#ffe23d' : '#fff'; ctx.beginPath(); ctx.moveTo(t[0] + 38, t[1] - 34); ctx.lineTo(t[0] + 58, t[1] - 27 + (on && !calm ? Math.sin(now * 6) * 1.5 : 0)); ctx.lineTo(t[0] + 38, t[1] - 19); ctx.closePath(); ctx.fill(); ctx.stroke(); });
      if (view.winner < 0) box5(ctx, view.map.goal[0], view.map.goal[1], now);
      if (ghost && !playing) { var gp = ghost[Math.min(ghost.length - 1, Math.floor(view.time * 10))], gq = ghost[Math.min(ghost.length - 1, Math.floor(view.time * 10) + 1)], gk = view.time * 10 % 1; ctx.globalAlpha = 0.28; guy(ctx, { team: 0, level: -1, x: gp[0] + (gq[0] - gp[0]) * gk, y: gp[1] + (gq[1] - gp[1]) * gk, vx: (gq[0] - gp[0]) * 10, vy: (gq[1] - gp[1]) * 10, air: Math.abs(gq[1] - gp[1]) > 2 ? 1 : 0, flip: gq[0] < gp[0] }, now); ctx.globalAlpha = 1; }
    }
    if (view.donut) { ctx.fillStyle = '#ffe23d99'; ctx.beginPath(); ctx.arc(view.donut.x, view.donut.y, 21 + (calm ? 0 : Math.sin(now * 5) * 2), 0, 7); ctx.fill(); donut(ctx, view.donut.x, view.donut.y + (calm ? 0 : Math.sin(now * 3) * 2), 1); }
    view.notes.forEach(function (n) {                   // the ring is exactly how far it kills
      var set = n.age >= N.ARM; ctx.strokeStyle = INK[n.team]; ctx.globalAlpha = set ? 0.42 : 0.16; ctx.lineWidth = 1.6; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(n.x, n.y, N.KILL, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      if (set) { ctx.globalAlpha = 0.07; ctx.fillStyle = INK[n.team]; ctx.fill(); } ctx.globalAlpha = 1;
    });
    rings = rings.filter(function (r) { r.t += dt; if (r.t > 0.3) return false; var k = r.t / 0.3; ctx.globalAlpha = 1 - k; ctx.fillStyle = k < 0.35 ? '#ffe23d' : '#fff'; ctx.strokeStyle = INK[r.side]; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); for (i = 0; i < 24; i++) { var a = i / 24 * 6.283 + r.turn, q = N.KILL * (0.55 + 0.5 * k) * (i % 2 ? 0.78 : 1.08); ctx[i ? 'lineTo' : 'moveTo'](r.x + Math.cos(a) * q, r.y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; return true; });
    view.guys.forEach(function (a) {
      var T = trail[a.id] || (trail[a.id] = []); if (a.dead) { T.length = 0; return; }
      if (dt > 0) { T.push([a.x, a.y, now]); while (T.length && now - T[0][2] > 0.17) T.shift(); }
      if (a.air && T.length > 2) { ctx.strokeStyle = a.burst > 0 ? '#f2b900' : INK[a.team]; ctx.lineCap = 'round'; for (i = 1; i < T.length; i++) { if (Math.abs(T[i][0] - T[i - 1][0]) + Math.abs(T[i][1] - T[i - 1][1]) > 90) continue; ctx.globalAlpha = i / T.length * (a.burst > 0 ? 0.7 : 0.3); ctx.lineWidth = i / T.length * (a.burst > 0 ? 6 : 4); ctx.beginPath(); ctx.moveTo(T[i - 1][0], T[i - 1][1]); ctx.lineTo(T[i][0], T[i][1]); ctx.stroke(); } ctx.globalAlpha = 1; }
      if (a.safe > 0 && Math.sin(now * 26) > 0) ctx.globalAlpha = 0.35;
      landed[a.id] = Math.max(0, (landed[a.id] || 0) - dt * 6); guy(ctx, a, now, landed[a.id]); ctx.globalAlpha = 1;
      if (view.mode === 'team' && !a.id) { ctx.fillStyle = INK[0]; ctx.beginPath(); ctx.moveTo(a.x - 5, a.y - 36); ctx.lineTo(a.x + 5, a.y - 36); ctx.lineTo(a.x, a.y - 29); ctx.fill(); }
    });
    view.notes.forEach(function (n) { sticky(ctx, n.x, n.y, n.team, n.tilt, n.age >= N.ARM, now); });
    if (!playing && finger && !me.dead) aiming(game.guys[0], me);
    puffs = puffs.filter(function (p) { p.t += dt; if (p.t >= p.long) return false; var k = p.t / p.long; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = 1 - k; if (p.bit) { ctx.strokeStyle = p.color; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke(); } else { ctx.strokeStyle = p.color; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + k), 0, 7); ctx.fill(); ctx.stroke(); } ctx.globalAlpha = 1; return true; });

    ctx.setTransform(scale, 0, 0, scale, 0, 0);         // from here on, things pinned to the screen
    if (slow > 0.05 && !asleep) { if (!shade) { shade = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.3, VW / 2, VH / 2, VH * 0.66); shade.addColorStop(0, '#1c2f9c00'); shade.addColorStop(1, '#1c2f9c66'); } ctx.globalAlpha = slow; ctx.fillStyle = shade; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
    if (!playing) {
      view.guys.forEach(function (a) { if (a.team && !a.dead) arrow(a.x - x0, a.y - y0, INK[1]); });
      if (view.donut) arrow(view.donut.x - x0, view.donut.y - y0, '#e8609a');
      if (!me.dead && view.notes.some(function (n) { return n.on === 0; })) text(view.notes.some(function (n) { return n.on === 0 && n.age < N.ARM + 0.1; }) ? 'SWIPE!!' : 'uh oh', me.x - x0, Math.max(24, me.y - y0 - 44), 24, INK[1], true);
    }
    words = words.filter(function (w) { w.t += real; if (w.t < 0) return true; if (!w.said) { w.said = true; if (w.step !== undefined) Z.play('pop', { step: w.step }); } if (w.t >= w.long) return false; var pop = calm ? 1 : Math.min(1, w.t / 0.09) * (1 + 0.25 * Math.max(0, 1 - w.t / 0.2)); ctx.globalAlpha = Math.min(1, (w.long - w.t) * 4); text(w.say, w.x - x0, Math.max(26, Math.min(VH - 26, w.y - y0)) - (calm ? 0 : w.t * 10), w.size * pop, w.color, w.fat); ctx.globalAlpha = 1; return true; });
    if (playing) return;
    if (asleep) { var jump = view.mode === 'jump'; text(jump ? 'the donuts are up there' : 'swipe to jump, tap to throw', VW / 2, 98, 27, '#1a2f9e'); text(jump ? 'the clock starts when you do' : 'nothing moves until you do', VW / 2, 128, 20, '#1a2f9e'); }
    if (me.dead && view.winner < 0 && view.mode !== 'jump') { text('back in a sec', VW / 2, 40, 20, '#1a2f9e'); if (N.ready(game, 0)) text('your stickies still work', VW / 2, 66, 20, INK[0]); }
  }
  function arrow(x, y, color) {                         // somebody is over there
    if (x > -8 && x < VW + 8 && y > -8 && y < VH + 8) return;
    var cx = Math.max(20, Math.min(VW - 20, x)), cy = Math.max(20, Math.min(VH - 20, y)), a = Math.atan2(y - cy, x - cx);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillStyle = color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-7, -10); ctx.lineTo(-2, 0); ctx.lineTo(-7, 10); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
  }
  function aiming(a, me) {
    var i;
    if (finger.moved) {
      var s = swipe(); if (!s) return;
      if (s.k < 0.16) { label(me, 'let go to cancel'); return; }
      var can = a.hops > 0, o = N.follow(game, a, s.vx, s.vy, 1.3, true);
      ctx.fillStyle = can ? '#2440c8' : '#8b93a8';
      for (i = 4; i < o.pts.length; i += 6) { ctx.globalAlpha = 1 - i / o.pts.length * 0.6; ctx.beginPath(); ctx.arc(o.pts[i][0], o.pts[i][1], 2.8, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2.2; if (o.hit) { ctx.beginPath(); ctx.arc(o.x, o.y, R + 3, 0, 7); ctx.stroke(); }
      if (!can) label(me, 'touch something first');
      return;
    }
    if (performance.now() - finger.since < 130) return;
    var v = N.aim(a, finger.x + cam.x, finger.y + cam.y), p = { x: a.x, y: a.y - 6, vx: v.vx, vy: v.vy }, ok = a.ammo > 0; ctx.fillStyle = ok ? '#1c2036' : '#8b93a8';
    for (i = 1; i < 220; i++) { var h = N.fly(game.map, p, STEP); if (i % 5 === 0) { ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, 7); ctx.fill(); } if (h.any) break; }
    ctx.strokeStyle = ok ? INK[0] : '#8b93a8'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(p.x, p.y, N.KILL, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    if (!ok) label(me, 'no stickies left');
  }
  function label(me, say) { ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0); text(say, me.x - cam.x, Math.max(20, me.y - cam.y - 42), 18, '#5b6278'); ctx.restore(); }

  /* ------------------------------------------------------------ what happens */

  function shout(say, x, y, color, size, fat, o) { o = o || {}; words.push({ say: say, x: x, y: y, color: color, size: size, fat: fat, t: -(o.late || 0), long: o.long || 1.2, step: o.step }); }
  function bang(e) {
    var i, a; rings.push({ x: e.x, y: e.y, t: 0, side: e.team, turn: Math.random() }); shake = Math.min(13, shake + 7);
    for (i = 0; i < 10; i++) { a = i / 10 * 6.28; puffs.push({ x: e.x + Math.cos(a) * 14, y: e.y + Math.sin(a) * 14, vx: Math.cos(a) * 90, vy: Math.sin(a) * 80, r: 9, t: 0, long: 0.45, color: INK[e.team] }); }
  }
  function burst(e, color) { for (var i = 0; i < 18; i++) { var a = Math.random() * 6.28; puffs.push({ bit: true, x: e.x, y: e.y, vx: Math.cos(a) * (80 + Math.random() * 190), vy: Math.sin(a) * 190 - 90, g: 520, t: 0, long: 0.8, color: color }); } }
  function react(e) {
    var i, mine = e.id === 0, o = { pan: (e.x - cam.x - VW / 2) / VW * 1.3, power: e.power, speed: e.speed, big: e.order }, near = e.x === undefined || (e.x > cam.x - 80 && e.x < cam.x + VW + 80 && e.y > cam.y - 80 && e.y < cam.y + VH + 80);
    if (e.type === 'boom') { bang(e); scorch(e.x, e.y, e.team); Z.play('boom', o); return; }
    if (e.type === 'kill') {
      var color = e.ink ? '#1c2036' : INK[game.guys[e.id].team], c = INK[e.team], y = e.y - 62, list = e.plays;
      hold = game.mode === 'jump' ? 0.05 : 0.15; if (near && game.mode !== 'jump') zoom = { x: e.x, y: e.y, t: 0 };
      burst(e, color); stain(e.x, e.y, color); if (e.ink) Z.play('splat', o); if (mine) { finger = null; if (!e.ink) Z.play('dead', o); }
      if (game.mode === 'jump') { shout(['splat', 'nope', 'ink', 'so close', 'again'][game.falls % 5], e.x, y + 20, '#1c2036', 24, true, { long: 0.7 }); return; }
      if (!e.team) { Z.play('ding'); if (e.by === 0) { list.forEach(function (p) { tally[p] = (tally[p] || 0) + 1; }); keep('plays', tally); } } else if (!mine) Z.play('theirs', o);
      var loud = near || e.by === 0; if (!loud) y = cam.y + 60;
      if (!list.length) shout(['got him', 'boom', 'bye'][Math.floor(Math.random() * 3)], e.x, y, c, 30, true);
      list.forEach(function (p, k) { shout(p + (k === list.length - 1 ? '!' : ''), e.x, Math.max(cam.y + 60, y - (list.length - 1) * 19) + k * 38, c, list.length > 2 ? 32 : 38, true, { late: k * 0.16, long: 1.35 + k * 0.1, step: e.team ? undefined : k }); });
      var v = N.worth(list) + 0.5; if (e.by === 0 && (!best || v >= best.value)) clip = { value: v, list: list, x: e.x, y: e.y, end: game.time + 0.55 };
      score(); return;
    }
    if (e.type === 'launch') { for (i = 0; i < 4; i++) puffs.push({ x: e.x + (i - 1.5) * 5, y: e.y + 9, vx: (i - 1.5) * 26, vy: 14, r: 5, t: 0, long: 0.3, color: '#8b93a8' }); if (mine) Z.play('launch', o); }
    else if (e.type === 'land') { landed[e.id] = Math.min(1, e.speed / 600); if (mine) { Z.play('land', o); if (e.speed > 420) for (i = -1; i < 2; i += 2) puffs.push({ x: e.x + i * 8, y: e.y + 9, vx: i * 70, vy: -12, r: 5, t: 0, long: 0.3, color: '#8b93a8' }); } }
    else if (e.type === 'grab' || e.type === 'reload') { if (mine) Z.play(e.type, o); }
    else if (e.type === 'set') { if (e.by === 0) Z.play('set', { pan: o.pan, mine: true }); }
    else if (e.type === 'donut') { var d = game.mode === 'detention'; shout(mine ? (d ? 'that is one free hit' : 'yum +1') : e.team ? 'they ate it' : 'team donut +1', e.x, e.y - 24, INK[e.team], 24); Z.play(e.team ? 'ate' : 'donut', o); score(); }
    else if (e.type === 'stuck') { shout('stuck!', e.x, e.y - 26, INK[1 - game.guys[e.id].team], 19, false, { long: 0.7 }); if (mine) Z.play('stuck', o); else if (e.by === 0) Z.play('got', o); }
    else if (e.type === 'shake') { shout(mine ? 'shook it off!' : 'shook it off', e.x, e.y - 32, INK[game.guys[e.id].team], 19, false, { long: 0.8 }); Z.play('shake', o); }
    else if (e.type === 'return') { shout(mine ? 'MINE NOW' : 'sent it back', e.x, e.y - 30, INK[game.guys[e.id].team], mine ? 30 : 20, mine); Z.play('return', o); if (mine) { hold = 0.08; burst(e, '#f2b900'); } }
    else if (e.type === 'saved') { shout(mine ? 'saved by the donut' : 'donut!', e.x, e.y - 34, INK[0], 24); burst(e, '#f3b26b'); Z.play('saved', o); }
    else if (e.type === 'tab') { shout('saved', e.x, e.y - 56, '#1a2f9e', 24); Z.play('tab', o); }
    else if (e.type === 'goal') { burst(e, '#ff8fb5'); burst(e, '#f2b900'); shout('GOT THE DONUTS', e.x, e.y + 70, INK[0], 34, true, { long: 2 }); }
    else if (e.type === 'over') { var g = game; put('mid', ''); Z.music(-1); Z.play(e.side ? 'lose' : 'win'); setTimeout(function () { if (g === game && running) ending(); }, game.mode === 'jump' ? 1300 : 1000); }
    else if (e.type === 'stick') { if (near) Z.play('stick', o); }
    else if (e.type === 'toss') { if (near) Z.play('toss', o); }
    else if (e.type === 'gum' || e.type === 'fresh' || e.type === 'clear') { if (near || e.type === 'fresh') Z.play(e.type, o); }
  }

  /* ----------------------------------------------------------------- replay */

  function record(ev) {
    tape.push({ guys: game.guys.map(function (a) { return { id: a.id, team: a.team, level: a.level, x: a.x, y: a.y, vx: a.vx, vy: a.vy, flip: a.flip, air: a.air, wall: a.wall, pushed: a.pushed, dead: a.dead, safe: a.safe, armor: a.armor, burst: a.burst }; }),
      notes: game.notes.map(function (n) { return { x: n.x, y: n.y, team: n.team, age: n.age, tilt: n.tilt, on: n.on }; }), donut: game.donut, ev: ev });
    if (tape.length > 175) tape.shift();
    if (clip && game.time >= clip.end) { clip.snaps = tape.slice(-140); best = clip; clip = null; }
  }
  function ending() {
    if (clip) { clip.snaps = tape.slice(-140); best = clip; clip = null; }
    if (best && best.snaps && best.snaps.length > 40 && best.value > 1) { show = { at: 0, seen: -1, x: best.x, y: best.y }; words = []; puffs = []; rings = []; trail = {}; landed = {}; finger = null; Z.play('rewind'); var m = game.map; cam.x = Math.max(0, Math.min(m.w - VW, best.x - VW / 2)); cam.y = Math.max(0, Math.min(m.h + UNDER - VH, best.y - VH / 2)); }
    else finish();
  }
  function replay(dt) {
    var s = best.snaps, left = s.length - 1 - show.at; show.at += dt * 45 * (left < 42 ? 0.36 : 0.72);
    var i = Math.min(s.length - 1, Math.floor(show.at)), a = s[i], b = s[Math.min(s.length - 1, i + 1)], k = show.at - i;
    while (show.seen < i) { show.seen++; s[show.seen].ev.forEach(function (e) { var o = { pan: (e.x - cam.x - VW / 2) / VW, big: e.order }; if (e.type === 'boom') { bang(e); Z.play('boom', o); } else if (e.type === 'kill') { burst(e, INK[1]); if (!e.team) Z.play('ding'); } else if (e.type === 'stick' || e.type === 'toss' || e.type === 'return') Z.play(e.type, o); }); }
    now += dt * 0.5;
    draw(dt, dt * 0.5, { mode: 'replay', map: game.map, donut: a.donut, winner: 0, notes: a.notes.map(function (n, j) { var m = b.notes[j]; return m && b.notes.length === a.notes.length ? { x: n.x + (m.x - n.x) * k, y: n.y + (m.y - n.y) * k, team: n.team, age: n.age, tilt: n.tilt, on: n.on } : n; }),
      guys: a.guys.map(function (p, j) { var q = b.guys[j]; if (!q || Math.abs(q.x - p.x) + Math.abs(q.y - p.y) > 60) return p; var r = Object.create(p); r.x = p.x + (q.x - p.x) * k; r.y = p.y + (q.y - p.y) * k; return r; }) }, true);
    ctx.fillStyle = '#1c2f9c'; ctx.fillRect(0, 0, VW, 66); ctx.fillRect(0, VH - 52, VW, 52); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe23d'; ctx.font = FAT.replace('1px', '27px'); ctx.fillText('PLAY OF THE GAME', VW / 2, 34);
    ctx.fillStyle = '#fff'; ctx.font = '20px ' + FONT; ctx.fillText(best.list.join(' + ').toLowerCase() || 'boom', VW / 2, VH - 26);
    if (show.at >= s.length + 14) { show = null; finish(); }
  }

  /* ----------------------------------------------------------------- fingers */

  function at(e) { var r = canvas.getBoundingClientRect(); return { x: Math.max(1, Math.min(VW - 1, (e.clientX - r.left) / r.width * VW)), y: Math.max(1, Math.min(VH - 1, (e.clientY - r.top) / r.height * VH)) }; }
  var area = $('field');
  area.addEventListener('pointerdown', function (e) {
    if (show) { show = null; finish(); return; }
    if (!running || finger || game.winner >= 0 || game.guys[0].dead) return;
    e.preventDefault(); var p = at(e);
    finger = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, since: performance.now(), moved: false };
    try { area.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ }
  });
  area.addEventListener('pointermove', function (e) {
    if (!finger || e.pointerId !== finger.id) return;
    var p = at(e); finger.x = p.x; finger.y = p.y;
    if (Math.hypot(p.x - finger.x0, p.y - finger.y0) > MOVED) finger.moved = true;
  });
  function did(ok) { if (ok) { asleep = false; heard(); } else Z.play('nope'); }
  function heard() { var ev = N.events(game); ev.forEach(react); if (ev.length) pending = pending.concat(ev); }
  var pending = [];
  function up(e) {
    Z.wake();
    if (!finger || e.pointerId !== finger.id) return;
    var p = at(e), s, moved = finger.moved; finger.x = p.x; finger.y = p.y; s = moved ? swipe() : null; finger = null;
    if (e.type !== 'pointerup' || !running || game.guys[0].dead) return;
    if (moved) { if (s && s.k >= 0.16) did(N.launch(game, 0, s.vx, s.vy)); } else did(N.toss(game, 0, p.x + cam.x, p.y + cam.y));
  }
  area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up); area.addEventListener('lostpointercapture', function (e) { if (finger && finger.id === e.pointerId) finger = null; });
  function press(e) {
    if (e) e.preventDefault(); if (show) return;
    if (!running || !game || game.winner >= 0) return;
    did(N.boom(game, 0));
  }
  $('boom').addEventListener('pointerdown', press); $('boom').addEventListener('pointerup', Z.wake);
  document.addEventListener('touchend', Z.wake); document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { if (!e.target.closest || !e.target.closest('.page')) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', function (e) {
    if (!game || !$('title').hidden) return;
    if (e.key === ' ' && running && !e.repeat) press(e);
    if (e.key === 'Escape' || e.key === 'p') { if (running) pause(); else if (!$('note').hidden && game.winner < 0) resume(); }
  });

  /* ---------------------------------------------------------------- screens */

  function clock(t) { return t.toFixed(1); }
  function put(id, say) { var el = $(id); if (el.textContent !== say) el.textContent = say; }
  function score() {
    var m = game.mode;
    if (m === 'duel' || m === 'team') {
      put('sb', String(game.score[0])); put('sr', String(game.score[1]));
      var top = Math.max(game.score[0], game.score[1]); if (top === game.win - 1 && !warned) { warned = true; put('mid', 'next one wins'); Z.play('match'); }
      music(top >= game.win - 1 ? 3 : top >= game.win / 3 ? 2 : 1);
    } else if (m === 'detention') { put('sb', String(game.score[0])); if (game.score[0] > most) { put('sr', String(game.score[0])); if (most) put('mid', 'new record'); } music(game.score[0] > 11 ? 3 : game.score[0] > 3 ? 2 : 1); }
  }
  function music(n) { if (n !== mood) { mood = n; Z.music(n); } }
  function chrome() {
    var a = game.guys[0], out = game.notes.filter(function (n) { return n.by === 0; }).length, set = N.ready(game, 0) && game.winner < 0, el = $('boom');
    el.classList.toggle('on', set); el.classList.toggle('hot', set && N.hot(game, a, 4)); put('out', out ? out + ' out there' : '');
    [].forEach.call($('ammo').children, function (c, i) { c.className = i < a.ammo ? 'full' : ''; });
    if (game.mode === 'jump') put('sb', clock(game.time));
  }
  function size() {
    var f = $('field').getBoundingClientRect(); if (f.width < 40 || f.height < 40) return;
    VH = Math.round(Math.max(600, Math.min(SHEET, VW * f.height / f.width)));     // a short screen sees less page, not a smaller one
    var w = Math.min(f.width, f.height * VW / VH, 640);
    canvas.style.width = w + 'px'; canvas.style.height = w * VH / VW + 'px';
    var s = w / VW * Math.min(window.devicePixelRatio || 1, 2.5);
    if (Math.abs(s - scale) < 0.001 && canvas.width > 300 && Math.abs(canvas.height - VH * s) < 1) return;
    scale = s; canvas.width = Math.round(VW * s); canvas.height = Math.round(VH * s); shade = null;
    if (game) drawPaper();
  }
  function begin(what) {
    Z.wake(); if (what) setup = what; keep('mode', setup.mode);
    game = N.newGame({ mode: setup.mode, map: setup.map, level: setup.level, seed: Math.floor(Math.random() * 1e9) });
    words = []; puffs = []; rings = []; trail = {}; landed = {}; tape = []; path = []; pathNext = 0; was = []; pending = []; clip = best = show = zoom = finger = null; extra = hold = shake = rate = 0; asleep = true; warned = false; mood = -1;
    ghost = setup.mode === 'jump' && Array.isArray(ghosts[setup.map]) && ghosts[setup.map].length > 2 ? ghosts[setup.map] : null;
    $('title').hidden = true; $('note').hidden = true; $('game').removeAttribute('aria-hidden');
    var m = setup.mode, jump = m === 'jump'; put('mid', ''); put('sb', jump ? '0.0' : '0');
    put('you', m === 'team' ? 'you + Gary' : m === 'detention' ? 'down' : jump ? '' : 'you');
    put('who', m === 'duel' ? N.BOTS[setup.level].name.split(' ').pop() : m === 'team' ? 'them' : 'best');
    put('sr', m === 'detention' ? String(most) : jump ? (times[setup.map] ? clock(times[setup.map]) : '-') : '0');
    size(); drawPaper(); follow(game.guys[0].x, game.guys[0].y, 1); music(jump ? 1 : 1); running = true; last = 0;
  }
  function home() { running = false; show = null; Z.music(-1); mood = -1; $('note').hidden = true; $('title').hidden = false; $('game').setAttribute('aria-hidden', 'true'); menu(); }
  function note(head, line, buttons, lost) {
    running = false; finger = null; put('nh', head); put('np', line); $('stats').textContent = '';
    ['n1', 'n2', 'n3'].forEach(function (id, i) { var b = buttons[i]; $(id).hidden = !b; if (b) { put(id, b[0]); $(id).onclick = function () { Z.wake(); Z.play('ui'); b[1](); }; } });
    $('note').classList.toggle('lost', !!lost); $('note').hidden = false; $('note').scrollTop = 0;
  }
  function again() { begin(); }
  function resume() { $('note').hidden = true; running = true; last = 0; Z.wake(); var m = mood; mood = -1; music(m); }
  function pause() { if (!running || show || game.winner >= 0) return; Z.music(-1); note('Paused', 'everyone hold that pose', [['Back to it', resume], ['Start over', again], ['Leave', home]]); }
  function row(a, b) { var li = document.createElement('li'), x = document.createElement('span'), y = document.createElement('span'); x.textContent = a; y.textContent = b; li.append(x, y); $('stats').append(li); }
  function finish() {
    if (!game || game.winner < 0 || !running) return;
    var m = game.mode, won = game.winner === 0, count = {}, k = setup.map, other = ['Pick something else', home];
    if (m === 'jump') {
      var t = game.time, old = times[k], fresh = !old || t < old, more = k + 1 < N.COURSES.length;
      if (fresh) { times[k] = Math.round(t * 100) / 100; keep('times', times); ghosts[k] = path.slice(0, 1500); keep('ghosts', ghosts); }
      note(clock(t) + 's', fresh ? (old ? 'new best. it was ' + clock(old) : 'first time up. now do it faster') : 'best is still ' + clock(old), [['Again', again]].concat(more ? [['Next page', function () { begin({ mode: 'jump', map: k + 1, level: 0 }); }]] : [], [other]));
      row('falls into ink', String(game.falls)); if (fresh) row('next time', 'you race your own ghost'); return;
    }
    if (m === 'detention') {
      var n = game.score[0], rec = n > most; if (rec) { most = n; keep('detention', most); }
      note(n + ' down', rec ? 'new record' : n === most && n ? 'tied your best. come on' : 'best is ' + most, [['Again', again], other], !rec);
    } else {
      var name = N.BOTS[setup.level].name, key = (m === 'team' ? 't' : '') + setup.level; if (won) { wins[key] = (wins[key] || 0) + 1; keep('wins', wins); }
      note(won ? 'You win' : 'You lost', game.score[0] + ' to ' + game.score[1] + '. ' + (m === 'team' ? (won ? 'Gary says he carried.' : 'Gary says it was lag.') : won ? name + ' wants a rematch.' : name + ' is drawing a moustache on you.'), [['Again', again], other], !won);
    }
    var top = [];
    game.plays.forEach(function (p) { if (p.by !== 0) return; if (N.worth(p.list) > N.worth(top)) top = p.list; p.list.forEach(function (q) { count[q] = (count[q] || 0) + 1; }); });
    if (top.length > 1) row('best play', top.join(' + ').toLowerCase());
    Object.keys(count).sort(function (a, b) { return count[b] - count[a]; }).slice(0, 5).forEach(function (p) { row(p.toLowerCase(), 'x' + count[p]); });
  }

  /* ------------------------------------------------------------------- menu */

  var FACES = [
    '<path d="M14 26C13 10 51 9 50 27C52 46 44 56 32 56S12 46 14 26Z" fill="#fff"/><path d="M12 27C10 6 54 5 52 27C44 24 40 21 35 22S20 24 12 27Z" fill="#d3222f"/><circle cx="25" cy="34" r="2.2" fill="#d3222f"/><circle cx="41" cy="32" r="3.4"/><path d="M26 46C30 42 37 42 40 46C36 50 30 50 26 46Z" fill="#d3222f"/>',
    '<path d="M15 28C14 12 50 12 49 28C50 46 43 56 32 56S14 46 15 28Z" fill="#fff"/><path d="M14 30C8 8 30 4 33 12C40 4 58 10 50 32C46 22 42 20 32 19S18 22 14 30Z" fill="#d3222f"/><circle cx="24.5" cy="33" r="6.5" fill="#fff"/><circle cx="40" cy="33" r="6.5" fill="#fff"/><path d="M31 32H33.5M18 31L14 29M46.5 31L50 29M27 47C30 49 35 49 38 46"/><circle cx="25" cy="33" r="1.7" fill="#d3222f"/><circle cx="39.5" cy="33" r="1.7" fill="#d3222f"/>',
    '<path d="M14 24C14 8 50 8 50 24L48 42C46 52 40 56 32 56S18 52 16 42Z" fill="#fff"/><path d="M14 22C18 12 26 12 30 10M50 22C46 12 38 12 34 10M19 27L29 32M45 27L35 32M26 48H39M23 40l2 1M41 40l-2 1" stroke-width="3.2"/><path d="M22 34H28M36 34H42"/><path d="M29 56L32 60L35 56M32 60L29 66H35Z" fill="#d3222f"/>'
  ];
  var MODES = [['duel', 'Duel', 'first to seven'], ['team', 'Group project', '2v2. you get Gary'], ['detention', 'Detention', 'one life, they keep coming'], ['jump', 'Jump', 'no enemies, just up']];
  function el(tag, say, cls) { var e = document.createElement(tag); if (say) e.textContent = say; if (cls) e.className = cls; return e; }
  function tap(e, f) { e.onclick = function () { Z.wake(); Z.play('ui'); f(); }; return e; }
  function menu() {
    var m = setup.mode, box1 = $('modes'), foes = $('foes'); box1.textContent = foes.textContent = '';
    MODES.forEach(function (o) { var b = tap(el('button'), function () { setup = { mode: o[0], map: o[0] === 'jump' || setup.mode === 'jump' ? 0 : setup.map, level: setup.level }; keep('mode', o[0]); menu(); }); b.append(el('span', o[1]), el('small', o[2])); b.setAttribute('aria-pressed', String(o[0] === m)); box1.append(b); });
    foes.className = m === 'detention' ? 'one' : '';
    if (m === 'jump') N.COURSES.forEach(function (c, i) {
      var b = tap(el('button', '', 'page1'), function () { begin({ mode: 'jump', map: i, level: 0 }); }), pic = document.createElement('canvas'), h = 92, s = h * 2 / c.h, g = pic.getContext('2d');
      pic.width = Math.round(c.w * s); pic.height = h * 2; pic.style.height = h + 'px'; pic.style.width = '44px'; g.scale(s, s); g.fillStyle = '#fff'; g.fillRect(0, 0, c.w, c.h);
      c.solid.forEach(function (o) { g.fillStyle = { ruler: '#f0bf3a', pencil: '#f0a51d', stick: '#f0a51d', eraser: '#ff8fa8', book: '#1f8f7a', gum: '#ff62b0' }[o.kind]; g.fillRect(o.x, o.y - 8, Math.max(o.w, 30), Math.max(o.h, 40)); }); g.fillStyle = '#1c2036'; c.ink.forEach(function (o) { g.fillRect(o.x, o.y - 8, o.w, 34); }); g.fillStyle = '#ffd400'; g.beginPath(); g.arc(c.goal[0], c.goal[1], 60, 0, 7); g.fill();
      b.append(pic, el('span', c.name), el('small', times[i] ? 'best ' + clock(times[i]) : 'not done yet', times[i] ? 'won' : '')); foes.append(b);
    });
    else if (m === 'detention') { var b = tap(el('button'), function () { begin({ mode: m, map: setup.map, level: 0 }); }); b.append(el('span', 'Start'), el('small', most ? 'best ' + most : 'a donut saves you from one hit', most ? 'won' : '')); foes.append(b); }
    else N.BOTS.forEach(function (o, i) {
      var b = tap(el('button'), function () { begin({ mode: m, map: setup.map, level: i }); }), w = wins[(m === 'team' ? 't' : '') + i], pair = m === 'team' ? ['Two Garys', 'Brenda + Gary', 'Teacher + Brenda'][i] : o.name;
      b.innerHTML = '<svg viewBox="4 2 56 66" fill="none" stroke="#d3222f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + FACES[i] + '</svg>';
      b.append(el('span', pair), el('small', w ? 'beaten ' + w + (w === 1 ? ' time' : ' times') : m === 'team' ? ['fine', 'hmm', 'good luck'][i] : o.line, w ? 'won' : '')); foes.append(b);
    });
    $('maps').hidden = m === 'jump'; pills('maps', N.MAPS.map(function (x) { return x.name; }), setup.map, function (i) { setup.map = i; });
    pills('pace', SPEEDS.map(function (x) { return x[0]; }), pace, function (i) { pace = i; keep('pace', i); });
    var names = Object.keys(N.PLAYS), have = names.filter(function (p) { return tally[p]; }).length, ul = $('plays'); ul.textContent = ''; put('phead', 'The plays (' + have + ' of ' + names.length + ')');
    names.forEach(function (p) { var li = el('li', '', tally[p] ? 'got' : ''); li.append(el('b', p), el('span', N.PLAYS[p][1]), el('i', tally[p] ? 'x' + tally[p] : '')); ul.append(li); });
  }
  function pills(id, names, on, pick) {
    var holder = $(id); holder.textContent = '';
    names.forEach(function (n, i) { var b = tap(el('button', n), function () { pick(i); [].forEach.call(holder.children, function (c, k) { c.setAttribute('aria-pressed', String(k === i)); }); }); b.setAttribute('aria-pressed', String(i === on)); holder.append(b); });
  }
  function switches() { put('snd', 'Sounds: ' + (fxOn ? 'on' : 'off')); put('tune', 'Beat: ' + (tuneOn ? 'on' : 'off')); Z.set(fxOn, tuneOn); keep('fx', fxOn); keep('tune', tuneOn); }

  /* ------------------------------------------------------------------- time */

  function frame(t) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    if (!running || !game) return;
    if (show) { replay(dt); return; }
    var full = SPEEDS[pace][1], goal = full * (finger && !game.guys[0].dead ? THINK : 1);
    rate += (goal - rate) * Math.min(1, dt * (goal < rate ? 22 : 9)); Z.time(rate / full);     // brakes fast, speeds up gently
    hold = Math.max(0, hold - dt);
    var slow = asleep || hold > 0 ? 0 : dt * rate; now += asleep ? dt * 0.5 : slow; extra += slow;
    while (extra >= STEP) {
      extra -= STEP; was = [game.guys.map(function (a) { return { key: a.born, x: a.x, y: a.y }; }), game.notes.map(function (n) { return { key: n, x: n.x, y: n.y }; })];
      N.tick(game, STEP); heard();
      if (++tick2 % 2 === 0) { record(pending); pending = []; }
      if (game.mode === 'jump' && game.winner < 0 && game.time >= pathNext) { pathNext += 0.1; path.push([Math.round(game.guys[0].x), Math.round(game.guys[0].y)]); }
      if (hold > 0) { extra = STEP * 0.999; break; }
    }
    var k = extra / STEP, view = was.length && !asleep ? Object.create(game, { guys: { value: between(game.guys, was[0], k) }, notes: { value: between(game.notes, was[1], k) } }) : game, me = view.guys[0];
    if (!me.dead) follow(me.x + me.vx * 0.12, me.y + me.vy * 0.1, 1 - Math.pow(0.002, dt * (finger ? 0.12 : 1)));
    draw(dt, slow, view, false); chrome();
  }

  $('pause').onclick = function () { Z.play('ui'); pause(); };
  $('snd').onclick = function () { fxOn = !fxOn; switches(); Z.wake(); Z.play('donut'); };
  $('tune').onclick = function () { tuneOn = !tuneOn; switches(); Z.wake(); Z.play('ui'); };
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pause(); Z.sleep(); } });
  [].forEach.call(document.querySelectorAll('#how canvas'), function (c) {
    c.width = 138; c.height = 114; var g = c.getContext('2d'), k = c.dataset.k; g.scale(3, 3);
    if (k === 'swipe') guy(g, { team: 0, level: -1, x: 24, y: 25, vx: 200, vy: -200, air: 1, pushed: 0 }, 1);
    else if (k === 'note') { g.translate(23, 19); g.scale(1.5, 1.5); sticky(g, 0, 0, 0, 0.2, true, 1); }
    else if (k === 'back') { guy(g, { team: 0, level: -1, x: 15, y: 25, vx: 300, vy: -60, air: 1, pushed: 0 }, 1); g.translate(37, 13); sticky(g, 0, 0, 1, 0.5, false, 1); }
    else { g.translate(23, 19); g.fillStyle = '#ffe23d'; g.strokeStyle = '#d3222f'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath(); for (var i = 0; i < 18; i++) { var a = i / 18 * 6.283, r = i % 2 ? 9 : 17; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }
  });
  new ResizeObserver(size).observe($('field'));
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('20px "Patrick Hand"'), document.fonts.load('900 20px "Rubik"')]).then(function () { if (game) drawPaper(); }, function () { });
  switches(); menu(); requestAnimationFrame(frame);
  window.__sticky = { get game() { return game; }, get rate() { return rate; }, get asleep() { return asleep; }, get finger() { return finger; }, get show() { return show; }, get best() { return best; }, get cam() { return cam; }, begin: begin, N: N, wake: function () { asleep = false; } };
})();
