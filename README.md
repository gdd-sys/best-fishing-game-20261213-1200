# Dawnlight Pier — a quiet fishing game

[![best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/gdd-sys/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/gdd-sys/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Bounty: https://make.fun/bounty/best-fishing-game-20261213-1200

One pier, three spots, nine species, and a sun that will not wait for you.
Cast into the Reed Shallows at dawn for pike, work the Stone Jetty while the
Lantern Trout rise, and save 120 coins for a Lantern Pool permit — something
old and heavy lives under those lamps, and it only feeds at night.

## How to play

- **Aim** with the mouse or ← →, **hold SPACE / mouse** to charge the cast,
  release to throw. Farther casts reach deeper, heavier fish.
- **Watch the bobber.** Small dips are nibbles. On the **!**, strike at once —
  wary species give you barely half a second.
- **Reel by holding**, but when the fish runs, ease off: the tension meter
  sings before the line snaps. Lean **A / D** against its run to tire it.
- **Q** cycles bait (bread, worm, corn, copper lure — species have
  favourites), **1 / 2 / 3** changes spot, **L** opens the fishing log,
  **S** sells the basket, **B** opens the pier shop (bait, rods, lines, the
  Lantern Pool permit), **H** help, **M** mute.
- Every cast moves the clock 22 minutes. Species feed at their own hours:
  Ember Koi at first light, Mudbell Catfish after dark, the Widow Sturgeon
  later still. Gear changes the cast and the fight, not just the numbers.

## Run it

Static files, no build step, no network requests — open `game/index.html`
in desktop Chrome, or serve the folder:

```sh
node serve.ts            # http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in + dossier
```

## Layout

- `game/index.html` + `game/style.css` — the page shell
- `game/src/config.js` — species, spots, bait, tackle (the field guide)
- `game/src/world.js` — day state, fish generation, log and shop economy
- `game/src/render.js` — sky by the hour, water, pier, fish, panels
- `game/src/main.js` — the cast-by-cast phase loop
- `game/src/input.js`, `audio.js`, `random.js`, `shots.js` — keys/mouse,
  synthesised sound, seeded randomness, screenshot scenes
- `main.ts` — copies `game/` + `screenshots/` out and writes `dossier.json`
  via the kit's `vendor/makefun-game.ts` (unchanged)
- `screenshots/` — four real renders (`?shot=cover|wait|catch|shop&seed=7`)

All names, art and sounds are original; every fish is drawn from its species
data on canvas, and every sound is synthesised with WebAudio. MIT licensed.
Tight lines — and ease off when it runs.
