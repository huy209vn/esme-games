/*
  Come Home: the other side's mind.
  They used to be her children. They have a fixed number of souls and no waves. They look at her, make a plan, try it, and remember.

  How it is built, from top to bottom:
    WORDS     what they think out loud
    TEMPERS   who they are this run
    senses    what they can see, always a little late, never the truth right now
    bands     groups of people. One band has one mob per body size, so that everybody in it walks at the same speed
    PLANS     every plan is a generator: do something, yield how long to wait, do the next thing
    choosing  what fits what they see + what worked on this player + who they are + a little luck
  Words used here: a "side" is an angle around her, "far" (M.safe) is the ring where her guns stop reaching.
*/
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, TICK = 0.1, SIDES = 24, CROWD = 3750;
  //           nothing little shield beast walker titan
  var GAP = [0, 6.6, 11.5, 20, 36, 66], TOP = [0, 74, 52, 82, 33, 17], THREAT = [0, 1, 2.4, 6, 26, 90];

  /* ---------------------------------------------------------------- words */
  // Only this file decides when they lie. {from} becomes "from the left" and so on.
  var WORDS = {
    open: ['mother. we found you.', 'we walked so long, and there is your light.', 'there you are. you look the same.', 'she has not opened her eyes. good.', 'do you remember us? we remember you.'],
    openpatient: ['no hurry. we have waited longer than this.', 'sit down. look at her a while first.'],
    openreckless: ['there she is. run. just run.', 'we cannot wait any more. there is her light.'],
    openliar: ['we only came to look.', 'we do not want anything, mother. keep your eyes closed.'],
    openproud: ['we are coming in by the front door.', 'stand up straight. she is looking.'],
    openshy: ['stay back. let us just look at her first.', 'she is so bright. do not go close yet.'],
    lull: ['listen. she is humming.', 'let her rest. let her think we left.', 'be quiet a while.', 'what did we do wrong, mother?', 'think. think. she must have a door.', 'does she know it is us?', 'stay where the light ends.', 'she used to count us at night. one, two, three.', 'it is so quiet near her.'],
    lullpatient: ['she is getting tired. we are not.', 'we can stand here all night.'],
    lullreckless: ['why are we standing? why are we standing?', 'enough. again. come on.'],
    lullliar: ['we are going home now. goodbye, mother.', 'we are so tired. we will not come again.', 'there is nobody behind you.'],
    lullproud: ['lift your heads. she can still see us.', 'we do not hide from our own mother.'],
    lullshy: ['maybe she does not want us.', 'stay small. stay far.'],
    from: ['we will come {from}.', 'she is not looking {from}.', '{from}. quietly.', 'the light is thin {from}.'],
    tide: ['wait for the others. hold hands.', 'all of us on one side, like the sea.', 'closer together. closer.', 'not yet. not yet.'],
    tidego: ['now. home. now.', 'run, and do not stop.', 'everyone who misses her, run.'],
    ram: ['stay behind the big ones.', 'the tall ones will stand in the rain for us.', 'walk in his shadow.'],
    ramgo: ['now, out from behind them. run.', 'the tall ones opened the way. go, go.'],
    horns: ['the ones with horns go first. they were always angry.', 'let the angry ones through.'],
    hornsgo: ['follow the horns.', 'they made a hole. go in.'],
    round: ['not here. walk around.', 'everyone has a back. she has a back.', 'keep walking. she will stop looking.'],
    roundgo: ['here. this is the place.', 'stop. turn. now.'],
    spiral: ['we used to dance around you like this.', 'round and round, and a little closer.'],
    spiralgo: ['closer. closer. closer.'],
    snow: ['be like snow. fall everywhere.', 'do not stand close together. she throws suns.', 'each one alone. she cannot hold us all.'],
    needles: ['a few of you go. we will watch.', 'touch her everywhere. find where she is soft.', 'little steps, all around her.'],
    needlesgo: ['that one almost reached her. there. go there.', 'did you see? there is a hole.'],
    needlesno: ['no hole. not one.', 'she is closed all the way around.'],
    shade: ['there is shade behind the stone.', 'hide. she cannot call who she cannot see.', 'from stone to stone. hold your breath.'],
    shadego: ['out of the shade. all together.', 'now, before she turns.'],
    watch: ['do not move. let her move first.', 'wait until she throws.', 'watch her arms. only her arms.'],
    watchgo: ['her arms are empty. go.', 'she threw it. now, now.', 'she looked away.'],
    watchno: ['she will not blink. she never did.', 'she is waiting for us too.'],
    pull: ['make her turn the heavy ones over here.', 'look at us, mother. only at us.', 'make noise. be brave. be seen.'],
    pullgo: ['she turned. good mother. go, the rest of you.', 'the other side is dark now. go.'],
    pullno: ['she did not turn. she knows us.', 'she did not fall for it. she raised us, after all.'],
    feintgo: ['you looked. you always look.', 'not there, mother. here.', 'that was not us. this is us.'],
    saint: ['wake him. he remembers her best.', 'he carried us when she stopped.', 'walk slowly. he is old.', 'stay close to him. he is so tall.'],
    saintgo: ['he is close enough. run past his feet.', 'he can see her face. go, go.'],
    saintdown: ['he fell. he was so close.', 'stay with him. do not leave him alone.'],
    ring: ['make a circle, like when you told us stories.', 'everywhere she looks, us.', 'hold hands all the way around.'],
    ringstep: ['one step closer.', 'nobody run. walk. together.'],
    ringgo: ['close it.', 'now everyone. everyone at once.'],
    road: ['all in one place. make a wall for the others.', 'leave the others something to hide behind.', 'keep going to the same spot. do not ask.'],
    roadgo: ['behind the wall now. she cannot see over it.', 'they made a road for us. walk on it.'],
    roadno: ['she picked them all up. so gently.', 'she cleaned it all away. she was always tidy.'],
    embrace: ['two arms, like hers.', 'this time we will hold you.'],
    embracego: ['close our arms.', 'hold her. hold her.'],
    move: ['she saw us. walk.', 'her guns are moving. so are we.', 'not here any more. come.'],
    part: ['she is aiming. step aside, step aside.', 'open up. let it go through.'],
    door: ['the door is open. everyone, the door is open.', 'they are in. follow them, follow them.'],
    again: ['again. the same way.', 'once more. exactly like that.'],
    good: ['we touched her dress.', 'she is warm. did you feel it?', 'she felt that. she knows we are here.', 'almost. we could hear her breathing.'],
    bad: ['back. back. not like this.', 'it is too bright there. come away.', 'we lost so many. be quiet a while.', 'that was wrong. think of something else.'],
    badproud: ['nobody turns around. nobody.', 'we stood up straight. good.'],
    badreckless: ['so what. again.', 'too slow. faster next time.'],
    sun: ['so many of us, inside that sun.', 'she made it out of us.', 'do not look into the light.'],
    follow: ['she always looks where we shout.', 'one loud voice, and she turns. remember that.'],
    nofollow: ['she does not listen to noise any more.', 'she keeps still when we shout. careful.'],
    dirty: ['she leaves the fallen where they lie. good shade.', 'she forgets to pick us up.'],
    clean: ['she takes every fallen one home. there is no shade here.'],
    back: ['she never looks behind her.', 'there is a side she never looks at.'],
    heavy: ['the heavy ones always stand in the same place.'],
    thin: ['her light is thin now.', 'one more. one more and she opens her arms.', 'she is shaking. be gentle. be quick.'],
    few: ['there are not many of us left.', 'count us. no, do not count us.'],
    last: ['everyone. even the small ones.', 'so this is all of us. hold hands.', 'if we cannot come home, let us come close.'],
    eyes: ['her eyes. do not look at her eyes.', 'mother? mother, stop.', 'that is not how she looked at us.', 'cover your face.'],
    bare: ['she closed her eyes. she is alone now.', 'her lights went out. go to her.', 'she is tired now. now.'],
    mercy: ['wait. wait. she is hurt.', 'we did not want this. stop a moment.', 'give her a moment. she was good to us once.'],
    one: ['one of us could not wait.', 'come back. it is too early.', 'let them go. they miss her so much.'],
    open3: ['her arms are open. go to them.'],
    end: ['i can see her face.', 'is that you, mother?', 'just a little further.']
  };
  var FROM = ['from the right', 'from below', 'from the left', 'from above'];

  /* -------------------------------------------------------------- tempers */
  // lull: how long they think between plans. size: how many go at once. wait: patience before a rush. speed: how fast they walk.
  // enough: how much of her health may go in a few seconds before they are ashamed and step back. turn: how easily they run away. lie: how often the thought is a lie. guns: how much they avoid her guns (below 0 they walk at them).
  // luck: how much chance is in a choice. two: how often a second plan starts on top of the first. likes: plans they are fond of.
  var TEMPERS = {
    patient: { enough: 30, lull: 1.35, size: 1.2, wait: 1.45, speed: 0.94, turn: 0.65, lie: 0.1, guns: 1, luck: 0.35, two: 0.2, likes: { ring: 1, watch: 0.9, road: 0.8, pull: 0.6, saint: 0.4, shade: 0.3, horns: -0.6, snow: -0.3 } },
    reckless: { enough: 40, lull: 0.6, size: 0.88, wait: 0.35, speed: 1.16, turn: 0.06, lie: 0.05, guns: 0.45, luck: 0.7, two: 0.5, likes: { tide: 0.9, horns: 1, snow: 0.6, embrace: 0.6, needles: 0.1, watch: -0.9, ring: -0.3, shade: -0.6, road: -0.3 } },
    liar: { enough: 34, lull: 0.95, size: 1, wait: 1, speed: 1.03, turn: 0.5, lie: 0.6, guns: 1.1, luck: 0.45, two: 0.3, likes: { feint: 1.2, pull: 1, round: 0.8, watch: 0.3, tide: -0.5, ram: -0.4 } },
    proud: { enough: 36, lull: 1.05, size: 1.12, wait: 0.7, speed: 0.92, turn: 0, lie: 0, guns: -0.3, luck: 0.35, two: 0.25, likes: { ram: 1.1, saint: 1.1, tide: 0.5, ring: 0.3, horns: 0.5, embrace: 0.3, feint: -1.3, shade: -1.1, needles: -0.6 } },
    shy: { enough: 24, lull: 0.95, size: 1, wait: 1.1, speed: 1.05, turn: 0.95, lie: 0.05, guns: 1.35, luck: 0.4, two: 0.45, likes: { shade: 1.1, needles: 1, watch: 0.6, round: 0.6, snow: 0.5, spiral: 0.2, saint: -0.7, ram: -0.4, tide: -0.2 } }
  };
  // w.level 0, 1, 2. late: seconds before they notice something. look: seconds between two good looks at her guns.
  var LEVELS = [
    { late: 1.5, look: 5.5, size: 0.72, lull: 1.45, blur: 0.8, two: 0.3, enough: 0.7 },
    { late: 0.85, look: 3, size: 1, lull: 1, blur: 0.4, two: 1, enough: 1 },
    { late: 0.5, look: 1.6, size: 1.22, lull: 0.75, blur: 0.15, two: 1.6, enough: 1.6 }
  ];

  /* --------------------------------------------------------------- basics */
  function turn(d) { while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }
  function off(a, b) { return Math.abs(turn(a - b)); }
  function side(a) { return Math.floor(((a / TAU) % 1 + 1) * SIDES + 0.5) % SIDES; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rnd(w, a, b) { return a + w.random() * (b - a); }
  function pick(w, L) { return L[Math.floor(w.random() * L.length)]; }
  function level(w) { return LEVELS[clamp(w.level === undefined ? 1 : w.level | 0, 0, 2)]; }
  // How far out somebody must start so that no phone (620 x 1170) and no computer (1370 x 820) sees them pop up. Tall ones need more room below.
  function edge(a, size) {
    var c = Math.abs(Math.cos(a)) + 1e-4, s = Math.sin(a), t = Math.abs(s) + 1e-4, tall = s > 0 ? root.War.TALL[size] : 0;
    return Math.max(700, 34 + Math.max(Math.min(685 / c, (410 + tall) / t), Math.min(310 / c, (585 + tall) / t)));
  }

  function mob(w, o) {
    var M = w.mind, m, k;
    if (M && M.free && M.free.length) m = w.mobs[M.free.pop()]; else { m = { id: w.mobs.length }; w.mobs.push(m); }
    m.goal = 'her'; m.gx = m.gy = 0; m.r = 420; m.dir = 1; m.pace = 1; m.lead = -1; m.lx = m.ly = 0; m.sent = m.dead = m.hurt = 0; m.born = w.t; m.size = 1; m.band = null;
    for (k in o) m[k] = o[k]; return m;
  }

  function make(w) {
    var names = Object.keys(TEMPERS), T = names[Math.floor(w.random() * names.length)], M = w.mind = {
      thought: '', temper: T, danger: 0, plan: '', T: TEMPERS[T], log: [],
      free: [], bands: [], plans: [], waiting: [], gate: [], promised: 0, tick: 0, clock: 0, rest: 0.6, opened: false, over: false,
      safe: 600, nerve: 1, par: 0.9, count: 0, last: '', lastSide: 0, tense: 0,
      score: {}, sides: new Float32Array(SIDES), used: {}, said: {}, saidAt: -9, next: null,
      // habits of this player, 0 to 1, all start at "no idea"
      habit: { follow: 0.5, sun: 0.4, clean: 0.5 }, told: {},
      // what they believe
      gun: new Float32Array(SIDES), cover: new Float32Array(SIDES), scar: new Float32Array(SIDES), eye: new Float32Array(SIDES), fear: new Float32Array(12), heavy: 0, heavyA: 0, lookIn: 0, hole: 0, piles: [],
      past: [], now: { t: 0, holding: false, look: 0, belly: 0, hand: 1, grace: 0, bare: 0, hush: 0 }, eyesAt: -99, dark: -99, still: 0, itch: 9, mercy: false, trail: [], trailIn: 0, shameAt: -99, sunAt: -99, sunA: 0, sunBig: 0, heldFor: 0, hurtHer: 100,
      // the great ones are few. when they are gone they are gone
      stock: [0, 1e9, Math.round(w.souls / 6), Math.round(w.souls / 24), Math.round(w.souls / 240), Math.max(1, Math.round(w.souls / 5000))]
    };
    names = Object.keys(PLANS); names.forEach(function (k) { M.score[k] = 0; M.used[k] = -99; });
    M.pool = band(w, null, { n: 0, pool: true, a: 0 });
  }

  /* -------------------------------------------------------------- talking */
  function think(w, key, o) {
    var M = w.mind; o = o || {}; var own = WORDS[key + M.temper], list = own && w.random() < 0.6 ? own : WORDS[key]; if (!list) return;
    var fresh = list.filter(function (s) { return !M.said[s]; }); if (!fresh.length) { if (!o.must) return; fresh = list; }
    var s = pick(w, fresh); if (s.indexOf('{from}') >= 0) { var a = o.a || 0; s = s.replace('{from}', FROM[Math.floor(((a / TAU + 0.125) % 1 + 1) * 4) % 4]); }
    M.next = { s: s, t: w.t, big: !!o.must };
  }
  function speak(w) {
    var M = w.mind, q = M.next; if (!q) return; if (w.t - q.t > (q.big ? 3 : 1.6)) { M.next = null; return; } if (w.t - M.saidAt < 4.2) return;
    M.next = null; if (q.s === M.thought) return; M.said[q.s] = 1; M.thought = w.thought = q.s; M.saidAt = w.t; w.heard.push({ type: 'thought' });
  }
  function horn(w, b, size) { w.heard.push({ type: 'horn', x: b.x, y: b.y, size: size }); }

  /* --------------------------------------------------------------- senses */
  // Quick things: her arms, her hands. They go into a line and come out late.
  function glance(w) {
    var M = w.mind, A = w.arms, late = level(w).late, s; if (!A) return;
    M.past.push({ t: w.t, holding: !!A.holding, look: A.look || 0, belly: A.belly || 0, hand: A.handReady === undefined ? 1 : A.handReady, grace: A.grace || 0, bare: A.bare || 0, hush: A.hush || 0 });
    while (M.past.length > 1 && M.past[1].t <= w.t - late) M.past.shift(); s = M.past[0]; if (s.t > w.t - late) return;
    var old = M.now; M.now = s; M.heldFor = s.holding ? M.heldFor + (s.t - old.t) : 0;
    if (s.grace > 0 && !(old.grace > 0)) { M.eyesAt = w.t; if (w.t - M.saidAt > 1.5) M.saidAt = Math.min(M.saidAt, w.t - 4.2); think(w, 'eyes', { must: true }); }
    if (s.holding) { var k = side(s.look); M.eye[k] += 0.1; M.eye[(k + 1) % SIDES] += 0.05; M.eye[(k + SIDES - 1) % SIDES] += 0.05; }
    if (old.belly > 25 && s.belly < old.belly * 0.4) {        // she threw it
      M.sunAt = w.t; M.sunA = old.look; M.sunBig = old.belly; M.habit.sun += (clamp(old.belly / 700, 0, 1) - M.habit.sun) * 0.3; if (old.belly > 350 && w.random() < 0.5) think(w, 'sun');
    }
  }
  // A good look: where her guns stand, where the fallen lie. Between two looks they believe the old picture, so she can fool them.
  function look(w) {
    var M = w.mind, A = w.arms, L = level(w), i, k, j, hx = 0, hy = 0, hs = 0, all = 0; M.lookIn = L.look * rnd(w, 0.8, 1.25);
    var before = 0, after = 0; for (k = 0; k < SIDES; k++) { before += M.cover[k]; M.gun[k] = 0; M.scar[k] *= 0.8; M.eye[k] *= 0.93; }
    if (A && A.guns) A.guns.forEach(function (G) {
      var p = [1, 1.5, 2.6, 4.5][G.kind] || 1; if (G.jam > 0.5) p *= 0.3; all += p; if (G.kind > 1) { hx += Math.cos(G.a) * p; hy += Math.sin(G.a) * p; hs += p; }
      for (var q = 0; q < SIDES; q++) { var d = off(q / SIDES * TAU, G.a); if (d < 1.1) M.gun[q] += p * (1 - d / 1.25); }
    });
    var mean = 0; for (k = 0; k < SIDES; k++) mean += M.gun[k] / SIDES; mean = mean || 1; var low = 9; for (k = 0; k < SIDES; k++) { M.gun[k] = M.gun[k] / mean + (w.random() - 0.5) * L.blur; low = Math.min(low, M.gun[k]); } M.hole = clamp(1 - low, 0, 1);
    M.heavyA = Math.atan2(hy, hx); M.heavy = hs ? Math.hypot(hx, hy) / hs : 0;
    var was = M.cover.slice(); M.cover.fill(0); for (i = 0; i < w.dn; i++) if (w.dl[i] > 0) { var d = Math.hypot(w.dx[i], w.dy[i]); if (d > 185 && d < 470) M.cover[side(Math.atan2(w.dy[i], w.dx[i]))] += root.War.MASS[w.ds[i]]; }
    var gone = 0; for (k = 0; k < SIDES; k++) { M.cover[k] /= 60; after += M.cover[k]; if (was[k] > 1) gone += Math.max(0, was[k] - M.cover[k]) / was[k] / SIDES; }
    if (before > 8) M.habit.clean += (clamp(gone * 6, 0, 1) - M.habit.clean) * 0.12;
    for (k = 0; k < 12; k++) { var f = w.fear[k] - M.fear[k]; M.fear[k] = w.fear[k]; j = k * 2; M.scar[j] += f / 300; M.scar[j + 1] += f / 300; }
  }
  // Is she busy somewhere else than side a? This is what most ambushes wait for.
  // 2 she just threw a sun somewhere else, 3 her arms are open this way, so the barrels here are silent, 1 her arms are open to another side.
  function busy(w, a) {
    var M = w.mind, s = M.now; if (w.t - M.sunAt < 1.6 && off(M.sunA, a) > 0.55) return 2; if (!s.holding || M.heldFor < 0.35) return 0;
    return s.hush > 0 && off(s.look, a) < s.hush - 0.25 && M.heldFor < 1.6 ? 3 : off(s.look, a) > 0.95 ? 1 : 0;
  }

  /* ---------------------------------------------------------------- bands */
  // Counts everyone once per tick. No list of people is kept anywhere, so the dead cost nothing.
  var cnt = new Float32Array(1024), cx = new Float32Array(1024), cy = new Float32Array(1024), cd = new Float32Array(1024), cl = new Float32Array(1024), ct = new Float32Array(1024);
  function census(w) {
    var M = w.mind, L = w.mobs, n = L.length, i, k, m, b, threat = 0; for (k = 0; k < n; k++) { cnt[k] = cx[k] = cy[k] = cd[k] = ct[k] = 0; cl[k] = 1e9; }
    for (i = 0; i < w.n; i++) if (w.team[i] && w.hp[i] > 0) { k = w.mob[i]; if (k < 0) continue; var x = w.x[i], y = w.y[i], d = Math.sqrt(x * x + y * y); m = L[k]; cnt[k]++; cx[k] += x; cy[k] += y; cd[k] += d; if (d < cl[k]) cl[k] = d; if (m.goal === 'point' || m.goal === 'hold') { x -= m.gx + w.ox[i]; y -= m.gy + w.oy[i]; if (x * x + y * y < 1600) ct[k]++; } }
    for (k = M.bands.length - 1; k >= 0; k--) {
      b = M.bands[k]; var N = 0, X = 0, Y = 0, D = 0, R = 0, low = 1e9; b.hurt = b.gone; b.big.n = 0;
      for (i = 1; i < 6; i++) if ((m = b.mobs[i])) {
        var c = cnt[m.id]; N += c; X += cx[m.id]; Y += cy[m.id]; D += cd[m.id]; R += ct[m.id]; b.hurt += m.hurt; if (cl[m.id] < low) low = cl[m.id]; if (i > 2 && c) { b.big.n += c; b.big.x = cx[m.id] / c; b.big.y = cy[m.id] / c; b.big.d = cd[m.id] / c; }
        if (c && m.goal !== 'hold') { var v = root.War.FAST[i] * m.pace * 7 + 1, e = cd[m.id] / c - 100; if (m.goal === 'her' || m.goal === 'behind') threat += THREAT[i] * c * clamp(1.15 - e / v, 0, 1); }
      }
      N += b.coming; b.lost = b.n - N; b.n = N; N -= b.coming; if (N) { b.x = X / N; b.y = Y / N; b.d = D / N; b.there = R / b.n; b.low = low; if (low < b.best) b.best = low; }
      if (!b.n && b.ended && !b.pool) { for (i = 1; i < 6; i++) if ((m = b.mobs[i])) { m.band = null; M.free.push(m.id); } M.bands.splice(k, 1); }
    }
    M.threat = threat; for (k = 0, i = 0; k < n; k++) if (cl[k] < 470) i += cnt[k]; M.near = i;
    for (k = 0; k < M.bands.length; k++) { b = M.bands[k]; if (b.back && (b.d > M.safe - 20 || !b.n)) { b.back = false; b.ended = false; letgo(w, b, true); } }
  }
  function sum(L, k) { for (var i = 0, s = 0; i < L.length; i++) s += L[i][k]; return s; }
  function each(w, b, fn) { for (var i = 0; i < w.n; i++) { var k = w.mob[i]; if (k >= 0 && w.team[i] && w.mobs[k].band === b) fn(i, w.size[i]); } }
  // v is a real speed, the same for every size in the band as far as their legs allow
  function pace(b, v) { b.v = v; for (var s = 1; s < 6; s++) if (b.mobs[s]) b.mobs[s].pace = Math.min(v, TOP[s]) / root.War.FAST[s]; }
  function goal(b, g, o) { b.goal = g; for (var s = 1; s < 6; s++) if (b.mobs[s]) { b.mobs[s].goal = g; if (o) for (var k in o) b.mobs[s][k] = o[k]; } }
  function at(b, a, r) { b.a = a; b.r = r; var x = Math.cos(a) * r, y = Math.sin(a) * r; for (var s = 1; s < 6; s++) if (b.mobs[s]) { b.mobs[s].gx = x; b.mobs[s].gy = y; } }
  // Where person i of n stands in a shape: P[0] is the angle, P[1] the distance from her. P[2] is how deep the shape is.
  var P2 = [0, 0, 0];
  function spot(w, form, i, n, g, R, a, o) {
    var row, per, u, j = (w.random() - 0.5) * g * 0.5;
    if (form === 'bow') { var W = clamp(Math.sqrt(n) * g * 2 * (o.wide || 1), g * 5, R * 2.1); per = Math.max(3, Math.floor(W / g)); row = Math.floor(i / per); u = (i % per + 0.5) / per - 0.5; P2[0] = a + (u * W + j) / R; P2[1] = R + row * g + j - u * u * W * 0.3; P2[2] = Math.ceil(n / per) * g; }
    else if (form === 'wedge') { row = Math.floor(Math.sqrt(i)); u = i - row * row - row; P2[0] = a + (u * g + j) / R; P2[1] = R + row * g * 1.15 + j; P2[2] = Math.sqrt(n) * g * 1.15; }
    else if (form === 'file') { per = o.across || 3; row = Math.floor(i / per); P2[0] = a + ((i % per - (per - 1) / 2) * g + j) / R; P2[1] = R + row * g * 1.15 + j; P2[2] = n / per * g * 1.15; }
    else if (form === 'ring') { P2[0] = i * 2.399963 + j * 0.01; per = Math.max(1, Math.floor(TAU * R / g / 1.6)); P2[1] = R + Math.floor(i / per) * g * 1.8 + j * 3; P2[2] = Math.ceil(n / per) * g * 1.8; }
    else if (form === 'snow') { P2[0] = i * 2.399963 + j * 0.03; P2[1] = R + w.random() * (o.deep || 320); P2[2] = 0; }
    else { var q = g * 0.6 * Math.sqrt(i + 0.5), big = g * 0.6 * Math.sqrt(n); P2[0] = a + q * Math.cos(i * 2.399963) / R; P2[1] = R + big + q * Math.sin(i * 2.399963); P2[2] = big * 2; }   // pack
  }
  // o: mix [0, little, shield, beast, walker, titan] or n, a side, R distance, form, v speed, goal, extra (start further out), take (use the ones already waiting)
  function band(w, P, o) {
    var M = w.mind, W = root.War, b = { plan: P, mobs: [null, null, null, null, null, null], n: 0, x: 0, y: 0, d: 900, a: o.a, r: o.R || M.safe, there: 0, low: 900, best: 900, lost: 0, hurt: 0, gone: 0, sent: 0, big: { n: 0, x: 0, y: 0, d: 0 }, ended: false, pool: !!o.pool, goal: '', v: 0, shift: 0, coming: 0, loose: 0 };
    var mix = o.mix || [0, o.n || 0, 0, 0, 0, 0], total = 0, s, i, deep = 0, form = o.form || 'bow', R = b.r, bx = Math.cos(o.a) * R, by = Math.sin(o.a) * R, room = Math.max(0, CROWD - w.theirs - M.promised), souls = w.left - M.promised;
    if (o.pool) { for (s = 1; s < 6; s++) b.mobs[s] = mob(w, { goal: 'orbit', r: M.safe + 30, pace: 0.9, size: s, band: b }); M.bands.push(b); return b; }
    b.x = bx; b.y = by;
    for (s = 5; s > 0; s--) {
      var n = Math.round(mix[s]); if (s > 1) { n = Math.min(n, M.stock[s]); M.stock[s] -= n; } n = Math.min(n, souls - total, room - total); if (n < 1) continue; total += n; b.mobs[s] = mob(w, { size: s, band: b }); var g = GAP[s], id = b.mobs[s].id, got = 0;
      if (o.take && M.pool.n > 20) for (i = 0; i < w.n && got < n; i++) if (w.mob[i] === M.pool.mobs[s].id && off(Math.atan2(w.y[i], w.x[i]), o.a) < (o.take === 1 ? 0.8 : o.take)) { spot(w, form, got, n, g, R + deep, o.a, o); w.mob[i] = id; w.ox[i] = Math.cos(P2[0]) * P2[1] - bx; w.oy[i] = Math.sin(P2[0]) * P2[1] - by; got++; }
      spot(w, form, n - 1, n, g, R + deep, o.a, o); if (got < n) { M.gate.push({ b: b, id: id, s: s, i: got, n: n, g: g, form: form, R: R, deep: deep, bx: bx, by: by, o: o }); b.coming += n - got; M.promised += n - got; }
      deep += P2[2] * (form === 'pack' ? 0 : 1); b.n += n; b.sent += n; b.mobs[s].sent = n * W.MASS[s];
    }
    if (P) { P.bands.push(b); P.sent += b.sent; } M.bands.push(b); at(b, o.a, R); goal(b, o.goal || 'point'); pace(b, o.v || 50); return b;
  }
  // Up to 90 people walk in per step, from outside the picture.
  function enter(w) {
    var M = w.mind, W = root.War, k = 90, e, a, d, q; while (k > 0 && (e = M.gate[0])) {
      if (e.i >= e.n) { M.gate.shift(); continue; }
      spot(w, e.form, e.i, e.n, e.g, e.R + e.deep, e.o.a, e.o); e.i++; k--; e.b.coming--; M.promised--; if (w.left < 1) continue; a = P2[0]; d = Math.min(1440, edge(a, e.s) + (P2[1] - e.R) + (e.o.extra || 0));
      q = W.add(w, 1, e.s, Math.cos(a) * d, Math.sin(a) * d, e.id); if (q < 0) continue; w.left--; if (e.b.loose) { w.ox[q] = (w.random() - 0.5) * e.b.loose; w.oy[q] = (w.random() - 0.5) * e.b.loose; } else { w.ox[q] = Math.cos(a) * P2[1] - e.bx; w.oy[q] = Math.sin(a) * P2[1] - e.by; }
    }
  }
  // Their offsets were for a shape. Loosen them before walking round, so that they spread a little and nothing more.
  function loosen(w, b, r) { b.loose = r; each(w, b, function (i) { w.ox[i] = (w.random() - 0.5) * r; w.oy[i] = (w.random() - 0.5) * r; }); }
  // Give people back. Close ones finish what they started, far ones go and wait with the others.
  function letgo(w, b, home) {
    if (b.ended || b.pool) return; b.ended = true; var M = w.mind; if (!b.n) return;
    if (!home && b.d < 330) { goal(b, 'her'); pace(b, 50); return; }
    each(w, b, function (i, s) { if (home || Math.hypot(w.x[i], w.y[i]) > 300) { w.mob[i] = M.pool.mobs[s].id; w.ox[i] = (w.random() - 0.5) * 110; w.oy[i] = 0; } }); goal(b, 'her'); pace(b, 50);
  }
  // Two bands become one
  function join(w, to, from) { each(w, from, function (i, s) { if (!to.mobs[s]) to.mobs[s] = mob(w, { size: s, band: to, goal: to.goal, gx: Math.cos(to.a) * to.r, gy: Math.sin(to.a) * to.r }); w.mob[i] = to.mobs[s].id; }); pace(to, to.v); from.ended = true; }
  // The crowd opens in the middle, or closes again
  function part(w, b, wide) { var d = wide - b.shift, tx = -Math.sin(b.a), ty = Math.cos(b.a); if (!d) return; b.shift = wide; each(w, b, function (i) { var z = (w.ox[i] * tx + w.oy[i] * ty) >= 0 ? d : -d; w.ox[i] += tx * z; w.oy[i] += ty * z; }); }

  // How many of each size: n people, some shields, some beasts, and a few great ones if the plan got some (P.great)
  function mix(n, shields, beasts, walkers) { return [0, n * (1 - shields * 1.4 - beasts), n * shields * 1.4, n * beasts * 0.65, walkers || 0, 0]; }

  /* ------------------------------------------------- pieces of a plan */
  function* until(fn, most) { var t = 0; while (!fn() && t < most) { t += TICK * 2; yield TICK * 2; } }
  // Wait until most of them stand in place. If her guns reach them there, the whole band takes a step back and they remember how far she reaches.
  function* ready(w, P, L, share, most) {
    var M = w.mind, t = 0; while (t < most) { var s = 0, n = 0; L.forEach(function (b) { s += b.there * b.n; n += b.n; creep(w, b); }); if (!n || s / n > share) return; t += 0.2; yield 0.2; }
  }
  function creep(w, b) { var M = w.mind; b.shot = (b.shot || 0) * 0.93 + b.lost; if (b.n > 40 && b.shot > b.n * 0.05 && w.t - M.sunAt > 2.5 && b.d > M.safe - 60 && M.safe < 680) { M.safe += 14; b.shot = 0; at(b, b.a, b.r + 22); } }
  // Stand and wait for a good moment. Gives back why it ended: 2 she threw a sun, 1 she is holding elsewhere, 0 they got tired of waiting.
  function* moment(w, P, L, most) {
    var M = w.mind, T = M.T, t0 = w.t, least = rnd(w, 0.5, 1.6) * T.wait, a = L[0].a, open = false, asked = false; most *= T.wait;
    while (w.t - t0 < most) {
      M.tense = 0.12 + 0.2 * Math.min(1, (w.t - t0) / most);
      var why = busy(w, a); if (why && w.t - t0 > least) { if (open) L.forEach(function (b) { part(w, b, 0); }); return why; }
      var aimed = M.now.holding && M.now.belly > 70 && off(M.now.look, a) < 0.4; if (aimed !== open) { open = aimed; L.forEach(function (b) { if (b.goal === 'point') part(w, b, open ? 85 : 0); }); if (open && !asked) { asked = true; think(w, 'part'); } }
      if (!P.moved && !open && w.t - t0 > 0.8 && M.T.guns > 0 && M.gun[side(a)] > P.saw + 0.75 && w.random() < 0.05 + 0.1 * T.guns) { P.moved = true; yield* walk(w, P, L, best(w, a, 2)); a = P.a; }
      L.forEach(function (b) { creep(w, b); }); yield 0.2;
    } if (open) L.forEach(function (b) { part(w, b, 0); }); return 0;
  }
  // The whole crowd walks around her at the edge of the light to another side
  function* walk(w, P, L, a) {
    think(w, 'move'); var from = L[0].a, d = turn(a - from), t = 0; L.forEach(function (b) { loosen(w, b, 120); goal(b, 'orbit', { r: w.mind.safe, dir: d > 0 ? 1 : -1 }); pace(b, 74); });
    while (t < 12) { var x = sum(L, 'x'), y = sum(L, 'y'); if (off(Math.atan2(y, x), a) < 0.25 || turn(a - Math.atan2(y, x)) * d < 0) break; t += 0.2; yield 0.2; }
    a = Math.atan2(sum(L, 'y'), sum(L, 'x')); P.a = a; L.forEach(function (b) { b.a = a; }); P.saw = w.mind.gun[side(a)];
  }
  // The big step: everyone in the list runs for her
  function charge(w, P, L, v, key, quiet) {
    var M = w.mind, n = 0; L.forEach(function (b) { if (!b.n && !b.sent) return; goal(b, 'her'); pace(b, v * M.T.speed * rnd(w, 0.95, 1.06)); n += b.n; }); if (key) think(w, key, { must: true });
    if (!quiet && n > 60) horn(w, L[0], clamp(Math.round(n / 300), 1, 5)); if (!P.hot) { P.hot = true; P.hotAt = w.t; P.herAt = w.her; } M.tense = 0;
  }
  // The heavy ones leave first and slowly, so that everybody arrives in the same breath. She can see it coming, if she looks.
  function* slowfirst(w, P, b) {
    var t0 = w.t, m = b.mobs[4]; if (!m) return; m.goal = 'her'; m.pace = 30 / root.War.FAST[4]; P.hot = false; w.mind.tense = 0.3;
    while (w.t - t0 < 7 && b.big.n && b.big.d > 400) { w.mind.tense = 0.25 + (w.t - t0) * 0.03; yield 0.2; }
  }
  // After a rush: watch it. Send more through an open door, call them back when it is hopeless.
  function* fight(w, P, L, most) {
    var M = w.mind, T = M.T, t0 = w.t, n0 = sum(L, 'n') || 1, h0 = sum(L, 'hurt'); most = most || 15;
    while (w.t - t0 < most) {
      var n = sum(L, 'n'), h = sum(L, 'hurt') - h0; if (n < Math.max(10, n0 * 0.07)) break;
      if (!P.poured && h > 5 && w.t - t0 > 1 && w.random() < 0.5) { P.poured = true; if (T.turn < 0.9 || w.her < 50) { think(w, 'door', { must: true }); L.push(band(w, P, { n: P.n * rnd(w, 0.35, 0.55), a: P.a, form: 'wedge', goal: 'her', v: 70 * T.speed, take: 1.2 })); n0 += L[L.length - 1].n; } }
      if (!P.turned && w.t - t0 > 3 && n < n0 * 0.5 && h < 1.5) { P.turned = true; if (w.random() < T.turn) { think(w, 'bad', { must: true }); L.forEach(function (b) { if (b.d > 215) { goal(b, 'flee'); pace(b, 66); P.fled = true; } }); yield* until(function () { return L.every(function (b) { return b.goal !== 'flee' || !b.n || b.d > M.safe - 40; }); }, 9); L.forEach(function (b) { if (b.goal === 'flee') letgo(w, b, true); }); return; } }
      yield 0.3;
    }
  }

  /* ---------------------------------------------------------------- plans */
  // fit: how well it suits what they see now, about -1 to 1.5. cost: how many souls against a normal push. go: the plan itself.
  var PLANS = {
    // Gather in one big crowd at the edge of the light, wait, and come in like the sea.
    tide: { cost: 1.05, fit: function (w, M) { return 0.2 + M.hole * 0.5 - M.habit.sun * 0.4; }, go: function* (w, P) {
      var M = w.mind, L = [band(w, P, { mix: mix(P.n, 0.1, 0.04, P.great), a: P.a, form: w.random() < 0.3 + M.habit.sun * 0.4 ? 'bow' : 'wedge', wide: rnd(w, 0.8, 1.5), v: 66, take: 1 })];
      think(w, w.random() < 0.4 ? 'from' : 'tide', { a: P.says }); yield* ready(w, P, L, 0.7, 14); yield* moment(w, P, L, 7);
      if (L[0].big.n && w.random() < 0.55) { yield* slowfirst(w, P, L[0]); } charge(w, P, L, 58, 'tidego'); yield* fight(w, P, L);
    } },
    // The tall ones walk in front in a row. The small ones walk in their shadow and burst out at the end.
    ram: { cost: 0.9, fit: function (w, M) { return M.stock[4] < 3 ? -2 : 0.3 + (1 - M.hole) * 0.4; }, go: function* (w, P) {
      var M = w.mind, big = Math.min(M.stock[4], P.great + 2 + (w.random() * 2 | 0)), lead = band(w, P, { mix: [0, 0, P.n * 0.05, 0, big, 0], a: P.a, form: 'bow', R: 560, wide: 0.9, goal: 'her', v: 28 }), tail = band(w, P, { mix: mix(P.n * 0.85, 0.05, 0), a: P.a, form: 'file', across: 26, R: 600, goal: 'behind', v: 36, extra: 40 });
      goal(tail, 'behind', { lead: 0 }); think(w, 'ram'); var out = false, t0 = w.t; shadow(w, tail, lead, P.a, 34);
      while (w.t - t0 < 40 && lead.n && !out) { shadow(w, tail, lead, P.a, 34); M.tense = 0.2; if (lead.big.n && lead.big.d < 265 || lead.big.n < 1 || lead.big.n < big * 0.35 && tail.d < 450) out = true; yield 0.1; }
      if (tail.d > 520 && w.random() < M.T.turn) { think(w, 'bad'); letgo(w, tail, true); } else { charge(w, P, [tail, lead], 64, 'ramgo'); pace(lead, 30); yield* fight(w, P, [tail, lead]); }
    } },
    // A line of beasts breaks the wall of children, the rest runs into the hole.
    horns: { cost: 0.85, fit: function (w, M) { return M.stock[3] < 25 ? -2 : 0.15 + M.hole * 0.4 + (w.her < 40 ? 0.3 : 0); }, go: function* (w, P) {
      var M = w.mind, first = band(w, P, { mix: [0, 0, 0, Math.min(M.stock[3], 24 + P.n * 0.028), 0, 0], a: P.a, form: 'bow', wide: 1.4, v: 70 }), rest = band(w, P, { mix: mix(P.n * 0.8, 0.06, 0, P.great * 0.6), a: P.a, form: 'wedge', R: M.safe + 70, v: 70, take: 1 });
      think(w, 'horns'); yield* ready(w, P, [first], 0.75, 10); yield* moment(w, P, [first, rest], 3.5); charge(w, P, [first], 76); yield rnd(w, 1.3, 2.2); charge(w, P, [rest], 68, 'hornsgo', true); yield* fight(w, P, [rest, first]);
    } },
    // Gather where she can see it, then walk around her and turn in where it is thin.
    round: { cost: 0.95, fit: function (w, M) { return 0.1 + M.hole * 0.45 + (1 - M.habit.follow) * 0.3; }, go: function* (w, P) {
      var M = w.mind, a = P.a + (w.random() < 0.5 ? 1 : -1) * rnd(w, 1.5, 2.5), L = [band(w, P, { mix: mix(P.n, 0, 0.05, P.great * 0.5), a: a, form: 'pack', v: 70 })]; think(w, w.random() < 0.5 ? 'from' : 'round', { a: a });
      yield* ready(w, P, L, 0.6, 11); yield rnd(w, 0.5, 2); var d = turn(P.a - a) > 0 ? 1 : -1; loosen(w, L[0], 130); goal(L[0], 'orbit', { r: M.safe - 45, dir: d }); pace(L[0], 74); if (M.next === null) think(w, 'round');
      var t0 = w.t, seen; while (w.t - t0 < 20 && L[0].n > 20) { a = Math.atan2(L[0].y, L[0].x); seen = turn(P.a - a) * d; if (w.t - t0 > 4 && busy(w, a) === 2 && M.gun[side(a)] < 1) break; if (seen < 0.2 && seen > -2) { if (M.gun[side(a)] < P.saw + 0.6 || w.t - t0 > 15) break; P.a += d * 0.8; } yield 0.2; }
      P.a = Math.atan2(L[0].y, L[0].x); charge(w, P, L, 66, 'roundgo'); yield* fight(w, P, L);
    } },
    // Arms of people turning around her, closer and closer.
    spiral: { cost: 0.95, fit: function (w, M) { return 0.05 + (1 - M.hole) * 0.35 + M.habit.sun * 0.3; }, go: function* (w, P) {
      var M = w.mind, arms = 2 + (w.random() * 3 | 0), d = w.random() < 0.5 ? 1 : -1, L = [], k; for (k = 0; k < arms; k++) { L.push(band(w, P, { mix: mix(P.n / arms, 0.05, 0.05), a: P.a + k / arms * TAU, form: 'file', across: 9, goal: 'point', v: 70 })); L[k].n = L[k].sent; }
      think(w, 'spiral'); yield rnd(w, 4, 6); L.forEach(function (b) { loosen(w, b, 70); goal(b, 'orbit', { r: M.safe - 10, dir: d }); pace(b, 74); }); var r = M.safe - 10, v = rnd(w, 26, 36) * M.T.speed, t0 = w.t;
      while (r > 250 && sum(L, 'n') > P.n * 0.25 && w.t - t0 < 22) { r -= v * 0.2; L.forEach(function (b) { goal(b, 'orbit', { r: r }); }); M.tense = 0.3; if (r < 420 && busy(w, P.a) === 2 && w.random() < 0.3) break; yield 0.2; }
      charge(w, P, L, 68, 'spiralgo'); yield* fight(w, P, L);
    } },
    // Nobody stands next to anybody. A sun or a hand can only take a few.
    snow: { cost: 1, fit: function (w, M) { return -0.1 + M.habit.sun * 0.8 + (M.heavy > 0.5 ? 0.2 : 0); }, go: function* (w, P) {
      var L = [band(w, P, { mix: mix(P.n, 0.1, 0.06, P.great), a: P.a, form: 'snow', deep: rnd(w, 220, 420), goal: 'her', v: rnd(w, 40, 56) * w.mind.T.speed })]; think(w, 'snow'); yield 7; charge(w, P, L, 62, null, true); yield* fight(w, P, L, 16);
    } },
    // Thin lines from many sides. They watch which one gets furthest, and the rest goes there.
    needles: { cost: 1, fit: function (w, M) { return 0.35 + (M.count < 3 ? 0.35 : 0) - M.hole * 0.2; }, go: function* (w, P) {
      var M = w.mind, k, n = 7 + (w.random() * 5 | 0), L = [], turn0 = w.random() * TAU; for (k = 0; k < n; k++) L.push(band(w, P, { mix: [0, 16 + P.n * 0.008, 0, w.random() < 0.3 ? 1 : 0, 0, 0], a: turn0 + k / n * TAU + rnd(w, -0.12, 0.12), form: 'file', across: 2, goal: 'her', v: rnd(w, 54, 66), extra: w.random() * 90 }));
      think(w, 'needles', { must: true }); yield* until(function () { return sum(L, 'n') < n * 3 || L.some(function (b) { return b.hurt > 0.4; }); }, 16);
      var top = L[0], low = L[0]; L.forEach(function (b) { var s = -b.best + b.hurt * 60 + b.n * 3; b.mark = s; if (s > top.mark) top = b; if (s < low.mark) low = b; learnSide(M, b.a, 0); }); L.forEach(function (b) { learnSide(M, b.a, clamp((b.mark - (top.mark + low.mark) / 2) / 260, -0.5, 0.5)); });
      if (top.best > 262 && w.random() < 0.55 * M.T.turn) { think(w, 'needlesno', { must: true }); yield 1; return; }
      yield rnd(w, 0.2, 1.4) * M.T.wait; P.a = M.T.lie > 0.5 && w.random() < 0.3 ? low.a : top.a; P.saw = M.gun[side(P.a)]; var big = band(w, P, { mix: mix(P.n * 0.8, 0.05, 0.06, P.great), a: P.a, form: 'wedge', goal: 'her', v: 74, take: 1.2 }); charge(w, P, [big], 70, 'needlesgo'); yield* fight(w, P, [big], 20);
    } },
    // They fill the shade behind pillars and piles of the fallen, then come out together.
    shade: { cost: 0.95, fit: function (w, M) { return shades(w).length < 2 ? -2 : 0.25 + M.habit.sun * 0.1 + (1 - M.habit.clean) * 0.3; }, go: function* (w, P) {
      var M = w.mind, S = shades(w), L = [], k, a0 = P.a; S.sort(function (p, q) { return off(p.a, a0) - off(q.a, a0) + (w.random() - 0.5) * 0.8; }); S = S.slice(0, 3 + (w.random() * 3 | 0));
      think(w, 'shade'); for (k = 0; k < S.length; k++) { L.push(band(w, P, { mix: mix(P.n / S.length, 0, 0.05, k ? 0 : P.great * 0.6), a: S[k].a, form: 'file', across: Math.max(4, Math.round(S[k].r * 2.1 / GAP[1])), R: S[k].d + S[k].r + 12, goal: 'hold', v: 62 })); yield rnd(w, 0.2, 1); }
      yield* ready(w, P, L, 0.7, 13); var why = yield* moment(w, P, L, 8);
      if (M.T.lie > 0.5 && w.random() < 0.5 && L.length > 2) { charge(w, P, [L[0]], 62); yield 2.2; }      // the liar shows one hiding place first
      charge(w, P, L, 68, why === 2 ? 'watchgo' : why === 3 ? 'open3' : 'shadego'); yield* fight(w, P, L);
    } },
    // Small packs stand all around and do nothing. When she throws, everyone she did not throw at runs.
    watch: { cost: 1.05, fit: function (w, M) { return M.count < 1 ? -2 : 0.05 + M.habit.sun * 0.7 + (w.t - M.sunAt < 20 ? 0.2 : -0.6); }, go: function* (w, P) {
      var M = w.mind, k, n = 5 + (w.random() * 3 | 0), L = [], t0, go = [], r; for (k = 0; k < n; k++) L.push(band(w, P, { mix: mix(P.n / n, 0.05, 0.08, k % 2 ? P.great / n * 2 : 0), a: P.a + k / n * TAU + rnd(w, -0.15, 0.15), form: 'pack', R: M.safe - 5, v: 70, take: 0.5 }));
      think(w, 'watch', { must: true }); yield* ready(w, P, L, 0.6, 11); t0 = w.t; r = M.sunAt; var most = rnd(w, 7, 13) * (0.5 + M.T.wait / 2);
      while (w.t - t0 < most && M.sunAt <= Math.max(r, t0)) { M.tense = 0.15 + 0.25 * (w.t - t0) / most; L.forEach(function (b) { creep(w, b); }); if (M.now.hand < 0.4 && M.now.holding && w.random() < 0.04) break; yield 0.1; }
      if (M.sunAt > Math.max(r, t0)) { L.forEach(function (b) { if (off(b.a, M.sunA) > 0.6) go.push(b); }); var x = 0, y = 0; go.forEach(function (b) { x += Math.cos(b.a); y += Math.sin(b.a); }); P.a = Math.atan2(y, x); charge(w, P, go, 74, 'watchgo'); yield* fight(w, P, go, 13); return; }
      think(w, 'watchno'); if (w.random() < M.T.turn) { yield 1.5; return; } L.sort(function (p, q) { return M.gun[side(p.a)] - M.gun[side(q.a)]; }); go = L.slice(0, Math.ceil(n / 2)); P.a = go[0].a; charge(w, P, go, 66); yield* fight(w, P, go);
    } },
    // Shields stand in her light on one side to pull the heavy guns over. If she turns them, the others come from where they were.
    pull: { cost: 1.05, fit: function (w, M) { return (M.heavy > 0.3 ? 0.35 : 0) + (M.habit.follow - 0.5) * 1.4 + (M.stock[2] < 60 ? -2 : 0); }, go: function* (w, P) {
      var M = w.mind, T = M.heavy > 0.25 ? M.heavyA : P.a, A = T + Math.PI + rnd(w, -0.5, 0.5); P.a = T; var g0 = M.gun[side(T)], b0 = M.gun[side(A)], bait = band(w, P, { mix: [0, P.n * 0.12, 40 + P.n * 0.04, 4, 0, 0], a: A, form: 'bow', wide: 1.3, R: 455, goal: 'point', v: 50 });
      think(w, w.random() < 0.6 ? 'pull' : 'from', { a: A, must: true }); horn(w, bait, 2); yield 5; var real = band(w, P, { mix: mix(P.n * 0.85, 0.04, 0.05, P.great), a: T, form: 'wedge', R: M.safe + 45, v: 66, take: 1 }), t0 = w.t, fell = false, fed = 0;
      while (w.t - t0 < 15) { if (M.gun[side(T)] < g0 - 0.45 || M.gun[side(A)] > b0 + 0.6 || (busy(w, T) === 2 && w.t - t0 > 4)) { fell = true; if (real.there > 0.6) break; } if (bait.n < 45 && fed < 2 && w.t - t0 > 2) { fed++; join(w, bait, band(w, P, { mix: [0, 50, 22, 2, 0, 0], a: A, form: 'bow', wide: 1.3, R: 455, v: 56 })); } M.tense = 0.18; yield 0.2; }
      habit(w, 'follow', fell ? 1 : 0); if (fell) { charge(w, P, [real], 72, 'pullgo'); yield 1.5; if (w.random() < 0.5) letgo(w, bait); else charge(w, P, [bait], 58, null, true); yield* fight(w, P, [real]); }
      else { think(w, 'pullno', { must: true }); if (w.random() < M.T.turn) { letgo(w, bait, true); yield 1; return; } yield* walk(w, P, [real], best(w, T, 2.2)); charge(w, P, [real, bait], 66); yield* fight(w, P, [real, bait]); }
    } },
    // A loud false attack. The real one waits in the dark on another side until she looks.
    feint: { cost: 1.05, fit: function (w, M) { return 0.1 + (M.habit.follow - 0.5) * 1.5 + M.habit.sun * 0.25; }, go: function* (w, P) {
      var M = w.mind, A = P.a + Math.PI + rnd(w, -0.7, 0.7), real, loud = band(w, P, { mix: mix(P.n * 0.27, 0.06, 0.1), a: A, form: 'bow', wide: 1.7, v: 70 }); think(w, 'from', { a: A, must: true });
      real = band(w, P, { mix: mix(P.n * 0.8, 0.05, 0.05, P.great), a: P.a, form: 'wedge', R: M.safe + 65, v: 66, take: 1 }); yield* ready(w, P, [loud], 0.7, 10); horn(w, loud, 4); goal(loud, 'her'); pace(loud, 60 * M.T.speed); var t0 = w.t, sun0 = M.sunAt, looked = false;
      while (w.t - t0 < 9 && loud.n > 15) { if (M.sunAt > sun0 && off(M.sunA, A) < 0.7 || M.now.holding && M.heldFor > 0.5 && off(M.now.look, A) < 0.7) { looked = true; if (real.there > 0.5) break; } if (loud.d < 330 && w.t - t0 > 5.5) break; yield 0.1; }
      habit(w, 'follow', looked ? 1 : 0.15); if (loud.d > 300 && loud.n > 20) { goal(loud, 'flee'); pace(loud, 66); } charge(w, P, [real], 72, 'feintgo'); yield 2.5; if (loud.n && loud.goal === 'flee') letgo(w, loud, true); yield* fight(w, P, [real]);
    } },
    // One titan. Walkers beside him, small ones behind his feet, and quick knives from the sides while she looks at him.
    saint: { cost: 1, fit: function (w, M) { return M.stock[5] < 1 ? -3 : M.count < 2 ? -1 : 0.15 + (w.t > 70 ? 0.2 : 0); }, go: function* (w, P) {
      var M = w.mind, him = band(w, P, { mix: [0, 0, 0, 0, Math.min(M.stock[4], 2), 1], a: P.a, form: 'bow', wide: 1.2, R: 560, goal: 'her', v: 17 }), tail = band(w, P, { mix: mix(P.n * 0.5, 0.12, 0), a: P.a, form: 'pack', R: 600, goal: 'behind', v: 30, extra: 30 }), t0 = w.t, k = 0, next = 7, out = false;
      goal(tail, 'behind', { lead: 0 }); think(w, 'saint', { must: true }); horn(w, him, 5); shadow(w, tail, him, P.a, 42);
      while (w.t - t0 < 60 && !out) {
        yield 0.1; shadow(w, tail, him, P.a, 42); M.tense = 0.25; if (!him.big.n && !him.n) { think(w, 'saintdown', { must: true }); out = true; } if (him.n && him.d < 262) out = true;
        if (w.t - t0 > next && k < 5) { var a = P.a + (k % 2 ? 1 : -1) * rnd(w, 1.2, 2.4); if (busy(w, a) || w.t - t0 > next + 3) { k++; next = w.t - t0 + rnd(w, 4, 7); charge(w, P, [band(w, P, { mix: mix(P.n * 0.1, 0, 0.12), a: a, form: 'wedge', goal: 'her', v: 74 })], 72, null, true); } }
      }
      if (!him.n && tail.d > 420 && w.random() < M.T.turn + 0.2) { letgo(w, tail, true); yield 2; return; } charge(w, P, [tail], 66, him.n ? 'saintgo' : null); yield* fight(w, P, [tail, him], 16);
    } },
    // Everyone in a circle, turning slowly, saying nothing. Then one step closer. Then all at once.
    ring: { cost: 1.45, fit: function (w, M) { return M.count < 3 ? -1 : 0.1 + (1 - M.hole) * 0.4 + (w.her < 45 ? 0.2 : 0); }, go: function* (w, P) {
      var M = w.mind, d = w.random() < 0.5 ? 1 : -1, b = band(w, P, { mix: mix(P.n, 0.1, 0.07, P.great * 1.4), a: 0, form: 'ring', R: M.safe, goal: 'orbit', v: 60, take: 4 }), r = M.safe + 12, k; loosen(w, b, 60); goal(b, 'orbit', { r: r, dir: d }); think(w, 'ring', { must: true });
      yield 7.5; pace(b, 26); yield rnd(w, 1.5, 3.5) * M.T.wait; for (k = 0; k < 1 + w.random() * 2; k++) { if (b.n < P.n * 0.5) break; r -= 48; goal(b, 'orbit', { r: r, dir: w.random() < 0.3 ? -d : d }); M.tense = 0.3 + k * 0.1; if (!k) think(w, 'ringstep'); yield* until(function () { return busy(w, 0) === 2; }, rnd(w, 2, 3.5)); }
      charge(w, P, [b], 66, 'ringgo'); w.heard.push({ type: 'horn', x: 0, y: -M.safe, size: 5 }); yield* fight(w, P, [b]);
    } },
    // They feed one narrow place until the fallen lie high enough to hide the big ones. She can answer by taking the fallen home.
    road: { cost: 1.05, fit: function (w, M) { return 0.15 + (1 - M.habit.clean) * 0.9 - M.habit.clean * 0.3; }, go: function* (w, P) {
      var M = w.mind, k, L = [], a = P.a, c0; think(w, 'road', { must: true });
      for (k = 0; k < 7; k++) { L.push(band(w, P, { mix: [0, P.n * 0.075, k % 3 === 1 ? 8 : 0, 0, 0, 0], a: a + rnd(w, -0.08, 0.08), form: 'file', across: 7, goal: 'her', v: 56, take: k ? 0 : 0.7 })); yield rnd(w, 1.6, 2.4); if (k > 3 && fallen(w, a) > 5.5) break; }
      yield* until(function () { return sum(L, 'n') < 25 || fallen(w, a) > 7; }, 9); c0 = fallen(w, a); var bigs = band(w, P, { mix: [0, P.n * 0.4, P.n * 0.05, 14 + P.n * 0.006, P.great + 1, 0], a: a, form: 'file', across: 14, v: 52 }); yield* ready(w, P, [bigs], 0.6, 11);
      if (fallen(w, a) < Math.min(2.2, c0 * 0.45)) { habit(w, 'clean', 1); think(w, 'roadno', { must: true }); if (w.random() < 0.3 + M.T.turn * 0.6) { yield 0.5; return; } } else habit(w, 'clean', 0);
      charge(w, P, [bigs], 50, 'roadgo'); yield* fight(w, P, [bigs], 18);
    } },
    // Two crowds, one from each side, at the same moment. One sun cannot be in two places.
    embrace: { cost: 1.15, fit: function (w, M) { return 0.1 + M.habit.sun * 0.55; }, go: function* (w, P) {
      var M = w.mind, g = rnd(w, 0.8, 1.45), L = [band(w, P, { mix: mix(P.n / 2, 0.06, 0.06, P.great / 2), a: P.a - g, form: 'wedge', v: 66, take: 0.8 }), band(w, P, { mix: mix(P.n / 2, 0.06, 0.06, P.great / 2), a: P.a + g, form: 'wedge', v: 66, take: 0.8 })]; think(w, 'embrace', { must: true });
      yield* ready(w, P, L, 0.7, 12); yield* moment(w, P, L, 5); if (w.random() < 0.35 || M.T.lie > 0.5) { charge(w, P, [L[0]], 62); yield* until(function () { return busy(w, L[1].a) > 0; }, 3); charge(w, P, [L[1]], 70, 'embracego'); } else charge(w, P, L, 62, 'embracego'); yield* fight(w, P, L);
    } }
  };
  // The first seconds of a run: a few small lines from a few sides, so that she sees them and they see her.
  function* hello(w, P) {
    var k, n = 3 + (w.random() * 3 | 0), a = w.random() * TAU; think(w, 'open', { must: true });
    for (k = 0; k < n; k++) { band(w, P, { mix: [0, 26 + w.random() * 24, k ? 0 : 3, 0, 0, 0], a: a + k / n * TAU + rnd(w, -0.3, 0.3), form: k % 2 ? 'file' : 'pack', across: 3, goal: 'her', v: rnd(w, 46, 60) }); yield rnd(w, 0.4, 1.3); } yield 3.5;
  }
  // Everything they have left, on the best side they know, with the last great ones in front.
  function* last(w, P) {
    var M = w.mind, L = []; think(w, 'last', { must: true }); pool(w, 'her', 60); yield 1.5;
    if (M.stock[5] || M.stock[4]) L.push(band(w, P, { mix: [0, 0, 0, 0, M.stock[4], Math.min(1, M.stock[5])], a: P.a, form: 'bow', R: 560, goal: 'her', v: 30 }));
    L.push(band(w, P, { mix: [0, w.left, Math.min(M.stock[2], w.left * 0.2), Math.min(M.stock[3], w.left * 0.12), 0, 0], a: P.a, form: 'bow', wide: 1.5, R: M.safe, v: 60 })); yield* ready(w, P, [L[L.length - 1]], 0.65, 12); L.forEach(function (b) { b.a = P.a; }); yield* moment(w, P, [L[L.length - 1]], 4);
    charge(w, P, L, 64, 'last'); horn(w, L[0], 5); yield 6; think(w, 'end'); yield* fight(w, P, L, 25);
  }

  /* ------------------------------------------------- small helpers for plans */
  // The followers stand on the far side of the big ones, seen from her
  function shadow(w, tail, lead, a, back) { var x, y; if (lead.big.n) { x = lead.big.x; y = lead.big.y; a = Math.atan2(y, x); } else if (lead.n) { x = lead.x; y = lead.y; } else { x = Math.cos(a) * 600; y = Math.sin(a) * 600; } for (var s = 1; s < 3; s++) if (tail.mobs[s]) { tail.mobs[s].lx = x + Math.cos(a) * back; tail.mobs[s].ly = y + Math.sin(a) * back; } }
  function shades(w) { var L = []; w.pillars.forEach(function (p) { L.push({ a: Math.atan2(p.y, p.x), d: Math.hypot(p.x, p.y), r: p.r }); }); var M = w.mind; for (var k = 0; k < SIDES; k++) if (M.cover[k] > 6) L.push({ a: k / SIDES * TAU, d: 400, r: 26, pile: true }); return L; }
  function fallen(w, a) { var k = side(a), M = w.mind; return (M.cover[k] * 2 + M.cover[(k + 1) % SIDES] + M.cover[(k + SIDES - 1) % SIDES]) / 2; }
  function pool(w, g, v) { var b = w.mind.pool; goal(b, g); pace(b, v); }
  function learnSide(M, a, x) { var k = side(a); for (var d = -2; d < 3; d++) { var q = (k + d + SIDES) % SIDES, f = 1 - Math.abs(d) * 0.3; M.sides[q] = clamp(M.sides[q] * (1 - 0.25 * f) + x * f, -1.5, 1.5); } }
  // A lesson about this player. Sometimes they say it out loud, which is a gift to her.
  function habit(w, k, x) { var M = w.mind, h = M.habit; h[k] += (x - h[k]) * 0.4; }
  function remark(w) {
    var M = w.mind, h = M.habit, L = [], k, low = 0, all = 0; if (w.her < 28 && !M.told.thin) L.push('thin'); if (w.left < w.souls * 0.25 && !M.told.few) L.push('few'); for (k = 0; k < SIDES; k++) { all += M.eye[k]; if (M.eye[k] < 0.08) low++; }
    if (h.follow > 0.72 && !M.told.follow) L.push('follow'); if (h.follow < 0.28 && !M.told.nofollow) L.push('nofollow'); if (h.clean < 0.25 && !M.told.dirty) L.push('dirty'); if (h.clean > 0.75 && !M.told.clean) L.push('clean'); if (all > 9 && low > 7 && !M.told.back) L.push('back'); if (M.heavy > 0.6 && w.t > 60 && !M.told.heavy) L.push('heavy');
    if (!L.length) return false; k = pick(w, L); M.told[k] = 1; think(w, k, { must: true }); return true;
  }

  /* ------------------------------------------------------------- choosing */
  // How good a side looks. Proud ones like it bright.
  function worth(w, k) { var M = w.mind; return -(M.gun[k] - 1) * 1.1 * M.T.guns + Math.min(1, M.cover[k] / 8) * 0.35 - Math.min(1.2, M.scar[k]) * 0.3 + M.sides[k] * 0.9 - Math.min(1, M.eye[k]) * 0.25 * M.T.guns; }
  // Choose a side. If a is given: not further than reach from it, and not the same place.
  function best(w, a, reach) {
    var M = w.mind, L = level(w), top = -99, out = 0; for (var k = 0; k < SIDES; k++) { var q = k / SIDES * TAU; if (a !== undefined) { var d = off(q, a); if (d > reach || d < 0.6) continue; } var s = worth(w, k) + w.random() * (0.45 + L.blur); if (off(q, M.lastSide) < 0.4) s -= M.again ? -0.5 : 0.35; if (s > top) { top = s; out = q; } }
    return out + rnd(w, -0.12, 0.12);
  }
  function choose(w) {
    var M = w.mind, T = M.T, L = level(w), names = Object.keys(PLANS), top = -99, name = 'tide'; M.again = false;
    names.forEach(function (k) {
      var ago = M.count - M.used[k], s = PLANS[k].fit(w, M) + (T.likes[k] || 0) + M.score[k] * 0.9 - (ago === 1 ? 1.1 : ago === 2 ? 0.55 : ago < 5 ? 0.2 : 0);
      if (ago === 1 && M.score[k] > 0.7) s += T.turn ? 0.7 : 1; if (ago === 1 && M.T === TEMPERS.proud && M.score[k] < 0) s += 0.45;      // it worked, or they are too proud to change
      s -= Math.log(-Math.log(w.random() * 0.98 + 0.01)) * (T.luck + L.blur * 0.25); if (s > top) { top = s; name = k; }
    });
    var ran = M.last === name; M.again = ran; return name;
  }
  function start(w, name, go, a) {
    var M = w.mind, L = level(w), D = PLANS[name], P = { name: name, a: a === undefined ? best(w) : a, bands: [], sent: 0, wait: 0, t0: w.t, her0: w.her, hot: false, hotAt: 0 };
    // Who is ahead? When she fades faster than they do, they slow down. When they fall for nothing, more of them come at once.
    var race = clamp(1 + (w.her / 100 - w.left / w.souls - 0.05) * 1.25, 0.8, 1.85);
    var n = w.souls * 0.094 * (D ? D.cost : 1) * M.T.size * L.size * M.nerve * race * rnd(w, 0.8, 1.25), room = CROWD - w.theirs; if (w.left - n < w.souls * 0.05) n = w.left; P.n = Math.max(60, Math.min(n, room * 0.92, w.left - M.promised));
    P.great = Math.min(M.stock[4], Math.round(M.stock[4] * P.n / Math.max(P.n, w.left) * rnd(w, 0.5, 1.6)));
    P.saw = M.gun[side(P.a)]; P.says = w.random() < M.T.lie ? P.a + Math.PI : P.a; P.gen = go(w, P); M.plans.push(P); if (D) { M.count++; M.used[name] = M.count; M.last = name; M.lastSide = P.a; M.plan = name; } return P;
  }
  // What did it bring? hurt is her health, against what the same souls usually bring.
  function judge(w, P) {
    var M = w.mind, hurt = 0; P.bands.forEach(function (b) { hurt += b.hurt; }); var got = hurt / Math.max(150, P.sent) * 100, v = clamp((got - M.par) / (M.par + 0.35), -1, 1.4); M.par = clamp(M.par * 0.75 + got * 0.25, 0.25, 4);
    if (PLANS[P.name]) { M.score[P.name] = M.score[P.name] * 0.55 + v * 0.6; learnSide(M, P.a, v * 0.5); if (P.turned || v < -0.4) M.nerve = clamp(M.nerve + (M.T.turn > 0.8 ? -0.02 : 0.1), 0.85, 1.4); else M.nerve = clamp(M.nerve * 0.93 + 0.06, 0.85, 1.4); }
    M.log.push({ name: P.name, a: P.a, t0: P.t0, t1: w.t, sent: P.sent, hurt: hurt, v: v, her: w.her, hot: P.hotAt }); return v;
  }
  function finish(w, P) {
    var M = w.mind; P.bands.forEach(function (b) { letgo(w, b, P.fled && b.d > 240); }); P.over = w.t; M.waiting.push(P); M.tense = 0;
  }
  function rest(w, v) {
    var M = w.mind, T = M.T, L = level(w), base = rnd(w, 1.6, 6.5) * T.lull * L.lull; if (w.random() < 0.18) base += rnd(w, 3, 7) * Math.sqrt(T.lull * L.lull); if (v > 0.6) base *= w.random() < 0.5 ? 0.35 : 1.2; M.rest = Math.min(14, base);
  }

  function step(w, dt) {
    var M = w.mind, k, P, r; if (M.over) return; if (M.gate.length) enter(w); M.tick -= dt; if (M.tick > 0) return; M.tick += TICK; if (M.tick < 0) M.tick = 0; M.clock += TICK;
    census(w); glance(w); M.lookIn -= TICK; if (M.lookIn <= 0) look(w);
    if (!M.opened) { M.opened = true; start(w, 'hello', hello); }
    for (k = M.plans.length - 1; k >= 0; k--) { P = M.plans[k]; P.wait -= TICK; if (P.wait > 0) continue; r = P.gen.next(); if (r.done) { M.plans.splice(k, 1); finish(w, P); if (!M.plans.length) { rest(w, 0); } } else P.wait = r.value; }
    for (k = M.waiting.length - 1; k >= 0; k--) { P = M.waiting[k]; var alive = sum(P.bands, 'n'); if (alive < 12 || w.t - P.over > 5) { M.waiting.splice(k, 1); var v = judge(w, P); if (PLANS[P.name] && !M.plans.some(function (q) { return !q.hot; })) { if (v > 0.5 && P.her0 - w.her > 4) think(w, 'good'); else if (v < -0.5 && !P.fled) think(w, 'bad'); } } }
    // When nothing happened near her for a while, somebody cannot wait
    if (M.near > 12) { M.still = 0; M.itch = rnd(w, 6, 13); } else if ((M.still += TICK) > M.itch && w.left > w.souls * 0.12) { M.itch += rnd(w, 4, 9); itch(w); }
    shame(w); if (M.now.grace > 0 || M.now.bare > 0) dark(w);
    // When to begin something new
    var quiet = M.plans.every(function (q) { return q.hot && w.t - q.hotAt > 5; });
    if (w.left > 0) {
      if (!M.plans.length) { M.rest -= TICK; if (M.rest > 2.2 && M.next === null && w.t - M.saidAt > 5 && w.random() < 0.02) { if (w.random() < 0.55 || !remark(w)) think(w, 'lull'); } if (M.rest <= 0) begin(w); }
      else if (quiet && M.plans.length === 1 && w.t > 25 && w.random() < TICK * 0.22 * M.T.two * level(w).two) begin(w);
      // Never a long silence: when a plan takes too long to arrive, another one starts in the meantime
      else if (M.plans.length < 3 && M.still > [17, 12, 8][w.level === undefined ? 1 : w.level] && w.t > (M.nudge || 0)) { M.nudge = w.t + 9; begin(w); }
    } else if (!M.plans.length) { M.bands.forEach(function (b) { if (b.goal !== 'her') { goal(b, 'her'); pace(b, 60); } }); }      // nobody stays outside at the end
    if (w.left > 0 && M.pool.n > 60 && M.pool.goal !== 'orbit') pool(w, 'orbit', 30);
    // Danger: who is coming, how close, how heavy
    var d = Math.max(1 - Math.exp(-M.threat / 420), M.tense); M.danger += (d - M.danger) * (d > M.danger ? 0.16 : 0.045); speak(w);
  }
  // One or two small lines that belong to no plan. It keeps her awake, and it makes the quiet feel like held breath.
  function itch(w) { var a = w.random() * TAU, n = 1 + (w.random() * 2.5 | 0); for (var k = 0; k < n; k++) band(w, null, { mix: w.random() < 0.25 ? [0, 0, 0, 2 + w.random() * 3, 0, 0] : [0, 14 + w.random() * 26, w.random() < 0.3 ? 4 : 0, 0, 0, 0], a: a + rnd(w, -1.6, 1.6), form: 'file', across: 2, goal: 'her', v: rnd(w, 52, 70) }).ended = true; if (w.random() < 0.4) think(w, 'one'); }
  // They came to be held, not to break her. When she fades a lot in a few seconds, or is nearly gone for the first time,
  // everyone who is not already at her dress stops, steps back and is ashamed for a while. She gets one breath. So does the story.
  function shame(w) {
    var M = w.mind, T = M.T, L = M.trail, k, top = 0; M.trailIn -= TICK; if (M.trailIn <= 0) { M.trailIn = 1; L.push(w.her); if (L.length > 14) L.shift(); } for (k = 0; k < L.length; k++) if (L[k] > top) top = L[k];
    var nearly = !M.mercy && w.her < 26; if (w.left < 1 || w.t - M.shameAt < 20 || !(nearly || top - w.her > T.enough * level(w).enough)) return; M.shameAt = w.t; if (nearly) M.mercy = true; if (w.random() < 0.6 - T.turn * 0.1 && M.temper === 'reckless') return;
    think(w, 'mercy', { must: true }); M.plans.forEach(function (P) { P.fled = true; finish(w, P); }); M.plans.length = 0; M.rest = rnd(w, 4, 8) * (0.5 + 0.5 * T.lull) * level(w).lull;
    M.bands.forEach(function (b) { if (!b.pool && b.d > 200 && b.n) { goal(b, 'flee'); pace(b, 60); b.back = true; } });
  }
  // Her eyes are open: stay far and come together. The moment they close she has no guns and no hands, and they know it.
  function dark(w) {
    var M = w.mind; if (w.t - M.dark < 14 || w.left < 200 || M.plans.some(function (P) { return !P.hot; })) return; M.dark = w.t; if (w.random() > (0.75 - M.T.turn * 0.45) * (level(w).two > 0.5 ? 1 : 0.5)) return;
    start(w, 'dark', afterdark);
  }
  function* afterdark(w, P) {
    var M = w.mind, L = [band(w, P, { mix: mix(P.n * 0.3, 0.05, 0.1, P.great * 0.5), a: P.a - 0.5, form: 'wedge', v: 74, take: 1 }), band(w, P, { mix: mix(P.n * 0.3, 0.05, 0.1, P.great * 0.5), a: P.a + 0.5, form: 'wedge', v: 74, take: 1 })];
    yield* until(function () { return M.now.grace <= 0; }, 9); charge(w, P, L, 74, 'bare'); yield* fight(w, P, L);
  }
  function begin(w) {
    var M = w.mind; M.lookIn = 0; look(w); if (w.left < w.souls * 0.115) { start(w, 'last', last); return; }
    var name = choose(w); if (M.again && w.random() < 0.6) think(w, 'again', { must: true }); start(w, name, PLANS[name].go, M.pool.n > 260 && w.random() < 0.6 ? Math.atan2(M.pool.y, M.pool.x) : undefined);
  }
  root.Mind = { make: make, step: step, mob: mob, PLANS: PLANS, TEMPERS: TEMPERS, WORDS: WORDS };
})(typeof window === 'undefined' ? globalThis : window);
