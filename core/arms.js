/*
  Come Home: everything she can do. war.js calls Arms.step once per step, the picture calls hold, release, tap and slide.

  The rules, all of them:
  1. The halo is 15 barrels on a ring. They shoot alone, but only outward of where they sit. A barrel you pull lifts off, passes
     over the others and shoves them aside where it lands. After it moves it needs a moment to wind up again, the big ones longer.
  2. People climbing on a barrel jam it. A pat on it knocks it free at once, wound up.
  3. Tap: her hand. Pat again right as it is ready and the next one comes sooner and lands harder, four times over.
  4. Hold: the dead slide home. Red ones heal her, blue ones get up again. The barrels on that side go silent,
     and the more she holds in her arms, the more of the halo goes silent.
  5. Let go: the sun. Flick to throw it faster or bend it. It is made of the dead, so holding toward it calls it back.
     Catch it and she has all of it again, and what it rolled up. Miss it and it lands on her.
  6. Let go gently with too much in her arms (flick, and it is only a very big sun): her eyes open. People stand still only while she looks at them. Her hands have no wait, and where
     they touch, the dead get up, take the living by the hand and walk home. Then she shuts her eyes and is alone for a bit.
*/
(function (root) {
  'use strict';
  //          small  medium  large  doom
  var RATE = [0.064, 0.043, 0.028, 0.019];     // seconds between bullets when wound up
  var HURT = [1, 1.3, 1.8, 2.6];               // what one bullet does
  var LOOSE = [0.05, 0.065, 0.09, 0.12];       // how far a bullet may stray, in radians
  var ARC = [0.65, 0.6, 0.55, 0.5];           // how far it can turn away from straight outward
  var HALF = [0.062, 0.078, 0.1, 0.13];        // half of the place it takes on the ring, in radians
  var TOP = [6, 4.2, 2.7, 1.7];                // fastest it slides, radians a second
  var GRIP = [40, 24, 13, 8];                  // how quickly it gets going and stops
  var HEAVY = [1, 2, 5, 12];                   // who gives way when two meet
  var WIND = [0.4, 0.8, 1.4, 2.2];              // seconds to wind up after moving
  var REACH = 430, FAR = 400, ARM = 450;       // how far things go: bullets from the halo, gathering and the hand from her
  var WAIT = [1.1, 1, 0.9, 0.8, 0.7], WIDEHAND = [23, 25, 28, 31, 34], PRESS = [55, 66, 80, 96, 115], BEAT = 0.11;
  var BIG = 250, TERRIBLE = 900, MOST = 2600;
  var CONE = 0.85;                             // half of how wide her arms reach, radians
  var LAY = new Int32Array(16);

  function make(w) {
    var guns = [];
    [3, 0, 1, 0, 2, 0, 1, 0, 0, 1, 0, 2, 0, 1, 0].forEach(function (k, i, L) {
      var a = Math.PI / 2 - (i > L.length / 2 ? 6.2832 : 0) + i / L.length * 6.2832, H = root.War ? root.War.HALO : 168;
      guns.push({ i: i, a: a, want: a, v: 0, aim: a, go: a, kind: k, heat: 0, cool: 0, jam: 0, climb: 0, spin: 1, blind: 0, nuke: 0, look: i * 0.03, busy: false, hush: false, glide: false, up: false, lift: 0, at: 0, x: Math.cos(a) * H, y: Math.sin(a) * H });
    });
    w.arms = {
      guns: guns, shots: [], shells: [], suns: [], hands: [], risen: [], belly: 0, open: 0, eyes: 0, terror: 0, look: -Math.PI / 2, holding: false, recoil: 0, handReady: 1,
      beat: 0, since: 9, flub: false, hush: 0, full: 0, best: 0, grace: 0, long: 0, bare: 0, quick: 0, held: new Float32Array(24), lost: 0, tick: 0,
      took: { gun: 0, hand: 0, sun: 0, arms: 0, dread: 0 }, bodies: { terrors: 0, catches: 0, drops: 0, throws: 0, jams: 0, clangs: 0 }
    };
  }

  // keep only what fn says yes to, without making a new list
  function keep(L, fn) { var n = 0, i; for (i = 0; i < L.length; i++) if (fn(L[i])) L[n++] = L[i]; L.length = n; }
  function say(w, type, x, y, size, power) { w.heard.push({ type: type, x: x || 0, y: y || 0, size: size || 0, power: power || 0 }); }
  function lift(w, k) { var c = root.War.cellOf(w.dx[k], w.dy[k]); if (c >= 0) w.pile[c] = Math.max(0, w.pile[c] - root.War.MASS[w.ds[k]]); w.dl[k] = 0; }
  // someone is home: a red one warms her, a blue one gets up again
  function welcome(w, team, mass) { w.home++; if (team) w.her = Math.min(100, w.her + mass * 0.006); else w.children = Math.min(700, w.children + mass); }

  function step(w, dt) {
    var W = root.War, A = w.arms, i; A.tick++;
    A.open += ((A.holding ? 1 : 0) - A.open) * Math.min(1, dt * 7); A.recoil *= Math.pow(0.02, dt); A.quick -= dt; if (A.bare > 0) { A.bare -= dt; if (A.bare <= 0) { A.bare = 0; say(w, 'wake'); } }
    A.since += dt; A.handReady = A.bare > 0 ? 0 : Math.max(0, Math.min(1, 1 + A.since / WAIT[A.beat]));
    // her children: every one who falls is missing until someone carries them home. a few find the way alone
    var fell = w.lost - A.lost; A.lost = w.lost; w.children = Math.max(60, Math.min(700, w.children - fell + dt * 3));
    ring(w, dt); guns(w, dt);
    keep(A.shots, function (q) { q.t += dt; return q.t < 0.13; });
    keep(A.shells, function (q) { q.t += dt; if (q.t < q.long) return true; var k = w.kills, big = q.r > 50; W.blast(w, q.x2, q.y2, q.r, big ? 130 : 10, big); A.took.gun += w.kills - k; return false; });
    if (A.open > 0.3 && A.grace <= 0) gather(w, dt);
    A.full = A.belly >= TERRIBLE ? (A.full < 2 && say(w, 'full', 0, 0, 2), 2) : A.belly >= BIG ? (A.full < 1 && say(w, 'full', 0, 0, 1), 1) : 0;
    if (A.hands.length) keep(A.hands, function (h) { h.t += dt; if (!h.hit && h.t > h.fall) { h.hit = true; pat(w, h); } return h.t < h.fall + 0.6; });
    if (A.suns.length) keep(A.suns, function (b) { return roll(w, b, dt); });
    dread(w, dt);
    if (A.risen.length) walk(w, dt);
    // her eyelids: they lift a little when her arms are nearly too full, or when she is nearly gone
    var lid = A.grace > 0 ? 1 : Math.max(Math.min(0.5, Math.max(0, (A.belly - 500) / 800)), w.her < 30 ? (30 - w.her) / 100 : 0);
    A.eyes += (lid - A.eyes) * Math.min(1, dt * (A.grace > 0 ? 9 : 3)); A.terror += Math.max(-dt * 0.9, Math.min(dt * 5, (A.grace > 0 ? 1 : 0) - A.terror));
  }

  /* ------------------------------------------------------------ the halo */
  // A barrel on its way lifts off the ring and passes over the others. Where it comes down it shoves them aside, the heavy ones less.
  var row = [];
  function ring(w, dt) {
    var W = root.War, G = w.arms.guns, n = G.length, i, p, moving = false, g, h, gap, need, a, b, m;
    for (i = 0; i < n; i++) {
      g = G[i]; var e = g.want - g.a, k = g.kind, v = Math.max(-TOP[k], Math.min(TOP[k], e * GRIP[k] * 0.28)); g.v += (v - g.v) * Math.min(1, dt * GRIP[k]);
      if (Math.abs(g.v) < 0.004 && Math.abs(e) < 0.004) { g.v = 0; g.glide = false; } else moving = true;
      g.a += g.v * dt; g.up = Math.abs(e) > 0.3; g.lift += ((g.up ? 1 : 0) - g.lift) * Math.min(1, dt * 14); if (g.lift < 0.01) g.lift = 0; else moving = true;
      if (g.a > 7) { g.a -= Math.PI * 2; g.want -= Math.PI * 2; } else if (g.a < -7) { g.a += Math.PI * 2; g.want += Math.PI * 2; }
    }
    if (!moving) return;
    row.length = 0; for (i = 0; i < n; i++) if (!G[i].up) { G[i].at = ((G[i].a % 6.283185307) + 6.283185307) % 6.283185307; row.push(G[i]); } row.sort(function (x, y) { return x.at - y.at; }); m = row.length;
    for (p = 0; p < 4 && m > 1; p++) for (i = 0; i < m; i++) {      // forward, then backward, so a shove runs through the whole row
      a = p % 2 ? m - 1 - i : i; b = (a + 1) % m; g = row[a]; h = row[b]; need = HALF[g.kind] + HALF[h.kind]; gap = h.at - g.at + (b === 0 ? 6.283185307 : 0); if (gap >= need) continue;
      var mg = HEAVY[g.kind] * (g.glide ? 6 : 1), mh = HEAVY[h.kind] * (h.glide ? 6 : 1), s = need - gap; nudge(g, -s * mh / (mg + mh)); nudge(h, s * mg / (mg + mh));
    }
    for (p = 0; p < 3 && m > 1; p++) {                              // a last strict pass, starting behind the widest gap: nobody stands inside anybody
      need = -9; for (i = 0; i < m; i++) { b = (i + 1) % m; gap = row[b].at - row[i].at + (b === 0 ? 6.283185307 : 0) - HALF[row[i].kind] - HALF[row[b].kind]; if (gap > need) { need = gap; a = b; } }
      for (i = 0; i < m - 1; i++) { g = row[(a + i) % m]; b = (a + i + 1) % m; h = row[b]; s = g.at - (b === 0 ? 6.283185307 : 0) + HALF[g.kind] + HALF[h.kind] - h.at; if (s > 0) nudge(h, s); }
    }
    for (i = 0; i < n; i++) { g = G[i]; g.x = Math.cos(g.a) * (W.HALO + g.lift * 14); g.y = Math.sin(g.a) * (W.HALO + g.lift * 14); }
  }
  function nudge(g, d) { g.at += d; g.a += d; if (!g.glide) g.want += d; }
  // Look along a few lines for the best one. Dead bodies in the way count against it, and that is how a side goes blind.
  function sight(w, G) {
    var W = root.War, r = w.random, veil = W.VEIL || 9, thick = W.THICK || 0.02, arc = ARC[G.kind], best = 0, ba = G.go, all = 0, seen = 0, k, d;
    for (k = 0; k < 16; k++) {
      var a = k < 4 ? G.go + (r() - 0.5) * 0.3 : G.a + (r() - 0.5) * 2 * arc; if (Math.abs(W.turn(a - G.a)) > arc) continue; var n = 0, open = 1, c = Math.cos(a), s = Math.sin(a);
      for (d = 16; d < REACH - 14; d += 14) {
        var q = W.cellOf(G.x + c * d, G.y + s * d); if (q < 0 || w.stone[q]) break; var p = w.pile[q]; if (p > veil && d > 26) { p = 1 - Math.min(0.42, (p - veil) * thick); open *= p * p; }
        var i = w.head[q], z = 0; while (i >= 0 && z < 6) { if (w.team[i]) { var worth = (1 + w.size[i] * 0.8) * (470 - d) / 450; n += worth * open; all += worth; seen += worth * open; } i = w.link[i]; z++; }
      }
      if (n > best) { best = n; ba = a; }
    }
    G.go = ba; G.busy = best > 0.12; G.blind += ((all > 3 ? 1 - seen / all : 0) - G.blind) * 0.4;
  }
  function guns(w, dt) {
    var W = root.War, A = w.arms, r = w.random, k0 = w.kills, i, n;
    A.hush = A.open > 0.3 && A.grace <= 0 ? Math.min(Math.PI, CONE + A.belly / TERRIBLE * 1.1) : 0;
    for (i = 0; i < A.guns.length; i++) {
      var G = A.guns[i], k = G.kind; G.heat = Math.max(0, G.heat - dt); G.look -= dt;
      if ((A.tick + i) % 8 === 0) {                        // is somebody climbing on it
        n = 0; W.near(w, G.x, G.y, 13, function (q) { if (w.team[q]) n += w.size[q]; }); var quick = Math.abs(G.v) > 0.8;
        G.climb = Math.max(0, Math.min(1, G.climb + (n && !quick ? 0.03 + Math.min(8, n) * 0.022 : quick ? -0.4 : -0.12)));
        if (G.climb >= 1 && G.jam <= 0) { G.jam = 4; G.climb = 0; A.bodies.jams++; say(w, 'jam', G.x, G.y, k); }
      }
      G.hush = A.grace > 0 || A.bare > 0 || (A.hush > 0 && Math.abs(W.turn(G.a - A.look)) < A.hush);
      if (G.jam > 0) { G.jam -= dt; G.spin = 0; G.busy = false; continue; }
      if (G.hush || Math.abs(G.v) > 0.3) G.spin = Math.max(0, G.spin - dt * 2.2); else G.spin = Math.min(1, G.spin + dt / WIND[k]);
      if (G.hush) { G.busy = false; continue; }
      if (G.look <= 0) { G.look = 0.3 + r() * 0.25; sight(w, G); }
      G.aim += W.turn(G.go - G.aim) * Math.min(1, dt * 8); n = W.turn(G.aim - G.a); if (Math.abs(n) > ARC[k]) G.aim = G.a + (n > 0 ? ARC[k] : -ARC[k]);
      if (!G.busy) { G.cool = 0; continue; }
      G.cool -= dt * (0.3 + 0.7 * G.spin);
      while (G.cool <= 0) {
        G.cool += RATE[k]; G.heat = 0.06; var a = G.aim + (r() - 0.5) * 2 * LOOSE[k] * (1.6 - 0.6 * G.spin), d = W.ray(w, G.x, G.y, a, HURT[k], REACH);
        if (A.shots.length < 420) A.shots.push({ x: G.x, y: G.y, a: a, d: d, t: 0 });
        if (k > 1 && r() < (k === 3 ? 0.03 : 0.018)) { d = Math.min(REACH, Math.max(90, d + (r() - 0.3) * 60)); A.shells.push({ x: G.x, y: G.y, x2: G.x + Math.cos(a) * d, y2: G.y + Math.sin(a) * d, t: 0, long: 0.7, r: 27 }); }
      }
      if (k === 3 && (G.nuke += dt * G.spin / 12) >= 1) nuke(w, G);
      if (r() < dt * 8) say(w, 'gun', G.x, G.y, k);
    }
    A.took.gun += w.kills - k0;
  }
  // The doom gun saves up. When it is ready it drops one big one on the thickest crowd it can reach. It does not care who is there.
  function nuke(w, G) {
    var W = root.War, r = w.random, best = 14, bx = 0, by = 0, i, j, k; for (k = 0; k < 26; k++) {
      var a = G.a + (r() - 0.5) * 2 * ARC[3], d = 150 + r() * 250, x = G.x + Math.cos(a) * d, y = G.y + Math.sin(a) * d, c = W.cellOf(x, y), n = 0; if (c < W.N * 5 || c > W.N * (W.N - 5)) continue;
      for (j = -4; j <= 4; j += 2) for (i = -4; i <= 4; i += 2) { var q = w.head[c + j * W.N + i], z = 0; while (q >= 0 && z++ < 6) { n += w.team[q] ? W.MASS[w.size[q]] : -1.5; q = w.link[q]; } }
      if (n > best) { best = n; bx = x; by = y; }
    }
    if (best <= 14) { G.nuke = 0.96; return; } G.nuke = 0; w.arms.shells.push({ x: G.x, y: G.y, x2: bx, y2: by, t: 0, long: 1.15, r: 84 }); say(w, 'nuke', bx, by, 84);
  }

  /* ------------------------------------------------------------ the hand */
  // ago: seconds since the finger went down. the beat is judged there, and the next wait counts from there too
  function tap(w, x, y, ago) {
    var A = w.arms; if (w.state !== 'play' || A.bare > 0) return false; var a = Math.atan2(y, x), far = Math.hypot(x, y); if (far > ARM && A.grace <= 0) { x *= ARM / far; y *= ARM / far; far = ARM; }
    if (A.grace > 0) { if (A.quick > 0) return false; A.quick = 0.08; A.look = a; A.hands.push({ x: x, y: y, t: 0, hit: false, fall: 0.12, power: 4, r: 30, dread: true }); say(w, 'hand', x, y, 60, 5); return true; }
    if (A.holding) return false; ago = Math.max(0, Math.min(0.5, ago || 0)); var since = A.since - ago;
    if (since < -BEAT) { A.flub = true; return false; }           // too early. the rhythm is gone
    A.beat = !A.flub && since <= BEAT ? Math.min(4, A.beat + 1) : 0; A.flub = false; A.since = ago - WAIT[A.beat]; A.handReady = Math.max(0, ago / WAIT[A.beat]); A.look = a;
    A.hands.push({ x: x, y: y, t: 0, hit: false, fall: 0.12 + far * 0.0009, power: A.beat, r: WIDEHAND[A.beat], dread: false }); say(w, 'hand', x, y, WIDEHAND[A.beat], A.beat); return true;
  }
  // a hand is soft: some of the little ones slip out between the fingers, unless it comes down right on the beat
  function pat(w, h) {
    var W = root.War, A = w.arms, k0 = w.kills, r = h.r, dmg = PRESS[h.power], i; w.shake = Math.max(w.shake, 3 + h.power * 1.5); say(w, 'pat', h.x, h.y, r, h.power);
    if (h.dread) rise(w, h.x, h.y);
    var slip = 0.5 - h.power * 0.12; W.near(w, h.x, h.y, r, function (q, d) { if (w.size[q] === 1 && w.random() < slip) return; var f = (d + 1) * w.size[q]; W.harm(w, q, dmg * (1.15 - 0.5 * d / r), (w.x[q] - h.x) / f * 70, (w.y[q] - h.y) / f * 70); });
    for (i = w.pillars.length - 1; i >= 0; i--) { var p = w.pillars[i]; if (Math.hypot(p.x - h.x, p.y - h.y) < r * 0.6 + p.r) { p.hp -= dmg * 2; say(w, 'crack', p.x, p.y, p.r, Math.max(0, p.hp)); if (p.hp <= 0) W.breakPillar(w, p); } }
    if (!h.dread) for (i = 0; i < A.guns.length; i++) { var G = A.guns[i]; if ((G.jam > 0 || G.climb > 0.25) && Math.hypot(G.x - h.x, G.y - h.y) < r + 12) { if (G.jam > 0) { G.spin = 1; A.bodies.clangs++; say(w, 'clang', G.x, G.y, G.kind); } G.jam = 0; G.climb = 0; } }
    A.took[h.dread ? 'dread' : 'hand'] += w.kills - k0;
  }

  /* ------------------------------------------------------- her arms, the sun */
  function gather(w, dt) {
    var W = root.War, A = w.arms, c = Math.cos(A.look), s = Math.sin(A.look), wide = Math.cos(CONE), k, d, z, gulp = 0, k0 = w.kills;
    for (k = 0; k < w.dn; k++) {
      if (w.dl[k] <= 0) continue; var x = w.dx[k], y = w.dy[k]; d = Math.sqrt(x * x + y * y); if (d > FAR || x * c + y * s < wide * d) continue; z = w.ds[k];
      if (d < W.CORE + 12) { lift(w, k); A.belly += W.MASS[z]; welcome(w, w.dt[k], W.MASS[z]); if (z > gulp) gulp = z; continue; }
      var a = W.cellOf(x, y), f = Math.min(1, (FAR - d + 60) * 2.2 * dt * A.open / Math.sqrt(z) / d); w.dx[k] = x -= x * f; w.dy[k] = y -= y * f; w.da[k] += dt * 5; var b = W.cellOf(x, y);
      if (a !== b) { if (a >= 0) w.pile[a] = Math.max(0, w.pile[a] - W.MASS[z]); if (b >= 0) w.pile[b] += W.MASS[z]; }
    }
    for (k = 0; k < w.n; k++) {                            // small living ones who stand too close, hers too
      if (w.hp[k] <= 0 || (z = w.size[k]) > 2) continue; x = w.x[k]; y = w.y[k]; d = Math.sqrt(x * x + y * y); if (d > 215 || x * c + y * s < wide * d) continue;
      f = (250 - d) * 16 * A.open * dt / (z * z) / d; w.vx[k] -= x * f; w.vy[k] -= y * f; if (d < W.CORE + 14) { if (w.team[k]) A.belly += W.MASS[z]; welcome(w, w.team[k], w.team[k] ? 0 : W.MASS[z]); W.kill(w, k, 2); if (z > gulp) gulp = z; }
    }
    A.belly = Math.min(MOST, A.belly); A.took.arms += w.kills - k0; if (gulp) say(w, 'gulp', c * W.CORE, s * W.CORE, gulp, A.belly);
  }
  function hold(w, a) { var A = w.arms; if (w.state !== 'play') return; A.look = a; if (A.grace > 0) return; if (!A.holding) { A.holding = true; A.beat = 0; } }
  // flick: { vx, vy } how fast the finger was going, page units a second. along the throw is speed, across it is bend
  function release(w, flick) {
    var W = root.War, A = w.arms; if (!A.holding) return; A.holding = false; if (A.belly < 12) return;
    var m = A.belly, c = Math.cos(A.look), s = Math.sin(A.look), on = flick ? Math.max(-0.2, Math.min(1, (flick.vx * c + flick.vy * s) / 1600)) : 0, bend = flick ? (flick.vy * c - flick.vx * s) / 1100 : 0;
    A.belly = 0; A.beat = 0; A.best = Math.max(A.best, m);
    if (m >= TERRIBLE && on < 0.35) {                        // too much, and she does not throw it. she looks up
      A.long = A.grace = 4 + (m - TERRIBLE) / (MOST - TERRIBLE) * 3; A.bodies.terrors++; A.open = 0; A.held.fill(1.2); say(w, 'terror', 0, 0, m, A.grace); w.shake = Math.max(w.shake, 14); return;
    }
    var r = size(m), v = 400 + 240 * on; A.recoil = 1; A.bodies.throws++;
    bend = Math.max(0, Math.min(1, Math.abs(bend) - 0.18)) * (bend < 0 ? -1 : 1);      // a small slip of the finger does not bend it
    A.suns.push({ x: c * (W.CORE + r * 0.6), y: s * (W.CORE + r * 0.6), vx: c * v, vy: s * v, r: r, m: m, t: 0, roll: 0, curl: bend * 2.6 / (1 + m / 1200), back: false, held: false }); say(w, 'spit', c * W.CORE, s * W.CORE, r, m);
  }
  function size(m) { return 9 + Math.pow(m, 0.44) * 2.1; }
  function roll(w, b, dt) {
    var W = root.War, A = w.arms, k0 = w.kills, i, d = Math.hypot(b.x, b.y), v, f; b.t += dt;
    if (b.curl) { f = b.curl * dt; v = b.vx; b.vx = v * Math.cos(f) - b.vy * Math.sin(f); b.vy = v * Math.sin(f) + b.vy * Math.cos(f); b.curl *= Math.pow(0.6, dt); }
    b.held = A.holding && b.t > 0.3 && d < FAR + 160 && Math.abs(W.turn(Math.atan2(b.y, b.x) - A.look)) < CONE;
    if (b.held) { f = 1100 * A.open / (1 + b.m / 900) * dt; b.vx -= b.x / d * f; b.vy -= b.y / d * f; f = Math.pow(0.35, dt); v = (b.vx * b.y - b.vy * b.x) / d; b.vx -= b.y / d * v * (1 - f); b.vy += b.x / d * v * (1 - f); }
    f = Math.pow(b.held ? 0.9 : 0.62, dt); b.vx *= f; b.vy *= f; b.x += b.vx * dt; b.y += b.vy * dt; v = Math.hypot(b.vx, b.vy); b.roll += v * dt / b.r; d = Math.hypot(b.x, b.y); b.back = b.vx * b.x + b.vy * b.y < 0;
    if (b.back && d < W.CORE + b.r * 0.7 + 8) {              // it came home
      if (b.held) { A.belly = Math.min(MOST, A.belly + b.m); A.bodies.catches++; say(w, 'catch', b.x, b.y, b.r, b.m); return false; }
      w.her -= 1.5 + b.m / 90; w.touch = 1; w.shake = 14; A.bodies.drops++; say(w, 'drop', b.x, b.y, b.r, b.m); burst(w, b, k0); return false;
    }
    if ((v < 55 && !b.held) || d > 1250) { burst(w, b, k0); return false; }
    W.near(w, b.x, b.y, b.r, function (q) {
      var mass = W.MASS[w.size[q]], red = w.team[q]; if (w.hp[q] <= b.m * 0.45 + 8) { W.kill(w, q, red ? 2 : 0); if (red) { b.m = Math.min(MOST, b.m + mass * 0.4); b.r = size(b.m); } f = b.m / (b.m + mass * 3); }
      else { W.harm(w, q, b.m * dt * 9, 0, 0); f = Math.exp(-dt * mass / b.m * 7); } b.vx *= f; b.vy *= f;
    });
    for (i = w.pillars.length - 1; i >= 0; i--) { var p = w.pillars[i]; if (Math.hypot(p.x - b.x, p.y - b.y) > b.r + p.r) continue; if (b.m >= BIG) { W.breakPillar(w, p); b.vx *= 0.7; b.vy *= 0.7; } else { p.hp -= b.m * 1.6; if (p.hp <= 0) W.breakPillar(w, p); burst(w, b, k0); return false; } }
    A.took.sun += w.kills - k0; return true;
  }
  // it falls apart into people again. about a third of it is still worth gathering
  function burst(w, b, k0) {
    var W = root.War, r = w.random, m = b.m * 0.35, n = 0; W.blast(w, b.x, b.y, b.r * 1.1, 14 + b.m * 0.06, false);
    while (m > 0 && n++ < 110) { var z = m > 90 && r() < 0.4 ? 3 : m > 30 && r() < 0.4 ? 2 : 1, a = r() * 6.283, d = Math.sqrt(r()) * b.r * 1.7, x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d; m -= W.MASS[z]; if (Math.hypot(x, y) > W.CORE + 14) W.body(w, x, y, z, 1, r() * 6.283); }
    w.arms.took.sun += w.kills - k0; say(w, 'burst', b.x, b.y, b.r, b.m);
  }

  /* ------------------------------------------------------------ her eyes open */
  function dread(w, dt) {
    var W = root.War, A = w.arms, i, k; if (A.grace <= 0) return; A.grace -= dt;
    if (A.grace <= 0) { A.grace = 0; A.bare = 2.8; A.since = 0; A.beat = 0; say(w, 'calm'); return; }
    for (i = 0; i < 24; i++) { A.held[i] = Math.max(0, A.held[i] - dt); if (Math.abs(W.turn((i + 0.5) / 24 * 6.28318 - A.look)) < 0.8) A.held[i] = Math.max(A.held[i], 0.9); }
    for (i = 0; i < w.n; i++) {
      if (w.hp[i] <= 0) continue; k = Math.floor((Math.atan2(w.y[i], w.x[i]) / 6.28318 + 1) * 24) % 24;
      if (A.held[k] > 0) { w.vx[i] = w.vy[i] = 0; if (w.cool[i] < 0.4) w.cool[i] = 0.4; }              // seen. nobody moves
      else if (w.team[i]) { var d = Math.hypot(w.x[i], w.y[i]); if (d > W.CORE + 20) { k = W.FAST[w.size[i]] * 0.8 * dt / d; w.x[i] -= w.x[i] * k; w.y[i] -= w.y[i] * k; } }   // not seen. they run at her
    }
  }
  function rise(w, x, y) {
    var A = w.arms, n = 0, k; for (k = 0; k < w.dn && n < 45 && A.risen.length < 420; k++) { if (w.dl[k] <= 0) continue; var dx = w.dx[k] - x, dy = w.dy[k] - y; if (dx * dx + dy * dy > 5600) continue; n++; A.risen.push({ x: w.dx[k], y: w.dy[k], s: w.ds[k], team: w.dt[k], t: 0, run: w.random() * 6, free: w.ds[k], took: 0 }); lift(w, k); }
    if (n) say(w, 'rise', x, y, n);
  }
  // the dead walk home. each of them takes the living by the hand on the way, as many as it is big. a bigger one needs a lot of hands
  function walk(w, dt) {
    var W = root.War, A = w.arms, r = w.random, k0 = w.kills, took = 0, tx = 0, ty = 0;
    keep(A.risen, function (q) {
      q.t += dt; if (q.t < 0.35) return true; var d = Math.hypot(q.x, q.y); if (d < W.CORE + 10) { welcome(w, q.team, W.MASS[q.s]); w.her = Math.min(100, w.her + q.took * 0.006); return false; }
      var v = Math.min(1, (q.t - 0.35) * 2) * 165 * dt / d; q.x -= q.x * v; q.y -= q.y * v; q.run += dt * 7; if (q.free <= 0) return true;
      var c = W.cellOf(q.x, q.y); if (c < W.N + 1 || c > W.N * W.N - W.N - 2) return true;
      for (var j = -1; j < 2 && q.free > 0; j++) for (var i = -1; i < 2 && q.free > 0; i++) { var n = w.head[c + j * W.N + i]; while (n >= 0 && q.free > 0) {
        if (w.team[n] && w.hp[n] > 0 && Math.hypot(w.x[n] - q.x, w.y[n] - q.y) < 9 + W.WIDE[w.size[n]]) {
          if (w.size[n] <= q.s) { q.free--; q.took += W.MASS[w.size[n]]; took++; tx = w.x[n]; ty = w.y[n]; W.kill(w, n, 2); }
          else { q.free = 0; W.harm(w, n, 12 * W.MASS[q.s], 0, 0); if (r() < 0.6) { W.body(w, q.x, q.y, q.s, q.team, r() * 6.28); return false; } }   // too big for one. they hang on to it, and it takes many
        } n = w.link[n]; } }
      return true;
    });
    A.took.dread += w.kills - k0; if (took) say(w, 'take', tx, ty, took);
  }

  // Pull a barrel toward an angle. Call it as often as the finger moves: it follows the way the finger went around.
  function slide(w, i, a) { var G = w.arms.guns[i]; if (!G) return; G.want += root.War.turn(a - G.want); G.glide = true; }
  root.Arms = { make: make, step: step, hold: hold, release: release, tap: tap, slide: slide, BIG: BIG, TERRIBLE: TERRIBLE, CONE: CONE, FAR: FAR, HALF: HALF, ARC: ARC, WAIT: WAIT, BEAT: BEAT };
})(typeof window === 'undefined' ? globalThis : window);
