# Watch: a play session recorded, and read for where the player struggled

State: landed on main at 6d3d4b6, 2026-11-15.

Part 5's box was ticked on 2026-11-18, read against `main`: the two real sessions were recorded and read (`bc74119`), the project file and the landing map know the recording, and the branch and its worktree are gone. Two things differ from what the box says. The struggle was put in with real keys, a tank burnt dry five times at one spot, and not by flying the pilot into a wall. And it was merged on the user's word before its landing run had finished, with the ice's check red and not looked into; the full check of `32a8c41` and the landing run of `438a69f`, both on 2026-11-18, held every stage, the recording's and the ice's among them. What is said below of stages read by guess because of frost is how it was: the freeze tool is gone.

Written 2026-11-15 on branch `record`, and agreed by the user the same day ("Yes, build it").

Asked for by the user on 2026-11-15: "It might be useful if I could record a session for analysis
to make it clearer what I mean when I say something is difficult. Watching real play sessions and
looking for times where a player misses something or tries to repeat something many times would be
useful." A sentence such as "Undertow is incredibly hard to win" has cost hours of guessing at what
was meant. This makes the session itself the report.

The user's answers, the same day: the game is played from this Mac's dev server (`node serve.mjs`);
a recording is **sent by itself**, nothing to press; and the game records **always, while playing**.

## What the user gets

1. They play, on this Mac or on a phone that reaches this Mac's dev server, as they do now. Nothing
   on the screen changes and there is nothing to turn on.
2. The page posts the session to the dev server as it goes: at every pause, restart, quit and
   cleared level, when the tab is hidden, and every thirty seconds of play. The server keeps it as
   `recordings/<session>.json` (ignored by git).
3. They say "look at my last session", and `node tools/watch.mjs` prints the report below and
   writes a picture for each level played to `tmp/watch/<session>/<level>.png`.

What the report reads like (a mock, with made-up numbers; the wording is the thing to agree):

    Session 2026-11-15 14:03, 11 min 40 s of play, on touch, liquid on the GPU. 3 runs of Undertow.
    The game ran at 96% of full speed.

    UNDERTOW   gold 1:05, silver 1:45, bronze 2:20.   Not cleared in 3 runs; the furthest was "the shaft flooded".

    Run 3 of 3, 5:12, ended by a restart in "the shaft flooded", by lid2 (1010, 300).
      the first dive                       0:31   ##
      the plug                             0:44   ###
      the basin drained, the door open     0:38   ###
      the shaft flooded                    3:19   ##############   LONG: more than the whole of bronze
      the deep, the deep drained, the last door open: never come to.

      Where the time went in "the shaft flooded":
      - Stood within 3 tiles of (1010, 300), by lid2, for 1:52 in 4 visits.
      - Pressed DOWN 14 times within 2 tiles of (1012, 296), by lid2. Ran dry there 9 times.
      - Fell from (1010, 250) to (1010, 300) 6 times.
      - Passed within 5 tiles of valve 3 times before opening it: first at 0:42, opened at 2:10.
      - Never came within 5 tiles of "the ledge at the top of the shaft", which this stage reaches.

    Across the 3 runs: every run ended in "the shaft flooded", two by a restart and one by a quit to
    the menu, all three within 3 tiles of lid2.

    The picture: tmp/watch/2026-11-15T14-03-22-k3f9/four.png

And the picture: [a mock](pictures/watch-mock.png), drawn from the golden trace over level one. The
level's map flat, the path over it, each 16-pixel cell tinted by the time spent in it from yellow to
red, the parts a player works outlined and named. The real one also marks where a run ended, where
the tank ran dry and where the same press was made many times, each with a shape of its own.

## What a recording is

The game does not replay: it reads the liquid back when the GPU delivers it (CLAUDE.md, _What is not
held_), so the controls alone do not give the session back. A recording therefore keeps what
happened, as the ghost does, and not what would make it happen again.

`{ v: 1, id, began, step, facts, runs: [...], full }`:

- `id`, the session's name: the wall clock when the page loaded and four random characters,
  `2026-11-15T14-03-22-k3f9`. `began` is the same moment as a number. Both are handed in by
  `src/main.js`; the recorder reads no clock and no chance of its own.
- `facts`, what the session was played on, and nothing of who played it: `{ input: 'keys' | 'touch'
  | 'pad', view: [w, h], liquid: 'gpu' | 'soft' | 'dry' | 'gl', quality, adapter? }`. No user agent, no address, no
  name, no location. `adapter` (`plans/meantime.md`, 2026-12-05) is the graphics adapter as the browser names it, 48
  characters at the most, or left out.
- `step`, the game's fixed step in seconds, so a recording says its own clock.
- A **run** is one game from `createGame` to whatever ended it: `{ level, shape, at, samples,
  held, events, outs, marks, end }`.
  - `level` is the level's id and `shape` a sum of its mask and its parts' ids, so the report can
    say "this level has changed since it was recorded" and not draw a path through a wall.
  - `at`, milliseconds of the wall clock since `began` when the run began.
  - `samples`, as the ghost keeps its path: one every six steps (ten a second), seven characters
    each for 42 bits: x (11), y (10), fuel in 32 parts (5), wet in 16 (4), facing, on the ground,
    jet lit, down burn lit, swimming (5), and the five controls held (5), two spare.
  - `held`, the controls on the very step they changed: `[step, bits]`.
  - `events`, everything `game.events` said on a live step: `[step, x, y, type, fields]`, x and y
    the player's place, the fields rounded to whole numbers.
  - `outs`, each part's `out` when it has moved a thirty-second from what was last written: `[step, id, out]`.
    This is what lets the report say which stage the game had come to.
  - `marks`, what the shell did: `[step, wall, what]` for `pause`, `resume` and `hidden`, and (`plans/harden.md`) `note`, made when
    the player presses the note key. The report reads a `note` as a place (the run's sample at that step), a stage and a number
    (from 1 through the session's runs), says it under its run whether or not its stage is long, and draws it on the picture as an
    upright cross with its number; a mark of any other name is carried and said nowhere.
  - `frames` (`plans/meantime.md`, 2026-12-05, optional: a run without it reads as before, and `v` stays 1), what a frame of
    play took, as counts: `{ ms, steps, tiers }`, `ms` by the bounds of `FRAMES` in `src/record.js` (8.3 to 100 ms and over),
    `steps` the frames that ran 0, 1, 2 and 3 or more steps, `tiers` those drawn at each tier of the post pass. Only frames
    while playing in a shown tab. The report says it under the run (`FRAMES 612: the middle 17.5 ms or less, ...`).
  - `end`, `{ step, wall, by }`: `win`, `restart`, `menu`, `level` (another was chosen), `full`, or
    absent while the run is still being played or the page was closed on it. A run in which no
    step was played is not kept.
- **Bounded.** A session keeps at most 36,000 samples (an hour of play), 20,000 events, 10,000 of
  each of `held` and `outs`, and 200 runs; past any of them it stops, says `full: true`, and the
  report says the session was cut short there. Measured at 10 KB a minute of busy play (the
  estimate was 5), so about 600 KB for a full hour; `tools/watch/check.mjs` prints the figure.
- **Read as if anyone had written it.** `cleanRecording(raw)` gives a clean copy or a refusal that
  names what was wrong: a version it does not know, a level's id that is no id, a sample outside
  the level, a character outside the alphabet, a list too long. The server and the report both
  read through it. The first recording the checks make is kept as `tools/watch/corpus/v1.json`,
  and every later version must still read it.

## How the report works things out

All of it is in Node, from the recording and the level as it is built today. Every threshold is
one number in `WATCH`, at the top of `tools/watch/find.js`.

- **The stage.** The level's stages that are not `aside`, in the level's order, are the main line.
  A run begins in the first. The next stage is come to on the first step at which everything it
  adds is true: each part in its `worked` that the stage before did not have reads as worked (a
  goal's `out` has moved from what it was made with; any other part's `out` is within a fiftieth
  of what its kind's `work` sets, as `workedIn` in `tools/wander/ask.js` reads it), and each gift in
  its `holds` that the stage before did not have has been given (an `upgrade` event). A stage that
  adds nothing readable but has a `from` is come to when the player is first within three tiles
  of that place. A stage that adds nothing the recording can read is not told apart from the one
  after it, and the report names the two together. A stage once come to is not left. A stage that
  is `aside` is reported as a detour, come to and left by the same reading.
- **Places are named** by the stage's own named place if the point is in one (`rest` boxes), else
  by the nearest part a player works within five tiles ("by lever2"), and always with level pixels.
- **Time against the medals.** Each stage's time in each run, and the level's medal times beside
  them. A stage is called LONG when it took more than twice an even share of the bronze time.
- **Stood.** The player stayed within three tiles of one place for eight seconds or more.
  **Circled:** stayed within ten tiles for twelve seconds while travelling more than forty tiles.
- **The same thing again.** Four or more in one stage, within two tiles of each other: presses of
  the same control (from `held`), `fuelOut` events, falls (a drop of more than four tiles ending in
  `land` or `splash`, grouped by where it began and ended), and visits to a part (the player's box
  meeting the part's box, the part's `out` unchanged by the visit).
- **Walked past.** A part in the stage's `reach` that the player works (a valve, a lever, a gift,
  the exit) came within five tiles and was not worked on that visit: how many times, when first,
  and when it was worked or that it never was. And a place or part the stage reaches that the
  player never came near.
- **Never come to,** and **where a run ended**: by what, in which stage, by which place; and across
  a level's runs, the place where most of them ended.
- **A jump** of more than 48 pixels between two samples is a tool's doing (`teleport`, a kept game
  put back), is drawn as a jump and counted in nothing.

## Parts

Each is built in the worktree `.claude/worktrees/record`, in this order, by the `builder` agent,
tests first and seen failing; the session that wrote this plan checks what is handed back.

- [x] **1. The recording and the recorder.** `src/record.js`: `RECORD` (the limits), `createRecording({
  id, began, facts, step })` giving `{ begin(level, wall), sample(game, controls), mark(what, wall),
  end(by, wall), finish() }`, `cleanRecording(raw)`, `readSamples(run)`. It imports the level's
  size and nothing of the page; it reads the game and never writes it. `tools/watch/check.mjs`, in
  Node and in `npm run check`: a game stepped with scripted controls (as `tools/golden.mjs` steps
  one) is recorded, and the recording gives back the player's place at every sample, every event,
  every change of the controls and of a part's `out`; the same game stepped with and without the
  recorder is the same game, snapshot for snapshot; each limit stops it and says `full`; rubbish is
  refused by name, twelve kinds of it; the size of a played minute is printed.
  Out of scope: the page, the server, the report.
- [x] **2. The page records and the server keeps.** `src/main.js`: the recorder made once, `begin`
  where a game is made (`restart`, and the first), `sample` in `advance` on a live step, `mark` and
  `end` in `act` and `clearRun` and on `visibilitychange`, and `send()`, which posts `finish()` to
  `recordings` on its own origin at each mark, each end and every thirty seconds of play, never
  two at once, and stops for good the first time the answer is not `{ "kept": true }`.
  `sluice.record` in the test API: `{ recording, sent, sending }`. `serve.mjs`: `serve(port, {
  recordings: dir })`; a `POST /recordings` is read up to 4 MB, put through `cleanRecording`, and
  written to `dir/<id>.json` over the last one of that id; a body too long, rubbish, an id that is
  not the shape above, or a folder already holding 500 files is refused with its reason and nothing
  written; with no `dir`, as every tool starts it, it answers 204 and writes nothing. `node
  serve.mjs` passes `recordings/`, which goes in `.gitignore`. `tools/watch/dry.mjs`, in dry mode
  and in `npm run full`: keys held as a player holds them, a pause, a resume, a restart, a quit to
  the menu and a cleared level are each in the file the server wrote, with the controls and the
  place; the same by thumb on an emulated phone, with `input: 'touch'`; a server with no folder is
  sent one post and no more, and the page logs no error. That the recorder does not change the
  game is held in Node by part 1 (a game stepped with it and without is the same game), and here
  by `tools/golden.mjs --check`, `tools/kept/check.mjs`, `tools/kept/dry.mjs` and every play
  passing untouched with the recorder always on. A post is a plain `fetch`, since one kept alive
  past the page may carry 64 KB at most: what was played in the last thirty seconds before a tab
  is closed outright is lost, and a pause, a hidden tab or a quit to the menu loses nothing.
  Out of scope: any button, readout or setting; the share sheet; a hosted copy of the game.
- [x] **3. The report.** `tools/watch.mjs` (`node tools/watch.mjs` reads the newest file in
  `recordings/`; a path reads that file; `--list` says what is there; `--level id` reports one
  level; `--out dir`), on `tools/watch/read.js` (a run's samples, events and `out`s by step, and
  the stage come to at each step), `tools/watch/find.js` (the findings, each a plain object) and
  `tools/watch/say.js` (the words). `tools/watch/made.js` writes made-up recordings straight into
  the shape, with no game: a player who stands, circles, presses the same control at one place,
  falls the same fall, runs dry over and over, passes a lever three times and then throws it,
  never comes to the third stage, restarts, quits. `tools/watch/check.mjs` holds each finding to
  its made-up recording, by name, place and stage, and holds that a recording with none of them is
  said to have none. Out of scope: any change to a level, a stage or the stuck hunt.
- [x] **4. The picture.** `tools/watch/picture.js`: the level's tiles flat, the parts a player
  works outlined and named in the game's own font, each run's path, the time spent in each
  16-pixel cell from yellow to red, and a mark of its own shape for a run's end, a dry tank and a
  press made again and again; written as a PNG with Node's own zlib, at twice the level's size.
  `tools/watch/check.mjs` reads it back (`tools/kinds/png.js`): the cell a made-up player stood in
  is the reddest, a wall's pixel is the wall's, the path's pixel is the path's.
- [x] **5. The pass, and landing.** A real session played on the GPU by `tools/play.mjs`'s pilot
  on level one, recorded through the real server, and its report read against what the play did
  (every stage come to in order, no finding of struggle), then a session with a struggle put in on
  purpose (the pilot flown into a wall ten times) that the report must name. `CLAUDE.md` says how
  to record and how to read a report, its commands, the test API's `record`, and the edge cases a
  new kind or event meets here. `main` is merged in; `src/record.js`, `tools/watch.mjs` and
  `tools/watch/` get their lines in `tools/touched.js`; `npm run land` green; pushed to `main`; the
  full check run behind it; the branch and the worktree removed.

## Edge cases gone through

Four states (only a live step is sampled; the cleared screen's steps are not the run's). Restart by
key and by touch. `?dry`, `?soft` and the GPU (said in `facts`). A hidden tab and a phone turned
upright (a `hidden` or `pause` mark, and a post). Another level chosen on the title. A tool that
teleports or puts a kept game back (a jump). `sluice.steer` and `hold` (recorded as controls, as a
player's are). The settings, the ghost and the proof never read the recorder; the recorder never
reads a setting. A level changed since the recording (`shape`). A new event or a new kind needs
nothing: events are kept by name and parts by their `out`. A new control needs its bit: the check
holds that `CONTROLS` and the recorder's bits are the same list.

## What this does not do

- It does not replay a session, or show it moving: the picture is a still.
- It does not hand a recording over from a copy of the game hosted somewhere else. A phone must
  reach this Mac's dev server. A share button for a hosted copy would be a piece of its own.
- It does not judge a level. It says where the time went and what was tried; what to change is
  still read off that by a person or a session.
- Stages worked only by frost standing, or told apart only by where the proof begins, are read
  by guess, and the report says which stages it could not tell apart.

## What building it found

- **A busy minute is 10 KB**, not the 5 estimated; a real minute of level one played by its pilot
  was 14 KB. An hour is well under the server's 4 MB.
- **A part's resting value has to be written.** Written only when it had moved a thirty-second, a
  well that eased to 0.99 was left at 0.96 and would never have read as full.
- **The line a player walks is the play's beats,** not the level's list of stages: level one's last
  three stages are the proof's what-ifs, and Floodgate's play meets its stages in another order.
- **Which stages are read by guess:** Undertow's "the first dive", "the plug" and "the deep", and the
  two routes for the quick, are come to by the place their proof begins at. Floodgate's "the
  fountain running" adds only frost, which has no reading, and is named with "along the corridor,
  no frost". Every other stage of the five levels is read from its parts or its gifts.
- **The server's own folder was being served back.** `recordings/` sits inside what `node
  serve.mjs` serves, so a session was anyone's to fetch through a tunnel. It is refused now.
- **Two real sessions, 2026-11-15,** on the GPU: level one by its pilot (every stage in order, at
  the play's own split times) and a struggle put in by real keys (the tank burnt dry five times
  by the first valve, then a restart, then the same and a quit). They showed three things the
  made-up recordings could not, each now a check: the game says `fuelOut` three times for one dry
  tank while the button is held; a fall caught by the jet a pixel over the ground was no fall; a
  finding in a stage neither long nor last was made and never said.
- **Not found:** that session's five falls. They were five tiles deep, and at ten samples a second
  three of the five measured over the four-tile threshold, under the four it takes to be said.
- **The landing map knows the recording** (`tools/touched.js`, which came in from `main` on
  2026-11-15): `src/record.js` asks for every page tool and level one's play; `tools/watch/dry.mjs`
  is a page tool of its own, `watch`; the rest of `tools/watch/` is held by the quick check.
