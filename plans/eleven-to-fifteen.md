# Eleven to fifteen: ice, a tide, weight, rides, and the last level

State: landed on main at bfc1ed6, 2026-11-22. P, G, K1, K2, L11, L12, L13 and L14 are done: Glacier, Tidewater, Ballast and Hoist were built side by side on 2026-11-21, each by a builder on Sonnet in a worktree. The first three landed together that day; Hoist went back to its builder once, for two places a player had only a restart from, and landed on 2026-11-22. L15, Sluice, was parked on 2026-11-24, when the user chose two new wide levels for slots fifteen and sixteen (`plans/fifteen-sixteen.md`), and was taken up on 2026-11-27 as L17 of `plans/finale.md`, brought up there to what eleven to sixteen found: its box here is dropped, and its section below is kept as it was drawn.

Agreed by the user in plan mode on 2026-11-21. Drawn up that day from `main` at `b579e14`, on
Fable 5.2 (the house rule says a plan is made on `opus`; the session could not change its model,
and says so). Agreeing it is not a go-ahead to build: building is asked for apart, a part at a time, by the `builder` agent on
`sonnet`, each in a worktree cut from `main`.

## Context

Ten levels are on `main` and the owed fixes are cleared. The user asked on 2026-11-21 for levels
eleven to fifteen to be planned, and chose, asked the same day:

- **The line-up:** the three levels parked in `plans/more-levels.md` (Glacier, Tidewater, Sluice),
  designed again for the tall form and without the freeze tool, and two new ones between them: a
  level of crates and weight, and a climb made of rides.
- **Fifteen is the finale,** built as an ending: every mechanic, a channel joined room by room on
  the way up, then opened from the top and ridden down to the exit.
- **Each is as long as eight and nine:** five rooms, one idea met alone, asked for, then combined.
- **Secret areas** in some of them, and **a new gift,** what it does picked by the user from a sheet.
- Not asked for, so not here: a wide level, and anything more from Cataclysm's kit.

Decided by me, each written so it can be said no to:

- **Two new kinds, and no more:** the float valve (twelve) and the treadle (thirteen). The "sluice
  board" is a `bars` door wired from a treadle, not a kind.
- **The gift is found in eleven, in its second room,** and twelve to fifteen assume it.
- **Secrets are in eleven, thirteen and fifteen.** Twelve's and fourteen's golden gems are in plain
  sight and hard to come to (at high water only; half way up a ride).
- **Directions:** eleven down, twelve up, thirteen down, fourteen up, fifteen up and then down.
- **A block weighs nothing.** It stops water and not the player, so it does not press a treadle: a
  crate does, and so does ice, a pan, a lift or a raft. Otherwise the crate has no job.
- **Glacier's ice is mostly dry.** A tile of wet ice is 32 particles and a level holds 20,000, so
  "a level of ice laid wet" is 625 tiles at the very most. The mass is dry; the stores are wet.
- **Tidewater carries one body of water up with the player,** lock to lock by pipe: a lock four
  tiles wide and 28 tall is about 5,200 particles pressed, and five of those are not to be had.
- **The names** Glacier, Tidewater, Ballast, Hoist and Sluice stand until the user gives others.

## What was found (2026-11-21, on `main` at `b579e14`)

- **Used by no level:** the crate. By no tall level: ice, the dive as a way on, the raft, the lift,
  the tipper. By one tall level: the fountain (ten).
- **A gift** is a name in `GIFTS` (`src/parts/upgrade.js`): numbers that multiply the pack's
  (`thrust`, `maxRise`, `fuelSeconds`, `refillGround`, `refillWater`), or none, and then the kind it
  is for reads `ctx.kit.has(name)` as the gem reads the magnet. A level assumes gifts (`assumes`),
  the save keeps every one found (`found`, up to sixteen names: no new shape), and a gift's climb
  is held by `carries` in its `lint`. `tools/jet.mjs` proves holding beats tapping for every pack
  a gift can make.
- **The flame melts from above only** (`HEAT` in `src/parts/icefield.js`: `wide`, `side`, `above`,
  `below`), a tile wider than the player each side under a down burn.
- **A rule can ask the mask** (`ctx.solid(cx, cy)`: the level, every field and every solid as last
  stamped) and the player (`ctx.player`, `ctx.touching(box)`). It tells water-solid from
  player-solid only together: a treadle needs them apart, which is a small addition to `ctx`.
- **A crate** is 12 by 8 pixels, floats with half of itself under, drifts with water faster than
  20 px a second, is shoved at 40, costs one sensor, and can never pin the player. The proof
  cannot ride one. Whether it passes a hatch or weighs in a pan is not known and not used.
- **A tank opens at a signal of 1** and bars are as far open as their `from` says, so a float
  valve that says 1 while it calls for water fills a basin to a line with nothing else new.
- **A wet ice is a source,** and a source says its liquid on its entry; nothing mixes in ice.
  That a store of yellow frozen into ice thaws yellow is read and has not been run.
- **A new level is registered in three places** (`src/levels/index.js`, `tools/plays/<id>.mjs`,
  `TALL_LEVELS` in `tools/rules.mjs`), a mural in two, and needs one `aside` stage. The title
  shows six to a page (`PER_PAGE` in `src/shell.js`): thirteen to fifteen open a third page.
- **Budgets:** 16 sources, 32 sensors (the player has three), 20,000 particles, 11,520 tiles.
  Ten is the fullest: 21 sensors, 12 sources, 17,534 particles, 98 parts.
- **What a level costs to keep:** the quick check is 255 s with ten levels and grows by a level's
  proof with each; a landing run that plays every level is about 36 minutes and will be about 55.

## Parts, in the order they are built

- [x] P. The user picks from a sheet: the gift, and the look of the two new kinds (the ember, 2026-11-21)
- [x] G. The gift (the ember, 2026-11-21)
- [x] K1. The float valve, a new kind (2026-11-21)
- [x] K2. The treadle, a new kind, and the crate made ready for a level (2026-11-21)
- [x] L11. Glacier: down, through ice (2026-11-21)
- [x] L12. Tidewater: up, by locks and a tide (2026-11-21)
- [x] L13. Ballast: down, by weight (2026-11-21)
- [x] L14. Hoist: up, by rides (2026-11-22)
- [-] L15. Sluice: up, then the ride down (taken up as L17 of `plans/finale.md`, 2026-11-27)

G, K1 and K2 follow P and are built side by side. L11 and L14 are built beside each other once G
has landed, L12 once K1 has, L13 once K2 has. L15 is cut when the other four have landed and is
brought up to what they found before its builder begins, as ten was.

Each part is held to its own checks, seen failing first, and lands on `npm run land` green, merged
and pushed by whoever merges; a builder never pushes and works on the GPU. Each level's builder is
handed its section here, the three files of its nearest kin (`src/levels/nine.js` for a climb,
`eight.js` or `six.js` for a descent, `ten.js` for the finale) and their plays.

**G, K1 and K2 landed together on 2026-11-21,** merged into one branch and held by one landing run (49 min 26 s, 34 checks):
every check held but `kind:routing`, the tipper's throw, "every throw carries: under a fifth of it falls in the first four tiles
past the pivot" (12% 6% 17% 11% 21%), which had failed the same way in the float valve's own landing run (12% 9% 11% 9% 21%) and
held when run again alone there. Counted alone and turn about it held 6 of 6 on `main` and 6 of 6 on the branch, the first four
throws the same to the per cent on both: it is none of these three parts' doing, and `CLAUDE.md` says so under _What is not held_.
The treadle's own landing run never had the machine, and the ember's own held all twelve of its checks.

**L11, L12 and L13 landed together on 2026-11-21,** merged into one branch with `main` at `e0b3af0` and held by one landing run
(43 min 13 s, 28 checks, every one held at the first asking: a new level changes the registry, so the run plays every level, and
one run for three levels is the cost of one). Each was replayed once by the session that merged it before the run (313.8, 303.4
and 289.7 s). What that session changed is under L12 ("What reviewing it found"); Ballast went back to its builder once, for two
sprouts that stood where no water comes (all three now stand in the third room's trough and flower together). Left as built and
the user's to say: Tidewater's fourth room, which asks nothing; Glacier's third room, one store over one shaft where the plan drew
two chutes; Ballast's block, set once where the plan held three, and its `plan`'s second group, a floor hole no player reaches,
listed so that the rules' flood takes a board as shut. Not tried for any of the three: the CPU adapter, a phone, a person.

**L14 landed by itself on 2026-11-22,** its branch merged with `main` at `6d50e55` and held by one landing run (56 min 55 s, 38 checks
with fourteen levels' plays among them, every one held at the first asking; the quick check in it took 6 min 11 s). What the session
that merged it saw is under L14 ("What reviewing it found"). Not tried: the CPU adapter, a phone, a person.

**If the user plays six to ten first,** what `node tools/watch.mjs` reads off those sessions is
read before L11 is drawn, and this plan is brought up to it.

### P. Shown first

One sheet, `plans/pictures/eleven-sheet.png`, made with `tools/look.mjs --gpu --lab` from made-up
levels and a throwaway patch that is not committed. Each in the sun and in the cave.

1. **The gift,** each on its plinth with a made-up room that shows what it is for:
   - **A. The ember** (recommended). While the jet or the down burn is lit, ice melts on every
     side of the player, not only under the flame: a plug of ice in a corridor roofed with rock is
     now a door. It answers the user's note that melting ice is fiddly, and makes ice walls and
     ceilings part of the kit.
   - **B. The reserve tank.** The tank lasts half as long again; a held burn climbs higher (the
     figure is measured for the sheet). Every wall in twelve to fifteen is built to it.
   - **C. The diver's weights.** A dive spends no fuel and the tank fills under water, so a roofed
     tunnel under water is a way on.
2. **The float valve:** a ball in a cage that rides the water in its chamber, a mouth it shuts,
   and the two states it must be told apart in (calling and not).
3. **The treadle:** a plate up and a plate down, alone, under the player and under a crate, with
   the board it lifts.

Out of scope: anything kept. The user's choices are written under this heading.

**The user chose A, the ember, on 2026-11-21** ("The ember"), with the sheet in front of them, and
said nothing against the float valve or the treadle as drawn: those two looks stand, each still to
be said no to. So G is the ember, eleven's second room is a plug of ice in a corridor roofed with
rock, and twelve to fifteen assume `ember`. The reserve tank and the diver's weights are not built.

**The sheet was made on 2026-11-21:** `plans/pictures/eleven-sheet.png` (1840 by 6457) and each
panel beside it as `plans/pictures/eleven-*.png`, twenty frames, on the GPU at quality 2 and 960 by
540, by a builder on Sonnet in a worktree (`93d1244`), and every panel looked at by the session
that merged it. Nothing of its patches or its made-up kinds is in the tree.

- **A1, A2** the ember: a plug of ice in a corridor two tiles tall under a rock roof, standing, and
  a little under half melted from the player's side and over their head. **B1, B2** the reserve
  tank: a chimney with a ledge at the top of each climb and a dotted mark for each. **C** the
  diver's weights: the player on the bed of a flooded tunnel under a rock roof.
- **2a, 2b** the float valve, calling (ball down and dark, the mouth a dark hole, the stream
  running) and not (the ball pale, seated against the mouth's pale ring, the plug shut).
- **3a, 3b, 3c** the treadle up alone with its board shut, and down under the player and under a
  real crate with the board open. The board is a real `bars` door two tiles tall.

What making it found:

- **A held burn with the reserve tank climbs 236.9 px** (29.6 tiles), beside the twin burner's
  158.4, measured with `look.climb`; the reserve alone gives 128.8. So B makes a climb of 28 tiles
  with nothing to stand on, which nine, twelve and fourteen are built round, a thing a burn does.
- **Heat over the head is stopped by a rock roof as the melting is written:** `thaw()` leaves a
  column at the first rock cell going down, so with heat reaching above the feet it must pass over
  rock above them, or a roofed plug melts not at all.
- **A plug melts fast:** half of one three tiles by two went in about half a second.
- **A tank lets its whole stream go once open:** a chamber seven wide under a tank nine by eight
  fills in about 5 s through a plug one tile wide and 1.5 s through two, and a wall between a
  chamber and the room beside it wants two tiles, since one let water out.
- **A tank draws a rod to whatever it is wired from** if that has an `x` and a `w`, taking them for
  a valve's pixels: a float valve wants a `socket`, as a kind a lever drives has.
- **The plate's travel is 2 px,** so up and down are told by its lightness, lip and marks; it may
  want to stand proud of the floor when up.
- **In the cave the jet's flame blows out to a white blob** over the ember's glow, and **in the
  sun water tints a whole flooded tunnel** and the player is hard to see in it.

What the sheet does not show: anything moving; a burn flown to either ledge (the climbs are
measured in Node and the ledges placed from them); any phone or any tier but 2. The sizes are the
builder's (a gift seven pixels square, a ball of eleven, a plate three tiles by four pixels). C's
tank is held full by a script and A2's melt is stopped by one, there being no rule for either.

### G. The gift

To P's pick. In every case: a line in `GIFTS`, its picture on the plinth and its mark on the
title beside the other two, a mural for it (`src/parts/mural.js`, `src/pictures/mural.js`), and
`CLAUDE.md`'s "What the player holds".

- **The ember:** read by the ice's melting (`src/parts/icefield.js`) through `ctx.kit`, as the gem
  reads the magnet: with it held and a flame lit, the heat's box reaches a tile to each side and
  over the player's head. Ice never touched still stands however thin, and a sliver still crumbles.
- **The reserve tank:** numbers in `GIFTS` alone. `tools/jet.mjs` holds its packs.
- **The diver's weights:** read where the dive spends fuel and the tank fills afloat (`src/game.js`).

Proved by, each seen failing first: the gift's kind in Node (`tools/kinds/`, held and not held,
kept and put back, a restart); `tools/jet.mjs` and `tools/down.mjs` for every pack it makes; for
the ember, `tools/kinds/ice.mjs` and `tools/kinds/ice/liquid.mjs` (a plug under a rock roof melts
with it and stands without it, on the liquid) and a lint for a plug meant for it, with a made-up
level in `tools/lint/`; `tools/reach.mjs` on levels one to ten, unchanged, since none assumes it;
`tools/shapes.mjs`, `tools/hear.mjs`, `tools/drawn.mjs`, `tools/house.mjs` (three marks on the title).

Out of scope: any change to levels one to ten; a fourth gift; a gift that takes anything away.

**What building it found (the ember, 2026-11-21):**

- **The heat reaches a tile past the player, not a plug's depth,** so a plug is passed a tile at a time: the flame
  heats the cells within 13 pixels of the player's middle (two columns of a plug three tiles wide, standing a hand
  off it), the player walks on into what melted, and so through. Walking in with the jet held, a plug three tiles by
  two went in 2.78 s in Node; with the jet feathered (8 steps in 20) on the real liquid, 6.1 s wet and 6.1 s dry on
  the GPU. Pinned in one place, what is in reach goes in 0.6 s and a step or two (0.77 s measured), however much there is.
- **It wants a number of its own, and has one:** `HEAT.ember.takes` (0.6 s, the plain cone's far end), for a cell the
  plain flame would not have reached; a cell in the plain cone melts as it always did, so with the ember not held
  the game is step for step what it was (`tools/golden.mjs --check`, the 4,202 steps of level one, unmoved).
  `HEAT.ember.side` (13) and `above` (22) are in the panel under `rules.heat.ember`.
- **`thaw()` goes up from the feet's own row as well as down,** each column stopped by the first rock in either
  direction, as the sheet found it had to. Rock cannot be flown through sideways: a wall is a tile, eight pixels, and
  the heat's side reach past the player's edge is eight. Over the head it is a tile and a bit: with the player
  standing on a floor a roof one tile thick leaves the ice above it out of reach anyway; the rock stops the flame
  only for a player hovering (`tools/kinds/ember.mjs`'s slab).
- **A plug for the ember says so:** `ember: true` on the ice, and `lint` holds that the level assumes the ember or
  has a plinth for it and that rock lies over every column of it (`tools/lint/ember.js`, two made-up levels).
  The plain down burn reaches a plug's lowest row beside the player (two cells of 96 melted without the ember), and
  nothing more.

### K1. The float valve

A new kind, `float`, in the three files and three lines `plans/toys.md` gives.

- **The entry:** `{ kind: 'float', id, x, y, w, h, high, low, calls }`. A chamber in tiles whose
  water is counted (one sensor). `calls: 'fill'` (if not said): `out` is 1 from when the count falls
  under `low` until it passes `high`, so a tank wired `from` it fills its basin to a line, stops,
  and comes on again when the basin is drained. `calls: 'drain'`: `out` is 1 from when it passes
  `high` until it falls under `low`, so a floor of `bars` wired from it opens when the basin is
  full and shuts when it is empty: with a tank running into the basin all the while, a tide.
- **The rule,** `src/parts/float.js`, all state on the part: the count smoothed, the latch, one
  event `floatTurned {x, y, calling}`. `wants` as a well has it. `work` puts it as full, with
  `water` for the proof to float in; the proof sees a tide only at rest at either end, as it sees
  a pan, so a place come to on the tide wants a stage with a `from`.
- **`lint`:** the chamber is fed by something; `low` is under `high`; a `'drain'` float drives
  something. What a tide needs to turn (how much faster the floor must empty than the tank fills)
  is measured in the check below and written as a rule with its made-up level.
- **The picture and the effect** to P's pick: the ball rides at the height its count says, its
  `pairs` tell calling from not, a clack and a few drops when it turns.

Proved by, each seen failing first: `tools/kinds/float.mjs` in Node (the latch with made-up
readings rising and falling, late ones, kept and put back); `tools/kinds/float/liquid.mjs` on the
GPU (a basin filled to its line within a tile, 3 starts; drained by a lever it comes back; a tide
turns ten times with its period said as a mean and a spread, counted with `censusAt()`, every
particle said for); `tools/lint/float.js`; and the tools every kind meets (`rules`, `drawn`,
`sparks`, `shapes`, `hear`, `panel`, `settings`). Looked at in sun and cave, both sizes.

Out of scope: a float that moves a solid of its own; a tide by a clock; any level.

What building it found (2026-11-21, on the GPU): `high` and `low` are fractions of what the box holds at rest, and the
float counts a stream falling through its box and what is in flight when it turns, so a basin overshoots its line: roofed
under a tank's mouth of two tiles it stood 1.5 to 5.1 px under the line in three starts, and open at the top it stood 7 to
12 px over and a splash left it, so a basin is roofed under its tank. A tide's floor must be as wide as the mouth that pours
in (`FLOAT.tide`, held by `lint`): two under a mouth of two turns it every 5.9 s, eight every 4.4 s, one under two never
does. A tank's picture drew a rod to anything wired `from` it that has an `x` and a `w`: a picture may now say `rod: false`
(`place.rods`), which the float's does. The ball is painted once and copied (a ball of rectangles pushed
`tools/drawn.mjs` over its ceiling for rectangles off the screen), and the made-up room of its sample has no tank, which
did the same. The numbers are in `CLAUDE.md`.

### K2. The treadle, and the crate made ready

A new kind, `treadle`.

- **The entry:** `{ kind: 'treadle', id, x, y, w }`, a plate `w` tiles wide in the floor at a
  tile. `out` eases to 1 while the player stands on it or anything that stops the player and is
  not the level's own tiles rests on it, and back to 0 when nothing does. No sensor, no source.
  A board is a `bars` wired from it; so may a tank or a pump be.
- **The rule,** `src/parts/treadle.js`: it asks the game what stands over its plate, naming no
  kind. `ctx` gains the one question it lacks (a cell that stops the player, apart from one that
  stops only water), documented in `src/parts/index.js`. So a crate, ice, a pan, a lift and a raft
  press it and a block does not. Events `treadleDown` and `treadleUp`. `work` puts it pressed.
- **`lint`:** it drives something; its plate lies on a floor; a crate can come to it (a crate in
  the level at its height or above, with no wall between that shoving or water cannot pass).
- **The crate:** what a level needs of it is measured and held in `tools/kinds/crate/liquid.mjs`:
  floated over a sill one tile high by a flooded trough and left on a plate when the trough
  drains, 10 starts in 10; it stays on a plate with a stream running over it; where it goes when
  the player shoves it off. Whatever fails becomes a rule in the crate's `lint`.

Proved by, each seen failing first: `tools/kinds/treadle.mjs` in Node (the player on and off, a
crate on, a block on and nothing pressed, ice on and melted off, kept and put back, the ease so a
hop does not chatter); `tools/lint/treadle.js`; the tools every kind meets; looked at in sun and
cave, both sizes, up and down.

Out of scope: a crate the player carries; a treadle that weighs how much; a crate in a pan.

What building it found (2026-11-21, on the GPU, built on Sonnet in a worktree):

- **The plate is a tile thick and fills its notch,** the row cut open in the floor, with the floor under it: its top is the floor's, flush,
  and goes down a cell (2 px) when `out` passes a half. Flush and not proud, since a plate standing a cell above the floor beside it is a lip
  a crate shoved onto it cannot climb. It is pressed by the player on it or within two cells over it, and by anything `ctx.stops` finds in the two
  rows of cells over it: the new `ctx.stops(cx, cy)` (a cell the mask says stops the player, that is neither the level's own tile nor
  one of the asking part's own solids). A crate, ice, a lift and a stand-in for a pan press it; a block set over it does not; the level's tiles over it do not.
- **The ease:** 0.2 s to rise (the plate down at 0.12 s), 0.3 s held after the last press, 0.5 s to fall. A hop with the jet, half a second off
  the plate, takes `out` to 0.83 and never lets the plate up; with no hold it fell to 0.27 and said `treadleUp`. Walking at 85 px/s off the
  end of the plate, a two-tile board wired from it stops passing a player after 0.37 s (31 px) and is shut after 0.82 s (69 px, nine tiles):
  level thirteen's door shuts before the player can cross any room longer than that from the plate's end.
- **A crate shoved off a plate that has gone down is stopped by the lip,** the cell between the plate and the floor beside it: it stood
  at the plate's end for ever (Node, seen failing) and the plate stayed down. An aground crate now steps up a lip one cell high, as the
  player walks up two, and on the GPU a shove from the plate's left carried it from 232 to 282.8 and the plate came up. Nothing in
  levels one to ten has a crate.
- **The crate is left on the plate only if something stops it there.** As first drawn, with the drain at the far end of a trough past the plate,
  the draining water carried it on over the plate to the grate (x 267.7 for a plate at 224 to 248) and the plate never went down; with open floor and the
  drain 1, 3 and 5 tiles past the plate's end it ended at 265, 289 and 293, 6 of 6 starts off the plate. A grate wall (stops the crate, not
  the water) just past the plate's end left it at 237, on the plate, the plate down and its board open, in 10 of 10 starts (it crossed the sill, a tile high, in all 10);
  8 pixels past the end it still rests on it (245), 16 pixels past it does not (253): so five cells, a crate being six wide with one over the plate,
  which is the crate's `lint`. The player cannot shove it back off from the plate's far side in that drawing, there being no room, only
  from the sill's side; the way out of the plate is the next draining.
- **A stream over the crate wants a mouth one tile wide:** from one, a crate on the plate stayed for 60 s (905 frames of 905); from a mouth
  two tiles wide the trough flooded with a gate 4 or 6 tiles wide and the crate floated off in 2 of 2. That is in the crate's `lint` too.
- The sheet's plate was drawn a tile thick with a white lip, yellow dashes and a red lamp up, and dark with a green lamp down; seen in sun and
  cave at 960 by 540 and on a phone (`tmp/look/`, not kept), up, down under the player and down under a crate; `tools/shapes.mjs` reads the two
  states 144 apart in lightness. Its board in the pictures is a real `bars` door two tiles tall.

### What holds for all five levels

As `plans/eight-to-ten.md` says under "What holds for all three levels", all of it: never stuck,
nothing hurts, shown before asked, taught on the wall; `stages` with one `aside`, `splits`,
`medals` from the builder's runs, 12 gems or more with one golden, three sprouts, a `block` with
its `plan`; proved by `checkLevel`, the proof, the play three times at `--speed 4` and once at
`--speed 1`, each room held 180 seconds with one thing short (twenty starts where a vessel wants
a colour), the stuck hunt with its table read, looked at in every room at both sizes, the GPU's
time for a frame in its busiest room, then `npm run land`. Each is 64 by 180 and assumes the twin
burner, the magnet and the new gift. And, learnt since:

- A play is flown by the pilot alone, waits on its record when it reads its record, counts only
  what it saw begin, and waits for the thing it asks of (`tools/rules.mjs` holds the first).
- Two things are counted turn about. A check that fails in a landing run is run again alone.
- What a level's builder measures first is measured in a made-up level (`openLab`) before a room
  is drawn round it, and what it finds of the kit is a `lint` with a made-up level, not a paragraph.
- Each level's header says what building it found; `CLAUDE.md` gains a bullet only for what the
  next builder must know.

### L11. Glacier: down, through ice

`src/levels/eleven.js`, `tools/plays/eleven.mjs`. A terrace in the sun over a frozen works. The
way down each room is cut by the player; there is almost no machinery. Two blocks.

1. **Met alone.** The way down is a floor of dry ice four tiles thick. A wall picture of the down
   burn; standing, they burn through and drop to a ledge. Nothing else in the room.
2. **The gift.** Its plinth, and its first use, safe and alone. For the ember: the way on is a
   plug of ice in a corridor roofed with rock, which no flame from above can reach. (For another
   gift this room is drawn to it: a chimney past the twin burner's reach, or a roofed tunnel
   under water.)
3. **Meltwater does the work.** A store of wet ice hangs over two chutes. Burnt open, its water
   falls down one into a bucket with a small `need`, which opens the door; the other chute is a
   drain. A block chooses the chute. Water lost comes back as rain over the store, so a store
   opened over the wrong chute is tried again.
4. **Frozen dyes.** A store of yellow and a store of water, each frozen, rock between them. A
   wheel that wants green winds the door, so both are cut open and brought together: the yellow
   along a roofed run, with the ember through a plug in it. Nothing mixes while it is ice.
5. **Ice as weight, and the first secret.** A pair of scales holds the door shut with a slab of
   ice in one pan (ice in a pan weighs). Melting the slab lets its water leak away and the needle
   lifts. The false wall is off this room, behind a plug of ice in a side corridor: its way in
   is found by cutting where nothing says to cut. The exit is at the foot.

Measured first: that yellow frozen into ice is seen yellow and thaws yellow; the proof's time
with five fields of this size (`tools/reach.mjs`; a field whose shape changes slows it sevenfold,
so each room's ice is one field made whole); a hole's worth of meltwater against the bucket's `need`.

Out of scope: ice the player makes; a level-wide field; a pool floated back up as the way on.

**What building it found (Glacier, 2026-11-21, on the GPU, built on Sonnet in a worktree; the numbers are in the level's header):**

- **A store the player burns must melt whole, and a free-standing column does.** A store 12 wide laid wall to wall in a rock bowl, with a hole four tiles wide melted through it, left two
  thirds of itself standing (strips held by rock at one end are not slivers) and what a hole's worth gave a bucket depended on when the block was set: before the burn the bucket
  of 220 filled in 5 s, 30 s after it nothing came in 60 s (the rain that comes back lies on the ice's top). A column four tiles wide in a bowl of six, air a
  tile each side, is all slivers once holed and goes in about a second, and a block set late then sends the water in under five seconds. So the plan's "store
  over two chutes" is one store over one shaft, and **the block chooses between the drain and the bucket** (the gutter of levels six and eight, with no weirs: two
  of them pile 768 particles, and a store holds 512 to 1,152). A block short for 180 seconds left the bucket at 0.00 (three starts).
- **Yellow frozen in ice was seen blue,** and thaws yellow. The ice's picture is now drawn in the dye (`tinted` in `src/pictures/ice.js`: a picture and no rule); the
  wheel that wants green stood while either dye was alone and wound, to 0.90 or 0.92 in 19.7 to 20.8 s, when the ember let the yellow out and it fell with the water.
- **A plug is cut from a floor.** Walking in with the ember and the jet feathered, a plug three tiles by two goes in 6.1 s; a hover at room five's plug, twelve
  tiles over the floor, spent a tank without melting it. Room five's corridor has a shelf at its foot and a pillar to refill on, and the ice's `lint` now holds that
  a plug for the ember has a floor at its foot (`tools/lint/ember.js`, a third made-up level). A pit twenty tiles under the room it was entered by is one way
  (a tank climbs 158 pixels): room four's has two steps.
- **Ice weighs in a pan where the pan is.** A slab of 256 at level in the left pan against 242 of water in the right held the door at 0.46 to 0.48 for 180 seconds (three
  starts), and burnt, the pan leaked and the door opened in 6.7 to 8.8 s. The slab says `back: null`, or its water falls back into the pan as rain and weighs again.
- Not as planned: room three has no second chute and the second block is a spare; the dyes' run is cut from the run's own side (the ember reaches a plug from either);
  a new mural, `weight`.

### L12. Tidewater: up, by locks and a tide

`src/levels/twelve.js`, `tools/plays/twelve.mjs`. The start is at the foot in the cave and the
exit on a terrace in the sun. Each climb is 28 tiles with nothing to stand on, as nine's are, and
the way up is water: a lock is a column four tiles wide that fills to a float valve's line. One
body of water goes up with the player, lock to lock, by pumped pipes. Two blocks.

1. **Met alone.** A valve opens the tank; the lock fills, the ball rises, the mouth shuts. They
   float to the ledge. A wall picture of the float valve.
2. **The line is the player's.** The lock stops half way: its float's chamber fills early through
   a gap. A block in the gap keeps the chamber dry and the lock fills to the top.
3. **The tide.** A basin the width of the level floods and empties by itself (a `'drain'` float on
   its floor). Low water opens the way across its floor to the lever that starts the next lock's
   pump; high water lifts them to the ledge the lock is entered from. The golden gem hangs where
   only high water reaches, in plain sight.
4. **Two locks, one water.** A lever drains the lock they came up into the one beside it. They
   ride the first to a ledge half way, throw the lever, cross, and ride the second on up.
5. **The tide fills the last lock.** Each high water spills over a weir into the last lock, which
   leaks through a gap; a block in the gap keeps what comes over, and the lock rises a step a tide.

Measured first: the particles a lock holds, pressed, and how long it takes to fill from a pipe;
a float valve's line under a falling stream; the tide's period for a basin of this size (aimed at
twenty seconds or under); what a drained lock leaves for the float to call back.

Out of scope: the raft and the crate; dyes, unless a room cannot be held without telling its two
waters apart; a tide the player sets.

What building it found (2026-11-21, on the GPU): **a lock need only stand 15 tiles deep**, not 28, since a held
burn from the surface climbs 19.8 more: one lock is 2,480 particles (a float box 21 tiles tall, `high` 0.9, which reads
0.92 at 15.2 tiles), so every lock has a tank of its own (9 by 10 inside, 2,500 to 3,400) and the level lays 15,288, not
one body carried up by pumped pipes: that plan was dropped, and with it "two locks, one water" in the fourth room, which
is a plain lock whose tank the third room's lever opens (a departure). **The float stops a pump, not a tank:** the tank
is wired from a valve, its stream falls onto a pipe's mouth in the floor, the pipe is pumped by the float and lays at
the lock's foot; it fills in 6 to 8 s. The pipe's lint says water laid over its own spout has nowhere to go, which a
lock is for: a one-tile overflow drain in the shaft's far wall over the float's line silences it without a change to
the kit. **The leak is the line:** a gap in the lock's floor over a drain that returns to the tank holds the lock at 0.06
of its box for ever (the pump's loop), and a block set in it fills the lock in 12 s; the plan's "chamber that fills
early" was not built (a sealed chamber stays full when the block comes, and a leaking one cannot hold). **The tide is a
lock** with a floor of `bars` on a `'drain'` float and a pipe at `rate: 300`: 10.6 s a turn (10.1 to 11.1), open 1.8 s; with
a pit under its floor it shut the player in. The last lock's tide is a basin 6 by 6 under the mouth, turning every 4.1 to
4.8 s over the mouth of a pipe; its lock leaks and a block holds it, and the lock is at its line 7 s after the block (two tides: the leak loop keeps most of the tank in flight, so it is not "a step a tide", which is a departure). The proof floats a
player in the water with the lowest bed over them, which a `pit` (bed for ever) loses: the last lock is a float that
drives nothing, and `pit` lints one over a float. The numbers are in `CLAUDE.md`.

What reviewing it found (2026-11-21, the session that merged it): the last room's tank had its lid in the terrace's
floor and its struts went up through the sky, so the terrace is a row higher (`F[6]` 31), with the proof and the play
held again. The play's last beat began in the fifth room with its valve shut, where its stage says the last lock is
filled, and the stuck hunt asked for the exit from there: room five's work is in the beat before. The builder's hunts
(three, the last crashed two stages short) each said valve3 or lever3 was lost from the second room's floor; the kept
game had the block in hand and the lock at 0.04, a set-down in the gap having taken the block back, and the hunt
cannot press `place`. The hunt now reads what a part has `set` with what a set-down may change
(`touchState` in `tools/wander/along.js`, with a check in `tools/wander/check.mjs` seen failing), so the kept game is
put back: `node tools/wander.mjs --gpu --level twelve --minutes 0` then found nothing, every stage swept, 574 of 582
places asked from (8 left alone: inside something solid, or sealed off). The play asks for every flower (3 of 3).
**The fourth room asks nothing:** it is a lock the third room's lever filled. The user's to say whether it is given
the second lock the plan drew, which the particles allow (15,288 laid and 2,480 a lock).

### L13. Ballast: down, by weight

`src/levels/thirteen.js`, `tools/plays/thirteen.mjs`. Down from a terrace in the sun. Water runs
only while something stands on a treadle. Three blocks.

1. **Met alone.** A treadle beside a board across a chute. They stand; the board lifts; the stream
   turns a wheel, which keeps what it has wound, and the wheel winds the door. A wall picture.
2. **The crate.** The door is itself a board, across the room from its treadle: it shuts before
   they can reach it. A crate lies on the flat floor; shoved onto the plate, it holds the door.
3. **Water moves the weight.** The crate lies in a trough under a sill. A valve floods the trough
   (a block in its drain's gap) and the crate floats over the sill and grounds on the plate.
4. **Two plates, two dyes.** One treadle lets the yellow run and one the water, over a wheel that
   wants green. The crate holds one and the player stands on the other and watches it wind.
5. **Ice on a plate, and the second secret.** A slab of ice holds a treadle down, and its board
   lets the room's stream away down a drain. Melted off, the board falls and the stream goes to
   the wheel. The false wall is in this room, reached from the crate's trough once it is flooded.

Measured first: K2's three questions of the crate, in this level's own trough; a board's ease
against the walk across room two (so that standing alone cannot be enough).

Out of scope: two crates in one room; a crate carried between rooms; a treadle the proof must time.

What building it found (2026-11-21, on the GPU, built on Sonnet in a worktree; `src/levels/thirteen.js`'s header has each with its numbers):

- **The rooms went down a spine of closets with a strip each,** not the plan's rooms as drawn: the player lands in a closet at the east and the trapdoor to the next room is in its floor, wired from the
  strip's plate or wheel at the west, past a wall with a hatch at the floor. A trapdoor and a plate forty tiles apart makes standing alone not enough: a two-tile board wired from a plate stopped passing a walker
  32 pixels from the plate's end and was shut 70 pixels on (tools/kinds/thirteen.mjs, in the quick check), and `treadle`'s lint now says a door a plate holds is nine tiles from its end or more.
- **A block in a drain's gap did not flood the trough.** The water is a fixed inventory (a lost particle is back in its tank in one to three seconds) and a whole tank comes down in a rush: with the gap open the
  trough stood 3.5 tiles deep and with the block 4.0, the crate crossing in both; at 1.5 and 1.9 from a smaller tank it still did. The block is in the gap in a slab over the drain instead, as six's and eight's
  are, and sends the stream along a tunnel to a hole over the trough: open, the trough is dry for 180 s (with the tank's mouth one tile wide; two wide the stream backed up over the drain and 300 to 550 particles came
  through its grate); set, 2.2 tiles deep, the crate over the sill in 11 s and left on the plate flush with the grate wall when the block was taken back, 10 starts in 10 cold and 6 in 6 with the valve open first
  (tools/kinds/thirteen/trough.mjs). That is a departure from the plan's "a block in its drain's gap".
- **A crate flush against the hatch wall shuts the player in.** A hatch is two tiles tall and a body on the crate's lid is a tile too high for it; the wall has a doorway of plain air three tiles tall higher up as
  well, found by the proof, and a player at the low hatch shoves the crate back (tools/kinds/thirteen.mjs, seen failing with the doorway filled in).
- **A plate's `work` lets go within a second in the search,** so a stage past a plate's door begins `from` the landing beyond it. The rules' flood sees no board, so a floor hole a board shuts is listed as a group of
  the block's `plan`.
- **A tank opened by a plate pours whole at a brush, and a few drops of one dye turn all of the other.** The fourth room's first drawings were wound by one pass over the player's plate; the dyes now meet at the end
  of a shelf, and the player's plate is in the top of a platform two tiles high, on no walk: with only the crate's plate held the wheel read 0.000 for 180 s in 20 starts of 20, and standing on the platform winds it in 7.7 s.
- **The false wall is in the third room, behind the drain's end,** not reached from the flood: a hatch above a held burn's reach from the floor was reachable from the tank's top.
- Held 180 s with one thing short: rooms one, two, three and five 3 starts of 3 each, room four 20 of 20. Five clean plays (four at speed 4 in 289.7 to 290.6 s, one at speed 1 in 288.7 s) with every gem and the
  golden one, the false wall an aside stage of its own; the stuck hunt and the frame time are in the report. Not played by a person.

### L14. Hoist: up, by rides

`src/levels/fourteen.js`, `tools/plays/fourteen.mjs`. From the foot to the sun, each climb past a
held burn and each a different ride. Two blocks.

1. **The lift, met alone.** A valve, a tank, a well; the lift rises with them aboard.
2. **The raft.** Its vessel leaks through a gap; a block in the gap and the raft floats them up.
3. **The tipper's time.** A tipper throws into a leaking well, and the well's lift rises and
   sinks with each throw between two ledges. They step off at the top of a stroke. The golden gem
   is half way, in plain sight, taken on the way past.
4. **The fountain.** A wheel that wants green wakes it (a block joins the two dyes); a ride of
   thirty tiles, with a pillar the whole way up its side, as ten found it must have.
5. **The pan.** Scales the whole width. The player is on the pan before the water comes; the
   tipper's throws fill the far pan a throw at a time and theirs rises in steps to the terrace.

Measured first: a lift on a well a tipper feeds (how far a throw lifts it and how long it stays);
a pan that rises by throws; the raft's travel in a shaft 28 tall.

Out of scope: a vine; a new ride; a ride the player can fall from into a place with no way back
to its foot.

**What building it found (the hoist, 2026-11-21, on the GPU, by a builder on Sonnet in a worktree; the level's header says each with its numbers):**

- **The leak the plan draws does not exist in the kit, so the tipper's room has none:** a grate in a well's floor lets 170 particles a second through a tile and a
  throw is 170 to 250 (whatever the bucket: an 8 by 6 and a 10 by 9 put the same into a catch), so a leaking well lost a throw in a second, and water spread
  thin dries. The well keeps what it is given and the lift rises a step a throw, two to two and a half tiles, and stays: three or four throws, 16 to 18 s
  from the valve, 10 of 10 to the top. The same went for the pan (240 a throw, two or three throws, 9.8 to 11 s, 10 of 10), and so a pan raised stays raised.
- **The tipper's `lint` wants a drain on its throw's path**, which a closed well has none of: the throws land on a tray that is a pipe's mouth, and the pipe's
  spout is in the well, which has a drain at its brim.
- **The raft's stream in flight lifts it:** unlimited it stood at 10 to 12 tiles with no block, a pipe with a `rate` of 160 holds it at 3.4 (5.0 at real
  speed) in a shaft eight wide and 1.4 in four. Its tank must hold more than the raft reads full at (2,080), which is now the raft's `lint` (`tools/lint/raft.js`).
- **A raft that is up stays up, and the stuck hunt found the eight-wide shaft a trap** (the water 10 tiles deep, the deck 24 over it, a fallen player out of a
  burn's reach, five of five places): four wide with a tank 12 by 10 the water stands 29 deep and the hunt's places in the shaft all get out. It still reports valve3
  and valve5 lost from the cave outside the shaft with the raft up (2 findings, one cause); a recovery flown by hand (in, afloat with the jet left alone, a burn up
  the free column) took 4 starts of 5, the fifth taking the block back, which brings the raft down to be ridden again. The hunt's random flights do not make that
  chain.
- **A fountain's spray falls into a pan's open bowl and sinks it.** The first drawing's wall between the two was wiped by a later `cut` (the sections of a
  `build` paint in the order they are written), and the spray sank the pan to its stop and let the rider down; walled (glass, a hatch two tiles tall at the
  ledge, the ledge rock) the pan stays dry and the fountain carries a player to its head in 4.5 s, 10 of 10 starts.
- **The golden gem is in the raft's shaft, 28 tiles up, not half way up a ride**: half way is within a burn and the magnet's reach of a floor.
- **The player who is off the last pan when it rises** (it does not sink) falls through the hatch into the pit under its column, 28 rows deep, with nothing to
  climb by (before the mend, from the hall with the pan up: 0 of 2 reached the terrace, both at the pit's floor). The pit has a corridor out of its foot and a lift
  (`lift5`, two tiles wide, 50 of travel, wired from the fountain's door `door4`, which any run that can be there has opened) up through the terrace to its top, flush
  with it: 10 of 10 from the hall's ledge and 10 of 10 from the pit's floor (`node tools/hoist-trap.mjs 10 hall|pit`, the pilot's controls), and the play's seventh beat does it by real
  controls (in by the hatch, east, up, to the exit). The proof has a stage `the pit's way up` with a `from` on the ledge; the stuck hunt's reach reported valve4 lost from the
  corridor (a goal in the rooms below, not gone back for from the terrace), which is why the stage lists `valve4` among its worked. The pan at rest shuts the
  column, so a player can only be there once it is up.
- **The sprouts stand in water:** the first in the first room's well on its glass floor (the first ride fills it), the second at the foot of the raft room's gap
  pit (the lost stream falls into it until the block is set), the third on the tipper's ledge; before, 1 of 3 flowered (the first and second in dry places), and the
  play ends with a check that all three are in flower.
- Rides in ten starts each, the pilot's real controls: the lift 10 of 10 (6.3 s), the raft 10 of 10 (13 s from boarding), the tipper's lift 10 of 10 (16 to 18 s),
  the fountain 10 of 10 (4.5 to 4.7 s), the pan 10 of 10 (9.8 to 11 s). Held for 180 s of the game with one short: the raft with no block 3 of 3, the dyes with
  no block 20 of 20, the pan with the valve left alone 3 of 3.

What reviewing it found (2026-11-21 and 22, the session that merged it): the first hand-back named two places with only a restart
out of them (off the last pan when it rises, and the pit under its column) and one or two of three sprouts in flower, and went back
for both; the mend is the lift out of the pit and the sprouts moved into water, above. On the merged branch: the play held 53 of 53
checks (won at 190.4 s at four times speed, 3 of 3 in flower); `node tools/hoist-trap.mjs 3 hall` and `3 pit` reached the terrace 3 of
3 each; the terrace and the pit were looked at. The stuck hunt (`--along --minutes 0 --most 50`, with `main`'s hunt, which puts the
game back after a set-down that takes a block back) found nothing in the seven stages it swept, in 24.1 minutes: 465 places asked,
6 lost at the first asking and none at the second, 31 left alone (19 sealed off behind a shut gate in "the first lift ridden", 12
inside something solid). "The raft ridden" asked all 68 of its squares with no finding, where the builder's own hunt on the same
drawing had reported valve3 and valve5 lost from the cave outside the shaft; why the two differ was not looked into. "The golden gem"
was not swept, since the play has no beat for it (it takes the gem on the way: 17 of 17). Left as built and the user's to say: the
wells and the pan rise in steps and stay, where the plan drew a lift that rises and sinks with each throw; the golden gem is in the
raft's shaft and not half way up the tipper's ride; the exit is two tiles wide, beside the lift's shaft; `tools/hoist-trap.mjs`
stands among the tools and is in no check.

### L15. Sluice: up, then the ride down

`src/levels/fifteen.js`, `tools/plays/fifteen.mjs`. The start and the exit are both at the foot.
The exit is shut by a door a wheel winds, and the wheel is under the foot of a channel that runs
down the whole level from a tank on the terrace, in five pieces, each broken. Four blocks.

Going up, a room a piece. Each room has a small tank of its own behind a valve, so its piece is
tried there with a stream that comes back, and **a piece joined right is what feeds the room's
way up,** so nobody reaches the top with a piece unjoined:

1. **A gap,** plugged with a block. The joined stream falls on a vine's foot.
2. **A board,** held by a crate on its treadle, the crate floated to it. The stream fills a lock.
3. **A plug of ice** in the channel, melted with the gift. The stream fills a well; a lift.
4. **Two dyes:** the piece passes a wheel that wants green, which lifts a board. A fountain.
5. **Scales:** a door in the channel is their needle. The stream past it lifts the last pan to
   the terrace.

On the terrace, in the sun, the valve of the great tank. Opened, the whole channel runs, and they
step into it and are carried down through every room they joined, past the wheel, which winds,
and out of the exit. **The third secret** is off the channel, at a shelf the stream passes: its
golden gem is taken on the way down or not at all that run.

**Nothing on the way down hangs on a thing the ride can undo:** a block is taken back at a touch
and a crate can be shoved, so the channel passes each a tile clear of where the rider goes, and a
piece that does come undone leaves a room with its way up still standing and the tank still open.

Measured first, before a room is drawn:

- **The ride.** A body with no control held, set in a stream at the head of a made-up channel of
  shelves (16 tiles or under, by `RUN`) and falls, comes to its foot, 20 starts in 20, and in how
  long. **If a stream does not carry a body along a shelf, the way down is flown, through the
  channel the player opened,** and that is said as a departure: the level stands either way.
- **The particles:** a stream the length of the level in flight, with five small tanks beside it.
- **The wheel at the foot** is wound by the whole stream and by no room's own tank in 180 seconds.

Out of scope: a new kind; a way down outside the channel; an ending screen (the cleared screen
is the game's own; see "Out of scope, for the whole plan").

## Out of scope, for the whole plan

- Levels one to ten, but for registering beside them. No level before eleven is given the gift.
- A wide level, a third dye, the camera, anything more from Cataclysm's kit, level sixteen.
- An ending: credits, a screen after fifteen, a mark for a finished game. Asked for apart.
- The mends `plans/tall.md` says are owed (the rules' flood following water that fills and runs
  over, the stuck hunt pressing `place`, `tools/perf.mjs` playing more than level one).
- The look and the sound, beyond giving new things theirs.
- The full check and the CPU adapter, until the user asks.

## What will not be known when this is built

- **Whether any of it is fun,** whether the ride is a ride, whether a tide's time suits a hand,
  whether a secret is found. Only a person playing can say.
- **Anything moving, and any new sound:** every picture is a still, and sound is held by ear.
- **Any phone, and the CPU adapter.**
- **The medals** are a script's.

## Verification, end to end

After L15 lands: `npm run land` green on `main`; `node tools/play.mjs --gpu --level <id>` for all
fifteen at `--speed 1`; the title lists fifteen over three pages, each shut until the one before
is cleared, with three gifts' marks; a best run of fifteen replays its ghost up and back down;
each golden gem taken in a play lights its mark; `npm run full`, and the plays of eleven to
fifteen on the CPU adapter by hand, if the user asks.
