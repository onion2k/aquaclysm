# Downpour, built twice: does counting the water make a level faster?

State: built 2026-12-01: both arms built it, the referee passed both, and the control was the quicker (39 minutes to 48), which is against the claim; the method arm's level landed (part L), the user then had the control's put in its place with pictures on its wall (part S), and then a stable place to set the blocks from (part P); U, the last, is the user's (they play it).

Agreed by the user on 2026-12-01 in plan mode. It follows `plans/bonus.md`, whose first bonus level, Cascade, was built in thirteen minutes and proved little: nothing in it
surprised, and there was no second build to hold it against. The user asked for a fair test: another bonus level on a mechanism the kit has not measured, the clock kept the same
way. **The user chose:** the mechanism is deflecting a falling stream with blocks set in open air, and the experiment has a control, the same brief built by an agent that may only
play and look and never count particles. **And accepted with the plan:** both builds are done by `builder` agents on the same model, from the same words, so that the model is not
a difference between them; this session writes the brief, referees both and lands one.

## Where it stands now

- What is measured of a block in a stream is one figure: a block standing on a platform under a tank's whole stream changed two basins from 186 and 44 to 132 and 152 ("turned part
  of it and not all", `CLAUDE.md`, the block). Nothing on a block in open air, on where the split goes with its place, on blocks side by side, or on how far a stream leaves a
  block's edge. How a long fall spreads, and how much misses a funnel of a given width, is not measured either.
- In a level whose spilled water is lost, a pipe and a fountain do not work: both move water by the means that brings it back to a tank, which such a level turns off
  (`src/liquid.js`, `retire`: with no table of inlets a particle that reaches a drain, a pipe's mouth among them, is gone). A block, a tank, a `pit`, a valve and an exit do.
- Earlier builders took 68 minutes to 3.9 hours a level (`plans/faster-levels.md`). Cascade took thirteen minutes with nothing new in it.

## The brief

One text, given to both arms word for word, written before either starts.

> **Downpour** (`src/levels/downpour.js`, id `downpour`, name `Downpour`, 64 by 180, the second entry of `BONUS` in `src/levels/bonus.js`), in the kit's own parts, no new kind,
> and nothing taken from Cataclysm (no name, level or picture of it).
>
> - A tank on a terrace in the sun pours one tankful down an open cavern. A glass jar under a funnel stands at the foot, **off to one side of the fall**. `spilled: 'lost'`; the
>   score is the jar's `pit` (`score: { part: 'vessel', medals }`, `medals: []`), as Cascade has it (`src/levels/cascade.js`, the model for all of this).
> - The player has 3 to 6 blocks (yours to set) and sets them **in mid-air, dry, before the pour**: the valve that opens the tank is at the foot with the exit. Fixed rock (a
>   wall, an outcrop, perches to hover from) is allowed, as little as makes it work. `assumes: ['twin']`.
> - Its play is `tools/plays/downpour.mjs`, in beats, flown by the pilot (`tools/plays/cascade.mjs` is the model). It also says
>   `export const placements = { best: [[tx, ty], …], partial: [[tx, ty], …] }`, each place the top-left tile of a block as the block's `plan` says one: `best` is the placement the
>   level is built for and is the first group of the block's `plan`; `partial` is one a player might well make (a block fewer, or one a block's width off).
> - What the level must do:
>   1. with `best` set and the valve opened the vessel reads 0.9 or more, and the play sets `best` with the real controls, opens the valve and leaves by the exit with
>      `sluice.run.score` 0.9 or more;
>   2. with no block set the vessel reads under 0.1;
>   3. the score is gradual: with `partial` set it reads between 0.15 and 0.85;
>   4. nothing waits to come back, and the tank is not filled again;
>   5. the proof (`node tools/reach.mjs`), the lint (`checkLevel`) and `npm run check` hold with the level in `BONUS` (`TALL_LEVELS` in `tools/rules.mjs` gains its id); it has
>      a golden gem off the way with its `aside` stage, as every level has; and the play says `rooms`, boxes in tiles, as Cascade's does (the water check holds them to the level).
> - Its file's header says what building it found, as every level's does.

## The two arms

Both are a `builder` agent in a worktree of its own, on a branch cut from the commit that holds this file, on the GPU at speed 4, with every tool of the repo that is not named
below (kept states, `--from`, `tools/look.mjs`, a lab page by `openLab`, the pilot). Each keeps a log, stops at three hours by `date` whether done or not, commits to its branch
and pushes nothing.

- **Arm M, the method.** The boxes (`rooms`) are written before the first pour; every pour is counted, every particle placed (`censusAt` in `tools/kinds/lab.js`, `count` and
  `table` in `tools/water/count.js`, `tools/water.mjs`); each thing short (no block, a block fewer, a block a width off) is poured at once; the vessel is sized from a count; a
  shape that fails is traced by where its particles go and tried again by the minute, from a kept state where one helps.
- **Arm C, the control.** It may play, look at pictures, and read the score as a player sees it (`sluice.score`, the vessel's `out`). It may **not** call `census` or `censusAt`,
  `tools/water.mjs`, `tools/water/count.js`, `sluice.particles`, `sluice.water()`, or `sluice.kept.take()` for its particles, nor write anything that says where particles are.
  Its report lists every command it ran, and its scripts are searched for those names.

They run one after the other (there is one GPU), M first. Before C starts, M's branch is saved as a patch outside the repo and its branch and worktree are removed.

**The log**, in the arm's worktree at `tmp/downpour/log.md` and given whole in its report: `date` at the start, at the first pour, when 1 to 3 first held, when the play first
passed, and at the end; how many pours and how many plays were run; and for each surprise (the water not doing what was drawn): what was drawn, what the water did, what first
showed it (a count, a play's check, a picture), the minutes from seeing it to knowing its cause, and the shapes tried.

## What is recorded, and what would count

Said before either result is known.

- For each arm: the harness's own duration and tool calls, the log above, and **the referee's verdict**, this session's, by one script used unchanged for both and outside both
  clocks: 1 to 4 poured by the tool three times each (the blocks set and the valve opened by the tool, the vessel read 40 s on), every particle counted from 30 s to ten minutes
  after a pour of `best`, the arm's play five times at speed 4 and once at speed 1, the proof and the quick check.
- **For the claim** (counting makes a level faster): M reaches a level the referee passes in clearly less time than C, under two thirds of it; or C fails the referee or the
  three hours where M does not; and M's surprises were found by counts.
- **Against it:** the two times are within a third of each other, or C is the quicker, or M's mends came from plays and pictures anyway.
- **Either way it is one run an arm.** Two builders given the same words differ by more than a little, so a small difference says nothing. Not controlled: what else the machine
  was doing at the two times of day.

## Parts

- [x] **0. The brief in the repo:** this file on a branch `downpour`, nothing of the level; committed before either arm starts.
- [x] **M. The method arm** builds to the brief. Check: its own claim against 1 to 5, and its log.
- [x] **R1. The referee, of M:** the script (`tmp/referee/referee.mjs`, scratch) is seen to pass Cascade's own placement and to fail it with a gap left open before it judges
  anything; then M is judged, saved as a patch, and removed.
- [x] **C. The control arm** builds to the brief. Check: as M's, and its commands free of counting.
- [x] **R2. The referee, of C,** the same script.
- [x] **L. One is landed:** M's if the referee passes it, else C's, else neither, and that is said. The one that lands is hunted (`node tools/wander.mjs --level downpour`),
  played once on the CPU adapter and looked at (960 by 540, and a phone's 844 by 390); `CLAUDE.md` gains the level, the mechanism's figures and what is not held;
  `npm run land`, merge to `main`, push, the live site read. Both logs and the verdict are written here.
- [x] **S. The swap** (added 2026-12-01, the user's): the control arm's level in place of the method arm's, a landing and three wall pictures so that a first-time player is shown where the water goes; the referee again, the hunt, the CPU adapter, the landing run.
- [x] **P. A stable place** (added 2026-12-01, the user's): the blocks are set by a hop from a door in the rock beside them, and a stair goes back up to it; the referee again, the play with a beat for the stairs, the hunt, the CPU adapter, the landing run.
- [ ] **U. The user's:** play it.

## Not built

A second run of each arm, which would say how much two builders differ and would double the cost; a build by this session; any change to the kit. If neither arm makes the
mechanism work in its three hours, that is the result, and what was found of the mechanism is written down all the same.

## The clock

| part | began | ended | what |
|---|---|---|---|
| 0 | 13:11 | 13:15 | the brief, the branch, and the referee's script tried on Cascade: its own placement read 1.000 and held, and with a gap left open it read 0.000 and failed the gradual score, as it should |
| M | 13:15 | 14:03 | the method arm: 47.9 minutes by the harness, 110 tool calls |
| R1 | 14:03 | 14:11 | the referee of M: all held; M saved as a patch, its worktree and branch removed |
| C | 14:12 | 14:51 | the control arm: 39.2 minutes by the harness, 92 tool calls |
| R2 | 14:51 | 15:00 | the referee of C: all held |
| L | 15:00 | 15:47 | M's level on the branch, hunted, played on the CPU adapter and looked at; the words; two landing runs (18 min 42 s, failed on four of the house checks, which were mended; then 18 min 54 s, all held) |
| S | 16:51 | 17:21 | the control's level in place of M's, a landing and three wall pictures; the referee, the hunt, the CPU adapter; merged with the other session's work and pushed at the user's word |
| P | 17:38 | 18:20 | the gallery, its door beside the blocks, the stairs; the play's hops and a beat for the stairs; the referee, the hunt, the CPU adapter |

## What happened

Both arms said they were done, and the referee, the one script unchanged, passed both on every point.

| | arm M, counting | arm C, playing and looking |
|---|---|---|
| the harness's clock | 47.9 min | 39.2 min |
| tool calls | 110 | 92 |
| to the first pour | 1.8 min | about 2 min |
| to points 1 to 3 first holding | about 23 min | 13.7 min |
| to the play first passing | 31.5 min | 15.8 min, unsteady; steady at 24.9 min |
| pours run | about 71, every one counted | about 40, the vessel read |
| plays run | 10 | about 16 |
| water surprises | 5, each first shown by a count, its cause known in 2 to 3 min | 3, each first shown by the vessel's reading, its cause known in 1, 2 and 8 min (the 8 by pictures) |
| play and proof faults | 4, by plays and the proof | 3, by plays |
| the referee: no block, `partial`, `best` (three pours each, alike) | 0.000, 0.443, 1.000 | 0.000, 0.515, 1.000 |
| the referee: its play, five at speed 4 and one at real speed | 6 of 6, won at 32.6 to 33.0 s | 6 of 6, won at 24.6 to 25.3 s |
| the referee: ten minutes after a pour of `best` | 3,639 alive and 105 gone at 30 s and at 600 s | 3,488 alive and 256 gone at 30 s and at 600 s |

The arms' minutes for each surprise and their counts of pours and plays are their own estimates, not tallies. C's scripts and files were searched for the names it was refused,
and none is there.

**The verdict, by what was said beforehand: against the claim.** The control was the quicker, 39.2 minutes to 47.9 (82 per cent of it), at every milestone and not only at the
end, and both levels passed. Nothing here shows that counting the water makes a level faster to build.

**What it does and does not say.**

- **The level has a meter of its own.** The score is a count of the water where it matters, uncapped, and the control read it after every pour. What the hardening taught was
  to read such a sum where the game hides it (a wheel that stops at one, a latch); in a scored level it is on the screen. So this was a test of counting every particle against
  reading one honest number, and one honest number was enough to build by.
- **The two arms drew different levels, and M's was the harder to tame.** M set its stair 114 rows down a fall, where a block throws the stream 30 to 40 tiles, and spent four of
  its five surprises catching that (a backstop wall, an apron). C set a roof of three blocks right under the mouth beside a wall, where the fall is short. Whether counting led M
  to the harder shape or it was chance cannot be told from one run.
- **Counting bought knowledge, not time.** M's header says how wide a block throws and how fast, where the loss falls and why a second block adds nothing; C's says what read
  what. M could say by its own count that nothing waits and nothing moves for ten minutes; C could not, and said so, and the referee's count is what holds that of C's level.
- **Both spent a quarter of an hour on what counting does not touch:** the quick check (about eleven minutes each) and the play's own flights.
- **It is one run an arm.** Two builders given the same words differ by more than nine minutes for reasons that are neither's method. A second run of each was not made.
- **Both were quick.** A level on a mechanism nobody had measured took 39 and 48 minutes, beside 68 minutes to 3.9 hours for levels two to five. Whatever made that difference
  is common to both arms: the tools run at four times speed, a lab page that serves a level before it is in the registry, the pilot, kept states, a model to copy, and the
  written lessons. It is not the particle count.

**What was found of the mechanism** (M's counts, in `src/levels/downpour.js`'s header; C's readings beside them): a block in open air does not turn a stream, it throws it: a
flat block under a long fall sprays from wall to wall, and the throw's range goes with the fall above it, not with the length of a stair. What makes it land is rock: a wall
flush beside the fall sends all of it one way (C: 0.49 to 1.00 with the wall), and a backstop behind the funnel catches what is thrown long (M: 0.80 to 1.000 once the wall
stood ten rows over the jet). A block a width off the stream catches nothing.

**The landing.** M's level is the one landed, by the rule said beforehand (the referee passed it). Its stuck hunt asked from 52 places and found nothing (the golden gem's stage
is come to by no beat); its play held once on the CPU adapter (23 checks, won at 32.8 s); it was looked at as stills at 960 by 540 and at an emulated phone's 844 by 390. The
first landing run failed on `house`, in four checks that said the bonus grid has one button, that all of it is open, and that its first level offers no NEXT: true of Cascade
alone, and neither arm's to have found, since `house` is no part of the quick check. They now say a button for each bonus level, the first open and the rest shut until the one
before is cleared, and NEXT from one bonus level to the next and none on the last; the second run held, seven checks in 18 min 54 s. C's level is kept as a patch in `tmp/downpour/arm-c/`,
which git ignores, with both arms' logs and scratch scripts beside it.

**The swap.** Asked which to keep, the user said "Keep this one" and then, the same afternoon: "Replace it with the control version instead. Also, the player has no idea where
the water will fall the first time they play the level which feels a bit unfair." Asked how it should be shown (the whole problem on one screen, pictures on the wall, or both)
they chose pictures on the wall. So the level in the game is C's, and this session added to it: a landing of grate under the hole in the terrace, since C's level had nowhere
to stand and a player who dropped in fell 82 rows past anything on the wall; the block's picture and a new one beside the landing (`show: 'roof'` in `src/pictures/mural.js`: a
mouth by a wall, the fall lost through the floor, a figure setting a plank, three planks, and the fall run off them into a jar); and the valve's picture at the foot. The same
referee's script on the level so changed: no block 0.000, the west two blocks 0.515 to 0.525, the three 0.978, 1.000 and 1.000, nothing waiting, 3,391 alive and 353 gone from
30 s to ten minutes, its play six of six (won at 24.7 to 25.3 s), the proof held. Another session's landing run had the machine for part of it, which may be why one pour of
four read 0.978 where C's own three were alike. The hunt asked from 96 places and found nothing; the play held on the CPU adapter (20 checks, won at 24.8 s). M's level is kept
as a patch in `tmp/downpour/arm-m/`. The experiment's two clocks are of the levels as the arms left them, and are not changed by this.

**Pushed before its landing run.** The swap's landing run was eight minutes in when the user said "Push it". Another session had landed on `main` meanwhile (the frame that
grows), so the swap was merged with that, the Node checks nearest it (rules, lint, drawn, sparks, shapes, the water check, the proof) and one play on the GPU were run on the
merged tree and held, and it was pushed (`0c5c674`); the live site read back whole. The landing run was then made on `main` with the swap's files named: 22 checks of 23 in 41
minutes, and level sixteen's play failed ("the stream stands on the first block, falls through the hole onto the second, runs on to the vine's foot, and the vine begins to
grow", 28.8 s after the first block, and what follows it), while this session's referee and plays were on the same GPU. Played again alone, twice, it held: 78 checks of 78,
won at 377.1 and 385.3 s. Its `play:downpour` was of the working tree as it then stood, which was already the next part's.

**A stable place.** Shown the level, the user said: "No one will be able to set three planks without falling. The player needs to be able to set them from flying up from a
stable place." The control's play set all three in one hover from the hole in the terrace, with nothing under it for 70 rows. Now the hole in the terrace lets into a gallery, a
room in the rock east of the fall, with the pictures on its wall; its door is a way through that wall three tiles tall, right under the east block's place and three rows under
the blocks' row, so a body on its sill is dry and ten pixels clear under the blocks; each block is a hop out and back (about two seconds, four tenths of a tank), the west one
first; and a stair of four ledges in the rock goes from the foot back up to the gallery. The landing of grate is gone. Two faults of this session's in the making: the stairs'
hole was first drawn between where the player lands and the door, and the play walked into it; and the flight back to the door, as a task of its own after the press, began a
few steps late and below the sill, so a hop is now one drive. The same referee's script: no block 0.000, the west two 0.520 to 0.521, the three 1.000 in three pours and 0.969
in a fourth, nothing waiting, nothing in the gallery or on the stairs, the play six of six. With a beat that climbs the stairs by the real controls the play held four times
more on the GPU (29 checks, won at 48.1 to 49.4 s, one at real speed) and once on the CPU adapter (29 checks, won at 48.7 s); the hunt asked from 171 places in three stages and
found nothing.

