/*
  Hush: everything you see, hear and touch. tissue.js is the equation.
  Tapping only wakes a round patch of tissue. The jump, the cancelling, the mess when you mistime it: all of that is the equation.
*/
(function () {
  'use strict';

  var T = window.Tissue, $ = function (id) { return document.getElementById(id); }, sea = $('sea'), canvas = $('c'), ctx = canvas.getContext('2d'), area = $('field'), wrap = $('wrap');
  // eyes to start with, then the size of the sheet when the screen is taller than wide
  var BOARDS = [[1, 1, 56, 76], [2, 2, 60, 82], [4, 4, 70, 96], [7, 8, 84, 116], [14, 16, 108, 150], [24, 27, 130, 200]], SPEEDS = [['slow', 130], ['normal', 180], ['fast', 260]], JUMP = 18, LEAN = 0.16;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, roomy = Math.min(innerWidth, innerHeight) > 600 || innerWidth > 1000;
  function load(k, other) { try { var v = JSON.parse(localStorage.getItem('hush.' + k)); return v === null || typeof v !== typeof other ? other : v; } catch (e) { return other; } }
  function keep(k, v) { try { localStorage.setItem('hush.' + k, JSON.stringify(v)); } catch (e) { /* private window */ } }
  var level = Math.min(roomy ? 5 : 4, Math.max(0, load('level', 0))), speed = Math.min(2, Math.max(0, load('speed', 0))), arrows = load('arrows', true), sound = load('sound', true), book = load('book', {});
  var s = null, spare = {}, job = null, eyes = [], marks = [], taps = [], state = 'wait', t0 = 0, ended = 0, extra = 0, last = 0, zero = -1, began = 0, first = 0, pokes = 0, cell = 5, ratio = 1, nextId = 0, alive = 0;

  /* ------------------------------------------------------------------ sound: every eye sings once a turn, so the room empties as you clear it */
  var ear = null, out = null, hall = null, SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27];
  function wake() {
    if (!sound) return; var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!ear) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* older phone */ }
      ear = new A(); var c = ear.createDynamicsCompressor(), i, k; c.threshold.value = -18; out = ear.createGain(); out.gain.value = 0.9; out.connect(c); c.connect(ear.destination);
      var b = ear.createBuffer(2, Math.floor(ear.sampleRate * 1.6), ear.sampleRate); for (k = 0; k < 2; k++) { var d = b.getChannelData(k), low = 0; for (i = 0; i < d.length; i++) { low += ((Math.random() * 2 - 1) - low) * 0.22; d[i] = low * Math.pow(1 - i / d.length, 2.6); } }
      hall = ear.createConvolver(); hall.buffer = b; var g = ear.createGain(); g.gain.value = 0.9; hall.connect(g); g.connect(out);
    }
    if (ear.state !== 'running') { var p = ear.resume(); if (p && p.catch) p.catch(function () { }); }
  }
  function tone(f, long, loud, o) {
    if (!ear || !sound || ear.state !== 'running') return; o = o || {}; var t = ear.currentTime + (o.late || 0), v = ear.createGain(), pan = ear.createStereoPanner ? ear.createStereoPanner() : null;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(loud, t + (o.soft || 0.006)); v.gain.exponentialRampToValueAtTime(0.0004, t + long);
    [[1, 1], [2.01, 0.28], [3.9, 0.1]].forEach(function (p) { var q = ear.createOscillator(), a = ear.createGain(); q.frequency.setValueAtTime(f * p[0], t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to * p[0], t + long); a.gain.value = p[1]; q.connect(a); a.connect(v); q.start(t); q.stop(t + long + 0.03); });
    if (pan) { pan.pan.value = Math.max(-0.8, Math.min(0.8, o.pan || 0)); v.connect(pan); v = pan; } v.connect(out); var w = ear.createGain(); w.gain.value = o.wet === undefined ? 0.5 : o.wet; v.connect(w); w.connect(hall);
  }
  function hz(k, base) { return (base || 110) * Math.pow(2, SCALE[k % 12] / 12); }

  /* ----------------------------------------------------------------- boards */
  function dims(k) { var b = BOARDS[k], wide = innerWidth > innerHeight; return wide ? [b[3], b[2]] : [b[2], b[3]]; }
  function good(k, sh) {
    var e = T.eyes(sh), b = BOARDS[k]; if (e.length < b[0] || e.length > b[1]) return false;
    var in1 = e.every(function (q) { return q.x > 9 && q.y > 9 && q.x < sh.w - 9 && q.y < sh.h - 9; }); if (k < 3 && !in1) return false;
    if (k === 1) return e[0].turn !== e[1].turn && Math.hypot(e[0].x - e[1].x, e[0].y - e[1].y) > 24;
    if (k === 2) return e.filter(function (q) { return q.turn > 0; }).length === 2;
    return true;
  }
  // Boards are grown a little at a time in the background, so the next one is always ready.
  function grow(k, budget) {
    var d = dims(k), key = k + ':' + d[0]; if (spare[key]) return true;
    if (!job || job.key !== key) job = { key: key, s: null, n: 0 };
    var until = performance.now() + budget;
    while (performance.now() < until) {
      if (!job.s) { job.s = T.sheet(d[0], d[1]); if (k === 0) T.plant(job.s, d[0] * (0.36 + Math.random() * 0.28), d[1] * (0.4 + Math.random() * 0.2), Math.random() < 0.5 ? 1 : -1); else T.tangle(job.s, k < 3 ? 14 : 12, Math.random); job.n = 0; }
      for (var i = 0; i < 20; i++) T.step(job.s); job.n += 20;
      if (job.n >= 700) { if (good(k, job.s)) { spare[key] = job.s; job = null; return true; } job.s = null; }
    }
    return false;
  }
  function deal() {
    state = 'wait'; s = null; eyes = []; marks = []; taps = []; t0 = ended = 0; zero = -1; extra = 0; pokes = 0; first = 0; began = performance.now(); show(); say('growing a board'); fit();
  }
  function start() {
    var d = dims(level), key = level + ':' + d[0]; s = spare[key]; delete spare[key]; s.steps = 0; state = 'ready'; began = performance.now(); fit(); watch(true); first = eyes.length;
    say(['<b>Tap the eye. It jumps to where its dot is.</b> Time it so it goes off the edge.', '<b>Opposite colours cancel out.</b> Throw one at the other.', '<b>Pair them up, or throw them off the edge.</b>', 'Make it quiet. The clock starts when you tap.'][Math.min(3, level)]);
  }

  /* ------------------------------------------------------------ the eyes */
  // Follow each eye from one moment to the next, so a jump is a jump and not one eye vanishing and another appearing.
  function watch(now) {
    var seen = T.eyes(s), used = [], n = s.steps; alive = seen.length;
    eyes.forEach(function (e) { var best = -1, d = 6; seen.forEach(function (q, i) { if (used[i] || q.turn !== e.turn) return; var r = Math.hypot(q.x - e.x, q.y - e.y); if (r < d) { d = r; best = i; } }); if (best >= 0) { used[best] = true; place(e, seen[best], n); } });
    seen.forEach(function (q, i) {
      if (used[i]) return; var from = null, d = 30; eyes.forEach(function (e) { if (e.seen === n || e.turn !== q.turn || !e.hit || n - e.hit > 130) return; var r = Math.hypot(q.x - e.x, q.y - e.y); if (r < d) { d = r; from = e; } });
      if (from) { if (d > 5) marks.push({ kind: 'jump', x: from.x, y: from.y, x2: q.x, y2: q.y, turn: q.turn, t: performance.now() }); from.hit = 0; place(from, q, n); } else { var e = { id: nextId++, turn: q.turn, born: n, x: q.x, y: q.y, hit: 0, a: null }; place(e, q, n); eyes.push(e); }
    });
    eyes = eyes.filter(function (e) {
      if (e.seen === n || n - e.seen < (e.hit && n - e.hit < 130 ? 90 : 26)) return true;
      if (e.seen - e.born > 60) { marks.push({ kind: 'gone', x: e.x, y: e.y, turn: e.turn, t: performance.now() }); if (state === 'play') { var k = (e.id * 5) % 7; tone(hz(k + 5, 220), 0.5, 0.16, { pan: e.x / s.w * 1.4 - 0.7, to: hz(k, 220) }); } }
      return false;
    });
    if (now) eyes.forEach(function (e) { e.born = -999; });
  }
  function place(e, q, n) {
    e.x = q.x; e.y = q.y; e.seen = n; var a = T.aim(s, q) + q.turn * LEAN;
    if (e.a !== null) { var d = T.wrap(a - e.a), was = e.a; e.a = T.wrap(e.a + d * 0.6); if (T.wrap(was + Math.PI / 2) * T.wrap(e.a + Math.PI / 2) < 0 && Math.abs(T.wrap(e.a + Math.PI / 2)) < 1 && n - (e.sang || -999) > 80 && n - e.born > 40) { e.sang = n; if (state !== 'done') tone(hz((e.id * 5) % 8, e.turn > 0 ? 220 : 110), 0.75, 0.11 / Math.sqrt(Math.max(1, eyes.length / 2)), { pan: e.x / s.w * 1.4 - 0.7, soft: 0.012 }); } } else e.a = a;
  }

  /* ------------------------------------------------------------------ hands */
  area.addEventListener('pointerdown', function (e) {
    e.preventDefault(); wake(); var now = performance.now(); if (state === 'done') { if (now - ended > 700) { if (level < 3) { level++; keep('level', level); } deal(); } return; } if (!s) return;
    var r = wrap.getBoundingClientRect(), x = (e.clientX - r.left) / cell, y = (e.clientY - r.top) / cell; if (x < -4 || y < -4 || x > s.w + 4 || y > s.h + 4) return;
    if (state === 'ready') { state = 'play'; t0 = now; if (level > 2) say(''); }
    T.tap(s, x, y); pokes++; taps.push({ x: x, y: y, t: now }); eyes.forEach(function (q) { if (Math.hypot(q.x - x, q.y - y) < 9) q.hit = s.steps; }); tone(92, 0.16, 0.34, { to: 55, wet: 0.15, pan: x / s.w - 0.5 });
  });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); }); document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false }); document.addEventListener('touchend', wake);
  document.addEventListener('keydown', function (e) { if (e.repeat || e.ctrlKey || e.metaKey) return; if (e.key === ' ' || e.key === 'r') { e.preventDefault(); wake(); deal(); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden && ear && ear.suspend) ear.suspend(); if (document.hidden && state === 'play') deal(); });

  /* ---------------------------------------------------------------- drawing */
  var gl = null, prog, tex, pix = null, soft = document.createElement('canvas');
  var FRAG = 'precision highp float;varying vec2 p;uniform sampler2D t;uniform vec2 n;uniform float q;' +
    'vec2 at(vec2 c){vec2 k=c*n-.5,f=fract(k);k-=f;vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,d=f*f*f/6.,e=1.-a-b-d,g0=a+b,g1=e+d,h0=k-.5+b/g0,h1=k+1.5+d/g1;h0+=0.;' +
    'vec2 s0=(h0+0.)/n,s1=(h1+0.)/n;return mix(mix(texture2D(t,vec2(s0.x,s0.y)).rg,texture2D(t,vec2(s1.x,s0.y)).rg,g1.x),mix(texture2D(t,vec2(s0.x,s1.y)).rg,texture2D(t,vec2(s1.x,s1.y)).rg,g1.x),g1.y);}' +
    'void main(){vec2 c=at(p),o=1.2/n;float u=c.x,v=c.y;vec2 dx=at(p+vec2(o.x,0.))-at(p-vec2(o.x,0.)),dy=at(p+vec2(0.,o.y))-at(p-vec2(0.,o.y));float l=(dx.x*.5+dx.y-dy.x*.5-dy.y)*.55;' +
    'vec3 rest=vec3(.128,.075,.185),wine=vec3(.42,.08,.27),coral=vec3(.93,.36,.30),cream=vec3(1.,.87,.70);float w=smoothstep(.0,.62,v);' +
    'vec3 k=mix(rest,wine,w);k=mix(k,coral,smoothstep(.12,.75,u)*(.55+.45*w));k=mix(k,cream,smoothstep(.55,1.,u)*(1.-smoothstep(.05,.5,v)));k+=l*vec3(.55,.42,.5);gl_FragColor=vec4(k*q,1.);}';
  function light() {
    try { gl = sea.getContext('webgl', { antialias: false, alpha: false }); } catch (e) { gl = null; } if (!gl) return;
    function sh(kind, src) { var o = gl.createShader(kind); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; }
    try { prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}')); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); } catch (e) { gl = null; console.warn(e.message); return; }
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); var a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
  }
  function water(bright) {
    var n = s.w * s.h, i; if (!pix || pix.length !== n * 4) pix = new Uint8Array(n * 4);
    if (gl) { for (i = 0; i < n; i++) { pix[i * 4] = s.u[i] * 255; pix[i * 4 + 1] = Math.min(255, s.v[i] * 255); } gl.viewport(0, 0, sea.width, sea.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, s.w, s.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, pix); gl.uniform2f(gl.getUniformLocation(prog, 'n'), s.w, s.h); gl.uniform1f(gl.getUniformLocation(prog, 'q'), bright); gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
    var g = sea.getContext('2d'); soft.width = s.w; soft.height = s.h; for (i = 0; i < n; i++) { var u = s.u[i], v = Math.min(1, s.v[i] * 1.6), f = u * (1 - Math.min(1, v * 1.2)); pix[i * 4] = Math.min(255, 33 + 74 * v + 150 * u + 30 * f); pix[i * 4 + 1] = Math.min(255, 19 + 72 * u + 130 * f); pix[i * 4 + 2] = Math.min(255, 47 + 22 * v + 20 * u + 90 * f); pix[i * 4 + 3] = 255; }
    soft.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pix.buffer), s.w, s.h), 0, 0); g.imageSmoothingEnabled = true; g.drawImage(soft, 0, 0, sea.width, sea.height);
  }
  var TINT = { 1: '#6ef0dc', '-1': '#ffe07a' };
  function draw(now) {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); if (!s) return;
    var r = Math.max(8, Math.min(13, cell * 2.3)), J = JUMP * cell; ctx.lineCap = 'round';
    taps = taps.filter(function (q) { var k = (now - q.t) / 380; if (k >= 1) return false; ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = (1 - k) * 0.7; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x * cell, q.y * cell, T.TAP * cell * (0.6 + 0.4 * k), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; return true; });
    marks = marks.filter(function (m) {
      var k = (now - m.t) / (m.kind === 'gone' ? 620 : 420); if (k >= 1) return false; ctx.strokeStyle = TINT[m.turn]; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3 * (1 - k) + 0.5;
      if (m.kind === 'gone') { ctx.beginPath(); ctx.arc(m.x * cell, m.y * cell, r + k * 34, 0, 7); ctx.stroke(); } else { ctx.beginPath(); ctx.moveTo(m.x * cell, m.y * cell); ctx.lineTo(m.x2 * cell, m.y2 * cell); ctx.stroke(); } ctx.globalAlpha = 1; return true;
    });
    if (state === 'done') return;
    eyes.forEach(function (e) {
      if (s.steps - e.born < 24 && e.born > 0) return; var x = e.x * cell, y = e.y * cell, c = TINT[e.turn];
      ctx.lineWidth = 5; ctx.strokeStyle = '#1d1226b0'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.lineWidth = 2.6; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
      if (!arrows) return; var cx = Math.cos(e.a), sy = Math.sin(e.a), px = x + cx * J, py = y + sy * J;
      ctx.globalAlpha = 0.6; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x + cx * r, y + sy * r); ctx.lineTo(x + cx * (J - 5), y + sy * (J - 5)); ctx.stroke(); ctx.globalAlpha = 1; ctx.fillStyle = '#1d1226b0'; ctx.beginPath(); ctx.arc(px, py, 6.5, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px, py, 4.5, 0, 7); ctx.fill();
    });
  }
  function fit() {
    var d = s ? [s.w, s.h] : dims(level), r = area.getBoundingClientRect(); if (r.width < 40 || r.height < 40) return; cell = Math.min(9, (r.width - 2) / d[0], (r.height - 2) / d[1]); ratio = Math.min(3, window.devicePixelRatio || 1);
    var w = cell * d[0], h = cell * d[1]; wrap.style.width = w + 'px'; wrap.style.height = h + 'px'; canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); var q = Math.min(ratio, 2); sea.width = Math.round(w * q); sea.height = Math.round(h * q);
  }

  /* ------------------------------------------------------------------- time */
  function say(t, cls) { var el = $('say'); el.className = cls || ''; el.innerHTML = t; }
  function name() { return level + '/' + speed + (arrows ? '' : '/bare'); }
  function show() {
    var b = book[name()]; $('best').innerHTML = '<b>' + (b ? b.toFixed(2) : '-') + '</b>best'; $('speed').textContent = 'speed: ' + SPEEDS[speed][0]; $('arrows').textContent = 'dots: ' + (arrows ? 'on' : 'off'); $('snd').textContent = 'sound: ' + (sound ? 'on' : 'off');
    [].forEach.call($('boards').children, function (el, i) { el.setAttribute('aria-pressed', String(i === level)); });
  }
  function done(now) {
    state = 'done'; ended = now; var t = (zero - t0) / 1000, old = book[name()], better = !old || t < old; if (better) { book[name()] = t; keep('book', book); }
    [0, 2, 4, 7].forEach(function (k, i) { tone(hz(k, 220), 2.2, 0.1, { late: 0.55 + i * 0.13, soft: 0.05, wet: 1 }); });
    say('<b>Quiet.</b> ' + (old && better ? (old - t).toFixed(2) + ' faster than before. ' : '') + pokes + (pokes === 1 ? ' tap' : ' taps') + (first > 3 ? ', ' + (t / first).toFixed(2) + 's an eye' : '') + (level < 3 ? '. Tap for the next one' : '. Tap to go again'), 'won'); show(); $('time').textContent = t.toFixed(2);
  }
  BOARDS.forEach(function (b, i) { if (i === 5 && !roomy) return; var el = document.createElement('button'), t = document.createElement('small'); el.textContent = b[1]; t.textContent = i ? 'eyes' : 'eye'; el.append(t); el.onclick = function () { wake(); level = i; keep('level', i); deal(); el.blur(); }; $('boards').append(el); });
  $('again').onclick = function () { wake(); deal(); this.blur(); };
  $('speed').onclick = function () { speed = (speed + 1) % 3; keep('speed', speed); wake(); if (state !== 'ready') deal(); show(); this.blur(); };
  $('arrows').onclick = function () { arrows = !arrows; keep('arrows', arrows); wake(); if (state !== 'ready') deal(); show(); this.blur(); };
  $('snd').onclick = function () { sound = !sound; keep('sound', sound); show(); wake(); this.blur(); };
  new ResizeObserver(function () { if (s && (state === 'ready') && dims(level)[0] !== s.w) deal(); else fit(); }).observe(area);

  function frame(now) {
    requestAnimationFrame(frame); var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    if (state === 'wait') { if (grow(level, 14)) start(); }
    if (s) {
      extra += dt * SPEEDS[speed][1]; var n = 0; while (extra >= 1 && n < 20) { T.step(s); extra--; n++; } if (n) watch(false);
      if (state === 'play') { $('time').textContent = ((zero > 0 ? zero : now) - t0 > 0 ? ((zero > 0 ? zero : now) - t0) / 1000 : 0).toFixed(1); if (alive) zero = -1; else if (zero < 0) { zero = now; began = s.steps; } else if (s.steps - began > 60) done(now); }
      else if (state === 'ready') $('time').textContent = '0.0';
      water(1);
    }
    draw(now); if (state !== 'wait') grow(state === 'done' && level < 3 ? level + 1 : level, 3);
  }
  light(); deal(); requestAnimationFrame(frame);
  window.__hush = { get s() { return s; }, get eyes() { return eyes; }, get cell() { return cell; }, get state() { return state; }, get gl() { return !!gl; }, T: T };
})();
