# esme-games
Makes you able to play with claude uwu..first version have chess, go, XO and there might be more who knows

## How it works

`games.js` holds three boards: chess, go, and five in a row (XO). Claude puts one in the chat with three lines:

```html
<div id="g">Loading the board</div>
<script src="https://cdn.jsdelivr.net/gh/huy209vn/esme-games@main/games.js"></script>
<script>chess(["e4", "e5"], "w")</script>
```

| Call | Moves so far | You |
| --- | --- | --- |
| `chess(moves, you)` | SAN, like `"Nf3"`, `"O-O"`, `"e8=Q"` | `"w"` or `"b"` |
| `go(moves, you, size)` | points like `"D4"` or `"pass"`, Black first. `size` is 9, 13 or 19 | `"b"` or `"w"` |
| `golab(moves, size)` | same as go. A practice board: put any stone anywhere, tap a stone to see its breaths | |
| `xo(moves, you)` | squares as `[x, y]`, X first. Five or more in a row wins | `"x"` or `"o"` |

You tap your move and press Play. The board checks the rules and sends the move into the chat:
`my move: Nf3`, `go: D4`, `go: pass` or `xo: 3,-1`. Anything you type in the box goes along on a second line.

There is no computer player in here. The board only knows the rules. Claude picks its own moves.

The chess rules come from [chess.js](https://github.com/jhlywa/chess.js) and the pieces are the cburnett set that ships with [chessground](https://github.com/lichess-org/chessground).

## No Horses

`no-horses/` is a real-time game, not a chat board: a doodle war on squared paper, blue pen against red pen.
Open `no-horses/index.html` in a browser. Drag squads, throw bombs, hit people from behind, get the flag into their house. First to three.

- `battle.js` has the rules and the bot (Gary, Brenda, and the Substitute Teacher). The bot sees what you see and gives the same orders you can.
- `draw.js` draws it and handles touch and sound.

Nothing to unlock. No horses.

## Sticky Notes

`sticky-notes/` is a sticky bomb game in the same notebook. You are one guy. Open `sticky-notes/index.html`.
Swipe to launch yourself, tap to throw a sticky, BOOM sets them all off. One hit kills, but your own bombs only throw you.
Launch into a sticky that is still flying and it is yours.

- **Duel**: one on one, first to seven.
- **Group project**: 2v2, first to ten. You get Gary.
- **Detention**: one life, they keep coming.
- **Jump**: three tall pages, a clock, and a ghost of your best run.

- `rules.js` has the physics, the maps, the names of the plays, and the bots. A bot can only launch, throw and press the button, same as you.
- `sound.js` makes every sound and the beat from scratch, no audio files.
- `draw.js` draws it, follows you around, slows time while you aim, replays your best kill, and handles touch.

## One Line

`one-line/` is minesweeper you play by dragging. Open `one-line/index.html`.
Your line opens every square it goes through the middle of, so a fast run is one long line.

- No coin flips. Gold squares mean nothing can be figured out, and any gold one is safe. No gold means a safe one is there, and a guess always loses.
- `field.js` is the board and the part that works out what can be figured out.
- `play.js` draws it and handles the mouse, fingers, sound and times.

## Snip

`snip/` is a web of threads nailed to a frame. Open `snip/index.html`.
Left click snips a thread, right click yanks a piece out. If one thread still holds the piece, the run is over. Threads grow back after 2.5 seconds, so big pieces have to be read first and cut in one burst. Clear the web against the clock. Nothing is hidden and nothing is luck.

## Hush

`hush/` is a timing game that runs on a real equation. Open `hush/index.html`.
The sheet is full of spiral waves, each turning around an eye. Tap an eye and it jumps to where its dot is. Throw opposite colours into each other, or off the edge, until everything is quiet.

- `tissue.js` is the equation (the Barkley model of excitable tissue) and the code that finds the eyes. Tapping only wakes a round patch. The jump is not programmed, it comes out of the equation.
- `hush.js` draws it, plays it and keeps your times. Every eye sings once a turn, so the sound empties out as you clear.

## Come Home

`core/` is a core defense game with no waves and no upgrades. Open `core/index.html`.
You are the Mother, one huge calm figure on a white plane. Thousands of tiny people who used to be yours are trying to come home. They have a fixed number of souls and spend them how they like: they feint, hide behind broken marble, wait until your arms are empty, and learn what you fall for. The dead stay where they fall, and piles of them stop bullets, so a side you defend for long goes blind until you gather them.

- Tap: her hand. Tap again as the ring closes and it lands harder, four times over.
- Hold: her arms open and the dead slide home. Let go: they leave as one ball. Flick to throw or bend it, hold toward it to call it back.
- Full arms, let go softly: her eyes open. People stand still only where she looks.
- Drag a gun along her halo. Pat a stuck one free. Pinch or scroll to zoom.

Files:

- `war.js` the crowd, `arms.js` her powers, `mind.js` the other side, `mother.js` how she looks, `choir.js` every sound (no audio files), `view.js` the page.
- `team/arms_bench.js` lets bots play whole fights: `SOULS=12000 LEVEL=1 node core/team/arms_bench.js 8 clumsy,good,best`.

## Come Home, the snow version

`snow/` is a moving picture of the next look, not a game yet. Open `snow/index.html`.
An ink drawing on snow: a small woman asleep in the middle of a war machine, a trench, wire, and two armies in long coats. The snow is the paper, so everything that happens stays on it. Hold anywhere and every gun that can reach it opens up.

Nothing has a health number. `scrap.js` makes things out of small patches that bend, get tired and tear, so iron crumples, brick crumbles and a tank ends up as a pile of scrap.

- `ink.js` draws every soldier once, from one small skeleton. `field.js` is the ground, the armies, the guns, the tank and the quiet night. `page.js` is camera, light and time of day. `noise.js` makes the sounds, no files. `mother.js` is how she looks awake.

## Legion

`legion/` is the next one, a WW1 core defense game in Godot. Nothing is built yet, only the plan: `legion/HANDOFF.md`.
