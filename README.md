# SALT MIRROR: parry-only arena — 120ms perfect window pays x2, chain to x8, 6 bolt kinds, boss every 5 waves

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/egisiqotuje08/best-arcade-game-20261201-2000-ke5/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/egisiqotuje08/best-arcade-game-20261201-2000-ke5/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A parry-only arena game. You have no weapon — only a mirror wedge. Reflect every bolt back at the salt sentries that fired it. Catch a bolt inside the last 120 ms for a PERFECT parry that pays x2 and cracks the salt-glass fracture effect. Chain reflections to x8, graze close bolts for bonus, draft one of nine upgrades between waves, and face THE GLAZIER every 5 waves.

Six bolt kinds, each with its own silhouette, colour and behaviour: NEEDLE (thin triangle, fast), ORB (ring, slow and big), SHARD (diamond, bounces off walls), SEEKER (arrowhead, homes in), SPLITTER (double dot, forks into two), LANCE (long bar on a telegraphed line). The nearest threat always carries a white rim and chevron so your eye lands on it first. Every death names its killer: SHATTERED BY NEEDLE.

## Play

- WASD / arrow keys — move
- Mouse — aim the mirror wedge
- Click / Space — parry (reflect bolts inside the wedge)
- 1 / 2 / 3 — pick a draft upgrade, 4 — skip for +20 salt
- R — instant restart

Score at the top, lives as hearts in the left corner, wave in the right corner, game over with the final score.

## Run locally

```sh
node serve.ts --port 18080   # then open http://localhost:18080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

Static files only: `game/index.html` plus ES modules under `game/src/`, no network requests, no libraries. `?autopilot=1&seed=3&speed=4` lets the built-in bot play (it reaches wave 6); `?shot=cover|boss|draft|gameover` stages the screenshot scenes.

## Structure

- `game/src/config.js` — tuning numbers, bolt kinds, upgrade pool
- `game/src/rng.js` — seeded random generator
- `game/src/input.js` — keyboard and mouse, sampled per frame
- `game/src/world.js` — game state, wave and draft flow
- `game/src/enemies.js` — salt sentries and THE GLAZIER boss
- `game/src/bolts.js` — the six bolt behaviours
- `game/src/parry.js` — mirror-wedge reflection, perfect window, chain, graze
- `game/src/fx-fracture.js` — salt-glass fracture effect, popups, sparks
- `game/src/render.js` — arena and sprites, nearest-threat rim
- `game/src/hud.js` — score, lives, wave, chain, legend chips
- `game/src/screens.js` — title, upgrade draft, game over
- `game/src/audio.js` — synthesized WebAudio blips
- `game/src/autopilot.js` — soak-test bot and screenshot staging
- `game/src/main.js` — game loop wiring
- `main.ts` — hands `game/` and `screenshots/` in and writes the dossier
- `vendor/makefun-game.ts` — the kit library, unchanged

MIT licensed. Built for the make.fun best arcade game bounty.
