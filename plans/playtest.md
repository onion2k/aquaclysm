# Play test of 18 November: lights from a lever, doors a player's height, and no freeze tool

State: landed on main at b11bcb9, 2026-11-18.

All eleven parts. The full check on the CPU adapter held all twenty stages behind the last push (`32a8c41`, 69 minutes). Since then `unstick`, which this plan left alone, was merged (`02b2498`), and the full check is run only when the user asks (`71e2477`).

**Owed, found on 2026-11-18 by the landing run of `plans/tall.md`'s G2: level three's play wobbles
at the last door.** Its check "the door is open within thirty seconds of the second lever, and the
player waits at it five at most" failed once in that landing run (a wait of 5.95 s) and, on `main`
at `6bec018` before that part, 1 time in 6 run alone on the GPU (5.90 s); 4 in 4 passed alone on
the branch. When it passes the player is at the door about 14.5 s after the lever and the door
has opened at 8 to 13 s; when it fails the player sets off early and is there at about 10 s, and
the door opens at 15 to 16 s. Both go by when the tipper happens to throw. Whether the play should
set off later, or a person is truly left six seconds at that door, has not been looked into.

**Looked into and mended on 2026-11-21: the fault was the play's.** The stream runs on to the tipper
for a moment before the landing in the third lever cuts it off, so a throw from before the lever was
thrown again is often still open when the play begins to watch, 0.3 s or so after the lever. The play
goes down after two throws; it counted that one, and set off a throw early. It now counts only a
throw it saw begin. Counted turn about from one kept state on the GPU at four times speed, 18 plays
each: `main`'s was at the door 10.3 and 9.8 s after the lever in 2 of 18 and about 15 in the rest; the
mended one about 15 in 18 of 18 (14.2 to 15.8), 2 of them with the old throw open when it began to
watch. Two more faults showed in the same count and are mended with it. The door's opening was read
from the play's record, which notes it a step late, straight after waiting for it in the game: once
in 18 (`main`'s, the player there before the door) the record had no opening and the check failed with
the door open. And the wait for the two sprouts by the tipper was 30 s from the door, with nothing
measured behind it: they were in flower 21 to 46 s after the lever in 36 plays, 30.4 s after the door
in the slowest, which failed at 0.91 drunk. It is 60. After all three, 12 of 12 from the kept state
and the whole play at real time held.

**A person is left waiting there, and it is the level's own pace.** The tipper throws about every 5.1 s
from 5 s after the lever, and the door wants the throw at 10 s or the one at 15: it opened 5.6 to 18.4 s
after the lever in 67 plays, 58 of them between 11 and 17.5. A player who goes down after the first throw
they see is at the door at about 10 s and stands there up to 8; one who watches two, as the play does, up to 3.4.
Whether eight seconds beside a turning wheel is too long is the user's to say; the wheel's `need` is
what would shorten it.

## Context

The user play-tested and said three things. The freeze tool is not useful but in one place and does
not work well there: remove it, and rethink the "vertical pipe" (Floodgate's glass shaft). Water
containers whose whole side opens are wrong: never more than a character-height door. Levers are
very good but hard to figure out: a line of lights to what a lever changes would help.

What the code says (current `origin/main`, 6d3d4b6):

- **Freeze is needed in three places in Floodgate**, not one: the shaft (the only way up), the
  shallows crossing (the far bank is proved out of reach without frost), and the gold stair (the
  golden gem). Undertow and Pumphouse carry a frost part and never use it.
- **No tank opens a whole side.** Every tank opens by a plug 1 to 4 tiles wide in its floor. What
  opens wide is the hatch tile, drawn as one plate hinged at the top of its run: 7, 6 and 22 tiles
  tall in Pumphouse (`src/levels/five.js:247-249`), 3 in level one (`one.js:92`). The player is 14 px
  tall; a two-tile door is 16.
- **Five levers a player throws** (Floodgate `lever1`, `lever2`; Pumphouse `lever1`-`3`), most with
  the part they change off the screen and behind rock (Floodgate's `lever2` is 48 tiles from its
  flap). Two `mains` levers start on and are not for the player.

Decided by the user, 2026-11-18: a **lever fills the shaft**; the door rule covers **walls only**
(Pumphouse's hatch-floored trough stays); the shallows become a **new water crossing**, and the
golden gem a **lever-routed riser**, both **sketched and shown before they are built**.

## What

1. **Lights from a lever.** Every lever a player throws has a run of small lamps from it to each
   part it drives, ending in a larger lamp on that part. Dark while the lever is off, green and
   glowing while it is on; thrown, the change runs down the line from the lever.
2. **A hatch is a door.** No run of hatch up a wall is taller than two tiles, in any level, held by
   the levels' lint.
3. **Floodgate without the coil.** A lever in the bay turns the shaft's feed on; the shaft has a
   floor, fills and stays full. The gold stair and the shallows are rebuilt as below.
4. **The freeze tool is gone:** the control, the `frost` kind, the gift, its murals, and every tool
   and document that names it. Level-laid `ice` stays.

## Acceptance criteria

Lights:
1. Each lever not marked `wire: false` draws lamps along a route to every part it drives, and none
   anywhere else; the two `mains` levers draw none. A part it drives whose picture gives no socket
   fails `tools/kinds/lever.mjs` by name, over the five real levels.
2. Off and on differ in lightness alone (`pairs`, `tools/shapes.mjs`).
3. Half-way through the lever's rest after a throw, lamps nearer than half the route are the new
   colour and those beyond it the old; at rest nothing of a wire changes from frame to frame.
4. No frame of any level passes `DRAW.rectsAFrame` (995; Pumphouse's busiest is 904 today), and no
   frame draws a wire's rectangles more than 32 px off the screen.
Doors:
5. `checkLevel` says a sentence for a run of hatch more than two tiles tall; a made-up level in
   `tools/lint/levels.js` breaks it and is silent put right; all five levels are silent.
6. Level one's hatch and Pumphouse's three curtains are two-tile doors in glass. `reach` and the
   plays of one and five pass. The golden trace differs only in its mask hashes.
Floodgate:
7. From the start nothing over the ledge is reached until `lever0` is worked; with it, the ledge,
   the corridor and `lever1` are (`stages`, `tools/reach.mjs`).
8. In the play, walking out of the alcove throws the lever, the shaft is full within the time the
   builder measures (about 8 s), and a player who walks in and does nothing is on the ledge: ten
   times in ten from a press at the level's first second, after standing 10 s, after the lever is
   thrown off and on again, and from a shaft left full with the feed off for a minute. `STAND`,
   `SETTLED` and `SLOTS_FULL` are gone from `tools/plays/three.mjs`.
9. The golden gem is reached only with the riser full, and the far bank only with the crossing's
   water where the lever sends it (a stage's `not` and the next stage's `reach` for each); a player
   who falls short has a proved way back.
10. The stuck hunt's sweep of level three finds nothing, on the GPU, and its table is read.
The freeze tool:
11. A rule in `tools/rules.mjs` finds `freeze`, `frost` and `coil` nowhere in `src/`, `tools/`,
    `index.html`, `README.md` or `CLAUDE.md` but a named list: the settings' migration, the
    recording's spare bit and its corpus, and saves used as test data. Seen failing.
12. Four controls in all four places (keys, pad, phone buttons, the settings list). A kept settings
    record that names `freeze` keeps its other keys; a save listing `frost` loads; recording corpus
    v1 reads; a kept panel record naming `rules.freeze.*` opens the panel.
13. The plays of four and five pass with `frost` out of their `assumes`.

## Edge cases (the project's list)

- **Controls are the player's:** freeze leaves the keys, the pad (`PAD_HOLDS`), the phone
  (`#freeze`; `--freeze` in `index.html` is renamed, since `#down` is sized by it) and the settings
  screen. **Five controls** becomes four in `CLAUDE.md`.
- **A state told by shape:** a wire's off and on are a new pair. Lime against red already holds for
  the lever's ball.
- **Motion may be still:** a wire is steady; its sweep is read from the lever's own `rest`, as its
  handle is from `swing`, so nothing is added that blinks and no setting is read.
- **Two places:** Floodgate's first room is under the sky, where lights count for a fifth: the lamps
  are drawn pixels, looked at in sun and cave.
- **Twenty-four lights:** a lever gives one more small light for each part it drives, at the
  socket. **The rectangle ceiling:** each state of a wire is painted once to a canvas of its own and
  blitted, which costs no rectangles; only a sweep draws any.
- **Water comes back / deep water stands low:** a shaft with a floor keeps its water for good.
  What the full shaft, riser and island keep out of the stream is measured, and the tanks sized so
  the stream still runs.
- **A level's proof; a play is beats; a sweep leaves the game as found:** new stages, beats and a
  sweep for level three; a lever in the way is thrown each time it is walked into.
- **The recording is told:** `HELD` loses `freeze` and keeps its bit unused; old recordings read.
- **Persisted shapes:** settings, save, recording and panel, each with its old shape in a test.
- **Restart, four states, phone:** the wire is drawn from the lever's part alone, so it follows a
  restart; steady on the title; `tools/phone.mjs` loses a button.
- Not reachable: late sensors, the jet's rules, the down burn, scales, vines, lifts.

## Decisions taken here (say if any is wrong)

- **Lamps are dark until the lever is thrown** (the user, 2026-11-18, from the first cut's pictures,
  over red when off): unlit lamps in their bezels while off, green while on, and the lights along
  the line lit only while on. The bezels are drawn light enough to be found unlit.
- **The route is worked out** (upright, then across, as a pipe's runs are), over the rock's face.
  Corners are given by hand (`wire: { <id>: [{x, y}] }` on the lever's entry) only where a picture
  shows a route reads badly.
- **Floodgate's `mains` lever moves to a pocket no view reaches,** as Pumphouse's is: a lever under
  glass beside the room's first real lever would be read as one to throw.
- **The liquid's density window** (`liquid.look`, `ctx.look`), which only the frost read, is left in
  and named as a follow-up: it costs nothing unasked and is a refactor of its own.

## Performance risk

A wire costs one blit a frame for each run on screen and a few rectangles during a half-second
sweep. Measured by `tools/drawn.mjs` (most rectangles a frame, before and after) and a full sweep of
levels three and five as commit 1254e38 made. No frame budget is held here; the report says whether
a frame still fits at 60 on the GPU. `src/main.js` and `src/game.js` change in part 7, so that part
waits for every check in `npm run land` (26 min).

## How it is built

A worktree and a short branch for each part, cut from `origin/main` (the folder `~/projects/water`
is on `unstick`, someone's unmerged work of 14 November, and is left alone). Each part lands by
`npm run land` green, a merge commit into `main` and a push, as `CLAUDE.md` grants; the full check
runs behind. Built on `sonnet` by the `builder` agent from this file; pictures and the two sketch
sheets come back here to be judged.

Files and interfaces:

- **Wires** (`src/pictures/lever.js`, `src/pictures/place.js`, `src/pictures/index.js` docs):
  - a picture may say `socket(def)`: where a wire to it ends, level pixels. Tank: under its plug.
    Flap: its hinge. Fountain: its nozzle. Pipe: its spout.
  - a picture may say `wiredFrom(def)`: ids it answers beside `from` (pipe: its `pump`);
    `placeOf` adds them to `driven`. New: `place.socket(id)`.
  - the lever's `paint` works out each route with `place.once`, paints the conduit into the tiles'
    art and both states to canvases (`canvasOf`); `front` blits the state, draws the sweep, and
    leaves the lamps out while `view.inking`; `lights` puts one at each socket.
  - `wire: false` on the two `mains` entries. Reuse `seen`, `line`, `canvasOf` (`common.js`), and
    the lift's lit pipe (`src/pictures/lift.js:62-74`) and pipe's `runsOf` (`pipe.js:34-51`) for shape.
  - `tools/kinds/lever.mjs` has no `place` in its view and counts 3x3 rectangles for the ball:
    give it a place, and keep lamps 2x2; `tools/kinds/drawn.js` hands `driven` as an object.
- **Doors:** the rule in `checkLevel` (`src/levels/index.js`), its made-up level in
  `tools/lint/levels.js`; `one.js:92`, `five.js:247-249`; `tools/golden.json` written again, the
  commit saying so.
- **Floodgate** (`src/levels/three.js`, `tools/plays/three.mjs`, `tools/wander/check.mjs`,
  `tools/watch/check.mjs`): no new kind. `lever0` on the bay floor where the plinth stood;
  `feed` gets `pump: 'lever0'` and a rate that takes the whole stream; the trap, slots and left lip
  go; `column` stays for the proof.
  - *Riser* (chosen by the user from a sketch, 2026-11-18: "Lever in the lift's alcove"): the gold
    stair's troughs go. A closed glass riser stands on a slab over the ledge's end, beside the
    corridor's mouth, taller than a held burn, with a two-tile door at its foot, the golden gem at
    its top, a slot a tile high for what runs over, and a two-tile door out of its top into a chute
    that drops to the corridor (too far up to be a way in). A second pipe from the header tank,
    `pump: 'leverG'`, fills it. `leverG` stands at the dead end of the lift's alcove, and its wire
    runs back to the riser's foot: the lights are the clue.
  - *Crossing* (chosen from a sketch the same day: "You fill it yourself"): the hatch floor and its
    pool go; the pit stays too wide to fly. A glass cistern stands in its middle on a plinth, open
    at bank height, dry at first, with a two-tile door at its foot. `lever2`, on the near bank,
    throws a new flap in the roof channel over it: on, the stream fills it, and it keeps what it is
    given; a player lands in it, floats, refuels and flies on. A new `lever3` on the far bank works
    the tipper's flap, which the stream reaches only once `lever2` is thrown back and sends it on:
    so the player crosses, finds the tipper dry, goes back over the full cistern and sends the
    stream on.
  - Until the crossing is built the shallows are a plain floor, so the level is whole at every part.
  - Medals from a clean run of the new play; splits `LEVER`, `SHAFT`, `FORK`, …
- **Freeze removed:** delete `src/{parts,pictures,effects}/frost.js` and `tools/kinds/frost*`; then
  the checklist the reader made, by group: `src/parts/upgrade.js` (`GIFTS.frost`), `src/game.js`
  (`wants.freeze`), `src/panel.js` hints, `src/settings.js` (`CONTROLS`, `KEYS`, `cleanKeys` drops an
  unknown control before it cleans), `src/input.js`, `src/settings-screen.js`, `src/main.js`,
  `src/record.js` (`HELD`), `index.html`, murals `freeze` and `plug*`, `four.js` and `five.js`
  (`assumes`, the frost part), and the tools: `rules`, `lint/levels`, `plays/pilot`, `wander/*`,
  `phone`, `pad`, `settings`, `house`, `panel`, `lens` (its ice scene made of level two's ice),
  `kinds/{upgrade,ice,sockets,mural,scales}`, `watch/{check,dry}`. Docs: `CLAUDE.md`, `README.md`;
  `plans/freeze.md` parked, naming this plan.

Out of scope: Pumphouse's trough; any other level's layout; the liquid's window; `iceField`'s
`fresh`; the sound of anything that stays; installing the guardrails kit.

## Verification

- While building: the part's own checks and `npm run check`.
- Each part: `npm run land` (what `tools/touched.js` asks for the files touched), then
  `node tools/look.mjs` at 960x540 and `--phone --size 844x390`, every picture read.
- Floodgate: `node tools/play.mjs --gpu --speed 1 --level three`, then on the CPU adapter alone;
  `node tools/wander.mjs --level three` on the GPU.
- Each new check seen to fail with its bug put back (a wire drawn for `mains`; a three-tile hatch;
  the lever unwired from the feed; `freeze` left in `CONTROLS`).
- `npm run full` behind the last push, on the CPU adapter with nothing beside it.
- Not verifiable here: whether the lights make a lever clear, and whether the rooms are fun. The
  user plays them. Sound is by ear: the removed sounds are gone, none is changed.

## Parts

- [x] 1. Wire, first cut on Pumphouse's `lever2` and Floodgate's `lever2`: pictures in sun, cave, off, on and mid-sweep, put to the user. Check: the pictures.
- [x] 2. The user chooses the wire's look: bolder, with glow (bezelled lamps every two tiles, a small light every eight or so); dark until thrown. Seen built, 2026-11-18: the unlit lamps and the half-second sweep are fine as they are.
- [x] 3. Wires for every lever, to done. Check: criteria 1 to 4; `npm run land`.
- [x] 4. The door rule, level one's hatch and Pumphouse's curtains. Check: criteria 5 and 6; `npm run land`.
- [x] 5. Floodgate sketched: the riser and the crossing, each two ways, as schematics put to the user.
- [x] 6. The user chooses the riser and the crossing: the lever in the lift's alcove; the cistern they fill themselves.
- [x] 7. Floodgate's first room built. Check: criteria 7 and 8.
- [x] 8. The riser built. Check: criterion 9, the gem's half.
- [x] 9. The crossing built, medals set. Check: criteria 9 and 10; `npm run land`.
- [x] 10. The freeze tool removed. Check: criteria 11 to 13; `npm run land`, every check.
- [x] 11. `CLAUDE.md`, `README.md` and `plans/freeze.md` say what is so; `npm run full` behind the push.

## Found while building

- **The lights did not pass a landing run alone** (2026-11-18, branch `wires`, 32 minutes): 17 of 20
  held. `play:two` passed run again. `kind:frost` failed twice on a busy machine and passed 2 of 2 on
  a quiet one. `play:three` failed at the old gold stair's freeze flight (the pilot out of fuel over
  the middle trough) in 7 runs of 10, and in 4 of 5 with the wire's drawing switched off, against 0
  of 5 on unchanged `main` run in turn. The cause was not found. That beat is gone with the stair, so
  parts 3 and 4 land with Floodgate and the difference is left unexplained.
- **The door rule finds level three's old trough ends** (runs of three), so part 4 cannot land before
  the stair is gone: another reason the three land together.
- **A pumped pipe that is still keeps what comes into its mouth.** Two tanks over two such pipes ran
  dry in fifteen seconds. Each vessel's tank is now shut until its own lever (`from`), a circuit of
  its own. Lint: `VESSEL`, and a stage that works a pit a lever fills must work the lever.
- **A full shaft at rest stood 2 pixels under a cap at the ledge's height,** and a floater was 12 short.
  The way out is now a two-tile hatch at the ledge with one open tile over it: the water stands at that
  tile's sill, fed or not. A shaft shut off part-full leaves a floater short of the hatch; a held jet
  takes them out (fed 3, 5 and 7 seconds and shut: out each time, on the GPU).
- **A cistern of glass cannot be built as it was sketched.** Anything solid in the pit is stood on, a
  tank fills there, and the pit is crossed dry: the proof said so of glass walls, a rock floor and a
  plinth. As built it is hatch all through, four tiles deep, its lower half a tile narrower each side
  so that no run is over two tiles; dry, a player falls through it. Put to the user, since it is a
  container all of whose sides open, which is what the play test spoke against: they kept it
  (2026-11-18).
- **The stuck hunt of level three** (GPU, 16 minutes, 415 places): nothing found in the seven stages
  swept. Five stages with a place of their own were not carried to, and "the cistern full" was swept
  with the cistern dry (the carry does not fill it): the full cistern is held by the play alone.
- **The play's clock runs from 117 to 142 seconds** over five clean runs (117.0, 120.1, 131.1, 132.0,
  141.8): the tipper's throws and the door's wait. Medals are set from 120.1.
- **The landing run of the three together** (2026-11-18, branch `floodgate` at 9555102, 30 min 9 s, a
  quiet machine): 23 of 25 held. `kind:frost` failed once (one press of ten froze 10 cells where 12
  are asked) and passed 2 of 2 run again alone. `kind:ice` failed once on the CPU adapter (the lid
  burned open at 10.25 s and the player never through it, in five dives) and passed 2 of 2 run again
  alone. Neither kind is touched by these parts: both are asked for by the pictures' shared files.
- **The freeze tool's removal** (branch `freeze`). The rule of criterion 11 was written first and listed
  47 files; it failed a second time when `main` was merged in, on two comments the unstick fix had
  brought. The builder's own landing run, sharing the machine with another, ended with three failed:
  `house` (two mistakes in its own new check, put right, then 3 of 3), `kind:ice` (the float after a
  dive: up 0 px, then 2 of 2 alone) and `kind:scales` (90 of 783 thrown out, then 5 and 7 of about 800
  alone). The landing run of the merged branch on a quiet machine, every check, 26 min 2 s: all 24 held.
- **Left in on purpose:** the liquid's density window (`liquid.look`, `ctx.look`, `ctx.window`), which
  nothing reads now; the ice field's `fresh`, which nothing sets (its shape is the proof's speed);
  the reading of a `field` in the stuck hunt. `sluice.hold` takes any name it is given.
- **Not looked at by a person:** the lens's ice scenes, now made of level two's laid ice (one picture
  read: the sheet of the store with the player on it); the crossing flown by hand; the lights in play.
- **Owed, and not this plan's:** the stuck hunt's carry does not fill a cistern, so "the cistern full"
  is swept dry; `tools/touched.js` has no line of its own for `tools/plays/three-rides.mjs` or
  `tools/lint/wiring.js`; Pumphouse's `lever1` line crosses the riser pipe's foot; the scales' and the
  ice's checks on the liquid each failed once in three landing runs of the day and passed alone.
- **The full check behind the push stopped at `house`** (CPU adapter, 2026-11-18): the new check of the
  down button under a thumb failed (`true true false true`), and nothing after it was run. The check
  was at fault, not the game: it wrote the want false between two steps, and a frame with no step in
  it dropped the thumb. It now waits on the game (branch `thumb`: 4 runs of 4, and seen failing with
  the burn taken out of what is wanted). The full check was begun again after that push, every stage run whether or not one before it failed, and all twenty held: 69 minutes, the lens 27 of them, the seven kinds' checks on the liquid 24, level one's play 4. The user then said a full check behind every push is wasteful, and it is now run only when they ask (`CLAUDE.md`, "How a change lands").
