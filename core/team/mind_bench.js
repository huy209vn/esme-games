// Whole fights for the enemy's mind. node team/mind_bench.js [runs per skill] [skills like 0123] [level] [arms file] [souls]
// The bots are the same as in bench.js. This one also looks at plans, sides, quiet moments, crowd size and cost.
const cp = require('child_process'), path = require('path'), core = path.join(__dirname, '..');
require(core + '/war.js'); require(path.resolve(process.argv[5] && process.argv[5] !== '-' ? process.argv[5] : core + '/arms.js')); require(process.env.MIND ? path.resolve(process.env.MIND) : core + '/mind.js');
const { War, Arms, Mind } = globalThis;
function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Watches a fight from inside Mind.step, so it works with any bot.
function watch(o, play) {
  const S = { her: [], pop: [], danger: [], thoughts: [], horns: 0, quiet: [], q: 0, top: 0, mind: 0, mindMax: 0, k: 0 }, step0 = Mind.step; let w = null;
  Mind.step = (a, dt) => {
    if (!w) { w = a; if (o.temper) { w.mind.temper = o.temper; w.mind.T = Mind.TEMPERS[o.temper]; } } w.level = o.level === undefined ? 1 : o.level; if (o.each) o.each(w, S.k);
    const t0 = process.hrtime.bigint(), h0 = w.heard.length; step0(a, dt); const ms = Number(process.hrtime.bigint() - t0) / 1e6; S.mind += ms; if (ms > S.mindMax) S.mindMax = ms; S.k++;
    for (let i = h0; i < w.heard.length; i++) { const e = w.heard[i]; if (e.type === 'thought') S.thoughts.push([+w.t.toFixed(1), w.mind.plan, w.mind.thought]); if (e.type === 'horn') S.horns++; } if (w.theirs > S.top) S.top = w.theirs;
    if (S.k % 20 === 0) { S.her.push(w.her); S.pop.push(w.theirs); S.danger.push(w.mind.danger); let c = 0; for (let j = 0; j < w.n; j += 3) if (w.team[j] && w.x[j] * w.x[j] + w.y[j] * w.y[j] < 270400) c += 3; if (c < 40) S.q += .5; else if (S.q) { if (S.q >= 1.5) S.quiet.push(S.q); S.q = 0; } }
  };
  const t0 = process.hrtime.bigint(); try { play(); } finally { Mind.step = step0; } const M = w.mind; M.plans.concat(M.waiting).forEach(p => M.log.push({ name: p.name, a: p.a, t0: p.t0, t1: w.t, sent: p.sent, hurt: p.bands.reduce((a, b) => a + b.hurt, 0), v: 0, her: w.her, open: true }));
  let bite = 0; w.mobs.forEach(m => { bite += m.hurt; }); return { seed: o.seed, skill: o.skill, state: w.state, t: w.t, w, S, ms: Number(process.hrtime.bigint() - t0) / 1e6 / S.k, mind: S.mind / S.k, log: M.log, temper: M.temper };
}
// By default the bots of arms_bench.js play her, because they know her newest rules. OLD=1 uses the four bots of bench.js.
const SKILL = (process.env.BOTS || 'nothing,clumsy,good,best').split(','), OLD = process.env.OLD || !require('fs').existsSync(__dirname + '/arms_bench.js');
function run(seed, skill, o) {
  o = Object.assign({ seed, skill }, o); process.env.SOULS = o.souls || 12000;
  return watch(o, () => OLD ? old(seed, skill, o.souls || 12000, o.cap) : require(process.env.ARMSBENCH || './arms_bench.js').fight(SKILL[skill], seed, o.cap || 900));
}
function old(seed, skill, souls, cap) {
  const w=War.make({random:rng(seed),souls:souls||9000}),r=rng(seed+99),A=w.arms;let hold=0,wait=2,slide=0,log=[],ms=0,k=0;
 const score=a=>{let live=0,dead=0;for(let i=0;i<w.n;i+=2)if(w.team[i]&&w.hp[i]>0){const d=Math.hypot(w.x[i],w.y[i]);if(d<430&&(w.x[i]*Math.cos(a)+w.y[i]*Math.sin(a))/d>.8)live+=War.MASS[w.size[i]]}for(let i=0;i<w.dn;i+=3)if(w.dl[i]>0){const d=Math.hypot(w.dx[i],w.dy[i]);if(d<390&&(w.dx[i]*Math.cos(a)+w.dy[i]*Math.sin(a))/d>.75)dead+=War.MASS[w.ds[i]]}return[live,dead]};
 while(w.state==='play'&&w.t<(cap||900)){const dt=1/40;
  if(skill){wait-=dt;if(A.holding){hold-=dt;if(hold<=0){if(skill>1){let b=-1,ba=A.look;for(let a=0;a<6.28;a+=.35){const s=score(a)[0];if(s>b){b=s;ba=a}}Arms.hold(w,ba)}Arms.release(w);wait=[0,3,1.4,.6][skill]*(.6+r()*.8)}}
   else if(wait<=0){let b=-1,ba=0;for(let a=0;a<6.28;a+=.35){const[l,d]=score(a);const s=d+(skill>1?l*.1:0)+r()*20;if(s>b){b=s;ba=a}}Arms.hold(w,ba);hold=[0,1.2,1.8,2.2][skill]}
   if(skill>1&&A.handReady>=1&&r()<dt*(skill===3?3:1)){let b=0,bx=0,by=0;for(let q=0;q<30;q++){const i=r()*w.n|0;if(!w.team[i])continue;let s=0;War.near(w,w.x[i],w.y[i],46,j=>s+=w.team[j]?War.MASS[w.size[j]]:-2);if(Math.hypot(w.x[i],w.y[i])<260)s*=1.6;if(s>b){b=s;bx=w.x[i];by=w.y[i]}}if(b>4)Arms.tap(w,bx,by)}
   slide-=dt;if(skill>1&&slide<=0){slide=skill===3?1.2:3;let b=-1,ba=0;for(let a=0;a<6.28;a+=.35){const s=score(a)[0];if(s>b){b=s;ba=a}}const big=A.guns.filter(g=>g.kind>1).sort((p,q)=>Math.abs(War.turn(q.a-ba))-Math.abs(War.turn(p.a-ba)))[0];if(big)Arms.slide(w,big.i,ba+(r()-.5)*.5)}}
  const t0=process.hrtime.bigint();War.step(w,dt);ms+=Number(process.hrtime.bigint()-t0)/1e6;k++;w.heard.length=0;for(let j=0;j<w.n;j+=37)if(!isFinite(w.x[j]+w.y[j]))throw Error('nan');if(k%1200===0)log.push(Math.round(w.her))}
 return{state:w.state,t:Math.round(w.t),her:Math.round(w.her),left:w.left,theirs:w.theirs,kills:w.kills,lost:w.lost,home:w.home,ms:+(ms/k).toFixed(2),her30s:log.join(' ')}}
module.exports = { run, rng };
// one run squeezed into plain numbers, so that it can come back from another thread
function small(o) { return { seed: o.seed, skill: o.skill, state: o.state, t: o.t, ms: o.ms, mind: o.mind, temper: o.temper, log: o.log.map(p => ({ name: p.name, a: p.a, t0: p.t0, sent: p.sent, hurt: p.hurt, open: p.open })), her: o.w.her, left: o.w.left, mobs: o.w.mobs.length, S: o.S }; }
if (process.env.CHILD) process.on('message', j => process.send(small(run(j.seed, j.skill, j))));
else if (require.main === module) {
  const n = +process.argv[2] || 4, skills = (process.argv[3] || '0123').split('').map(Number), level = process.argv[4] === undefined || process.argv[4] === '-' ? 1 : +process.argv[4], souls = +process.argv[6] || 12000, all = [], jobs = [];
  for (let i = 0; i < n; i++) for (const s of skills) jobs.push({ seed: i * 31 + 7, skill: s, level, souls, temper: process.env.TEMPER });
  let left = jobs.length; for (let c = 0; c < (+process.env.CORES || 2); c++) { const k = cp.fork(__filename, process.argv.slice(2), { env: Object.assign({}, process.env, { CHILD: '1' }) }), next = () => { const j = jobs.shift(); if (j) k.send(j); else k.disconnect(); }; k.on('message', o => { all.push(o); if (--left === 0) show(); next(); }); k.on('exit', c => { if (c) process.exit(1); }); next(); }
  const med = a => { a = a.slice().sort((p, q) => p - q); return a.length ? a[a.length >> 1] : 0; };
  function show() {
    all.sort((p, q) => p.skill - q.skill || p.seed - q.seed); for (const s of skills) {
      const L = all.filter(o => o.skill === s), won = L.filter(o => o.state === 'won').length, ts = L.map(o => o.t), drops = [], fall = [], rise = [];
      if (process.env.V) L.forEach(o => console.log(s, o.temper, o.state, o.t.toFixed(0), 'left', o.left, o.S.her.filter((_, j) => j % 20 === 19).map(Math.round).join(' '), '|', o.log.map(p => p.name + ':' + p.hurt.toFixed(0) + (p.open ? '*' : '')).join(' ')));
      L.forEach(o => { const h = o.S.her; let big = 0, sum = 0, worst = 0, up = 0; for (let j = 20; j < h.length; j += 20) { const d = h[j - 20] - h[j]; if (d > 0) sum += d; else up -= d; if (d > 5) big += d; if (d > worst) worst = d; } drops.push(big / Math.max(1, sum)); fall.push(worst); rise.push(up); });
      console.log('skill ' + s + ' level ' + level + ': won ' + won + '/' + n + ', time ' + Math.min(...ts).toFixed(0) + ' / ' + med(ts).toFixed(0) + ' / ' + Math.max(...ts).toFixed(0) + ' s, her at the end ' + med(L.map(o => o.her)).toFixed(0) + ', damage in drops over 5 in 10 s ' + (med(drops) * 100).toFixed(0) + '%, worst 10 s ' + med(fall).toFixed(0) + ', healed ' + med(rise).toFixed(0) + ', quiet ' + med(L.map(o => o.S.quiet.length)) + ' times, ' + med([].concat(...L.map(o => o.S.quiet))).toFixed(1) + ' s (longest ' + Math.max(0, ...[].concat(...L.map(o => o.S.quiet))).toFixed(1) + '), most red alive ' + Math.max(...L.map(o => o.S.top)) + ', step ' + med(L.map(o => o.ms)).toFixed(2) + ' ms, mind ' + med(L.map(o => o.mind)).toFixed(3) + ' ms (worst ' + med(L.map(o => o.S.mindMax)).toFixed(1) + '), mobs ' + Math.max(...L.map(o => o.mobs)));
    }
    const P = {}, Q = {}, sides = new Array(12).fill(0); all.forEach(o => { Q[o.temper] = Q[o.temper] || [0, 0]; Q[o.temper][0]++; if (o.state === 'won') Q[o.temper][1]++; o.log.forEach(p => { const q = P[p.name] = P[p.name] || { n: 0, hurt: 0, sent: 0, hit: 0 }; q.n++; q.hurt += p.hurt; q.sent += p.sent; if (p.hurt > 4) q.hit++; if (p.name !== 'hello') sides[Math.floor(((p.a / 6.28319) % 1 + 1) * 12) % 12]++; }); });
    console.log('plan      used  souls  hurt each  hurt/100 souls  landed'); Object.keys(P).sort((a, b) => P[b].n - P[a].n).forEach(k => { const q = P[k]; console.log(k.padEnd(9), String(q.n).padStart(4), String(Math.round(q.sent / q.n)).padStart(6), (q.hurt / q.n).toFixed(1).padStart(9), (q.hurt / Math.max(1, q.sent) * 100).toFixed(2).padStart(12), String(Math.round(q.hit / q.n * 100)).padStart(9) + '%'); });
    console.log('sides (from the right, clockwise)', sides.join(' ')); console.log('tempers (runs, she won)', JSON.stringify(Q));
  }
}
