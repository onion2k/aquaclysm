# AGENTS.md: how Sluice is changed

The rules every agent and person follows to build levels, make tools and keep the game sound.
`CLAUDE.md` is the reference (every command, flag, figure and finding); this file is the rules drawn
from it. Where they disagree, `CLAUDE.md` wins and this file is put right. The house rules
(`~/projects/guardrails/GUARDRAILS.md`) apply too: this project has no `guardrails/` folder.

## Start of every session

- Read `CLAUDE.md`'s sections for what you will touch, and the header of every file you will change:
  a level's header holds what the liquid showed of it, a tool's says its flags and what it holds.
- `main` moves under you: other sessions land on it. Read `git log origin/main` before stating a fact
  about the game, and merge `main` in before you land.
- Work in a worktree of your own. Leave another session's changes, stash and scratch files alone.
- Asked for a plan, give the plan and stop. A plan goes in `plans/<name>.md` with a state line under its
  title (agreed, building, landed, parked), names its files and the check that proves each part, and is
  written so a cheaper model or a `builder` agent can build it alone.

## What may not break

- **The game runs in Node.** `src/game.js` and `src/parts/` read no page, GPU, clock or setting. The
  liquid is seen only as sensors and `ctx.window`. The page (`src/main.js`) wires and decides nothing.
- **A kind is three files, three lines and an entry in the guide:** `src/parts/<k>.js`, `src/pictures/<k>.js`,
  `src/effects/<k>.js`, one line in each folder's `index.js`, and its place in `CHAPTERS` or `SILENT` in
  `src/pictures/guide.js` (the help screen's entries; `tools/help.mjs` fails until it has one). A kind a hint can
  point at (a goal, or one whose `work` moves its `out`) says where the marker stands, `mark(part)` in its picture
  (`tools/hints.mjs`). Nothing outside
  those folders names a kind (`tools/rules.mjs` greps). Parts talk only through `out`, read with `ctx.signal(id)`.
- **Everything a part is lives on the part as plain data,** or `snapshot`/`restore` lose it and the
  proof searches a game that is not the game.
- **Every number has one home:** `src/tuning.js` for the game and liquid, a module's knob object
  (`LIGHTS`, `P`, `S`, `FX`, `CAM`, `DRAW`, a kind's `knobs`) for the rest, so the panel finds it.
  A knob read once at load is listed in the panel's `HINTS`.
- **The proof, the parts and the rules never read** daylight, a setting, `score`, `spilled` or a
  `curtain`. Motion, shakes and flashes are multiplied by the motion setting where `src/main.js` hands
  them on.
- **A persisted shape always reads back:** the save (`sluice.save.v2`), settings, panel, recordings
  (`v`), ghosts. Everything read back is treated as if anyone wrote it. A new shape is a new `v`, and
  the old one keeps loading.
- **A new thing is right in all five shell states** (title, playing, paused, curtain, cleared), in sun
  and in cave, on a phone and a desk, on the GPU, the CPU adapter and `?dry`.
- **A new event has a sound** (`tools/hear.mjs` fails until it does), **a new readable state has a
  shape pair** (`tools/shapes.mjs`), **a new control goes in all four places** (keys, pad, phone button,
  settings list) and in `HELD` in `src/record.js`, **a new way a run ends** is told to the recorder.
- **Storage goes through `store()`** in `src/main.js`. A thing that can fail and should cost only itself
  has its own `try`.
- **Two liquids and two post passes,** WebGPU's and WebGL2's, and `src/liquids.js` chooses: a rule changed in a shader is changed in its twin
  (`tools/same.mjs`, `tools/lens.mjs --same`), and nothing reads the address to tell them apart (`sluice.backend`, the liquid's `backend`).
- **A file the page loads from outside `src/**/*.js`, `art/` and `icons/`** is missing offline until
  `listShipped` in `tools/ship.mjs` takes it in.

## Building a level

A level is made in this order (agreed 2026-12-02), and no step is skipped to save time:

1. **Drawn,** from pieces where one fits (`src/levels/pieces/`, each with a `CARD` of what it was
   measured to do, held only for what it `takes`). Its `stages` written, `rooms` boxes written before
   the first pour. `node tools/reach.mjs --level <id>` and `node tools/lint.mjs` silent.
2. **Asked `node tools/novice.mjs --level <id>` until it finds nothing,** before anything is poured:
   a fault of shape makes every pour of it worthless.
3. **Poured on the GPU** and its meter read three ways: nothing set, what a player might well do, what
   it is built for. A scored level: `node tools/scored.mjs --level <id>`; every block and act must cost
   0.1 or more of the score. Every particle counted after it has run for minutes with one thing short
   (`node tools/water.mjs`), not only "nothing opened".
4. **Its play written** (`tools/plays/<id>.mjs`: `setup`, `beats`, one beat a stage, flown by the
   pilot), held on the GPU at speed 4 and speed 1, once on the CPU adapter, then the stuck hunt
   (`node tools/wander.mjs --level <id>`).
   The play also holds the level's hints: read `node tools/hints.mjs --table`, and where the play does a room's
   steps in another order, or starts a thing it does not finish, say so with the stage's own `hint` (_Edge cases_
   in `CLAUDE.md`), never by changing the play's flying.
5. **The landing run,** `npm run land`, green.
6. **Played by the user.** What they find becomes a made-up level in `tools/novice/levels.js` (or
   `tools/lint/`) that fails the same way, so the tool would have found it.

Rules of shape that every level has paid for:

- A gap meant for a block is two tiles square. A flow is turned by plugging a gap, never by a dam in
  the open. Put a gap under a fall, not down a run from one; a weir beside it stops the trickle.
- A player sets every block from somewhere dry to stand, a hop up and a drop back. A fall is not a
  restart: a level whose water is lost has a way back up (`stairBack`).
- Keep dyes apart with rock. A few drops of one dye spoil all of the other they meet; a vessel a wrong
  move can reach is a wheel, not a bucket.
- A hole in a floor takes whatever falls or runs onto it: drain the floor between a stream and any hole,
  and roof with hatch a hole a spray can reach.
- Deep water stands lower than it is laid; set a pool's line from where the real water stands. The
  proof feels no pool: give it a `pit`.
- A door up a wall is two tiles of hatch at most. Anything solid in a pit is stood on.
- A tall level has a place to rest every flight's length. Holding the jet is the best way up: walls are
  built on the height of a held burn (_Edge cases_ in `CLAUDE.md` gives it).
- Show what a first-time player cannot see from where they stand, with a picture on the wall
  (`mural`). Words are for restart alone.
- A shape a second level wants becomes a piece, with its card, its rig (`tools/pieces/rig.js`) and a
  line in `tools/pieces/check.mjs`.
- Write what the liquid showed in the level's header, with its numbers. A limit of the kit found by
  experiment becomes a `lint` rule with a made-up level that breaks it (`tools/lint/`), not a paragraph.

## Making a tool

- **First line `import './steady.mjs';`** (by its own path). `tools/steady.mjs` fails without it.
- **A header says** what it holds, its flags, how long it takes and whether it runs on the GPU.
- **Print `ok`/`FAIL` with the numbers** and exit non-zero on a failure. A wait that runs out says so
  (`met`), never passes in silence. A check that found nothing to check fails.
- **Open the game with `open()` in `tools/browser.mjs`.** It serves the page, waits for `window.sluice`
  and queues CPU-adapter browsers (three at most across the machine). The CPU adapter is the default;
  `--gpu` is asked for. A made-up level is opened with `openLab` from `tools/kinds/lab.js`.
- **Wait on the game's clock** (`waitGame`, `waitFor`), never the wall's. Steer once a step with the
  pilot (`pilotFor` in `tools/plays/pilot.js`), never `hold` and a wait, never once a frame.
- **Read a count with its clock** (`censusAt()`), hold a smoothed reading by its mean over a stretch,
  pace a check of a reading-driven part (`pace`), and run a check of a floating thing at real speed.
- **Never write the game** from a check of the picture, effects or sound. A tool reads the game through
  the test API; what it lacks is added to `window.sluice`, documented in `CLAUDE.md`.
- **Trust the tool before its figures:** see it fail with the bug put back (or a fault injected, as
  `K_BUG` does), and pass on behaviour known to be good, before anything is read into it.
- **Put it where it runs:** a Node check into `npm run check` (and its file into the `node --check`
  globs in `package.json`); a page or liquid check into `tools/touched.js` against the files it holds.
  A file `touched.js` does not know runs every check: add a line to make a kind of change quicker,
  never to get one change past a check. `npm run check` runs `tools/land.mjs --check` on the map.
- **Keep the quick check quick.** Slow work goes to the landing run or a tool run by hand.
- Tool output goes under `tmp/` (ignored). Name your own files: builders side by side have overwritten
  each other's `land.txt`.

## Checking a change

- **Before it lands: `npm run land`**, which is the quick check and what the touched files need, the
  liquid on the GPU. `--list` says what will run. `npm run full` only when the user asks for it, on
  `main`, on the CPU adapter, with nothing else running.
- **Criteria first** as checks, seen failing; then the edge cases in `CLAUDE.md` gone through; then
  looked at with `tools/look.mjs` at 960x540 and `--phone --size 844x390` (and `--size 1500x900` for
  anything placed against the frame). Seen headless: the in-app browser pauses hidden frames.
- **A change to a level's shape, the jet, a platform or a number in `src/tuning.js`** is put through
  `tools/reach.mjs`; to thrust or the tank, `tools/jet.mjs` as well; to the step,
  `node tools/golden.mjs --check`.
- **One landing run on a GPU at a time,** and nothing else of yours on the GPU while it runs. A check that
  fails is run again alone before it is believed, and both results are said.
- **A failure that goes away is a fault not yet found.** Find it by taking things away, with numbers.
  Never loosen a bar to pass: change a bar only when a count shows the old one was wrong, and say so.
- **Performance has no gate:** say what a change costs on the CPU adapter and whether it holds 60
  frames a second headless on the GPU.

## Reporting

- Lead with the outcome and what the user must decide. Give the numbers, the commit and the paths.
- Say what was not verified, plainly: no phone, no Safari, not heard, not watched moving, not played by
  a person. A green check is not read as more than it holds.
- Write what was learnt where it will be read next: the level's header, the plan, a lint rule, or
  `CLAUDE.md` under _Edge cases_ or _What is not held_. A figure stays where a tool holds it.
- Name follow-ups at the end; do not build them unasked.

## Landing

- A short branch from `main`, merge commits, the branch deleted after.
- Finished work (merged up to date with `main`, `npm run land` green) is pushed to `main` without
  asking. **No pull requests, ever.** A `builder` in a worktree never pushes; whoever merges does.
- **A push to `main` is a public deploy** to https://aqua.ooer.com. After one that changes what ships,
  run `node tools/offline/dry.mjs --at https://aqua.ooer.com/`. Promotional material gives no address
  until the user says the game is public.
- Tags are asked for each time. Work in progress never reaches `main`.

## Agents and models

- Plans and specs on `opus` in plan mode; a well-specified part built on `sonnet` by the `builder`
  agent; reading and searching by the `reader` agent or `haiku`. A session says where the work should
  change model; the user switches.
- A brief stands alone: the aim, what done looks like, the files, the commit its facts hold on, what
  may not be touched and the file to write its results to.
- What an agent hands back is checked against the files and the definition of done before it is used.

## Never

- Name a kind outside its three folders, or keep a part's state off the part.
- Read `Math.random` in the game; chance is the seeded `rnd` and `src/fx.js`'s.
- Pour a level before the first-time player's tool is silent on it.
- Count "nothing opened in 180 s" as proof the water stays where it should.
- Run more than one CPU-adapter tool by hand beside a landing run, or run a check on the GPU beside one.
- Bound a wait with `timeout` (this Mac has none: `perl -e 'alarm N; exec @ARGV'`), or leave one unbounded.
- Copy a figure into this file. Point to where it is kept.
