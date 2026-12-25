// Runs the whole fight without drawing. node team/bench.js [runs]. She plays herself with a simple bot.
require('../war.js');require('../arms.js');require('../mind.js');const {War,Arms}=globalThis;
function rng(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
// skill: 0 does nothing, 1 clumsy, 2 decent, 3 good
function run(seed,skill,souls,cap){const w=War.make({random:rng(seed),souls:souls||9000}),r=rng(seed+99),A=w.arms;let hold=0,wait=2,slide=0,log=[],ms=0,k=0;
 const score=a=>{let live=0,dead=0;for(let i=0;i<w.n;i+=2)if(w.team[i]&&w.hp[i]>0){const d=Math.hypot(w.x[i],w.y[i]);if(d<430&&(w.x[i]*Math.cos(a)+w.y[i]*Math.sin(a))/d>.8)live+=War.MASS[w.size[i]]}for(let i=0;i<w.dn;i+=3)if(w.dl[i]>0){const d=Math.hypot(w.dx[i],w.dy[i]);if(d<390&&(w.dx[i]*Math.cos(a)+w.dy[i]*Math.sin(a))/d>.75)dead+=War.MASS[w.ds[i]]}return[live,dead]};
 while(w.state==='play'&&w.t<(cap||900)){const dt=1/40;
  if(skill){wait-=dt;if(A.holding){hold-=dt;if(hold<=0){if(skill>1){let b=-1,ba=A.look;for(let a=0;a<6.28;a+=.35){const s=score(a)[0];if(s>b){b=s;ba=a}}Arms.hold(w,ba)}Arms.release(w);wait=[0,3,1.4,.6][skill]*(.6+r()*.8)}}
   else if(wait<=0){let b=-1,ba=0;for(let a=0;a<6.28;a+=.35){const[l,d]=score(a);const s=d+(skill>1?l*.1:0)+r()*20;if(s>b){b=s;ba=a}}Arms.hold(w,ba);hold=[0,1.2,1.8,2.2][skill]}
   if(skill>1&&A.handReady>=1&&r()<dt*(skill===3?3:1)){let b=0,bx=0,by=0;for(let q=0;q<30;q++){const i=r()*w.n|0;if(!w.team[i])continue;let s=0;War.near(w,w.x[i],w.y[i],46,j=>s+=w.team[j]?War.MASS[w.size[j]]:-2);if(Math.hypot(w.x[i],w.y[i])<260)s*=1.6;if(s>b){b=s;bx=w.x[i];by=w.y[i]}}if(b>4)Arms.tap(w,bx,by)}
   slide-=dt;if(skill>1&&slide<=0){slide=skill===3?1.2:3;let b=-1,ba=0;for(let a=0;a<6.28;a+=.35){const s=score(a)[0];if(s>b){b=s;ba=a}}const big=A.guns.filter(g=>g.kind>1).sort((p,q)=>Math.abs(War.turn(q.a-ba))-Math.abs(War.turn(p.a-ba)))[0];if(big)Arms.slide(w,big.i,ba+(r()-.5)*.5)}}
  const t0=process.hrtime.bigint();War.step(w,dt);ms+=Number(process.hrtime.bigint()-t0)/1e6;k++;w.heard.length=0;for(let j=0;j<w.n;j+=37)if(!isFinite(w.x[j]+w.y[j]))throw Error('nan');if(k%1200===0)log.push(Math.round(w.her))}
 return{state:w.state,t:Math.round(w.t),her:Math.round(w.her),left:w.left,theirs:w.theirs,kills:w.kills,lost:w.lost,home:w.home,ms:+(ms/k).toFixed(2),her30s:log.join(' ')}}
module.exports={run,rng};
if(require.main===module){const n=+process.argv[2]||3;for(const s of[0,1,2,3])for(let i=0;i<n;i++)console.log('skill',s,JSON.stringify(run(i*31+7,s)))}
