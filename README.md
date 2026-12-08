# Senja Strikers

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Ruiii-newbie/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Ruiii-newbie/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

5-a-side soccer under the lights: Senja FC vs Luma United. A complete,
original soccer game that plays offline in a desktop browser from its own
files — pitch, two goals, two teams, a ball, a scoreboard and a clock, with
a match that can end.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). Press ENTER to kick off, or press A to watch the computer
play both sides.

- **WASD / arrows** — move
- **SPACE** — hold to charge a shot, release to shoot
- **X** — pass (the dotted line shows your best mate)
- **SHIFT** — sprint (drains stamina)
- **Mouse** — aim your shots
- **AFTERTOUCH** — hold ← or → while your shot flies to bend it around
  the wall or the keeper; a bending shot leaves a gold trail
- **Free kicks** — a tackle from behind is a foul: a wall forms, you hold
  SPACE to charge, release to shoot, and bend it at the far corner
- **R** — play again after full time

A match lasts 90 game-minutes (about 90 seconds of play), two halves,
with a half-time break and a full-time result that names every scorer.

## Screenshots

The four dossier screenshots are photographed from real autopilot
playthroughs (`?capture=1`), never posed: a dense mid-match frame, a goal
celebration, a real free kick with the wall set, and the full-time panel.

## Entry

Built for the [make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600).
`main.ts` hands the game in: it copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json`.
