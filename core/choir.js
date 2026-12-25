/*
  Come Home: every sound. No audio files, everything is made here.

  The heart of it is a women's choir with no words: about twenty singers, each with her own pitch, vibrato, timing
  and voice colour, singing through mouth shapes (formants) that move between mm, oo, oh and ah.
  They sing one lullaby, written for this game. The battle is quieter than they are, always.

  Choir.wake()        only from a touch: makes or resumes the sound. Also brings it back after the phone was locked
  Choir.set(on)       sound on or off
  Choir.sleep()       when the page is hidden
  Choir.frame(s, dt)  every frame. s = { state, danger, open, terror, eyes, belly, her, theirs, left, zoom, camx }
                      may also have: camy, near 0..1 (how close the red ones are), sun 0..1 (how fast a sun rolls)
  Choir.hear(event)   for everything in w.heard. Unknown types are ignored
  Choir.build(ctx)    the same thing for any audio context, used by the tests

  Safe to call frame and hear before wake: until then frame quietly prepares the sounds, a little at a time.
*/
(function (root) {
  'use strict';

  // our own dice, so the fight itself (w.random) is never disturbed
  var seed = 20261225;
  function rnd() { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function some(a, b) { return a + (b - a) * rnd(); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function num(x, other) { return typeof x === 'number' && isFinite(x) ? x : other; }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ------------------------------------------------------------- mouth shapes
     Four formants of a singing woman: where they are (hz) and how loud each one is (dB). Order: mm, oo, oh, ah.
     Close to the usual soprano and alto tables, a little darker on top so nothing pierces. */
  var MOUTH = [
    { f: [290, 860, 2500, 3500], d: [0, -30, -42, -50] },
    { f: [345, 710, 2620, 3650], d: [0, -14, -33, -41] },
    { f: [455, 805, 2800, 3700], d: [0, -10, -24, -31] },
    { f: [800, 1160, 2860, 3800], d: [0, -5, -22, -29] }
  ];
  var BAND = [84, 105, 180, 260], TILT = 1.25;       // how wide each formant is, and how fast a voice gets darker upward
  // v: -1 mm, 0 oo, 1 oh, 2 ah and all between. effort: 0 whispering soft, 1 full voice. low: pitch she sings, the mouth opens to follow it
  function mouth(v, effort, scale, low, out) {
    v = clamp(v + 1, 0, 2.999); var i = Math.floor(v), k = v - i, A = MOUTH[i], B = MOUTH[Math.min(3, i + 1)], n, base = 0;
    for (n = 0; n < 4; n++) {
      var f = Math.exp(mix(Math.log(A.f[n]), Math.log(B.f[n]), k)) * scale, d = mix(A.d[n], B.d[n], k) + (n ? (effort - 0.55) * [0, 5, 13, 14][n] : 0);
      if (n === 0) { f = Math.max(f, low * 1.015); base = f; } else if (n === 1) f = Math.max(f, base * 1.32);
      out.f[n] = f; out.q[n] = f / BAND[n];
      if (n) { var x = f / base, drop = Math.sqrt((1 - x * x) * (1 - x * x) + x * x / (out.q[0] * out.q[0])) * out.q[0]; out.g[n] = clamp(d + 20 * Math.log(Math.pow(x, TILT) * drop) / Math.LN10, 0.1, 44); }
    }
    return out;                                      // a lowpass with a peak and then a chain of peaks (g is their height in dB), like a real throat
  }
  // how loud a note will come out of that mouth, so every note can be brought to the same strength
  function strength(m, f0) {
    var sum = 0; for (var h = 1; h < 24 && h * f0 < 5200; h++) {
      var f = h * f0, x = f / m.f[0], y = 1 - x * x, p = Math.pow(h, -2 * TILT) / (y * y + x * x / (m.q[0] * m.q[0]));
      for (var n = 1; n < 4; n++) { x = f / m.f[n]; y = (1 - x * x) * (1 - x * x); x = x * x / (m.q[n] * m.q[n]); p *= (y + x * Math.pow(10, m.g[n] / 10)) / (y + x); }
      sum += p * f * f / (f * f + 26000);
    }
    return Math.sqrt(sum / 2);
  }

  /* ------------------------------------------------------------ the lullaby
     Ours. D major with a B flat in it, so it is tender and a little wrong. note:beats, three beats to a bar. */
  function line(s) { var out = []; s.split('|').forEach(function (bar) { var at = out.length; for (var i = 0; i < 6; i++) out.push(null); bar.trim().split(/\s+/).forEach(function (n) { var p = n.split(':'), long = Math.round(p[1] * 2); if (p[0] !== '-') out[at] = { m: +p[0], n: long }; at += long; }); }); return out; }
  var A = {
    song: line('69:2 70:1 | 69:2 66:1 | 67:2 64:1 | 66:3 | 69:2 70:1 | 69:1.5 74:1.5 | 73:2 70:1 | 69:3 | 74:2 72:1 | 70:2 67:1 | 69:2 66:1 | 64:3 | 66:1 67:1 69:1 | 70:2 67:1 | 66:1 64:2 | 62:3'),
    high: line('74:3 | 78:2 76:1 | 74:3 | 74:3 | 78:3 | 77:3 | 76:3 | 77:3 | 77:3 | 79:2 74:1 | 78:2 74:1 | 76:3 | 74:2 78:1 | 79:2 75:1 | 74:1 73:2 | 74:3'),
    s2: line('66:3 | 62:3 | 62:3 | 64:1 62:2 | 66:3 | 65:3 | 67:3 | 65:3 | 70:2 69:1 | 67:2 62:1 | 66:2 62:1 | 62:1 61:2 | 62:3 | 67:2 63:1 | 62:1 61:2 | 57:3'),
    a1: line('62:3 | 57:3 | 58:3 | 57:3 | 62:2 64:1 | 62:3 | 64:3 | 60:3 | 65:3 | 62:2 58:1 | 62:2 57:1 | 57:3 | 57:3 | 63:2 58:1 | 57:3 | 57:3'),
    a2: line('57:3 | 54:3 | 55:3 | 57:3 | 57:3 | 58:3 | 57:3 | 53:3 | 58:3 | 55:3 | 57:3 | 55:3 | 54:3 | 58:2 55:1 | 57:1 55:2 | 54:3'),
    low: line('50:3 | 47:3 | 43:3 | 50:3 | 50:3 | 46:3 | 45:3 | 41:3 | 46:3 | 43:3 | 45:3 | 45:3 | 42:3 | 51:3 | 45:3 | 50:3')
  };
  // between the verses: big soft chords where all four voices slide by half steps (D, B flat minor, F sharp, D minor, B flat, E flat, A)
  var B = {
    song: null, high: line('74:3 | 73:3 | 73:3 | 74:3 | 74:3 | 75:3 | 76:3 | 76:2 73:1'), s2: line('69:3 | 70:3 | 70:3 | 69:3 | 70:3 | 70:3 | 69:3 | 69:3'),
    a1: line('66:3 | 65:3 | 66:3 | 65:3 | 65:3 | 67:3 | 64:3 | 64:3'), a2: line('62:3 | 61:3 | 61:3 | 62:3 | 58:3 | 63:3 | 62:3 | 61:3'), low: line('50:3 | 46:3 | 42:3 | 50:3 | 46:3 | 51:3 | 45:3 | 45:3')
  };
  // she won: E flat opens, G minor, D, the A that waits, and home
  var WON = {
    song: line('66:1 67:1 69:1 | 70:1 74:2 | 70:2 67:1 | 69:3 | 67:1 64:2 | 74:3 | 74:3 | 74:3 | 74:3'), high: line('74:3 | 75:1 79:2 | 79:2 74:1 | 74:2 78:1 | 74:1 73:2 | 76:1.5 78:4.5 | - | 78:3 | 78:3'),
    s2: line('62:3 | 67:3 | 64:2 62:1 | 66:3 | 62:1 61:2 | 67:1 66:5 | - | 66:3 | 66:3'), a1: line('57:3 | 63:3 | 62:2 58:1 | 62:3 | 57:3 | 62:3 | 62:3 | 62:3 | 62:3'), a2: line('54:3 | 58:3 | 55:3 | 57:3 | 55:3 | 57:3 | 57:3 | 57:3 | 57:3'), low: line('42:3 | 51:3 | 43:3 | 45:3 | 45:3 | 50:3 | 50:3 | 50:3 | 50:3')
  };
  // she closed her arms: one woman, the first line and the last line
  var LOST = { song: line('69:2 70:1 | 69:2 66:1 | 67:2 64:1 | 66:3 | 66:1 67:1 69:1 | 70:2 67:1 | 66:1 64:2 | 62:3 | 62:3') };
  // the same tune upside down, for when her eyes are open
  var DOWN = []; A.song.slice(0, 48).forEach(function (e) { DOWN.push(e ? { m: 138 - e.m, n: e.n } : null); });

  /* ------------------------------------------------------------ the singers
     need: how much has to be going on before they join. size: 1 is a woman, smaller is a bigger body. */
  var PART = {
    solo: { line: 'song', people: 1, pan: 0.05, size: 1.0, need: 0, loud: 0.95, off: 3 },
    a1a: { line: 'a1', people: 2, pan: -0.32, size: 0.975, need: 0.02, loud: 0.6, off: 1 },
    s2a: { line: 's2', people: 2, pan: 0.36, size: 1.02, need: 0.06, loud: 0.6, off: 3 },
    a2a: { line: 'a2', people: 2, pan: 0.62, size: 0.95, need: 0.1, loud: 0.62, off: 2 },
    s1a: { line: 'high', people: 2, pan: -0.55, size: 1.045, need: 0.2, loud: 0.55, off: 0 },
    a1b: { line: 'a1', people: 2, pan: 0.18, size: 0.95, need: 0.27, loud: 0.62, off: 3 },
    s2b: { line: 's2', people: 2, pan: -0.72, size: 0.995, need: 0.33, loud: 0.62, off: 1 },
    a2b: { line: 'a2', people: 2, pan: -0.14, size: 0.93, need: 0.4, loud: 0.66, off: 0 },
    s1b: { line: 'high', people: 2, pan: 0.75, size: 1.06, need: 0.72, loud: 0.58, off: 2 },
    la: { line: 'low', people: 2, pan: -0.24, size: 0.84, need: 0.38, loud: 0.72, off: 1, deep: true },
    lb: { line: 'low', people: 2, pan: 0.28, size: 0.78, need: 0.8, loud: 0.7, off: 3, deep: true }
  }, NAMES = Object.keys(PART);
  // where everyone lands when her eyes open: two tritones a half step apart, stacked up
  var CLUSTER = { solo: 80, s1a: 81, s1b: 82, s2a: 75, s2b: 74, a1a: 69, a1b: 68, a2a: 63, a2b: 62, la: 50, lb: 38 };

  /* --------------------------------------------- sounds made once, kept as samples
     Written at 24000 a second, which is plenty for things that are far away. */
  var R = 24000, baked = {}, grain = { say: [], hiss: [] };
  function blank(sec) { return new Float32Array(Math.floor(R * sec)); }
  function add(to, from, at, loud, wrap, speed) {
    speed = speed || 1; var n = Math.floor(from.length / speed) - 1, i = Math.floor(at * R), k, p, j;
    for (k = 0; k < n; k++, i++) { if (i >= to.length) { if (!wrap) return; i -= to.length; } p = k * speed; j = p | 0; to[i] += (from[j] + (from[j + 1] - from[j]) * (p - j)) * loud; }
  }
  function level(b, top) { var m = 0, i; for (i = 0; i < b.length; i++) m = Math.max(m, Math.abs(b[i])); if (m > 0) for (i = 0; i < b.length; i++) b[i] *= top / m; return b; }
  function ends(b, a, z) { var i, n = Math.floor(a * R), e = Math.floor(z * R); for (i = 0; i < n; i++) b[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / n); for (i = 0; i < e; i++) b[b.length - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / e); return b; }
  // a filter that can move. type: 0 low, 1 band, 2 high. freq is a number or a function of time
  function sift(b, type, freq, q) {
    var c1 = 0, c2 = 0, k = 1 / q, a1 = 0, a2 = 0, a3 = 0, moving = typeof freq === 'function', i;
    for (i = 0; i < b.length; i++) {
      if (i === 0 || (moving && i % 24 === 0)) { var g = Math.tan(Math.PI * Math.min(R * 0.45, moving ? freq(i / R) : freq) / R); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
      var x = b[i], v3 = x - c2, v1 = a1 * c1 + a2 * v3, v2 = c2 + a2 * c1 + a3 * v3; c1 = 2 * v1 - c1; c2 = 2 * v2 - c2; b[i] = type === 0 ? v2 : type === 1 ? v1 * k : x - k * v1 - v2;
    } return b;
  }
  function carve(b, env) { var n = b.length, was = env(0), i, j, e, d; for (i = 0; i < n; i += 6) { e = env((i + 6) / R); d = (e - was) / 6; for (j = 0; j < 6 && i + j < n; j++) b[i + j] *= was + d * j; was = e; } return b; }       // give a sound its shape over time
  function noise(sec, env) { var b = blank(sec), i; for (i = 0; i < b.length; i++) b[i] = rnd() * 2 - 1; return env ? carve(b, env) : b; }
  function tone(sec, freq, env) { var b = blank(sec), p = 0, i, d = 0; for (i = 0; i < b.length; i++) { if (i % 6 === 0) d = 6.28318 * freq(i / R) / R; p += d; b[i] = Math.sin(p); } return carve(b, env); }
  function gone(tau, soft) { return function (t) { return Math.exp(-t / tau) * (soft ? 1 - Math.exp(-t / soft) : 1); }; }
  function fall(from, to, tau) { return function (t) { return to + (from - to) * Math.exp(-t / tau); }; }
  function sum(b, list) { list.forEach(function (p) { add(b, p[0], p[2] || 0, p[1]); }); return b; }
  // one small mouth, for people far away. air: 0 sings, 1 only whispers
  function person(sec, pitch, vow, size, air, env) {
    var src = blank(sec), out = blank(sec), p = rnd(), was = 0, f = 0, i, n, m = mouth(vow, 0.8, size, 0, { f: [], q: [], g: [] });
    for (i = 0; i < src.length; i++) {
      if (i % 12 === 0) f = pitch(i / R); p += f / R; if (p >= 1) p -= 1; var g = p < 0.42 ? 0.5 - 0.5 * Math.cos(7.48 * p) : p < 0.6 ? Math.cos(8.727 * (p - 0.42)) : 0;
      src[i] = ((g - was) * 2600 / f * (1 - air) + (rnd() - 0.5) * (0.06 + air)); was = g;
    }
    carve(src, env); for (n = 0; n < 3; n++) { var b = sift(src.slice(), 1, m.f[n], Math.max(2.5, m.q[n] * 0.6)), v = [1, 0.7, 0.3][n] * (n % 2 ? -1 : 1); for (i = 0; i < b.length; i++) out[i] += b[i] * v; }
    return out;
  }
  function bump(sec, a, z) { return function (t) { return t < a ? 0.5 - 0.5 * Math.cos(Math.PI * t / a) : t > sec - z ? 0.5 - 0.5 * Math.cos(Math.PI * clamp((sec - t) / z, 0, 1)) : 1; }; }
  function talk(air) { var sec = some(0.1, 0.24), f = rnd() < 0.5 ? some(105, 170) : some(180, 290), end = some(0.75, 1.15); return person(sec, function (t) { return f * mix(1, end, t / sec); }, some(-0.2, 2), some(0.86, 1.12), air, bump(sec, 0.02, sec * 0.5)); }

  function shots(kind) {                               // machine guns, far off: soft dry taps, in uneven bursts
    var gap = [0.055, 0.041, 0.027, 0.021][kind], tau = [0.007, 0.008, 0.011, 0.016][kind], body = [1250, 1000, 720, 380][kind], out = blank(3.4 + kind * 0.31), kit = [], i, t = 0, stop = 0;
    for (i = 0; i < 7; i++) { var g = sift(noise(0.07, gone(tau * some(0.85, 1.2), 0.0007)), 1, body * some(0.85, 1.2), 0.8), th = tone(0.07, fall(body * 0.42, body * 0.16, 0.012), gone(tau * 1.5, 0.001)); kit.push(sum(g, [[th, 0.55 + kind * 0.12]])); }
    var long = out.length / R; while (t < long - 0.06) { if (t > stop) { t += some(0.05, 0.3); stop = t + some(0.3, 1.3); } add(out, kit[Math.floor(rnd() * 7)], t, some(0.55, 1), true); t += gap * some(0.9, 1.1); }
    return level(sift(out, 0, 3200, 0.6), 0.8);
  }
  function crowd(from, secs, each, voice) { var out = blank(secs), n = Math.floor(secs * each), i; for (i = 0; i < n; i++) add(out, from[Math.floor(rnd() * from.length)], rnd() * (secs - 0.01), some(0.25, 1) * voice, true, some(0.82, 1.22)); return out; }
  function boom(size) {
    var b = blank(1.9); sum(b, [
      [sift(noise(1.9, gone(0.26 * size, 0.004)), 0, fall(1500, 130, 0.13 * size), 0.7), 1.5],
      [sift(noise(0.6, gone(0.075, 0.003)), 1, 430, 0.9), 1.1],                              // the part a phone can play
      [tone(1.4, fall(118, 36, 0.09 * size), gone(0.24 * size, 0.004)), 0.95],
      [sift(noise(1.9, function (t) { return Math.exp(-t / 0.5) * (1 - Math.exp(-t / 0.12)); }), 0, 210, 0.8), 1.3]]);
    for (var i = 0; i < 9; i++) add(b, sift(noise(0.05, gone(0.008, 0.001)), 1, some(500, 1500), 1.4), 0.15 + rnd() * 0.7, some(0.05, 0.16));
    return level(ends(b, 0.001, 0.3), 0.9);
  }

  var BAKE = {
    say1: function () { for (var i = 0; i < 26; i++) grain.say.push(talk(0)); }, say2: function () { for (var i = 0; i < 26; i++) grain.say.push(talk(0.06)); },
    hiss1: function () { for (var i = 0; i < 26; i++) grain.hiss.push(talk(1)); },
    drift: function () { var b = blank(9), v = 0, w = 0, i, from = 0, to = 0, n = R / 40; for (i = 0; i < b.length; i++) { if (i % n === 0) { v += (some(-1, 1) - v * 0.05) * 0.4; w = some(-0.35, 0.35); from = to; to = i > b.length - n * 41 ? to * 0.9 : clamp(v * 0.55 + w, -2, 2); } b[i] = mix(from, to, 0.5 - 0.5 * Math.cos(Math.PI * (i % n) / n)); } return b; },
    white: function () { return noise(4); },
    boom0: function () { return boom(0.8); }, boom1: function () { return boom(1); }, boom2: function () { return boom(1.25); },
    drum: function () { var b = blank(1.7); return level(ends(sum(b, [[tone(1.7, fall(96, 64, 0.05), gone(0.34, 0.003)), 1], [tone(0.6, fall(168, 131, 0.04), gone(0.12, 0.002)), 0.4], [tone(0.5, fall(251, 226, 0.03), gone(0.08, 0.002)), 0.26], [sift(noise(0.3, gone(0.022, 0.001)), 0, 900, 0.7), 0.7]]), 0.001, 0.3), 0.9); },
    drop: function () {                                // the floor going away. bent on purpose, so a phone can hear it too
      var b = tone(3.6, fall(128, 27, 0.62), function (t) { return 1 - Math.exp(-t / 0.006); }), i; for (i = 0; i < b.length; i++) { var t = i / R; b[i] = Math.tanh(b[i] * mix(4, 1.2, Math.min(1, t / 2))) * Math.exp(-Math.pow(t / 1.9, 1.6)); }
      sift(b, 0, fall(900, 110, 0.7), 0.7); sum(b, [[sift(noise(1.4, gone(0.2, 0.002)), 0, fall(1700, 160, 0.12), 0.7), 0.8]]); return level(ends(b, 0.002, 0.5), 0.95);
    },
    cloth: function () { var b = sift(noise(0.8, function (t) { return Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.8)), 1.5) * (0.62 + 0.38 * Math.sin(6.283 * (22 * t - 9 * t * t))); }), 1, function (t) { return 420 + 1000 * Math.sin(Math.PI * Math.min(1, t / 0.7)); }, 0.9); return level(ends(sum(b, [[sift(noise(0.8, function (t) { return Math.pow(t / 0.8, 2); }), 0, 260, 0.8), 1.6]]), 0.05, 0.08), 0.8); },
    palm: function () {                                // the hand arriving: huge, slow and soft
      var b = blank(2.6); return level(ends(sum(b, [[tone(2.4, fall(74, 41, 0.16), gone(0.5, 0.016)), 1], [tone(1, fall(210, 128, 0.07), gone(0.16, 0.014)), 0.45], [sift(noise(1, gone(0.13, 0.012)), 1, 330, 0.8), 0.95],
        [sift(noise(1.6, function (t) { return Math.exp(-t / 0.36) * (1 - Math.exp(-t / 0.07)) * (0.7 + 0.3 * Math.sin(6.283 * (15 * t - 4 * t * t))); }), 1, fall(980, 380, 0.3), 0.8), 0.6]]), 0.004, 0.5), 0.9);
    },
    stone: function () {
      var b = blank(1.7), i; for (i = 0; i < 26; i++) { var t = i < 9 ? rnd() * 0.12 : 0.1 + Math.pow(rnd(), 1.5) * 1.2, k = i < 9 ? 1 : some(0.12, 0.45), f = some(520, 1500), g = gone(some(0.008, 0.026), 0.0006); [1, 1.57, 2.31].forEach(function (p, n) { add(b, tone(0.12, function () { return f * p; }, g), t, k * 0.34 / (n + 1)); }); add(b, sift(noise(0.06, gone(0.01, 0.0006)), 1, f * 1.2, 1), t, k * 0.8); }
      return level(ends(sift(sum(b, [[sift(noise(1, gone(0.16, 0.003)), 0, 320, 0.8), 1.7], [tone(0.6, fall(120, 62, 0.06), gone(0.12, 0.003)), 0.7]]), 0, 3000, 0.6), 0.0008, 0.3), 0.85);
    },
    fall: function () {                                // something as tall as a house gives up: a breath, then the ground
      var b = blank(3), i; for (i = 0; i < 3; i++) add(b, person(1.15, (function (f) { return function (t) { return f * mix(1, 0.52, Math.pow(t / 1.15, 1.4)); }; })([118, 87, 79][i]), 1.1, 0.72, 0.12, bump(1.15, 0.2, 0.6)), i * 0.05, 0.42);
      return level(ends(sum(b, [[tone(1.8, fall(92, 33, 0.11), gone(0.42, 0.007)), 1, 0.92], [sift(noise(2, gone(0.34, 0.006)), 0, fall(900, 150, 0.14), 0.7), 1.3, 0.92], [sift(noise(0.7, gone(0.09, 0.004)), 1, 380, 0.9), 0.9, 0.92]]), 0.01, 0.4), 0.9);
    },
    horn: function () {                                // they all call at once, from far away. half horn, half people
      var b = blank(3.4), i; for (i = 0; i < 8; i++) (function (i) {
        var late = rnd() * 0.12, base = [146.8, 146.8, 73.4, 220, 146.8, 73.4, 220, 293.7][i] * some(0.993, 1.007), w = some(4.4, 5.6), air = i < 5 ? 0.02 : 0.05;
        add(b, person(3.2, function (t) { return base * mix(0.93, 1, 1 - Math.exp(-t / 0.09)) * (t > 1 ? mix(1, 1.498, 1 - Math.exp(-(t - 1) / 0.05)) : 1) * (1 + 0.006 * Math.sin(6.283 * w * t) * Math.min(1, t)); }, i < 5 ? 0.9 : 1.6, i < 5 ? 0.74 : 0.9, air, function (t) { return bump(3.2, 0.16, 1.1)(t) * (t > 0.92 && t < 1.05 ? 0.7 : 1); }), late, 0.5);
      })(i);
      return level(sift(b, 0, 1900, 0.6), 0.85);
    },
    jam: function () { var b = blank(0.4); [[0, 1], [0.075, 0.7], [0.1, 0.45]].forEach(function (h) { [410, 1130, 1790, 2370].forEach(function (f, n) { add(b, tone(0.12, function () { return f; }, gone([0.02, 0.014, 0.011, 0.007][n], 0.0007)), h[0], h[1] * [0.8, 0.5, 0.35, 0.2][n]); }); add(b, sift(noise(0.05, gone(0.006, 0.0007)), 1, 1300, 0.9), h[0], h[1] * 0.8); }); return level(ends(b, 0.0005, 0.1), 0.8); },
    gulp: function () { var b = tone(0.24, function (t) { return 440 * (1 + 0.5 * Math.exp(-t / 0.018)); }, function (t) { return Math.exp(-t / 0.05) * (1 - Math.exp(-t / 0.006)); }); return level(ends(sum(b, [[tone(0.24, function (t) { return 880 * (1 + 0.5 * Math.exp(-t / 0.018)); }, gone(0.024, 0.005)), 0.22], [sift(noise(0.12, gone(0.022, 0.006)), 1, 900, 1), 0.4]]), 0.002, 0.06), 0.8); },
    ready: function () { return level(sift(noise(0.34, function (t) { return t < 0.3 ? Math.pow(t / 0.3, 2.4) : Math.exp(-(t - 0.3) / 0.008); }), 1, function (t) { return 420 + 900 * t / 0.3; }, 1.6), 0.7); },
    sip: function () { var b = blank(0.5), i; for (i = 0; i < 3; i++) add(b, person(0.42, function () { return 100; }, some(0.9, 1.9), some(1, 1.12), 1, function (t) { return Math.pow(t / 0.42, 1.3) * bump(0.42, 0.03, 0.05)(t); }), rnd() * 0.06, 0.6); return level(b, 0.7); },
    gulpair: function () { var b = blank(0.12), n = noise(0.12, function (t) { return Math.pow(t / 0.12, 1.5); }); return level(ends(sum(b, [[sift(n.slice(), 1, 950, 1.2), 1], [sift(n, 1, 1900, 2), 0.35]]), 0.01, 0.006), 0.7); },
    inward: function () { var b = blank(1.9); for (var i = 0; i < 4; i++) add(b, person(1.7, function () { return 100; }, 1.7, [0.6, 0.7, 0.8, 0.95][i], 1, function (t) { return Math.pow(Math.sin(Math.PI * Math.pow(t / 1.7, 0.75)), 1.3); }), i * 0.04, 0.6); return level(sum(b, [[sift(noise(1.8, function (t) { return Math.pow(Math.sin(Math.PI * t / 1.8), 2); }), 1, function (t) { return 240 + 420 * t; }, 0.9), 0.5]]), 0.8); },
    release: function () { var b = blank(1.9), i; for (i = 0; i < 5; i++) add(b, person(1.4, (function (f) { return function (t) { return f * mix(1, 0.55, t / 1.4); }; })([220, 233, 294, 311, 440][i]), 1.9, [0.7, 0.8, 0.9, 1, 1.05][i], 0.55, function (t) { return Math.exp(-t / 0.4) * (1 - Math.exp(-t / 0.03)); }), i * 0.012, 0.5); return level(ends(sum(b, [[tone(1.2, fall(190, 44, 0.12), gone(0.26, 0.008)), 0.9], [sift(noise(1.6, gone(0.32, 0.03)), 1, fall(1300, 200, 0.3), 0.8), 1.1]]), 0.004, 0.3), 0.9); },
    burst: function () {
      var b = blank(4.6), i; sum(b, [[tone(3, fall(104, 26, 0.24), gone(0.7, 0.006)), 1], [sift(noise(4, gone(0.62, 0.006)), 0, fall(1700, 120, 0.3), 0.7), 1.7], [sift(noise(1, gone(0.16, 0.004)), 1, 390, 0.8), 1.3], [sift(noise(4.4, function (t) { return Math.exp(-t / 1.2) * (1 - Math.exp(-t / 0.3)); }), 0, 170, 0.8), 1.6]]);
      for (i = 0; i < 90; i++) add(b, grain.hiss[Math.floor(rnd() * grain.hiss.length)], 0.15 + Math.pow(rnd(), 1.6) * 3.4, 0.5 * Math.exp(-i / 60), false, some(0.8, 1.3));      // everyone she had gathered, let go
      for (i = 0; i < 12; i++) (function (f) { add(b, person(1.6, function (t) { return f * mix(1, 0.6, t / 1.6); }, 1.8, some(0.9, 1.1), 0.3, bump(1.6, 0.25, 1.2)), 0.12 + rnd() * 0.5, 0.09); })(hz([62, 65, 69, 70, 74, 77][i % 6]) * some(0.99, 1.01));
      return level(ends(b, 0.001, 0.8), 0.95);
    },
    // her hand touching the ground, sung: a felt mallet and three women on one soft note (D). played faster to climb the scale
    touch: function () { var b = blank(1.5), f = hz(62), i; for (i = 0; i < 3; i++) add(b, person(1.35, (function (k) { return function (t) { return f * k * (1 - 0.03 * Math.exp(-t / 0.03)) * (1 + 0.004 * Math.sin(33 * t) * Math.min(1, t * 2)); }; })([0.996, 1, 1.005][i]), 0.75, [0.95, 1, 1.05][i], 0.05, function (t) { return (1 - Math.exp(-t / 0.012)) * Math.exp(-t / 0.36) * bump(1.35, 0.004, 0.3)(t); }), i * 0.008, 0.5); return level(ends(sum(b, [[tone(1.2, function () { return f; }, gone(0.26, 0.006)), 0.85], [tone(0.6, function () { return f * 2; }, gone(0.12, 0.004)), 0.3], [tone(0.3, function () { return f * 3.98; }, gone(0.045, 0.002)), 0.12]]), 0.002, 0.2), 0.85); },
    halo: function () { var b = blank(2.2); [74, 78, 81, 86].forEach(function (m, i) { add(b, person(1.9, function (t) { return hz(m) * (1 + 0.005 * Math.sin(34 * t + i)); }, 1.7, 1.05, 0.12, function (t) { return (1 - Math.exp(-t / 0.05)) * Math.exp(-t / 0.55) * bump(1.9, 0.02, 0.5)(t); }), i * 0.035, 0.4); }); return level(b, 0.7); },
    // the sun comes back and she has it: five women lift into a D chord as if they were smiling
    caught: function () { var b = blank(3); [62, 66, 69, 74, 76].forEach(function (m, i) { add(b, person(2.6, function (t) { return hz(m) * (1 - 0.16 * Math.exp(-t / 0.11)) * (1 + 0.006 * Math.sin(33 * t + i * 2) * Math.min(1, t)); }, 1.8, some(0.96, 1.05), 0.09, function (t) { return (1 - Math.exp(-t / 0.07)) * Math.exp(-t / 0.95) * bump(2.6, 0.03, 0.8)(t); }), i * 0.075, 0.42); }); return level(ends(sum(b, [[tone(1.2, fall(110, 73.4, 0.08), gone(0.35, 0.02)), 0.3], [tone(1, function () { return 146.8; }, gone(0.3, 0.02)), 0.18], [sift(noise(0.7, function (t) { return Math.pow(Math.sin(Math.PI * t / 0.7), 2); }), 1, 900, 0.8), 0.25]]), 0.004, 0.4), 0.85); },
    // nobody caught it and it lands on her: the ground, and all of them flinch
    hurt: function () { var b = blank(3); [74, 73, 68, 67, 62].forEach(function (m, i) { add(b, person(1.9, function (t) { return hz(m) * mix(1, 0.72, Math.pow(Math.min(1, t / 1.5), 1.5)); }, 1.3, some(0.92, 1.04), 0.16, function (t) { return (1 - Math.exp(-t / 0.018)) * Math.exp(-t / 0.55) * bump(1.9, 0.01, 0.7)(t); }), 0.05 + i * 0.012, 0.95); }); return level(ends(sum(b, [[tone(2, fall(98, 31, 0.16), gone(0.5, 0.005)), 1.2], [sift(noise(1.6, gone(0.24, 0.004)), 0, fall(1200, 130, 0.16), 0.7), 1.3], [sift(noise(0.6, gone(0.08, 0.003)), 1, 360, 0.9), 0.9]]), 0.002, 0.4), 0.92); },
    // her arms are getting too full. felt more than heard: a low hum that swells and trembles, high enough to live in a small speaker too
    full1: function () { return stomach([50, 57], 0, 5); }, full2: function () { return stomach([50, 51, 44], 0.8, 8); },
    womb: function () { var b = blank(2.1); [[0, 1], [0.26, 0.7]].forEach(function (h) { add(b, tone(0.9, fall(84, 52, 0.05), gone(0.16, 0.012)), h[0], h[1], true); add(b, tone(0.6, fall(236, 156, 0.05), gone(0.1, 0.01)), h[0], h[1] * 0.42, true); add(b, sift(noise(0.3, gone(0.05, 0.008)), 1, 300, 1), h[0], h[1] * 0.35, true); }); return level(b, 0.85); },
    sigh: function () { var b = blank(2); for (var i = 0; i < 3; i++) add(b, person(1.8, function (t) { return 260 * mix(1, 0.7, t / 1.8); }, 1.4, [0.8, 0.95, 1.02][i], i ? 1 : 0.75, function (t) { return (1 - Math.exp(-t / 0.12)) * Math.exp(-t / 0.5) * bump(1.8, 0.05, 0.7)(t); }), i * 0.05, 0.6); return level(sift(b, 0, 2600, 0.6), 0.7); },
    whirr: function () { var b = blank(2.2), i; for (i = 0; i < 6; i++) (function (top, late) { var m = tone(1.9 - late, function (t) { return top * (1 - Math.exp(-t / 0.5)); }, function (t) { return bump(1.9 - late, 0.2, 0.8)(t); }), n = noise(1.9 - late), k; for (k = 0; k < m.length; k++) n[k] *= 0.5 + 0.5 * m[k]; add(b, sift(n, 1, function (t) { return 240 + 520 * (1 - Math.exp(-t / 0.6)); }, 1.6), late, 0.3); add(b, sift(noise(0.05, gone(0.006, 0.0007)), 1, 1200, 1.2), late, 0.5); })(some(22, 40), i * 0.09); return level(b, 0.6); },
    // the dead stand up: a low breath that turns into voices on its way up
    rise: function () { var b = blank(1.7), i; for (i = 0; i < 9; i++) add(b, person(1.4, (function (f, q) { return function (t) { return f * mix(1, q, 1 - Math.exp(-t / 0.5)); }; })([98, 104, 147, 155, 208, 220, 73, 294, 311][i], some(1.3, 1.6)), mix(0, 1.9, i / 8), some(0.76, 1), 0.3, function (t) { return Math.pow(Math.sin(Math.PI * Math.pow(t / 1.4, 0.8)), 1.4); }), rnd() * 0.14, 0.4); for (i = 0; i < 24; i++) add(b, grain.hiss[Math.floor(rnd() * 26)], rnd() * 1.1, 0.14); return level(b, 0.8); },
    take: function () { var b = blank(0.55); add(b, person(0.42, function (t) { return 392 * mix(1, 0.75, t / 0.42); }, 0.3, 1, 0.3, bump(0.42, 0.04, 0.32)), 0, 0.7); add(b, person(0.3, function () { return 100; }, 1.2, 1, 1, bump(0.3, 0.03, 0.2)), 0.02, 0.4); return level(b, 0.7); },
    clang: function () { var b = blank(1.5), f = 1174.7; [[0.5, 0.35, 0.3], [1, 1, 0.34], [1.19, 0.4, 0.2], [1.505, 0.5, 0.2], [2.0, 0.42, 0.13], [2.51, 0.2, 0.07], [3.01, 0.12, 0.05]].forEach(function (p) { add(b, tone(1.4, function () { return f * p[0]; }, gone(p[2], 0.0008)), 0, p[1]); }); return level(ends(sum(b, [[sift(noise(0.05, gone(0.005, 0.0006)), 1, 1900, 0.8), 0.8], [tone(0.2, fall(300, 170, 0.02), gone(0.05, 0.002)), 0.7]]), 0.0008, 0.3), 0.8); },
    nuke: function () { var b = blank(1.5); return level(ends(sum(b, [[tone(0.9, fall(150, 46, 0.07), gone(0.2, 0.005)), 1.2], [sift(noise(0.8, gone(0.1, 0.004)), 0, fall(1300, 220, 0.09), 0.7), 1.3], [tone(1.2, function (t) { return 820 - 470 * Math.pow(t / 1.2, 1.4); }, function (t) { return 0.1 * Math.pow(Math.sin(Math.PI * t / 1.2), 1.2); }), 1], [sift(noise(1.2, function (t) { return 0.5 * Math.pow(t / 1.2, 2); }), 1, function (t) { return 900 - 450 * t; }, 2), 0.7]]), 0.002, 0.12), 0.9); },
    crack: function () { var b = blank(0.5), i; for (i = 0; i < 5; i++) { var f = some(620, 1500), t = i ? 0.02 + rnd() * 0.16 : 0, k = i ? 0.4 : 1; [1, 1.57, 2.2].forEach(function (p, n) { add(b, tone(0.1, function () { return f * p; }, gone(0.014 / (1 + n * 0.5), 0.0006)), t, k * 0.35 / (n + 1)); }); add(b, sift(noise(0.05, gone(0.008, 0.0006)), 1, f, 1), t, k * 0.8); } return level(ends(sift(b, 0, 3200, 0.6), 0.0008, 0.1), 0.8); },
    thought: function () { var b = blank(1.3), i; for (i = 0; i < 6; i++) { var g = grain.hiss[Math.floor(rnd() * 26)], t = i * 0.17 + rnd() * 0.04; for (var k = 0; k < 4; k++) add(b, g, t + rnd() * 0.03, some(0.2, 0.4), false, some(0.9, 1.1)); } return level(sift(b, 0, 2400, 0.6), 0.6); },
    // the floor under the danger: many low mouths on D and A, humming without ever breathing
    drone: function () { var b = blank(6.4), i; [[38, 0.8], [38.07, 0.75], [50.03, 0.8], [49.96, 0.6], [57.02, 0.5]].forEach(function (v, i) { add(b, person(6.35, function (t) { return hz(v[0] + 0.05 * Math.sin(t * (0.9 + i * 0.31) + i)); }, 0.6 + 0.15 * i, 0.74 + 0.05 * i, 0.03, function (t) { return 0.8 + 0.2 * Math.sin(t * (1.1 + i * 0.4) + i * 2); }), 0, v[1]); }); return level(seam(b, 0.9), 0.8); },
    rumble: function () { var b = sift(noise(3.2), 0, 420, 0.7), c = sift(noise(3.2), 1, 95, 0.9), i, t; for (i = 0; i < b.length; i++) { t = i / b.length * 6.28318; b[i] = b[i] * (0.55 + 0.3 * Math.sin(t * 19 + Math.sin(t * 3)) + 0.15 * Math.sin(t * 31)) + c[i] * 1.6; } var m = crowd(grain.say, 3.2, 26, 0.22); sum(b, [[m, 1]]); return level(seam(b, 0.2), 0.85); },
    gun0: function () { return shots(0); }, gun1: function () { return shots(1); }, gun2: function () { return shots(2); }, gun3: function () { return shots(3); },
    crowd1: function () { return level(sift(crowd(grain.say, 7.3, 85, 1), 0, 1900, 0.6), 0.8); }, crowd2: function () { return level(sift(crowd(grain.say, 6.1, 85, 1), 0, 1900, 0.6), 0.8); },
    whisper: function () { return level(sift(crowd(grain.hiss, 5.3, 60, 1), 0, 3400, 0.6), 0.8); }
  }, TODO = Object.keys(BAKE), at = 0;
  function stomach(notes, dark, shake) { var b = blank(2.8); notes.forEach(function (m, i) { [0, 12].forEach(function (up) { add(b, person(2.6, function (t) { return hz(m + up) * mix(1, 1 - 0.056 * dark, Math.min(1, t / 1.6)); }, up ? -0.3 : 0.6, 0.8, 0.04, function (t) { return Math.pow(Math.sin(Math.PI * Math.pow(t / 2.6, 0.7)), 1.4) * (0.78 + 0.22 * Math.sin(6.283 * shake * t)); }), i * 0.04, up ? 0.75 : 0.5); }); }); return level(sum(b, [[tone(2.6, function (t) { return 55 - 6 * dark * t / 2.6; }, function (t) { return Math.pow(Math.sin(Math.PI * Math.pow(t / 2.6, 0.7)), 1.6); }), 0.8]]), 0.85); }
  function seam(b, sec) { var n = Math.floor(sec * R), out = b.subarray(0, b.length - n), i; for (i = 0; i < n; i++) { var k = i / n; out[i] = b[i] * Math.sqrt(k) + b[b.length - n + i] * Math.sqrt(1 - k); } return out; }
  function prepare() { if (at >= TODO.length) return false; var k = TODO[at++], b = BAKE[k](); if (b) baked[k] = b; return true; }

  /* ================================================================== the kit: everything tied to one audio context */
  function build(ctx) {
    var rate = ctx.sampleRate, live = 0, most = 0, bank = {}, waves = [], throats = [], shotsOn = [], T0 = ctx.currentTime;
    while (!baked.white) prepare();                    // the choir only needs the first few
    function N(kind) { live++; if (live > most) most = live; return ctx['create' + kind](); }
    function gain(v, to) { var g = N('Gain'); g.gain.value = v; if (to) g.connect(to); return g; }
    function filter(type, f, q, to) { var b = N('BiquadFilter'); b.type = type; b.frequency.value = f; b.Q.value = q; lazy(b.frequency); lazy(b.Q); if (to) b.connect(to); return b; }
    function pan(v, to) { if (!ctx.createStereoPanner) return gain(1, to); var p = N('StereoPanner'); p.pan.value = v; lazy(p.pan); p.connect(to); return p; }
    function sample(name) { if (bank[name]) return bank[name]; if (!baked[name]) return null; var b = ctx.createBuffer(1, baked[name].length, R); b.getChannelData(0).set(baked[name]); return bank[name] = b; }
    function loop(name, speed, to) { var s = N('BufferSource'); s.buffer = sample(name); s.loop = true; s.playbackRate.value = speed; lazy(s.playbackRate); if (to) s.connect(to); s.start(T0, rnd() * s.buffer.duration); return s; }
    function glide(p, v, t, tau) { p.setTargetAtTime(v, t, tau); }
    var kept = new WeakMap();                              // move a slow knob only when it really changes, so no list of changes ever grows long
    function knob(p, v, t, tau, step) { var was = kept.get(p); if (was !== undefined && Math.abs(v - was) <= (step || 0.03) * Math.max(Math.abs(was), 0.02)) return; kept.set(p, v); p.setTargetAtTime(v, t, tau); }

    /* ---- the way out: voices and battle, a very large room, and a soft ceiling */
    var out = N('Gain'), ceil = N('WaveShaper'), pre = gain(0.5, ceil), limit = N('DynamicsCompressor'), curve = new Float32Array(2049), i, c, t, k;
    for (i = 0; i < 2049; i++) { var x = (i / 1024 - 1) * 2, a = Math.abs(x); curve[i] = (x < 0 ? -1 : 1) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)); }
    ceil.curve = curve; limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 10; limit.attack.value = 0.004; limit.release.value = 0.22;
    out.gain.value = 1; limit.connect(pre); ceil.connect(out); out.connect(ctx.destination);
    var sung = gain(0.5, limit), sheen = filter('highshelf', 2400, 0, sung), dry = gain(0.62, sheen), wet = gain(0.95, sheen), blur = N('Convolver'), send = gain(1, blur); sheen.gain.value = 4;
    /* a stone room so large the end of it cannot be seen. a short burst of echoes to blur everything, then eight long
       delays that feed each other and lose their top first. the same idea as one long recording of a room, for a tenth of the work */
    var ir = ctx.createBuffer(2, Math.floor(rate * 0.3), rate), d, n;
    for (c = 0; c < 2; c++) { d = ir.getChannelData(c); n = d.length; for (i = 0; i < n; i++) { t = i / n; d[i] = t < 0.05 ? 0 : (rnd() * 2 - 1) * Math.min(1, (t - 0.05) * 6) * Math.pow(1 - t, 1.6); } for (i = 0; i < 8; i++) d[Math.floor(rate * (0.013 + rnd() * 0.06))] += some(-2, 2); }
    blur.buffer = ir; var split = N('ChannelSplitter'), join = N('ChannelMerger'), tail = gain(0.62, wet), all = gain(-0.25), early = gain(0.75, wet); var minus = [0, 1].map(function (k) { var g = gain(-1); g.connect(join, 0, k); return g; }); blur.connect(early); blur.connect(split); join.connect(tail);
    var soft = Math.exp(-6.2832 * 9000 / rate);        // each trip around the room loses a little of its top
    [0.0531, 0.0617, 0.0713, 0.0797, 0.0893, 0.0997, 0.1093, 0.1213].forEach(function (sec, i) {
      var D = N('Delay'), g = Math.pow(10, -3 * sec / 5.6), G; D.delayTime.value = sec; lazy(D.delayTime); split.connect(D, i % 2);
      if (ctx.createIIRFilter) { live++; G = ctx.createIIRFilter([g * (1 - soft)], [1, -soft]); D.connect(G); } else { G = gain(g); D.connect(filter('lowpass', 6500, -3, G)); } G.connect(D); G.connect(all); all.connect(D); var side = (i >> 1) % 2 ^ (i % 2); if (i % 4 < 2) G.connect(join, 0, side); else G.connect(minus[side]);
      if (i === 2 || i === 5) { var w = N('Oscillator'), wd = gain(0.0004, D.delayTime); w.frequency.value = i === 2 ? 0.11 : 0.17; w.connect(wd); w.start(T0); }
    });
    var hers = gain(0.68, limit);                       // what she does herself is never covered by the battle
    var field = gain(1), far = filter('lowpass', 2600, 0), battle = gain(0.5), squash = N('DynamicsCompressor'); field.connect(far); far.connect(battle); battle.connect(squash); squash.connect(gain(0.22, limit));        // squeezed first, then set well below the voices
    squash.threshold.value = -26; squash.knee.value = 10; squash.ratio.value = 5; squash.attack.value = 0.006; squash.release.value = 0.2; var echo = gain(0.16, send); far.connect(echo);

    /* ---- things every singer shares */
    for (i = 0; i < 5; i++) { var re = new Float32Array(48), im = new Float32Array(48); for (k = 1; k < 48; k++) { var am = Math.pow(k, -TILT) * (k < 2 ? 1 : some(0.78, 1.24)), ph = k * k * 0.21 + i * k; re[k] = am * Math.cos(ph); im[k] = am * Math.sin(ph); } waves.push(ctx.createPeriodicWave(re, im, { disableNormalization: true })); }
    var wobble = [0.71, 0.93, 1.13, 0.83].map(function (s) { return loop('drift', s); }), air = [loop('white', 1), loop('white', 0.93)], sway = [gain(0.42), gain(-0.42)]; wobble[0].connect(sway[0]); wobble[2].connect(sway[1]);
    var shaky = [gain(7), gain(-6)]; wobble[0].connect(shaky[0]); wobble[1].connect(shaky[1]); wobble[2].connect(shaky[1]); wobble[3].connect(shaky[0]);        // cents. grows when she is hurt
    var pulse = [5.05, 5.62, 4.86, 5.38, 5.87].map(function (f, k) { var o = N('Oscillator'); o.frequency.value = f; lazy(o.frequency); sway[k % 2].connect(o.frequency); o.start(T0); return o; });       // five hearts beating at their own speed. each singer's vibrato follows one of them
    var deep = gain(1, dry), deepSend = gain(1, send), growl = N('Oscillator'), rough = gain(0); growl.frequency.value = 33; rough.connect(deep.gain); growl.start(T0);
    var people = {}, count = 0; NAMES.forEach(function (p) { people[p] = []; for (var i = 0; i < PART[p].people; i++) people[p].push({ lag: p === 'solo' ? 0.004 : some(0, 0.055), off: p === 'solo' ? 0 : some(-6, 6), beat: p === 'solo' ? 0 : 1 + count++ % 4, deep: p === 'solo' ? 30 : some(17, 33) * (count % 9 > 4 ? -1 : 1), late: some(0.28, 0.75), wave: Math.floor(rnd() * 5), scoop: some(0.5, 1.5), a: Math.floor(rnd() * 2) }); });

    function lazy(p) { try { p.automationRate = 'k-rate'; } catch (e) { /* older phone */ } }         // 375 small steps a second is smooth enough, and far less work
    /* ---- one throat: one or two singers who share a mouth shape. made for one breath, then thrown away */
    function throat(part, t) {
      var P = PART[part], th = { part: part, born: t, dead: 1e9, v: 0, e: 0.4, note: 62, singers: [], nodes: 0, m: { f: [], q: [], g: [] }, first: true }, was = live, i;
      th.pan = pan(P.pan, P.deep ? deep : dry); th.out = gain(0, th.pan); th.pan.connect(P.deep ? deepSend : send); th.f = [];
      for (i = part === 'solo' ? 3 : 2; i >= 0; i--) { var b = filter(i ? 'peaking' : 'lowpass', 500 * (i + 1), 1, i === (part === 'solo' ? 3 : 2) ? th.out : th.f[0]); if (i) lazy(b.gain); th.f.unshift(b); }
      th.breath = gain(0, th.f[0]); if (part === 'solo') { th.puff = gain(0.5, th.breath); air[1].connect(th.puff); } else air[P.pan > 0 ? 1 : 0].connect(th.breath);
      people[part].forEach(function (who, k) {
        var s = { who: who, osc: N('Oscillator'), depth: gain(0), amp: gain(0, th.f[0]), f: 0, loud: 0 };
        s.osc.setPeriodicWave(waves[who.wave]); lazy(s.osc.frequency); lazy(s.osc.detune); s.osc.detune.value = who.off; pulse[who.beat].connect(s.depth); s.depth.connect(s.osc.detune); shaky[k % 2].connect(s.osc.detune); s.osc.connect(s.amp);
        if (th.puff) { s.pulse = gain(0.22, th.puff.gain); s.osc.connect(s.pulse); }         // breath comes in little puffs, in time with the voice, so the two melt together
        s.osc.start(t); th.singers.push(s);
      });
      th.nodes = live - was; throats.push(th); return th;
    }
    function shape(th, t, v, effort, tau, fresh) {     // move the mouth. the strength is evened out, so an ah is not simply louder than an oo
      var P = PART[th.part], f0 = hz(th.note), m = mouth(v, effort, P.size, f0, th.m), n, vol = 0.075 / Math.pow(Math.max(0.02, strength(m, f0)), 0.92);
      for (n = 0; n < th.f.length; n++) {
        var B = th.f[n], q = n ? m.q[n] / Math.pow(10, m.g[n] / 40) : 20 * Math.log(m.q[n]) / Math.LN10, G = m.g[n];
        if (fresh) { B.frequency.setValueAtTime(m.f[n], t); B.Q.setValueAtTime(q, t); if (n) B.gain.setValueAtTime(G, t); } else { B.frequency.cancelScheduledValues(t); B.Q.cancelScheduledValues(t); glide(B.frequency, m.f[n], t, tau); glide(B.Q, q, t, tau); if (n) { B.gain.cancelScheduledValues(t); glide(B.gain, G, t, tau); } }
      }
      if (fresh) th.out.gain.setValueAtTime(vol, t); else { th.out.gain.cancelScheduledValues(t); glide(th.out.gain, vol, t, tau); }
      th.v = v; th.e = effort;
    }
    // o: loud 0..1, v vowel, effort, slide (seconds to reach the note), from (half steps below to start at), vib, apart (half steps between the two singers), fast (seconds to swell), hold
    function sing(th, t, m, long, o) {
      var fresh = th.first, soft = o.fast || 0; th.first = false; var was = th.note; th.note = m; th.until = t + long;
      if (fresh) { shape(th, th.born, o.v - 0.7, o.effort * 0.7, 0, true); shape(th, t + 0.03, o.v, o.effort, soft || 0.16); }
      else { shape(th, Math.max(t - 0.03, th.born), o.v + (Math.abs(m - was) > 3 ? 0.25 : 0.08), o.effort, 0.09); if (long > 1.2) shape(th, t + long * 0.45, o.v - 0.16, o.effort * 0.94, 0.5); }
      var B = th.breath.gain, wind = (0.028 + 0.03 * (1 - o.effort)) * (th.part === 'solo' ? 2.4 : 1) * (1 + (1 - her) * 0.9) * o.loud; B.cancelScheduledValues(Math.max(th.born, t - 0.05));
      if (fresh) { B.setValueAtTime(0, th.born); glide(B, wind * 2.6, t, 0.03); glide(B, wind, t + 0.11, 0.12); } else { glide(B, wind * 1.5, t - 0.02, 0.03); glide(B, wind, t + 0.08, 0.1); } glide(B, 0, t + long + 1.4, 0.4);
      var n = th.singers.length; th.singers.forEach(function (s, k) {
        var who = s.who, at = t + who.lag + rnd() * 0.022, f = hz(m + (k ? o.apart || 0 : 0)), F = s.osc.frequency, G = s.amp.gain, D = s.depth.gain, loud = o.loud * some(0.88, 1.08) / Math.sqrt(n), tau = o.slide || some(0.042, 0.066), pre = Math.max(at - 0.055, th.born);
        if (fresh) { F.setValueAtTime(f * Math.pow(2, -(o.from || who.scoop) / 12), th.born); glide(F, f * 1.002, at, o.slide || some(0.05, 0.095)); glide(F, f, at + 0.26, 0.1); }
        else { F.cancelScheduledValues(pre); if (Math.abs(f - s.f) > 1) { glide(F, s.f * (f > s.f ? 0.996 : 1.003), pre, 0.02); glide(F, f * (f > s.f ? 1.005 : 0.997), at, tau); } glide(F, f, at + tau * 3, 0.07); }
        G.cancelScheduledValues(fresh ? th.born : pre);
        if (fresh) { G.setValueAtTime(0, th.born); glide(G, loud * 0.42, at, soft || some(0.05, 0.085)); glide(G, loud, at + (soft || 0.16), soft || some(0.2, 0.34)); }
        else { if (Math.abs(f - s.f) > 1) glide(G, s.loud * (soft ? 1 : 0.74), pre, 0.03); glide(G, loud, at + 0.02, soft || some(0.09, 0.16)); }
        if (long > 1.6 && !o.hold) glide(G, loud * some(0.68, 0.84), t + long * 0.62, long * 0.22);      // let the note go a little before it ends
        glide(G, 0, t + long + 0.9 + k * 0.1, 0.5);    // if nobody tells her what comes next she stops by herself
        var deepv = who.deep * (o.vib === undefined ? 1 : o.vib); D.cancelScheduledValues(fresh ? th.born : pre); glide(D, deepv * 0.12, Math.max(at, th.born), 0.05); if (long > 0.7) glide(D, deepv, at + who.late * (o.late || 1), 0.3);
        s.f = f; s.loud = loud;
      });
    }
    function hush(th, t, tau) {                        // the end of a breath. everyone lets go at a slightly different moment
      if (th.dead < 1e8) return; th.singers.forEach(function (s) { var at = Math.max(th.born, t + rnd() * Math.min(0.09, tau)); s.amp.gain.cancelScheduledValues(at); glide(s.amp.gain, 0, at, tau * some(0.85, 1.15)); });
      th.breath.gain.cancelScheduledValues(t); glide(th.breath.gain, th.singers[0].loud * 0.09, t, 0.04); glide(th.breath.gain, 0, t + tau * 0.7, tau * 0.7); th.dead = t + tau * 7.5 + 0.25; th.singers.forEach(function (s) { s.osc.stop(th.dead); }); if (voice[th.part] === th) voice[th.part] = null;
    }
    function bury(t) {
      for (var i = throats.length - 1; i >= 0; i--) { var th = throats[i]; if (t < th.dead + 0.05) continue; [th.pan, th.out, th.breath].concat(th.f, th.puff || []).forEach(function (n) { n.disconnect(); }); air[PART[th.part].pan > 0 ? 1 : 0].disconnect(th.puff || th.breath); th.singers.forEach(function (s, k) { shaky[k % 2].disconnect(s.osc.detune); s.osc.disconnect(); pulse[s.who.beat].disconnect(s.depth); s.depth.disconnect(); s.amp.disconnect(); if (s.pulse) s.pulse.disconnect(); }); live -= th.nodes; throats.splice(i, 1); }
      for (i = shotsOn.length - 1; i >= 0; i--) if (t > shotsOn[i].dead) { shotsOn[i].list.forEach(function (n) { n.disconnect(); }); live -= shotsOn[i].list.length; shotsOn.splice(i, 1); }
    }

    /* ---- one sample, once */
    var rooms = [gain(0.2, send), gain(0.5, send), gain(0.88, send)];
    function shot(name, o) {
      var b = sample(name); if (!b) return null; if (shotsOn.length > 12) bury(ctx.currentTime); if (shotsOn.length >= (o.must ? 20 : 13)) return null;
      var t = o.at || ctx.currentTime + 0.004, s = N('BufferSource'), g = gain(o.loud), p = pan(clamp(o.pan || 0, -0.85, 0.85), o.to || field), list = [s, g, p], last = g; s.buffer = b; s.playbackRate.value = o.speed || 1; s.connect(g);
      if (o.dull) { var f = filter('lowpass', o.dull, 0); g.connect(f); last = f; list.push(f); } last.connect(p); if (o.room) last.connect(rooms[o.room < 0.33 ? 0 : o.room < 0.7 ? 1 : 2]);
      s.start(t); shotsOn.push({ name: name, dead: t + b.duration / (o.speed || 1) + 0.1, list: list, g: g }); return g;
    }

    /* ---- long sounds: guns, crowd, whispers, the rolling sun, the low drone. each one only exists while it can be heard */
    var beds = {}, root0 = 38;
    function bed(name, sound, speed, side, to, o) { beds[name] = { on: null, idle: 0, sound: sound, speed: speed, side: side, to: to, o: o || {} }; }
    [0, 1, 2, 3].forEach(function (k) { bed('gun' + k, 'gun' + k, some(0.94, 1), -0.25, field, {}); }); bed('more0', 'gun0', 1.06, 0.3, field); bed('more1', 'gun1', 1.05, 0.3, field);
    bed('crowd1', 'crowd1', 1.03, -0.6, field, { cut: 1100 }); bed('crowd2', 'crowd2', 0.98, 0.6, field, { cut: 1100 }); bed('rumble', 'rumble', 0.8, 0, field); bed('womb', 'womb', 1, 0, hers); bed('whisper1', 'whisper', 0.9, -0.5, dry, { room: 0.35 }); bed('whisper2', 'whisper', 1.12, 0.5, dry, { room: 0.35 }); bed('drone', 'drone', 1, 0, dry, { room: 0.5 });
    function begin(B, name) {
      var was = live, t = ctx.currentTime, n = { g: gain(0), list: [], src: [] }; n.list.push(n.g); n.p = pan(B.side, B.to); n.list.push(n.p); var last = n.g; if (B.o.cut) { n.f = filter('lowpass', B.o.cut, 0); last.connect(n.f); last = n.f; n.list.push(n.f); } last.connect(n.p); if (B.o.room) { var r = gain(B.o.room, send); last.connect(r); n.list.push(r); }
      n.s = loop(B.sound, B.speed, n.g); n.src.push(n.s); if (name === 'drone') n.s.playbackRate.value = hz(root0) / hz(38);
      n.count = live - was; B.on = n;
    }
    function shut(B) { var n = B.on; n.src.forEach(function (o) { try { o.stop(); } catch (e) { /* already */ } o.disconnect(); }); n.list.forEach(function (x) { x.disconnect(); }); live -= n.count; B.on = null; }
    function keep(name, v, t, tau, step) {           // how loud a long sound should be now. gives back its nodes while it lives
      var B = beds[name]; if (B.sound && !baked[B.sound]) return null; if (v > 0.0015) { B.idle = 0; if (!B.on) begin(B, name); } if (!B.on) return null;
      if (v <= 0.0015) { v = 0; if (!B.idle) B.idle = t; else if (t - B.idle > 3) { shut(B); return null; } } knob(B.on.g.gain, v, t, tau, step); return B.on;
    }

    /* ================================================================ the conductor */
    var voice = {}, rest = {}, mode = 'calm', last = '', song = A, bar = 0, step = 0, pass = 0, next = T0 + 0.1, I = 0, open = 0, terror = 0, belly = 0, her = 1, zoom = 1, camx = 0, camy = 0, title = true, theirs = 0, danger = 0;
    var grow = 0.3, top = 0, eyes = 0, ended = -9, full = 0, vow = 0, effort = 0.35, chord = [62, 66, 69], gather = 0, wasOpen = false, swell = 0.5, checked = 0, began = 0;
    function per() { return mode === 'terror' ? 60 / 46 / 2 : mode === 'won' ? 60 / [56, 54, 52, 48, 43, 40, 40, 40, 40][Math.min(8, bar)] / 2 : mode === 'lost' ? 60 / (50 - bar * 1.6) / 2 : 60 / (59 + 21 * I) / 2; }
    function howMuch() { var x = Math.max(title ? 0.03 : 0.11, I, 0.78 * open); if (song === B) x = Math.max(x, title ? 0.12 : 0.21); return Math.min(x, Math.max(0, grow)); }
    function wants(p) {
      if (p === 'solo') return song === B ? 0 : I > 0.58 && open < 0.4 ? 0 : pass % 3 === 1 && bar < 8 && grow > 0.9 && !title ? 0 : 1;
      if (song === B && p === 's1a') return howMuch() > 0.1; if (p === 's1a' && pass % 3 === 1 && bar < 8 && grow > 0.9 && !title) return 1; return howMuch() + (voice[p] ? 0.07 : 0) >= PART[p].need ? 1 : 0;
    }
    function lineOf(p) { if (p === 's1a' && song === A && !wants('solo')) return A.song; return song[PART[p].line]; }
    function held(L, i) { for (var k = i; k >= 0 && k > i - 13; k--) if (L[k]) return k + L[k].n > i ? { m: L[k].m, n: k + L[k].n - i } : null; return null; }
    function manner(p, m, more) {                      // how they sing right now
      var o = { v: vow + (m > 72 && p !== 'solo' ? 0.25 : 0) + (PART[p].deep ? 0.35 : 0) + some(-0.12, 0.12), effort: effort, loud: PART[p].loud * (p === 'solo' ? 1 : 0.62 + 0.38 * howMuch()), vib: 1 - 0.85 * eyes }; for (var k in more) o[k] = more[k]; return o;
    }
    function play(p, t, half, more) {                  // the next note of a part, if there is one here
      var L = lineOf(p), i = bar * 6 + step; if (!L) { if (voice[p]) hush(voice[p], t, 0.3); return; } var e = L[i], th = voice[p];
      if (!th) { if (t < (rest[p] || 0) - 0.02) return; if (!e) { e = held(L, i); if (!e || e.n < 3) return; } th = voice[p] = throat(p, t); } if (!e) return;
      var m = e.m, long = e.n * half, o = manner(p, m, more);
      if (mode === 'calm' && I > 0.42 && /b$/.test(p) && rnd() < (I - 0.32) * 1.35) { o.apart = 1; }   // danger: two women in the same row stop agreeing, half a step apart
      sing(th, t, m, long, o);
      var lastBar = bar % 4 === PART[p].off && i % 6 + e.n >= 6; if (lastBar && mode === 'calm') { var end = t + long - half * 0.62; hush(th, Math.max(t + 0.2, end), 0.13); rest[p] = t + long; if (wants(p) && I < 0.8) sip(p, end + 0.12, p === 'solo' ? 0.07 : 0.022); }
    }
    function sip(p, t, loud) { shot('sip', { at: t, loud: loud * (1 + (1 - her)), pan: PART[p].pan, to: dry, room: 0.6, speed: some(0.94, 1.12) }); }
    function everyone(fn) { NAMES.forEach(function (p) { if (voice[p]) fn(voice[p], p); }); }
    function rootTo(m, t, tau) { root0 = m; if (beds.drone.on) knob(beds.drone.on.s.playbackRate, hz(m) / hz(38), t, tau, 0.001); }

    function beat(t) {
      var half = per(), i = bar * 6 + step; if (mode === 'terror') return dread(t, half); if (mode === 'quiet') return half;
      if (mode === 'won') { NAMES.forEach(function (p) { if (p === 'solo') { if (i === 34) voice.solo = throat('solo', t), sing(voice.solo, t, 81, half * 15, { loud: 0.42, v: 0.1, effort: 0.2 }); return; } if (bar < 9) play(p, t, half, { v: [1.2, 1.9, 1.8, 1.6, 1.2, 1.7, 0.8, 0.2, -0.6][bar] + some(-0.1, 0.1), effort: [0.6, 0.85, 0.8, 0.65, 0.5, 0.7, 0.45, 0.25, 0.1][bar], loud: PART[p].loud * [0.72, 1, 0.95, 0.85, 0.72, 1, 0.7, 0.42, 0.2][bar], hold: true }); }); var echoed = bar > 9 && A.song[i - 60]; if (echoed) { if (!voice.solo) voice.solo = throat('solo', t); sing(voice.solo, t, echoed.m, echoed.n * half, { v: 0, effort: 0.2, loud: 0.62 - (bar - 10) * 0.07 }); if (i === 78) hush(voice.solo, t + echoed.n * half, 0.5); } if (step === 0 && bar < 9) rootTo(WON.low[bar * 6].m - 12, t, 0.2); }
      else if (mode === 'lost') { play('solo', t, half, { v: bar < 4 ? 0.2 : bar < 7 ? 0 : -0.8, effort: 0.34 - bar * 0.03, loud: [0.95, 0.95, 0.9, 0.8, 0.72, 0.68, 0.56, 0.42, 0.2][Math.min(8, bar)] }); if ((bar === 3 || bar === 7) && step === 5 && voice.solo) { hush(voice.solo, t + (bar === 3 ? 0 : half), bar === 3 ? 0.2 : 1.2); if (bar === 3) sip('solo', t + 0.3, 0.09); } if (bar === 8) { mode = 'quiet'; if (voice.solo) hush(voice.solo, t, 1.4); } }
      else {
        NAMES.forEach(function (p) { if (wants(p)) play(p, t, half); else if (voice[p] && !voice[p].tired) { voice[p].tired = true; hush(voice[p], t + half * 1.5, 0.4); } });
        if (step === 0) { var r = song.low[bar * 6].m; rootTo(r > 45 ? r - 12 : r, t, 0.16); chord = ['s2', 'a1', 'a2'].map(function (k) { return song[k][bar * 6].m; }); }
        if (I > 0.55) moving(t, half); drums(t, half);
      }
      return half;
    }
    // danger: the altos start rocking by half steps, like someone who cannot sit still
    function moving(t, half) {
      if (step % 2 && I < 0.8) return; ['a2b', 'a1b', 's2b'].forEach(function (p, k) { var th = voice[p]; if (!th || th.dead < 1e8 || (k && I < 0.62 + k * 0.1)) return; var e = held(lineOf(p), bar * 6 + step); if (!e || lineOf(p)[bar * 6 + step]) return; var up = (step + k) % 4 === 0 ? 0 : (step + k) % 4 === 2 ? 1 : -1; sing(th, t, e.m + up, half * 2, manner(p, e.m, { loud: PART[p].loud * 0.95, vib: 0.3 })); });
    }
    function drums(t, half) {
      if (I < 0.26 || grow < 0.25) return; var k = clamp((I - 0.2) / 0.8, 0, 1) * grow, hit = step === 0 ? 1 : step === 5 && I > 0.4 ? 0.45 : step === 2 && I > 0.62 ? 0.6 : step === 4 && I > 0.78 ? 0.7 : 0;
      if (hit) shot('drum', { at: t + rnd() * 0.012, loud: hit * (0.16 + 0.44 * k), speed: some(0.96, 1.02) * (step === 5 ? 1.12 : 1), room: 0.75, pan: some(-0.1, 0.1), dull: 700 + 900 * k, to: dry, must: true });
    }

    /* ---- her eyes are open. the same women, all at once */
    function dreadful(t) {
      mode = 'terror'; bar = step = 0; top = terror; full = 0; growl.connect(rough); shot('gulpair', { at: t, loud: 0.5, to: hers, must: true }); t += 0.085; began = t; shot('drop', { at: t, loud: 0.95, to: hers, room: 0.25, must: true }); shot('drum', { at: t, loud: 0.8, to: dry, room: 0.9, speed: 0.62, must: true });
      NAMES.forEach(function (p) {
        var th = voice[p]; if (th && !th.first && th.born < t - 0.2) { th.singers.forEach(function (s) { s.osc.frequency.cancelScheduledValues(t - 0.08); s.amp.gain.cancelScheduledValues(t - 0.08); glide(s.amp.gain, 0, t - 0.08, 0.016); }); } else { if (th) hush(th, Math.max(t, th.born), 0.05); th = voice[p] = throat(p, t); }
        sing(th, t + 0.012, CLUSTER[p], 7, { v: PART[p].deep ? 1.5 : 1.95, effort: 1, loud: 1.1, fast: 0.03, slide: some(0.05, 0.16), from: some(3, 7), vib: 0.15, late: 3, apart: PART[p].deep ? 0 : rnd() < 0.5 ? 1 : -1, hold: true }); th.turn = 4 + Math.floor(rnd() * 5);
      });
      rootTo(26, t, 0.25); next = t + per() * 2; step = 0;
    }
    function dread(t, half) {
      var i = bar * 6 + step, e = DOWN[i % 48], k = Math.max(0.35, terror);
      if (e) ['la', 'lb', 'a2a', 'a2b'].forEach(function (p, n) {         // the lullaby upside down, slow, from people far too big
        var m = e.m + [-24, -36, -12, -11][n], th = voice[p]; if (i % 12 === 0 && th && t - th.born > 3) { hush(th, t, 0.09); th = null; } if (!th) th = voice[p] = throat(p, t);
        sing(th, t, m, e.n * half, { v: 1.5 + 0.4 * Math.sin(i), effort: 0.95, loud: n < 2 ? 1.15 : 0.8, slide: 0.11, vib: n < 2 ? 0.5 : 1.9, late: 0.6, hold: true });
      });
      ['s1a', 's1b', 's2a', 's2b', 'a1a', 'a1b', 'solo'].forEach(function (p) {       // and the rest cannot find the note
        var th = voice[p]; if (!th) { th = voice[p] = throat(p, t); th.turn = 0; } if (--th.turn > 0) return; th.turn = 3 + Math.floor(rnd() * 5);
        if (t - th.born > 7) { hush(th, t, 0.12); voice[p] = th = throat(p, t + 0.25); th.turn = 5; }
        var m = clamp((th.first ? CLUSTER[p] : th.note) + [-2, -1, -1, 1, 1, 0.5, 3][Math.floor(rnd() * 7)], CLUSTER[p] - 4, CLUSTER[p] + 3); 
        sing(th, Math.max(t, th.born) + 0.01, m, half * 8, { v: some(1.3, 2), effort: 0.75 + 0.25 * k, loud: some(0.65, 1.05), slide: some(0.3, 0.8), vib: rnd() < 0.35 ? 2.4 : 0.2, apart: rnd() < 0.6 ? 1 : -1, fast: th.first ? 0.3 : some(0.1, 0.5), hold: true });
      });
      if (step % 6 === 0) shot('drum', { at: t, loud: 0.62, to: dry, room: 0.9, speed: 0.62, must: true }); rootTo(e && step === 0 ? 26 + ((e.m - 69) % 6) : 26, t, 0.4); return half;
    }
    function over(t) {                                 // it is finished. one voice is left
      everyone(function (th) { hush(th, Math.max(t, th.born), 0.16); }); mode = 'calm'; song = A; bar = 0; step = 0; growl.disconnect(); shot('sigh', { at: t + 0.12, loud: 0.3, to: hers, room: 0.5, must: true }); grow = -0.4; rest = {}; I = Math.min(I, 0.3); top = 1; ended = t; vow = 0; effort = 0.25; rootTo(38, t, 0.5);
      var th = voice.solo = throat('solo', t + 0.75); sing(th, t + 1.1, 69, 4.4, { v: -0.1, effort: 0.2, loud: 0.6, fast: 0.55, from: 0.4, late: 1.6 }); hush(th, t + 5.3, 0.3); sip('solo', t + 5.9, 0.09); next = t + 6.4;
    }
    function restart(t, m, s, g) { everyone(function (th) { hush(th, Math.max(t, th.born), m === 'lost' ? 0.5 : 0.35); }); mode = m; song = s; bar = step = 0; pass = 0; grow = g; rest = {}; next = t + (m === 'won' ? 0.35 : m === 'lost' ? 1.9 : 0.6); }

    function enter(state) {
      var t = ctx.currentTime; if (state === last || (state === 'play' && (last === 'won' || last === 'lost') && t - turned < 2)) return; turned = t; full = 0;      // the event may come a moment before the page knows it suns.length = 0;
      if (state === 'won') { if (mode === 'terror') over(t); restart(t, 'won', WON, 1); } else if (state === 'lost') restart(t, 'lost', LOST, 1); else if (last === 'won' || last === 'lost') restart(t, 'calm', A, 0.12);
      if (state === 'title' || state === 'play') title = state === 'title'; last = state;
    }
    function advance() {
      if (++step < 6) return; step = 0; bar++; if (mode === 'terror') { if (bar > 7) bar = 0; return; }
      if (mode === 'won') { if (bar === 9) everyone(function (th, p) { if (p !== 'solo') hush(th, next + 0.4, 1.3); }); if (bar === 14) { mode = 'calm'; song = A; bar = 0; pass = 0; grow = 0.05; title = true; } return; }
      if (mode === 'calm' && bar * 6 >= song.low.length) { bar = 0; if (song === A) song = B; else { song = A; pass++; } }
    }

    /* ================================================================ every frame */
    var rates = [0, 0, 0, 0], side = [0, 0, 0, 0], suns = [], lastOf = {}, turned = -9, lastIn = -9;
    function frame(s, dt) {
      s = s || {}; dt = clamp(num(dt, 1 / 60), 0, 0.25); var t = ctx.currentTime, k, state = s.state || 'play';
      danger = clamp(num(s.danger, 0), 0, 1); open = clamp(num(s.open, 0), 0, 1); terror = clamp(num(s.terror, 0), 0, 1); eyes = clamp(num(s.eyes, 0), 0, 1); belly = clamp(num(s.belly, 0), 0, 1); her = clamp(num(s.her, 1), 0, 1); theirs = Math.max(0, num(s.theirs, 0)); zoom = Math.max(0.3, num(s.zoom, 1)); camx = num(s.camx, 0); camy = num(s.camy, 0);
      enter(state);
      var playing = state === 'play' || state === 'title'; I += (danger - I) * (1 - Math.exp(-dt / (danger > I ? 1.3 : 3))); grow = Math.min(1, grow + dt / 24);
      // her eyes. the fight says so with an event (terror, calm). if it does not, how black the world is decides
      if (playing) { if (mode !== 'terror') { if (terror > 0.14 && terror > top + 0.1 && t - ended > 1.4) dreadful(t + 0.01); else top = Math.min(top, terror); } else { top = Math.max(top, terror); if (t - began > 0.7 && terror < Math.max(0.06, top * 0.45)) over(t); } }
      // the notes, a third of a second ahead of time
      if (next < t - 0.05) next = t + 0.06; while (next < t + 0.3) { next += beat(next); advance(); }
      // her arms: whoever was quiet joins at once, and every mouth opens
      if (open > 0.3 && !wasOpen) { wasOpen = true; if (mode === 'calm' && grow > 0.3) NAMES.forEach(function (p, n) { if (voice[p] || !wants(p)) return; rest[p] = 0; var L = lineOf(p), e = L && held(L, clamp(bar * 6 + step - 1, 0, L.length - 1)); if (!e) return; var th = voice[p] = throat(p, t + 0.02 + n * 0.03); sing(th, t + 0.04 + n * 0.03, e.m, e.n * per() + 0.4, manner(p, e.m, { fast: 0.35, from: 2 })); }); } else if (open < 0.12) wasOpen = false;
      if (open > 0.12 && gather === 0 && mode !== 'terror' && t - lastIn > 1.2) { lastIn = t; shot('inward', { loud: 0.2, to: dry, room: 0.3, dull: 2400, must: true }); } gather = open > 0.12 ? gather + dt : 0;
      var V = mode === 'terror' ? 1.8 : clamp(Math.max(title ? 0.05 : 0.1 + 0.95 * I, open * 2), -1, 2), E = mode === 'terror' ? 1 : clamp(0.3 + 0.45 * I + 0.45 * open, 0, 1);
      if (Math.abs(V - vow) > 0.14 || Math.abs(E - effort) > 0.1) { if (t - checked > 0.07) { checked = t; var dv = V - vow, de = E - effort; vow = V; effort = E; if (mode === 'calm') everyone(function (th) { if (!th.first && th.dead > 1e8 && t > th.born + 0.05) shape(th, t + rnd() * 0.02, clamp(th.v + dv, -1, 2), clamp(th.e + de, 0, 1), some(0.1, 0.2)); }); } }
      // how loud. the choir breathes with her
      var dB = mode === 'terror' ? 5 + 4 * Math.max(terror, 0.3) : mode === 'won' ? 6 : mode === 'lost' ? 4 : (title ? 3 : 4.5) + 1.6 * I + 2.4 * open; swell = 0.5 * Math.pow(10, dB / 20); knob(sung.gain, swell, t, mode === 'terror' ? 0.03 : 0.16, 0.04);
      knob(shaky[0].gain, 7 + 9 * (1 - her) + (mode === 'terror' ? 12 : 0), t, 0.4, 0.15); knob(shaky[1].gain, -(6 + 8 * (1 - her) + (mode === 'terror' ? 12 : 0)), t, 0.4, 0.15); knob(rough.gain, mode === 'terror' ? 0.34 * terror : 0, t, 0.2, 0.1);
      keep('drone', mode === 'terror' ? 0.16 : mode === 'won' && bar < 8 ? 0.05 : mode !== 'calm' ? 0 : (0.085 * clamp((I - 0.16) / 0.84, 0, 1) + 0.03 * open * (0.4 + belly)) * (0.2 + 0.8 * grow), t, mode === 'terror' ? 0.12 : 0.8, 0.06);
      crowdAndGuns(t, dt, s, state); bury(t);
    }
    function crowdAndGuns(t, dt, s, state) {
      var close = clamp(Math.log(zoom) / Math.log(8), 0, 1), still = state === 'play' ? 1 : state === 'title' ? 0.45 : state === 'won' ? 0.12 : 0.012, black = mode === 'terror', k, j;
      knob(battle.gain, (0.44 + 0.34 * close) * still * (black ? 0.42 : 1) * (1 - 0.16 * open), t, state === 'lost' ? 1.6 : 0.25, 0.04); knob(far.frequency, black ? 800 : 2300 * Math.pow(3.1, close), t, 0.2, 0.05); knob(echo.gain, 0.2 - 0.12 * close, t, 0.3, 0.1);
      for (k = 0; k < 4; k++) { rates[k] *= Math.exp(-dt / 0.28); var n = rates[k] / 0.28 / 8, v = [0.3, 0.32, 0.36, 0.46][k] * (n < 0.05 ? 0 : Math.sqrt(n) / (1 + 0.16 * n)); for (j = 0; j < (k < 2 ? 2 : 1); j++) { var G = keep((j ? 'more' : 'gun') + k, v * (j ? Math.min(1, 0.25 + n * 0.3) : 1), t, v > 0 ? 0.045 : 0.09, 0.12); if (G && G.p.pan) knob(G.p.pan, clamp(side[k] + (j ? 0.25 : -0.25), -0.8, 0.8), t, 0.2, 0.3); } }
      var near = clamp(Math.max(num(s.near, 0), danger * 0.9, 0.25 + 0.6 * close), 0, 1), m = Math.min(1.15, Math.sqrt(theirs / 2600)) * (0.22 + 0.5 * near); ['crowd1', 'crowd2'].forEach(function (c) { c = keep(c, m, t, 0.5, 0.06); if (c) knob(c.f.frequency, 650 + 1500 * near, t, 0.5, 0.08); });
      var w = mode === 'terror' ? 0.1 * terror : Math.pow(open, 1.4) * (0.025 + 0.045 * Math.min(1, gather / 2.2) + 0.025 * belly); ['whisper1', 'whisper2'].forEach(function (q) { var W = keep(q, w, t, 0.1, 0.08); if (W) knob(W.s.playbackRate, beds[q].speed * (0.8 + 0.5 * Math.min(1, gather / 2.6)), t, 0.2, 0.05); });
      for (k = suns.length - 1; k >= 0; k--) if (t - suns[k].t > 11) suns.splice(k, 1); var top1 = suns[0], live = num(s.sun, -1); if (live < 0) live = top1 ? clamp(1 - (t - top1.t) / 6, 0.12, 1) * Math.min(1, (t - top1.t) / 0.25) : 0;
      var U = keep('rumble', live > 0.01 ? (0.3 + 0.5 * (top1 ? top1.big : 0.5)) * Math.sqrt(live) : 0, t, 0.12, 0.07); if (U) knob(U.s.playbackRate, (0.62 + 0.5 * live) * (top1 ? 1.2 - 0.45 * top1.big : 1), t, 0.2, 0.04);
      if (full && (open < 0.1 || mode === 'terror')) full = 0; keep('womb', full > 1 ? 0.6 : full ? 0.16 : 0, t, 0.25, 0.05);
    }

    /* ================================================================ what happened in the fight */
    function soon(type, gap) { var t = ctx.currentTime; if (t - (lastOf[type] === undefined ? -9 : lastOf[type]) < gap) return false; lastOf[type] = t; return true; }
    function where(e) { return (num(e.x, camx) - camx) * zoom / 430; }
    function away(e) { var d = Math.hypot(where(e), camy || num(e.camy, 0) ? (num(e.y, camy) - camy) * zoom / 620 : 0); return d < 1 ? 1 : 1 / (1 + (d - 1) * 0.55); }
    var STEPS = [0, 2, 4, 5, 7, 8, 11], LAND = [62, 64, 66, 67, 69];
    function scale(n) { return 62 + 12 * Math.floor(n / 7) + STEPS[n % 7]; }                            // the lullaby's own scale, from D up
    function sunGone() { suns.shift(); }
    var EAR = {
      gun: function (e) { var k = clamp(Math.round(num(e.size, 0)), 0, 3); rates[k] = Math.min(24, rates[k] + away(e)); side[k] += (clamp(where(e), -1, 1) * 0.7 - side[k]) * 0.15; },
      boom: function (e) { var r = num(e.size, 30); if (soon('boom', r < 40 ? 0.1 : 0.05)) shot('boom' + Math.floor(rnd() * 3), { loud: clamp(0.16 + r / 105, 0.2, 0.95) * (r > 70 ? 0.45 : 1) * away(e), pan: where(e), speed: clamp(1.32 - r / 170, 0.7, 1.25) * some(0.92, 1.08), dull: r < 40 ? 1500 : 0, room: r > 50 ? 0.3 : 0.07, to: r > 70 ? hers : field, must: r > 60 }); },
      // she lowers it: cloth and air. the ready breath swells up to the exact moment the next pat keeps the chain
      hand: function (e) {
        var p = num(e.power, 0), t = ctx.currentTime, wait = root.Arms && root.Arms.WAIT || [1, 0.88, 0.77, 0.67, 0.58]; if (!soon('hand', 0.12)) return; shot('cloth', { loud: mode === 'terror' ? 0.4 : 0.42 + 0.05 * p, pan: where(e) * 0.7, speed: mode === 'terror' ? 1.5 : 1.7, dull: 1300, room: 0.2, to: hers });
        if (mode !== 'terror' && p < 5) shot('ready', { at: t + num(wait[clamp(p, 0, 4)], 1) - 0.3, loud: 0.1 + 0.02 * p, pan: 0, to: hers });
      },
      // it lands. huge and soft underneath, and one sung note on top that climbs D E F# G A as the player keeps the beat
      pat: function (e) {
        var p = clamp(Math.round(num(e.power, 0)), 0, 4), side1 = where(e) * 0.6;
        if (mode === 'terror') { if (soon('palm', 0.17)) shot('palm', { loud: 0.85, pan: side1, speed: 0.72, room: 0.3, to: hers, must: true }); if (soon('pat', 0.09)) shot('touch', { loud: 0.5, pan: side1, speed: hz([50, 51, 56, 57, 63][Math.floor(rnd() * 5)]) / hz(62), room: 0.6, to: hers, must: true }); return; }
        shot('palm', { loud: 0.34 + 0.06 * p, pan: side1, speed: 0.92 + 0.045 * p, room: 0.2, to: hers, must: true });
        var up = hz(LAND[p]) / hz(62); shot('touch', { loud: 0.4 + 0.08 * p, pan: side1, speed: up, room: 0.4 + 0.08 * p, to: hers, must: true }); if (p > 1) shot('touch', { loud: 0.07 * p, pan: side1, speed: up * 2, room: 0.5, to: hers }); if (p > 2) shot('touch', { loud: 0.2, pan: side1, speed: up * 1.498, room: 0.5, to: hers });
        if (p === 4) shot('halo', { loud: 0.2, pan: 0, room: 0.9, speed: some(0.997, 1.003), to: hers });
      },
      full: function (e) { var two = num(e.size, 1) > 1; full = two ? 2 : 1; shot(two ? 'full2' : 'full1', { loud: two ? 0.66 : 0.42, room: 0.35, to: hers, must: true }); },
      spit: function (e) { var r = num(e.size, 35), big = clamp((r - 12) / 60, 0, 1); full = 0; suns.push({ t: ctx.currentTime, big: big }); if (suns.length > 4) suns.shift(); shot('release', { loud: 0.4 + 0.4 * big, speed: 1.2 - 0.35 * big, room: 0.35, to: hers, must: true }); },
      burst: function (e) { var big = clamp((num(e.size, 40) - 14) / 60, 0, 1); sunGone(); if (soon('burst', 0.08)) shot('burst', { loud: (0.3 + 0.4 * big) * away(e), pan: where(e) * 0.7, speed: 1.25 - 0.45 * big, room: 0.3, to: hers, must: true }); },
      'catch': function (e) { sunGone(); shot('caught', { loud: 0.62, pan: where(e) * 0.4, room: 0.8, to: hers, must: true }); },
      drop: function () { shot('hurt', { loud: 0.8, room: 0.6, to: hers, must: true }); },              // a burst follows by itself, and that ends the rolling
      terror: function () { if (mode !== 'terror' && mode !== 'won' && mode !== 'lost' && mode !== 'quiet') dreadful(ctx.currentTime + 0.01); },
      calm: function () { if (mode === 'terror') over(ctx.currentTime); },
      wake: function () { shot('whirr', { loud: 0.34, room: 0.25, to: hers, must: true }); },
      rise: function (e) { if (soon('rise', 0.2)) shot('rise', { loud: clamp(0.3 + num(e.size, 10) / 90, 0.3, 0.75), pan: where(e) * 0.8, speed: some(0.84, 1.16), room: 0.7, to: hers, must: true }); },
      take: function (e) { if (soon('take', 0.08 + rnd() * 0.05)) shot('take', { loud: clamp(0.14 + num(e.size, 1) * 0.02, 0.14, 0.28), pan: where(e) * 0.8, speed: hz([62, 63, 68, 69, 74][Math.floor(rnd() * 5)]) / 392, room: 0.8, to: hers }); },
      // each one coming home is a drop of sound. the more she holds, the higher it climbs the scale
      gulp: function (e) { if (!soon('gulp', 0.065 + rnd() * 0.05)) return; var z = num(e.size, 1), n = Math.round(11 * Math.sqrt(clamp(num(e.power, belly * 2600) / 2600, 0, 1))) + [0, 0, 2, 4][Math.floor(rnd() * 4)]; shot('gulp', { loud: 0.12 + 0.03 * z, speed: hz(scale(n) - (z > 2 ? 12 : 0)) / 440, pan: some(-0.35, 0.35), to: hers, room: 0.5 }); },
      jam: function (e) { if (soon('jam', 0.1)) shot('jam', { loud: 0.62 * away(e), pan: where(e), speed: 1.1 - 0.12 * num(e.size, 0), to: hers, dull: 2600 }); },
      clang: function (e) { if (soon('clang', 0.05)) shot('clang', { loud: 0.4, pan: where(e) * 0.8, speed: [1.335, 1.122, 1, 0.749][clamp(num(e.size, 0), 0, 3)], room: 0.35, to: hers, must: true }); },
      nuke: function (e) { shot('nuke', { loud: 0.75, pan: where(e) * 0.5, room: 0.2, must: true }); },
      crack: function (e) { if (soon('crack', 0.07)) shot('crack', { loud: 0.5 * away(e), pan: where(e), speed: some(0.9, 1.12), room: 0.2 }); },
      stone: function (e) { if (soon('stone', 0.09)) shot('stone', { loud: clamp(0.2 + num(e.size, 20) / 150, 0.2, 0.4) * away(e), pan: where(e), speed: clamp(1.25 - num(e.size, 20) / 90, 0.75, 1.2) * some(0.94, 1.06), room: 0.3, to: hers, must: true }); },
      fall: function (e) { var titan = num(e.size, 4) > 4; if (soon('fall', titan ? 0.1 : 0.22)) { shot('fall', { loud: (titan ? 0.42 : 0.6) * away(e), pan: where(e), speed: titan ? 0.66 : some(0.98, 1.16), room: titan ? 0.5 : 0.15, to: titan ? hers : field, must: titan }); if (titan) shot('boom1', { at: ctx.currentTime + 1.4, loud: 0.3 * away(e), pan: where(e), speed: 0.86, room: 0.4, to: hers, must: true }); } },
      horn: function (e) { if (soon('horn', 2.6)) shot('horn', { loud: 0.42 + 0.07 * clamp(num(e.size, 1), 0, 5), pan: clamp(where(e), -0.8, 0.8), speed: [1, 1, 0.749, 1.189][Math.floor(rnd() * 4)] * some(0.995, 1.005), room: 0.55, must: true }); },
      thought: function () { if (soon('thought', 5)) shot('thought', { loud: 0.2, pan: some(-0.7, 0.7), room: 0.7, speed: some(0.9, 1.05) }); },
      won: function () { enter('won'); }, lost: function () { enter('lost'); }
    };
    function hear(e) { if (e && typeof e.type === 'string' && EAR.hasOwnProperty(e.type)) EAR[e.type](e); }

    return { ctx: ctx, frame: frame, hear: hear, out: out, sung: sung, battle: squash, shot: shot, throat: throat, sing: sing, hush: hush, names: Object.keys(EAR), parts: { limit: limit, dry: dry, wet: wet, send: send, sheen: sheen },
      get count() { return live; }, get most() { return most; }, get singers() { return throats.length; }, get mode() { return mode; }, get where() { return (song === B ? 'B' : 'A') + bar + '.' + step; }, get shots() { return shotsOn.length; }, get intensity() { return I; } };
  }

  /* ================================================================ the part that runs in the game */
  var kit = null, on = true, asleep = false, tried = 0, moved = 0, clockWas = -1, asked = 0;
  function now() { return typeof performance === 'undefined' ? Date.now() : performance.now(); }
  // 32000 a second is all these sounds need, and a third less work. Apple phones are fast and dislike a changed rate, so they keep their own
  function open1(C) { var apple = /Apple/.test(root.navigator && root.navigator.vendor || ''); if (!apple) { try { return new C({ latencyHint: 'interactive', sampleRate: 32000 }); } catch (e) { /* not allowed here */ } } try { return new C({ latencyHint: 'interactive' }); } catch (e) { return new C(); } }
  function quiet(p) { if (p && p.catch) p.catch(function () { }); }
  function fresh() { var C = root.AudioContext || root.webkitAudioContext; if (!C) return; try { if (root.navigator && root.navigator.audioSession) root.navigator.audioSession.type = 'ambient'; } catch (e) { /* older phone */ } kit = build(open1(C)); moved = now(); clockWas = -1; asked = 0; }
  function wake() {                                    // phones only allow sound after a touch
    if (!on) return; asleep = false; var t = now();
    if (!kit) { fresh(); if (!kit) return; }
    var x = kit.ctx, dead = x.state === 'closed' || (x.state === 'running' && clockWas >= 0 && t - moved > 2500 && x.currentTime === clockWas) || (asked && x.state !== 'running' && t - asked > 1500);
    if (dead) { try { quiet(x.close()); } catch (e) { /* already gone */ } fresh(); x = kit.ctx; }          // some phones hand back a clock that has stopped after a lock: start over
    if (x.state !== 'running') { moved = t; if (!asked) asked = t; if (x.resume) quiet(x.resume()); } else asked = 0;
  }
  root.Choir = {
    wake: wake, build: function (ctx) { while (prepare()) { /* everything at once */ } return build(ctx); },
    set: function (v) { on = !!v; if (!kit) return; if (on) { wake(); kit.out.gain.setTargetAtTime(1, kit.ctx.currentTime, 0.12); } else { kit.out.gain.setTargetAtTime(0, kit.ctx.currentTime, 0.06); var k = kit; setTimeout(function () { if (!on && k.ctx.state === 'running') quiet(k.ctx.suspend()); }, 450); } },
    sleep: function () { asleep = true; asked = 0; if (kit && kit.ctx.state === 'running') quiet(kit.ctx.suspend()); },
    frame: function (s, dt) {
      prepare(); if (!kit) return; var x = kit.ctx, t = now();
      if (x.state === 'running') { asked = 0; if (x.currentTime !== clockWas) { clockWas = x.currentTime; moved = t; } if (on) kit.frame(s, dt); }
      else if (on && !asleep && x.state !== 'closed' && t - tried > 1200) { tried = t; if (x.resume) quiet(x.resume()); }            // a call or an alarm took the sound: ask for it back
    },
    hear: function (e) { if (kit && on && kit.ctx.state === 'running') kit.hear(e); },
    get state() { return kit ? kit.ctx.state : 'none'; }, get count() { return kit ? kit.count : 0; }
  };
})(typeof window === 'undefined' ? globalThis : window);
