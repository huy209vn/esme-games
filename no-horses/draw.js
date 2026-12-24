/*
  No Horses: everything you see, hear and touch.
  battle.js knows the rules. This file draws a battle, turns touches into orders,
  and runs the title, pause and end screens.
*/
(function () {
  'use strict';

  var N = window.NoHorses, W = N.W, H = N.H, BLUE = N.BLUE, RED = N.RED, KIND = N.KIND;
  var INK = ['#2440c8', '#d3222f'], DARK = ['#1a2f9e', '#a81824'], FONT = '"Patrick Hand","Comic Neue",cursive';
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('c'), ctx = canvas.getContext('2d'), paper = document.createElement('canvas'), marks = document.createElement('canvas');
  var scale = 1, battle = null, bot = null, level = 0, mapPick = 0, running = false, last = 0, extra = 0, now = 0;
  var chosen = -1, drag = null, looks = {}, words = [], puffs = [], shots = [], feed = null, shake = 0, hint = '', cards = [];
  // How fast the war runs. While you have a squad picked it drops to a crawl, so you can think.
  var SPEEDS = [['Chill', 0.55], ['Normal', 0.78], ['Chaos', 1.1]], pace = 0, rate = 1, THINK = 0.14, planning = false;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ----------------------------------------------------------------- saving */

  var wins = {}, sound = true;
  try { wins = JSON.parse(localStorage.getItem('nohorses.wins') || '{}') || {}; sound = localStorage.getItem('nohorses.sound') !== 'off'; pace = Math.min(2, Math.max(0, +localStorage.getItem('nohorses.pace') || 0)); } catch (e) { wins = {}; }
  function keep(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* private window: just forget */ } }

  /* ------------------------------------------------------------------ sound */

  var ear = null, noise = null;
  function listen() {
    if (ear || !sound) { if (ear && ear.state === 'suspended') ear.resume(); return; }
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ear = new A();
    noise = ear.createBuffer(1, ear.sampleRate, ear.sampleRate);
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
  function hiss(long, loud, low, late) {
    if (!ear || !sound) return;
    var t = ear.currentTime + (late || 0), s = ear.createBufferSource(), f = ear.createBiquadFilter(), g = ear.createGain();
    s.buffer = noise; f.type = 'lowpass'; f.frequency.value = low;
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + long);
    s.connect(f).connect(g).connect(ear.destination); s.start(t, Math.random() * 0.5, long);
  }
  var SAY = {
    volley: function () { for (var i = 0; i < 4; i++) hiss(0.07, 0.12, 2600, i * 0.03 + Math.random() * 0.02); },
    boom: function () { hiss(0.45, 0.4, 520); tone(130, 38, 0.35, 0.35, 'sine'); },
    'throw': function () { tone(420, 900, 0.16, 0.05); },
    flank: function () { tone(700, 1100, 0.09, 0.07, 'square'); },
    take: function () { tone(520, 520, 0.09, 0.09, 'square'); tone(780, 780, 0.13, 0.09, 'square', 0.09); },
    drop: function () { tone(500, 190, 0.22, 0.1, 'square'); },
    score: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.16, 0.1, 'square', i * 0.11); }); },
    bad: function () { [392, 330, 262].forEach(function (f, i) { tone(f, f, 0.2, 0.09, 'square', i * 0.14); }); },
    pick: function () { tone(640, 700, 0.05, 0.05); },
    wipe: function () { tone(220, 60, 0.6, 0.16, 'sawtooth'); },
    start: function () { tone(660, 660, 0.16, 0.09, 'square'); }
  };

  /* --------------------------------------------------------------- doodling */

  function rough(seed) { var s = seed || 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  // One little guy, about 11 wide and 17 tall, feet at (0,0).
  function guy(g, kind, side, frame, flip) {
    var step = [0, 1, -1][frame] * 1.7;
    g.save();
    if (flip) g.scale(-1, 1);
    g.lineWidth = 1.25; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = INK[side];
    g.beginPath();
    if (kind === 'musket') {
      g.moveTo(-1.8 - step * 0.5, 0); g.lineTo(0, -5); g.lineTo(1.8 + step * 0.5, 0);
      g.moveTo(0, -5); g.lineTo(0, -10);
      g.moveTo(-2.6, -8); g.lineTo(0, -9); g.lineTo(3, -7.2);
      g.moveTo(-2.4, -5.6); g.lineTo(7, -10.6); g.stroke();
      g.fillRect(-2.3, -18.4, 4.6, 4.6);
      g.beginPath(); g.arc(0, -12, 2.2, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke();
    } else if (kind === 'runner') {
      g.moveTo(-4.4 + step, -0.6); g.lineTo(-1, -5); g.lineTo(3.4 - step, 0);
      g.moveTo(-1, -5); g.lineTo(1.6, -9.6);
      g.moveTo(-2.6, -7.4); g.lineTo(1, -8.6); g.lineTo(5, -9.8 + step * 0.5);
      g.moveTo(1, -13); g.lineTo(-4.6, -14.2 + step * 0.4); g.stroke();
      g.beginPath(); g.arc(3, -12, 2.2, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke();
    } else {
      g.moveTo(-1.8 - step * 0.4, 0); g.lineTo(-1.2, -3); g.moveTo(1.8 + step * 0.4, 0); g.lineTo(1.2, -3); g.stroke();
      g.beginPath(); g.ellipse(0, -6, 3.6, 3.7, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke();
      g.beginPath(); g.arc(0, -11.6, 2.1, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-3.2, -7.4); g.lineTo(-3.4, -14.4); g.moveTo(3.2, -7.4); g.lineTo(3.4, -14.4); g.stroke();
      g.beginPath(); g.arc(0, -17.4, 3.5, 0, 7); g.fillStyle = DARK[side]; g.fill();
      g.beginPath(); g.moveTo(2, -20.4); g.quadraticCurveTo(3.4, -23.4, 5.4, -22.2); g.stroke();
    }
    g.restore();
  }
  var sprites = null, SW = 20, SH = 28;
  function makeSprites() {
    sprites = document.createElement('canvas');
    sprites.width = Math.ceil(SW * scale) * 6; sprites.height = Math.ceil(SH * scale) * 6;
    var g = sprites.getContext('2d');
    ['musket', 'runner', 'bomber'].forEach(function (kind, k) {
      [0, 1].forEach(function (side) {
        for (var f = 0; f < 3; f++) for (var flip = 0; flip < 2; flip++) {
          g.setTransform(scale, 0, 0, scale, (f * 2 + flip) * Math.ceil(SW * scale) + SW * scale / 2, (k * 2 + side) * Math.ceil(SH * scale) + (SH - 3) * scale);
          guy(g, kind, side, f, flip);
        }
      });
    });
  }
  function stamp(kind, side, frame, flip, x, y) {
    var w = Math.ceil(SW * scale), h = Math.ceil(SH * scale), k = kind === 'musket' ? 0 : kind === 'runner' ? 1 : 2;
    ctx.drawImage(sprites, (frame * 2 + (flip ? 1 : 0)) * w, (k * 2 + side) * h, w, h, x - w / scale / 2, y - (SH - 3), w / scale, h / scale);
  }

  function box(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  // Things that fell out of the pencil case. They are the walls.
  var THINGS = {
    eraser: function (g, w, h) {
      g.fillStyle = '#ff9db0'; box(g, 0, 0, w, h, 6); g.fill();
      g.fillStyle = '#2a4bd8'; g.fillRect(w * 0.34, 0, w * 0.66 - 5, h); box(g, w * 0.6, 0, w * 0.4, h, 3); g.fill();
      g.fillStyle = '#fff'; g.fillRect(w * 0.34, h * 0.26, w * 0.66, h * 0.48);
      g.fillStyle = '#2a4bd8'; g.font = h * 0.44 + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('oops', w * 0.67, h * 0.52);
      g.fillStyle = '#ffffff70'; g.fillRect(6, 3, w - 12, 3);
    },
    pencil: function (g, w, h) {
      var tip = 20;
      g.fillStyle = '#ff8fa3'; box(g, 1, 0, w - 2, 12, 4); g.fill();
      g.fillStyle = '#b9bfcb'; g.fillRect(0, 9, w, 8);
      g.fillStyle = '#f6b81d'; g.fillRect(0, 17, w, h - 17 - tip);
      g.fillStyle = '#ffd458'; g.fillRect(0, 17, w * 0.32, h - 17 - tip);
      g.fillStyle = '#d79a10'; g.fillRect(w * 0.7, 17, w * 0.3, h - 17 - tip);
      g.fillStyle = '#f3dcb4'; g.beginPath(); g.moveTo(0, h - tip); g.lineTo(w, h - tip); g.lineTo(w / 2, h); g.fill();
      g.fillStyle = '#30323c'; g.beginPath(); g.moveTo(w * 0.33, h - 7); g.lineTo(w * 0.67, h - 7); g.lineTo(w / 2, h); g.fill();
    },
    sharpener: function (g, w, h) {
      g.fillStyle = '#9aa3b5'; box(g, 0, 0, w, h, 4); g.fill();
      g.fillStyle = '#c4cbd9'; box(g, 0, 0, w, h * 0.78, 4); g.fill();
      g.fillStyle = '#eef1f7'; g.beginPath(); g.moveTo(w * 0.18, h * 0.1); g.lineTo(w * 0.86, h * 0.28); g.lineTo(w * 0.82, h * 0.72); g.lineTo(w * 0.14, h * 0.56); g.fill();
      g.strokeStyle = '#7d879b'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#7d879b'; g.beginPath(); g.arc(w * 0.5, h * 0.42, h * 0.13, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.5 - h * 0.09, h * 0.42); g.lineTo(w * 0.5 + h * 0.09, h * 0.42); g.stroke();
    },
    ruler: function (g, w, h) {
      g.fillStyle = '#ffd96b'; box(g, 0, 0, w, h, 2); g.fill();
      g.fillStyle = '#ffeaa8'; g.fillRect(0, 0, w, h * 0.3);
      g.strokeStyle = g.fillStyle = '#5b4a1c'; g.lineWidth = 0.9; g.beginPath();
      for (var i = 1; i * 5 < w; i++) { g.moveTo(i * 5, h); g.lineTo(i * 5, h - (i % 5 ? 4 : 8)); }
      g.stroke(); g.font = '8px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      for (i = 1; i * 25 < w; i++) g.fillText(i, i * 25, h - 9.5);
    }
  };
  function scribble(g, x, y, r, seed) {
    var n = rough(seed), i;
    g.strokeStyle = '#59607266'; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath();
    for (i = 0; i < r * 2.6; i++) {
      var a = n() * 6.28, d = Math.sqrt(n()) * r * 0.74, q = 6 + n() * 8, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, s = n() * 6.28;
      g.moveTo(cx + Math.cos(s) * q, cy + Math.sin(s) * q * 0.8);
      g.ellipse(cx, cy, q, q * 0.8, 0, s, s + 3 + n() * 3);
    }
    g.stroke();
  }
  function drawPaper(map) {
    var g = paper.getContext('2d'), i, n = rough(77);
    paper.width = marks.width = canvas.width; paper.height = marks.height = canvas.height;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.fillStyle = '#fbfcff'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#cfdcf4'; g.lineWidth = 0.9; g.beginPath();
    for (i = 15; i < W; i += 15) { g.moveTo(i, 0); g.lineTo(i, H); }
    for (i = 15; i < H; i += 15) { g.moveTo(0, i); g.lineTo(W, i); }
    g.stroke();
    [[RED, 0], [BLUE, H - N.BASE]].forEach(function (b) {              // the two houses
      g.save(); g.beginPath(); g.rect(0, b[1], W, N.BASE); g.clip();
      g.strokeStyle = INK[b[0]]; g.globalAlpha = 0.2; g.lineWidth = 1.6; g.beginPath();
      for (i = -60; i < W; i += 9) { g.moveTo(i + n() * 3, b[1] + N.BASE + 2); g.lineTo(i + 40 + n() * 5, b[1] - 2); }
      g.stroke(); g.restore();
      var y = b[0] === RED ? N.BASE : H - N.BASE;
      g.strokeStyle = INK[b[0]]; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y);
      for (i = 0; i <= W; i += 12) g.lineTo(i, y + (n() - 0.5) * 2.2);
      g.stroke();
    });
    g.strokeStyle = '#1c203630'; g.lineWidth = 1.4; g.beginPath(); g.arc(W / 2, H / 2, 20, 0, 6.6); g.arc(W / 2, H / 2, 18.4, 0.5, 6.6); g.stroke();
    map.woods.forEach(function (w, k) { scribble(g, w.x, w.y, w.r, 31 + k * 17); });
    map.walls.forEach(function (w) {
      g.save(); g.translate(w.x + w.w / 2, w.y + w.h / 2); if (w.turned) g.rotate(Math.PI); g.translate(-w.w / 2, -w.h / 2);
      g.save(); var off = w.turned ? -4 : 4; g.fillStyle = '#1c203638'; box(g, off * 0.7, off, w.w, w.h, 4); g.fill(); g.restore();
      THINGS[w.kind](g, w.w, w.h);
      g.restore();
    });
  }
  function blot(kind, side, x, y) {                                   // what a fight leaves on the page
    var g = marks.getContext('2d'), i;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    if (kind === 'boom') {
      g.strokeStyle = INK[side]; g.globalAlpha = 0.17; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath();
      for (i = 0; i < 12; i++) { var a = i / 12 * 6.28 + Math.random() * 0.3, r = 9 + Math.random() * 4; g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r + 7 + Math.random() * 7), y + Math.sin(a) * (r + 7 + Math.random() * 7)); }
      g.stroke(); g.globalAlpha = 1;
    } else {
      g.save(); g.translate(x, y); g.rotate((Math.random() - 0.5) * 0.8 + 1.57); g.globalAlpha = 0.34;
      g.strokeStyle = INK[side]; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -6); g.moveTo(-3, 2.6); g.lineTo(0, 0); g.lineTo(3, 2.6); g.moveTo(-3, -4.6); g.lineTo(3, -3.6); g.stroke();
      g.beginPath(); g.arc(0, -8.4, 2.2, 0, 7); g.stroke(); g.restore();
    }
  }

  /* ------------------------------------------------------- where men stand */

  function place(s, i, n) {                                            // spot of man i in the squad, looking along s.face
    var a, b;
    if (s.kind === 'musket') { var row = i < Math.ceil(n / 2) ? 0 : 1, wide = row ? n - Math.ceil(n / 2) : Math.ceil(n / 2), c = row ? i - Math.ceil(n / 2) : i; a = row ? -5 : 4; b = (c - (wide - 1) / 2) * 6.4; }
    else if (s.kind === 'runner') { a = [7, 1, 1, -5, -5, -5, -10, -10][i]; b = [0, -6, 6, -10, 0, 10, -5, 5][i]; }
    else { a = [5, -2, -2, -8, -8][i]; b = [0, -8, 8, -4, 5][i]; }
    var cs = Math.cos(s.face), sn = Math.sin(s.face);
    return { x: a * cs - b * sn, y: a * sn + b * cs };
  }
  function look(s) {                                                   // the drawn men trail a little behind the real squad
    var L = looks[s.id], n = N.men(s);
    if (!L) L = looks[s.id] = { men: [], x: s.x, y: s.y };
    if (s.dead) { L.men.length = 0; return L; }
    while (L.men.length > n) { var gone = L.men.splice(Math.floor(Math.random() * L.men.length), 1)[0]; if (gone.shown) blot('man', s.side, gone.x, gone.y); }
    while (L.men.length < n) L.men.push({ x: s.x + (Math.random() - 0.5) * 12, y: s.y + (Math.random() - 0.5) * 12, k: Math.random() * 6 });
    return L;
  }

  /* ---------------------------------------------------------------- drawing */

  function text(t, x, y, size, color, align) {
    ctx.font = size + 'px ' + FONT; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size / 4.5; ctx.strokeStyle = '#fbfcff'; ctx.strokeText(t, x, y); ctx.fillStyle = color; ctx.fillText(t, x, y);
  }
  function pennant(x, y, wave) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1c2036'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 27); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 27); ctx.quadraticCurveTo(x + 9, y - 31 + wave, x + 19, y - 25 + wave); ctx.lineTo(x + 14, y - 20 + wave); ctx.lineTo(x + 18, y - 14 + wave); ctx.quadraticCurveTo(x + 8, y - 18 + wave, x, y - 13); ctx.closePath();
    ctx.fillStyle = '#ffe23d'; ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke();
  }
  function draw(real, dt) {                                            // dt is war time, real is your time
    var b = battle, i;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (shake > 0 && !calm) ctx.setTransform(1, 0, 0, 1, (Math.random() - 0.5) * shake * scale, (Math.random() - 0.5) * shake * scale);
    shake = Math.max(0, shake - real * 14);
    ctx.drawImage(paper, 0, 0); ctx.drawImage(marks, 0, 0);
    ctx.scale(scale, scale);
    var wave = calm ? 0 : Math.sin(now * 5) * 1.6, holder = b.flag.by >= 0 ? b.squads[b.flag.by] : null;

    if (holder && holder.side === BLUE) {                              // show where to run
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(now * 6); ctx.fillStyle = '#ffe23d'; ctx.fillRect(0, 0, W, N.BASE); ctx.globalAlpha = 1;
    }
    var me = b.squads[chosen];
    if (me && !me.dead) {
      ctx.fillStyle = '#ffe23dcc'; ctx.beginPath(); ctx.ellipse(me.x, me.y - 3, 25, 20, 0, 0, 7); ctx.fill();
      ctx.lineWidth = 1.6; ctx.setLineDash([2, 6]); ctx.lineCap = 'round'; ctx.strokeStyle = '#2440c8aa';
      if (me.kind !== 'runner') { ctx.beginPath(); ctx.arc(me.x, me.y, KIND[me.kind].range, 0, 7); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    b.squads.forEach(function (s) {                                    // the way you told them to go
      if (s.side !== BLUE || s.dead || !s.path.length) return;
      ctx.strokeStyle = s.id === chosen ? '#2440c8' : '#2440c855'; ctx.lineWidth = 1.7; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(s.x, s.y);
      s.path.forEach(function (p) { ctx.lineTo(p.x, p.y); }); ctx.stroke(); ctx.setLineDash([]);
      var e = s.path[s.path.length - 1];
      ctx.beginPath(); ctx.moveTo(e.x - 4, e.y - 4); ctx.lineTo(e.x + 4, e.y + 4); ctx.moveTo(e.x + 4, e.y - 4); ctx.lineTo(e.x - 4, e.y + 4); ctx.stroke();
    });
    if (drag && drag.points.length > 1) {
      ctx.strokeStyle = '#2440c8'; ctx.lineWidth = 2.4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
      drag.points.forEach(function (p, k) { if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke();
    }
    b.bombs.forEach(function (m) {                                     // where it will land
      var t = m.t / m.air, r = KIND.bomber.blast;
      ctx.strokeStyle = INK[m.side]; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.16; ctx.fillStyle = INK[m.side]; ctx.beginPath(); ctx.arc(m.x, m.y, r * (1 - t), 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    });
    b.squads.forEach(function (s) {
      if (s.side !== BLUE || s.kind !== 'bomber' || !s.want || s.dead) return;
      ctx.strokeStyle = '#2440c877'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s.want.x, s.want.y, 7, 0, 7); ctx.moveTo(s.want.x - 11, s.want.y); ctx.lineTo(s.want.x + 11, s.want.y); ctx.moveTo(s.want.x, s.want.y - 11); ctx.lineTo(s.want.x, s.want.y + 11); ctx.stroke();
    });
    if (!holder) pennant(b.flag.x, b.flag.y + 6, wave);

    var crowd = [];
    b.squads.forEach(function (s) {
      var L = look(s), show = !s.dead && N.visible(b, s, BLUE), n = L.men.length, moving = s.path.length > 0 || s.fight > 0;
      if (show && s.kind === 'musket') {                               // their front. Everywhere else hurts.
        ctx.strokeStyle = INK[s.side]; ctx.globalAlpha = 0.55; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 21, s.face - 0.62, s.face + 0.62); ctx.stroke(); ctx.globalAlpha = 1;
      }
      for (i = 0; i < n; i++) {
        var m = L.men[i], p = place(s, i, n), tx = s.x + p.x, ty = s.y + p.y + 5, q = Math.min(1, dt * 11);
        if (!m.shown) { m.x = tx; m.y = ty; }
        m.x += (tx - m.x) * q; m.y += (ty - m.y) * q; m.shown = show;
        if (show) crowd.push({ y: m.y, x: m.x, s: s, f: moving && !calm ? [0, 1, 0, 2][Math.floor(now * 9 + m.k) % 4] : 0, hop: s.fight > 0 && !calm ? Math.abs(Math.sin(now * 13 + m.k * 2)) * 3 : 0 });
      }
    });
    crowd.sort(function (p, q) { return p.y - q.y; }).forEach(function (m) {
      if (m.s.hurt > 0) ctx.globalAlpha = 0.6;
      stamp(m.s.kind, m.s.side, m.f, Math.cos(m.s.face) < -0.05, m.x, m.y - m.hop);
      ctx.globalAlpha = 1;
    });
    if (holder) { pennant(holder.x, holder.y - 13, wave); }

    shots = shots.filter(function (v) {
      v.t -= dt; if (v.t <= 0) return false;
      ctx.strokeStyle = INK[v.side]; ctx.globalAlpha = v.t / 0.16; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(v.x + (v.tx - v.x) * 0.25, v.y + (v.ty - v.y) * 0.25); ctx.lineTo(v.tx, v.ty); ctx.stroke(); ctx.globalAlpha = 1;
      return true;
    });
    puffs = puffs.filter(function (p) {
      p.t += dt; if (p.t >= p.long) return false;
      var k = p.t / p.long; ctx.globalAlpha = (1 - k) * 0.85; ctx.strokeStyle = p.color; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(p.x + p.vx * p.t, p.y + p.vy * p.t, p.r * (0.5 + k), 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
      return true;
    });
    b.bombs.forEach(function (m) {
      var t = 1 - m.t / m.air, x = m.x0 + (m.x - m.x0) * t, y = m.y0 + (m.y - m.y0) * t - Math.sin(t * Math.PI) * 58 - 8;
      ctx.fillStyle = DARK[m.side]; ctx.beginPath(); ctx.arc(x, y, 5.4, 0, 7); ctx.fill();
      ctx.strokeStyle = DARK[m.side]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 3, y - 4); ctx.quadraticCurveTo(x + 6, y - 9, x + 9, y - 7); ctx.stroke();
      ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.arc(x + 9.5, y - 7.4, 2.2, 0, 7); ctx.fill();
    });
    words = words.filter(function (w) {
      w.t += real * 0.8; if (w.t >= w.long) return false;
      ctx.globalAlpha = Math.min(1, (w.long - w.t) * 3); text(w.say, Math.max(46, Math.min(W - 46, w.x)), w.y - (calm ? 0 : w.t * 16), w.size, w.color); ctx.globalAlpha = 1;
      return true;
    });
    if (me && !me.dead) text(me.name, Math.max(48, Math.min(W - 48, me.x)), me.y > H - 46 ? me.y - 34 : me.y + 25, 14, '#1a2f9e');
    if (feed && (feed.t -= real) > 0) { ctx.globalAlpha = Math.min(1, feed.t * 2); text(feed.say, W / 2, H - 12, 15, '#1c2036'); ctx.globalAlpha = 1; }
    if (planning) { text('drag your squads,', W / 2, H / 2 + 62, 25, '#1a2f9e'); text('nothing moves until you say so', W / 2, H / 2 + 88, 19, '#1a2f9e'); }
    else if (chosen >= 0 && b.phase === 'fight') text('thinking...', W / 2, 62, 19, '#1a2f9e');
    if (b.phase === 'scored') text(b.lastSide === BLUE ? 'yes!!' : 'oh no', W / 2, H / 2 - 40, 64, INK[b.lastSide]);
    if (hint && b.phase === 'fight' && !planning) text(hint, W / 2, H - 74, 19, '#1a2f9e');
  }

  /* ------------------------------------------------------------ what happens */

  var DIED = {
    bomb: ['X got bombed by Y', 'Y: "catch!" X did not catch', 'X stood still. Y noticed', 'X is a stain now'],
    own: ['X got bombed by their own Y', 'Y is so sorry, X', 'friendly fire! bye X'],
    shot: ['X walked in front of Y', 'Y shot X', 'X forgot to duck'],
    hands: ['Y ran over X', 'Y stole X\'s lunch', 'X lost a slap fight to Y'],
    back: ['Y got X from behind', 'X never saw Y']
  };
  function news(e) {
    var list = DIED[e.how] || DIED.shot, x = battle.squads[e.id].name, y = e.by >= 0 ? battle.squads[e.by].name : 'someone';
    var say = list[Math.floor(Math.random() * list.length)].replace(/X|Y/g, function (c) { return c === 'X' ? x : y; });
    feed = { say: say, t: 3 };
  }
  function shout(say, x, y, color, size, long) { words.push({ say: say, x: x, y: y, color: color, size: size || 20, t: 0, long: long || 1 }); }
  function play(name) { if (SAY[name]) SAY[name](); }
  function react(e) {
    var i, b = battle;
    if (e.type === 'volley') {
      var a = Math.atan2(e.ty - e.y, e.tx - e.x);
      for (i = 0; i < Math.min(e.n, 7); i++) {
        var off = (i - 3) * 6, px = e.x + Math.cos(a) * 13 - Math.sin(a) * off, py = e.y + Math.sin(a) * 13 + Math.cos(a) * off;
        puffs.push({ x: px, y: py - 6, vx: Math.cos(a) * 14, vy: Math.sin(a) * 14 - 6, r: 3.4, t: 0, long: 0.55, color: '#8b93a8' });
        shots.push({ x: px, y: py - 6, tx: e.tx + (Math.random() - 0.5) * 24, ty: e.ty + (Math.random() - 0.5) * 18 - 4, t: 0.16, side: e.side });
      }
      if (e.flank) shout('x2', e.tx, e.ty - 22, INK[e.side], 17, 0.7);
    } else if (e.type === 'boom') {
      blot('boom', e.side, e.x, e.y); shake = Math.min(7, shake + 4);
      for (i = 0; i < 11; i++) { var d = i / 11 * 6.28; puffs.push({ x: e.x + Math.cos(d) * 9, y: e.y + Math.sin(d) * 9, vx: Math.cos(d) * 44, vy: Math.sin(d) * 40, r: 7, t: 0, long: 0.42, color: INK[e.side] }); }
      shout(['BOOM', 'bonk', 'KABLAM', 'pow'][Math.floor(Math.random() * 4)], e.x, e.y - 6, INK[e.side], 21, 0.65);
    } else if (e.type === 'flank') shout('from behind!', e.x, e.y - 26, INK[e.side], 18, 0.9);
    else if (e.type === 'multi') shout(e.n + ' at once!!', e.x, e.y - 34, INK[e.side], 24, 1.2);
    else if (e.type === 'dead') { news(e); if (e.id === chosen) chosen = -1; }
    else if (e.type === 'wipe') { shout(e.side === RED ? 'WIPE!!' : 'wiped...', W / 2, H / 2, INK[1 - e.side], 54, 1.8); }
    else if (e.type === 'take') {
      shout(e.side === BLUE ? 'got it!' : 'they have it', b.flag.x, b.flag.y - 36, INK[e.side], 19, 1.1);
      if (e.side === BLUE && !wins.told) { hint = 'run it to the top!'; wins.told = 1; keep('nohorses.wins', JSON.stringify(wins)); setTimeout(function () { hint = ''; }, 4500); }
    } else if (e.type === 'score') { b.lastSide = e.side; score(); play(e.side === BLUE ? 'score' : 'bad'); return; }
    else if (e.type === 'start' && b.round) return;
    else if (e.type === 'over') { finish(); return; }
    play(e.type);
  }

  /* ----------------------------------------------------------- top and bottom */

  function tally(id, side) {
    var n = battle ? battle.score[side] : 0, s = '', i;
    for (i = 0; i < N.WIN; i++) {
      var x = side === BLUE ? 10 + i * 22 : 64 - i * 22;
      s += i < n ? '<path d="M' + (x - 1) + ' 27V4c5-4 8 2 14 0l-3 5 3 6c-5 2-8-3-14 0" fill="#ffe23d" stroke="#fff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"' + (side === RED ? ' transform="translate(' + -8 + ' 0)"' : '') + '/>' : '<circle cx="' + (side === BLUE ? x + 4 : x - 4) + '" cy="16" r="5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>';
    }
    $(id).innerHTML = s;
  }
  function score() { tally('sb', BLUE); tally('sr', RED); }
  function makeCards() {
    $('bar').textContent = ''; cards = [];
    battle.squads.filter(function (s) { return s.side === BLUE; }).forEach(function (s) {
      var el = document.createElement('button'); el.className = 'card'; el.setAttribute('aria-label', s.name + ', ' + s.kind + 's');
      var pic = document.createElement('canvas'), g; pic.width = 132; pic.height = 108; g = pic.getContext('2d');
      g.scale(3.6, 3.6); g.translate(18, 27.5); guy(g, s.kind, BLUE, 0, 0);
      var b = document.createElement('b'), i = document.createElement('i');
      el.append(pic, i, b); $('bar').append(el);
      el.onclick = function () { listen(); if (!s.dead) { chosen = chosen === s.id ? -1 : s.id; play('pick'); } };
      cards.push({ s: s, el: el, b: b, i: i, said: '' });
    });
  }
  var midSaid = '';
  function chrome() {
    cards.forEach(function (c) {
      var s = c.s, real = SPEEDS[pace][1], say = s.dead ? 'in ' + Math.ceil(s.dead / real) + 's' : N.men(s) + (s.kind === 'bomber' ? s.cd > 0.05 ? ', ' + Math.ceil(s.cd / real) + 's' : ' ready' : '');
      if (say !== c.said) { c.b.textContent = say; c.said = say; }
      c.el.classList.toggle('dead', !!s.dead); c.el.setAttribute('aria-pressed', String(chosen === s.id));
      c.i.style.width = (s.dead ? 0 : s.hp / KIND[s.kind].max * 100) + '%';
    });
    var t = Math.floor(battle.time / SPEEDS[pace][1]), say = Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2) + '  dying costs ' + Math.round(N.wait(battle) / SPEEDS[pace][1]) + 's';
    if (say !== midSaid) $('mid').textContent = midSaid = say;
  }

  /* ------------------------------------------------------------------ touch */

  function at(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  function nearest(p, side, most) {
    var best = null, bd = most;
    battle.squads.forEach(function (s) { if (s.side !== side || s.dead || side === RED && !N.visible(battle, s, BLUE)) return; var d = Math.hypot(s.x - p.x, s.y - 4 - p.y); if (d < bd) { bd = d; best = s; } });
    return best;
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (!running || drag) return;
    e.preventDefault(); listen();
    var p = at(e), s = nearest(p, BLUE, 28);
    // with bombers picked, a tap next to them is still a throw unless it is right on someone
    if (s && chosen >= 0 && s.id !== chosen && battle.squads[chosen].kind === 'bomber' && Math.hypot(s.x - p.x, s.y - 4 - p.y) > 17) s = null;
    drag = { id: e.pointerId, squad: s, points: [s ? { x: s.x, y: s.y } : p], start: p, moved: false, was: chosen };
    if (s) { if (chosen !== s.id) play('pick'); chosen = s.id; }
    try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var p = at(e), l = drag.points[drag.points.length - 1];
    if (!drag.moved && Math.hypot(p.x - drag.start.x, p.y - drag.start.y) < 10) return;
    drag.moved = true;
    if (drag.squad && Math.hypot(p.x - l.x, p.y - l.y) > 7) drag.points.push(p);
  });
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag, p = at(e), s = d.squad; drag = null;
    if (e.type === 'pointercancel' || !running) return;
    if (order(d, p, s)) chosen = -1;                                 // order given, back to full speed
  }
  function order(d, p, s) {
    if (s && d.moved) {
      if (s.dead) return true;
      var foe = nearest(p, RED, 20);
      if (foe && s.kind !== 'bomber' && d.points.length < 40) { d.points.push(p); N.order(battle, s.id, { type: 'path', points: d.points.slice(1) }); if (Math.hypot(p.x - s.x, p.y - s.y) < 190) N.order(battle, s.id, { type: 'chase', id: foe.id }); }
      else { d.points.push(p); N.order(battle, s.id, { type: 'path', points: d.points.slice(1) }); }
      return true;
    }
    if (s) return d.was === s.id;
    var me = battle.squads[chosen];
    if (!me || me.dead) return false;
    if (me.kind === 'bomber' && !N.carrying(battle, me)) { N.order(battle, me.id, { type: 'throw', x: p.x, y: p.y }); return true; }
    var target = nearest(p, RED, 24);
    if (target) N.order(battle, me.id, { type: 'chase', id: target.id }); else N.order(battle, me.id, { type: 'go', x: p.x, y: p.y });
    return true;
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  document.addEventListener('touchmove', function (e) { if (!e.target.closest || !e.target.closest('.page')) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', function (e) {
    if (!battle || $('title').hidden === false) return;
    if (e.key >= '1' && e.key <= '6' && running) { var s = cards[e.key - 1].s; if (!s.dead) chosen = s.id; }
    if (e.key === 'Escape' || e.key === 'p') { if (running) pause(); else if (!$('note').hidden && battle.phase !== 'over') resume(); }
  });

  /* ---------------------------------------------------------------- screens */

  function size() {
    var f = $('field').getBoundingClientRect(), w = Math.min(f.width, f.height * W / H, 620);
    if (w < 40) return;
    canvas.style.width = w + 'px'; canvas.style.height = w * H / W + 'px';
    var s = w / W * Math.min(window.devicePixelRatio || 1, 2.5);
    if (Math.abs(s - scale) < 0.001 && sprites) return;
    scale = s; canvas.width = Math.round(W * s); canvas.height = Math.round(H * s);
    makeSprites();
    if (battle) drawPaper(battle.map);
  }
  function begin(lv) {
    listen(); level = lv;
    battle = N.newBattle(mapPick, Math.floor(Math.random() * 1e9)); bot = N.newBot(RED, lv);
    looks = {}; words = []; puffs = []; shots = []; feed = null; chosen = -1; drag = null; extra = 0;
    hint = '';
    $('title').hidden = true; $('note').hidden = true; $('game').removeAttribute('aria-hidden');
    size(); drawPaper(battle.map); makeCards(); score(); running = true; last = 0; plan();
  }
  // Every round starts frozen. You draw the plan, then you say when.
  function plan() { planning = true; chosen = -1; $('fight').hidden = false; }
  function fight() { listen(); planning = false; chosen = -1; battle.clock = 0; $('fight').hidden = true; }
  function home() { running = false; $('note').hidden = true; $('title').hidden = false; $('game').setAttribute('aria-hidden', 'true'); foes(); }
  function note(head, line, one, two, lost) {
    running = false; drag = null; $('fight').hidden = true;
    $('nh').textContent = head; $('np').textContent = line; $('stats').textContent = '';
    $('n1').textContent = one[0]; $('n1').onclick = one[1]; $('n2').textContent = two[0]; $('n2').onclick = two[1];
    $('note').classList.toggle('lost', !!lost); $('note').hidden = false;
  }
  function resume() { $('note').hidden = true; $('fight').hidden = !planning; running = true; last = 0; listen(); }
  function pause() { if (running && battle.phase !== 'over') note('Paused', 'nobody is dying right now', ['Back to it', resume], ['Give up', home]); }
  function finish() {
    var won = battle.winner === BLUE, name = N.BOTS[level].name, all = battle.squads.slice().sort(function (p, q) { return q.did - p.did; });
    wins.any = 1;
    if (won) wins[level] = (wins[level] || 0) + 1;
    keep('nohorses.wins', JSON.stringify(wins));
    note(won ? 'You win' : 'You lost', won ? name + ' is going home to think about this.' : name + ' put ' + battle.score[RED] + ' flags in your house.',
      ['Again', function () { begin(level); }], ['Pick someone else', home], !won);
    var mine = all.filter(function (s) { return s.side === BLUE; }), theirs = all.filter(function (s) { return s.side === RED; });
    [['Score', battle.score[BLUE] + ' to ' + battle.score[RED]], ['Best squad', mine[0].name + ', ' + Math.round(mine[0].did) + ' guys'], ['Did their best', mine[5].name + ', ' + Math.round(mine[5].did)], ['Watch out for', theirs[0].name + ', ' + Math.round(theirs[0].did)]].forEach(function (r) {
      var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = r[0]; b.textContent = r[1]; li.append(a, b); $('stats').append(li);
    });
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
      el.children[1].textContent = o.name;
      el.children[2].textContent = wins[i] ? 'beaten ' + wins[i] + (wins[i] === 1 ? ' time' : ' times') : o.line;
      if (wins[i]) el.children[2].className = 'won';
      el.onclick = function () { begin(i); };
      $('foes').append(el);
    });
  }
  function maps() {
    N.MAPS.forEach(function (m, i) {
      var el = document.createElement('button'); el.textContent = m.name;
      el.onclick = function () { mapPick = i; [].forEach.call($('maps').children, function (c, k) { c.setAttribute('aria-pressed', String(k === i)); }); };
      el.setAttribute('aria-pressed', String(i === 0)); $('maps').append(el);
    });
  }
  function speeds() {
    SPEEDS.forEach(function (v, i) {
      var el = document.createElement('button'); el.textContent = v[0];
      el.onclick = function () { pace = i; keep('nohorses.pace', i); [].forEach.call($('pace').children, function (c, k) { c.setAttribute('aria-pressed', String(k === i)); }); };
      el.setAttribute('aria-pressed', String(i === pace)); $('pace').append(el);
    });
  }
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    if (!running || !battle) return;
    var goal = planning ? 0 : SPEEDS[pace][1] * (battle.phase === 'fight' && chosen >= 0 ? THINK : 1);
    rate += (goal - rate) * Math.min(1, dt * (goal < rate ? 16 : 7));   // brakes fast, speeds up gently
    var slow = dt * (planning ? 0 : rate);
    now += slow; extra += slow;
    while (extra >= 1 / 30 && running && !planning) {
      extra -= 1 / 30;
      if (bot) N.botStep(battle, bot, 1 / 30);
      N.step(battle, 1 / 30);
      var before = battle.phase;
      battle.events.forEach(react);
      if (before === 'ready' && battle.clock > 1.55 && battle.round) { looks = {}; marks.width = marks.width; plan(); }
    }
    if (running) { draw(dt, planning ? dt : Math.max(slow, dt * 0.12)); chrome(); }
  }

  $('pause').onclick = pause; $('fight').onclick = fight;
  $('snd').onclick = function () { sound = !sound; keep('nohorses.sound', sound ? 'on' : 'off'); $('snd').textContent = 'Sound: ' + (sound ? 'on' : 'off'); if (sound) { listen(); play('pick'); } };
  $('snd').textContent = 'Sound: ' + (sound ? 'on' : 'off');
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  [].forEach.call(document.querySelectorAll('#how canvas'), function (c) { c.width = 138; c.height = 114; var g = c.getContext('2d'); g.scale(3.7, 3.7); g.translate(18, 28); guy(g, c.dataset.k, BLUE, c.dataset.k === 'runner' ? 1 : 0, 0); });
  new ResizeObserver(size).observe($('field'));
  foes(); maps(); speeds(); score(); requestAnimationFrame(frame);
  window.__noHorses = { get battle() { return battle; }, get bot() { return bot; }, set bot(v) { bot = v; }, begin: begin, get chosen() { return chosen; }, get rate() { return rate; }, get planning() { return planning; }, fight: fight, N: N };
})();
