# Downpour, built twice: does counting the water make a level faster?

State: agreed 2026-12-01; part 0 (this file) done; the two builds, their referee and the landing are to come.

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
- [ ] **M. The method arm** builds to the brief. Check: its own claim against 1 to 5, and its log.
- [ ] **R1. The referee, of M:** the script (`tmp/referee/referee.mjs`, scratch) is seen to pass Cascade's own placement and to fail it with a gap left open before it judges
  anything; then M is judged, saved as a patch, and removed.
- [ ] **C. The control arm** builds to the brief. Check: as M's, and its commands free of counting.
- [ ] **R2. The referee, of C,** the same script.
- [ ] **L. One is landed:** M's if the referee passes it, else C's, else neither, and that is said. The one that lands is hunted (`node tools/wander.mjs --level downpour`),
  played once on the CPU adapter and looked at (960 by 540, and a phone's 844 by 390); `CLAUDE.md` gains the level, the mechanism's figures and what is not held;
  `npm run land`, merge to `main`, push, the live site read. Both logs and the verdict are written here.
- [ ] **U. The user's:** play it.

## Not built

A second run of each arm, which would say how much two builders differ and would double the cost; a build by this session; any change to the kit. If neither arm makes the
mechanism work in its three hours, that is the result, and what was found of the mechanism is written down all the same.

## The clock

| part | began | ended | what |
|---|---|---|---|
| 0 | 13:11 | 13:15 | the brief, the branch, and the referee's script tried on Cascade: its own placement read 1.000 and held, and with a gap left open it read 0.000 and failed the gradual score, as it should |
