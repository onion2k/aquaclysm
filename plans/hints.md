# Hints: a room that has kept a player too long offers to say what it wants

State: landed 2026-12-05, but for part 5, which is the user's. Built on the branch `hints`, cut from `main` at `73cdc84`; the parts' boxes
are ticked here as each one's checks go green.

## Context

The user, 2026-12-04: "new players might still find it hard to figure out. The pictures are good, and the help
section is helpful, but it needs some sort of contextual hints if the player hasn't progressed through a room
after a minute or two." The wall pictures teach a mechanic where it is first met and the help says every
mechanic, but neither knows where the player is stuck. Nothing in `src/` knows which room a game has come to:
only the tools do (`workedIn` in `tools/wander/ask.js`, `stagesOf` in `tools/watch/read.js`).

**Decided by the user (2026-12-04):** a hint is *offered* and the player asks for it; it shows a pointer to the
part, and a card with that mechanic's moving picture, name and words from the help's own entry; it says *what
the room wants*, worked out from the level's stages, with steps written by hand only where that misleads; it is
offered after 90 seconds of play in one room.

## What

In play, the game follows which room (a main-line stage of the level) the player is in and how long they have
played in it, restarts included. At 90 s a plate appears under the readouts: `HINT H` (`HINT LB` on a pad, a
tappable plate for thumbs). Asked for, the hint is (a) a marker over the part the room wants worked next, or an
arrow at the edge of the view towards it, which stays until that part is worked, and (b) a card under the
readouts with the help entry of that part's mechanic (lesson, name, words), which goes after `HINT.cardFor`
(12 s); H again brings the card back. When the part is worked the marker moves to the room's next part, and
when the room is done the hint and the plate go and the next room's clock starts from nought.

"The part the room wants next" is the first not-yet-worked **step**. A level's steps are, for each stage that is
not `aside`, in order: the gifts its `holds` adds (the plinth that gives it), then the ids its `worked` adds that
have a reading (a valve or lever touched, a vessel whose `out` reaches what its `work` gives), then, last of
all, the exit. A stage may say `hint: [{ id, at?, show? }]` to replace its own steps: `at` a tile place that is
done when its cell stops water (a block set there), `show` another entry's name.

## Where it stands now (measured 2026-12-04, at `65a319c`)

- Five sessions in `recordings/`: most rooms took 4 to 53 s; the long stays were 65 s (Floodgate's cistern), 69 s
  (Downpour's start), 91 s (Coldstore's start, 55 s of it standing in one spot), 105 s and 164 s (Sluice). At 90 s
  a hint would have been offered in three and in no ordinary room.
- 27 levels, 141 main-run stages and 40 bonus; every main-line stage after the first adds a part with a reading
  or a gift (table printed read-only this session). Derived steps are right in kind for most rooms (valve, then
  the bucket, wheel, vine, scales, float it feeds) and **wrong in three known ways**, each put right in part 3:
  the ten bonus levels (the only step is the valve, which must come after the blocks, and its water is lost);
  a `pit` in the main run (covered in the guide by BONUS LEVELS, where FLOATING is meant); Junction, whose
  wings may be done in any order.
- H and a pad's LB do nothing in play today (`answer` and `pad` in `src/shell.js`); `B`/`y`/`select` are also free.
- A lesson is at most 48 by 34 pixels and an entry's words four lines of 72 characters (287 pixels).

## Acceptance criteria

1. In a room for less than 90 s of play: no plate, and H, LB and a tap where the plate would be do nothing;
   `sluice.hint.offered` is false.
2. At 90 s of `game.time` summed over the runs of this level in which that room was the current one, the plate
   is drawn and a mark `hint` is put in the recording. Time on the title, paused, in the curtain or cleared does
   not count.
3. H, LB or a tap on the plate shows the marker and the card, and marks `hinted`. The card is the guide entry
   whose `covers` holds the step's kind (or the step's `show`), drawn by `drawLesson` and `wordsOf` as the help
   draws it, in the keys, pad or thumbs the player is using.
4. The marker is over the step's place (the picture's `mark(part)`, else the rule's `box(part)`: `whereOf` in `src/pictures/where.js`) when it is in view, and an arrow at the view's
   edge towards it when it is not, clear of the readouts' band and of a phone's buttons.
5. Working the part moves the hint to the room's next step; the room's last step done removes hint and plate and
   the next room starts at 0 s. A later step done first takes the earlier ones as passed (a vine climbed before
   its last tile grew must not hold the hint for ever); steps passed over are come back to only when nothing is
   left before the exit.
6. A restart keeps each room's seconds for the level; a win, MENU or another level clears them.
7. An `aside` stage (a golden gem, a secret, a quick route) is never a step and never hinted.
8. For every level of `EVERY`, every step has a part with a box and a guide entry, or is left out and listed by
   the table; a stage's `hint` that names no part, a place outside the level or an entry that is not there is
   refused by `checkLevel` by name.
9. Every level's own play does every step the hints would name, none passed over, by the time it wins: asked by
   `tools/play.mjs` of `sluice.hint` at the end of each play. (This holds the steps to what a player really does.)
10. With motion still the marker does not bob and the card cuts; with no hint asked for, a frame draws one plate
    more and nothing else. The game, the parts and the proof never read a hint (`tools/rules.mjs`).

## Edge cases (the project's list)

- **Five shell states:** the clock runs and the plate shows only while `playing`; under the pause the plate, card
  and marker are not drawn (the pause's column and its HELP plate are there); title, curtain, cleared: nothing.
- **Two clocks:** the room's seconds are `game.time`'s; the card's fade and the marker's bob are the shell's clock.
- **Restart:** `createHints` is told (`reset()`), keeps the seconds, drops what was shown. Readings from the new
  game start from nought, so the current room is the first again and catches up as parts are worked.
- **Controls:** H stays the shell's (`KEPT`), now answering `hint` in play when one is on offer; LB the same. Not a
  control: nothing in `HELD`, the settings list or `CONTROLS`. Phone: the plate is a drawn target of 48 CSS
  pixels or more, inside the safe area, over no other (`tools/phone.mjs`). A new lesson is not needed.
- **The help:** STUCK? gains a line in each of its three ways (`A HINT IS OFFERED AFTER A WHILE IN ONE ROOM: H
  SHOWS IT.` and its pad and thumbs forms), held to the code by its writer; no new kind, so `covers`/`SILENT` stand.
- **The recording:** two new marks, `hint` and `hinted`; no new `v` (a mark is any 24 characters). The watch
  report says them under their run as it says a note (`HINT offered at 2:13, in "<stage>", for valve2`; `asked at 2:20`).
- **Motion:** bob and fade multiplied by the motion number where `src/main.js` hands it on; still in `tools/settings.mjs`.
- **Shapes:** offered-and-not-asked against asked is told by the card and marker being there, not by colour: no pair.
- **`?dry`, CPU adapter, GPU, WebGL2:** the rule reads `out` and the mask alone, so all four are alike; in `?dry`
  sensors read nought, so only touched parts (valves, levers) ever read worked there.
- **Sun and cave, lights, post pass:** the plate, card and marker are on the readouts' canvas; no light, no tier.
- **A scored level:** steps are written by hand (blocks' places, then what else, the valve last); once the valve
  is open nothing more is hinted but the exit.
- **Storage, save, settings, ghost, proof, golden trace:** not reachable (nothing kept, nothing the game reads).
- **Fault, offline, release:** `src/hints.js` is under `src/` and ships unasked; it throws nothing a frame's `try`
  does not already catch.

## Performance risk

Per step: one pass over at most a few dozen steps comparing a number; per frame with no hint, one plate; with one,
a lesson (a few rectangles), five lines of text and a marker. No texture, no GPU work. Measured in part 2 as
`tools/help/dry.mjs` measures the help: a frame's cost in Node and in the page with the card up, said and held to
no bar; and `node tools/perf.mjs` once on the GPU.

## Files

- **New** `src/hints.js`: the rule, no browser global, no kind named, handed `kinds` and an `entryFor`.
  `stepsOf(level, kinds)`, `createHints(level, kinds, entryFor)` giving `{ tick(game, dt), ask(), reset(), clear(),
  state }`; `HINT = { after: 90, cardFor: 12, ... }`, lent to the panel. The worked reading is `readersOf`'s of
  `tools/wander/ask.js` said again here (goal: `out` moved; `work`: `out` at 0.98 of worked); the tools keep theirs.
- `src/pictures/where.js` (new) and a `mark(part)` in fifteen pictures (documented in `src/pictures/index.js`): where a marker stands.
- `src/pictures/guide.js`: `entryFor(kind)` (the entry whose `covers` has it), and a small table of kinds whose
  hint is another entry (a `pit`: FLOATING), which may name kinds here.
- `src/levels/index.js`: `checkLevel` holds a stage's `hint`. Level files: `hint` on the stages part 3 finds wrong.
- `src/shell.js` (`hint` answered in play, by key, pad and a `{ hint }` target), `src/hud.js` (`drawHint` in
  `readouts`: plate, card, marker; `HUD` numbers), `src/main.js` (made with the level, ticked in `advance` while
  live, `act('hint')`, marks, `ui().hint`, `sluice.hint`), `src/panel.js` if `HINTS` wants a line.
- `tools/hints.mjs` (new, Node, quick check), `tools/hints/dry.mjs` (new, page, dry mode), `tools/play.mjs`
  (criterion 9), `tools/phone.mjs`, `tools/pad.mjs`, `tools/help/dry.mjs` (its "H in play nothing" becomes "nothing
  with no hint on offer"), `tools/settings.mjs`, `tools/rules.mjs`, `tools/watch/say.js` and `check.mjs`,
  `tools/touched.js`, `package.json`, `CLAUDE.md`, `AGENTS.md`.

## Test plan

- **Node, `tools/hints.mjs`** (quick check): the steps of every level; a real game in Node walked stage by stage
  with each kind's `work`, the current step and room at each; the clock (89.9 s no, 90 s yes; paused time handed
  as no ticks); restart keeps, win clears; passed-over steps; `aside` never; a made-up level whose stage `hint` is
  wrong in each way refused; every step has a box and an entry. `--table` prints every level's rooms, steps and
  entries for reading. Seen to fail with: the threshold off by one, the latch taken out, an aside let in.
- **Page, `tools/hints/dry.mjs`** (dry mode, `speed: 4`, about a minute): no plate at 80 s, plate at 90 s, H before
  it nothing; H, LB (stand-in pad) and a tap each show it; the card's entry and the marker's place read from
  `sluice.hint` and from the pixels; a valve flown into moves the step; pause hides it; restart keeps the seconds;
  the marks are in `sluice.record.recording`. `--shots <dir>`: plate, card and marker (in view and off it) at 960 by
  540, phone 844 by 390, and 1500 by 900.
- **Plays:** criterion 9 in every play, on the GPU, in the landing run (all 27 are played, since `tools/play.mjs`
  and level files change).
- No fuzzer and no gate with a figure in this project: none added.

## Parts

Each is built by a `builder` agent on `sonnet` in a worktree, from this file; whoever merges checks it against
the files. Parts 1 and 2 follow each other; part 3 follows part 1 and may run beside part 2 (it touches level
files and the guide, part 2 the page).

- [x] **1. The rule.** `src/hints.js`, `entryFor`, `checkLevel`'s `hint`, `tools/hints.mjs` with `--table`, in the
      quick check and `tools/rules.mjs`. Proved by `node tools/hints.mjs` and `npm run check`.
      *As built (part 1, 2026-12-04).* The exit is found by a new optional member of a kind, `ends: true` (`src/parts/exit.js`, documented
      in `src/parts/index.js`): nothing generic said it, since level one's optional `valve4` and `valve5` are goals too. `entryFor(kind, show)` in
      the guide takes the step's `show` too, with `entryBySay` and the empty table `HINT_AS`. `checkLevel` also refuses a `hint` on an `aside`
      stage. A step's room is its stage's name (level one's first step, `valve1`, is in the room "gate open"), the way out a room of its own.
      **Part 1b (2026-12-04): the place of a step.** Only `valve`, `lever`, `upgrade`, `gem` and `exit` have a rule `box`, which is where the
      player touches a thing and is read by the game's touch, the stuck hunt and the watch report, so no box was added and `probes` was not used. A
      picture says where its marker stands: a new optional member `mark(part)` (`{ x, y }`, the top middle of what is seen of the part as it is now;
      documented in `src/pictures/index.js`), written for bucket, well, wheel, pit, raft, vine, scales, float, pipe, fountain, tipper, crate, ice, flap
      and treadle. `whereOf(pictures, kinds)` in `src/pictures/where.js` (no kind named) gives a part's place: the mark as a box of no size, else the
      rule's box, else null; `createHints(level, kinds, entryFor, whereOf, knobs)` and `stepsOf(level, kinds, whereOf)` are handed it, and
      `state.step.box` is read live from it each tick. A derived step whose part reads as worked in a game just made (a float that calls for water
      from an empty basin, a pair of scales) is left out and listed, since it would put every step before it in the past: 7 of them. Now 121 rooms
      and 251 steps in 27 levels (`node tools/hints.mjs --table`).
- [x] **2. The page.** Shell, readouts, wiring, marks, `sluice.hint`, the STUCK? line, the panel; `tools/hints/dry.mjs`
      and the phone, pad, help, settings checks; stills looked at. Proved by those and `tools/perf.mjs` said.
      *As built, part 2a (2026-12-04): the rule wired in, nothing drawn and no key.* (a) **A step once done stays done for the run:** `createHints` keeps the done
      indices (`kept`), added to each tick and emptied by `reset()` and `clear()`, so a treadle stepped off or a basin that drains does not send the hint back.
      (b) **No entry, no derived step:** `planOf`/`stepsOf` take `entryFor`, and a derived step (not a stage's `hint`, and not the way out) whose kind has none is
      left out with that as its `left` reason; `entryFor(kind, show, as = HINT_AS)` gives null for a kind `HINT_AS` maps to `null` (a `show` still wins), held in
      `tools/hints.mjs` with a table handed in. No derived step of the real levels lacks an entry today, so the 7 left out are the same 7. (c) **`src/main.js`:**
      `hints` made in `useLevel` (so with the level), ticked once a live step after `record.sample`, `reset()` in `restart` (R, AGAIN, a kept state), `clear()` at
      `clearRun` and in `restart('menu' | 'level')`; making, ticking, resetting and clearing each in a `try` of their own that sets `hints` to null and counts the
      error as the page counts one that stops nothing. `sluice.hint` (plain data, `done` and `passed` as ids) and `sluice.hintAsk()`. (d) `tools/hints/dry.mjs`
      (about 30 s, dry mode) is in the `full` script and `tools/touched.js` as `hints`, which `src/hints.js`, `src/pictures/where.js`, the guide and the page check ask for.
      In dry mode only a part the player touches is ever done, and the first room of level one cannot change there (its second step is a bucket), so a changed room is
      held in Node and not in the page. The page check's offer wait cannot see `>=` made `>` (the seconds are a sum of steps and never land on 90.000): that is
      `tools/hints.mjs`'s, seen failing.
      *As built, part 2b (2026-12-04): the plate, the key, the card and the marker.* (a) **Drawing** is `src/hint-screen.js` (no kind named; its header says what `ui.hint` is), called from `drawHud` in
      play alone and handed the layout in `HUD` (`hint*` and `card*`: the plate under NOTED at 5, 50, the card from 50 down centred, the edge box 12, 56 to 468, 258, and `hintKeepOut`, the thumbs' buttons at their
      largest, which `tools/phone.mjs` holds every real button inside) and the animation's numbers in `HINT` (`fade`, `pulse`, `pulseRate`, `bob`, `bobRate`: on the panel as `hint.*`; the only change to
      `src/hints.js`). (b) **Keys:** H and a pad's LB answer `hint` in play in `src/shell.js`, a tap on the plate's `{ hint: true }` target the same; `act('hint')` calls `askHint()` in `src/main.js`, which is the
      rule's `ask()` and nothing at all where none is on offer. (c) **Marks** `hint` (once a room a run, made as the tick sees it on offer) and `hinted` (each successful ask) by `record.mark`, posted with the
      next post. (d) **The card's age** is counted in the page in steps of play (`hintPage.age`), so a pause does not eat it, and starts again from nought on an ask and when the step changes within the
      room. (e) **Marker:** a chevron over the place (a place under the readouts, y under 50, counts as out of view), else an arrow at the edge box towards it, slid round the box until it meets no plate, card or
      (on a phone) button. (f) **Not foreseen, and mended the same day:** once asked the plate went (the criterion), so a thumb had no way to bring the card back before the step changed; now for thumbs alone (`ui.touch`) the plate stays, a target, while the hint is asked for and its room is current, and a tap shows the card again as H does (a `hinted` mark, the card's age 0; plate x 3 to 43 with its target, the card from x 62 at its widest, so neither lies under the other, and the edge arrow keeps off the plate), on keys and a pad it goes at the ask as before; a place under the card is marked over the card's
      foot; the pause screen's own HELP plate stands where the hint's does (the hint is not drawn there). (g) `sluice.hint` gained `shown`, `at`, `age`, `boxes`, `view`. Checks: `tools/hints/dry.mjs`
      (five pages at once, about 90 s of the game each), `tools/phone.mjs`, `tools/pad.mjs`, `tools/help.mjs`, `tools/help/dry.mjs`, `tools/settings.mjs`, `tools/panel.mjs`.
- [x] **3. The levels.** The table read level by level against each play and header; `hint` written for the ten
      bonus levels and wherever the table is wrong (the `pit`s, Junction); criterion 9 in `tools/play.mjs`. Proved
      by every play on the GPU, each wrong hint found listed in the plan with what was done.
- [x] **4. Written down and landed.** The watch report's lines and its check; `CLAUDE.md` (layout, test API, edge
      cases, what is not held), `AGENTS.md`; `npm run land` green; merged and pushed; the live site read.
- [ ] **5. The user's.** They play, or watch a new player, and press B where a hint is wrong or no help; the notes
      are read and each becomes a `hint` on its stage.

## As built, part 3: the levels (2026-12-04, branch `hints-levels`; 3b, the shares, on `hints`)

**The instrument (criterion 9).** `src/main.js` keeps, for tools alone, `sluice.hintWon` (the hints as they stood at the win: `done`, `passed`, `doneAt`, `passedAt`, `everAt`, `order`, `steps`;
null until a level is won, dropped by a restart) and `sluice.hintEver` (the same live: every step that was ever passed over at any tick, and the order steps were done in with the game's
clock). A step passed over for one tick and done a moment later is still a step the hints named in the wrong order, so the check reads `everAt` and not the end state alone. `tools/play.mjs` asks
it after every beat (`hints: after the beat begun at "<stage>", no step has been passed over`, each step said once, at the beat it was first seen in) and after the win (every step but the way
out done; none ever passed over), printing the order the play did the steps in when either fails; a play begun `--from` a kept state says the checks are skipped. **Seen to fail:** (1) level one's
first stage given `hint: [{ id: 'gem1' }]` (a part that has no reading): `FAIL ... passed over ... gate open: gem1` after four beats, `FAIL every step but the way out was done ... (not done:
gate open: gem1)` and the last check; (2) `hint: [{ id: 'bucket' }, { id: 'valve1' }]` (two steps in the wrong order, the first form of the check, which read the end of each beat, passed it, since both were done by
the beat's end; the check with `everAt` printed `FAIL ... after the beat begun at "start" ... (gate open: bucket)` and `FAIL hints: and none was passed over at any step of the play`).

**What was found wrong, and what was done** (each by a play on the GPU: a step the play does not complete, or does in another order, is held by the check and not mended in the play):
- *A `pit` in the main run showed BONUS LEVELS.* `HINT_AS` maps `pit` to FLOATING (the four main-run pit steps are all floated up or across: level one's pit, Floodgate's column and cistern, Spillway's column). A `pit` that
  is a pool the player simply floats or dives in has no step: Undertow's `cistern`, `basinWater` and `deepWater` (its first stage says `hint: []`).
- *A pipe is never a step.* `HINT_AS` maps `pipe` to `null`: a pipe's `out` is a share of a flow, three pipes of the first baseline never reached it in the play (Pumphouse's lifter, Confluence's pump), and the player works the valve before it and the vessel after it. 15 pipes are left out (listed by `--table`).
- *Ice the play burns a hole in, and vessels it part-fills, are put back with a `share` (part 3b, 2026-12-04).* A hint item may say `share`, over 0 and up to 1, for a step read by its `out` (`checkLevel` refuses it on an `at`, a goal, a gift or a part with no `work`, and a number out of range): the step is done once `out` has gone that share of the way from a fresh game's to what `work` gives (`fresh + (end - fresh) * share`, `end` being 1 where `work` leaves `out` alone), in place of 0.98. Each share is about half of the least `out` the part reached in two plays on the GPU (a page-side sampler of the greatest `out`, `HINT_PROBE`, temporary and not kept), rounded to 0.05, 0.1, 0.25 or 0.5. Greatest `out` in play one / two, and the share:
  - Coldstore `store` 0.12 / 0.11 (0.05 reached at 26.3 s), share 0.05; `fall` 0.18 / 0.18 (0.1 at 54 s), share 0.1. Undertow `lid` 0.62 / 0.62, share 0.25; `lid2` 0.67 / 0.67, share 0.25; `flood` 0.52 / 0.52, share 0.25 (a pit floated up). Glacier `slab5` 0.84 / 0.84, share 0.5; `scales5` (fresh 0.5) 0.96 / 0.93, share 0.5, i.e. a reading of 0.75. Junction `slab` 0.84 / 0.84 and Reservoir `slab` 0.88 / 0.88, share 0.5. Hoist `well1` 0.98 / 0.98, share 0.5; `well3` 0.35 / 0.36, share 0.1. Sluice `well3` 0.71 / 0.71, share 0.25. Confluence `well` 0.44 / 0.44, share 0.25. Pumphouse `well4` 1.0 / 1.0 (0.98 only at 111.8 s, the win at 112), share 0.5.
  - Where they stand: the ice before the vessel it feeds, in the play's order (Coldstore: store, bucket; fall, wheel; Undertow: lid, wheel1; valve, flood; lid2 as a room of its own; Glacier: slab5, scales5; Junction: crateW, plateW, slab, scalesB; Reservoir: slab, scales4), the wells after what fills them (Hoist: valve1, well1; valve3, tipper3, well3, valve4; Sluice: valve3, plug3, well3; Confluence: valveF, wheelYF, well, wheel5; Pumphouse: well4 alone).
  - **Still left out:** Pumphouse's `trough` (a pit): it reads 1.0 within 4 s of the start of the play (pool water laid with the level) and again at 79 s when the player fills it, so a step on it is done before the first valve and puts every step before it in the past, with any share. Confluence's `vine6` (grown by the stream before the lever is thrown, never the player's aim), the 15 pipes (an effect) and the 7 parts that read as worked in a game just made. Undertow's three pools stay no step.
- *Steps in the order the play does them, not the order the table gave:* Confluence's first room (wheelY1, fountain, then wheel1), third room (the stream goes to the second vine first, so `vine6` is no step; lever3, flap3, vine5) and fourth (`well` out); Hoist's fountain (wheelY4, fountain, wheel4) and `valve4`, which the play opens at 81 s in the tipper's room, so it is a step of that room; Junction's trapdoor plate is pressed after the crate on the weighing wing's way, so `plateW` is a step of that wing's stage after `crateW`; Reservoir's fountain (valve6, float6, fountain, wheel6); Sluice's fountain (valve4, valveY4, fountain4, wheel4).
- *The ten bonus levels* say their steps: each block's place as an `at` step on `blocks` in the order the play sets them, a lever or a plate where the play works it first, the valve last. Downpour sets its blocks east to west (42, 40, 38) and Twinfall its east block first, where `placements.best` lists them the other way; Thaw melts ice3, ice2, ice1; Catapult sets the landing's east block first (26, then 24); Sluicegate, Flapper, Deadweight and Waterworks work their lever or plate before the first block (the brief had blocks first; the plays do not, and the check holds the play). No `at` is a place outside its block's `plan`. The vessel is no step.
- *Junction.* Its rooms are in the play's order (the cold wing, the weighing wing, the cistern); a player who takes the wings in another order has steps passed over, which the check does not ask of any play (the hints show the first not done after the last done). That is a limit and no more was done.

## As built, the edge's arrow (2026-12-04, found by looking at Coldstore on the GPU)

The first look at a hint over the real liquid (`node tools/look.mjs --mode gpu --level two`, the hint asked for at 94 s) showed the marker at the
foot of the view as a triangle that pointed up, with the ice it marks down and to the right. It was in the right place and drawn the right way:
it was 8 long and 10 wide, so its three corners were alike and its longest side read as its base. It is now 12 long and 8 wide (`HUD.hintArrowLen`,
`hintArrowHalf`), and `tools/settings.mjs` holds that at every 7.5 degrees round the view its filled pixels lie along the way it points (their long
axis within 15 degrees, a quarter as long again as wide or more, narrow at the front and wide at the back): 1.54 as long as wide at the least and 5
degrees off at the most, where the old shape read 0.88 and 90 and fails it. The chevron over a place that is in view is as it was (it points
straight down, where a triangle's base is level). The stills of part 2b had only shown an arrow that pointed along the edge it stood on.

## As landed (2026-12-05)

Two landing runs, each the quick check and every other check there is (89; `src/hint-screen.js` and `tools/hints.mjs` were not known to
`tools/touched.js`, which now knows them, and what runs for this change is the same with the two lines as without).

- **The first, of `18c7470`** (143 min 14 s): 89 stages of 90 held and one failed, `kind:scales`, at "the pans swung full tilt to level and back
  three times throw out four in a hundred of their water or less" (86 out of 719), the check `CLAUDE.md` lists as unsteady under _What is not
  held_. Another session's landing run waited for this one and began as it ended, so it ran alone.
- **That check alone on the GPU, turn about, `--only pour`, eight runs each:** the hints branch held 7 of 8 (45 out of 680 in the one that failed;
  0, 0, 12, 0, 0, 0, 0 in the others) and `main` at `73cdc84`, without the hints, 7 of 8 (53 out of 802; 1, 0, 2, 0, 0, 3, 9). So it fails as
  often without this change as with it. Of this change only five lines are near it, a `mark` in `src/pictures/scales.js` that is called when a
  hint is asked for, which that check never does. No cause was looked for.
- **`main` moved** (the story's part 1, `75996d7`) and was merged in: `CLAUDE.md` and `package.json` had both sides adding lines, and both are kept.
- **The second, of `e14e472`, the merged branch** (141 min 48 s): all 90 held, `kind:scales` with 0 out of 716.
- **`node tools/perf.mjs` on the GPU,** once: every scene at every tier within the budget, 16.7 ms a frame, which says only that a frame fits;
  its minute is level one with no hint asked for, so it is the cost of the rule and not of a card.

## Not in this plan

How to do a room (where each block goes) beyond the bonus levels; a hint for an `aside` stage; a setting to turn
hints off (nothing shows unasked but a plate); hints kept across page loads; a second, stronger hint.

## What will not be verified

Whether a hint helps: no new player has seen one. Whether 90 s is right past five sessions of one player. Stills
only, headless Chromium only: no phone, no Safari, no real pad. Whether the card over the top of the view hides
what the player needs to see.

## Changed after the user played Spillway (2026-12-06)

The user's note in Spillway's second chamber: the hint "took too long to appear, and then just told me what I already knew. It should have said to
drop a crate (including how). Also, pressing h a second time didn't make the hint go away." Asked, they chose: block places in every level with blocks;
60 s, and 30 s where the player has not tried a block; a second press hides the card only. So `HINT.after` is 60 and `HINT.early` 30; each place a level
plans a block at is a step with the BLOCKS entry (`src/hints.js`'s header says how its room is found); H while the card is up puts it away. The rule of
2026-12-04, that a hint says what a room wants and not how, is withdrawn.
