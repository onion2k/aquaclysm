# Depth: shadows, a front of house, a livelier picture, and a raft

State: landed on main at 5e9c178, 2026-11-12.

E, F, G, H and the tidy-up of what fell between them, built on the branch `juice`, which was brought to `main` on 2026-11-14 at the user's word (`27e7a05`) and then deleted. The last box, the merge and the pass, was ticked on 2026-11-18 from the commits that did it: the four merges (`e99571e` the first) and `5e9c178`, which checked them together.

The game is lit, loud and has things to do, but it starts cold, ends flat, is drawn
sparely, and its lights pass through walls. This makes the one level a finished thing: light
that the level blocks, a title and a pause and a reason to play again, a player and a world
drawn with more life, and a raft to ride with something at the top. Four parts, built side
by side by four agents, each in a worktree of its own, each owning its files and no one else's.

The aim the user gave: "Add features that make it fun and interesting. The goal is a AAA
quality browser game with exciting effects", and then "carry on adding to the game". What
they have already decided, and holds: left, right and jetpack are the only controls in
play; valves open by flying into them; fuel refills on landing; the supply is generous and
the player can never be stuck; water only; nothing hurts the player; one level; pixel art;
a fixed frame on a desk and landscape on a phone; particle liquid on the GPU.

## Read first

`CLAUDE.md` (commands, layout, the test API, edge cases, done here, what is not held), then
`src/main.js` to see how the parts are wired, then the files you own.

## Rules for every part

- **Start from the right commit.** Your worktree may have been cut from `main` and not
  from the commit your brief names. If `CLAUDE.md` or `plans/depth.md` is missing, or
  `git log -1` is not that commit, run `git merge --ff-only <that commit>` first.
- **Own files only.** Each part lists the files it may change. A file on nobody's list is
  frozen: say in the report what you needed from it.
- **Interfaces hold.** Existing signatures, event names and shapes, the light format in
  `src/lights.js`, and the `window.sluice` test API are what the other parts are built
  against. Add to them only where this plan says to. No new game events this pass: the
  sound is frozen and `tools/hear.mjs` fails on an event with no sound.
- **No dependencies and no assets.** Everything is drawn or synthesised in code.
- **The GPU is free** (since 2026-11-12, after this plan was first written): `--gpu` and
  mode `gpu` play in real time, and `node tools/play.mjs --gpu` takes about 45 seconds.
  The CPU adapter (the tools' default) runs at a fifth of that and delivers the liquid's
  readings 12 steps late: play the finished part on both. The builders share one GPU, so
  a timing taken on it while others run says little.
- **Knobs are named,** in the one object at the top of the file they belong to
  (`src/tuning.js` for game and liquid numbers).
- **It still plays.** `npm run full` green before the report (`npm run check`, then
  `node tools/hear.mjs`, then `node tools/play.mjs`), and the game still runs with `?dry`,
  `?flat` and `?soft`.
- **Looked at.** Pictures under `tmp/` (ignored), opened and looked at, at 960x540 and
  with `--phone --size 844x390`, their paths in the report. Iterate on the look: a first
  pass that merely works is not the goal.
- **Commit on your branch** when green, in the house voice (a sentence, a blank line, a
  body saying what and why), ending with the co-author line your own session's instructions give.
  Do not push. Do not merge.
- **Report:** what was built, each check with its output, the pictures, what was not
  verified said plainly, and what another part or a frozen file now needs.

## Parts

- [x] **E. Shadows and shafts** (`src/post.js`, `src/liquid.js`)
- [x] **F. Front of house** (`src/main.js`, `src/hud.js`, `src/font.js`, `src/save.js`, `src/input.js`, `index.html`, `tools/browser.mjs`, new `src/shell.js`, `src/ghost.js`, `tools/house.mjs`, and a web manifest)
- [x] **G. A livelier picture** (`src/draw.js`, `src/palette.js`, `src/lights.js`, new `tools/drawn.mjs`)
- [x] **H. A raft and a secret** (`src/game.js`, `src/level.js`, `src/tuning.js`, `tools/reach.mjs`, `tools/play.mjs`, `tools/rules.mjs`)
- [x] **Merge and pass:** the four branches merged into `juice`, played through, looked at, and what they find fixed.

Frozen this pass: `src/fx.js`, `src/camera.js`, `src/sound.js`, `tools/hear.mjs`,
`tools/sparks.mjs`, `tools/look.mjs`, `serve.mjs`, `package.json`, `CLAUDE.md`, `README.md`.

### E. Shadows and shafts

The lights pass through the level. Make the level block them, cheaply.

Built: shadows cast by the level's solid cells (the mask texture is already on the
device) for the lights that ask for them: a light's eighth float is how much shadow it
casts, from 0 to 1 (`src/lights.js`; today the lamps and the jet flame ask). Soft-edged,
at the light pass's own low resolution, with a hard ceiling on what a frame costs: say the
ceiling as texture reads a frame. Shafts of light in the air where a shadowed light is
cut by an edge. And three tiers of the whole pass, chosen by the `quality` that `draw` is
now given (2 everything, 1 without what costs most, 0 the least that still reads as lit):
part F will turn it down when frames run slow, so each tier must look whole, and a change
of tier must not flash.

Proved by: pictures of the start, a lamp beside a platform, the jet lit under a ledge, the
wheel and the pit, at each tier, against the same scenes before; the cost of each tier on
the CPU adapter in game seconds per wall second, three alternated runs each, and the
count of texture reads a frame by arithmetic; `npm run full` green. Unmeasured on a GPU: say so.

Out of scope: the simulation, the 2D drawing, the list of lights, deciding the tier.

### F. Front of house

The game starts cold and ends flat. Give it a way in, a way to stop, and a reason to go again.

Built: `src/shell.js`, the state of the session around the game (title, playing, paused,
cleared), with `src/main.js` stepping the game only while playing. A title screen over the
live level (the level visible and running its liquid behind it, the name, how to play,
the best run, start on any key or touch); pause on Escape or P, on a touch button, and by
itself when the tab is hidden; a cleared screen that offers again. A ghost: the best run's
path recorded and replayed as a faint figure to race (`src/ghost.js`, drawn in the world
on the front layer, stored small). Medals for the clock, shown on the cleared screen and
the title, and splits at each mechanism (`valve`, `gateOpen`, `liftTop`, `doorOpen`, `win`)
against the best run's. The saved record grows to hold them: a new shape with a new key or
version, and the old `sluice.best.v1` record still loads into it. On a phone: a fullscreen
button, a short buzz at what deserves it (`navigator.vibrate`, where it exists), a web
manifest so it can be put on the home screen. A governor that watches the time each frame
takes and turns `quality` down and back up, slowly, so a phone that cannot hold the pass
drops to a cheaper tier rather than to a slide show. The tools still open straight into
play: `tools/browser.mjs` skips the title unless asked not to.

The test API gains what a test needs: the shell's state, a way to start, pause and resume,
the ghost and the quality. Nothing is taken away from it.

Proved by: `tools/house.mjs`, a new tool in mode `dry`: the title shows and a key starts
it; the game's clock does not move while paused or on the title; a run is recorded and its
ghost replays the same path; an old v1 record loads; a record that is rubbish is ignored;
the governor steps down when frames are made slow and back up when they are not. Seen to
fail with a bug put back. Pictures of each screen at both sizes. `npm run full` green.

Out of scope: the game's rules, the pixel art of the world, the post pass, sound (the mute
key and button exist; `sound.event({ type: 'restart' })` is the only thing the shell tells it).

### G. A livelier picture

The world is drawn sparely and the player has three poses. Draw both with more life.

Built: the player animated from the state the game already has (`onGround`, `vx`, `vy`,
`thrusting`, `wet`, `swimming`, `facing`, `fuel`): a run that reads as running, a lean into
flight, a fall, a paddle when swimming, a blink and a breath when idle, a squash on
landing worked out from the state without writing to it. A backdrop with depth: two or
three layers behind the level that move less than it does as the camera moves (far
machinery, pipes, arches), painted once like the rest. The mechanisms drawn as machines:
tanks with gauges that fall as they empty (the game does not know a tank's level: draw
what it does know, or leave the gauge out), pipes that show where water will go, a wheel
with a housing and paddles, lift rails, a bucket with planks and rope, a gate in a frame,
the well's float. Small things that move: drips at the pipes' mouths, chains that sway,
moss, cracks, a few glowing mushrooms (with lights for them in `src/lights.js`, and a
light on each mechanism that reads dim today: the wheel, the lift, the bucket). Rafts:
`game.rafts` is a list of `{ x, y, w, h }` in level pixels, empty until part H lands:
draw a raft of planks and floats there, and try it with a made-up entry.

Keep exported from `src/draw.js`, with their meaning: `createArt`, `drawBack`, `drawFront`,
`sprite`, `GEM`, `GEM_KEY`, `FLOWER`, `PLANT_KEY` (the readouts use them). Everything is
`fillRect` on the two layers given; the readouts are part F's.

Proved by: `tools/drawn.mjs`, a new Node tool that runs `drawBack` and `drawFront` against
a recording canvas through every state of the player and the mechanisms and holds that
nothing throws, nothing is drawn at a fraction of a pixel, the game is never written to,
and the count of rectangles a frame stays under a ceiling you name; pictures of every
pose and every mechanism, before and after, in mode `dry` and lit (`soft`); `npm run full` green.

Out of scope: particles (`src/fx.js`), the readouts, the post pass, anything the game reads.

### H. A raft and a secret

The player chose "a floating platform that rises on the water, carrying you" at the very
start, and got a lift on a piston. Give them the float.

Built: a raft: a platform the player stands on, that floats on the liquid's surface and
rises and falls with it, read from a sensor under it (a reading is 2 to 12 steps late: a
raft moves slowly, so that is fine, but smooth it). It is solid to the player and not to
the liquid, like the lift. `level.rafts` and `game.rafts` are already there, empty, as
`{ x, y, w, h }`: part G draws from `game.rafts`, so keep the shape and move `y`. And
somewhere for it to go: a shaft off the level's main line that the player floods, with
its own source of water, and rides up to something worth the trip that cannot be reached
any other way: a cache of gems, and one thing that is more than a gem (a crown, a golden
gem, counted and shown by what is already there: no new event). The player can never be
stuck: not in the dry shaft, not at the top, not under the raft.

Proved by: `tools/rules.mjs` (the raft rises with made-up readings, carries the player,
never crushes them); `tools/reach.mjs` (the cache out of reach with the shaft dry,
reachable flooded; no resting place in the level that cannot be left); `tools/play.mjs`
(the real liquid lifts the raft with the player aboard to the top); pictures; `npm run full` green.

Out of scope: hazards, new controls, a second level, new events, drawing (`src/draw.js`
is part G's: until G lands the raft is invisible in your worktree, so draw nothing and say so).
