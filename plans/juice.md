# Juice: light, sound, things to do, and sparks

State: landed on main at cbaf47a, 2026-11-12.

It was built on the branch `juice`, which was brought to `main` on 2026-11-14 at the user's word (`27e7a05`) and then deleted.

The prototype plays through and is quiet, flat and empty. This makes it a game worth
playing: a lit, glowing picture, sound, things to collect and grow, and everything that
happens answered with a spark or a shake. Four parts, built side by side by four agents,
each in a worktree of its own, each owning its files and no one else's.

The aim the user gave: "Add features that make it fun and interesting. The goal is a AAA
quality browser game with exciting effects." What they have already decided, and holds:
left, right and jetpack are the only controls; valves open by flying into them; fuel
refills on landing; the supply is generous and the player cannot get stuck; water only;
nothing hurts the player; one level; pixel art; a fixed frame on a desk and landscape on a
phone; particle liquid on the GPU.

## Read first

`CLAUDE.md` (commands, layout, the test API, what is not held), then `src/main.js` to see
how the parts are wired, then the stub of the module you own: its header and signatures
are the interface, and they do not change.

## Rules for every part

- **Own files only.** Each part lists the files it may change. `src/main.js` is nobody's:
  if a part cannot be done without changing it, make the smallest change and say so in the
  report, with the reason.
- **Interfaces are fixed.** The signatures in the stubs, the event names in the header of
  `src/game.js`, the light format in `src/lights.js` and the `window.sluice` test API are
  what the other parts are built against. Add to them only where this plan says to.
- **No dependencies and no assets.** Nothing is installed, nothing is downloaded, no image
  or sound file is added. Everything is drawn or synthesised in code.
- **The GPU is busy.** Never run the game on the real GPU: use the tools as they are
  (they use Chromium's CPU adapter), never `--gpu` or mode `gpu`. On the CPU adapter the
  game runs at about a fifth of real speed; wait on the game's clock, not the wall's.
- **Knobs are named.** Game and liquid numbers live in `src/tuning.js` (part C). Each other
  module keeps its own in one object at the top of its file.
- **It still plays.** `npm run check` green, and `node tools/play.mjs` green, before the
  report. The game must still run with `?dry`, `?flat` and `?soft`.
- **Looked at.** Pictures of the change are taken with `tools/look.mjs` or a script of your
  own on `tools/browser.mjs`, looked at, and their paths given in the report. Write them
  under `tmp/`, which is ignored.
- **Commit on your branch** when the part is done and green, with a message in the house
  voice (a sentence, a blank line, a body saying what and why), ending with
  `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`. Do not push. Do not merge.
- **Report:** what was built, the checks run with their output, the pictures, anything not
  verified said plainly, and anything another part or `main.js` now needs.

## Parts

- [x] **A. Light and lens** (`src/post.js`, `src/liquid.js`, `index.html`)
- [x] **B. Sound** (`src/sound.js`, `tools/hear.mjs`)
- [x] **C. Things to do** (`src/game.js`, `src/level.js`, `src/draw.js`, `src/tuning.js`, `src/save.js`, `tools/reach.mjs`, `tools/play.mjs`)
- [x] **D. Sparks and camera** (`src/fx.js`, `src/camera.js`, `src/lights.js`)
- [x] **Merge and pass:** the four branches merged into `juice`, played through, looked at, and what they find fixed.

### A. Light and lens

`createPost(liquid, layers)` in `src/post.js` returns the pass that turns the four layers
into the finished picture on the `screen` canvas, or null where it cannot run. It shares
the liquid's WebGPU device (add what it needs to what `createLiquid` returns, and let the
liquid draw into a texture as well as its own canvas). When it runs it shows `screen` and
hides the other four canvases; the 2D layers are uploaded as textures each frame.

Built: a dark cave lit by the lights it is given (`lights`, `lightCount`: see
`src/lights.js`), with a little ambient so nothing is lost; glow (bloom) on what is
bright, so flame, valves and the water's highlights bleed light; the liquid as a lens,
bending what is behind it, with a moving shimmer and depth; the camera's `shake` (0 to 1)
as a jolt with a touch of colour fringing; the whole picture going cool and soft as `wet`
(0 to 1) rises, as if the lens were under; a vignette. The readouts (`hud`) go on last,
untouched by any of it. Pixel art stays hard-edged: light and glow may be smooth, the
drawing may not be blurred.

Proved by: `tools/look.mjs` pictures of the start, a pouring tank, the flooded pit and the
exit, each with and without `--query flat`, looked at; `sluice.posted` true under `?soft`;
`tools/play.mjs` green; no console errors. Say what the pass costs on the CPU adapter
(game seconds per wall second, before and after), and that it is unmeasured on a GPU.

Out of scope: shadows cast by the level (say in the report if cheap ones look worth it),
anything that changes the simulation, the 2D drawing, the lights list.

### B. Sound

`createSound()` in `src/sound.js`: everything synthesised with the Web Audio API. Nothing
plays before `unlock()`; `setMuted` silences and restores without a click.

Built: the jetpack (a roar that follows `player.thrusting`, sputtering as fuel runs out);
water that is heard where it is (a rush whose loudness follows the flow sensors and how
near the player is to each mechanism, and everything muffled as `player.wet` rises); each
event in the header of `src/game.js` (valve squeal and clunk, landing thud by speed,
splash, surfacing, fuel out, bucket full, gate and door home, lift at the top, a gem chime
that climbs as `got` climbs, a bloom, a win fanfare); machinery that grinds while it
moves (read `game.gate.open`, `game.lift.rise`, `game.door.open`, `game.wheel.omega`
changing between updates); a quiet bed of cave air and drips, and a sparse generative
tune over it that grows as mechanisms are worked. A limiter on the way out so nothing clips.

Proved by: `tools/hear.mjs`, a new tool that renders the sound offline (an
`OfflineAudioContext` in the headless browser, mode `dry`) through a scripted minute of
events and state, and fails on silence, on a sample over full scale, on a NaN, or on any
event in the list that makes no sound; `npm run check` green; no console errors in a
`tools/look.mjs --mode dry` run with sound unlocked. Nobody has heard it: say so.

Out of scope: files of sound, a library, positional audio beyond loudness and pan.

### C. Things to do

Gems to collect, sprouts to water, a clock to beat, and a level with reasons to explore.

The shapes are already there and empty: `level.gems` and `level.sprouts` are lists of
`{ x, y }` (the middle of the thing, in level pixels), and the game copies them to
`game.gems.list` (`{ x, y, taken }`) and `game.blooms.list` (`{ x, y, water, open }`,
with `water` from 0 to 1). Part D lights and sparks them from those lists, so keep the shapes.

Built: about a dozen gems in `src/level.js`, picked up by touch (`gem` event, with `got`),
some in plain sight to lead the eye, some that need a mechanism or a trick (in the bucket,
over the flooded pit, up the lift shaft, along the culvert); three or four thirsty sprouts,
each with a sensor (sixteen sensors exist, seven are used: see `PROBE` in `src/game.js`),
that flower once enough water has stood or run over them (`bloom` event), placed so that
at least one needs the player to send water somewhere it would not go by itself (the
jetpack's wash pushes water: see `UPDATE` in `src/liquid.js`); `game.gems` and
`game.blooms` kept as `{ got, total }`; the readouts showing gems, blooms and the clock;
the end screen showing the run against the best (`ui.best`, from `src/save.js`); the level
given more to fly through where it is bare, without breaking what `tools/reach.mjs`
proves. Gems and sprouts are drawn in `src/draw.js`, in the style that is there.

Proved by: `tools/reach.mjs` extended so every gem is shown reachable at the stage it
should be and the locked ones not before; `tools/play.mjs` extended to water at least one
sprout into bloom with the real liquid; unit-level checks in Node of pick-up and bloom
with made-up sensor readings (a new `tools/rules.mjs`); pictures looked at; `npm run check`
and `node tools/play.mjs` green.

Out of scope: anything that hurts or kills, a second liquid, a second level, new controls.

### D. Sparks and camera

`createFx()` in `src/fx.js`, `createCamera()` in `src/camera.js`, `collectLights()` in
`src/lights.js`. Everything here is only seen: the game runs the same with these emptied.

Built: particles drawn as pixels onto the 2D layers: jet flame, sparks and smoke that
trail the player (`src/draw.js` already draws a small flame at the pack: add to it, do
not fight it); dust on landing, scaled by `speed`; a crown of droplets on `splash` and
drips on `surface`; bubbles while under; spray where the wheel turns and where a stream
lands (the sensors say how much water is where); a burst on `valve`, `gem`, `bloom`,
`gateOpen`, `doorOpen`, `bucketFull`; confetti on `win`; motes of dust drifting in the
air. A camera that looks ahead of the player, eases, never shows outside the level, and
shakes (`camera.shake`, 0 to 1, decaying) at what deserves it. Lights for all of it:
flame, sparks, valves, gems not yet taken and sprouts in flower (`game.gems.list`,
`game.blooms.list`: empty until part C lands, so try them with made-up entries), the exit,
and a few lamps to give the cave shape.
A fixed budget of particles, so nothing grows without bound, and one seeded generator, so
a picture can be taken twice.

Proved by: a Node check (a new `tools/sparks.mjs`) that feeds events and steps and holds
the particle count under its ceiling, the shake decaying to nothing, the camera inside the
level, and the light count at or under `MAX_LIGHTS`; pictures of each effect taken in
mode `dry` and `soft` and looked at; `npm run check` and `node tools/play.mjs` green.

Out of scope: the post pass, the pixel art in `src/draw.js`, anything the game reads.
