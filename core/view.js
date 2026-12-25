/*
  Come Home: the picture, the fingers and the screens.
  Five layers, back to front: the plane and halo, the crowd, her, the people in front of her, and everything that flies.
*/
(function () {
  'use strict';
  var W = window.War, Arms = window.Arms, Mind = window.Mind, Mother = window.Mother, Choir = window.Choir, $ = function (id) { return document.getElementById(id); };
  var Zc = $('z'), Ac = $('a'), Bc = $('b'), Fc = $('f'), Dc = $('d'), z2 = Zc.getContext('2d'), b2 = Bc.getContext('2d'), d2 = Dc.getContext('2d'), calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var w = null, ratio = 1, VW = 1, VH = 1, base = 0.6, cam = { x: 0, y: 0, z: 1 }, now = 0, last = 0, extra = 0, mode = 'title', seenFor = 0, sleepy = 0, freeze = 0, level = 1, held = -1, calls = [], gl1, gl2, STEP = 1 / 60;
  var THEM = [207, 58, 34], US = [34, 86, 214];
  var SOULS = [9000, 12000, 15000], MOODS = [['quiet', 'a softer night'], ['restless', 'the real one'], ['desperate', 'good luck']];
  function load(k, o) { try { var v = JSON.parse(localStorage.getItem('home.' + k)); return v === null || typeof v !== typeof o ? o : v; } catch (e) { return o; } }
  function keep(k, v) { try { localStorage.setItem('home.' + k, JSON.stringify(v)); } catch (e) { /* private window */ } }
  var sound = load('sound', true), book = load('book', {}), taught = load('taught', false);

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
    for (f = 0; f < 3; f++) {                            // broken marble: whole, snapped, fallen block
      c.save(); c.translate(1000 + f * 170 + 80, 224 + 150); c.scale(1.42, 1.42); var g = c.createLinearGradient(-34, 0, 34, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#d9d6cf'); g.addColorStop(1, '#8f8a80'); c.fillStyle = g; c.strokeStyle = '#4b463d'; c.lineWidth = 1.6; var top = [-92, -66, -40][f];
      c.beginPath(); c.moveTo(-30, -4); c.lineTo(-30, top + 6); c.lineTo(-18, top - 5); c.lineTo(-6, top + 7); c.lineTo(8, top - 3); c.lineTo(20, top + 9); c.lineTo(30, top + 2); c.lineTo(30, -4); c.quadraticCurveTo(0, 8, -30, -4); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#6d675c80'; c.lineWidth = 1.8; for (s = -2; s < 3; s++) { c.beginPath(); c.moveTo(s * 11, top + 12); c.lineTo(s * 11, 0); c.stroke(); } c.fillStyle = '#c9c5bb'; c.strokeStyle = '#4b463d'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-38, 0); c.lineTo(-36, -9); c.quadraticCurveTo(0, 1, 36, -9); c.lineTo(38, 0); c.quadraticCurveTo(0, 12, -38, 0); c.fill(); c.stroke(); c.restore();
    }
    var grad = c.createRadialGradient(1984, 64, 0, 1984, 64, 60); grad.addColorStop(0, '#fff'); grad.addColorStop(0.55, '#ffffffb0'); grad.addColorStop(1, '#ffffff00'); c.fillStyle = grad; c.fillRect(1920, 0, 128, 128);
  }

  /* ------------------------------------------------------- drawing thousands */
  function painter(canvas) {
    var gl = null, LIM = 15000, vf = new Float32Array(LIM * 16), vb = new Uint8Array(vf.buffer), vs = new Uint16Array(vf.buffer), n = 0, uS, P = {}; try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); } catch (e) { gl = null; } if (!gl) return null;
    function sh(k, src) { var o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); return o; }
    function setup() {
      var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p,q;attribute vec4 c;uniform vec4 s;varying vec2 u;varying vec4 k;void main(){u=q;k=c;gl_Position=vec4((p-s.xy)*s.zw,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D t;varying vec2 u;varying vec4 k;void main(){vec4 a=texture2D(t,u);gl_FragColor=vec4(a.rgb*k.rgb,a.a)*k.a;}')); gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, vf.byteLength, gl.DYNAMIC_DRAW); var ix = new Uint16Array(LIM * 6), i; for (i = 0; i < LIM; i++) { ix[i * 6] = i * 4; ix[i * 6 + 1] = i * 4 + 1; ix[i * 6 + 2] = i * 4 + 2; ix[i * 6 + 3] = i * 4; ix[i * 6 + 4] = i * 4 + 2; ix[i * 6 + 5] = i * 4 + 3; } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
      [['p', 2, gl.FLOAT, false, 0], ['q', 2, gl.UNSIGNED_SHORT, true, 8], ['c', 4, gl.UNSIGNED_BYTE, true, 12]].forEach(function (a) { var l = gl.getAttribLocation(pr, a[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], a[2], a[3], 16, a[4]); }); uS = gl.getUniformLocation(pr, 's');
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    setup(); canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); P.gone = true; }); canvas.addEventListener('webglcontextrestored', function () { setup(); P.gone = false; });
    P.start = function (jx, jy) { n = 0; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(uS, cam.x + jx, cam.y + jy, 2 * cam.z / VW, -2 * cam.z / VH); };
    // px,py: feet. sx..: the drawing on the sheet. spin: turned around the middle, for the dead.
    P.put = function (px, py, wide, high, sx, sy, sw, shh, r, g, b, a, flip, spin) {
      if (n >= LIM) return; var o = n * 16, x0 = -wide / 2, x1 = wide / 2, y0 = -high, y1 = 0, u0 = sx / 2048 * 65535, u1 = (sx + sw) / 2048 * 65535, v0 = sy / 1024 * 65535, v1 = (sy + shh) / 1024 * 65535, k, X, Y, q; if (flip) { k = u0; u0 = u1; u1 = k; } var c = 1, s = 0; if (spin !== undefined) { c = Math.cos(spin); s = Math.sin(spin); y0 = -high / 2; y1 = high / 2; }
      for (k = 0; k < 4; k++) { X = k === 0 || k === 3 ? x0 : x1; Y = k < 2 ? y0 : y1; q = o + k * 4; vf[q] = px + X * c - Y * s; vf[q + 1] = py + X * s + Y * c; vs[(q + 2) * 2] = k === 0 || k === 3 ? u0 : u1; vs[(q + 2) * 2 + 1] = k < 2 ? v0 : v1; q = (q + 3) * 4; vb[q] = r; vb[q + 1] = g; vb[q + 2] = b; vb[q + 3] = a; } n++;
    };
    P.flush = function () { if (!n || P.gone) return; gl.bufferSubData(gl.ARRAY_BUFFER, 0, vf.subarray(0, n * 16)); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); n = 0; };
    return P;
  }
  var big = [], front = [];
  function crowd(jx, jy) {
    var i, s, r, x, y, h, t, dark = w.arms.terror || 0, hx = VW / 2 / cam.z + 70, hy = VH / 2 / cam.z + 130; big.length = 0; front.length = 0; gl1.start(jx, jy);
    var d1 = 226 - dark * 96, d2a = 138 - dark * 104, d3 = 122 - dark * 98, e1 = 120 - dark * 50, e2 = 148 - dark * 60, e3 = 216 - dark * 60;
    for (i = 0; i < w.dn; i++) { if (w.dl[i] <= 0) continue; x = w.dx[i]; y = w.dy[i]; if (Math.abs(x - cam.x) > hx || Math.abs(y - cam.y) > hy) continue; s = w.ds[i]; r = ROW[s]; h = W.TALL[s] * 1.2; t = w.dt[i]; gl1.put(x, y, h, h, (s > 3 ? 0 : 5) * r[1] + 1, r[0] + 1, r[1] - 2, r[1] - 2, t ? d1 : e1, t ? d2a : e2, t ? d3 : e3, 255, false, s > 3 ? w.da[i] * 0.1 + 1.4 : w.da[i]); }
    for (i = 0; i < w.n; i++) { if (w.hp[i] <= 0) continue; x = w.x[i]; y = w.y[i]; if (Math.abs(x - cam.x) > hx || Math.abs(y - cam.y) > hy) continue; if (y > 0 && y < 240 && x > -170 && x < 170) front.push(i); if (w.size[i] > 2) { big.push(i); continue; } one(gl1, i, dark, 255); }
    w.pillars.forEach(function (p, k) { big.push(-1 - k); }); big.sort(low).forEach(function (q) { if (q < 0) stone(gl1, w.pillars[-1 - q], dark); else one(gl1, q, dark, 255); });
    var up = w.arms.risen || []; up.forEach(function (q) { ghost(gl1, q, q.y > 0 && q.y < 240 && q.x > -170 && q.x < 170 ? 0 : 255); }); gl1.flush();
    // the people standing in front of her, and faint shapes of those hidden behind her
    gl2.start(jx, jy); front.sort(low).forEach(function (q) { one(gl2, q, dark, 255); }); for (i = 0; i < w.n; i++) { x = w.x[i]; y = w.y[i]; if (y < -30 && y > -330 && x > -78 && x < 78 && w.hp[i] > 0) one(gl2, i, dark, w.team[i] ? 96 : 50); } up.forEach(function (q) { if (q.y > 0 && q.y < 240 && q.x > -170 && q.x < 170) ghost(gl2, q, 255); }); gl2.flush();
  }
  // someone who fell and got up when she looked: pale gold, holding whoever they are taking home by the hand
  function ghost(P, q, a) {
    if (!a) return; var s = q.s, r = ROW[s], h = W.TALL[s] * 1.2, k = Math.min(1, q.t / 0.35), f = Math.floor(q.run) % 4, i, n; if (k < 1) { P.put(q.x, q.y, h, h * (0.3 + 0.7 * k), r[1] + 1, r[0] + 1, r[1] - 2, r[1] - 2, 255, 214, 130, 255, q.x > 0); return; }
    P.put(q.x, q.y + h * 0.12, h * 1.5, h * 0.7, 1922, 2, 124, 124, 255, 190, 80, 70); P.put(q.x, q.y, h, h, f * r[1] + 1, r[0] + 1, r[1] - 2, r[1] - 2, 255, 232, 176, 255, q.x > 0);
    n = Math.min(4, q.s - q.free); var d = Math.hypot(q.x, q.y) || 1; for (i = 0; i < n; i++) { var z = 0.8 + i * 0.7; P.put(q.x + q.x / d * W.TALL[1] * z + (i % 2 ? 3 : -3), q.y + q.y / d * W.TALL[1] * z, 11, 11, ((f + i) % 4) * 96 + 1, 1, 94, 94, 236, 96, 66, 255, q.x > 0); }
  }
  function low(a, b) { return (a < 0 ? w.pillars[-1 - a].y : w.y[a]) - (b < 0 ? w.pillars[-1 - b].y : w.y[b]); }
  function stone(P, p, dark) { var h = p.r * 4.6, k = 255 - dark * 120; P.put(p.x, p.y + p.r * 0.9, h * 0.8, h * 0.3, 1922, 2, 124, 124, 18, 16, 12, 60); P.put(p.x, p.y + p.r * 0.55, h, h, 1001 + p.kind * 170, 225, 158, 158, k, k, k, 255); }
  function one(P, i, dark, a) {
    var s = w.size[i], r = ROW[s], h = W.TALL[s] * 1.2, x = w.x[i], y = w.y[i], t = w.team[i], f = Math.floor(w.run[i]) % 4, hit = s < 4 && w.cool[i] > 0.35 && w.cool[i] < 0.6 && w.vx[i] * w.vx[i] + w.vy[i] * w.vy[i] < 90, c = t ? THEM : US, k = w.hurt[i] > 0 ? 0.5 : 0, g = t ? 0 : dark * 0.55;
    if (s > 1 && a > 200) P.put(x, y + h * 0.1, h * 0.95, h * 0.3, 1922, 2, 124, 124, 18, 20, 26, 46); if (hit) f = 4; k = Math.max(k, g);
    P.put(x, y, h, h, f * r[1] + 1, r[0] + 1, r[1] - 2, r[1] - 2, c[0] + (255 - c[0]) * k, c[1] + (255 - c[1]) * k, c[2] + (255 - c[2]) * k, a, t ? (Math.abs(w.vx[i]) < 2 ? x > 0 : w.vx[i] < 0) : (Math.abs(w.vx[i]) < 2 ? x < 0 : w.vx[i] < 0));
  }

  /* ----------------------------------------------- her, and all that flies */
  var S = { guns: [] };
  function layer(c, jx, jy) { c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, VW, VH); c.translate(VW / 2 - (cam.x + jx) * cam.z, VH / 2 - (cam.y + jy) * cam.z); c.scale(cam.z, cam.z); c.lineCap = 'round'; }
  function look() { var A = w.arms; S.t = now; S.open = A.open; S.eyes = A.eyes || 0; S.terror = A.terror || 0; S.look = A.look; S.belly = Math.min(1, A.belly / 1400); S.hurt = w.touch; S.hp = w.her / 100; S.recoil = A.recoil; S.sleep = sleepy; S.guns = A.guns; S.zoom = cam.z; A.guns.forEach(function (G) { G.held = G.i === held; }); return S; }
  function paint(jx, jy) {
    var A = w.arms, s = look(), t = s.terror, k, c, i, z = cam.z, g; function mix(p, q) { return Math.round(p + (q - p) * t); }
    layer(z2, jx, jy); z2.save(); z2.setTransform(ratio, 0, 0, ratio, 0, 0); z2.fillStyle = 'rgb(' + mix(248, 6) + ',' + mix(248, 5) + ',' + mix(246, 8) + ')'; z2.fillRect(0, 0, VW, VH); z2.restore(); Mother.back(z2, s);
    layer(b2, jx, jy); A.guns.forEach(function (G) { if (G.y < 0) Mother.barrel(b2, G, s); }); Mother.front(b2, s);
    c = d2; layer(c, jx, jy); A.guns.forEach(function (G) { if (G.y >= 0) Mother.barrel(c, G, s); });
    c.lineWidth = Math.max(1, 1.3 / z); c.strokeStyle = t > 0.5 ? '#ffd87a' : '#d98a00'; c.beginPath(); A.shots.forEach(function (q) { var k = q.t / 0.13, a = Math.max(0, q.d * k - 46), b = Math.min(q.d, q.d * k + 30); c.moveTo(q.x + Math.cos(q.a) * a, q.y + Math.sin(q.a) * a); c.lineTo(q.x + Math.cos(q.a) * b, q.y + Math.sin(q.a) * b); }); c.stroke();
    ['#1d4fd0', '#cf3a22', t > 0.5 ? '#8d8778' : '#a7a195'].forEach(function (col, tm) { c.fillStyle = col; c.beginPath(); w.bits.forEach(function (q) { if (q.t !== tm) return; c.moveTo(q.x + q.r, q.y); c.arc(q.x, q.y, q.r, 0, 7); }); c.fill(); });
    A.shells.forEach(function (q) { var k = q.t / q.long, x = q.x + (q.x2 - q.x) * k, y = q.y + (q.y2 - q.y) * k; c.fillStyle = '#00000030'; c.beginPath(); c.ellipse(x, y, 3 + q.r * 0.06, 2 + q.r * 0.03, 0, 0, 7); c.fill(); c.fillStyle = q.r > 50 ? '#f2b530' : t > 0.5 ? '#f3eee4' : '#2a2115'; c.beginPath(); c.arc(x, y - Math.sin(k * 3.14) * (50 + q.r), 2.5 + q.r * 0.08, 0, 7); c.fill(); });
    if (A.open > 0.3) { c.lineWidth = 1.5; c.strokeStyle = t > 0.5 ? '#ffe7b080' : '#a9782a70'; c.beginPath(); for (i = 0; i < 44; i++) { var b = A.look + (((i * 0.618) % 1) - 0.5) * 1.8, e = 400 - ((now * 330 + i * 97) % 290), l = 14 + i % 5 * 6; c.moveTo(Math.cos(b) * e, Math.sin(b) * e); c.lineTo(Math.cos(b) * (e + l), Math.sin(b) * (e + l)); } c.stroke(); }
    A.suns.forEach(function (q) { Mother.sun(c, q, s); });
    w.blasts.forEach(function (q) { var k = q.t / 0.45; c.globalAlpha = 1 - k; c.fillStyle = k < 0.25 ? '#fff' : '#ffc23d'; c.strokeStyle = '#2a2115'; c.lineWidth = q.r * 0.08 * (1 - k) + 0.5; c.beginPath(); for (i = 0; i < 22; i++) { var a = i / 22 * 6.283, e = q.r * (0.35 + 0.65 * Math.sqrt(k)) * (i % 2 ? 0.72 : 1); c[i ? 'lineTo' : 'moveTo'](q.x + Math.cos(a) * e, q.y + Math.sin(a) * e); } c.closePath(); c.fill(); c.stroke(); c.globalAlpha = 1; });
    A.hands.forEach(function (q) { Mother.hand(c, q, s); });
    signs(c, s, t, z);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);            // somebody is calling from over there
    calls = calls.filter(function (q) { var k = (now - q.t) / 2.6; if (k >= 1) return false; var cx = VW / 2, cy = VH / 2, dx = Math.cos(q.a), dy = Math.sin(q.a), e = Math.min(Math.abs((VW / 2 - 6) / (dx || 1e-6)), Math.abs((VH / 2 - 6) / (dy || 1e-6))), gr = c.createRadialGradient(cx + dx * e, cy + dy * e, 0, cx + dx * e, cy + dy * e, 120); gr.addColorStop(0, 'rgba(207,58,34,' + 0.6 * (1 - k) * (0.6 + 0.4 * Math.sin(now * 14)) + ')'); gr.addColorStop(1, 'rgba(207,58,34,0)'); c.fillStyle = gr; c.fillRect(0, 0, VW, VH); return true; });
  }

  // small signs that help the hands: where a gun can reach, when her hand is ready, where the big one falls, a sun on its way back
  var struck = { x: 0, y: 0, t: -9 };
  function signs(c, s, t, z) {
    var A = w.arms, i, k, a, gold = t > 0.5 ? '#ffd87a' : '#b9801f', G = held >= 0 ? A.guns[held] : null; if (mode !== 'play') return;
    if (G) { a = Arms.ARC ? Arms.ARC[G.kind] : 0.55; c.fillStyle = 'rgba(217,150,30,0.13)'; c.beginPath(); c.moveTo(G.x, G.y); c.arc(G.x, G.y, 430, G.a - a, G.a + a); c.closePath(); c.fill(); }
    A.shells.forEach(function (q) { if (q.r < 50) return; k = q.t / q.long; c.strokeStyle = 'rgba(226,150,20,' + (0.35 + 0.6 * k) + ')'; c.lineWidth = 2.4; c.beginPath(); c.arc(q.x2, q.y2, q.r * (1.5 - 0.5 * k), 0, 7); c.moveTo(q.x2 + 9, q.y2); c.arc(q.x2, q.y2, 9, 0, 7); c.stroke(); });
    k = A.since; if (A.beat !== undefined && !A.grace && !A.bare && !A.holding && now - struck.t < 1.5 && k < 0.24) {     // a ring that closes on the moment she is ready
      var B = Arms.BEAT || 0.11, on = Math.abs(k) <= B, u = 1 / z, full = 17 * u, open = Math.max(0, -k) * 74 * u; c.lineWidth = (on ? 4 : 1.6) * u; c.strokeStyle = on ? (t > 0.5 ? '#fff2c4' : '#e09a10') : gold; c.globalAlpha = k > B ? 0 : on ? 1 : Math.min(0.85, 1.3 + k); c.beginPath(); c.arc(struck.x, struck.y, full + open, 0, 7); c.stroke(); c.lineWidth = 1.2 * u; c.globalAlpha *= 0.6; c.beginPath(); c.arc(struck.x, struck.y, full, 0, 7); c.stroke(); c.globalAlpha = 1;
      if (A.beat > 0 && k < B) { c.fillStyle = gold; c.beginPath(); for (i = 0; i < A.beat; i++) { a = -1.5708 + (i - (A.beat - 1) / 2) * 0.42; c.moveTo(struck.x + Math.cos(a) * 30 * u + 3 * u, struck.y + Math.sin(a) * 30 * u); c.arc(struck.x + Math.cos(a) * 30 * u, struck.y + Math.sin(a) * 30 * u, 3 * u, 0, 7); } c.fill(); }
    }
    A.suns.forEach(function (q) {
      if (q.held) { c.strokeStyle = t > 0.5 ? '#ffe7b0' : '#c98a1e'; c.lineWidth = 1.4; c.globalAlpha = 0.75; c.beginPath(); for (i = -2; i < 3; i++) { a = Math.atan2(q.y, q.x) + 1.5708; c.moveTo(q.x + Math.cos(a) * q.r * i * 0.45, q.y + Math.sin(a) * q.r * i * 0.45); c.quadraticCurveTo(q.x * 0.5 + Math.cos(a) * i * 16, q.y * 0.5 + Math.sin(a) * i * 16, i * 9, -150); } c.stroke(); c.globalAlpha = 1; }
      else if (q.back) { c.strokeStyle = 'rgba(207,58,34,' + (0.55 + 0.45 * Math.sin(now * 22)) + ')'; c.lineWidth = 3.4; c.beginPath(); c.arc(q.x, q.y, q.r * 1.22 + 5, 0, 7); c.stroke(); }
    });
  }

  /* ------------------------------------------------------------------ hands */
  var touch = $('touch'), F = {}, one1 = null;           // one1: the finger that plays. two fingers only look closer
  function spot(x, y) { return [(x - VW / 2) / cam.z + cam.x, (y - VH / 2) / cam.z + cam.y]; }
  function pair() { var k = Object.keys(F); if (k.length < 2) return null; var a = F[k[0]], b = F[k[1]]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function letGo(cancel) { if (!one1) return; var f = one1; one1 = null; clearTimeout(f.timer); held = -1; if (f.kind === 'hold') { if (cancel) { w.arms.holding = false; } else Arms.release(w, f.flick || { vx: 0, vy: 0 }); } }
  touch.addEventListener('pointerdown', function (e) {
    e.preventDefault(); Choir.wake(); F[e.pointerId] = { x: e.clientX, y: e.clientY }; try { touch.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } if (mode !== 'play') return;
    if (Object.keys(F).length > 1) { if (one1 && one1.kind === 'wait') { clearTimeout(one1.timer); one1 = null; } return; } if (one1) return;
    var p = spot(e.clientX, e.clientY); if (w.arms.grace > 0) { one1 = { id: e.pointerId, x: e.clientX, y: e.clientY, px: p[0], py: p[1], t: performance.now(), kind: 'dread', sx: p[0], sy: p[1] }; strike(p); return; }
    var best = -1, bd = Math.max(26, 24 / cam.z); w.arms.guns.forEach(function (G) { var d = Math.hypot(G.x - p[0], G.y - p[1]) - G.kind * 5; if (d < bd) { bd = d; best = G.i; } });
    one1 = { id: e.pointerId, x: e.clientX, y: e.clientY, px: p[0], py: p[1], t: performance.now(), kind: best >= 0 ? 'gun' : 'wait', gun: best }; if (best >= 0) { held = best; return; }
    if (e.button === 2) start(); else one1.timer = setTimeout(start, 170);
  });
  function strike(p) { Arms.hold(w, Math.atan2(p[1], p[0])); var ok = Arms.tap(w, p[0], p[1], 0); if (ok !== false && one1) { one1.sx = p[0]; one1.sy = p[1]; } }
  function start() { if (!one1 || one1.kind !== 'wait' || mode !== 'play') return; one1.kind = 'hold'; Arms.hold(w, Math.atan2(one1.py, one1.px)); learn('hold'); }
  touch.addEventListener('pointermove', function (e) {
    if (!F[e.pointerId]) return; var a = pair(); F[e.pointerId] = { x: e.clientX, y: e.clientY }; var b = pair(); if (a && b && !one1) { zoomAt(b.x, b.y, b.d / Math.max(1, a.d)); cam.x -= (b.x - a.x) / cam.z; cam.y -= (b.y - a.y) / cam.z; tidy(); return; }
    var f = one1; if (!f || f.id !== e.pointerId) return; var p = spot(e.clientX, e.clientY), t = performance.now(), dt = Math.max(1, t - (f.lt || f.t)) / 1000; f.flick = { vx: (p[0] - f.px) / dt * 0.4 + (f.flick ? f.flick.vx * 0.6 : 0), vy: (p[1] - f.py) / dt * 0.4 + (f.flick ? f.flick.vy * 0.6 : 0) }; f.lt = t; f.px = p[0]; f.py = p[1];
    if (f.kind === 'dread') { if (w.arms.grace > 0) { Arms.hold(w, Math.atan2(p[1], p[0])); if (Math.hypot(p[0] - f.sx, p[1] - f.sy) > 40) strike(p); } return; }
    if (f.kind === 'gun') { Arms.slide(w, f.gun, Math.atan2(p[1], p[0])); if (Math.hypot(e.clientX - f.x, e.clientY - f.y) > 24) learn('gun'); } else if (f.kind === 'wait' && Math.hypot(e.clientX - f.x, e.clientY - f.y) > 14) { clearTimeout(f.timer); start(); } if (one1 && one1.kind === 'hold') Arms.hold(w, Math.atan2(p[1], p[0]));
  });
  function up(e) { Choir.wake(); if (!F[e.pointerId]) return; delete F[e.pointerId]; var f = one1; if (!f || f.id !== e.pointerId) return; if (f.kind === 'wait') { clearTimeout(f.timer); one1 = null; if (e.type === 'pointerup' && mode === 'play' && Arms.tap(w, f.px, f.py, Math.min(0.17, (performance.now() - f.t) / 1000)) !== false) { struck = { x: f.px, y: f.py, t: now }; learn('tap'); } } else { if (f.lt && performance.now() - f.lt > 90) f.flick = null; if (f.kind === 'hold') learn('drop'); letGo(false); } }
  touch.addEventListener('pointerup', up); touch.addEventListener('pointercancel', up);
  function zoomAt(x, y, k) { var z = Math.max(base * 0.7, Math.min(base * 10, cam.z * k)), p = spot(x, y); cam.x = p[0] - (x - VW / 2) / z; cam.y = p[1] - (y - VH / 2) / z; cam.z = z; }
  function tidy() { var k = Math.max(0, 1 - base / cam.z), l = 620 * k + 20; cam.x = Math.max(-l, Math.min(l, cam.x)); cam.y = Math.max(-l + HOME, Math.min(l + HOME, cam.y)); }
  var HOME = 0;
  touch.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0016)); tidy(); }, { passive: false });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); }); document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false }); document.addEventListener('touchend', function () { Choir.wake(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (mode === 'play') pause(); Choir.sleep(); } });
  document.addEventListener('keydown', function (e) { if ((e.key === 'Escape' || e.key === 'p') && mode === 'play') pause(); else if ((e.key === 'Escape' || e.key === 'p') && mode === 'pause') resume(); });

  /* ------------------------------------------------- teaching, a line at a time */
  var LESSONS = [['tap', 'Tap them. Softly.'], ['gun', 'Drag a gun along her halo.'], ['hold', 'Hold, and she opens her arms.'], ['drop', 'Now let go.']], lesson = -1, lessonAt = 0;
  function learn(k) { if (lesson >= 0 && LESSONS[lesson] && LESSONS[lesson][0] === k) { lesson++; lessonAt = now + 1.2; hint(''); if (lesson >= LESSONS.length) { lesson = -1; taught = true; keep('taught', true); } } }
  var once = load('once', {}), NEW = { jam: 'They stuck a gun. Pat it free.', full: 'Her arms are full. Let go softly, and she looks.', back: 'It is coming back. Hold toward it to catch it.', calm: 'She is alone for a moment. No guns, no hands.', beat: 'Pat again as the ring closes. It lands harder.' }, told = -9;
  function first(k) { if (once[k] || lesson >= 0 || mode !== 'play' || now - told < 3.4) return; once[k] = true; keep('once', once); told = now; hint(NEW[k]); setTimeout(function () { if (now - told > 2.6) hint(''); }, 3000); }
  function hint(t) { if (t) $('hint').textContent = t; $('hint').style.opacity = t ? 1 : 0; }

  /* ---------------------------------------------------------------- screens */
  function begin(lv) {
    level = lv; keep('level', lv); w = W.make({ souls: SOULS[lv], level: lv }); mode = 'play'; sleepy = 0; freeze = 0; now = 0; extra = 0; calls = []; one1 = null; held = -1; cam.x = 0; cam.y = HOME; cam.z = base; $('title').hidden = true; $('end').hidden = true; $('hud').style.opacity = 1; $('pause').hidden = false; $('mind').style.opacity = 0; lesson = taught ? -1 : 0; lessonAt = 1.6; hint(''); warm(40);
  }
  function warm(n) { for (var i = 0; i < n; i++) W.step(w, STEP); w.heard.length = 0; }
  function title() { mode = 'title'; w = W.make({ souls: 100000, level: 1 }); sleepy = 0; cam.z = base * 1.12; cam.x = VW > VH * 1.1 ? -VW * 0.2 / cam.z : 0; cam.y = VW > VH * 1.1 ? HOME - 62 : HOME - 34; $('title').hidden = false; $('end').hidden = true; $('hud').style.opacity = 0; $('pause').hidden = true; $('mind').style.opacity = 0; hint(''); menu(); warm(60); }
  function menu() {
    var box = $('moods'); box.textContent = ''; MOODS.forEach(function (m, i) { var b = document.createElement('button'), t = document.createElement('b'), s = document.createElement('small'), q = book[i]; t.textContent = m[0]; s.textContent = q && q.best ? 'home in ' + clock(q.best) : q && q.near !== undefined ? q.near.toLocaleString('en') + ' left outside' : m[1]; b.append(t, s); b.onclick = function () { Choir.wake(); begin(i); }; box.append(b); });
    $('snd').textContent = 'sound ' + (sound ? 'on' : 'off');
  }
  function clock(t) { return Math.floor(t / 60) + ':' + ('0' + Math.floor(t % 60)).slice(-2); }
  function card(head, text, rows, a, b) { $('eh').textContent = head; $('ep').textContent = text; var d = $('es'); d.textContent = ''; rows.forEach(function (r) { var x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = r[0]; y.textContent = r[1]; d.append(x, y); }); $('e1').textContent = a[0]; $('e1').onclick = function () { Choir.wake(); a[1](); }; $('e2').textContent = b[0]; $('e2').onclick = b[1]; $('end').hidden = false; }
  function pause() { letGo(true); mode = 'pause'; card('Hush', 'Everyone holds still.', [], ['go on', resume], ['leave', title]); }
  function resume() { $('end').hidden = true; mode = 'play'; last = 0; }
  function over() {
    mode = 'end'; letGo(true); held = -1; hint(''); $('pause').hidden = true; $('mind').style.opacity = 0; var won = w.state === 'won', b = book[level] || (book[level] = {}), out = w.left + w.theirs, text; $('left').textContent = out.toLocaleString('en'); if (won) { text = !b.best ? 'Every single one of them.' : w.t < b.best ? 'Faster than ever.' : 'Your best is ' + clock(b.best) + '.'; if (!b.best || w.t < b.best) b.best = w.t; } else { text = out.toLocaleString('en') + ' were still outside.' + (b.near !== undefined && out < b.near && !b.best ? ' Closer than before.' : ''); if (b.near === undefined || out < b.near) b.near = out; } keep('book', book);
    var A = w.arms, rows = [['time', clock(w.t)], ['brought home', w.home.toLocaleString('en')], ['children lost', w.lost.toLocaleString('en')]]; var D = A.bodies || {}; if (D.catches) rows.push(['suns caught', D.catches]); if (D.terrors) rows.push(['times she looked', D.terrors]); if (w.mind.temper) rows.push(['they were', w.mind.temper]);
    setTimeout(function () { if (mode === 'end') card(won ? 'Everyone is home' : 'She closed her arms', text, rows, ['again', function () { begin(level); }], ['leave', title]); }, won ? 3200 : 3000);
  }
  $('pause').onclick = function () { if (mode === 'play') pause(); }; $('snd').onclick = function () { sound = !sound; keep('sound', sound); Choir.set(sound); Choir.wake(); menu(); };
  $('how').onclick = function () { $('title').hidden = true; card('How to be her', '', [['tap', 'her hand comes down'], ['hold', 'the dead slide home to her'], ['let go', 'the sun. flick it, or bend it'], ['hold toward the sun', 'it comes back to her'], ['full arms, let go softly', 'she opens her eyes'], ['full arms, flick', 'the big sun'], ['pat a stuck gun', 'it runs again'], ['drag a gun', 'move it along her halo'], ['two fingers', 'look closer']], ['okay', function () { $('end').hidden = true; $('title').hidden = false; }], ['', function () { }]); };

  /* ------------------------------------------------------------------- time */
  function fit() { VW = innerWidth; VH = innerHeight; var d = window.devicePixelRatio || 1; ratio = Math.min(2, d); var g = Math.min(2.5, d); [Zc, Bc, Dc].forEach(function (c) { c.width = Math.round(VW * ratio); c.height = Math.round(VH * ratio); }); [Ac, Fc].forEach(function (c) { c.width = Math.round(VW * g); c.height = Math.round(VH * g); }); var b = Math.max(0.5, Math.min(VW / 620, VH / 860)), was = base; base = b; HOME = VH > VW ? -30 : -40; cam.z *= b / was; tidy(); baked = !Mother.ready; }
  var thoughtAt = -9, baked = true;
  function events() {
    w.heard.forEach(function (e) {
      Choir.hear(e); if (e.type === 'thought' && mode === 'play' && w.mind.thought && now - thoughtAt > 2) { thoughtAt = now; $('mind').textContent = w.mind.thought; $('mind').style.opacity = 1; }
      else if (e.type === 'horn' && mode === 'play') calls.push({ a: Math.atan2(e.y, e.x), t: now }); else if (e.type === 'won' || e.type === 'lost') { if (mode === 'play') over(); }
      if (e.type === 'jam') first('jam'); else if (e.type === 'full' && e.size === 2) first('full'); else if (e.type === 'calm') first('calm');
      if (e.type === 'terror' || (e.type === 'boom' && e.size > 70)) freeze = calm ? 0 : 0.06;
    }); w.heard.length = 0; if (now - thoughtAt > 3.8) $('mind').style.opacity = 0;
  }
  function frame(t) {
    requestAnimationFrame(frame); var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; if (!w || !gl1 || !gl2) return; if (mode === 'pause') { Choir.frame({ state: 'title', danger: 0, open: 0, terror: 0, eyes: 0, belly: 0, her: 1, theirs: 0, left: 1, zoom: 1, camx: 0 }, dt); return; }
    if (!baked) baked = Mother.ready(ratio * base, 6) !== false;
    now += dt; freeze = Math.max(0, freeze - dt); if (mode === 'end') sleepy = Math.min(1, sleepy + dt / (w.state === 'lost' ? 2.6 : 6)); if (mode === 'title') { w.her = 100; if (w.left < 5000) w.left = 100000; }
    if (freeze <= 0) { extra += dt; var n = 0; while (extra >= STEP && n < 3) { W.step(w, STEP); extra -= STEP; n++; } if (n === 3) extra = 0; }
    events(); if (lesson >= 0 && mode === 'play' && now > lessonAt && LESSONS[lesson] && $('hint').style.opacity !== '1') hint(LESSONS[lesson][1]);
    if (mode === 'play') { if (w.arms.suns.some(function (q) { return q.back && !q.held && Math.hypot(q.x, q.y) > 150; })) first('back'); if (w.t > 45) first('beat'); }
    var sh = calm ? 0 : Math.min(18, w.shake) * 0.55, jx = (Math.random() - 0.5) * sh, jy = (Math.random() - 0.5) * sh; crowd(jx, jy); paint(jx, jy); var A = w.arms; document.body.classList.toggle('dark', (A.terror || 0) > 0.5);
    if (mode === 'play') { var out = (w.left + w.theirs).toLocaleString('en'); if ($('left').textContent !== out) $('left').textContent = out; $('her').firstChild.style.transform = 'scaleX(' + Math.max(0, w.her / 100) + ')'; var B = A.belly || 0, T = Arms.TERRIBLE || 900; $('arms').style.opacity = B > 4 && !A.grace ? 1 : 0; $('arms').firstChild.style.transform = 'scaleX(' + Math.min(1, B / T) + ')'; $('arms').className = B >= T ? 'full' : ''; }
    Choir.frame({ state: mode === 'title' ? 'title' : mode === 'end' ? w.state : 'play', danger: w.mind.danger || 0, open: A.open, terror: A.terror || 0, eyes: A.eyes || 0, belly: Math.min(1, A.belly / 1400), her: w.her / 100, theirs: w.theirs, left: w.left / w.souls, zoom: cam.z / base, camx: cam.x, camy: cam.y, sun: A.suns.reduce(function (m, q) { return Math.max(m, Math.min(1, Math.hypot(q.vx, q.vy) / 420)); }, 0) }, dt);
  }
  sketch(); gl1 = painter(Ac); gl2 = painter(Fc); fit(); addEventListener('resize', fit); Choir.set(sound); level = load('level', 1); title(); if (!gl1) { hint('This one needs a newer browser to draw everyone.'); } requestAnimationFrame(frame);
  window.__home = { get w() { return w; }, cam: cam, get base() { return base; }, get mode() { return mode; }, begin: begin, sheet: sheet, over: over };
})();
