# Fifteen and sixteen: two wide levels, big, with everything in them

State: built. W, L15 and L16 are done: Junction landed on 2026-11-24 after going back to its builder twice (its creeping cold wing accepted by the user and written under _What is not held_ in `CLAUDE.md`), and Reservoir the same day after one return (three block groups, not six; two rooms drawn fresh; its golden gem's door measured always open, which its header says).

Agreed by the user in plan mode on 2026-11-24, drawn up that day from `main` at `6c051bb` on `opus` (Opus 5.5), as the house rule asks.
The user asked for the plan ("I think we should plan two more levels, 14 and 15 next. These should be big, with lots to do"); fourteen
levels were already built, so they were asked which two and chose two new levels in slots fifteen and sixteen, wide, with Sluice later.

## Context

Fourteen levels are on `main` (`6c051bb`). The user asked on 2026-11-24 for two more, "big, with lots to do", since the kit now has a
great many mechanics. Asked the same day, they chose:

- **Two new levels in slots fifteen and sixteen; Sluice (the finale `plans/eleven-to-fifteen.md` drew as L15) waits for another time.**
- **Wide: 180 by 64,** the shape of levels one to five, which no level since five has had. (They once asked for levels "a lot more
  vertical" after the first five, which became the tall form; this is their choice now, for these two.)

What the kit has, read from `main`: 29 kinds, three gifts, and these budgets a level must fit (`src/levels/index.js`, `BUDGET`):
11,520 tiles, 20,000 particles (level one's 18,890 is the most laid), 16 sources (15 nameable in a drain), 32 sensors of which the
player has 3, 6 blocks at most, 24 lights a frame chosen from any number of lamps, 995 rectangles a frame. Six kinds have been used
by only one or two levels and are what "lots to do" can draw on most: the crate and the treadle (thirteen), the float (twelve), the
raft and the tipper (one, three, fourteen), the vine (nine, ten).

Decided by me, each written so it can be said no to:

- **No new kind and no new gift.** The user's reason for asking is the kit as it is; both levels combine it. Anything a level needs
  that the kit cannot do is a finding put to the user, not built.
- **Both assume the twin burner, the magnet and the ember,** as twelve to fourteen do.
- **"Big" is denser, not larger:** the tile budget is the same as a tall level's, so a wide level is about three screens across and
  two down where a tall one is one across and five down. Big here is three tiers of rooms, 9 to 11 rooms a level where eight to
  fourteen have five, 22 or more gems with one golden, two secrets (the golden gem behind a false wall, and a second hidden room of
  plain gems), four sprouts, and a route for the quick that the proof does not need. A play is expected to win in 6 to 9 minutes,
  where eight to fourteen win in 3 to 5.
- **The two differ in shape:** fifteen is a hub whose three wings may be done in any order; sixteen is one long journey west to
  east with one body of water carried the whole way.
- **The names** Junction and Reservoir stand until the user gives others.

## Parts, in the order they are built

- [x] W. The plan written into the repo, and Sluice moved aside (no builder: the session that plans)
- [x] L15. Junction: a hub, three wings in any order
- [x] L16. Reservoir: one water, carried east

L15 and L16 are built side by side, each by a `builder` on Sonnet in its own worktree (the house rules: built on `sonnet`, a session
cannot change its own model, so the user picks it or the `builder` agent is used). Each lands on its own when its `npm run land` is
green, merged up to date with `main`; the second to land takes the first's line in `LEVELS` in its merge.

### W. Written down

- `plans/fifteen-sixteen.md`: this plan, in the repo, in the shape of `plans/eleven-to-fifteen.md`.
- `plans/eleven-to-fifteen.md`: its State line says L15, Sluice, is parked by the user's choice of 2026-11-24 and will take a later
  slot; nothing else in it changes.
- `CLAUDE.md`'s "What is not held" is not touched until a level lands.

### What holds for both levels

As `plans/eleven-to-fifteen.md` "What holds for all five levels" says, and in short:

- Never stuck, nothing hurts; a thing is shown before it is asked for, and taught on the wall (a `mural`), never in words.
- `stages` the proof works (`tools/reach.mjs`), with asides; `splits` (16 at most) and `medals` from the builder's runs (gold a little
  under the least of three plays at `--speed 4`, silver half as long again, bronze twice).
- A `block` part with its `plan` in groups; 22 or more gems, one golden; four sprouts.
- Proved by `checkLevel` (the lint), the proof, and its play (`tools/plays/<id>.mjs`, beats flown by the pilot alone) three times at
  `--speed 4` and once at `--speed 1`, on the GPU.
- **Each wing or room held for 180 seconds with one thing short** (`<ID>_HOLD=180`), and, learnt from twelve on 2026-11-22: **each
  room's water counted, every particle placed by its source, after the room has run for five minutes with one thing short.** A room
  whose tank's water leaves it (down a hole in its floor, over a sill, into another room's vessel) is mended before it lands.
- The stuck hunt (`tools/wander.mjs`) along the play, its table read; every room looked at with `tools/look.mjs` at 960x540 and with
  `--phone --size 844x390`; the GPU's frame time in the busiest room; `npm run land` green.
- What the kit is found to need, found on the liquid, becomes a `lint` with a made-up level in `tools/lint/`; each level's header says
  what building it found, with numbers; `CLAUDE.md` gets an entry only for what the next builder must know.
- Wide-level specifics: `sky` boxes where the sun is (one to eight); `camera.reset(size)` and the ghost already carry 180 by 64 (one to
  five), and nothing of that is changed.

### L15. Junction: a hub, three wings in any order

`src/levels/fifteen.js`, `tools/plays/fifteen.mjs`. The start is in the middle third, on the floor of a pump hall two tiers tall. The
exit is up the hall's east side behind **three gates in a row** across its passage, each a `bars` wired `from` the last part of one
wing, so the hall shows from the first second what is asked: three things, any order. A wing's machinery is wholly in the wing and
nothing in one wing can undo another's. Four blocks.

1. **The hall** (met alone): a tank behind a valve pours onto a wheel that lifts a lift to the hall's upper gallery, from which the three
   wings are entered; the gallery's wall shows the three gates and what opens each.
2. **The cold wing, west** (ice, the ember, the dyes), three rooms: a store of frozen yellow cut from a floor with the ember; a store of
   water burnt over a wheel that wants green; the two brought together through a roofed run and a block in a gap, so the green winds
   the wheel that holds the first gate open.
3. **The weighing wing, east** (crate, treadle, scales), three rooms: a crate floated over a sill onto a treadle that holds a board
   open; a slab of ice in a pan weighed against water, the needle a door; the crate's board lets the water reach the far pan, whose
   needle is the second gate.
4. **The cistern, under the hall** (float, tide, raft), two rooms: a lock filled to a float's line and floated up; then a tide in a
   wide cistern lifting a raft step by step to a lever on a ledge, which is the third gate.
5. **Secrets:** the golden gem behind a false wall off the cold wing's high corridor; a second hidden room of plain gems reached by
   a vine grown from the cistern's overflow, the route for the quick back to the hall's gallery.

Measured first, in `openLab`, before a room is drawn:

- **Any order is proved, not assumed.** Stages: `start`; then each wing as a stage whose `worked` is that wing alone (proved from the
  start with the other two untouched); then all three. A wing that the proof finds reachable only after another wing is redrawn.
  The play's beats take the wings in one order; the stuck hunt is run along that play and along a second play that takes them in
  the reverse order (`--level fifteen` with a second script, `tools/plays/fifteen-reverse.mjs`, if `tools/beats.js` allows a level
  two scripts; if not, that is said and the reverse is proved by the proof alone).
- **The budget split three ways:** each wing's sources, sensors and particles counted against 16, 29 and 20,000 before drawing,
  with the cold wing's ice (32 particles a wet tile) and the cistern's tide the dearest.
- **Three gates in a row** read as three locks at both picture sizes, with their wires (`place.driven`) to their wings legible.

### L16. Reservoir: one water, carried east

`src/levels/sixteen.js`, `tools/plays/sixteen.mjs`. The start is at the far west, under the one great tank of the level, the exit at
the far east, high up. The tank's water is let into the first basin and is the water of every room after it: the player opens the
way for it basin to basin across the width, and in each basin it does one job before it is let on. Six blocks.

1. **The first basin** (met alone): the tank opened by a valve; the basin fills, a raft rises to a ledge.
2. **The sluice:** a board in the basin's east wall, held open by a crate on a treadle; the water runs a culvert to the second basin,
   turning a wheel on its way that opens the next room's hatch.
3. **The ladder:** the second basin's water feeds a vine's foot through a block gap; the vine is the way up to the tier where the
   third basin is filled by a pipe pumped by that wheel.
4. **The scales:** the third basin is one pan of a pair, a slab of ice the other; burnt, the pans tip and the needle opens a door down
   to the fourth basin.
5. **The mixing pool:** a small yellow tank joins the carried water in the fourth basin and turns it green; a wheel that wants green
   on the way out of it winds the door to the tide.
6. **The tide:** the last basin is a lock that a float drains when full, through a floor of bars, onto a fountain that carries the
   player to the exit ledge.
7. **Secrets:** the golden gem behind a false wall under the second basin, reached only while it is drained; a hidden room of plain
   gems over the third basin, reached by riding a pan up.

Measured first, in `openLab`, before a room is drawn:

- **Carrying one body.** A body of about 5,000 particles let through a two-tile gate across a floor of 30 tiles into the next basin:
  how long it takes, how much stays behind as film, whether it stands level, and whether a raft or crate in it does what its room
  asks. If the carried water loses more than a tenth basin to basin, every basin gets a small tank of its own and that is said as a
  departure from the plan.
- **Where carried water must not go home:** a drain returns a particle to its own tank at the far west, which empties the basins
  ahead. Drains on the route are placed only where the water is meant to be lost, and the room-by-room count after five minutes
  (above) is the check. If `lint`'s "water that would lie still and never come back" refuses a basin with no drain, that is put to
  the user with numbers before any rule is loosened.
- **The particle sum:** the great tank sized to fill the largest basin and the film all along the route, under 20,000 with the yellow.

Out of scope for both: a new kind or gift, a change to any level one to fourteen, Sluice, an ending screen, the CPU adapter and the
full check (until the user asks), the look and sound beyond giving new things theirs.

## Files

- New: `src/levels/fifteen.js`, `src/levels/sixteen.js`, `tools/plays/fifteen.mjs`, `tools/plays/sixteen.mjs`, any `tools/lint/*.js`
  a finding asks for, `plans/fifteen-sixteen.md`.
- Changed: `src/levels/index.js` (import and `LEVELS`), `plans/eleven-to-fifteen.md` (its State line), `CLAUDE.md` (an Edge cases
  entry per level, as eight to fourteen have), `tools/house.mjs` only if its wording of the level count is wrong once there are sixteen.
- Reused, not changed: `sheet`, `tank`, `drain` (`src/levels/grid.js`), `checkLevel`/`lintLevel`, `openLab` and `censusAt`
  (`tools/kinds/lab.js`), `pilotFor` (`tools/plays/pilot.js`), `tools/reach.mjs`, `tools/wander.mjs`, `tools/look.mjs`.

## What will not be known when this is built

- Whether either is fun, whether a hub's free order is felt as freedom, whether nine minutes is too long: only a person playing can say.
- Anything moving, any phone, the CPU adapter. The medals are a script's.

## Verification, end to end

After both land: `npm run land` green on `main`; `node tools/play.mjs --gpu --level fifteen` and `--level sixteen`, three times at
`--speed 4` and once at `--speed 1`; `node tools/reach.mjs --level fifteen` (and sixteen) with every stage held, fifteen's wings each
from the start; each room's five-minute water count said; the title shows sixteen levels over three pages, fifteen shut until
fourteen is cleared; a best run of each replays its ghost across the full width; the live site read after each deploy
(`node tools/offline/dry.mjs --at https://aqua.ooer.com/`).
