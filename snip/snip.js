/*
  Snip. A web of threads, nailed to a frame.
  Snip threads (they grow back), then yank a piece. If one thread still holds it, the run is over.
  Everything is visible. Nothing is luck. Every bead has at most four threads, so you can never be stuck.
*/
(function () {
  'use strict';

  var BACK = 2.5, LOOPS = 0.16, NAILS = 0.5;             // seconds until a thread grows back, how tangled the web is, how much of the rim is nailed
  var $ = function (id) { return document.getElementById(id); }, canvas = $('c'), ctx = canvas.getContext('2d'), area = $('field'), app = $('app');
  var touchy = window.matchMedia && matchMedia('(pointer:coarse)').matches, calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function load(k, other) { try { var v = JSON.parse(localStorage.getItem('snip.' + k)); return v === null || typeof v !== typeof other ? other : v; } catch (e) { return other; } }
  function keep(k, v) { try { localStorage.setItem('snip.' + k, JSON.stringify(v)); } catch (e) { /* private window */ } }
  var sound = load('sound', true), small = load('small', false), book = load('book', {}), web = null, cell = 40, ratio = 1, W = 0, H = 0, PAD = 0.75, t0 = 0, state = 'new', ended = 0, flying = [], bits = [], big = 0, burst = 0, lastCut = 0, yankHeld = false, hover = null, bad = null, yanks = 0, shook = 0;

  /* ------------------------------------------------------------------ sound */
  var ear = null, out = null, hush = null;
  function wake() {
    if (!sound) return; var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!ear) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* older phone */ } ear = new A(); var c = ear.createDynamicsCompressor(); c.threshold.value = -14; out = ear.createGain(); out.gain.value = 0.9; out.connect(c); c.connect(ear.destination); hush = ear.createBuffer(1, ear.sampleRate, ear.sampleRate); var d = hush.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ear.state !== 'running') { var p = ear.resume(); if (p && p.catch) p.catch(function () { }); }
  }
  function ok() { return ear && sound && ear.state === 'running'; }
  function pluck(f, long, loud, late) {                  // a string: bright at first, then round
    if (!ok()) return; var t = ear.currentTime + (late || 0), v = ear.createGain(), lp = ear.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 9, t); lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + long * 0.6);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(loud, t + 0.003); v.gain.exponentialRampToValueAtTime(0.0006, t + long); lp.connect(v); v.connect(out);
    ['sawtooth', 'triangle'].forEach(function (s, i) { var o = ear.createOscillator(); o.type = s; o.frequency.value = f * (i ? 1.003 : 1); o.connect(lp); o.start(t); o.stop(t + long + 0.02); });
  }
  function tick(freq, long, loud, late) { if (!ok()) return; var t = ear.currentTime + (late || 0), s = ear.createBufferSource(), f = ear.createBiquadFilter(), v = ear.createGain(); s.buffer = hush; f.type = 'bandpass'; f.Q.value = 2.4; f.frequency.value = freq; v.gain.setValueAtTime(loud, t); v.gain.exponentialRampToValueAtTime(0.0008, t + long); s.connect(f); f.connect(v); v.connect(out); s.start(t, Math.random() * 0.5, long + 0.02); }
  var SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
  function hz(k) { return 196 * Math.pow(2, SCALE[Math.min(10, k)] / 12); }

  /* -------------------------------------------------------------------- web */
  function shape() { var tall = innerHeight > innerWidth; return small ? (tall ? [8, 9] : [12, 8]) : tall ? [10, 14] : [20, 12]; }
  function make(w, h, random) {
    var n = w * h, all = [], x, y, i, j, t, boss = [], beads = [], threads = [];
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x; beads.push({ x: x + (random() - 0.5) * 0.3, y: y + (random() - 0.5) * 0.3, gone: false, near: [] });
      if (x + 1 < w) all.push([i, i + 1]); if (y + 1 < h) all.push([i, i + w]);
      var side = []; if (!x) side.push([-PAD, y]); if (x === w - 1) side.push([w - 1 + PAD, y]); if (!y) side.push([x, -PAD]); if (y === h - 1) side.push([x, h - 1 + PAD]);
      if (side.length && random() < NAILS) all.push([i, n, side[Math.floor(random() * side.length)]]);
    }
    for (i = all.length - 1; i > 0; i--) { j = Math.floor(random() * (i + 1)); t = all[i]; all[i] = all[j]; all[j] = t; }
    for (i = 0; i <= n; i++) boss.push(i); function top(a) { while (boss[a] !== a) a = boss[a] = boss[boss[a]]; return a; }
    all.forEach(function (e) { var a = top(e[0]), b = top(e[1]); if (a === b && random() > LOOPS) return; boss[a] = b; var s = { a: e[0], b: e[1], nail: e[2] || null, cut: 0, gone: false }; beads[e[0]].near.push(threads.length); if (e[1] < n) beads[e[1]].near.push(threads.length); threads.push(s); });
    return { w: w, h: h, n: n, beads: beads, threads: threads, left: n };
  }
  // Everything joined to bead c right now, and whether any of it still reaches a nail.
  function piece(c, now) {
    var seen = {}, list = [c], from = {}, held = -1; seen[c] = true;
    for (var i = 0; i < list.length; i++) web.beads[list[i]].near.forEach(function (k) { var s = web.threads[k]; if (s.gone || cutNow(s, now)) return; if (s.nail) { if (held < 0) { held = k; from.end = list[i]; } return; } var d = s.a === list[i] ? s.b : s.a; if (!seen[d]) { seen[d] = true; from[d] = k; list.push(d); } });
    var why = []; if (held >= 0) { why.push(held); var at = from.end; while (at !== c) { why.push(from[at]); var s = web.threads[from[at]]; at = s.a === at ? s.b : s.a; } }
    return { beads: list, held: held >= 0, why: why };
  }
  function cutNow(s, now) { return s.cut && now - s.cut < BACK * 1000; }

  /* ------------------------------------------------------------------ hands */
  function place(e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / cell - PAD - 0.25, (e.clientY - r.top) / cell - PAD - 0.25]; }
  function ends(s) { var A = web.beads[s.a], B = s.nail ? { x: s.nail[0], y: s.nail[1] } : web.beads[s.b]; return [A, B]; }
  function nearThread(p, now) {
    var best = -1, bd = 0.46; web.threads.forEach(function (s, i) { if (s.gone || cutNow(s, now)) return; var e = ends(s), dx = e[1].x - e[0].x, dy = e[1].y - e[0].y, t = Math.max(0.12, Math.min(0.88, ((p[0] - e[0].x) * dx + (p[1] - e[0].y) * dy) / (dx * dx + dy * dy))), d = Math.hypot(e[0].x + dx * t - p[0], e[0].y + dy * t - p[1]); if (d < bd) { bd = d; best = i; } }); return best;
  }
  function nearBead(p) { var best = -1, bd = 0.62; web.beads.forEach(function (b, i) { if (b.gone) return; var d = Math.hypot(b.x - p[0], b.y - p[1]); if (d < bd) { bd = d; best = i; } }); return best; }
  function begin(now) { if (state === 'new') { state = 'play'; t0 = now; say(''); } }
  function snip(p, now) {
    var k = nearThread(p, now); if (k < 0) return; begin(now); web.threads[k].cut = now; burst = now - lastCut < 900 ? burst + 1 : 0; lastCut = now; tick(3400 + burst * 420, 0.035, 0.7); tick(5200, 0.02, 0.4, 0.028);
  }
  function yank(p, now) {
    var c = nearBead(p); if (c < 0) return; begin(now); var P = piece(c, now);
    if (P.held) { state = 'lost'; ended = now; bad = P.why; shook = calm ? 0 : 1; pluck(73, 0.9, 0.7); pluck(77.5, 0.8, 0.5, 0.02); say('<b>Still held.</b> The red threads were holding it. ' + web.left + ' beads left', 'lost'); return; }
    var n = P.beads.length, inside = {}; P.beads.forEach(function (d) { inside[d] = true; });
    var gx = 0, gy = 0; P.beads.forEach(function (d) { gx += web.beads[d].x / n; gy += web.beads[d].y / n; });
    var F = { t: now, x: gx, y: gy, beads: P.beads.map(function (d) { return [web.beads[d].x - gx, web.beads[d].y - gy]; }), threads: [], turn: (Math.random() - 0.5) * 1.6, dx: (gx - web.w / 2) * 0.5, n: n };
    web.threads.forEach(function (s) { if (s.gone) return; var a = inside[s.a], b = !s.nail && inside[s.b]; if (!a && !b) return; if (a && b && !cutNow(s, now)) F.threads.push([web.beads[s.a].x - gx, web.beads[s.a].y - gy, web.beads[s.b].x - gx, web.beads[s.b].y - gy]); s.gone = true; });
    P.beads.forEach(function (d) { web.beads[d].gone = true; }); web.left -= n; flying.push(F); yanks++; big = Math.max(big, n);
    var k = Math.min(9, Math.floor(Math.log(n) * 2.6)); for (var i = 0; i <= Math.min(4, Math.floor(k / 2)); i++) pluck(hz(Math.min(10, i * 2 + (k > 6 ? 1 : 0))), 0.28 + 0.07 * k, 0.24, i * 0.028); tick(900, 0.06, 0.3);
    if (n > 4) bits.push({ x: gx, y: gy, n: n, t: now });
    if (!web.left) win(now);
  }
  function key() { return web.w + 'x' + web.h; }
  function win(now) {
    state = 'won'; ended = now; var t = (now - t0) / 1000, b = book[key()] || (book[key()] = { best: 0, big: 0 }), old = b.best; if (!old || t < old) b.best = t; b.big = Math.max(b.big, big); keep('book', book); [0, 2, 4, 5, 7].forEach(function (k, i) { pluck(hz(k + 1), 0.6, 0.26, 0.12 + i * 0.07); });
    say('<b>' + (!old ? 'Clear.' : t < old ? 'New best, ' + (old - t).toFixed(2) + ' faster.' : 'Clear.') + '</b> ' + yanks + ' yanks, biggest ' + big, 'won'); show();
  }
  area.addEventListener('pointerdown', function (e) {
    e.preventDefault(); wake(); var now = performance.now(); if (state === 'won' || state === 'lost') { if (now - ended > 450) deal(); return; }
    var p = place(e); if (e.pointerType === 'touch') app.classList.add('touch');
    if (e.button === 2 || yankHeld || (e.pointerType !== 'touch' && e.shiftKey)) yank(p, now); else snip(p, now);
  });
  // the other button while the first is still down: browsers call that a move, not a press
  area.addEventListener('pointermove', function (e) { hover = e.pointerType === 'touch' ? null : place(e); if (e.pointerType !== 'touch' && e.button >= 0 && state !== 'won' && state !== 'lost') { var now = performance.now(); if (e.button === 2 && e.buttons & 2) yank(place(e), now); else if (e.button === 0 && e.buttons & 1) snip(place(e), now); } });
  area.addEventListener('pointerleave', function () { hover = null; });
  function hold(on) { return function (e) { e.preventDefault(); wake(); yankHeld = on; $('yank').classList.toggle('on', on); }; }
  $('yank').addEventListener('pointerdown', hold(true)); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { $('yank').addEventListener(n, hold(false)); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false }); document.addEventListener('touchend', wake);
  document.addEventListener('keydown', function (e) { if (e.repeat || e.ctrlKey || e.metaKey) return; if (e.key === ' ' || e.key === 'r') { e.preventDefault(); wake(); deal(); } else if (e.key === 'f' || e.key === 'x') hold(true)(e); });
  document.addEventListener('keyup', function (e) { if (e.key === 'f' || e.key === 'x') hold(false)(e); });

  /* ---------------------------------------------------------------- drawing */
  function X(x) { return (x + PAD + 0.25) * cell; }
  function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function draw(now) {
    var r = cell * 0.17; ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, W, H); if (shook > 0) { ctx.translate(Math.sin(now / 14) * 6 * shook, 0); shook = Math.max(0, shook - 0.05); }
    ctx.lineCap = 'round'; ctx.strokeStyle = '#a9bdb7'; ctx.lineWidth = 3; ctx.beginPath(); var a = X(-PAD), b = X(web.w - 1 + PAD), c = X(web.h - 1 + PAD); ctx.rect(a, a, b - a, c - a); ctx.stroke();
    web.threads.forEach(function (s, i) {
      if (s.gone) return; var e = ends(s), x1 = X(e[0].x), y1 = X(e[0].y), x2 = X(e[1].x), y2 = X(e[1].y), red = bad && bad.indexOf(i) >= 0; ctx.strokeStyle = red ? '#c8102e' : '#17332e'; ctx.lineWidth = cell * (red ? 0.17 : 0.095);
      if (s.cut && now - s.cut >= BACK * 1000) { if (state === 'play') { tick(1500, 0.03, 0.12); } s.cut = 0; s.back = now; }
      if (s.cut) { var k = state === 'play' ? (now - s.cut) / (BACK * 1000) : (ended - s.cut) / (BACK * 1000), g = 0.13 + 0.37 * k * k; ctx.strokeStyle = '#e4572e'; ctx.globalAlpha = 0.55 + 0.45 * k; line(x1, y1, x1 + (x2 - x1) * g, y1 + (y2 - y1) * g); line(x2, y2, x2 + (x1 - x2) * g, y2 + (y1 - y2) * g); ctx.globalAlpha = 1; }
      else { if (s.back && now - s.back < 160) ctx.lineWidth *= 1.8 - (now - s.back) / 200; line(x1, y1, x2, y2); }
      if (s.nail) { ctx.fillStyle = '#17332e'; ctx.fillRect(x2 - cell * 0.12, y2 - cell * 0.12, cell * 0.24, cell * 0.24); }
    });
    web.beads.forEach(function (q) { if (q.gone) return; ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(X(q.x), X(q.y), r, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff70'; ctx.beginPath(); ctx.arc(X(q.x) - r * 0.3, X(q.y) - r * 0.35, r * 0.28, 0, 7); ctx.fill(); });
    flying = flying.filter(function (F) {                // the piece comes off the wall at you
      var k = (now - F.t) / (calm ? 180 : 420); if (k >= 1) return false; var z = 1 + k * 0.7; ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.translate(X(F.x + F.dx * k), X(F.y) + cell * (k * k * 7 - k * 1.6)); ctx.rotate(F.turn * k); ctx.scale(z, z); ctx.strokeStyle = '#12805c'; ctx.lineWidth = cell * 0.13; F.threads.forEach(function (s) { line(s[0] * cell, s[1] * cell, s[2] * cell, s[3] * cell); }); ctx.fillStyle = '#12805c'; F.beads.forEach(function (q) { ctx.beginPath(); ctx.arc(q[0] * cell, q[1] * cell, r * 1.15, 0, 7); ctx.fill(); }); ctx.restore(); return true;
    });
    bits = bits.filter(function (q) { var k = (now - q.t) / 700; if (k >= 1) return false; ctx.globalAlpha = Math.min(1, (1 - k) * 2); ctx.fillStyle = '#17332e'; ctx.strokeStyle = '#dfe7e4'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.font = '800 ' + Math.min(70, 24 + q.n * 1.8) + 'px "Bricolage Grotesque",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(q.n, X(q.x), X(q.y) - k * 24); ctx.fillText(q.n, X(q.x), X(q.y) - k * 24); ctx.globalAlpha = 1; return true; });
    if (hover && state !== 'won' && state !== 'lost') { var h = nearThread(hover, now); if (h >= 0) { var e = ends(web.threads[h]); ctx.strokeStyle = '#17332e38'; ctx.lineWidth = cell * 0.3; line(X(e[0].x), X(e[0].y), X(e[1].x), X(e[1].y)); } }
  }
  function fit() { if (!web) return; var r = area.getBoundingClientRect(); if (r.width < 40 || r.height < 40) return; cell = Math.min(58, r.width / (web.w + 1), r.height / (web.h + 1)); ratio = Math.min(3, window.devicePixelRatio || 1); W = cell * (web.w + 1); H = cell * (web.h + 1); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
  function say(t, cls) { var el = $('say'); el.className = cls || ''; el.innerHTML = t; }
  function show() { var b = book[key()]; $('best').innerHTML = '<b>' + (b && b.best ? b.best.toFixed(2) : '-') + '</b>best'; $('size').textContent = small ? 'small web' : 'full web'; $('snd').textContent = 'sound ' + (sound ? 'on' : 'off'); }
  function deal() { var s = shape(); web = make(s[0], s[1], Math.random); state = 'new'; t0 = ended = 0; flying = []; bits = []; bad = null; big = yanks = burst = 0; fit(); show(); say(touchy || app.classList.contains('touch') ? '<b>Tap threads to snip them.</b> Hold YANK and tap a piece to rip it out. If anything still holds it, you lose.' : '<b>Left click snips a thread. Right click yanks a piece.</b> If anything still holds it, you lose. Threads grow back.'); }
  $('again').onclick = function () { wake(); deal(); this.blur(); }; $('size').onclick = function () { small = !small; keep('small', small); deal(); this.blur(); }; $('snd').onclick = function () { sound = !sound; keep('sound', sound); show(); wake(); this.blur(); };
  new ResizeObserver(function () { if (!web) return; var s = shape(); if (state === 'new' && (s[0] !== web.w || s[1] !== web.h)) deal(); else fit(); }).observe(area);
  if (touchy) app.classList.add('touch');
  function frame(now) { requestAnimationFrame(frame); if (!web) return; $('time').textContent = state === 'new' ? '0.0' : state === 'play' ? ((now - t0) / 1000).toFixed(1) : ((ended - t0) / 1000).toFixed(2); draw(state === 'lost' ? Math.max(ended, now) : now); }
  deal(); requestAnimationFrame(frame);
  window.__snip = { get web() { return web; }, get cell() { return cell; }, get state() { return state; }, piece: piece, PAD: PAD, cutNow: cutNow };
})();
