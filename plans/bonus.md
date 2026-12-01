# Bonus Levels, and a first one: a tankful of water to a funnel

State: built: parts 0, A, B and C done on 2026-12-01; D, the last, is the user's (they play it).

Agreed by the user on 2026-12-01 in plan mode. The clock of each part is kept at the foot, since the level is also an experiment in what the hardening taught.

## Context

The user asked what the hardening taught that would make new levels faster, and then for an
experiment to prove it: a **Bonus Levels** button on the title, and one new level that pays
homage to Cataclysm (the 1991 game this one is inspired by), where the goal is to get as much
water as possible into a funnel at the bottom. "Keep it quite simple for a first try."

It is two things: a small feature of the front of house (a second list of levels, and a score
that is not a clock), and a level built the way the hardening says to, with each step timed.
An homage in this game's own kit and look: no name, level or picture is taken from Cataclysm.

**The user chose (2026-12-01):** one tankful, what misses is lost, the player leaves by a door
when they choose and the score is the share of the tank in the vessel; the button is open from
the start; three gaps and three blocks, no twist.

## Where it stands now

- Earlier levels took their builders 68 minutes (four), 2.7 to 4.3 hours (two, three) and 3 h
  55 min (five) (`plans/faster-levels.md`). Nothing is promised of this one; the figure the
  experiment gives is the wall-clock time of each part below, said in the report.
- The title has one flat list, `LEVELS`, and everything in `src/main.js` and `src/shell.js` is
  keyed by a level's place in it. A run ends only at an `exit`; "better" is only "quicker"
  (`saveRun`, `src/save.js`); spilled water always comes back unless the page says `?noreturn`.
- No new kind is needed: a `pit` counts what is in a box as a share of what the box holds
  (`src/parts/pit.js`, one sensor, a depth staff for a picture), a `block` of three plugs gaps,
  a `valve` opens a `tank`, an `exit` ends the run.

## What is built

**The section.** `LEVELS` stays the main run of seventeen, untouched in meaning. A new
`src/levels/bonus.js` exports `BONUS = [cascade]`; `src/levels/index.js` exports it and
`EVERY = [...LEVELS, ...BONUS]`, and `levelById` and `sizeOfLevel` look in `EVERY` (so
`?level=cascade`, ghosts and the tools work). The title draws one more button, top right:
`BONUS` on the main grid, `LEVELS` on the bonus grid. The same grid (`drawLevels`, six to a
page) shows the section's list, numbered `B1`…; each section keeps its own chosen level and
its own "open after the one before" (`progress`), so nothing in the main run opens or shuts
a bonus level and NEXT on Sluice is as it was. Keys and pad reach the button with Up from the
grid's top row and press it with Enter / A (no new key is kept from the controls); a thumb
taps it.

**The score.** A built level may say `score: { part: '<id>', medals: [{ name, score }] }` and
`spilled: 'lost'`. The score is that part's `out`, 0 to 1 (the game, the parts and the proof
never read `score`). `src/main.js` hands the liquid no table of inlets for such a level (the
`?noreturn` path, per level), shows `WATER 62%` among the readouts in play, and at the exit
keeps `score` in the run. `saveRun` keeps the run with the higher score (a tie, the quicker);
a level's best gains `score` (a number 0 to 1, or null; a record without one reads as it always
did, `v` stays 2). The cleared panel shows the score, its medal and the best.

**The level, `cascade` ("Cascade"), 64 by 180.** A terrace in the sun with the tank and the
start; three junctions down a zig-zag, each the kit's proven gutter (a shaft onto a slab with
a gap over a waste drain, a tunnel to the next shaft), each gap grated over so a body flown up
into it stops where the block belongs; at the bottom a funnel of stepped rock over a glass
vessel (the `pit`, sized so that the tankful reads 1.0), the valve that opens the tank far
above, and the exit. A stair shaft beside the junctions, a wall picture for the block and the
valve, one golden gem off the way (the `aside` stage `tools/wander/check.mjs` asks of every
level), `assumes: ['twin']`.

## Acceptance criteria

1. The title shows a `BONUS` button; pressing it (click, tap, Up+Enter, d-pad up + A) shows
   the bonus grid with Cascade open and a `LEVELS` button back. Main-run locks, numbering,
   NEXT, the ending's "17" figures are unchanged.
2. `?level=cascade` opens the title on the bonus grid; MENU from Cascade returns there.
3. In Cascade, with three blocks set and the valve opened, the vessel reads 0.85 or more
   (the bar is set from the first measured pour); with any one block left out it reads under
   0.1; the HUD's `WATER n%` follows the vessel within a step of its reading.
4. Water that reaches a drain in Cascade never comes back (a census counts it gone, none
   waiting), and in every other level it comes back as before.
5. Leaving by the exit saves `score`; a later run with a lower score changes nothing; a
   higher one replaces it; a record with a rubbish `score` reads as none.
6. The cleared panel shows the score and a medal by score; the title's bonus button shows the
   best score where a main level shows its clock.
7. Every existing check holds, and the proof, lint and the wander's Node check take Cascade in.

## Edge cases (the project's list)

- **Size:** tall; `tools/rules.mjs`'s list of tall levels gains `cascade`.
- **Water comes back:** not here. The pit counts living particles in its box, so a count is
  right with a flow that ends. Restart lays the tank again (the `?noreturn` path already does).
- **Five states, two clocks:** the button is the title's alone; nothing new while paused, behind
  the curtain or cleared but the score line. **Phone:** the button is 48 CSS px, in the safe
  area, over nothing (`tools/phone.mjs`). **Controls:** no new control, no new kept key.
- **A state told by shape:** the button focused and not is a pair in `PAIRS`.
- **Save read back as if anyone wrote it:** `score` cleaned; `SAVE.levels` (32) not neared.
- **Recording:** the run still ends `win`; the score is not in a recording (said, not built).
- **The release:** `src/levels/bonus.js` and `cascade.js` are under `src/`, so they ship.
- **`?dry`:** sensors read nought, the score is 0. **Proof:** stages with the exit and valve
  as goals. **Hidden light, lens, sound, ending, gifts, ice, pipes:** not reachable.

## Performance risk

None expected: no new part, pass or texture; one more button and one readout. Cascade lays
under 4,000 particles of 20,000. Measured: the play on the GPU at speed 4 holds its frame, and
what the quick check gains (one more level's proof) is said in seconds.

## Parts, in order, each with its check and its clock (start and end noted in `plans/bonus.md`)

- [x] **0. The plan in the repo** (`plans/bonus.md`, `State:` line, these boxes), on a branch
  `bonus`; and a skeleton `src/levels/cascade.js` (tank, valve, vessel, exit, stages) that the
  proof passes as a made-up level, so both parts below can start.
- [x] **A. The section and the score** — the `builder` agent (Sonnet) in a worktree cut from
  `bonus`; it does not touch `cascade.js` or its play. Checks first, seen failing:
  `tools/house.mjs` (shell: sections, focus, the button's targets; in the page: bonus grid,
  `?level=cascade`, MENU; save: the score rule; cleared panel), `tools/phone.mjs` (the
  button's size and place), `tools/pad.mjs` (d-pad up, A), `tools/shapes.mjs` (the pair),
  `tools/rules.mjs` (the game never reads `score`; size), and `EVERY` wherever a tool means
  "any level that can be played": `tools/levels.mjs`, `lint.mjs`, `rules.mjs`, `play.mjs`,
  `water.mjs`, `water/check.mjs`, `wander/check.mjs`, `watch/check.mjs`, `watch/read.js`,
  `land.mjs`, `touched.js`, `kinds/lever.mjs`. Files: `src/levels/index.js`, `bonus.js`,
  `src/shell.js`, `src/hud.js`, `src/main.js`, `src/save.js`. Test API: `sluice.section`,
  `sluice.score`, `sluice.title.section`.
- [x] **B. The level, by this session, timed step by step** (the experiment):
  1. boxes first: `rooms` in `tools/plays/cascade.mjs` for the tank, each shaft, tunnel and
     waste, the funnel and the vessel;
  2. first pour in a lab (`openLab` with the level's file), every particle placed at 5, 15,
     30 and 60 s: where the tankful goes with three plugs, and with each one out;
  3. the vessel sized from that count so a clean pour reads 1.0; shapes that lose water tried
     by the minute from a kept state, each trial's tiles written in the level's header;
  4. the play: a beat a stage, the pilot, blocks set by flying up to the grate; checks for
     criteria 3 and 4, seen failing with a block left out and with `spilled` taken off;
  5. medals by score from what five plays read; `node tools/water.mjs --level cascade` for
     ten minutes after the pour (nothing moves); `node tools/wander.mjs --level cascade`.
- [x] **C. Together:** merge A into `bonus`, `npm run land` (the GPU), Cascade once on the CPU
  adapter, pictures of the title, the bonus grid, the level and the cleared panel at 960 by
  540 and `--phone --size 844x390`; `CLAUDE.md` (the persisted shape, the test API, the title,
  a level's `score` and `spilled`, what is not held); merge to `main`, push, read the live
  site (`node tools/offline/dry.mjs --at https://aqua.ooer.com/`).
- [ ] **D. The user's:** play it. Whether it is fun, whether three gaps is too plain, and
  whether the homage reads are theirs to say.

## Not built, and said

A clock or pressure bar, more than one bonus level, a score in the recording or the watch
report, a new kind, and the trace script as a kept tool (the water count with boxes does this
level's measuring). The experiment's result is one level's times: it shows what this build
cost, not what every level will.

## The clock

| part | began | ended | what |
|---|---|---|---|
| 0 | 10:19 | 10:22 | the plan here, the registry's `BONUS` and `EVERY`, a first Cascade the proof takes |
| B1 | 10:22 | 10:23 | the boxes (`rooms`), and the first pour counted: 3,430 of 3,744 in the vessel with three blocks, on the level as first drawn |
| B2 | 10:23 | 10:24 | each block out in turn and none: the vessel 0.000 every time; three pictures looked at |
| B3 | 10:24 | 10:25 | the vessel sized to the jar's lower eight rows; three pours read 1.000; the gems moved off the wall picture |
| B4 | 10:25 | 10:29 | the play written and run: three of its flights mended, then three plays alike (won at 47.9 s); the lost-water checks seen to fail with the water coming back |
| B5 | 10:29 | 10:32 | ten minutes counted after a pour: nothing moves from 30 s on |
| A | 10:22 | 11:07 | the builder's, in a worktree beside B: the section, the score, the save, the tools' `EVERY`, their checks (about ten of the 45 minutes the quick check) |
| C | 11:08 | 12:24 | A merged into `bonus`; the play through the real page (25 checks of 25, won at 47.8 s); the hunt, the kept count, a play on the CPU adapter, the words (to 11:13); then the landing run, 70 min 56 s, all 44 of its checks held, Cascade's play among them (24 s) |

**What the clock says.** The level, from its first tile to a counted and played level, took thirteen minutes of this session's wall clock (10:19 to 10:32), three of them a
ten-minute count; the section and the score took the builder 45. Levels two to five took their builders 68 minutes to four hours (`plans/faster-levels.md`). It is one level, and a
plain one: three copies of a gutter that levels six and eleven had measured, no new kind, no shape that had to be tried twice, and a score that is all or nothing. So it shows what
the method costs when nothing surprises: the boxes before the first pour, each thing short poured at once, the vessel sized from a count and the play run from a lab page were each
a minute or two. It does not show what a level with a new mechanism costs, where the hours have always gone.

