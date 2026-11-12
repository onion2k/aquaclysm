# Sluice: working on it

A jetpack platformer in pixel art, in the browser. Fly into a valve, a tank empties, and
the liquid that pours out works a mechanism that opens the next part of the level. Plain
ES modules, no build, no dependencies; the liquid is particles on WebGPU compute shaders.
The README says what the game is and how to play it; this file says how it is changed.
The house rules in `~/.claude/CLAUDE.md` apply too, and through them
`~/projects/guardrails/GUARDRAILS.md`: this project has no `guardrails/` folder.

Written 2026-11-12 from the working tree on branch `juice`, on top of `d8e8130`, from what
the code does. It began as a throwaway and is being grown; _What is not held_ is long.

## Commands

    node serve.mjs            the game at http://localhost:5190 (or $PORT)
    npm run check             the quick check: every module parses, then tools/reach.mjs (~25 s)
    node tools/reach.mjs      the level against the jetpack, in Node: finishable, not skippable
    node tools/play.mjs       the full check: the level played in a real browser with real liquid (~4 min)
    node tools/look.mjs       a picture of the game at a place: see its header for the flags

There is no pre-commit hook, no formatter and no linter installed. The tools drive a
headless Chromium through Playwright borrowed from `~/projects/artshape-game-template`
(`PLAYWRIGHT_FROM` points elsewhere).

The address takes `?dry` (no liquid, no GPU), `?soft` (liquid on the browser's CPU
adapter, about a fifth of real speed) and `?flat` (liquid, no post pass). The tools use
`soft` unless told `--gpu`, so a check never lands on the GPU by accident.

## Layout

- **The thing itself:** `src/game.js`. The player, valves and mechanisms, stepped by a fixed
  `T.step`. No page, no GPU: it runs in Node. It sees the liquid only as sensors (particles
  counted in boxes, `PROBE`), which arrive a few steps late with the boxes they were read
  in (`seen`). What happened in a step is in `game.events`, listed in the file's header.
- **Content:** `src/level.js` (tiles, things, where the liquid starts) and `src/tuning.js`
  (every game and liquid number).
- **The liquid:** `src/liquid.js`. WGSL compute shaders: count particles into 2px cells,
  blur to a density, push particles off high density, collide with the mask. The player
  and the liquid collide against the same mask (`game.mask`).
- **The picture:** `src/draw.js` (pixel art on 2D canvases: back, front, hud), `src/fx.js`
  (particles), `src/lights.js` (what gives light), `src/camera.js`, `src/post.js` (the last
  pass on WebGPU). **The sound:** `src/sound.js`.
- **The shell:** `index.html`, `src/input.js`, and `src/main.js`, the one place that wires
  everything and owns the clock. It decides nothing about the game.
- **The persisted shape:** `src/save.js`, one record in `localStorage` under
  `sluice.best.v1`: `{ time, gems, blooms }`. Read back as if anyone had written it.
- **Plans:** `plans/`.

## Model features

- **A thing the player sees and uses:** the bucket and gate. Its place in `level.js`
  (`bucket`, `gate`), its rule in `stepMechanisms` in `game.js` (a sensor read, a state,
  an event, a moving solid placed by `placeSolids`), its drawing in `drawFront` in
  `draw.js`, its stage in `tools/reach.mjs` and its check in `tools/play.mjs`.
- **A tool that measures:** `tools/reach.mjs`. It imports the game, makes up the sensor
  readings, explores by playing, and exits non-zero when a stage fails. It was seen to
  fail with the fuel doubled.

## The test API

`window.sluice`, at the foot of `src/main.js`: `game` (the live state), `sensors`,
`particles`, `best`, `posted`, `log` (the last 400 events), `tuning`, `camera`, `fx`,
`sound`, `restart()`, `teleport(x, y)`, `hold({ left, right, jet })`. `tools/browser.mjs`
opens the game for a tool and adds `waitGame(seconds)` and `waitFor(fn, seconds)`, which
wait on the game's clock. Time is not yet stepped from a test: the page runs its own
frames, and a tool waits for the clock to pass.

## Edge cases

Every path a new thing can reach:

- **Three ways to run:** `?dry` (sensors all zero), `?soft`, and the GPU. And `?flat`.
- **Restart** (`R`, the touch button): `createGame` again, the liquid reset, and `reset()`
  on camera and effects. Readings from before the restart are dropped (`epoch`).
- **Late sensors:** a reading is 2 to 12 steps old. Anything that uses one with the
  player's position must use `seen` for where it was read.
- **A moving solid** can land on the player (`unstick`) or on liquid (the embedded branch
  of `UPDATE`). A new one goes through `placeSolids` and is drawn snapped to cells.
- **The level's proof:** a new platform, wall or number in `tuning.js` can make the level
  skippable or unfinishable. `tools/reach.mjs` after either.
- **Sixteen sensors**, in one uniform array: `PROBES`. A new one takes a slot and a box
  in `probeRects`.
- **Phone:** landscape, touch buttons, no keyboard, sound only after a touch.
- **No WebGPU:** the page says so and stops (`#msg`). **No post pass:** the layers stack.
- **Three steps a frame at most:** a slow machine runs slow, it does not skip.

## Gates

None hold a figure. `tools/reach.mjs` and `tools/play.mjs` pass or fail; neither has a
baseline or a tolerance.

## Done, here

1. Criteria first, as checks in `tools/reach.mjs`, `tools/play.mjs` or a Node tool beside
   them, seen failing.
2. The edge cases above gone through.
3. `npm run check` and `node tools/play.mjs` green.
4. `tools/play.mjs` exercises the change through `window.sluice`, holding the real
   controls where it can.
5. No fuzzer. Nothing stands in.
6. Performance is not measured. Say what a change costs on the CPU adapter, and that it
   is unmeasured on a GPU.
7. Looked at with `tools/look.mjs`, at 960x540 and with `--phone --size 844x390`.
8. A new check is seen to fail with its bug put back.
9. What was not verified is said.

## What is not held

- **No frame, load or size budget,** and nothing measured. Unknown on any real GPU or phone
  until someone runs it there: every check so far was on Chromium's CPU adapter.
- **The same seed does not give the same run.** The game reads the liquid back when the
  GPU delivers it. Nothing is hashed, nothing can be replayed.
- **No fuzzer, no invariants, no mutation check, no picture tests, no leak check.**
- **No formatter, linter, type check or pre-commit hook.** The code is formatted by hand
  to Prettier's look at 160 columns.
- **Sound is unheard** by anything but a person.
- **Only a person can say** whether it is fun, whether it feels right in the hand, and
  whether it holds its frame rate.

## How a change lands

Merge commits. An agent commits on its own branch and never pushes, merges to `main` or
tags without being asked. `origin` is `github.com/onion2k/water`, private; `main` is not
protected.
