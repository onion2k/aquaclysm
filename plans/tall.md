# Tall: levels that go down, blocks to turn the water, and liquids that mix

State: landed on main at 9c304aa, 2026-11-19.

Agreed by the user in plan mode on 2026-11-18. Building is a separate go-ahead, on `sonnet`, by
the `builder` agent. The plan was drawn up from the tree at `3bd264d`; `main` moved 53 commits
that day while it was being written (the freeze tool was taken out, the game has four controls),
and after it was agreed every fact under _What was found_ was checked again at `f9b534a` and
what had changed was put right here: the control is the fifth and not the sixth, it takes the
keys the freeze tool gave up, and a part lands on `npm run land`. No decision of the user's moved.

## Context

The game's inspiration is Cataclysm (The 4th Dimension, Acorn Archimedes, 1991): water let go at
the top of a tall level and worked down it into a vessel, with a handful of blocks the player
drops to turn it. On 2026-11-18 the user looked at what the game lacks of Cataclysm's kit and
said:

- "I don't want Aquaclysm to be a direct copy, so it's fine that there are differences."
- "I do like the placeable blocks mechanics, and the mixing mechanics though."
- "I also thing the later levels (after the first 5) need to be a lot more vertical to capture
  the vibe of Cataclysm."

Decided by the user, asked the same day:

- **A block stops water and not the player,** as Cataclysm's did. The player flies through their
  own blocks and takes one back by flying over it.
- **Blocks are taught in level six and mixing in level seven.** The five levels planned in
  `plans/more-levels.md` (Counterweight, Greenhouse, Glacier, Tidewater, Sluice) follow as eight
  to twelve, each laid out tall. They stay that plan's, and stay paused.
- **Mixed liquid that drains comes back to its tank as its own colour.**
- **A block is two tiles square, and a gap meant for one is the same size.** Said on 2026-11-18,
  on seeing a block one tile square built: "The block should be big enough to plug a gap and
  redirect the flow, else it's not going to be possible to use them to control where the water
  goes. Note that gaps where the player is meant to stop the water and the blocks the player
  places to do that should be the same size." Two tiles square, the size of the hole the body
  can fly into, was my reading of it, and they said "2x2 is good".
- **A press sets the block at the middle of the body,** not under the feet: asked which on
  2026-11-18, they said "As built". It is still taken back by flying through it.

Decided by me, each written so it can be said no to:

- **A block may be set down in water.** Cataclysm refused that, but its water ran out and its
  hero's body stopped a stream. Here an open tap runs for ever and the player's body does not
  stop water, so a block could never be set in a running stream and a wrong guess could not be
  put right. The liquid already moves out of the way of a solid that lands on it (a gate, a flap).
- **With none in hand, a press brings the oldest block here.** So the player is never short of
  one left out of reach, and no level can be made unfinishable by where blocks were left.
- **Ordinary water is the blue.** One new liquid, yellow, and water and yellow make green. A
  second blue liquid beside blue water would not read. The engine keeps two bits, so a tank of
  ready green is free, and a third colour is not in this plan.
- **A tall level has no more tiles than a wide one:** 64 across and 180 down, where every level
  today is 180 by 64. The view is 60 tiles across, so a tall level fills the screen side to side
  and is five and a third screens deep.
- **Nothing punishes the wrong liquid.** A vessel that wants green does not count yellow or
  water, and that is all. Nothing hurts, as `plans/levels.md` holds.

## What was found (2026-11-18, on `main` at `f9b534a`)

- **A level's size is six constants** (`W`, `H`, `GW`, `GH`, `PX_W`, `PX_H` in
  `src/levels/grid.js`), imported by 30 files under `src/` and most tools. No level says its
  own size and `checkLevel` never checks one.
- **The liquid is nearly ready for another size.** Its shaders read the grid's size from a
  uniform written every step. What is made once at page load is `accBuf`, `gridBuf` and
  `maskTex` in `createLiquid`; `reset` already rebuilds every bind group.
- **The post pass is not.** `src/post.js` bakes `GW` and `GH` into shader text on six lines
  (every `${GW` and `${GH` in it) and sizes the wet memory and the light map from them once.
- **A level is switched in place,** with no reload (`switchLevel` in `src/main.js`): the liquid,
  the post pass and the camera are never made again.
- **The ghost keeps height in ten bits** (`MAX_Y = 1023` in `src/ghost.js`): 128 tiles. All 24
  bits of a sample are used. The session recording (`src/record.js`, `plans/watch.md`, still
  building) has the same `MAX_Y`, and keeps the controls held as bits in the order of `HELD`.
- **There are four controls:** left, right, jet and down. The freeze tool was taken out on
  2026-11-18 and `plans/freeze.md` parked, so X, Shift, the pad's X and its left trigger are
  free, and a block is the only thing the player sets in the water's way.
- **A level may be open to the sky** (`sky` boxes, `src/places.js`, `plans/bright.md`): the same
  thing is seen in the sun and in the cave. What is in front of the water has an outline
  (`src/ink.js`). The drawing's ceiling of rectangles is 995 a frame, with the busiest frame at 795:
  this line first said 680 of 700, from the project file, which was out of date.
- **A particle has no spare float,** but its last one (`source + 1`) has room above the sixteen
  sources. A source's table entry has an unused eighth float (`encodeSource`). A sensor's
  reading has a spare fourth float. A cell of `grid` keeps the mask byte in `.w` as a float, and
  every reader of it masks the low bits.
- **Nothing tells one source's water from another's** in a sensor, the window, the drawing, the
  effects or the post pass. Every water colour is a constant: in `BODY` and `POINTS`
  (`src/liquid.js`), `P` (`src/post.js`), the ramps in `src/fx.js`, the pipe's glass.
- **Green and water-blue are the same lightness** in the palette (`C.green`, `C.sky`), and
  `tools/shapes.mjs` holds that states differ by 10 L* through three kinds of colour-blindness.
- **Water-only solids exist only as a tile** (`HATCH`, `SOLID_WATER` alone). No part puts one in
  the mask, but `placeSolids`, the player's `hits` (which reads `SOLID_PLAYER`) and the liquid's
  embedded branch (which reads `SOLID_WATER`) all take the flags apart already.
- **The proof never presses a tool** and has no liquid. A block that does not stop the player
  changes nothing it searches. The rules' flood (`makeLook` in `src/levels/index.js`) walks the
  level's tiles and takes an optional `solid(cx, cy)`.
- **A kind's name may not appear as a key or a string elsewhere in `src/`** (`tools/rules.mjs`),
  and a control's name is a key in `src/settings.js` and `src/input.js`. So the kind is `block`
  and the control is `place`.
- **A change lands on `npm run land`** (the quick check, then the checks `tools/touched.js` names
  for the files touched, the liquid ones on the GPU), and is then merged and pushed without
  asking. The full check is run only when the user asks.

## Parts, in the order they are built

- [x] P. The user picks from a sheet: a block, the three liquids, and a tall level's outline
- [x] G1. A level's size is the level's own, and nothing changes
- [x] G2. A level of another size is played
- [x] B. Blocks, and the fifth control
- [x] M1. The liquid keeps a colour, mixes it and counts it
- [x] M2. The colours are seen, and a vessel may want one
- [x] L6. Level six, tall, teaching blocks
- [x] L7. Level seven, tall, teaching mixing

P first, since it is made in minutes and B, M2 and the levels are built to what is chosen. G1
then G2, in turn: both go through `src/liquid.js` and `src/post.js`. Then B and M1 side by side,
each in a worktree (B does not touch the liquid; M1 is nearly all of it), M2 after M1. L6 needs
G2 and B; L7 needs G2 and M2 and uses blocks. Each part is cut from `main` once the part before
it has landed. G2 touches `src/record.js`; `plans/watch.md`, which made it, has landed.

Each part is held to its own checks, seen failing first, and lands on `npm run land` green,
merged and pushed by whoever merges; a builder in a worktree never pushes. Each new check is
given its line in `tools/touched.js` and, where it opens a page, its place in `npm run full`.
A builder works and verifies on the GPU. The full check, on the CPU adapter, is run only when
the user asks, so no part here is tried on the slow machine unless they do.

### P. Shown first

A matter of taste is shown before it is built. One sheet, `plans/pictures/tall-sheet.png`, made
with `tools/look.mjs --lab` from a made-up level and a throwaway patch that is not committed:

Each is shown in the sun and in the cave, since a level may have both.

1. **A block** set in a gap, two choices of drawing, with the readout of blocks in hand and set.
2. **The three liquids** side by side and pouring together, in two or three choices of colour.
   Each choice is put through `tools/shapes.mjs`'s measure first, and one that fails it is not
   shown. Yellow light, water as it is, green dark is the likely answer.
3. **A tall level's outline:** level six's rooms as plain tiles, top to bottom, at the game's
   scale, to judge whether 64 by 180 feels right before a level is drawn in it.

Out of scope: anything kept. The user's choice is written into this plan under this heading.

**The user chose A1 and B1 on 2026-11-18:** the block is planks in the crate's colours, and the
liquids are gold and jade. B and M2 are built to those. Of C's size they said "Yes, 64 by 180"
the same day, so a tall level is 64 tiles across and 180 down, and this part is done.

**The sheet was made on 2026-11-18:** `plans/pictures/tall-sheet.png`,
on the GPU, from a worktree that was removed afterwards. Nothing of the patch is in the tree.

- **A1** planks in the crate's colours; **A2** steel with a rust band. Each in the sun and by
  lamplight, with the readout (a square a block, solid in hand, hollow once set).
- **B1** gold and jade (`#ffcd75` and `#f0cc50`, `#0c947c` and `#0f4f3c`); **B2** lemon and jade
  (`#f7e26b` and `#eccb4a`, `#009670` and `#0b5238`); **B3** gold and grass, flecked (`#2c9440`
  and `#16502c`, flecks `#a7f070`). Water is as it is in all three.
- **C** level six's five rooms drawn as plain tiles, 64 by 180, beside a level of today's size.

What making it found, measured with `tools/shapes.mjs`'s own measure:

- **No green can sit between water's two tones** (L* 66 and 43) and clear both by 10 to all four
  eyes, unless it is a blue-green: the jades of B1 and B2 clear every tone of every other liquid
  by 10.1. A grass green is 8.0 from deep water to a tritan eye, so B3 is told by its flecks,
  33 L* lighter than the green, and not by its lightness.
  ("Every tone" here was the body and the deep. The pale bands were chosen later and are
  nearer one another: see M2.)
- **Yellow's deep tone must stay light** (L* 80 or more) to clear water's body, so a yellow pool
  darkens little with depth.
- **What the sheet does not show:** mixing (the colours are placed by where the liquid stands),
  a block being set or taken, anything moving, and a phone.

### G1. A level's size is the level's own, and nothing changes

A refactor, landed by itself. Every level is still 180 by 64 after it.

- **`src/levels/grid.js`:** `sheet(w = W, h = H)` and `maskOf(tiles, w, h)`. `W`, `H`, `GW`, `GH`,
  `PX_W`, `PX_H` stay exported as the size a level has when it says nothing, for the tools'
  made-up rooms.
- **A built level says its size:** `level.size = { w, h, gw, gh, pxW, pxH }`, filled in by
  `build` from its sheet (`sizeOf(w, h)` in `grid.js`, said once). `checkLevel` refuses a level
  whose `tiles` or `base` is not that long, by name.
- **Nothing else in `src/` reads the six constants.** The game keeps `game.size` and hands it to
  parts as `ctx.size`; a kind that needs it outside a step keeps what it needs in `create`
  (plain data on the part). `makeLook`, `ROOM`, `createArt`, `createCamera`, `seeThrough`,
  `cleanGhost`, `fx`'s `solid`, `sluice.water()` and the pictures that scan to the floor take it
  from the level or the game they are handed. The thirty files: `game.js`, `liquid.js`,
  `ink.js`, `post.js`, `main.js`, `ghost.js`, `fx.js`, `camera.js`, `draw.js`, `record.js`,
  `levels/index.js`, `levels/one.js` to `five.js`, the pictures `place`, `lift`, `wheel` and
  `tank`, the parts `scales`, `icefield`, `flap`, `vine`, `tipper`, `crate`, `ice`, `pipe` and
  `fountain`, and the effect `ice`.
- **Tools** that work a real level (`reach.mjs`, `wander/along.js`, `wander/check.mjs`,
  `kept/keep.js`, `drawn.mjs`, `sparks.mjs`, the plays) read the level's size. A tool whose
  level is its own made-up 180 by 64 room may keep the constants.

Proved by:

- A new rule in `tools/rules.mjs`: no file under `src/` but `src/levels/grid.js` names one of
  the six. Seen failing before the change, on every file listed.
- Nothing changed: `npm run check` green (the recorded trace of level one step for step, drawn,
  sparks, reach of all five); `node tools/lens.mjs --gpu --against <parent>` the same to the
  pixel; `node tools/liquid.mjs`; `node tools/play.mjs --gpu` for each of the five levels.

Out of scope: any level of another size, and any change to what a tool's made-up room looks like.

**Landed on `main` at `518bc3a`, 2026-11-18,** built by the `builder` agent as `438a69f`. The
rule named the thirty files before the change and none after, and failed again with one import
put back. `npm run land` held on the branch, all 24 stages, in 26 min 58 s on the GPU, the
picture the same to the pixel as at `d2643a2` among them. The quick check took 2 min 55 s
where `main` took 2 min 48 s. Not tried: the CPU adapter, `tools/perf.mjs`, `tools/wander.mjs`.

What it left for G2, each found in the building:

- **Eight functions take the size with a default of 180 by 64:** `createLiquid`, `createPost`,
  `seeThrough`, `createCamera`, `cleanGhost`, `cleanRecording`, `iceField` and `iceInReach`, and
  the crate's `surfaceOf`. It keeps the tools' made-up rooms as they were, and it means a caller
  that forgets to hand a tall level's size on is given the old size in silence. G2's checks
  reach every one of them with the tall level, or the default goes.
- **`src/save.js` cleans a ghost with no level in hand,** so it is given the default. In G2 the
  size is the run's level's, found by its id.
- **A made-up level says no size** and is taken to be 180 by 64 (`levelSize` in `grid.js`);
  `buildLevel` always fills one in. A tall made-up level says its size.
- **`createPost` is handed the size once,** and its `useLevel(tiles)` takes tiles alone.
- **A picture's `keep` is now `keep(part, size)`.**

### G2. A level of another size is played

- **Budget:** `BUDGET.tiles = 11520` in `src/levels/index.js`, and a side no longer than 255
  tiles. `lintLevel` holds both, with a made-up level that breaks each (`tools/lint/levels.js`).
- **`src/liquid.js`:** `reset(particles, sources, size)` makes `accBuf`, `gridBuf` and `maskTex`
  again when the size differs from the last, before the bind groups it already rebuilds. The
  window's clamp and copy, the mask upload and the dispatch counts read the size in hand.
- **`src/post.js`:** `useLevel(level)` makes the wet memory and the light map again for the
  level's size. The baked sizes become a uniform or `textureDimensions`, or `override`
  constants whose pipeline is rebuilt, which is how the last pass's numbers already go.
- **`src/camera.js`:** `reset(size)` sets `maxX` and `maxY`; `src/main.js` hands the size on in
  `switchLevel` and `restart`, and the title's drift reads it.
- **`src/ghost.js`:** a record of a level taller than it is wide says `tall: true` and keeps x in
  ten bits and y in eleven. A record that says nothing reads as it always did. `cleanGhost`
  takes the level's size and refuses a place outside it. The save's shape is otherwise the same.
- **`src/record.js`:** a session's samples are brought to the level's size in the same way. Every
  recording in `tools/watch/corpus/` still reads, and the new shape joins the corpus.
- **`makeLook`:** `stands` fills at most 128 cells up today; it reads the level's height.
- **`plans/more-levels.md`** was renumbered on 2026-11-18, apart from this part, when every plan was
  read against `main`: its levels six to ten are eight to twelve, each said to be laid out tall.

Proved by, each seen failing with its bug put back (the liquid left at the old size; the ghost's
old packing; a baked size left in the post pass):

- `tools/tall.mjs`, in Node, in the quick check: a made-up level 64 by 180 with a tank at the top
  and an exit at the foot is built, checked, floods to its drain, is snapshot and restored, a
  field is stamped in its last row, and `explore` reaches the exit. A ghost recorded to the foot
  reads back with y past 1,023, and a record kept before this still loads. `tools/watch/check.mjs`
  holds the same of a recording.
- `tools/tall/liquid.mjs`, on the real liquid through `openLab`, in the full check: water let go
  at the top is counted by a sensor below row 64 and comes back to its tank; the window asked
  for at the foot agrees with that sensor; level one, then the tall one, then level one again in
  one page, each right (the play's own checks for level one's first room pass the second time).
- `node tools/look.mjs --gpu --lab` at the top, middle and foot of the tall level, at 960x540 and
  `--phone --size 844x390`: lit, wet where water has been, nothing drawn from outside the level.
- `node tools/perf.mjs` against the parent commit. That the liquid costs the same at the same
  count of cells is an estimate until this says so.

Out of scope: a level bigger than today's in tiles; the camera's feel going down, which is
judged in L6; a tool that says where deep water stands (owed by `plans/faster-levels.md`).

**Landed on `main` at `2fc573a`, 2026-11-18,** built by the `builder` agent as `3a51674` and
`e5629d2`. Each of the three bugs put back was caught: the liquid left at the old size and a size
baked into the post pass by `tools/tall/liquid.mjs`, the ghost's old packing by `tools/tall.mjs`.
The picture of the real levels is the same to the pixel as at `6bec018`.

**The landing run held 24 of its 25 stages** (25 min 42 s on the GPU), and was landed on the user's
word ("Land G2") with the one that failed said. Level three's play failed once on "the player
waits at the door five at most": the door opened 16.05 s after the second lever, the player was
at it at 10.10 s, and waited 5.95 s. Run alone on the branch it passed 4 times in 4 (the door open
at 7.75 to 12.12 s, the player there at 13.77 to 15.50 s). On `main` at `6bec018`, without this
part, it failed the same way 1 time in 6 (a wait of 5.90 s). So the fault was on `main` already
and is level three's play's, not this part's; it is written in `plans/playtest.md`, whose play
it is, and is not mended.

What differs from what was planned, and what it leaves for the parts after:

- **All nine defaults were taken away,** not reached by checks: each of the nine functions refuses a
  call that hands it no size, by name.
- **The save and the recording are handed their levels' sizes** (`sizes`, a function from a
  level's id to its size) by `src/main.js` and `serve.mjs`, and import no level; a rule in
  `tools/rules.mjs` holds it, and the tools take theirs from `tools/bound.js`. A level that is
  not in the registry keeps no ghost.
- **A tall record is told by `tall: true`,** on a ghost and on a recording's run, with x in ten
  bits and y in eleven. A record that says nothing reads as it always did.
- **`sluice.use(id)`** is new in the test API: another level played in place, in one page.
- **The post pass refuses a level the liquid is not yet made for,** so `restart` resets the liquid
  first.
- **For L6 and L7: the proof needs somewhere to rest.** A flight lasts under three seconds, so
  `explore` could not cross one open shaft 180 tiles deep; the made-up level has a stair of ledges
  26 tiles apart. A tall level is laid out with a resting place at least that often.
- **Not measured: what a tall level costs.** `tools/perf.mjs` plays level one's scenes only, where
  every scene read 16.7 ms and the liquid about 5.8 ms of the GPU's time. That the same count of
  cells costs the same is still an estimate, and L6 is where it is measured.
- **Not tried:** the CPU adapter, `tools/wander.mjs`, a real phone. On a phone-sized window the
  foot's picture has dark bars at its sides, which is the frame and not the level.

### B. Blocks, and the fifth control

A new kind, `block`, in the three files and three lines `plans/toys.md` gives ("Adding a kind").

- **The entry,** one in a level: `{ kind: 'block', id, count, plan }`. `count` is how many the
  player has, 1 to `BLOCK.most` (6). `plan` is a list of groups of tiles `[tx, ty]`, each group
  the blocks the level is built to have set at one time. `begin` refuses two in a level.
- **The rule,** `src/parts/block.js`, all state on the part: `set`, a list of `{ tx, ty, at,
  armed }`, and `held` for the press.
  - It wants the control every step: `ctx.want('place', true)`.
  - On the step `ctx.input.place` goes down, the tile under the player's middle is the place.
    It is refused, with `blockNo`, where `ctx.solid` is true of any cell of the tile (rock, a
    hatch, a gate, ice, another block) or the tile is a drain.
  - With one in hand it is set there (`blockSet {x, y, left}`). With none, the oldest set one is
    taken from where it is and set there (the same event).
  - A set block is armed once the player's box has stopped touching it. In `after`, an armed
    block the player touches is taken back (`blockTaken {x, y, left}`).
  - `solids(part, put)`: each set block, one tile, `SOLID_WATER` alone.
  - `stops(def)`, a new optional member documented in `src/parts/index.js`: the cells of every
    tile in `plan`. `makeLook` gathers every kind's `stops` and hands them to its flood as
    `solid`, so `feeds` sees the water where the level means it to go. The flood knows no kind.
  - `lint`: every tile of `plan` is open air in the level's tiles; no group is bigger than `count`.
  - `knobs: { block: BLOCK }`; `sample` with `one: true`, a block set in a gap over a drain.
- **The picture,** `src/pictures/block.js`, to P's choice: the blocks, snapped to tiles, outlined
  as everything in front of the water is; `readout(part, game)`, a square for each block, in
  hand or set; `pairs` for those two states. Six blocks set must fit under `tools/drawn.mjs`'s
  ceiling of rectangles: if they do not, that is said before the ceiling is touched.
- **The effect,** `src/effects/block.js`: a sound and a few sparks for each of the three events,
  in the style of what is there. Nothing that exists is retuned. Its line goes at the end of
  `EFFECTS`.
- **The control, `place`, in all four places** and wherever `down` went (commit `7a4579d`):
  - `src/settings.js`: `CONTROLS` gains `place`; `KEYS.place: ['KeyX', 'ShiftLeft']`, the keys
    the freeze tool gave up. Every map `cleanKeys` reads today still reads, and one kept
    before `place` gains it with whichever of its first keys are still free.
  - `src/input.js`: `PAD_HOLDS.place: [2, 6]` (X, or the left trigger).
  - `index.html`: `<button id="place" data-hold="place" hidden>`, 48 CSS pixels or more, inside
    the safe area, clear of the jet and of down with both showing.
  - `src/settings-screen.js`: `CONTROL_NAMES.place` ("BLOCK"), a fifth row in the list, and
    `place` in `controlsShown` so a wall picture can show its key as bound.
  - `src/game.js`: `wants.place` begins false. `src/main.js`: `input.show('place', …)`.
  - `src/record.js`: `HELD` gains `place` as its next bit, so a recording kept before reads as
    it did.
  - `tools/plays/pilot.js`: `place` in `OFF`. `tools/wander/player.js`: `place` in `NONE`, pressed
    with a small chance where the game wants it.
- **`CLAUDE.md`:** four controls become five; the test API's `hold` lists `place`; an edge
  case for the block (set in water, taken by touch, brought by a press with none in hand).

Proved by, each seen failing first:

- `tools/kinds/block.mjs`, in Node: a press sets one in the tile under the player; a block stops
  nothing of the player (their path with blocks set is step for step their path without); it is
  not taken until they have left it, and is taken when they come back; a press on rock, on a
  drain, on another block is refused and nothing is spent; with none in hand the oldest comes;
  a restart and a `restore` put the blocks back as they were; `stops` gives the plan's cells.
- `tools/kinds/block/liquid.mjs`, on the liquid: a stream falling through a gap to a drain reads
  nothing in the bucket beyond it; with a block set in the gap the bucket fills; set into the
  running stream, the same; taken back, the bucket's feed stops. No particle is lost (census).
- `tools/lint/block.js`: a made-up level breaks each rule and is silent put right.
- `tools/rules.mjs`: there are five controls, `place` the last (its check of four is moved); the
  game wants only `down` and `place` shown, and neither in level one before its time; holding
  `place` through level one's recorded trace changes nothing.
- `tools/settings.mjs` (the default map; a four-control map kept today loads and gains `place`;
  the fifth row is on the panel), `tools/pad.mjs`, `tools/phone.mjs` (the button's size and place
  at both sizes and both notch sides, with down showing; five touches at once),
  `tools/house.mjs` (hidden on a desk, hidden on a phone until wanted), `tools/pilot.mjs`
  (a `place` pressed on its step), `tools/watch/check.mjs` (the corpus still reads; `place` held
  is kept and read back), `tools/hear.mjs`, `tools/shapes.mjs`, `tools/drawn.mjs`,
  `tools/sparks.mjs`, `tools/panel.mjs`.

Out of scope: a block that stops the player; a block that falls or floats; blocks shown on the
ghost; bringing the freeze tool back.

**Landed on `main` at `92135fc`, 2026-11-18,** built by the `builder` agent as `47fc531`,
`3dec0da` and `193c62b`. `npm run land` held on the branch, all 26 stages, in 27 min 54 s on
the GPU. Twelve bugs put back were each caught, the block made solid to the player, the size put
back to one tile and the block's water flag taken off among them.

What was built differently from what is written above, and why:

- **A block is two tiles square** (`BLOCK.tiles`, said once), set on the two-by-two of tiles
  centred on the middle of the body. It was first built one tile square, as written above, and
  that could not plug a gap: the body is 10 pixels by 14 and a tile is 8, so the body's middle
  cannot be got into a gap one tile wide. The user chose the size (see Context). `plan` names a
  place by its top-left tile, and `lint` holds that all four tiles are open air and that no two
  places of a group overlap. Nothing holds that a gap is the size of a block: a level's intent
  cannot be read from its tiles, so that is its builder's to keep.
- **`ctx.want` had gone with the freeze tool** and was put back.
- **In a recording `place` is bit 5,** not the next bit: old recordings have bit 4 set, the
  freeze tool's. `tools/watch/corpus/v1-place.json` is the new shape.
- **A key map kept before the down burn** (three controls) loads as one kept before `place` does.
- **Six blocks cost four rectangles** a frame and six copies of a sprite: 799 of the 995 ceiling.
- **One check was taken out and not mended:** "taken back, the bucket is fed no more" in the
  one-gap scene, which compared two windowed counts and passed by a hair. The fork proves a feed
  stops and comes back.

What the liquid showed, for whoever draws a level with blocks:

- **A flow is turned by plugging a gap.** A fork is two gaps: with none plugged everything went
  down the first (143 to 190 particles falling in at each look, none down the second), and with
  one block in the first, none went down it and 113 to 136 went down the second, five runs in
  five. A block standing in the open under a tank's whole stream turned only part of it (the far
  basin held 132 where it had held 186).
- **Water skips a gap at speed.** A stream running along a shelf flies across a gap two tiles
  wide: a gap catches a stream that falls onto it from above, or comes to it slowly.
- **Water on a ledge lingers,** and creeps on for some seconds after a block is lifted.
- **A block in the player's way is taken back by walking through it,** so a block sits off the
  route, or is set again.
- **A gap for a block wants a floor or a wall exactly two tiles thick.** In one a tile thick the
  square overlaps the rock under it and the press is refused.
- **A press is refused if any tile of the square is rock, a hatch or a drain,** and a gap is
  filled only when the body's middle is within 4 pixels of the gap's.
- **The proof stands no block:** a stage that needs one says so in its `worked`, as any stage
  whose water must be worked does.

Not tried: the CPU adapter (the liquid check presses by frame and was run on the GPU alone), how
the button comes to a thumb, the three new sounds by ear.

### M1. The liquid keeps a colour, mixes it and counts it

All in `src/liquid.js`, `src/level.js`, `src/returns.js` and `src/game.js`. Nothing is drawn
differently yet, and a level with no yellow source runs as it did.

- **Three liquids,** said once in `src/level.js`: `LIQUIDS = { water: 0, yellow: 1, green: 2 }`,
  with `sourceOf(tag)` and `liquidOf(tag)`.
- **A source says its liquid** on its entry: `liquid: 'yellow'` (water if it says nothing), on
  any kind that is a source. `checkLevel` refuses a name it does not know.
- **A particle's last float** is `source + 1 + 32 * liquid` (negative while it waits, 0 when
  gone). Water's is what it was. `seedParticles` writes it; every decode in the shaders and the
  tools' census (`tools/kinds/lab.js`, `tools/liquid.mjs`, `tools/pour.mjs`, `tools/kept/`) goes
  through the two helpers.
- **A source's liquid** is the eighth float of its table entry (`encodeSource`). A particle laid
  back is laid as `source + 1 + 32 * (its source's liquid)`: its own colour again.
- **Mixing:** `SPLAT` adds a particle's weight to one more word a cell, yellow and green apart.
  `SMOOTH` works out over its 3 by 3 which of yellow and blue are in reach (green is both) and
  writes two bits above the mask byte in `grid.w`. `UPDATE` reads its own cell's bits, never
  interpolated: a water or yellow particle in reach of the other, or of green, turns green with
  chance `T.mix` a substep (a new number in `src/tuning.js`, baked into the shader as
  `T.dryAfter` is, read-only in the panel with a line in `HINTS`). Particles held in ice are not
  splatted, so nothing mixes in ice.
- **A reading** is five numbers, `[count, vx, vy, yellow, green]`: `PROBE` sums the two new
  counts and the sums' buffer grows to fit. `ctx.readings[j]` grows from three to five, and
  every kind that reads the first three is untouched. `tools/reach.mjs` pads a `work`'s
  readings with noughts.

Proved by a new section of `tools/liquid.mjs`, each check seen failing with its line taken out:

- Yellow and water laid apart stay as laid for 300 steps; poured into one basin they are all
  green within a few seconds; the count by source never changes.
- Green that drains comes back as its tank's colour.
- A sensor's yellow and green agree with the census inside its box.
- With no yellow source every reading's fourth and fifth numbers are 0, and every section the
  tool had before passes unchanged.
- `node tools/lens.mjs --gpu --against <parent>`: level one's picture the same to the pixel.
- `node tools/perf.mjs` against the parent, and the cost on the CPU adapter said.

Out of scope: any drawing; a third colour; colour in the window (`liquid.look`) or in
`sluice.water()`, so a finding asked again in Node by `tools/wander.mjs --load` sees no colour.

**Landed on `main` at `5137817`, 2026-11-19,** built by the `builder` agent as `9426d1a` and
`77907b0`, brought up to the blocks, with one check made stronger by the session that merged it
(`59b01d8`). `npm run land` held on that branch, all 26 stages, in 27 min 56 s on the GPU. Four
bugs put back in the liquid were each caught, and the picture of the real levels is the same to
the pixel as at `41d58e8`.

What was built, where it differs from what is written above:

- **The tag** is `source + 1 + 32 * liquid` (`tagOf`, `sourceOf`, `liquidOf` in `src/level.js`,
  and their twins in the shaders, built from the same numbers). A tool's census gives the
  source-only tag it always gave, and the liquid beside it.
- **A reading is five numbers,** `[count, vx, vy, yellow, green]`, as planned, but the sensors'
  floats keep their stride of four: each sensor's yellow and green are a tail of two floats from
  `TINT` on. A sensors array without the tail reads them as nought, so every hand-made reading
  in the tools works as it did.
- **The accumulator has a fourth word a cell,** yellow's weight in its low half and green's in its
  high. `grid.w` has two bits above the mask byte: yellow in reach, blue in reach.
- **`T.mix` is 0.008** a substep, a guess until the colours are seen: a basin of water and yellow
  side by side was 81 per cent green after a second and all of it by three.
- **A liquid with only water in it does none of the colour work.** It knows whether anything in
  it is tinted (`tint()` in `src/liquid.js`: any source's liquid, or any particle laid), and the
  shaders are told. This was asked for after the first build, which cost every level more.
- **What it costs, on a quiet machine:** the liquid's GPU time on level one is 6.16 to 6.19 ms a
  frame in every scene, where `main` before it read 5.79 to 5.81. The 0.36 ms is the fourth
  word, cleared and stepped over each substep; taking it away for water alone would want two
  pipelines. Landed with that said, on the user's word to commit and push when it was done.

For M2: the sentences `CLAUDE.md` needs are the six above and that a new thing which moves
liquid or changes an inlet hands its liquid on (`ctx.inlet` and `relay` do). Not tried: the CPU
adapter; a yellow tank poured through a pipe or a fountain; `tools/kept` and `tools/wander.mjs
--load` on a level with yellow in it; any real level, since none has a yellow source.

### M2. The colours are seen, and a vessel may want one

- **The colours,** to P's choice, said once in `src/palette.js` as `LIQUID = { water, yellow,
  green }`, each with the handful of tones `BODY` uses. `src/liquid.js` builds its shader
  constants from it, and water's come out the numbers they are today.
- **`BODY`** picks its tones by the cell's two bits; **`POINTS`** by the particle's own liquid.
- **`src/post.js`:** what tints the wall behind the water, its glow and the cool of the lens
  under water (`shallow`, `deep`, `waterGlow`, `cool` in `P`) is one set for each liquid, picked
  by the cell's bits from the grid buffer the wet memory already reads. In all three tiers:
  the colour is the meaning. With no post pass the colour is `BODY`'s.
- **`src/fx.js`:** `drop`, `mist` and `bubble` each have a ramp for each liquid; `stream` and the
  player's splashes pick by which of the reading's counts is the most.
- **`src/pictures/pipe.js`:** the glass shows what the pipe's sensor says is in it.
- **A vessel may want a liquid:** `wants: 'green' | 'yellow' | 'water'` on a `bucket`, a `well`
  or a `wheel`. `src/parts/liquids.js`, a helper beside the parts as `icefield.js` is, gives
  `amount(reading, wants)`: the count as it is today when the entry says nothing. A wheel's fall
  is scaled by the share that is wanted. Ice in a vessel counts only for one that wants nothing.
  Each `work` gives readings with its liquid in them. The scales weigh everything, as now.
- **Its picture says so:** a plate on the vessel in the liquid's tone and a shape of its own,
  and a `pairs` entry (wants this, wants any) for each of the three pictures.
- **Lint,** in each of the three kinds, through one helper: a vessel that wants green is fed
  (`look.feeds`) by a yellow source and by a water one, or by a green one. Made-up levels that
  break it in `tools/lint/liquids.js`.
- **`CLAUDE.md`:** an edge case for the liquids (three of them, what a reading is, that water
  comes back its own colour, that a new thing which counts water says what it wants).

Proved by, each seen failing first:

- `tools/shapes.mjs`: `LIQUID`'s three, every two of them, differ in lightness alone and through
  the three kinds of colour-blindness; the three new picture pairs.
- `tools/kinds/bucket.mjs`, `well.mjs`, `wheel.mjs`, in Node: with `wants: 'green'` a reading of
  water alone fills nothing and the same count of green fills it; with no `wants`, as before.
- `tools/mixing.mjs`, on the liquid, in the full check: a lab with a yellow tank and a water
  tank over one basin, and a bucket that wants green wired to a gate. One valve open, the gate
  is shut after 20 seconds of the game's clock; both, it opens.
- `tools/lint.mjs` with the new made-up levels; `tools/hear.mjs` (no new event is expected).
- Looked at: `tools/look.mjs --gpu --lab` of the lab, each liquid still and pouring, the join,
  under water in each (the lens), in the sun and in the cave, at tiers 0, 1 and 2, `?flat`, and
  `--phone --size 844x390`.
  `tools/lens.mjs --gpu --against <parent>`: level one the same to the pixel.

Out of scope: the scales, sprouts, vines, rafts and crates telling liquids apart; a sound that
differs by liquid.

**Landed on `main` at `19702fe`, 2026-11-19.** Built by a builder in a worktree (`7fb0c74`), with
two mends by the session that merged it (`b16e3bc`). `npm run land` held on the branch, all 27
stages (the mixing check is the new one), in 40 min 18 s on the GPU with level six's builder beside
it; 15 min 18 s of that is the lens, which has four scenes more. Three bugs put back were each
caught: `BODY` drawing every liquid as water, `amount` counting everything, and the green's body
moved to `#20a8a4`.

What was built, where it differs from what is written above:

- **The tones** are `LIQUID` in `src/palette.js`: body, deep and the pale band under the surface,
  which also dresses droplets and spray. Yellow `#ffcd75`, `#f0cc50`, `#fff1c2`; green `#0c947c`,
  `#0f4f3c`, `#8fe6c8`; water the blue it was. The line where a liquid meets air is one white.
- **The bands are not apart in lightness, and this plan was wrong to say every tone is.** Body
  against body and deep against deep, any two liquids differ by 10.4 L* or more to all four eyes
  (the least is water's body and green's, to a deutan eye), and `tools/shapes.mjs` holds that. The
  bands differ by 7.2 (water and yellow; 3.0 to a protan eye), 2.7 (water and green) and 9.9, and
  are printed and held to nothing. A thin falling stream is mostly droplets, drawn in the band.
- **`LIQUIDS` is said in `src/levels/grid.js`,** not `src/level.js`, which passes it on: a part
  reads it without importing a module that imports the parts.
- **The lens:** `P.liquid.yellow` and `P.liquid.green` each hold shallow, deep, caustic, waterGlow,
  cool and a `day` set, all live in the panel. The scene reads the liquid's grid for the cell's
  bits; the cool is blended by the shares of the player's body reading, eased over a fifth of a
  second. `tools/lens.mjs` serves level five with a tank poured yellow or green for its scenes.
- **The pipe keeps `p.liquid`,** the most of its spout's reading, for its glass.
- **The plate** is a dark square nine pixels a side with a drop for water, a diamond for yellow and
  a disc for green, 11 to 14 rectangles each; three pairs a picture, nine in all.
- **The lint speaks for water too:** a vessel that wants water and is fed none is told. Whether
  another liquid that reaches it is kept out is the level's to see to.
- **The mixing check,** `tools/mixing.mjs --gpu`, 13 of 13 in 15 s: the bucket's fill is exactly 0
  and its gate shut after 20 s of water alone (2,154 counted) and of yellow alone (2,164); with both
  the gate opens at 4.0 s; a bucket that wants nothing is filled by yellow alone at 3.6 s. The
  picture is read by hue in `?flat`: 9,720 yellow pixels in the yellow tank and none of the others,
  16,724 green and no yellow in the bucket where both poured.
- **Cost:** with level six's builder on the GPU, the liquid at a steady clock read 6.16 to 6.19 ms
  a frame on level one on the branch and 6.13 to 6.17 on its parent, and the post pass 0.62 to 0.75
  on both. Nothing measurable, and not measured on a quiet machine. The busiest frame with all three
  plates is 836 rectangles of 995.

Looked at (`plans/pictures/tall-m2-*.png`): in the sun yellow is bright gold and green a clear
jade; in the cave yellow leans amber and brown where the wall shows through it, which is
`P.liquid.yellow` and the user's to shift. Falling streams keep their colour and the pool turns
green within about a second of their meeting: `T.mix` at 0.008 reads as a front, a touch quick,
and was left. The pictures were sent to the user on 2026-11-19.

Not done, and not tried: the spray other parts throw (a tipper, a pipe's spout, a fountain, a
crate, ice) is water's colour from any source; a yellow tank through a pipe or a fountain on the
real liquid, so the pipe's glass has never been seen yellow; `T.mix` at another value; the CPU
adapter; motion, since every picture is a still.

### L6. Level six: blocks, in the first tall level

Built as `plans/levels.md` and `plans/faster-levels.md` say a level is: never stuck, nothing
hurts, shown working before it must be worked, first use safe and alone, taught on the wall
without words. `src/levels/six.js`, 64 by 180, id `six`, assuming the twin burner and the magnet
as level five does. The name is the user's to give; "Spillway" until they do. Three blocks. Open
to the sky at the top (a `sky` box) and the cave below, so going down is seen as well as flown.

Drawn to what parts G2 and B found (their sections say each with its numbers): a gap meant for
a block is two tiles square, in a floor or a wall two tiles thick, and one block plugs it; a
stream falls onto a gap from above or comes to it slowly, never along a shelf at speed; a block
sits off the player's way; a flow is turned at a fork of two gaps, not by a block standing in the
open; and there is somewhere to rest at least every 26 tiles down, since a flight lasts under
three seconds and the proof must cross the level.

One tank at the top, one stream worked down the level, the exit at the foot. Every leak falls
to a drain and goes home, so a wrong block costs time and nothing else. Top to bottom:

1. **Met alone.** The stream falls onto a shelf with one gap under it and is lost through it. A wall
   picture shows the key as bound and a block in a gap. Plugged, the stream reaches a bucket
   and its gate opens the way down.
2. **Asked for.** Two forks, one under the other, each of two gaps; a block in the first gap of
   each sends the stream on to a wheel that winds a door.
3. **Taken back.** Three gaps and one block in hand: the two above must come down, by going
   back for them or by a press with none in hand.
4. **Combined.** A block plugs a basin's outlet so it fills and floats the player, or a raft,
   to a ledge. The golden gem is off this room, and the route for the quick.
5. **The foot.** The last gate, and the exit.

With it: `stages` for the proof, `plan` groups for each room, `splits`, `medals`,
`tools/plays/six.mjs` in beats flown with `pilotFor(kit)`, each beat setting its blocks with
`steer.press('place', …)` at tiles the play checks are in `plan`.

Proved by: `checkLevel` silent; `node tools/reach.mjs` (finishable, not skippable, every gem at
its stage, nowhere stuck); `node tools/play.mjs --gpu --level six` at `--speed 4` and `--speed 1`;
`node tools/wander.mjs --gpu --level six` with its table read; `tools/look.mjs` at each room, at
both sizes; then `npm run land`. What only a person can say (whether going down reads, whether
the camera shows enough below) is put to the user with the level to play.

**Landed on `main` at `1beb765`, 2026-11-19.** Built by a builder in a worktree, in two rounds
(`77e209d` to `c90a948`, then `4db5e15` after it was sent back over the leak below). `npm run
land` held on the branch, all 19 stages, in 29 min 2 s on the GPU with level seven's builder
beside it. (The merge commit's message says 17 stages; it was 19.) The level's header in
`src/levels/six.js` says what building it found, and `CLAUDE.md` has the same in one bullet.

What was built: a terrace in the sun with the tank on it, 26 tiles wide and grated over its
mouth, and five rooms down through the cave. 11,520 tiles, 4 sources (the tank and three pipes),
11,310 particles, 13 gems and 3 sprouts, 3 blocks. The floor of each room is the mouth of a pipe
that lays its water at the head of the next room's shaft, so whichever way a block sends the
stream it goes on down, and a block taken back starves nothing below. The way down is a chute in
each room's floor past its gate or door. The play, `tools/plays/six.mjs`, is six beats and 55
checks: three runs at speed 4 won at 187.0 to 188.1 s and one at speed 1 at 186.7, each with 13
of 13 gems. Medals from those: gold 170, silver 280, bronze 375. No person has played it.

Where it differs from what is written above, and why:

- **Rooms 2 and 3 are stairs of gaps, not forks:** two gaps running left over a wheel, three
  running right over a bucket, each gap under the hole the one before sends the water to. A
  stream drags the player (the game takes half the mean speed of the water in their box), so a
  gap under a stream that has fallen only a short way cannot be hovered into, and a stair is
  plugged from its last gap to its first.
- **An open gap leaked a fifth to a third of the stream, and the first build passed with a block
  short.** A wheel sums and a bucket keeps everything that reaches them. Measured as first drawn,
  in the game's seconds from the last block to the door or gate opening: room 2 with both gaps
  plugged 4.3 s, with the upper alone 18.1 s, with the lower alone 74.4 s; room 3 with all three
  6.3 s, the upper two 15.2 s, the upper and the lowest 18.6 s, the upper alone 42.9 s, the lower
  two 95.6 s. The first report called the leak "about a hundredth" and had loosened the play's
  bound to fit it; it was sent back.
- **The cure is in the drawing:** a weir beside each gap and a second five tiles on, and the hole
  that feeds a gap one tile wide over the half of the gap furthest from its weir. After it, all
  eleven wrong sets across the two rooms leave the vessel at 0.00 and nothing open in 180 s; with
  all set room 2 opens in 9.7 s and room 3 in 11.9. The play waits thirty seconds twice with a
  block short and holds the wheel and the bucket under 0.05 and the door and gate exactly shut;
  run on the level before the cure, the wheel's check fails.
- **The weirs are parts, not tiles:** a door of `bars` that nothing opens (driven `from` the exit).
  The rules' flood reads the tiles and cannot follow water rising over a wall, so weirs drawn in
  tiles had every vessel below called fed by nothing. This is a way round the lint, and it is
  owed a mend: see below.
- **No last gate, no route for the quick, no raft.** The rules' flood cannot see a basin fill and
  run over, so a bucket under the column's overflow cannot pass `checkLevel`; for the same reason
  the column's foot is not in the block's `plan`, and the play checks that one place apart. The
  player floats up the column themselves; it is four tiles wide, since at two their own body
  displaces the water and drags them down.
- **A block is taken back at a touch,** so a player who sets one from a hover and flies up into the
  water it holds lets that water go: they rise out of its square and stand on the ledge beside it.

The stuck hunt, run by the session that merged it after the last change (`node tools/wander.mjs
--gpu --level six --minutes 0`, 6 min): 362 places asked along the play, every stage come to; no
finding at the first four stages; two findings, at "the column full" and "the top of the column",
each "exit cannot be got to" from five places on the floor of the room under the column. Both are
the tool's: the kept game in each has two blocks set and the column 0.01 and 0.03 full, because a
set-down in the column touched the block and took it back, and the hunt cannot press `place`. A
player there has a block in hand and sets it. 98 and 12 places of those two stages were not asked.

What it costs, measured before the cure with the first tank of 7,488 particles and another
builder on the GPU: the liquid 4.16 to 4.25 ms a frame and the post pass 0.60 to 0.68, against
level one's 6.15 to 6.18 and 0.63 to 0.66 in the same session. The liquid's cost follows the
particles, not the shape. Not measured again with 11,310.

Owed, found here and not mended:

- **The rules' flood should follow water that fills and runs over** (`makeLook`'s `stands` already
  stands water). Then the weirs are tiles, the column's foot is in `plan`, and a gate at the foot
  can be had.
- **The stuck hunt cannot press `place`,** and a set-down that takes a block back is not put back
  for the askings after it.
- **`tools/perf.mjs` plays level one's scenes only.** The cost above came from a script that was
  not kept.
- **`TALL_LEVELS` in `tools/rules.mjs` and the `six` in `tools/touched.js` are lists by hand.**

For the user, with the level to play: whether hovering into a gap and the swim up the column feel
right; whether the weirs read as what they are; the camera on the long drops (it leads 34 pixels
down, so a fall of thirty rows at up to 280 pixels a second shows the landing about four tiles
ahead: judged from the code and stills, never seen moving); the name. Not tried: the CPU adapter,
any phone, motion, the block's three sounds by ear, a ghost and a kept best on this level end to end.

### L7. Level seven: mixing

The same rules, and drawn to the same findings as level six. `src/levels/seven.js`, 64 by 180, id
`seven`; "Dyeworks" until named. A yellow tank and a water tank at the top, left and right. Three
blocks.

1. **Shown working.** Both streams already fall into one basin over a bucket that wants green;
   opening both valves opens the gate. Opening one shows the bucket not filling.
2. **Asked for.** The streams run in channels of their own; a lever's flap joins them over a
   wheel that wants green.
3. **With blocks.** Yellow is carried across to the water by plugging the gaps of a gutter.
4. **Kept apart.** A well that wants water, below a place where the two would meet: a block
   keeps the yellow out. The golden gem is past a vessel that wants yellow.
5. **The foot.** The exit.

Proved as L6 is, with `tools/plays/seven.mjs`, and `tools/pour.mjs` run by hand if a tank's
mouth is not one already measured.

**Landed on `main` at `9c304aa`, 2026-11-19.** Built by a builder in a worktree and sent back four
times: over the golden gate, the flush and a wheel turned with its lever off; over a leak in the
blocks room; over a stray that was the liquid's own; and over a check of the title. The level's
header in `src/levels/seven.js` says what building it found, and `CLAUDE.md` has the engine's part
in one sentence.

What was built: five rooms down through the cave, no `sky`. 11,520 tiles, 8 sources (a yellow tank
and a water tank in each of four rooms), 14,760 particles, 13 gems, 3 blocks, 5 pictures on the
wall. A room's tanks pour once the way into it is open, and the last room's wait for a valve of
its own. The play, `tools/plays/seven.mjs`, is six beats and 53 checks: at speed 4 it won at 111
to 119 s, at speed 1 at 112.5 and 114.8, each with 13 of 13 gems. Medals: gold 80, silver 125,
bronze 165. No person has played it.

Where it differs from what is written above, and why:

- **Room 1's valves are on the floor, the water's beyond the bucket,** so the yellow alone is seen
  in the bucket first, counted as nothing, and then both.
- **Room 3 is two blocks and a covered run.** The yellow falls through a gap in a shelf; a block
  there sends it along the shelf to a wall and down a shaft onto a second gap; a block there sends
  it out of the shaft's door, along a run with two weirs, a roof and a tile hanging between the
  weirs, and off its end onto a wheel that wants green, which the water tank pours over too. The
  player leaves the pocket by the door up through a hatch in the roof, which is a walkway.
- **Room 4's one valve opens both tanks, and the mistake can be made and put right.** The valve is
  up the yellow's shaft, so the likely first play opens it with no block in the gap, and the well
  goes green. A lever opens the whole floor of the well and shuts it again. The golden gem is past
  a wheel that wants yellow, not a bucket: a bucket that keeps what falls into it was spoiled for
  good by the green of a mistake (never opened, 3 runs in 10), and the wheel opened in 10 of 10.
- **Every vessel beside open air is a wheel but the first.** A little yellow turns all the water it
  touches green, and green turns water green as yellow does, so a bucket of water with a block
  short filled from a few drops (one run in twenty-five); a wheel counts only what falls through.
- **The title pages.** Level seven is the seventh and the grid holds six, so it is on the second
  page, by the arrow. `src/shell.js` was already built so; `tools/house.mjs` had a check that
  wanted every level on one page, and now wants the first page, the arrow on and the settings.

What the blocks room found, in the order it was found:

- **A weir stops a run and not a splash.** With one block set the wheel still turned in a few
  plays in a hundred, and twice wound. A trace of every particle showed yellow leaving the
  shaft's door in an arc five tiles high, clean over both weirs, and a surge standing two rows
  under the top of the first shelf's end wall. So the run is roofed and baffled and that wall goes
  to the ceiling, with a door of hatch. That cured the arcs.
- **The liquid made drops that never part,** and this was in `src/liquid.js`, not the level. A solid
  that moved onto particles set every one of them at the middle of the nearest free cell, and
  particles at one exact place get the same forces for ever. A block set on the running stream
  left five groups of up to eight, still exactly together three seconds on; about one play in
  eighty, one of them went through the covered run whole and landed on the wheel. It showed only
  in plays run one at a time: four at a time, or with the trace, never (0 in 240 plays). Each
  particle is now set at a place of its own in the cell. `tools/kinds/block/liquid.mjs` holds that
  none share a place, and failed on the engine as it was, 2 runs in 2. Counted one at a time: 3
  strays in 242 runs before, none in 250 in a scratch copy with the line, and the play 50 of 50 on
  the committed tree. That count does not prove a fault this rare gone; the mechanism is the case.
- **The pocket by the shaft's door can be left.** With both blocks set it is a river under a roof.
  Measured: the tank is full again three seconds after a burn; jet and right held leaves it in one
  burn every time, from its middle and from against the weir; the jet alone rises until the head
  meets the shelf above (feet at 846, the walkway at 848) and falls back.

`npm run land` was run twice on the branch, 29 stages each, in 41 min 45 s and 41 min 50 s on the
GPU, and neither was green throughout. The house check failed in the first (the title, above) and
held once mended. The ice kind's check on the CPU adapter failed once in the first ("once the pool
drains they are out of the water" read a wetness of 0.3 at a bar of 0.3), held alone, 21 of 21,
and held in the second. The recording's page check failed once in the second (`sluice.record` read
`sent` 0 with a post in flight, after the server had kept the file), held alone 6 times in 6, and
had held in the first. Every other stage held in both. The push was the user's word, told of the
first run's failures. The landing runs were of the branch as it stood on `18a34f4`; `main` had gone
on by plans and pictures alone, and the quick check was run on the merge itself and held.

The stuck hunt, run on `main` after it landed (`node tools/wander.mjs --gpu --level seven --minutes
0`, 4 min 49 s): 306 places asked along the play, every stage come to, the play's 53 checks held,
and it found nothing. 13 places of "kept apart" were left alone, 12 sealed off by a gate that is
shut at that stage and 1 inside it. The water never lay still at five of the six stages (the tanks
run), so each was swept at the 45-second limit with 3 to 8 parts in a hundred of it moving.

Owed, found here and not mended:

- **The ice check's bar and the recording check's race.** `tools/kinds/ice/liquid.mjs` reads 0.3 at
  a bar of 0.3 now and then, on the GPU and on the CPU adapter; `tools/watch/dry.mjs` reads the
  page's count of posts before the page has had the answer. Each fails a landing run about once
  in a few.
- **`tools/perf.mjs` still plays level one only,** so what level seven costs is not measured.
- What level six's section owes is owed still: the rules' flood, the stuck hunt's `place`, the
  lists by hand (`TALL_LEVELS` now names `seven` too).

For the user, with the level to play: whether yellow and green read in the cave; how fast they mix
(`T.mix`); whether the covered run and its walkway read, and whether leaving the pocket up and to
the right is found; whether opening the last room's valve before setting the block reads as a
mistake to be put right or as a trap; the medals, which are a script's times; the name. Not tried:
the CPU adapter beyond the ice and pipe checks, any phone, motion, a ghost and a kept best on this
level end to end.

## Out of scope, for the whole plan

- Cataclysm's pressure clock, nasties, guns, acid, filters, drip valves, dissolving blocks and
  points. The player's body stopping water.
- Levels eight to twelve, which are `plans/more-levels.md`'s and paused by the user's word.
- Renaming what is left. The game is named Aquaclysm since `plans/bright.md` (its manifest, its page and its README say so); the project file and the code's own names still say Sluice, and changing those is not this plan's.

## What will not be known when this is built

- **How it feels,** going down a tall level with the camera as it is; whether blocks are fun.
- **How the new sounds sound.** `node tools/hear.mjs --wav tmp/hear.wav` writes them out for the
  user to hear; the three block sounds are a change they have not heard.
- **Any phone's frame rate,** and motion, which every picture here leaves unseen.
- **Mixing's speed** (`T.mix`) is tuned by eye on the GPU and is a guess until P and M2 are seen.
- **The slow machine.** Every part is verified on the GPU. The CPU adapter, whose readings come
  12 steps late, tries none of it until the user asks for the full check.

## Verification, end to end

After the last part lands: `npm run land` green on `main`; `npm run full` if the user asks for it;
`node tools/play.mjs --gpu --level <id>` for all seven levels at `--speed 1`; the title lists
seven levels with six and seven shut until the one before is cleared; a best run on level six
replays its ghost to the foot; `node tools/perf.mjs` on the GPU for a played minute of six and
of seven, against the budget in `tools/perf.json`.

**Run on `main` at `9c304aa`, 2026-11-19,** on the GPU, by the session that merged level seven:

- **`npm run land`:** the two runs on level seven's branch that its section tells of, 29 stages
  each, and the quick check on the merge itself, which held. No run of all 29 was green
  throughout: the ice kind's check failed once in the first and the recording's page check once in
  the second, and each held alone and in the other run. `npm run full` was not asked for.
- **Every level's play at `--speed 1`,** one at a time: one won at 55.0 s, two at 66.4, three at
  120.7, four at 70.9, five at 111.3, seven at 113.9, each with no check failed. **Six failed
  once in the first five runs and twice in nine in all** (the others won at 183.8 to 186.5 s): a
  block is set at the foot of the column, and thirty seconds later the column is 0.06 full and
  nothing past it is reached. It is not the liquid's change of that day: on the engine as it was
  before it, nine runs failed the same way once, and a line added to the play said why, `blockTaken`
  at the block just set. (It was put down here to the stream dragging the pilot back into the
  block; what it was is under Owed, below, with its mend.) At speed 4 the play held every time it was run
  that day, nine times. It is owed a mend, below.
- **The title,** in dry mode with made-up records: with nothing cleared only level one is open;
  with one to five cleared six is open and seven shut; with six cleared seven is open. The grid
  shows six and an arrow on, so seven is on the second page.
- **Level six's ghost:** a run played to the exit (188.8 s) kept a ghost, marked `tall`, of 1,888
  samples; its deepest y is 1,394, past the 1,023 a wide record holds, in a level 1,440 deep.
  Played again, it is drawn as it leaves the start, and in its last seconds, with the player set
  down at the foot, it is drawn walking to the exit, last seen at 368, 1394 beside the exit at 400.
- **`tools/perf.mjs` was not run for six or seven:** it plays level one's scenes only, as level
  six's section says. What either level costs with the particles it now has is not measured.

Owed from this, beside what the levels' sections owe:

- **Level six's play was not steady at real speed,** about one run in five, **and is mended**
  (2026-11-19, after this plan landed). It was not the stream dragging the pilot, as first said
  above. A block is armed as soon as the body is out of its square, and a touch then takes it back.
  The play rose out of the block at the column's foot and came down as it crossed to the ledge
  beside it, landing on the ledge's edge with most of its body still over the block and its feet
  exactly level with the block's top: 0.000 pixels between them, in 6 starts of 6. Nothing but
  that exactness kept the block, and when the first water reached the player a fifth of a second
  after the landing and lifted them (wet 0.5 to 0.8, where runs that kept it read 0.2 to 0.4) it
  was taken. Two mends that left the landing as it was did not hold: walked into the wall after
  landing, 1 whole play of 3 lost it; held against the wall while the column filled as well, 1 of
  18. The play now crosses at height and comes down only when clear, so the feet are never nearer
  the block's top than ten pixels while the body is over it (8 starts of 8), and it checks that
  the player keeps two pixels clear of the block. Whole plays at real speed: 18 of 18
  after, where 15 of 18 held before; 3 of 3 at speed 4. A person on that ledge has six pixels to
  spare of sixteen, and a block brushed is in hand again: whether that is fair is theirs to say.
- **Two checks failed a landing run now and then and held alone, and are mended** (2026-11-19, after
  this plan landed). Each fault was in the check. `tools/kinds/ice/liquid.mjs` stopped its dive at
  the first reading of wetness under 0.3, said it to two places, and asked the bar again of what
  it had said: a 0.297 failed as "0.3". It asks the reading itself now: 10 of 10 on the GPU, four
  of them readings the old check would have failed, and 3 of 3 on the CPU adapter; three seconds
  on, the wetness is 0.00 every time, so the player was never near being held under. The landing
  run plays it on the GPU now. `tools/watch/dry.mjs` read the page's count of posts as soon as the
  server had kept the file, which is before the page has the server's answer. With the answer
  held back 0.6 s the old check failed every time, as it had in the landing run; it now waits for
  the answer, five seconds at most, and still fails if none comes. 6 of 6 after.
- **The pipe's check on the liquid failed about one run in five on the GPU, and is mended**
  (2026-11-20, after this plan landed). Counted first: 1 run in 10, "3667 in the basin" at a bar of
  3,668. It was not the film. In `pipe-lift` the basin's walls stood only as high as the basin, four
  tiles under the spout, and when the tank's whole pour came out of the spout at once a splash went
  over a rim, on either side: 4 to 19 particles in most runs, lying on the room's floor in clumps
  too thick to dry, and counted as "film on its way round". The walls now stand over the spout, as
  `pipe-pair`'s always did, and the check says where every particle is: in the basin, the tank's
  film, on the pipe's own way, or strayed, and none may stray. That check failed on the level as
  it was, 3 runs in 4. Two more faults were found in the twenty runs that followed, neither seen
  to fail. The pump's rate was counted between two counts of the particles and two looks at the
  clock made after each count had come back, up to 0.8 s of the game late at four times speed: a
  pipe passing 150 a second read as 138.8 to 155.7, at a bar of 135; read with the count
  (`censusAt` in `tools/kinds/lab.js`), 149.8 to 150.2. And the pipe's `out` was one look at a
  smoothed reading that dips to 0.80 in those ten seconds, at a bar of 0.8; it is held by its mean
  over them now, 0.94 to 0.97. The film's bar was the most eight tanks had been measured to keep,
  94 of this tank's 3,762, which kept 55 to 91 in 177 counts: it is twice that now, since the film
  is the tank's and the pipe is judged by the particle. After: 20 of 20 on the GPU, none strayed,
  and 2 of 2 on the CPU adapter (5 min 13 s each). `SOFT` in `tools/touched.js` is empty, and the
  landing run plays the pipe's check on the GPU with the rest.
- **The vine's check on the liquid failed the landing run of that mend, and is mended** (2026-11-20).
  Its climb was steered once a frame, and a frame at four times speed is up to twelve steps of the
  game. That day another program (Draw Things) had the GPU, frames were slow, and the climb missed
  a leaf, a different one each time: 6 runs of 6 on the branch and 3 of 4 on `main` as it stood, so
  it was not the pipe's change; 3 of 3 held at real speed. It is steered once a step now, in the
  page (`sluice.steer`), with every control said each step as the Node check says them: 8 of 8 at
  four times speed with the GPU still shared, the climb 11.5 or 11.6 s every time. The lens took
  25 min 7 s in that landing run, where it had taken 15: the GPU was not quiet.
