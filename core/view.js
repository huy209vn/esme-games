/*
  The Core: the picture. war.js is the fight.
  All the little guys are drawn by the graphics chip from one sheet of drawings made at the start.
  The core, bullets and explosions are drawn on a second layer on top.
*/
(function () {
  'use strict';
  var W = window.War, $ = function (id) { return document.getElementById(id); }, A = $('a'), Bc = $('b'), g2 = Bc.getContext('2d'), w = W.make(Math.random), calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var ratio = 1, VW = 1, VH = 1, base = 0.6, cam = { x: 0, y: 0, z: 1 }, goal = null, now = 0, last = 0, extra = 0, warm = 0, started = 0, fingers = {}, held = false, idle = 0, auto = 0, touched = false, seen = 0, sound = true;
  var THEM = [207, 58, 34], US = [29, 79, 208], INK = '#12141a';

  /* ------------------------------------------------- one sheet of drawings */
  var ROW = [null, [0, 96, 6], [96, 128, 6], [224, 160, 6], [384, 224, 4], [608, 384, 4]], sheet = document.createElement('canvas');
  function sketch() {
    sheet.width = 2048; sheet.height = 1024; var c = sheet.getContext('2d'), s, f; c.lineCap = c.lineJoin = 'round';
    function at(size, frame, paint) { var r = ROW[size], u = r[1] / 112; c.save(); c.beginPath(); c.rect(frame * r[1] + 3, r[0] + 3, r[1] - 6, r[1] - 6); c.clip(); c.translate(frame * r[1] + r[1] / 2, r[0] + r[1] * 0.93); c.scale(u, u); c.fillStyle = c.strokeStyle = '#fff'; paint(); c.restore(); }
    function line(p, wide, shade) { c.strokeStyle = shade || '#fff'; c.lineWidth = wide; c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.stroke(); }
    function disc(x, y, r, shade) { c.fillStyle = shade || '#fff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    function blob(p, shade) { c.fillStyle = shade || '#fff'; c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); c.fill(); }
    var D = '#a8a8a8', E = '#6e6e6e';
    for (f = 0; f < 6; f++) {
      var k = Math.sin(f / 4 * 6.2832), hop = Math.abs(k) * 4, dead = f === 5, hit = f === 4; if (hit) k = 0.7;
      at(1, f, function () { if (dead) { line([[-34, -8], [2, -10]], 13); line([[2, -10], [26, -4]], 9); line([[2, -10], [24, -20]], 9); disc(-38, -10, 11); line([[-20, -8], [-10, -28]], 7); return; } line([[0, -36 - hop], [-15 * k, -2]], 10); line([[0, -36 - hop], [15 * k, -2]], 10, D); line([[0, -36 - hop], [2, -62 - hop]], 15); disc(4, -78 - hop, 13); line([[0, -56 - hop], [22, -48 - hop]], 8); line(hit ? [[10, -50], [46, -56]] : [[8, -44 - hop], [34, -70 - hop]], 5, D); });
      at(2, f, function () { if (dead) { line([[-30, -12], [14, -14]], 26); disc(-38, -14, 14); blob([[8, -4], [40, -2], [44, -26], [14, -30]], E); return; } line([[-4, -34 - hop], [-14 * k - 6, -2]], 14, D); line([[-4, -34 - hop], [14 * k - 2, -2]], 14); line([[-4, -40 - hop], [-2, -62 - hop]], 30); disc(2, -80 - hop, 14); blob([[14, -78 - hop], [32, -74 - hop], [34, -16 - hop], [16, -10 - hop]], E); line([[18, -72 - hop], [19, -18 - hop]], 4); });
      at(3, f, function () { if (dead) { line([[-30, -14], [22, -14]], 28); disc(34, -10, 12); line([[-20, -20], [-26, -40]], 9, D); line([[8, -22], [14, -42]], 9, D); return; } [[-26, 1], [-16, -1], [18, -1], [28, 1]].forEach(function (q, i) { line([[q[0], -36], [q[0] + 12 * k * q[1], -2]], 9, i % 2 ? '#fff' : D); }); line([[-26, -44 - hop], [20, -46 - hop]], 30); disc(36, -52 - hop, 15); blob([[44, -66 - hop], [54, -82 - hop], [50, -56 - hop]]); blob([[44, -46 - hop], [60, -38 - hop], [40, -36 - hop]]); line([[-6, -58 - hop], [-4, -80 - hop]], 12, D); disc(-3, -90 - hop, 8, D); });
    }
    for (f = 0; f < 4; f++) {
      var q = Math.sin(f / 4 * 6.2832), h = Math.abs(q) * 2;
      at(4, f, function () { line([[-10, -44 - h], [-24 - 8 * q, -26], [-18 - 14 * q, -2]], 9, D); line([[10, -44 - h], [2 + 8 * q, -26], [12 + 14 * q, -2]], 9); blob([[-28, -46 - h], [26, -44 - h], [34, -66 - h], [20, -84 - h], [-22, -84 - h], [-34, -64 - h]]); blob([[-18, -78 - h], [16, -78 - h], [22, -66 - h], [-22, -66 - h]], E); line([[24, -60 - h], [48, -56 - h]], 8, D); line([[24, -52 - h], [44, -49 - h]], 5, E); disc(4, -72 - h, 3.5); });
      at(5, f, function () { line([[-10, -40 - h], [-20 - 5 * q, -20], [-22 - 8 * q, -3]], 13, D); line([[8, -40 - h], [12 + 5 * q, -20], [10 + 8 * q, -3]], 13); blob([[-24, -36 - h], [20, -36 - h], [32, -66 - h], [14, -84 - h], [-20, -82 - h], [-34, -62 - h]]); line([[-28, -68 - h], [-40, -44 - h], [-36 - 3 * q, -22]], 11, D); line([[26, -68 - h], [42, -48 - h], [40 + 3 * q, -24]], 12); disc(41 + 3 * q, -22, 8); disc(4, -87 - h, 9); disc(8, -88 - h, 2.2, E); for (s = 0; s < 5; s++) line([[-22 + s * 9, -74 - h + (s % 2) * 5], [-26 + s * 9, -88 - h + (s % 2) * 6]], 3.2, D); line([[-14, -44 - h], [12, -44 - h]], 4, E); });
    }
    var grad = c.createRadialGradient(1984, 64, 0, 1984, 64, 60); grad.addColorStop(0, '#fff'); grad.addColorStop(0.55, '#ffffffb0'); grad.addColorStop(1, '#ffffff00'); c.fillStyle = grad; c.fillRect(1920, 0, 128, 128);
  }

  /* ------------------------------------------------------- drawing thousands */
  var gl = null, pr, buf, ib, LIM = 16000, vf = new Float32Array(LIM * 16), vb = new Uint8Array(vf.buffer), n = 0, uS, uC;
  function light() {
    try { gl = A.getContext('webgl', { antialias: true, alpha: false }); } catch (e) { gl = null; } if (!gl) return;
    function sh(k, src) { var o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); return o; }
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p,q;attribute vec4 c;uniform vec4 s;varying vec2 u;varying vec4 k;void main(){u=q;k=c;gl_Position=vec4((p-s.xy)*s.zw,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D t;varying vec2 u;varying vec4 k;void main(){vec4 a=texture2D(t,u);gl_FragColor=vec4(a.rgb*k.rgb,a.a)*k.a;}')); gl.linkProgram(pr); gl.useProgram(pr);
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, vf.byteLength, gl.DYNAMIC_DRAW); var ix = new Uint16Array(LIM * 6), i; for (i = 0; i < LIM; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    [['p', 2, gl.FLOAT, false, 0], ['q', 2, gl.UNSIGNED_SHORT, true, 8], ['c', 4, gl.UNSIGNED_BYTE, true, 12]].forEach(function (a) { var l = gl.getAttribLocation(pr, a[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], a[2], a[3], 16, a[4]); }); uS = gl.getUniformLocation(pr, 's');
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  var vs = new Uint16Array(vf.buffer);
  // px,py: feet. wide: size on the page. sx..: the drawing. turned: spin around the middle for the dead.
  function put(px, py, wide, high, sx, sy, sw, shh, r, g, b, a, flip, spin) {
    if (n >= LIM) return; var o = n * 16, x0 = -wide / 2, x1 = wide / 2, y0 = -high, y1 = 0, u0 = sx / 2048 * 65535, u1 = (sx + sw) / 2048 * 65535, v0 = sy / 1024 * 65535, v1 = (sy + shh) / 1024 * 65535, k, X, Y; if (flip) { k = u0; u0 = u1; u1 = k; }
    var c = 1, s = 0; if (spin !== undefined) { c = Math.cos(spin); s = Math.sin(spin); y0 = -high / 2; y1 = high / 2; }
    for (k = 0; k < 4; k++) { X = k === 0 || k === 3 ? x0 : x1; Y = k < 2 ? y0 : y1; var q = o + k * 4; vf[q] = px + X * c - Y * s; vf[q + 1] = py + X * s + Y * c; vs[(q + 2) * 2] = k === 0 || k === 3 ? u0 : u1; vs[(q + 2) * 2 + 1] = k < 2 ? v0 : v1; q = (q + 3) * 4; vb[q] = r; vb[q + 1] = g; vb[q + 2] = b; vb[q + 3] = a; } n++;
  }
  function flush() { if (!n) return; gl.bufferSubData(gl.ARRAY_BUFFER, 0, vf.subarray(0, n * 16)); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); n = 0; }
  function crowd() {
    var i, s, r, x, y, big = [], hx = VW / 2 / cam.z + 70, hy = VH / 2 / cam.z + 120; gl.viewport(0, 0, A.width, A.height); gl.clearColor(0.973, 0.973, 0.965, 1); gl.clear(gl.COLOR_BUFFER_BIT); var jx = 0, jy = 0; if (w.shake > 0.5 && !calm) { jx = (Math.random() - 0.5) * w.shake * 0.7; jy = (Math.random() - 0.5) * w.shake * 0.7; } cam.jx = jx; cam.jy = jy; gl.uniform4f(uS, cam.x + jx, cam.y + jy, 2 * cam.z / VW, -2 * cam.z / VH);
    for (i = 0; i < w.dn; i++) { if (w.dl[i] <= 0) continue; x = w.dx[i]; y = w.dy[i]; if (Math.abs(x - cam.x) > hx || Math.abs(y - cam.y) > hy) continue; s = w.ds[i]; r = ROW[s]; var h = W.TALL[s] * 1.2, t = w.dt[i]; put(x, y, h, h, (s > 3 ? 0 : 5) * r[1] + 1, r[0] + 1, r[1] - 2, r[1] - 2, t ? 226 : 120, t ? 138 : 148, t ? 122 : 216, 255, false, s > 3 ? w.da[i] * 0.1 + 1.4 : w.da[i]); }
    for (i = 0; i < w.n; i++) { if (w.hp[i] <= 0) continue; x = w.x[i]; y = w.y[i]; if (Math.abs(x - cam.x) > hx || Math.abs(y - cam.y) > hy) continue; if (w.size[i] > 2) { big.push(i); continue; } one(i); }
    big.sort(function (a, b) { return w.y[a] - w.y[b]; }).forEach(one); flush();
  }
  function one(i) {
    var s = w.size[i], r = ROW[s], h = W.TALL[s] * 1.2, x = w.x[i], y = w.y[i], t = w.team[i], frames = 4, f = Math.floor(w.run[i]) % frames, hit = s < 4 && w.cool[i] > 0.35 && w.cool[i] < 0.6 && w.vx[i] * w.vx[i] + w.vy[i] * w.vy[i] < 90, c = t ? THEM : US, k = w.hurt[i] > 0 ? 0.5 : s > 3 ? 0 : 0;
    if (s > 1) put(x, y + h * 0.1, h * 0.95, h * 0.3, 1922, 2, 124, 124, 18, 20, 26, 46); if (hit) f = 4;
    put(x, y, h, h, f * r[1] + 1, r[0] + 1, r[1] - 2, r[1] - 2, c[0] + (255 - c[0]) * k, c[1] + (255 - c[1]) * k, c[2] + (255 - c[2]) * k, 255, t ? (Math.abs(w.vx[i]) < 2 ? x > 0 : w.vx[i] < 0) : (Math.abs(w.vx[i]) < 2 ? x < 0 : w.vx[i] < 0));
  }

  /* --------------------------------------------- the core, guns and fireworks */
  function top() {
    var c = g2, i, z = cam.z; c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, VW, VH); c.translate(VW / 2 - (cam.x + (cam.jx || 0)) * z, VH / 2 - (cam.y + (cam.jy || 0)) * z); c.scale(z, z); c.lineCap = 'round';
    w.guns.forEach(function (G) { if (G.y < 0) gun(c, G); });
    c.lineWidth = Math.max(1, 1.3 / z); c.strokeStyle = '#e88f00'; c.beginPath(); w.shots.forEach(function (q) { var k = q.t / 0.13, a = Math.max(0, q.d * k - 46), b = Math.min(q.d, q.d * k + 30); c.moveTo(q.x + Math.cos(q.a) * a, q.y + Math.sin(q.a) * a); c.lineTo(q.x + Math.cos(q.a) * b, q.y + Math.sin(q.a) * b); }); c.stroke();
    [0, 1].forEach(function (t) { c.fillStyle = t ? '#cf3a22' : '#1d4fd0'; c.beginPath(); w.bits.forEach(function (q) { if (q.t !== t) return; c.moveTo(q.x + q.r, q.y); c.arc(q.x, q.y, q.r, 0, 7); }); c.fill(); });
    heart(c);
    w.guns.forEach(function (G) { if (G.y >= 0) gun(c, G); });
    w.balls.forEach(function (q) {
      if (q.kind === 'shell') { var k = q.t / q.long, x = q.x + (q.x2 - q.x) * k, y = q.y + (q.y2 - q.y) * k; c.fillStyle = '#12141a30'; c.beginPath(); c.ellipse(x, y, 3 + q.r * 0.06, 2 + q.r * 0.03, 0, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x, y - Math.sin(k * 3.14) * (50 + q.r), 2.5 + q.r * 0.08, 0, 7); c.fill(); return; }
      c.fillStyle = '#12141a2e'; c.beginPath(); c.ellipse(q.x, q.y + q.r * 0.75, q.r * 1.05, q.r * 0.4, 0, 0, 7); c.fill(); c.fillStyle = '#8e2414'; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.clip(); var dir = Math.atan2(q.vy, q.vx); c.lineWidth = Math.max(1.6, q.r * 0.07);
      for (i = 0; i < 46; i++) { var a = i * 2.4, e = Math.sqrt((i + 0.5) / 46) * q.r, p = Math.cos(a) * e, s = ((Math.sin(a) * e + q.roll * q.r * 0.6) % (q.r * 2) + q.r * 3) % (q.r * 2) - q.r, X = q.x + Math.cos(dir) * s - Math.sin(dir) * p, Y = q.y + Math.sin(dir) * s + Math.cos(dir) * p; c.strokeStyle = i % 5 === 0 ? '#5b7fe0' : i % 2 ? '#e2705a' : '#5e150a'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(i * 1.7) * q.r * 0.2, Y + Math.sin(i * 1.7) * q.r * 0.2); c.stroke(); c.beginPath(); c.arc(X, Y, q.r * 0.05 + 0.8, 0, 7); c.stroke(); } c.restore();
    });
    w.blasts.forEach(function (q) { var k = q.t / 0.45; c.globalAlpha = 1 - k; c.fillStyle = k < 0.25 ? '#fff' : '#ffb520'; c.strokeStyle = INK; c.lineWidth = q.r * 0.1 * (1 - k) + 0.5; c.beginPath(); for (i = 0; i < 22; i++) { var a = i / 22 * 6.283, e = q.r * (0.35 + 0.65 * Math.sqrt(k)) * (i % 2 ? 0.72 : 1); c[i ? 'lineTo' : 'moveTo'](q.x + Math.cos(a) * e, q.y + Math.sin(a) * e); } c.closePath(); c.fill(); c.stroke(); c.globalAlpha = 1; });
  }
  function gun(c, G) {
    c.save(); c.translate(G.x, G.y); if (G.down > 0) { c.fillStyle = '#12141a55'; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); c.restore(); return; } var k = 1 + G.kind * 0.45; c.fillStyle = '#12141a22'; c.beginPath(); c.ellipse(0, 4 * k, 12 * k, 6 * k, 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4 * k; c.beginPath(); c.moveTo(-8 * k, 5 * k); c.lineTo(0, -2); c.lineTo(8 * k, 5 * k); c.stroke(); c.rotate(G.a); var kick = G.heat > 0 && !calm ? -Math.random() * 2.5 : 0, b, m = [1, 2, 4][G.kind]; c.lineWidth = 3; for (b = 0; b < m; b++) { var o = (b - (m - 1) / 2) * 4; c.beginPath(); c.moveTo(-4 * k + kick, o); c.lineTo(15 * k + kick, o); c.stroke(); } c.fillStyle = INK; c.fillRect(-8 * k, -4.5 * k, 13 * k, 9 * k);
    if (G.heat > 0 && Math.random() < 0.7) { c.fillStyle = '#ffb520'; c.beginPath(); c.moveTo(15 * k, -4 * k); c.lineTo((24 + Math.random() * 9) * k, 0); c.lineTo(15 * k, 4 * k); c.fill(); } c.restore();
  }
  function heart(c) {
    var R = W.CORE, m = w.mouth, lx = Math.cos(w.look), ly = Math.sin(w.look), fat = 1 + Math.min(0.16, w.belly / 9000) + (calm ? 0 : Math.sin(now * 2.2) * 0.006), i, cx = -lx * w.recoil * 16, cy = -12 - ly * w.recoil * 16; R *= fat;
    c.fillStyle = '#12141a26'; c.beginPath(); c.ellipse(0, 14, R * 1.12, R * 1.02, 0, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    c.strokeStyle = '#3a3f4e'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R - 7, 3.5, 5.6); c.stroke(); c.strokeStyle = '#2a2e3a'; c.lineWidth = 2; for (i = 0; i < 3; i++) { c.beginPath(); c.ellipse(cx, cy, R * (0.92 - i * 0.22), R * 0.95, w.look + 1.57, 0, 7); c.stroke(); }
    var ex = cx + lx * R * 0.4, ey = cy + ly * R * 0.4; c.save(); c.translate(ex, ey); c.rotate(w.look);
    var open = R * (0.09 + 0.44 * m), long = R * (0.4 + 0.16 * m); c.fillStyle = m > 0.25 ? '#a81c0a' : '#f8f8f6'; c.beginPath(); c.ellipse(0, 0, open, long, 0, 0, 7); c.fill();
    if (m > 0.25) { c.fillStyle = '#2b0402'; c.beginPath(); c.ellipse(0, 0, open * 0.6, long * 0.6, 0, 0, 7); c.fill(); c.fillStyle = '#f8f8f6'; for (i = 0; i < 16; i++) { var a = i / 16 * 6.283 + (calm ? 0 : now * 1.8), q = 0.17; c.beginPath(); c.moveTo(Math.cos(a - q) * open, Math.sin(a - q) * long); c.lineTo(Math.cos(a + q) * open, Math.sin(a + q) * long); c.lineTo(Math.cos(a) * open * 0.58, Math.sin(a) * long * 0.58); c.fill(); } }
    else { c.fillStyle = INK; c.beginPath(); c.ellipse(0, 0, open * 0.7, long * 0.22, 0, 0, 7); c.fill(); } c.restore();
    if (m > 0.3) { c.lineWidth = 1.6; c.strokeStyle = '#12141a50'; c.beginPath(); for (i = 0; i < 40; i++) { var b = w.look + (((i * 0.618) % 1) - 0.5) * 1.8, d = 400 - ((now * 420 + i * 97) % 300), l = 16 + i % 5 * 6; c.moveTo(Math.cos(b) * d, Math.sin(b) * d); c.lineTo(Math.cos(b) * (d + l), Math.sin(b) * (d + l)); } c.stroke(); }
    if (w.hurt6 > 0) { c.strokeStyle = '#cf3a22'; c.lineWidth = 4; c.globalAlpha = w.hurt6 * 5; c.beginPath(); c.arc(cx, cy, R + 2, 0, 7); c.stroke(); c.globalAlpha = 1; }
  }

  /* ------------------------------------------------------------------ sound */
  var ear = null, out, white, rattle, lastBoom = 0, lastGulp = 0;
  function wake() {
    if (!sound) return; var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!ear) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* older phone */ } ear = new C(); var c = ear.createDynamicsCompressor(), i; c.threshold.value = -16; out = ear.createGain(); out.gain.value = 0.75; out.connect(c); c.connect(ear.destination); white = ear.createBuffer(1, ear.sampleRate * 2, ear.sampleRate); var d = white.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ear.state !== 'running') { var p = ear.resume(); if (p && p.catch) p.catch(function () { }); }
  }
  function puff(type, f0, f1, long, loud, pan, late) { if (!ear || !sound || ear.state !== 'running') return; var t = ear.currentTime + (late || 0), s = ear.createBufferSource(), f = ear.createBiquadFilter(), v = ear.createGain(); s.buffer = white; f.type = type; f.Q.value = 0.9; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + long); v.gain.setValueAtTime(loud, t); v.gain.exponentialRampToValueAtTime(0.0008, t + long); s.connect(f); f.connect(v); if (ear.createStereoPanner) { var p = ear.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan || 0)); v.connect(p); p.connect(out); } else v.connect(out); s.start(t, Math.random()); s.stop(t + long + 0.02); }
  function hum(f0, f1, long, loud) { if (!ear || !sound || ear.state !== 'running') return; var t = ear.currentTime, o = ear.createOscillator(), v = ear.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + long); v.gain.setValueAtTime(loud, t); v.gain.exponentialRampToValueAtTime(0.0008, t + long); o.connect(v); v.connect(out); o.start(t); o.stop(t + long); }
  function noises() {
    var t = performance.now(), close = Math.min(1, cam.z / base), guns = 0; w.heard.forEach(function (e) {
      var pan = ((e.x || 0) - cam.x) / 420; if (e.type === 'gun' && guns < 3) { guns++; for (var i = 0; i < 5; i++) puff('bandpass', 900 + e.size * 300 + Math.random() * 500, 320, 0.045, 0.16 + e.size * 0.05, pan, i * 0.052); }
      else if (e.type === 'boom' && t - lastBoom > 60) { lastBoom = t; puff('lowpass', 1500, 90, 0.35 + e.size / 160, Math.min(0.9, 0.25 + e.size / 110), pan); hum(120, 34, 0.3 + e.size / 200, Math.min(0.8, e.size / 90)); }
      else if (e.type === 'gulp' && t - lastGulp > 45) { lastGulp = t; hum(150 + Math.random() * 140 - (e.size || 1) * 20, 70, 0.09, 0.3); }
      else if (e.type === 'spit') { puff('lowpass', 2600, 120, 0.6, 0.9); hum(210, 40, 0.5, 0.9); }
      else if (e.type === 'fall') { puff('lowpass', 500, 60, 0.7, 0.5 + e.size * 0.08, pan); hum(70, 30, 0.6, 0.6); }
      else if (e.type === 'thought') mind();
    }); w.heard.length = 0; if (w.mouth > 0.4 && Math.random() < 0.3) puff('bandpass', 260 + w.mouth * 300, 1300, 0.22, 0.2);
  }
  var mindAt = 0; function mind() { var t = performance.now(); if (t - mindAt < 3600 || t < started + 7500) return; mindAt = t; $('mind').textContent = 'them: "' + w.thought + '"'; $('mind').style.opacity = 1; }

  /* ------------------------------------------------------------------ hands */
  function spot(e) { return [(e.clientX - VW / 2) / cam.z + cam.x, (e.clientY - VH / 2) / cam.z + cam.y]; }
  function pair() { var k = Object.keys(fingers); if (k.length < 2) return null; var a = fingers[k[0]], b = fingers[k[1]]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  Bc.addEventListener('pointerdown', function (e) { e.preventDefault(); wake(); fingers[e.pointerId] = { x: e.clientX, y: e.clientY }; try { Bc.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } goal = null; if (Object.keys(fingers).length === 1) { var p = spot(e); held = true; touched = true; idle = 0; w.suck = true; w.look = Math.atan2(p[1], p[0]); $('say').style.opacity = 0; } else { held = false; w.suck = false; } });
  Bc.addEventListener('pointermove', function (e) { if (!fingers[e.pointerId]) return; var a = pair(); fingers[e.pointerId] = { x: e.clientX, y: e.clientY }; var b = pair(); if (a && b) { zoomAt(b.x, b.y, b.d / Math.max(1, a.d)); cam.x -= (b.x - a.x) / cam.z; cam.y -= (b.y - a.y) / cam.z; } else if (held) { var p = spot(e); w.look = Math.atan2(p[1], p[0]); } });
  function up(e) { wake(); if (!fingers[e.pointerId]) return; delete fingers[e.pointerId]; if (held) { held = false; w.suck = false; W.spit(w); idle = 0; } } Bc.addEventListener('pointerup', up); Bc.addEventListener('pointercancel', up);
  function zoomAt(x, y, k) { var z = Math.max(base * 0.55, Math.min(base * 11, cam.z * k)), px = (x - VW / 2) / cam.z + cam.x, py = (y - VH / 2) / cam.z + cam.y; cam.x = px - (x - VW / 2) / z; cam.y = py - (y - VH / 2) / z; cam.z = z; }
  Bc.addEventListener('wheel', function (e) { e.preventDefault(); goal = null; zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); }); document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false }); document.addEventListener('touchend', wake); document.addEventListener('visibilitychange', function () { if (document.hidden && ear && ear.suspend) ear.suspend(); });
  function fight() { var best = -1, bs = -1; for (var k = 0; k < 60; k++) { var i = Math.floor(Math.random() * w.n), s = 0; if (w.team[i] !== 1) continue; for (var j = 0; j < w.n; j += 2) if (Math.abs(w.x[j] - w.x[i]) < 40 && Math.abs(w.y[j] - w.y[i]) < 40) s += w.team[j] ? 1 : 3; var d = Math.hypot(w.x[i], w.y[i]); if (d > 420) s *= 0.2; if (s > bs) { bs = s; best = i; } } return best < 0 ? [0, -220] : [w.x[best], w.y[best]]; }
  $('near').onclick = function () { wake(); var p = fight(); goal = { x: p[0], y: p[1], z: cam.z < base * 2.5 ? base * 3.4 : base * 8, t: 0, long: 1.2, from: [cam.x, cam.y, cam.z] }; this.blur(); };
  $('far').onclick = function () { wake(); goal = { x: 0, y: 0, z: cam.z > base * 1.2 ? base : base * 0.6, t: 0, long: 1.4, from: [cam.x, cam.y, cam.z] }; this.blur(); };
  $('snd').onclick = function () { sound = !sound; this.textContent = 'sound ' + (sound ? 'on' : 'off'); wake(); this.blur(); };

  /* ------------------------------------------------------------------- time */
  function fit() { VW = innerWidth; VH = innerHeight; ratio = Math.min(2.5, window.devicePixelRatio || 1); A.width = VW * ratio; A.height = VH * ratio; var q = Math.min(2, ratio); Bc.width = VW * q; Bc.height = VH * q; ratio = q; var b = Math.max(0.5, Math.min(VW / 620, VH / 820)); cam.z *= b / base; base = b; }
  function say(t) { $('say').textContent = t; $('say').style.opacity = t ? 1 : 0; }
  function frame(t) {
    requestAnimationFrame(frame); var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; now += dt;
    if (warm < 620) { var until = performance.now() + 24; while (warm < 620 && performance.now() < until) { W.step(w, 1 / 40); warm++; } w.heard.length = 0; if (warm >= 620) { started = performance.now(); var p = fight(); cam.x = p[0]; cam.y = p[1] - 4; cam.z = base * 8.5; goal = null; } return; }
    var since = (performance.now() - started) / 1000, before = seen; seen = since;
    if (since > 2.6 && before <= 2.6 && !touched) goal = { x: 0, y: 0, z: base, t: 0, long: 4.2, from: [cam.x, cam.y, cam.z] };
    if (since > 7 && before <= 7 && !touched) say('you are the big one'); if (since > 10 && before <= 10 && !touched) say('hold somewhere, then let go'); if (since > 15 && before <= 15) say('');
    if (goal) { goal.t += dt; var k = Math.min(1, goal.t / goal.long); k = k * k * (3 - 2 * k); cam.z = Math.exp(Math.log(goal.from[2]) + (Math.log(goal.z) - Math.log(goal.from[2])) * k); var m = goal.from[2] === goal.z ? k : (1 / cam.z - 1 / goal.from[2]) / (1 / goal.z - 1 / goal.from[2]); cam.x = goal.from[0] + (goal.x - goal.from[0]) * m; cam.y = goal.from[1] + (goal.y - goal.from[1]) * m; if (goal.t >= goal.long) goal = null; }
    idle += dt; if (!held && idle > (touched ? 14 : 13)) { auto += dt; if (!w.suck) { w.suck = true; var ba = 0, bn = -1; for (var a = 0; a < 6.28; a += 0.45) { var c = 0; for (var i = 0; i < w.dn; i += 3) { var d = Math.hypot(w.dx[i], w.dy[i]); if (w.dl[i] > 0 && d < 380 && (w.dx[i] * Math.cos(a) + w.dy[i] * Math.sin(a)) / d > 0.75) c++; } if (c > bn) { bn = c; ba = a; } } w.look = ba; } if (auto > 2.3) { auto = 0; idle = 4; w.suck = false; W.spit(w); } }
    extra += dt; var s = 0; while (extra >= 1 / 40 && s < 3) { W.step(w, 1 / 40); extra -= 1 / 40; s++; } if (s === 3) extra = 0; noises();
    if (gl) crowd(); top(); $('us').firstChild.textContent = w.ours; $('them').firstChild.textContent = w.theirs; if (performance.now() - mindAt > 3200) $('mind').style.opacity = 0;
  }
  sketch(); light(); fit(); addEventListener('resize', fit); if (!gl) say('this one needs a newer browser to draw the crowd'); requestAnimationFrame(frame);
  window.__core = { w: w, cam: cam, sheet: sheet, get base() { return base; }, get warm() { return warm; }, get gl() { return !!gl; } };
})();
