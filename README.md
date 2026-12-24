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

`sticky-notes/` is a one-on-one bomb duel in the same notebook. You are one guy. Open `sticky-notes/index.html`.
Swipe to launch yourself, tap to throw a sticky, BOOM sets them all off. One hit kills, but your own bombs only throw you. First to seven.

- `rules.js` has the physics, the names of the plays, and the bot. The bot can only launch, throw and press the button, same as you.
- `draw.js` draws it, slows time while you aim, and handles touch and sound.
