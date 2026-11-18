# Kit: the ground for everything after

State: landed on main at 5e8c2cd, 2026-11-13.

Groundwork, K1, K2a, K2b, K3, L, P and W, built on the branch `juice`, which was brought to `main` on 2026-11-14 at the user's word (`27e7a05`) and then deleted.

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

K1 landed on 2026-11-13 and this section was rewritten against it. The part interface as
built is documented at the top of `src/parts/index.js`: read that, not the sketch above.
K1 kept the old names (`game.gate`, `level.bucket`, `PROBE.WELL` and the rest) as views so
that nothing seen or heard had to change. This part moves everything seen and heard onto
parts, in two halves built side by side, and then the views are deleted.

Three files a kind, and no more: its rule in `src/parts/<kind>.js` (K1), what is seen of
it in `src/pictures/<kind>.js` (K2a), and what answers its events in `src/effects/<kind>.js`
(K2b). Each folder has an `index.js` that lists the kinds. A builder adding a kind in
pass 3 writes those three files and three lines, and touches nothing else.

What must not change, and how that is proved: the picture of level one, to the pixel, in
mode `dry` (the same scenes drawn before and after and compared), and the sound of level
one, to the sample (`node tools/hear.mjs --wav` before and after, compared). The user has
heard the sound and seen the picture and likes both.

### K2a. Parts, seen

Files: `src/draw.js`, new `src/pictures/*.js`, `src/lights.js`, `src/hud.js`,
`tools/drawn.mjs`.

A picture is `{ paint(ctx, part, level), back(ctx, part, game, view), front(ctx, part, game, view),
lights(part, game, put) }`, every member optional: painted once onto the level's static
art, drawn each frame behind and in front of the liquid, and what light it gives.
`src/draw.js` becomes the stage: the backdrop, the tiles, the player, then every part's
picture in the level's order. `src/lights.js` gathers from the parts and chooses, and
knows no kind. The wall lamps stop being a constant in `src/lights.js` and become parts
of a new kind, `lamp` (`{ x, y }`: the one kind this half adds, with its rule file a line
long and its picture drawing the lantern that `src/fx.js` draws today), listed in the
level. The readouts count what the level's tallies say and name no kind.

Proved by: `tools/drawn.mjs` run against a made-up level with two of everything; level
one's picture the same to the pixel in mode `dry`, scene by scene; `npm run full` green.

### K2b. Parts, heard and answered

Files: `src/sound.js`, `src/fx.js`, `src/camera.js`, new `src/effects/*.js`, `src/shell.js`,
`src/save.js`, `src/main.js`, `tools/sparks.mjs`, `tools/hear.mjs`, `tools/house.mjs`,
`tools/perf.mjs`, `tools/look.mjs`.

An effect is `{ sounds: { event(ctx, e) }, sparks: { event(fx, e, game) }, voice(part, game),
spray(part, game, fx) }`, every member optional: what an event of this kind sounds like and
throws up, the water it is heard as (where it is, how loud, from its own sensor), and
what it sprays while it runs. `src/sound.js` and `src/fx.js` keep the machinery (the
graph, the limiter, the pool of particles) and know no kind. Events gain the `x`, `y` and
`id` of their part where they lack them (the recorded trace is recorded again for that,
once, and the diff is the three fields and nothing else). The shell learns that there are
levels: the title lists them (one, today), a cleared level offers the next, medals come
from the level (`medals` in what `build()` returns, moved out of `SHELL`), and
`src/main.js` builds the level it is asked for from `src/levels/index.js`.

Proved by: `tools/hear.mjs` and `tools/sparks.mjs` run against a made-up level with two
of everything; level one's rendered minute of sound the same to the sample; `tools/house.mjs`
with a made-up second level in the registry (title lists two, clearing one offers the
other, each has its own record); `npm run full` green.

### K3. The views come out

Files: `src/game.js`, `src/level.js`, `tools/golden.mjs`, `tools/play.mjs`, `tools/reach.mjs`,
`tools/rules.mjs`. After K2a and K2b are merged. The old names on the game and the level,
`partsOf`'s reconciliation, and every `PROBE` name but the player's three are deleted, and
nothing outside `src/parts/`, `src/pictures/` and `src/effects/` names a kind (a check in
`tools/rules.mjs` greps for it).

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
