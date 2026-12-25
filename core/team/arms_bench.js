// Whole fights with bots that each use her powers in one particular way. One finger only: every move takes time.
// node team/arms_bench.js [seeds] [bot,bot...]      MIND=/path/to/other/mind.js to fight someone else, CAP=600 seconds
'use strict';
const path = require('path'), { Worker, isMainThread, parentPort } = require('worker_threads'), os = require('os');
const BOTS = {
  nothing: {},                                                             // hands off
  guns: { slide: 'smart' },                                                // only moves barrels
  still: { hand: 'beat', gather: 'smart', dread: 'smart', juggle: 1 },     // everything except moving barrels
  nogather: { slide: 'smart', hand: 'beat' },
  nohand: { slide: 'smart', gather: 'smart', dread: 'smart', juggle: 1 },
  nosun: { slide: 'smart', hand: 'beat', gather: 'smart', limp: 1 },       // gathers, but throws at nothing
  handbeat: { hand: 'beat' }, handloose: { hand: 'loose' }, handmash: { hand: 'mash' },
  forever: { gather: 'forever' }, foreverguns: { slide: 'smart', gather: 'forever' },
  clumsy: { slide: 'smart', hand: 'loose', gather: 'loose', dread: 'random', slow: 2.2 },
  random: { slide: 'random', hand: 'blind', gather: 'random', dread: 'random' },
  good: { slide: 'smart', hand: 'loose', gather: 'smart', dread: 'random' },
  best: { slide: 'smart', hand: 'beat', gather: 'smart', dread: 'smart', juggle: 1 },
  nodread: { slide: 'smart', hand: 'beat', gather: 'smart', small: 1, juggle: 1 },   // always lets go before it is too much
  dreadrand: { slide: 'smart', hand: 'beat', gather: 'smart', dread: 'random', juggle: 1 },
  dreadnone: { slide: 'smart', hand: 'beat', gather: 'smart', dread: 'none', juggle: 1 },
  nojuggle: { slide: 'smart', hand: 'beat', gather: 'smart', dread: 'smart' }
};
function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const S = 24, TAU = Math.PI * 2, sec = a => Math.floor((a / TAU + 2) * S) % S, ang = s => (s + 0.5) / S * TAU;

function fight(name, seed, cap, watch) {
  const { War, Arms } = globalThis, B = BOTS[name], r = rng(seed + 99), w = War.make({ random: rng(seed), souls: +process.env.SOULS || 9000, level: process.env.LEVEL === undefined ? 1 : +process.env.LEVEL }), A = w.arms, slow = B.slow || 1, dt = 1 / 40;
  const near = new Float64Array(S), far = new Float64Array(S), dead = new Float64Array(S), gunp = new Float64Array(S), leak = new Float64Array(S), come = new Float64Array(S), settled = new Float64Array(15), leakBig = [0, 0, 0], gauss = () => (r() + r() + r() - 1.5) * 1.15;
  let finger = 1, looked = 0, plan = null, ms = 0, steps = 0, armsMs = 0, slideAt = 0, tapAt = 9, beatErr = 0, dreadAt = 0, maxB = 0, thrown = [], peak = 0, dk = [], dk0 = 0, inDread = false, chainMax = 0, childMin = 999;
  const real = Arms.step; Arms.step = (a, b) => { const t = process.hrtime.bigint(); real(a, b); armsMs += Number(process.hrtime.bigint() - t) / 1e6; };
  function see() {
    near.fill(0); far.fill(0); dead.fill(0); gunp.fill(0); leak.fill(0); come.fill(0); leakBig[0] = 0; let i, d, s;
    for (i = 0; i < w.n; i++) if (w.team[i] && w.hp[i] > 0) { d = Math.hypot(w.x[i], w.y[i]); s = sec(Math.atan2(w.y[i], w.x[i])); const m = War.MASS[w.size[i]], vr = -(w.x[i] * w.vx[i] + w.y[i] * w.vy[i]) / d; if (d > 150 && d - vr * 4 < 470) come[s] += Math.min(m, 30); if (d < 165) { if (w.size[i] < 3) leak[s] += War.MASS[w.size[i]]; else if (w.size[i] > leakBig[0]) { leakBig[0] = w.size[i]; leakBig[1] = w.x[i]; leakBig[2] = w.y[i]; } } if (d < 330) near[s] += War.MASS[w.size[i]] * (d < 200 ? 2 : 1); else if (d < 720) far[s] += War.MASS[w.size[i]]; }
    for (i = 0; i < w.dn; i++) if (w.dl[i] > 0) { d = Math.hypot(w.dx[i], w.dy[i]); if (d < Arms.FAR - 15) dead[sec(Math.atan2(w.dy[i], w.dx[i]))] += War.MASS[w.ds[i]]; }
    for (const G of A.guns) if (G.jam <= 0) for (let k = -2; k <= 2; k++) gunp[(sec(G.a) + k + S) % S] += [1, 2, 4, 8][G.kind] / 5;
  }
  const wide = (L, s, k) => { let n = 0; for (let j = -k; j <= k; j++) n += L[(s + j + S) % S]; return n; }, top = fn => { let b = -1e9, k = 0; for (let s = 0; s < S; s++) { const v = fn(s) * (1 + 0.1 * r()); if (v > b) { b = v; k = s; } } return [k, b]; };
  function spot(blind) {                                                     // where to put the hand
    if (blind) { const a = r() * TAU, d = 180 + r() * 200; return [Math.cos(a) * d, Math.sin(a) * d]; }
    let b = 5, x = null; for (let q = 0; q < 26; q++) { const i = r() * w.n | 0; if (!w.team[i] || w.hp[i] <= 0) continue; const d = Math.hypot(w.x[i], w.y[i]); if (d > 440) continue; let s = 0; War.near(w, w.x[i], w.y[i], 32, j => { s += w.team[j] ? War.MASS[w.size[j]] : -1.6; }); if (d < 230) s *= 1.8; if (s > b) { b = s; const L = B.hand === 'beat' ? 0.12 + d * 0.0009 : 0; x = [w.x[i] + w.vx[i] * L + gauss() * 6 * slow, w.y[i] + w.vy[i] * L + gauss() * 6 * slow]; } } return x;
  }
  function dreadSpot() {
    let b = -1, x = null; for (let q = 0; q < 30; q++) {
      const i = r() * w.dn | 0; if (w.dl[i] <= 0) continue; const X = w.dx[i], Y = w.dy[i], d = Math.hypot(X, Y); if (d > 560 || d < 130) continue; let c = 0, l = 0; for (let j = r() * 4 | 0; j < w.dn; j += 4) if (w.dl[j] > 0 && Math.abs(w.dx[j] - X) < 66 && Math.abs(w.dy[j] - Y) < 66) c += 4;
      for (let e = d; e > 110; e -= 28) { const k = War.cellOf(X * e / d, Y * e / d); for (const o of [0, 1, -1, War.N, -War.N]) { let n = w.head[k + o], z = 0; while (n >= 0 && z++ < 6) { if (w.team[n]) l += 1; n = w.link[n]; } } }
      let v = Math.min(45, c) * Math.min(1, l / 12) + l * 0.5; const s = sec(Math.atan2(Y, X)); if (A.held[s] < 0.4) v += Math.min(30, near[s] * 0.25); if (v > b) { b = v; x = [X, Y]; }
    } return x;
  }
  while (w.state === 'play' && w.t < cap) {
    finger -= dt; looked -= dt; tapAt -= dt; if (looked <= 0) { looked = 0.2 * slow; see(); }
    peak = Math.max(peak, A.belly);
    if (A.grace > 0) { if (!inDread) { inDread = true; dk0 = A.took.dread; } dreadAt -= dt; if (dreadAt <= 0 && B.dread && B.dread !== 'none') { dreadAt = 0.19 * slow * (0.8 + 0.4 * r()); const p = B.dread === 'smart' ? dreadSpot() : spot(true); if (p) Arms.tap(w, p[0], p[1]); } }
    else if (inDread) { inDread = false; dk.push(A.took.dread - dk0); }
    if (plan) {                                                              // the finger is holding
      const el = w.t - plan.t, gain = A.belly - plan.last; if (B.gather === 'forever') { const [s] = top(q => wide(dead, q, 2) + wide(near, q, 2)); Arms.hold(w, ang(s)); }
      else {
        if (w.t - plan.at > 0.35) { plan.at = w.t; plan.slow = gain < 10 ? plan.slow + 1 : 0; plan.last = A.belly;
          if (plan.want > 900 && plan.slow) { const [s, v] = top(q => wide(dead, q, 3)); if (v > 120) { plan.a = ang(s); Arms.hold(w, plan.a); plan.slow = 0; } } }
        let sunBack = B.juggle && A.suns.some(b => b.held); const danger = wide(near, sec(plan.a), 3) > 260 && el > 1.2 && !sunBack && plan.want < 900;
        let close = 0, busy3 = 0; for (let q = 0; q < S; q++) { close += near[q]; busy3 += come[q]; } const ripe = !(B.dread === 'smart' && A.belly > 900 && close < 220 && busy3 > 150 && el < 4.5); if (!ripe) { const [s] = top(q => wide(dead, q, 3)); Arms.hold(w, ang(s)); }
        if (ripe) if ((B.small && A.belly > 780) || (!sunBack && (A.belly > plan.want + 60 || plan.slow >= 2 || el > plan.max || danger))) {
          let a = plan.a; const small = B.small || A.belly < 900 || (B.dread === 'smart' && close < 220); if (small && !B.limp) { const [s] = top(q => wide(near, q, 1) + wide(far, q, 1) * 0.7 + dead[q] * 0.1); a = ang(s) + gauss() * 0.08 * slow; }
          if (B.limp) A.belly = Math.min(A.belly, 11); if (B.gather === 'random') a = r() * TAU; Arms.hold(w, a); if (A.belly > 12) thrown.push(A.belly); const v = B.small || (B.dread === 'smart' && close < 220) || B.dread === undefined ? 1100 : A.belly > 900 ? 0 : 900 / slow; Arms.release(w, { vx: Math.cos(a) * v, vy: Math.sin(a) * v }); plan = null; finger = 0.25 * slow;
        }
      }
    } else if (finger <= 0 && A.grace <= 0) {
      let did = false;
      if (B.gather && B.gather !== 'random' && B.gather !== 'forever') { const [s, v] = top(q => wide(leak, q, 3)); if (v > 14) { plan = { t: w.t, at: w.t, last: A.belly, slow: 0, a: ang(s), want: 160, max: 0.7 }; Arms.hold(w, plan.a); did = true; } }
      if (!did && B.hand && B.hand !== 'blind' && leakBig[0] && A.since >= 0) { Arms.tap(w, leakBig[1], leakBig[2]); beatErr = gauss() * 0.05; finger = 0.1 * slow; tapAt = 1.1; did = true; }
      if (B.hand && !did && A.bare <= 0) {                                                  // the hand first: it is a clock
        const ready = A.since >= 0; if (B.hand === 'mash') { const p = spot(); if (p) Arms.tap(w, p[0], p[1]); finger = 0.13; did = true; }
        else if (B.hand === 'beat' && A.since >= beatErr && (A.since < 0.12 || ready)) { let p = null; for (const G of A.guns) if (G.jam > 0.8) p = [G.x, G.y]; p = p || spot(); if (p) { Arms.tap(w, p[0], p[1]); chainMax = Math.max(chainMax, A.beat); beatErr = gauss() * 0.05; finger = 0.1; did = true; } }
        else if ((B.hand === 'loose' || B.hand === 'blind') && ready && tapAt <= 0) { let p = null; if (B.hand === 'loose') for (const G of A.guns) if (G.jam > 0.8) p = [G.x, G.y]; p = p || spot(B.hand === 'blind'); if (p) { Arms.tap(w, p[0], p[1]); tapAt = 1 + 0.15 + r() * 0.7 * slow; finger = 0.15 * slow; did = true; } }
      }
      if (!did && B.gather) {
        const hungry = B.gather === 'forever' || (B.gather === 'random' ? r() < 0.02 : 0);
        if (hungry) { plan = { t: w.t, at: w.t, last: A.belly, slow: 0, a: r() * TAU, want: 1e9, max: B.gather === 'forever' ? 1e9 : 0.5 + r() * 3 }; Arms.hold(w, plan.a); }
        else if (B.gather !== 'random') {
          const loose = B.gather === 'loose'; let all = 0, busy = 0, busy2 = 0; for (let q = 0; q < S; q++) { all += dead[q]; busy += come[q]; busy2 += near[q]; }
          const [s, v] = top(q => wide(dead, q, 3) - (loose ? 0 : wide(come, q, 4) * 1.5)); let sun = B.juggle && busy < 150 && A.suns.find(b => b.t > 0.9 && b.m > 150 && Math.hypot(b.x, b.y) < 520); const terr = !B.small && !loose && all > 1300 && v > 420 && busy > 350;
          if (sun) { plan = { t: w.t, at: w.t, last: A.belly, slow: 0, a: Math.atan2(sun.y, sun.x), want: 850, max: 3 }; Arms.hold(w, plan.a); }
          else if (terr || v > (loose ? 90 : busy > 150 ? 400 : 200)) { plan = { t: w.t, at: w.t, last: A.belly, slow: 0, a: ang(s), want: terr ? 930 : loose ? 200 + r() * 300 : 600, max: terr ? 4 : 1.3 }; Arms.hold(w, plan.a); }
        }
      }
      if (!plan && !did && B.slide && w.t > slideAt) {
        slideAt = w.t + 0.35 * slow; const smart = B.slide === 'smart';
        if (!smart) { if (r() < 0.3) { Arms.slide(w, r() * 15 | 0, r() * TAU); finger = 0.3; } }
        else {                                                              // two dangers at most: the doom gun and friends to the worse one, the rest to the other
          const T = q => wide(come, q, 1) + wide(far, q, 1) * 0.25 + wide(near, q, 1) * 0.3, [p1, v1] = top(T), [p2, v2] = top(q => Math.abs(War.turn(ang(q) - ang(p1))) < 0.9 ? -1 : T(q)); let best = 0.3, g = null, to = 0;
          if (v1 > 40) [[3, 0, 0], [2, 0, 0.27], [2, 1, 0], [1, 0, -0.24], [1, 1, 0.2], [1, 0, 0.45], [1, 1, -0.2]].reduce((used, [k, w2, o]) => { const p = w2 && v2 > 40 && v2 > v1 * 0.25 ? p2 : p1, a = ang(p) + o; let G = null, bd = 9; for (const x of A.guns) if (x.kind === k && !used.includes(x.i)) { const d = Math.abs(War.turn(x.want - a)); if (d < bd) { bd = d; G = x; } } used.push(G.i); const gain = (bd - 0.4) * [1, 1.5, 2.6, 4][k] * (p === p2 ? v2 / v1 : 1); if (gain > best && w.t > settled[G.i]) { best = gain; g = G; to = a; } return used; }, []);
          if (g) { settled[g.i] = w.t + 1.8 * slow; Arms.slide(w, g.i, to + gauss() * 0.1 * slow); finger = 0.28 * slow; }
        }
      }
    }
    const t0 = process.hrtime.bigint(); War.step(w, dt); ms += Number(process.hrtime.bigint() - t0) / 1e6; steps++; w.heard.length = 0; childMin = Math.min(childMin, w.children);
    if (steps % 40 === 0) { for (let j = 0; j < w.n; j += 17) if (!isFinite(w.x[j] + w.y[j])) throw Error('nan'); const R = A.guns.filter(g => !g.up).map(g => ({ k: g.kind, a: ((g.a % TAU) + TAU) % TAU })).sort((x, y) => x.a - y.a); for (let j = 0; j < R.length; j++) { const g = R[j], h = R[(j + 1) % R.length], gap = h.a - g.a + (j === R.length - 1 ? TAU : 0); if (gap < Arms.HALF[g.k] + Arms.HALF[h.k] - 0.002) A.over = (A.over || 0) + 1; } }
    if (watch && steps % (+process.env.EVERY || 400) === 0) console.log(w.t.toFixed(0), A.holding ? 'H' : A.grace > 0 ? 'T' : A.bare > 0 ? 'B' : '.', 'belly', A.belly | 0, 'her', w.her.toFixed(0), 'left', w.left, 'theirs', w.theirs, 'ours', w.ours, 'child', w.children | 0, 'dead', w.dl.reduce((a, b) => a + b, 0), 'inside', (() => { const L = [0,0,0,0,0,0]; for (let i = 0; i < w.n; i++) if (w.team[i] && Math.hypot(w.x[i], w.y[i]) < 150) L[w.size[i]]++; return L.slice(1).join('/'); })(), 'come', come.reduce((a, b) => a + b, 0) | 0, 'blind', A.guns.reduce((a, g) => a + g.blind / 15, 0).toFixed(2), JSON.stringify(A.took));
  }
  Arms.step = real; const T = A.took, k = Math.max(1, w.kills), avg = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0;
  return { won: w.state === 'won' ? 1 : 0, t: w.t, her: w.her, kills: w.kills, gun: T.gun / k, hand: T.hand / k, sun: T.sun / k, arms: T.arms / k, dread: T.dread / k, kids: 1 - (T.gun + T.hand + T.sun + T.arms + T.dread) / k, lost: w.lost, home: w.home, suns: A.bodies.throws, size: avg(thrown), peak, terrors: A.bodies.terrors, per: avg(dk), catches: A.bodies.catches, drops: A.bodies.drops, jams: A.bodies.jams, beat: chainMax, child: childMin, over: A.over || 0, ms: ms / steps, arms_ms: armsMs / steps };
}
module.exports = { fight, BOTS };
function load() { const d = path.join(__dirname, '..'); require(process.env.WAR || d + '/war.js'); require(process.env.ARMS || d + '/arms.js'); require(process.env.MIND || d + '/mind.js'); }
if (!isMainThread) { load(); parentPort.on('message', m => parentPort.postMessage({ ...m, out: fight(m.bot, m.seed, +process.env.CAP || 600) })); }
else if (require.main === module) {
  if (process.argv[2] === 'watch') { load(); console.log(fight(process.argv[3], +process.argv[4] || 7, +process.env.CAP || 600, true)); }
  else {
    const n = +process.argv[2] || 4, bots = process.argv[3] ? process.argv[3].split(',') : Object.keys(BOTS), jobs = [], got = {}; for (let i = 0; i < n; i++) for (const b of bots) jobs.push({ bot: b, seed: i * 31 + 7 }); let left = jobs.length;
    const cols = ['won', 't', 'her', 'kills', 'gun', 'hand', 'sun', 'arms', 'dread', 'kids', 'lost', 'home', 'suns', 'size', 'peak', 'terrors', 'per', 'catches', 'drops', 'jams', 'child', 'over', 'ms', 'arms_ms'], f = (c, v) => /^(won|gun|hand|sun|arms|dread|kids)$/.test(c) ? (v * 100).toFixed(0) + '%' : /ms/.test(c) ? v.toFixed(2) : /terrors|catches|drops|jams|over|suns/.test(c) ? v.toFixed(1) : v.toFixed(0);
    const show = () => { console.log(['bot'.padEnd(12), ...cols.map(c => c.padStart(8))].join('')); for (const b of bots) { const L = got[b] || []; if (L.length) console.log([b.padEnd(12), ...cols.map(c => f(c, L.reduce((a, o) => a + o[c], 0) / L.length).padStart(8))].join('')); } };
    for (let c = 0; c < Math.min(+process.env.CORES || os.cpus().length, jobs.length); c++) { const k = new Worker(__filename, { env: process.env }); const next = () => { const j = jobs.shift(); if (j) k.postMessage(j); else k.terminate(); }; k.on('message', m => { (got[m.bot] = got[m.bot] || []).push(m.out); if (--left === 0) show(); next(); }); k.on('error', e => { console.error(e); process.exit(1); }); next(); }
  }
}
