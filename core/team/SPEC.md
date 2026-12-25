# Come Home: spec for the team

A core defense game for phone and computer. One HTML page, plain JavaScript, no libraries, no build step, no asset files.

**The picture.** An endless white plane. In the middle sits the Mother: huge, calm, holy, eyes closed, our own original figure.
Thousands of tiny people fight around her knees. Every one is visible and falls where it stands. Five sizes: little guy, shield guy, horned beast, walker, titan. She is the sixth.
Blue ones are her children. Red ones used to be hers, and they want to come home.
Her halo is a ring of golden gun barrels around her.

**The feeling.** She is gentle the whole time while horrible things happen. When she uses her real power her eyes open, the white plane turns black, and she is terrifying. Then she is gentle again.

**What the player does (one thumb is enough).**
- tap the plane: a giant pale hand comes down there, softly
- hold on the plane: her arms open toward that point, and the dead (both sides), plus living small ones too close, slide home to her
- let go: she drops the sun, a ball made of everyone she gathered, toward where the finger is. The more she holds, the bigger and the more terrible
- drag a gun barrel along the halo to choose which side it covers

**Rules.** No waves, no money, no upgrades, no unlocks. The other side starts with a fixed number of souls (`w.left`) and spends them how it likes. When none are left she wins. If `w.her` reaches 0 she closes her arms and it is over (never call it death). About 4 to 6 minutes a run. The skill is reading what they are about to do and answering in time. The bodies stay, and piles of them (and the marble pillars) stop her bullets and hide them, so killing in one spot slowly blinds that side until she gathers the dead.

**The player** likes: rules that never change where only you get better, fast hands, reading people, risky plays, freedom instead of one right answer, machine guns doing most of the killing, things that look insane. He dislikes: babysitting units, economy, grind, death rays that clear everything, anything that plays itself, slow time.

## Files and who owns them
- `war.js` the crowd (lead). Read it first. Do not edit it: ask for a change in your report, with the exact lines.
- `mind.js` the enemy's mind. `arms.js` her powers. `mother.js` how she looks. `choir.js` every sound.
- `view.js`, `index.html` (lead).
- `team/bench.js` runs whole fights without drawing, with bots of skill 0 to 3 playing her. You may copy it to your own test file in `team/`, not change it.

Edit only your own file and your own test files in `team/`. Other people are working in this folder at the same time.

## World
Page units, she is at 0,0, y goes down the screen, angles from `Math.atan2(y, x)`. A phone shows about 620 x 1170 units with her in the middle, a computer about 1370 x 820. Dress radius `War.CORE` 92, halo radius `War.HALO` 168. People are drawn standing up, their feet at x,y.
`w` holds everything: see `make()` in war.js. `w.random()` is the only random source (so runs can be repeated). `w.heard.push({type, x, y, size, ...})` tells the picture and the sound that something happened.
Phones must hold 60 frames a second with 4000 people, so a step may cost at most about 2 ms on this machine all together. Your part should stay under about 0.4 ms. No allocations per person per step.

## Shapes the others rely on (keep these names)
`w.arms = { guns, shots, shells, suns, hands, belly, open, eyes, terror, look, holding, recoil, handReady }`
- gun `{ i, a (place on halo), aim (where it points), kind 0-3, heat, jam, busy, x, y }`
- shot `{x,y,a,d,t}`, shell `{x,y,x2,y2,t,long,r}`, sun `{x,y,vx,vy,r,m,t,roll}`, hand `{x,y,t,hit}`
- `open` 0..1 arms, `eyes` 0..1 eyelids, `terror` 0..1 how far the world has turned black, `belly` what she holds, `handReady` 0..1
`Arms.hold(w, angle)`, `Arms.release(w)`, `Arms.tap(w, x, y)`, `Arms.slide(w, gunIndex, angle)`, `Arms.make(w)`, `Arms.step(w, dt)`.
`Mind.make(w)`, `Mind.step(w, dt)`, `w.mind = { thought, ... }`. A mob is `{ id, goal: 'her'|'point'|'hold'|'orbit'|'flee'|'behind', gx, gy, r, dir, pace, lead, lx, ly, sent, dead, hurt, born }`, see how war.js uses each one.

## Style
Comments in plain simple English. Two spaces, `'use strict'`, no em-dashes anywhere. Works in Safari on iPhone. Attach to the global the way the existing files do.
