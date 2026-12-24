/*
  Sticky Notes: every sound, made from scratch. No audio files.
  Noise.play('boom', {pan, big}) makes one. Noise.music(0..3) sets how busy the desk drumming is.
  Noise.time(k) muffles and slows the music when time slows down (k goes from 1 to about 0.1).
*/
(function (root) {
  'use strict';

  function make(ctx) {
    var master = ctx.createGain(), squash = ctx.createDynamicsCompressor(), fx = ctx.createGain(), tune = ctx.createGain(), muffle = ctx.createBiquadFilter(), room = ctx.createConvolver(), wet = ctx.createGain(), rate = ctx.sampleRate, i, c;
    squash.threshold.value = -14; squash.ratio.value = 5; squash.attack.value = 0.003; squash.release.value = 0.16;
    muffle.type = 'lowpass'; muffle.frequency.value = 9000; muffle.Q.value = 0.8; tune.gain.value = 0.34; master.gain.value = 0.85; wet.gain.value = 0.5;
    fx.connect(squash); tune.connect(muffle); muffle.connect(squash); room.connect(wet); wet.connect(squash); squash.connect(master); master.connect(ctx.destination);
    var white = ctx.createBuffer(1, rate * 2, rate), w = white.getChannelData(0);
    for (i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
    var ir = ctx.createBuffer(2, Math.floor(rate * 0.8), rate);       // a small classroom
    for (c = 0; c < 2; c++) { var d = ir.getChannelData(c), low = 0; for (i = 0; i < d.length; i++) { low += ((Math.random() * 2 - 1) - low) * 0.35; d[i] = low * Math.pow(1 - i / d.length, 3.2); } }
    room.buffer = ir;
    var curve = new Float32Array(1024); for (i = 0; i < 1024; i++) curve[i] = Math.tanh((i / 512 - 1) * 2.6);

    // how loud each one is next to the others, measured, so a throw is not lost under a boom
    var LOUD = { boom: 1.7, launch: 3.2, toss: 3.2, stick: 1.8, set: 2.6, got: 1.8, stuck: 1.7, shake: 2.6, 'return': 1.8, ding: 1.7, pop: 2.2, dead: 1.6, theirs: 3, splat: 1.7, donut: 1.5, ate: 1.7, fresh: 2.4, saved: 1.7, land: 1.8, grab: 2.6, gum: 1.8, clear: 2.8, reload: 3.4, nope: 0.9, tab: 1.1, match: 3.2, win: 0.95, lose: 1.8, rewind: 4, ui: 2.4 }, vol = 1;
    function place(pan, echo) {                        // where a sound sits, left to right, and how much room it gets
      var g = ctx.createGain(); g.gain.value = vol; if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan || 0)); g.connect(p); p.connect(fx); if (echo) { var s = ctx.createGain(); s.gain.value = echo; p.connect(s); s.connect(room); } } else g.connect(fx);
      return g;
    }
    function shape(param, t, points) { param.setValueAtTime(points[0][1], t + points[0][0]); for (var k = 1; k < points.length; k++) param.exponentialRampToValueAtTime(Math.max(0.0006, points[k][1]), t + points[k][0]); }
    function osc(out, t, type, from, to, long, loud, soft) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + long);
      shape(g.gain, t, soft ? [[0, 0.001], [soft, loud], [long, 0.001]] : [[0, loud], [long, 0.001]]); o.connect(g); g.connect(out); o.start(t); o.stop(t + long + 0.02); return o;
    }
    function hiss(out, t, type, freq, q, long, loud, soft) { // freq is a number or a list of [time, hz]
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = white; f.type = type; f.Q.value = q;
      if (freq.length) shape(f.frequency, t, freq); else f.frequency.value = freq;
      shape(g.gain, t, soft ? [[0, 0.001], [soft, loud], [long, 0.001]] : [[0, loud], [long, 0.001]]); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 1.2, long + 0.05); return g;
    }
    function bell(out, t, f, long, loud) { [[1, 1], [2, 0.42], [3.01, 0.22], [4.18, 0.13]].forEach(function (p) { osc(out, t, 'sine', f * p[0], f * p[0], long / Math.sqrt(p[0]), loud * p[1]); }); }
    function crunch(out, t, loud) { hiss(out, t, 'bandpass', 1300 + Math.random() * 900, 0.9, 0.05, loud); hiss(out, t + 0.012, 'highpass', 3800, 0.7, 0.03, loud * 0.5); }
    var up = [0, 3, 5, 7, 10, 12, 15];                 // the steps a kill climbs as its names stack up

    var MAKE = {
      boom: function (t, o) {
        var g = place(o.pan, 0.55), v = 0.92 + Math.random() * 0.16, b = 1 + (o.big || 0) * 0.18, dirt = ctx.createWaveShaper(); dirt.curve = curve; dirt.connect(g);
        hiss(g, t, 'highpass', 1800, 0.7, 0.014, 0.5);
        hiss(dirt, t, 'lowpass', [[0, 3600 * v], [0.09, 1100 * v], [0.55, 130]], 0.7, 0.6 * b, 0.62);
        hiss(dirt, t, 'bandpass', [[0, 900 * v], [0.3, 300]], 0.8, 0.34 * b, 0.5);          // the part a phone speaker can actually play
        osc(g, t, 'sine', 165 * v, 34, 0.42 * b, 0.95 * b); osc(g, t, 'triangle', 92 * v, 28, 0.2, 0.4);
        for (var k = 0; k < 7; k++) hiss(g, t + 0.09 + Math.random() * 0.42, 'bandpass', 1500 + Math.random() * 3800, 3, 0.03, 0.05 + Math.random() * 0.07);   // bits of paper coming down
      },
      launch: function (t, o) { var g = place(o.pan), p = 0.5 + 0.5 * (o.power || 0); hiss(g, t, 'bandpass', [[0, 380], [0.07, 1500 * p + 300], [0.24, 480]], 1.3, 0.26, 0.3 * p, 0.03); osc(g, t, 'triangle', 170, 300 + 220 * p, 0.09, 0.17); },
      toss: function (t, o) { var g = place(o.pan); hiss(g, t, 'bandpass', [[0, 1900], [0.07, 4800]], 1.1, 0.08, 0.16, 0.012); osc(g, t, 'sine', 640, 430, 0.07, 0.1); },
      stick: function (t, o) { var g = place(o.pan); osc(g, t, 'sine', 250, 105, 0.055, 0.42); hiss(g, t, 'lowpass', 2200, 0.7, 0.022, 0.32); },
      set: function (t, o) { osc(place(o.pan), t, 'sine', o.mine ? 2093 : 1318, o.mine ? 2093 : 1318, 0.035, o.mine ? 0.09 : 0.05); },
      got: function (t, o) { var g = place(o.pan); hiss(g, t, 'bandpass', 2600, 2, 0.02, 0.4); hiss(g, t + 0.055, 'bandpass', 1700, 2, 0.03, 0.45); bell(g, t + 0.055, 1318, 0.16, 0.12); },
      stuck: function (t, o) { var g = place(o.pan); osc(g, t, 'sine', 230, 90, 0.06, 0.5); [0, 0.13, 0.23, 0.31].forEach(function (d, k) { osc(g, t + d, 'square', 988 + k * 60, 988 + k * 60, 0.055, 0.1); }); },
      shake: function (t, o) { var g = place(o.pan); hiss(g, t, 'bandpass', [[0, 700], [0.13, 5200]], 1.6, 0.15, 0.32, 0.02); osc(g, t + 0.05, 'triangle', 700, 1500, 0.09, 0.12); },
      'return': function (t, o) { var g = place(o.pan, 0.3); osc(g, t, 'triangle', 1500, 260, 0.05, 0.4); hiss(g, t, 'bandpass', 2400, 1.4, 0.03, 0.4); bell(g, t + 0.03, 1568, 0.3, 0.2); },
      ding: function (t, o) { var g = place(0, 0.25); bell(g, t, 1046.5, 0.5, 0.3); osc(g, t, 'sine', 2093, 2093, 0.06, 0.2); },
      pop: function (t, o) { var f = 523.25 * Math.pow(2, up[Math.min(6, o.step || 0)] / 12), g = place(0, 0.3); osc(g, t, 'triangle', f, f, 0.2, 0.26); osc(g, t, 'square', f * 2, f * 2, 0.07, 0.05); bell(g, t, f * 2, 0.32, 0.1); },
      dead: function (t, o) { var g = place(o.pan, 0.2), k; for (k = 0; k < 16; k++) hiss(g, t + k * 0.017 + Math.random() * 0.016, 'bandpass', 1100 + Math.random() * 3600, 2.2, 0.024, 0.16 + Math.random() * 0.2); var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 850; f.connect(g); osc(f, t + 0.1, 'sawtooth', 233, 220, 0.16, 0.2, 0.02); osc(f, t + 0.27, 'sawtooth', 208, 104, 0.42, 0.22, 0.02); },
      theirs: function (t, o) { var g = place(o.pan); osc(g, t, 'triangle', 330, 196, 0.2, 0.16); },
      splat: function (t, o) { var g = place(o.pan, 0.2); osc(g, t, 'sine', 420, 70, 0.17, 0.5); hiss(g, t, 'lowpass', [[0, 2600], [0.2, 260]], 2, 0.24, 0.42); [0.13, 0.2, 0.31].forEach(function (d) { osc(g, t + d, 'sine', 380 + Math.random() * 300, 900, 0.045, 0.13); }); },
      donut: function (t, o) { var g = place(o.pan, 0.2); [0, 0.085, 0.17].forEach(function (d) { crunch(g, t + d, 0.34); }); [784, 988, 1175].forEach(function (f, k) { bell(g, t + 0.2 + k * 0.06, f, 0.26, 0.13); }); },
      ate: function (t, o) { var g = place(o.pan); [0, 0.1, 0.2].forEach(function (d) { crunch(g, t + d, 0.22); }); osc(g, t + 0.26, 'triangle', 294, 233, 0.18, 0.14); },
      fresh: function (t, o) { var g = place(o.pan, 0.5); [1568, 1976, 2349, 3136].forEach(function (f, k) { osc(g, t + k * 0.045, 'sine', f, f, 0.14, 0.055); }); },
      saved: function (t, o) { var g = place(o.pan, 0.3); crunch(g, t, 0.5); crunch(g, t + 0.05, 0.4); bell(g, t, 392, 0.4, 0.24); },
      land: function (t, o) { var k = Math.min(1, (o.speed || 0) / 620), g = place(o.pan); osc(g, t, 'sine', 125, 55, 0.075, 0.1 + 0.42 * k); hiss(g, t, 'lowpass', 900, 0.7, 0.035, 0.05 + 0.2 * k); },
      grab: function (t, o) { var g = place(o.pan); hiss(g, t, 'bandpass', 1300, 1, 0.035, 0.2); osc(g, t, 'sine', 190, 140, 0.03, 0.14); },
      gum: function (t, o) { var g = place(o.pan); osc(g, t, 'sine', 130, 560, 0.2, 0.42, 0.012); osc(g, t + 0.03, 'triangle', 260, 820, 0.15, 0.08); },
      clear: function (t, o) { hiss(place(o.pan), t, 'bandpass', [[0, 5200], [0.09, 1600]], 1.5, 0.1, 0.17); },
      reload: function (t) { hiss(place(0), t, 'bandpass', 4200, 4, 0.014, 0.12); },
      nope: function (t) { var g = place(0); osc(g, t, 'sine', 150, 118, 0.05, 0.36); osc(g, t + 0.085, 'sine', 132, 100, 0.06, 0.36); },
      tab: function (t, o) { var g = place(o.pan, 0.3); hiss(g, t, 'bandpass', 2600, 1.5, 0.05, 0.2); hiss(g, t + 0.08, 'bandpass', 3400, 1.5, 0.09, 0.22); bell(g, t + 0.1, 988, 0.3, 0.17); bell(g, t + 0.17, 1318, 0.36, 0.17); },
      match: function (t) { var g = place(0, 0.3); [0, 0.12, 0.24].forEach(function (d) { osc(g, t + d, 'square', 440, 440, 0.07, 0.07); }); osc(g, t + 0.36, 'square', 659, 659, 0.22, 0.08); },
      win: function (t) { var g = place(0, 0.4); [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, k) { var d = [0, 0.09, 0.18, 0.27, 0.42, 0.51, 0.6][k]; osc(g, t + d, 'triangle', f, f, 0.22, 0.24); bell(g, t + d, f, 0.3, 0.09); }); osc(g, t + 0.6, 'triangle', 262, 262, 0.5, 0.2); },
      lose: function (t) { var g = place(0, 0.4); [392, 370, 349, 262].forEach(function (f, k) { var d = [0, 0.17, 0.34, 0.51][k]; osc(g, t + d, 'triangle', f, f * (k === 3 ? 0.9 : 1), k === 3 ? 0.6 : 0.16, 0.24); osc(g, t + d, 'sawtooth', f / 2, f / 2, 0.14, 0.04); }); },
      rewind: function (t) { var g = place(0); hiss(g, t, 'bandpass', [[0, 600], [0.2, 4600], [0.4, 900]], 3, 0.42, 0.3, 0.05); osc(g, t, 'sawtooth', 220, 1500, 0.2, 0.05); osc(g, t + 0.2, 'sawtooth', 1500, 180, 0.2, 0.05); },
      ui: function (t) { var g = place(0); hiss(g, t, 'bandpass', 2300, 1.6, 0.025, 0.22); osc(g, t, 'sine', 320, 260, 0.03, 0.12); }
    };

    /* The beat: thumbs on a desk, a pencil, a ruler hanging off the edge, and a rubber band. */
    var ROOT = [57, 57, 53, 55, 57, 60, 53, 52], SCALE = [0, 3, 5, 7, 10, 12, 15, 17];
    var TWANG = ['x..x..x...x..x..', 'x..x..x...x.x.x.'], TUNE = ['0..3..4..3.0....', '5..4.3..0..3....', '0..3..4..5.4....', '7..5.4..3..0....'];
    function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    function beat(n, t, level) {                       // n counts sixteenths
      var s = n % 16, bar = Math.floor(n / 16), root = ROOT[bar % 8], loud = s % 4 === 0 ? 1 : s % 2 === 0 ? 0.6 : 0.35;
      function pencil(v) { hiss(tune, t, 'bandpass', 3600, 3.5, 0.022, 0.9 * v); osc(tune, t, 'sine', 1900, 1500, 0.012, 0.12 * v); }
      function thumb(v) { osc(tune, t, 'sine', 140, 48, 0.13, 0.75 * v); hiss(tune, t, 'lowpass', 700, 0.7, 0.03, 0.3 * v); }
      if (level === 0 ? s % 4 === 2 : s % 2 === 0 || level > 1) pencil(loud * (level > 2 ? 1 : 0.8));
      if (level > 0 && (s === 0 || s === 10 || (s === 7 && bar % 2) || (level > 2 && s === 3))) thumb(0.6);
      if (level > 1 && (s === 4 || s === 12)) { hiss(tune, t, 'bandpass', 1500, 0.8, 0.11, 0.5); osc(tune, t, 'triangle', 240, 170, 0.07, 0.3); }
      if (level > 1 && bar % 4 === 3 && s > 12) { hiss(tune, t, 'bandpass', 1900, 1, 0.05, 0.3); }
      if (level > 0 && TWANG[bar % 2][s] === 'x') {    // the ruler: a buzzy note that wobbles and settles
        var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(), fr = hz(root - 12 + (s === 10 ? 7 : s === 13 ? 10 : 0));
        o.type = 'sawtooth'; o.frequency.value = fr; f.type = 'lowpass'; f.Q.value = 3; shape(f.frequency, t, [[0, 1500], [0.22, 260]]); l.frequency.value = 24; lg.gain.setValueAtTime(fr * 0.05, t); lg.gain.exponentialRampToValueAtTime(0.05, t + 0.18); l.connect(lg); lg.connect(o.frequency);
        shape(g.gain, t, [[0, 0.3], [0.26, 0.001]]); o.connect(f); f.connect(g); g.connect(tune); o.start(t); l.start(t); o.stop(t + 0.3); l.stop(t + 0.3);
      }
      var m = TUNE[bar % 4][s];
      if (m !== '.' && (level === 0 ? bar % 2 === 0 : level > 1 || bar % 4 > 1)) { var p = hz(57 + SCALE[+m] + (level > 2 ? 12 : 0) + (root === 53 && m === '4' ? -1 : 0)); osc(tune, t, 'triangle', p, p, 0.22, 0.3); osc(tune, t, 'sine', p * 4, p * 4, 0.05, 0.07); }
    }
    return { ctx: ctx, master: master, fx: fx, tune: tune, muffle: muffle, beat: beat, names: Object.keys(MAKE), play: function (name, o, t) { if (!MAKE[name]) return; vol = LOUD[name] || 1; MAKE[name](t === undefined ? ctx.currentTime + 0.001 : t, o || {}); } };
  }

  /* The part that runs in the game. */
  var kit = null, on = true, tuneOn = true, level = -1, step = 0, next = 0, pace = 1, last = {}, SIXTEENTH = 60 / 106 / 4;
  function wake() {                                    // phones only allow sound after a touch
    var A = root.AudioContext || root.webkitAudioContext;
    if (!A || (!on && !tuneOn)) return;
    if (!kit) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* older phone */ } kit = make(new A()); setInterval(pump, 50); }
    if (kit.ctx.state !== 'running' && kit.ctx.resume) { var p = kit.ctx.resume(); if (p && p.catch) p.catch(function () { }); }
  }
  function pump() {
    if (!kit || !tuneOn || level < 0 || kit.ctx.state !== 'running') { next = 0; return; }
    var t = kit.ctx.currentTime;
    if (next < t) next = t + 0.05;
    while (next < t + 0.16) { kit.beat(step, next + (step % 2 ? SIXTEENTH * 0.14 : 0), level); step++; next += SIXTEENTH / (0.55 + 0.45 * pace); }
  }
  root.Noise = {
    make: make, wake: wake,
    play: function (name, o) {
      if (!kit || !on || kit.ctx.state !== 'running') return;
      var t = kit.ctx.currentTime; if (t - (last[name] || -1) < 0.025 && name !== 'boom') return;   // the same sound twice at once is just louder
      last[name] = t; kit.play(name, o);
    },
    music: function (n) { if (n >= 0 && level < 0) { step = 0; next = 0; } level = n; },
    time: function (k) {
      if (!kit || Math.abs(k - pace) < 0.02) return; pace = k; var t = kit.ctx.currentTime;
      kit.muffle.frequency.setTargetAtTime(k > 0.9 ? 9000 : 260 + 5200 * k * k, t, 0.05); kit.tune.gain.setTargetAtTime(k > 0.9 ? 0.34 : 0.46, t, 0.05);
    },
    set: function (fx, music) { on = fx; tuneOn = music; },
    sleep: function () { if (kit && kit.ctx.suspend) kit.ctx.suspend(); },
    get state() { return kit ? kit.ctx.state : 'none'; }
  };
})(window);
