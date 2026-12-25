/*
  One Line: everything you see, hear and touch. field.js knows the rules.
  A square opens when your line goes through its middle, so cutting between two corners is safe.
*/
(function () {
  'use strict';

  var F = window.Field, $ = function (id) { return document.getElementById(id); }, canvas = $('c'), ctx = canvas.getContext('2d'), area = $('field'), app = $('app');
  var SIZES = [['Small', 9, 9, 10], ['Tall', 11, 15, 28], ['Medium', 16, 16, 40], ['Big', 30, 16, 99]];
  var MIDDLE = 0.38, touchy = window.matchMedia && matchMedia('(pointer:coarse)').matches, calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var COLOR = ['', '#1d4fd7', '#12803c', '#d92424', '#231a86', '#8c1d18', '#0b7a86', '#14161c', '#6a7284'];

  function load(key, other) { try { var v = JSON.parse(localStorage.getItem('oneline.' + key)); return v === null || typeof v !== typeof other ? other : v; } catch (e) { return other; } }
  function keep(key, value) { try { localStorage.setItem('oneline.' + key, JSON.stringify(value)); } catch (e) { /* private window: just forget */ } }
  var tiny = Math.min(screen.width || 9999, screen.height || 9999, Math.max(innerWidth, 1), Math.max(innerHeight, 1)) < 600 && touchy;      // the big board needs more room than a phone has
  var size = Math.min(tiny ? 2 : 3, Math.max(0, load('size', touchy ? 1 : 2))), sound = load('sound', true), above = load('above', false), book = load('book', {});

  var g = null, cell = 30, ox = 0, oy = 0, ratio = 1, t0 = 0, ended = 0, born = null, route = [], stroke = null, streak = 0, longest = 0, lastOpen = 0, shown = 0, freeAt = 0, wasFree = false, hover = null, flagHeld = false, ringed = [], dirty = true, result = null, W = 0, H = 0;

  /* ------------------------------------------------------------------ sound */

  var ear = null, out = null, hush = null;
  function wake() {
    if (!sound) return; var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!ear) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* older phone */ }
      ear = new A(); var c = ear.createDynamicsCompressor(); c.threshold.value = -16; out = ear.createGain(); out.gain.value = 0.8; out.connect(c); c.connect(ear.destination);
      hush = ear.createBuffer(1, ear.sampleRate, ear.sampleRate); var d = hush.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ear.state !== 'running') { var p = ear.resume(); if (p && p.catch) p.catch(function () { }); }
  }
  function note(f, long, loud, shape, late, to) { if (!ear || !sound || ear.state !== 'running') return; var t = ear.currentTime + (late || 0), o = ear.createOscillator(), v = ear.createGain(); o.type = shape || 'triangle'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(loud, t + 0.004); v.gain.exponentialRampToValueAtTime(0.0008, t + long); o.connect(v); v.connect(out); o.start(t); o.stop(t + long + 0.02); }
  function brush(from, to, long, loud) { if (!ear || !sound || ear.state !== 'running') return; var t = ear.currentTime, s = ear.createBufferSource(), f = ear.createBiquadFilter(), v = ear.createGain(); s.buffer = hush; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(loud, t); v.gain.exponentialRampToValueAtTime(0.0008, t + long); s.connect(f); f.connect(v); v.connect(out); s.start(t, Math.random() * 0.5, long); }
  var STEPS = [0, 2, 4, 7, 9], lastNote = 0;
  function ping(k) { var now = performance.now(); if (now - lastNote < 22) return; lastNote = now; k = Math.min(13, Math.floor(k / 2)); note(294 * Math.pow(2, (STEPS[k % 5] + 12 * Math.floor(k / 5)) / 12), 0.09, 0.15); brush(3000, 2200, 0.02, 0.07); }

  /* -------------------------------------------------------------- the board */

  function shape() { var s = SIZES[size], turn = s[1] > s[2] && innerHeight > innerWidth; return turn ? [s[2], s[1], s[3]] : [s[1], s[2], s[3]]; }
  function deal() {
    var s = shape(); g = F.make(s[0], s[1], s[2]); born = new Float64Array(g.n); t0 = ended = 0; route = []; stroke = null; streak = longest = 0; ringed = []; wasFree = false; result = null; hover = null; dirty = true;
    app.classList.remove('playing'); fit(); say(''); hud(); stats();
  }
  function fit() {
    if (!g) return; var r = area.getBoundingClientRect(); if (r.width < 40 || r.height < 40) return;
    cell = Math.min(46, Math.floor(Math.min((r.width - 6) / g.w, (r.height - 6) / g.h) * 2) / 2); ratio = Math.min(3, window.devicePixelRatio || 1);
    W = cell * g.w + 6; H = cell * g.h + 6; ox = oy = 3; canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); dirty = true;
  }
  function tile(x, y, inset, r) { var a = ox + x * cell + inset, b = oy + y * cell + inset, s = cell - inset * 2; ctx.beginPath(); ctx.moveTo(a + r, b); ctx.arcTo(a + s, b, a + s, b + s, r); ctx.arcTo(a + s, b + s, a, b + s, r); ctx.arcTo(a, b + s, a, b, r); ctx.arcTo(a, b, a + s, b, r); ctx.closePath(); }
  function draw(now) {
    var c, x, y, busy = false, over = g.dead >= 0, gold = g.free && !over && !g.won, glow = gold && !calm ? 0.5 + 0.5 * Math.sin((now - freeAt) / 170) : 0.5, font = '800 ' + Math.round(cell * 0.7) + 'px "Saira Semi Condensed","Arial Narrow",sans-serif';
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.fillStyle = gold ? '#ffb300' : over ? '#7a2c30' : g.won ? '#2f9e70' : '#0f131c'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, W, H, 6) : ctx.rect(0, 0, W, H); ctx.fill(); ctx.fillStyle = '#b7c0d3'; ctx.fillRect(ox, oy, cell * g.w, cell * g.h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (c = 0; c < g.n; c++) {
      x = c % g.w; y = Math.floor(c / g.w); var age = g.open[c] && born[c] ? (now - born[c]) / 130 : 1;
      if (g.open[c]) {
        ctx.fillStyle = age < 1 && !calm ? '#fff4d2' : '#f3f5fa'; ctx.fillRect(ox + x * cell + 0.5, oy + y * cell + 0.5, cell - 1, cell - 1); if (age < 1) busy = true;
        if (g.num[c]) { ctx.font = font; ctx.fillStyle = COLOR[g.num[c]]; ctx.fillText(g.num[c], ox + (x + 0.5) * cell, oy + (y + 0.54) * cell); }
        continue;
      }
      var free = gold && g.proof[c] !== 2, mine = (over || g.won) && g.mine[c];
      ctx.fillStyle = free ? 'rgb(' + Math.round(196 + 34 * glow) + ',' + Math.round(138 + 26 * glow) + ',' + Math.round(26 + 14 * glow) + ')' : '#56648a'; tile(x, y, 0.75, cell * 0.2); ctx.fill();
      ctx.fillStyle = '#ffffff24'; tile(x, y, 0.75, cell * 0.2); ctx.save(); ctx.clip(); ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell * 0.16); ctx.restore();
      if (g.flag[c] || (g.won && mine)) flag(x, y, over && !g.mine[c]);
      else if (mine) { ctx.fillStyle = c === g.dead ? '#fff' : '#141824'; if (c === g.dead) { ctx.fillStyle = '#ff4a3f'; ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell); ctx.fillStyle = '#fff'; } bomb(x, y); }
    }
    if (over) { busy = !calm; ringed.forEach(function (d) { ctx.strokeStyle = '#3ddc97'; ctx.lineWidth = Math.max(2.5, cell * 0.11) * (calm ? 1 : 0.8 + 0.35 * Math.sin(now / 160)); tile(d % g.w, Math.floor(d / g.w), cell * 0.08, cell * 0.18); ctx.stroke(); }); }
    if (gold && !calm) busy = true;
    if (g.won && ended) { var k = calm ? 1 : Math.min(1, (now - ended) / 1100); paint(route, k); if (k < 1) busy = true; }
    else if (over) paint(route.slice(-1), 1);
    else if (stroke) { trail(now); busy = true; }
    if (hover && !over && !g.won && (!stroke || stroke.lift)) { ctx.strokeStyle = flagHeld || hover.flag ? '#ff5a4f' : '#ffb300'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox + hover.x * cell, oy + hover.y * cell, cell * 0.2, 0, 7); ctx.stroke(); }
    return busy;
  }
  function flag(x, y, wrong) { var a = ox + x * cell, b = oy + y * cell, s = cell; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, s * 0.07); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a + s * 0.36, b + s * 0.24); ctx.lineTo(a + s * 0.36, b + s * 0.78); ctx.stroke(); ctx.fillStyle = '#ff5a4f'; ctx.beginPath(); ctx.moveTo(a + s * 0.38, b + s * 0.22); ctx.lineTo(a + s * 0.76, b + s * 0.37); ctx.lineTo(a + s * 0.38, b + s * 0.53); ctx.fill(); if (wrong) { ctx.strokeStyle = '#141824'; ctx.lineWidth = s * 0.1; ctx.beginPath(); ctx.moveTo(a + s * 0.2, b + s * 0.2); ctx.lineTo(a + s * 0.8, b + s * 0.8); ctx.moveTo(a + s * 0.8, b + s * 0.2); ctx.lineTo(a + s * 0.2, b + s * 0.8); ctx.stroke(); } }
  function bomb(x, y) { var a = ox + (x + 0.5) * cell, b = oy + (y + 0.5) * cell, r = cell * 0.22; ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(1.5, cell * 0.07); ctx.beginPath(); for (var i = 0; i < 4; i++) { var q = i * Math.PI / 4; ctx.moveTo(a - Math.cos(q) * r * 1.5, b - Math.sin(q) * r * 1.5); ctx.lineTo(a + Math.cos(q) * r * 1.5, b + Math.sin(q) * r * 1.5); } ctx.stroke(); }
  function trail(now) {                                  // the line behind your hand
    var P = stroke.pts, i, end = P.length - 1; if (end < 1) return; ctx.lineCap = ctx.lineJoin = 'round';
    [['#141824', 0.2, 0.55], [stroke.flags ? '#ff5a4f' : '#ffb300', 0.12, 1]].forEach(function (s) { ctx.strokeStyle = s[0]; for (i = end; i > 0; i--) { var a = 1 - (now - P[i][2]) / 650; if (a <= 0) break; ctx.globalAlpha = a * s[2]; ctx.lineWidth = cell * s[1]; ctx.beginPath(); ctx.moveTo(ox + P[i - 1][0] * cell, oy + P[i - 1][1] * cell); ctx.lineTo(ox + P[i][0] * cell, oy + P[i][1] * cell); ctx.stroke(); } }); ctx.globalAlpha = 1;
  }
  function paint(list, k) {                              // the whole route, first colour to last
    var total = list.reduce(function (s, r) { return s + r.pts.length; }, 0), upto = total * k, n = 0; ctx.lineCap = ctx.lineJoin = 'round';
    [[0.2, true], [0.12, false]].forEach(function (s) { n = 0; list.forEach(function (r) { var P = r.pts; for (var i = 0; i < P.length && n < upto; i++, n++) { var hue = 42 + 288 * (n / Math.max(1, total)); ctx.strokeStyle = s[1] ? '#141824' : g.won ? 'hsl(' + hue + ' 95% 52%)' : '#ffb300'; ctx.lineWidth = cell * s[0]; ctx.beginPath(); ctx.moveTo(ox + (i ? P[i - 1][0] : P[i][0]) * cell, oy + (i ? P[i - 1][1] : P[i][1]) * cell); ctx.lineTo(ox + P[i][0] * cell + (i ? 0 : 0.01), oy + P[i][1] * cell); ctx.stroke(); } }); });
  }

  /* ------------------------------------------------------------------ hands */

  function id(x, y) { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= g.w || y >= g.h ? -1 : y * g.w + x; }
  function hit(c, force) {                               // the line went through square c
    if (g.dead >= 0 || g.won) return;
    var flags = stroke.flags || flagHeld;
    if (flags) { if (g.open[c] || !g.started) return; if (stroke.plant === undefined) stroke.plant = g.flag[c] ? 0 : 1; if (g.flag[c] !== stroke.plant) { g.flag[c] = stroke.plant; note(stroke.plant ? 520 : 390, 0.05, 0.12, 'square'); hud(); } return; }
    if (g.open[c]) {                                     // a number whose flags are all planted opens the rest around it
      if (g.num[c] && F.around(g, c) === g.num[c]) g.near[c].forEach(function (d) { if (!g.open[d] && !g.flag[d]) one(d); });
      return;
    }
    one(c);
  }
  function one(c) {
    if (g.dead >= 0 || g.won || g.flag[c]) return;
    var now = performance.now(), first = !g.started, out = F.open(g, c);
    if (first && g.started) { t0 = now; app.classList.add('playing'); say(''); }
    if (g.dead >= 0) { lose(now); return; }
    if (!out.length) return;
    out.forEach(function (d, i) { born[d] = now + (calm ? 0 : Math.min(140, i * 1.2)); });
    streak++; longest = Math.max(longest, streak); if (out.length > 5) { brush(500, 3800, 0.22, 0.2); note(392, 0.16, 0.14, 'triangle', 0, 784); } else ping(streak);
    if (g.won) win(now);
  }
  function along(p, q) {                                 // every square whose middle the line passes, in order
    var x0 = Math.max(0, Math.floor(Math.min(p[0], q[0]) - MIDDLE)), x1 = Math.min(g.w - 1, Math.floor(Math.max(p[0], q[0]) + MIDDLE)), y0 = Math.max(0, Math.floor(Math.min(p[1], q[1]) - MIDDLE)), y1 = Math.min(g.h - 1, Math.floor(Math.max(p[1], q[1]) + MIDDLE)), dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy, list = [];
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { var cx = x + 0.5, cy = y + 0.5, t = L ? Math.max(0, Math.min(1, ((cx - p[0]) * dx + (cy - p[1]) * dy) / L)) : 0, ex = p[0] + dx * t - cx, ey = p[1] + dy * t - cy; if (ex * ex + ey * ey <= MIDDLE * MIDDLE) list.push([t, y * g.w + x]); }
    return list.sort(function (a, b) { return a[0] - b[0]; });
  }
  function move(p, now) {
    var P = stroke.pts, from = P[P.length - 1]; if (Math.abs(from[0] - p[0]) + Math.abs(from[1] - p[1]) < 0.02) return;
    P.push([p[0], p[1], now]);
    along(from, p).forEach(function (h) { if (h[1] === stroke.on) return; stroke.on = h[1]; hit(h[1]); });
  }
  function start(p, flags, now) { stroke = { pts: [[p[0], p[1], now]], flags: flags, on: -1, lift: false }; route.push(stroke); streak = 0; }
  function spot(e) { var r = canvas.getBoundingClientRect(), up = above && e.pointerType === 'touch' ? 58 : 0; return [(e.clientX - r.left - ox) / cell, (e.clientY - up - r.top - oy) / cell]; }

  var held = null;                                       // a finger that has not decided yet: tap, drag, or long press
  area.addEventListener('pointerdown', function (e) {
    e.preventDefault(); wake();
    if (g.dead >= 0 || g.won) { if (performance.now() - ended > 380) deal(); return; }
    if (stroke || held) return;
    var p = spot(e), now = performance.now(), c = id(p[0], p[1]); try { area.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
    if (e.pointerType === 'touch') { app.classList.add('touch'); hover = { x: p[0], y: p[1] }; dirty = true; held = { id: e.pointerId, p: p, c: c, x: e.clientX, y: e.clientY, timer: setTimeout(function () { if (!held || !g.started) return; var h = held; held = null; start(h.p, true, performance.now()); stroke.id = h.id; stroke.on = h.c; if (h.c >= 0) hit(h.c); dirty = true; }, 300) }; if (flagHeld) decide(now); return; }
    if (e.button > 2) return;
    start(p, e.button === 2, now); stroke.id = e.pointerId; stroke.on = c; if (c >= 0) { if (e.button === 1) { if (g.open[c]) hit(c); } else hit(c); } dirty = true;
  });
  function decide(now) { var h = held; held = null; clearTimeout(h.timer); start(h.p, false, now); stroke.id = h.id; stroke.on = h.c; if (h.c >= 0) hit(h.c); }
  area.addEventListener('pointermove', function (e) {
    var now = performance.now(), p;
    if (held && e.pointerId === held.id) { p = spot(e); hover = { x: p[0], y: p[1] }; dirty = true; if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > Math.max(7, cell * 0.28)) decide(now); else { if (above) { held.p = p; held.c = id(p[0], p[1]); } return; } }
    if (!stroke) { if (e.pointerType !== 'touch') { p = spot(e); hover = id(p[0], p[1]) >= 0 ? { x: p[0], y: p[1] } : null; dirty = true; } return; }
    if (e.pointerId !== stroke.id) return;
    var all = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!all.length) all = [e];
    for (var i = 0; i < all.length && stroke; i++) { p = spot(all[i]); if (g.dead >= 0 || g.won) break; move(p, now); }
    p = spot(e); hover = { x: p[0], y: p[1] }; dirty = true;
  });
  function lift(e) {
    wake();
    if (held && e.pointerId === held.id) { if (e.type === 'pointerup') decide(performance.now()); else { clearTimeout(held.timer); held = null; } }
    if (stroke && e.pointerId === stroke.id) stroke = null;
    if (e.pointerType === 'touch') hover = null; dirty = true;
  }
  area.addEventListener('pointerup', lift); area.addEventListener('pointercancel', lift);
  area.addEventListener('pointerleave', function () { if (!stroke) { hover = null; dirty = true; } });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('touchend', wake);
  function hold(on) { return function (e) { e.preventDefault(); flagHeld = on; $('flag').classList.toggle('on', on); if (stroke) stroke.plant = undefined; dirty = true; }; }
  $('flag').addEventListener('pointerdown', hold(true)); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { $('flag').addEventListener(n, hold(false)); });
  document.addEventListener('keydown', function (e) { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === ' ' || e.key === 'r' || e.key === 'F2') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); wake(); deal(); } else if (e.key === 'f' || e.key === 'Shift') hold(true)(e); else if (e.key >= '1' && e.key <= (tiny ? '3' : '4')) choose(+e.key - 1); });
  document.addEventListener('keyup', function (e) { if (e.key === 'f' || e.key === 'Shift') hold(false)(e); });

  /* ---------------------------------------------------------------- the ends */

  function page() { return book[size] || (book[size] = { best: 0, last: [], row: 0, top: 0, won: 0, played: 0 }); }
  function secs(t) { return t.toFixed(2); }
  function close(now) { ended = now; stroke = null; held = null; hover = null; app.classList.remove('playing'); hud(); }
  function lose(now) {
    var b = page(); b.played++; var had = b.row; b.row = 0; keep('book', book); F.full(g); ringed = F.sure(g).filter(function (d) { return !g.flag[d]; });
    note(150, 0.34, 0.5, 'sawtooth', 0, 44); brush(900, 130, 0.4, 0.6);
    say(g.why === 'guess' ? '<b>That was a guess.</b> The green ones were safe for sure.' : ringed.length ? '<b>That was a mine for sure.</b> The green ones were safe.' : '<b>That was a mine for sure.</b> Any gold one was free.', 'lost'); close(now); stats(had > 1 ? had : 0);
  }
  function win(now) {
    var b = page(), t = (now - t0) / 1000, old = b.best; b.played++; b.won++; b.row++; b.top = Math.max(b.top, b.row); b.last.push(t); if (b.last.length > 5) b.last.shift(); var record = !old || t < old; if (record) b.best = t; keep('book', book);
    var w = F.work(g); result = { t: t, rate: w / t, long: longest, record: record };
    [523, 659, 784, 1047].concat(record ? [1319, 1568] : []).forEach(function (f, i) { note(f, 0.2, 0.2, 'triangle', i * 0.07); });
    say('<b>' + (record ? (old ? 'New best. ' + secs(old - t) + ' faster.' : 'First clear.') : 'Clear.') + '</b> ' + (w / t).toFixed(2) + ' 3BV/s, longest line ' + longest + ' squares', 'won'); close(now); stats();
  }
  function say(t, cls) { var el = $('say'); el.innerHTML = t || (g && g.started ? '' : 'Drag through squares to open them. Go around the mines.'); el.className = cls || ''; }
  function hud() { var f = 0; for (var c = 0; c < g.n; c++) f += g.flag[c]; $('mines').textContent = g.m - f; }
  function stats(lost) {
    var b = page(), avg = b.last.length === 5 ? secs(b.last.reduce(function (a, x) { return a + x; }, 0) / 5) : '-', el = $('stats'); el.textContent = '';
    [[b.best ? secs(b.best) : '-', 'best', result && result.record], [avg, 'last 5 avg'], [lost ? 'lost ' + lost : b.row, 'wins in a row', b.row > 1 && b.row === b.top], [b.top, 'best row']].forEach(function (s) { var d = document.createElement('div'), a = document.createElement('span'), t = document.createElement('small'); a.textContent = s[0]; t.textContent = s[1]; if (s[2]) d.className = 'hot'; d.append(a, t); el.append(d); });
  }
  function choose(i) { size = i; keep('size', i); [].forEach.call($('sizes').children, function (b, k) { b.setAttribute('aria-pressed', String(k === i)); }); deal(); }
  SIZES.forEach(function (s, i) { if (tiny && i === 3) return; var b = document.createElement('button'), t = document.createElement('small'); b.textContent = s[0]; t.textContent = s[1] + 'x' + s[2] + ', ' + s[3]; b.append(t); b.setAttribute('aria-pressed', String(i === size)); b.onclick = function () { wake(); choose(i); b.blur(); }; $('sizes').append(b); });
  if (tiny) $('sizes').style.gridTemplateColumns = 'repeat(3,1fr)';
  $('new').onclick = function () { wake(); deal(); this.blur(); };
  function labels() { $('snd').textContent = 'sound ' + (sound ? 'on' : 'off'); $('tip').textContent = above ? 'line: above finger' : 'line: under finger'; $('tip').hidden = !touchy && !app.classList.contains('touch'); }
  $('snd').onclick = function () { sound = !sound; keep('sound', sound); labels(); wake(); setTimeout(function () { ping(4); }, 60); };
  $('tip').onclick = function () { above = !above; keep('above', above); labels(); };
  var HELP = ['<b>Gold</b> means nothing can be figured out. Any gold square is safe, pick one.', '<b>No gold</b> means a safe square is there somewhere. Guessing always loses.', 'You only open a square if you cross its <b>middle</b>. Cutting corners is fine.', touchy ? '<b>Long press</b> or hold the button for flags. Your line passes over flags safely.' : '<b>Right drag</b> or hold F for flags. Your line passes over flags safely.', 'Drag over a number with all its flags and it opens the rest around it.', touchy ? 'Finger in the way? Switch the line to <b>above finger</b>.' : '<b>Space</b> for a new board, <b>1 to 4</b> for the size.'], tipAt = 0;
  $('help').onclick = function () { say(HELP[tipAt % HELP.length], 'free'); tipAt++; $('help').textContent = 'next (' + ((tipAt - 1) % HELP.length + 1) + ' of ' + HELP.length + ')'; };

  /* ------------------------------------------------------------------- time */

  function frame(now) {
    requestAnimationFrame(frame); if (!g) return;
    if (g.started && g.dead < 0 && !g.won) {
      if (g.fresh) { F.look(g); dirty = true; }
      if (g.free && !wasFree) { freeAt = now; say('<b>Nothing to figure out.</b> Any gold square is free.', 'free'); note(784, 0.12, 0.13, 'sine'); note(1175, 0.2, 0.13, 'sine', 0.08); } else if (!g.free && wasFree) say(''); wasFree = g.free;
      shown = (now - t0) / 1000; $('time').textContent = Math.max(0, shown).toFixed(1);
    } else $('time').textContent = ended && t0 ? secs((ended - t0) / 1000) : '0.0';
    if (dirty) { dirty = draw(now); }
  }
  new ResizeObserver(function () { if (!g) return; if (!g.started) { var s = shape(); if (s[0] !== g.w) { deal(); return; } } fit(); }).observe(area);
  if (document.fonts && document.fonts.load) document.fonts.load('800 20px "Saira Semi Condensed"').then(function () { dirty = true; }, function () { });
  if (touchy) app.classList.add('touch');
  labels(); deal(); requestAnimationFrame(frame);
  window.__line = { get g() { return g; }, get cell() { return cell; }, F: F, get route() { return route; }, get stroke() { return stroke; } };
})();
