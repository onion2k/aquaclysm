# Eight more bonus levels, B3 to B10, made the new way

State: built 2026-12-02: all eight levels landed, each met the bar and was re-taken alone; U, the last, is the user's (they play them).

## Context

The user (2026-12-02): "Create another 8 bonus levels with increasing complexity and mechanics, using the new way of designing and testing level. They should all be
focused on funneling water to the container at the bottom of the level. Don't design any new mechanics; just build using what's available now."

"The new way" is _Done, here_ item 10 in `CLAUDE.md`: draw and prove; `tools/novice.mjs` until silent, before any pour; pour and read the meter
(`tools/scored.mjs`); the play, the GPU and the CPU adapter once, the stuck hunt; the landing run; the user plays.

## What is available (no new kind, no change to `src/`)

Every bonus level is scored by a `pit` (the jar at the foot) and says `spilled: 'lost'`. In such a level a **pipe and a fountain do not work** (both move water by the
return table, which a lost level does not have), so they are out. What works: tank, valve, lever (shuts a tank part way, keeping what is left), block, bars (gates),
flap, tipper, lift, raft, scales, float, ice (a store melted by the jet's flame, a source of its own), crate, treadle, vine, the dyes (a pit counts every liquid, so a
dye is scenery, not a score), murals, gems, a false wall.

## The eight, one new mechanic each on what came before

Each title is the builder's to change; the ids are fixed. Complexity rises by adding one mechanic, and by the number of things a player must get right.

| | id | the idea | new to the bonus run |
|---|---|---|---|
| B3 | `twinfall` | two tanks, two streams; blocks turn both into one funnel | two sources |
| B4 | `sluicegate` | a lever-driven gate (bars) sends the one stream one of two ways, only one to the jar; a lever, not a valve, so it can be thrown back | bars and a lever |
| B5 | `flapper` | a flap the player swings with a lever sends the fall left or right; one way loses it | flap |
| B6 | `thaw` | the water is a store of ice; the player melts it with the jet's flame where it will run to the funnel | ice as the source |
| B7 | `catapult` | a tipper fills from the stream and throws across a chasm the stream cannot cross; blocks steer what it throws | tipper |
| B8 | `deadweight` | a crate shoved onto a treadle holds a gate open on the stream's way | crate and treadle |
| B9 | `balance` | water in one pan of a pair of scales opens the gate for the rest; too much on the pan and the jar gets less | scales, a trade-off in the score |
| B10 | `waterworks` | the finale: three of the above in one tall level, the score falling with each part left undone | combination |

Every level: 64 by 180 (tall) unless the builder needs wide, `assumes: ['twin']`, at least one block, a golden gem off the way, wall pictures for what a
first-time player cannot see (the existing `show` pictures: block, valve, lever, roof, tipper, crate, treadle, scales, …), medals by share 0.9 / 0.75 / 0.5.

## The bar for each level (the new way, as checks)

1. `node tools/reach.mjs --level <id>` and the lint hold.
2. `node tools/novice.mjs --level <id>` finds nothing, **before the first pour** (or a finding is put to the user as known, never quietly).
3. `node tools/scored.mjs --level <id>`: best ≥ 0.9, nothing set < 0.1, a partial placement 0.15 to 0.85, three pours alike, nothing moves for ten minutes.
4. Its play (`tools/plays/<id>.mjs`, beats, the pilot, real controls) on the GPU and once on the CPU adapter; `node tools/wander.mjs --level <id>`.
5. The landing run (it asks `novice:<id>` of the level by itself), merged, pushed, the live site read.

## One tool change, needed first (part 0, by this session)

`tools/scored.mjs` pours with blocks set and valves opened. A level whose best is also a lever thrown or a crate on a plate cannot be poured so. A play's
`placements` gains an optional `put: { <id>: { field: value } }` for best and for partial, applied by the tool before the valves are opened (the same shape as a
stage's `put` in the proof). And a level with no partial that a block makes is not asked for one. Checked on Downpour and Cascade (unchanged readings) and on a
made-up level with a lever.

## How it is built

- **Part 0** (this session): the `put` in `tools/scored.mjs`; `plans/bonus2.md` with this plan, the boxes, and the clock.
- **Parts B3 to B10** by `builder` agents (Sonnet, per the house rules), **two at a time**, each in its own worktree on its own branch, each given its row above,
  the bar, and Cascade/Downpour and their plays as models. Two at once share the GPU: a builder's numbers are re-taken by me alone before they are believed
  (`tools/scored.mjs` and the play, on a quiet GPU), and no landing run runs beside them.
- **Each pair** is merged by me onto a branch, conflicts in `src/levels/bonus.js`, `TALL_LEVELS` and `tools/water/check.mjs` resolved, judged, landed, pushed.
  Four landings in all. A level that cannot meet the bar in three hours is said, with what was found, and not landed; the next goes on.
- The clock of each level (first tile to bar met) is kept in the plan, beside Cascade's 13 minutes and Downpour's 39 to 48.

## Edge cases

The title's bonus grid has six to a page: ten bonus levels make two pages, turned by its arrows (`tools/house.mjs` already holds the arrows for the main run; its
bonus checks will be run on ten). Each is shut until the one before it is cleared. The release ships the new files unasked. Save: `SAVE.levels` is 32 and there
will be 27 levels in all (17 + 10): under it, and checked. Nothing in `src/` but the levels and `bonus.js` changes.

## Not built

A new kind or a change to any kind; a pipe or a fountain in a bonus level; a score by liquid; the levels played by a person (the user's, part U).

## Parts

- [x] **0.** `placements.put` in `tools/scored.mjs`; this file.
- [x] **B3** `twinfall`  - [x] **B4** `sluicegate`  (landing 1)
- [x] **B5** `flapper`  - [x] **B6** `thaw`  (landing 2)
- [x] **B7** `catapult`  - [x] **B8** `deadweight`  (landing 3; the title's bonus grid passes six levels here: `tools/house.mjs` is held to two pages)
- [x] **B9** `balance`  - [x] **B10** `waterworks`  (landing 4)
- [ ] **U.** The user's: play them.

## The clock

| part | began | ended | what |
|---|---|---|---|
| 0 | 09:41 | 09:47 | the `put`, Downpour judged again |
| B3 | 09:47 | 10:28 | Twinfall, by a builder: first tile to the pours' bar about 12 minutes; re-taken alone: best 1.000 x3, none 0.040 to 0.060, partial 0.403 x3, play held; the tool silent |
| B4 | 09:47 | 10:39 | Sluicegate, by a builder beside B3: about 5 minutes to the pours' bar, the first level to use `placements.put` (the lever thrown off: best 1.000; left on, 0.48); re-taken alone: best 1.000 x3, none 0.000, partial 0.484 to 0.487 |
| L1 | 10:53 | 11:15 | both levels re-taken alone on the GPU, then the landing run: 10 checks, 21 min 32 s, all held |
| B5 | 11:15 | 12:13 | Flapper, by a builder: a flap swung by a lever forks the fall; poured right the first time (11:22); the stuck hunt found a lid in the right mouth, mended with a hatch; re-taken alone: best 0.978 to 0.985, none 0.000, one block short 0.675 |
| B6 | 11:15 | 12:49 | Thaw, by a builder beside B5: three stores of ice over a bowl whose floor a valve opens; the design changed three times (a store four wide is too wide for one flame, a lump through a roof of blocks loses most of itself) before it held at 12:31; `placements.melt` and `settle` added to `tools/scored.mjs` (Sluicegate re-read the same after it: 1.000, 0.000, 0.487); re-taken alone: best 1.000, none 0.006, partial 0.314 |
| L2 | 13:05 | 13:28 | the landing run: 10 checks, 22 min 24 s, all held |
| B7 | 13:28 | 14:59 | Catapult, by a builder: a tipper throws across a chasm; the tank empties in ten seconds even through a mouth one tile wide, so the tipper throws three times and 150 to 160 particles stay in its bucket under its need; a clean catch is 500 to 575, and the jar is sized to 384 so the slow machine reads 1.0 too; re-taken alone: best 1.000, none 0.000, the landing's gap short 0.42 to 0.47 |
| B8 | 13:28 | 14:38 | Deadweight, by a builder beside B7: a crate on a plate holds a gate open; first drawn all or nothing (a shut gate keeps its water), sent back, and redrawn so the stream runs past the third gap; a crate put on late costs nothing; re-taken alone: best 0.983, none 0.000, one block short 0.722 |
| — | 15:00 | 15:10 | `tools/house.mjs` held to a bonus section of more than a page, run with eight |
| L3 | 15:13 | 15:35 | the landing run: 10 checks, 22 min 1 s, all held |
| B9 | 15:36 | 16:42 | Balance, by a builder: scales whose needle opens the gate; the pan proved a fixed cost (about a third of the tank through any open gap), so the score is graded by two leak gaps; the builder poured before running the first-time player's tool, which was silent then and on the final drawing; re-taken alone: best 0.939 to 0.982, none 0.000, partial 0.684 to 0.736 |
| B10 | 15:36 | 18:00 | Waterworks, by a builder beside B9: first drawn as Deadweight with a lever gate (met the bar at 15:53, harder by count only) and sent back; then Catapult's tipper as a fourth junction, which hid everything before it until the lever's gate was six tiles wide; jar 256, from the least catch seen; re-taken alone: best 1.000, none 0.000, the lever left on 0.36 to 0.54 |
| L4 | 18:15 | 18:38 | the landing run: 10 checks, 22 min 49 s, all held |

