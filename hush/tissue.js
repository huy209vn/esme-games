/*
  Hush: the tissue. A real equation (the Barkley model, a small cousin of the ones used for nerve and heart tissue):

      du/dt = spread of u + u (1 - u) (u - (v + B) / A) / E        u is how excited a spot is
      dv/dt = u - v                                                v is how tired it is

  An excited spot wakes its neighbours, gets tired, rests, and can be woken again. That is all.
  Spiral waves come out of it on their own, each turning around an eye.
  Tapping only wakes a round patch. Everything after that is the equation.
*/
(function (root) {
  'use strict';

  var A = 0.75, B = 0.03, E = 0.02, H = 0.4, DT = 0.02, TAP = 11, SPIN = 182;      // SPIN: steps for one turn

  function sheet(w, h) { return { w: w, h: h, u: new Float32Array(w * h), v: new Float32Array(w * h), l: new Float32Array(w * h), steps: 0 }; }
  function step(s) {
    var w = s.w, h = s.h, u = s.u, v = s.v, l = s.l, n = w * h, k = 1 / (H * H), r = DT / E, ia = 1 / A, x, y, i;
    for (y = 0; y < h; y++) {
      var row = y * w, up = y ? -w : 0, dn = y < h - 1 ? w : 0;
      for (x = 1, i = row + 1; x < w - 1; x++, i++) l[i] = (u[i - 1] + u[i + 1] + u[i + up] + u[i + dn] - 4 * u[i]) * k;
      l[row] = (u[row + 1] + u[row + up] + u[row + dn] - 3 * u[row]) * k; i = row + w - 1; l[i] = (u[i - 1] + u[i + up] + u[i + dn] - 3 * u[i]) * k;
    }
    for (i = 0; i < n; i++) {
      var uu = u[i], d = uu - (v[i] + B) * ia, q = d < 0 ? uu / (1 - r * (1 - uu) * d) : (uu + r * uu * d) / (1 + r * uu * d);
      v[i] += DT * (uu - v[i]); q += DT * l[i]; u[i] = q < 0 ? 0 : q > 1 ? 1 : q;
    }
    s.steps++;
  }
  function tap(s, x, y, r) {
    r = r || TAP;
    for (var j = Math.max(0, Math.ceil(y - r)); j <= Math.min(s.h - 1, y + r); j++) for (var i = Math.max(0, Math.ceil(x - r)); i <= Math.min(s.w - 1, x + r); i++) if ((i - x) * (i - x) + (j - y) * (j - y) <= r * r) s.u[j * s.w + i] = 1;
  }
  function wrap(d) { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

  // The eyes: the few points where every stage of the wave meets. turn is +1 or -1.
  var ph = new Float32Array(0);
  function eyes(s) {
    var w = s.w, h = s.h, n = w * h, i, x, y, raw = [], mid = A / 2 - B; if (ph.length < n) ph = new Float32Array(n);
    for (i = 0; i < n; i++) ph[i] = Math.atan2((s.v[i] - mid) * 2, s.u[i] - 0.5);
    for (y = 0; y < h - 1; y++) for (x = 0, i = y * w; x < w - 1; x++, i++) {
      var a = ph[i], b = ph[i + 1], c = ph[i + w + 1], d = ph[i + w]; if (a === b && b === c && c === d) continue;
      var t = wrap(b - a) + wrap(c - b) + wrap(d - c) + wrap(a - d); if (t > 5 || t < -5) raw.push({ x: x + 0.5, y: y + 0.5, turn: t > 0 ? 1 : -1 });
    }
    // two opposite ones on top of each other are only a rough edge
    for (i = 0; i < raw.length; i++) if (!raw[i].no) for (var j = i + 1; j < raw.length; j++) if (!raw[j].no && raw[i].turn !== raw[j].turn && Math.hypot(raw[i].x - raw[j].x, raw[i].y - raw[j].y) < 3) { raw[i].no = raw[j].no = true; break; }
    return raw.filter(function (e) { return !e.no; });
  }
  // Which way an eye jumps if you tap it right now: towards the side that has just calmed down.
  function aim(s, e) {
    var gx = 0, gy = 0, x0 = Math.floor(e.x), y0 = Math.floor(e.y);
    for (var dy = -6; dy <= 6; dy++) for (var dx = -6; dx <= 6; dx++) { if (dx * dx + dy * dy > 36) continue; var x = Math.max(0, Math.min(s.w - 1, x0 + dx)), y = Math.max(0, Math.min(s.h - 1, y0 + dy)), v = s.v[y * s.w + x]; gx += dx * v; gy += dy * v; }
    return Math.atan2(-gy, -gx);
  }
  // A tangle to start from: random patches of awake and tired, left alone until they turn into spirals.
  function tangle(s, size, random) {
    function noise() { var o = new Float32Array(s.w * s.h); for (var m = 0; m < 40; m++) { var kx = bell(random) / size, ky = bell(random) / size, p = random() * 6.283; for (var y = 0, i = 0; y < s.h; y++) for (var x = 0; x < s.w; x++, i++) o[i] += Math.cos(kx * x + ky * y + p); } return o; }
    var a = noise(), b = noise(); for (var i = 0; i < s.u.length; i++) { s.u[i] = a[i] > 0 ? 1 : 0; s.v[i] = b[i] > 0 ? A / 2 : 0; }
  }
  function bell(random) { return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(6.283 * random()); }
  // Put one spiral down by hand: a wave that ends in the middle of nowhere curls up around its end.
  function plant(s, x, y, turn, reach) {
    reach = reach || 1e9;
    for (var j = 0; j < s.h; j++) for (var i = 0; i < s.w; i++) { var dx = (i - x) * turn, dy = j - y; if (dy > 0 || Math.abs(i - x) > reach || -dy > reach) continue; if (dx > -10 && dx <= 8) s.u[j * s.w + i] = 1; else if (dx > 8 && dx < 60) s.v[j * s.w + i] = A / 2 * Math.max(0, 1 - (dx - 8) / 70); }
  }
  root.Tissue = { sheet: sheet, step: step, tap: tap, eyes: eyes, aim: aim, tangle: tangle, plant: plant, wrap: wrap, TAP: TAP, SPIN: SPIN };
})(typeof window === 'undefined' ? module.exports : window);
