# Kit: the ground for everything after

State: designed, 2026-11-12. Not building: it waits on pass 1 (`plans/depth.md`) being
merged, and is to be read against the code as it stands then before a builder is briefed.
Pass 2 of `plans/great.md`.

Every mechanism in the game is one of a kind: `level.bucket`, `game.gate`, one well, one
wheel. Every rule lives in `src/game.js`, every picture in `src/draw.js`, and the sound,
the sparks and the lights each know where the one bucket is. Ice, a freeze tool,
improvements to collect, levers, toys and more levels cannot be built side by side on
that, and a second level cannot have two gates. This pass makes the room: mechanisms
become parts in a kit, a level becomes a list of parts, and the liquid learns the three
things the later passes need of it.

## Order

Groundwork (done by whoever briefs the pass, in one commit, before any builder starts):

- `seedParticles` writes each particle's source into its last float as `source + 1`, where
  `source` is the index of the tank or pool it was laid in. The shader already reads
  anything of 0.5 or more as alive, so nothing changes until part L uses it.
- `createLiquid` returns `gridBuffer` and `maskView` beside what it returns now, for part W.
- `src/main.js` mounts the panel when the address has `?panel` or the backtick key is
  pressed: `import('./panel.js')` then `mountPanel({ knobs, stats })`, where `knobs` is
  `{ game: T, sparks: FX, camera: CAM, lights: LIGHTS, lens: P, sound: S }` and `stats` is
  an object main keeps up to date each frame: `{ frameMs, stepMs, steps, quality }`.
  `P` is exported from `src/post.js` if it is not already. A stub `src/panel.js` that
  mounts nothing.
- `PROBES` goes from 16 to 32, in `src/game.js` and the two shaders that size by it.
- A golden trace: `tools/golden.mjs` plays level one in Node for a few thousand steps with
  scripted controls and made-up sensor readings that work every mechanism, and writes
  every step's player position and every event to `tools/golden.json`. It is recorded once,
  before K1, and K1 must reproduce it to the last digit.

Then, side by side: **K1**, **L**, **P**, **W**. Then **K2**, which needs K1.

## K1. Parts, in the game

Files: `src/game.js`, `src/level.js`, `src/tuning.js`, new `src/parts/*.js`,
`src/levels/*.js`, `tools/reach.mjs`, `tools/play.mjs`, `tools/rules.mjs`, `tools/golden.mjs`.

A part is plain data with a `kind` and an `id`. A kind is a module in `src/parts/`,
exporting an object the game calls, every member optional:

    create(def, level)        the part's live state, from its entry in the level
    probes(part)              the boxes it wants counted, in cells, as [x0, y0, x1, y1] each
    step(part, ctx)           one step. ctx has dt, the player, readings (one [count, vx, vy]
                              for each box it asked for, in order), seen (the boxes those
                              readings were taken in), signal(id) and emit(event)
    solids(part)              the boxes it puts in the mask, in cells, each with its flags
    touch(part, player, ctx)  called on a step the player's box overlaps the part's `box`

Parts speak to each other through one number. Each part has `out`, from 0 to 1, and may
name another part in `from`; `ctx.signal(id)` is that part's `out`. A bucket's `out` is
how far it has sunk, and a gate whose `from` is the bucket is that far open. A well's is
its charge, a wheel's its progress, a valve's 1 once touched. Nothing else passes between
parts, so a level can wire any driver to any mover.

The kinds, each today's rule moved and not changed: `tank` (a source of liquid behind a
plug, opened by `from`), `pool` (liquid standing open), `valve`, `bucket`, `bars` (a gate
or a door: `flavour` says which, and names its event, `gateOpen` or `doorOpen`), `well`,
`lift`, `wheel`, `raft`, `gem`, `sprout`, `exit`, `lamp`. `src/parts/index.js` lists them.
A new kind is a new file and one line there.

`src/game.js` keeps what is nobody's part: the player, the mask and the stamping of
solids, the handing out of sensor slots (in the order the parts ask, the player's three
first), events, the clock. `createGame(level)` makes `game.parts` (a list, in the level's
order) and `game.byId`. For this part only, the old names stay as views onto the first
part of each kind (`game.valves`, `game.bucket`, `game.gate`, `game.lift`, `game.wheel`,
`game.door`, `game.gems`, `game.blooms`, `game.rafts`, and the level's `bucket`, `gate`,
`well`, `lift`, `wheel`, `door`, `pit`, `exit`, `valves`, `plugs`, `tanks`), so that the
picture, the sound, the sparks and the lights run untouched until K2 moves them.

A level is a module in `src/levels/`, exporting `{ id, name, build() }`, where `build`
returns `{ tiles, base, start, parts, stages, medals }`. `stages` is what
`tools/reach.mjs` proves, as data: each names the parts already worked, what must be
reachable and what must not. `src/levels/index.js` lists the levels; `one.js` is today's
level and nothing else exists yet. Every level is the size of the liquid's grid.

Proved by: `tools/golden.mjs --check` matching the recorded trace exactly; `tools/rules.mjs`
exercising each kind alone, and two gates on two buckets in a made-up level; `tools/reach.mjs`
generic over `stages` and green on level one; `npm run full` green.

Out of scope: any new kind, any second level, the picture, sound, sparks, lights, the shell.

## K2. Parts, seen and heard

Files: `src/draw.js`, new `src/pictures/*.js`, `src/lights.js`, `src/fx.js`, `src/sound.js`,
`src/hud.js`, `src/shell.js`, `src/save.js`, `src/main.js`, `tools/sparks.mjs`,
`tools/hear.mjs`, `tools/drawn.mjs`, `tools/house.mjs`; and `src/game.js` only to take the
old views away.

Each kind gets a picture in `src/pictures/`: `paint` (once, onto the level's static art),
`back` and `front` (each frame), and `lights(part, game, put)`. `src/draw.js` becomes the
stage: the backdrop, the tiles, then every part's picture in the level's order. Sound and
sparks stop knowing where the bucket is: an event carries the `x`, `y` and `id` of its
part, and anything that sounds or sprays with the water does it from each part that asks
for a sensor and has a `voice`. The shell learns that there are levels: the title lists
them (one, today), a cleared level offers the next, and the record is kept by level id.
The old views in `src/game.js` are deleted, and nothing outside `src/parts/` names a kind.

Proved by: `tools/drawn.mjs`, `tools/sparks.mjs` and `tools/hear.mjs` each run against a
made-up level with two of everything; pictures of level one before and after that match
to the pixel in mode `dry` (the picture must not change); `npm run full` green.

## L. What the liquid learns

Files: `src/liquid.js`, new `tools/liquid.mjs`.

**Water returns.** A particle's last float is `source + 1` while it lives. Where the
shader kills one today (a drain, the level's edge, a film dried up) it becomes
`-(source + 1)`, and its drying timer becomes a wait of one to three seconds. When the
wait is over it is laid back at its source's inlet (a box and a velocity given per source
in a new uniform table of up to sixteen: a tank's is at rest, and pass 3's fountain throws
its water upward), alive again. A source can be told not to take
its water back. The player is never stuck for want of water, and an open tap runs for as
long as its water finds a drain.

**Ice.** A fourth mask bit, 8, is ice: solid to the liquid and to the player (so an ice
cell is 1 | 2 | 8). A particle whose own cell is ice is held: it is not counted into the
grid, not moved, and not pushed out as a particle inside any other solid is. When the cell
stops being ice it is liquid again where it lay. Nothing else is stored: frozen is what
the mask says. The game makes and melts ice by writing the mask, as it moves a gate.

**A window of the density.** `liquid.look(cx, cy)` asks for the blurred density in a box
of 64 by 64 cells about a point; it arrives a few steps later as
`liquid.window = { x0, y0, w, h, cells, stamp }`. This is how the game will know where
there is water to freeze. One request in flight at a time is enough.

Proved by: `tools/liquid.mjs`, on the CPU adapter: water sent down a drain is back in its
tank within seconds and the count of living particles returns to what it was; particles
in cells stamped as ice do not move for a hundred steps and do once the stamp is lifted;
the window agrees with a sensor over the same box. `npm run full` green, and
`tools/play.mjs` still passing with water returning.

## P. A panel and a readout

Files: `src/panel.js`, new `tools/perf.mjs`.

A panel over the game, for the user to find the feel with the game running: every number
in the knobs it is handed as a slider with its name, a reset for each and for all, and a
button that copies what has changed as text to paste back into the files. What is changed
is kept in the browser and put back on the next visit, checked as it is read. A readout
in its corner: the time a frame takes, the time the steps take, steps a frame, the
quality tier, as figures and a short graph, against a budget line. Where the browser
offers `timestamp-query`, the GPU's own time for the liquid and for the post pass.

`tools/perf.mjs` plays a fixed minute on the real GPU and prints the same figures for each
scene, against a budget kept in the tool. Headless Chromium is held to the screen's pace,
so the gap between frames says only whether a frame fits: the figure that matters is the
GPU's own time, from `timestamp-query`, and the tool says so when it cannot have it. It
writes nothing unless told `--update`.

Proved by: a check in mode `dry` that a slider changes the game and survives a reload,
that rubbish in storage is ignored, and that reset restores the files' values. The
figures themselves are for the user's machine: say so.

## W. Wetter water

Files: `src/post.js`.

The water throws light back: the lights' glints run along its surface line. Where fast
water meets still there is mist, read from the velocity the liquid already draws for the
lens. And a memory of where water has been: a small texture the size of the liquid's
grid, written each frame from `gridBuffer`, drying slowly, that darkens and sheens the
level where it is wet. Each has a place in the three quality tiers, and a ceiling on reads.

Proved by: pictures of a pour, a splash and a drained floor, at each tier; the cost on the
CPU adapter; `npm run full` green.
