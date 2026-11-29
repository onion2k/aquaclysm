# The ending: the curtain call, and the last screen

State: built; parts W, 1, 2 and 3 landed 2026-11-29. Part 4, the user's, is open: nobody has watched it or heard it.

Agreed by the user in plan mode on 2026-11-29, drawn up that day from `main` at `c095a29` on Fable 5.2 (the house rule says a plan is
made on `opus`; the session cannot change its model, said so, and the user did not switch). It follows `plans/finale.md`, which is done.

## Context

Seventeen levels are on `main` and live, and `plans/finale.md` is done. Its last box left one question: whether the game gets an
ending. Today clearing Sluice shows the ordinary LEVEL CLEAR panel with no NEXT, and nothing says the game is over. On 2026-11-29
the user said "Plan an ending", was shown four pictures (how it ends now, and three mocks drawn by the game's own renderer, kept
in `tmp/ending/`, which git ignores), and chose **C, the curtain call**: after Sluice's exit the camera climbs the tower by itself,
foot to terrace, with the game still running, while the player's seventeen results go by; then a last screen for the whole game.

What was read before this was written (three readers and a reviewer, each claim with its file and line): the camera only ever
follows the player; the game steps on behind the cleared screen with every control let go; every sound is placed against the
player; lights, sparks, the stage and the post pass already work from the view; the shell has four states and its keys fall
through to the playing answers for a state it does not know; and "the last of the registry" is not Sluice in a lab or in
`tools/house.mjs`'s made-up registries.

## Decided here (mine, each sayable no)

- **The ending belongs to the level that says it,** never to "the last of `LEVELS`": Sluice's level says `curtain: { x, y }`
  (tiles: where the view's centre ends, on the terrace). A level that says none ends exactly as today.
- **It plays at every clear of Sluice,** and can be skipped.
- **Skip is a drawn button,** SKIP, with Enter, Space and Escape, and A, B or Start on a pad, taken only once the curtain has stood
  `SHELL.clearedHold` (1.4 s). Not "any key": the house rule is that every screen is worked by its drawn buttons alone, and a control
  pressed again a second after the win must not throw away a finale that costs an eleven-minute level to see again.
- **The last screen always stands over the end of the line:** after the climb, after a skip (a cut), and with motion still (a cut
  at the win).
- **Motion still: no climb and no list,** as the title's drift stands; `less` gets the whole climb. A player whose system asks for
  reduced motion starts on still and sees the cut and the last screen.
- **What is heard follows what is seen:** during the curtain, and under the last screen after it, sounds are placed against the
  view's centre and not the player. The tower's streams have no voice of their own (only seven parts of Sluice are heard as water:
  the foot's wheel, and in the caves the crate, a pipe, the well, a wheel, the fountain and the scales), so the foot's wheel fades
  as the climb begins, each cave's is heard as it passes, and the tune carries the rest. **A change to how the game sounds that
  the user has not heard.**
- **An upright phone holds the curtain** under its card (the cleared screen runs on under it, and is left as it is).
- **The climb takes about 35 seconds** (1,170 pixels at 36 a second, eased in and out, then two seconds held at the top). A knob.
- **The two weirs by the first cave open on the step after the win,** in view, with their shake (they are wired from the exit and
  do it today behind the panel): left as it is, the curtain's first second is its ease in.
- **The last screen's first button is AGAIN,** as the last level's is today, and its buttons are the cleared panel's own row.
- **No new sound, no confetti of its own, no new level, nothing of the game's rules.**

## Parts, in the order they are built

- [x] W. Written down (2026-11-29)
- [x] 1. The pieces: the curtain's rule, a camera that can be sent, a fifth state, the two drawings, the ear (2026-11-29)
- [x] 2. The last screen, wired (2026-11-29)
- [x] 3. The curtain, wired (2026-11-29)
- [ ] 4. The user watches it, and hears it

W is this session's. 1, 2 and 3 are each built by a `builder` on Sonnet in a worktree of its own, one after another (2 and 3 both
change `src/main.js` and `src/hud.js`). 1 lands alone. **2 and 3 are landed together** (`src/main.js` asks the landing run for
every check, so it is paid once), unless 3 stalls, when 2 lands alone. Whoever merges replays what a builder hands back, pushes
`main` (a public deploy), then reads the live `sw.js` and runs `node tools/offline/dry.mjs --at https://aqua.ooer.com/`
(`src/curtain.js` is a new shipped file). A builder never pushes.

### W. Written down

Words only; the quick check. `plans/ending.md`: this plan. `CLAUDE.md`, _Plans_: the one in hand is `plans/ending.md`.
`plans/finale.md`, part E's note: "no ending asked for" is put right (the user asked for one the same day, and chose the curtain call).

### 1. The pieces

Nothing here is reached by the page yet: no `src/main.js`, so no plays in its landing run.

- **`src/curtain.js`** (new; pure, no browser global, no level imported, no kind named). `CURTAIN` knobs: `speed` 36 px a second,
  `ease` (seconds in and out), `hold` 2 s at the top, `pitch` (pixels between two lines of the list). `createCurtain({ from, to,
  size, view, lines })` gives `at(t)`: the view's corner on the straight line from `from` (the camera's own `x, y` at the win, not
  `view()`, which has the win's shake in it) to `to` (the end point, as a corner, clamped to the level), eased; `scroll`, whole
  pixels, such that the first line comes in as the climb begins and the last is in the middle of the column as it ends;
  `done`; and `of`, its length in seconds. Lent to the tuning panel as `CAM` is.
- **`src/camera.js`**: `follow(game, dt, at = null)`. Handed a corner the camera is exactly there (no lead, no ease), its shake
  still decaying over it; handed none it is step for step what it was.
- **`src/shell.js`**: a fifth state, `'curtain'`. `curtain()` from `'playing'`; `clear()` from `'playing'` or `'curtain'`. In it:
  M and F as everywhere; Enter, NumpadEnter, Space and Escape answer `'skip'`, and A, B or Start on a pad, and a touch on `'skip'`,
  each only once `since >= SHELL.clearedHold`; everything else answers nothing (today R would answer `'restart'` and Escape
  `'pause'`, by the fall-through at the foot of `answer`). `createShell` is told nothing of levels.
- **`src/hud.js`**: `drawHud` in `'curtain'` draws no in-play readouts; the list first (for each of `ui.list`: its number, name,
  best clock and medal by `drawMedal`; the line of `ui.chosen` is this run's, `ui.run.time`, with NEW BEST! or its old best), then
  two opaque bands over its top and bottom that slide in (the canvas the checks draw on has no clip, wants whole pixels and no
  empty rectangle), a dimmed column on the right behind the list, and a SKIP button in the lower band, dim until ready, its target
  38 pixels tall or more. And `drawLast`, drawn in `'cleared'` when `ui.run.last` is there, in place of the panel and with no
  in-play readouts: the heading THE WORKS RUN; `ALL 17 LEVELS CLEAR`, or `14 OF 17 LEVELS CLEAR` when a level has no best; every
  level's medal in a row with its number, this level's lit; this run's clock and NEW BEST! or its best; the bests added up
  (a clock with hours, which `clock()` has not; only of the levels that have one); gems, golden gems, blooms and gold medals of
  how many, yellow when whole; and **the cleared panel's own row of buttons, factored out and shared**, so that it is NEXT, AGAIN,
  MENU or AGAIN, MENU by `ui.onward` exactly as the shell answers. Any count-up is over by 1.6 s and cut with motion still.
  The font has A to Z, 0 to 9 and `. ! : - / + , ' ?` and nothing else. Neither drawing may say `bars`, `lift`, `exit`, `well`,
  `pit`, `block`, `float`, `scales`, `ice` or any other kind's name as a word of code (`tools/rules.mjs`).
- **`src/sound.js`**: the engine keeps an ear, set at the top of `update(game, sensors, dt, ear = null)` and read in `place`,
  so one-shots are placed by it too; with an ear the player's own water is placed at the player's box and not `HERE`, and the
  muffle (`under`) is open. With none, as now.
- **`tools/touched.js`**: a line for `src/curtain.js` (the page checks, `sparks` and `play:seventeen`).
- **Proved by, each written first and seen failing:** in `tools/sparks.mjs` (where the camera's checks live; no new tool, so
  `package.json` is not touched): handed a corner the camera's view is that corner in whole pixels inside the level at every
  step, handed none the storm is step for step what it was, and the curtain's line is bounded, ends at its end, never goes back,
  is the same twice and reads no clock or chance. In `tools/house.mjs`'s shell test: in `'curtain'` R, P and Escape answer
  neither `'restart'` nor `'pause'`, nothing is taken before the hold, then each skip key, button and the touch answer `'skip'`,
  and `clear()` from it is `'cleared'`. In `tools/drawn.mjs`: a `ui` of `'curtain'` and one with `run.last` draw only rectangles
  in the palette's colours, whole, none empty, at the start, the middle and the end of the scroll, with no in-play readouts; the
  SKIP target and the last screen's targets are there when ready. In `tools/hear.mjs`: the wheel's takes again with the player
  left at the start and the ear moved (near, far, each side), and with no ear the render is what it was (to the 107 dB the file
  says two renders differ by). `tools/shapes.mjs` wants no new pair: the medals are `drawMedal`'s, held at their smallest already.
- Out of scope: anything in `src/main.js`; the look of the last screen beyond the mock (it is looked at in part 2).

### 2. The last screen, wired

- **`src/levels/seventeen.js`**: `curtain: { x: 30, y: 17 }` on what `build()` gives, as `sky` is (the builder looks at the view it
  ends on and may move it: the tower's head, the great tank and the great valve all in it). **`src/levels/index.js`**: `lintLevel`
  holds the point inside the level, beside the sky's rule; a made-up level in `tools/lint/levels.js` breaks it and is silent put
  right. **`tools/rules.mjs`**: the game, the parts and the proof never read a level's `curtain` (the daylight rule's list).
- **`src/main.js`**: in `clearRun`, after `bests[shell.chosen] = save.best`, when the level has a curtain: `run.last = { sum:
  { time, cleared, of }, gems: { got, of }, blooms: { got, of }, golden: { got, of }, medals: { got, of } }` from `bests` and
  `FACTS` (each level's gems and blooms the lesser of its best and its total, since a save may say anything; golden of the levels
  that have one; gold medals by `medalFor`); null for any other level.
- **Proved by, first and failing:** `tools/house.mjs`: Sluice cleared (teleported into its exit, as that check does) has a
  `sluice.run.last` whose sums are the bests', its targets are `"again" "menu"` and Enter plays it again; a made-up last level
  with no curtain has none and its panel is the pixels it was; a save with one level missing says so and sums the rest. Then
  `tools/phone.mjs`: the last screen's two buttons by thumb at both sizes and each notch side; `tools/settings.mjs`: with still
  it is the same pixels a second apart. Looked at with `tools/look.mjs` at 960x540 and `--phone --size 844x390`.

### 3. The curtain, wired

- **`src/main.js`**: `clearRun` does all it does now, so the save is made at the win, then calls `shell.curtain()` in place of
  `shell.clear()` when the level has a curtain, motion is more than still and the address does not say `curtain=0`. With motion
  still the corner is the end at once and it is `shell.clear()`; with `curtain=0` there is no corner at all, as today. `tick` in
  `'curtain'`: held while the phone is upright; otherwise the game steps as it does when cleared (`advance((steer?.(game),
  LET_GO), false)`, so a play's pilot and every tool's clock go on), a clock of main's own counts, and at its end `shell.clear()`
  with `document.body.dataset.shell` set there. `world()` hands the camera the curtain's corner from the win until `restart()`
  drops it (or the camera eases 1,170 pixels back to the player under the last screen), and hands the sound the view's centre as
  its ear for as long. `act('skip')`: the corner goes to the end and `shell.clear()`. `blend = null` at the curtain's start.
  While a corner is in hand `passed.wet` and the liquid's tint are nought. A bare `restart()` during a curtain puts the shell back
  to `'playing'` (the tools' `sluice.restart()` and `sluice.kept.put`). Test API: `sluice.curtain` (`{ t, of, x, y }` or null)
  and `sluice.skip()`; `sluice.shell.state` may be `'curtain'`.
- **`tools/browser.mjs`** and **`tools/kinds/lab.js`**: both add `curtain=0` to the address unless asked for `curtain: true` or
  the `query` already says it (as `quality` is done; `openLab` builds its address apart, and `tools/ride/real.mjs` opens Sluice
  through it), so every tool there is sees Sluice end as it does today.
- **Proved by, first and failing:** `tools/house.mjs`: `open({ mode: 'dry', level: 'seventeen', curtain: true, speed: 4 })`,
  teleported into the exit, is in `'curtain'` with the save already made; the view goes from the foot to the end and never back;
  the list's last line is this run's; it ends in `'cleared'` by itself with the last screen up and the view still at the end;
  SKIP by key and by click does the same at once, and a click on nothing does nothing; AGAIN begins Sluice on the player and MENU
  the title as it was; no errors. `tools/settings.mjs`: with still there is no `'curtain'`, the view is the end and the readouts'
  pixels stand; with full the view moves. `tools/phone.mjs`: SKIP's size and place, a thumb on it, and upright holds the
  curtain's clock. `tools/pad.mjs`: nothing before the hold, then A skips. `node tools/play.mjs --gpu --level seventeen` three
  times at `--speed 4` and once at `--speed 1`, unchanged; one play with `curtain=1` in its query to its win, no errors.
- **`CLAUDE.md`**: five states; the address's `curtain`; the test API; an Edge cases entry (an ending is the level's `curtain`,
  what a new one costs, the ear); _What is not held_ (below).

### 4. The user's

The user plays Sluice to its end, or opens `?level=seventeen&play` and is told the one line that sets them at the exit, and says
whether the climb reads, whether what they hear is right, and whether SKIP, the last screen's words and its numbers are what they
want. Changes they ask for are a part of their own.

## Edge cases gone through

Five states (title, playing, paused, curtain, cleared) and what each of `src/main.js`'s tests of the state does in the new one;
restart and menu from a camera left at the top (the camera is reset by both); `?dry`, `?flat` (fine) and `?soft` (the curtain is
counted in steps, so 35 s is about three minutes there: its page checks are dry, at speed 4); the recorder (nothing owed: the run
ended `win` before the curtain); the ghost (drawn only in play); the governor (fed every frame, may change tier in the climb);
a hidden tab (frames stop); the liquid (the player is only the wade and the wash); lights and sparks (already the view's); the
two clocks; a phone's thumbs (hidden outside play by the body's `data-shell`); labs and made-up registries (no `curtain`, no ending);
a save with a level missing or damaged; a release (a new file under `src/` ships itself).

## Out of scope

Filming the curtain (`tools/film/shoot.mjs` stops at the win); the cleared screen under an upright card; a voice for the tower's
streams; the weirs' shake at the win; an ending for any other level; anything in `tools/wander.mjs` beyond its seeing no curtain.

## What will not be known when this is built

Whether the climb is good to watch: whoever builds it sees stills. How it sounds: nobody will have heard the ear. Any phone.
How long the landing run of parts 2 and 3 takes: every check on the GPU has not been timed with seventeen levels (26 minutes
with five on 2026-11-15; an estimate of 60 to 90).

## Verification, end to end

`npm run land` green on each landing. Then, from `node serve.mjs`: Sluice cleared climbs to the terrace and ends on the last
screen; SKIP, AGAIN and MENU each do what they say; with motion still it cuts; level sixteen's cleared screen is what it was;
`node tools/house.mjs`, `settings`, `phone`, `pad`, `sparks`, `drawn`, `hear` green; the play of seventeen green as above; pictures
of the curtain's start, middle and end and of the last screen at both sizes, each looked at; the live site read after the deploy.

## Done: part 1 (2026-11-29)

Built by a `builder` on Sonnet in a worktree (`34f1b0d`, `8c7834d`), replayed and merged by the session that planned it. Nothing of it
is reached by the page yet. `npm run land` green on the branch twice (the builder's, 40 min 25 s; the replay, 36 min 46 s: the quick
check, the page checks, hear, lens, tall, mixing and the play of seventeen, won at 696.6 and 708.0 s). Each new check was seen failing
on `922976b` first: three in `tools/sparks.mjs`, the shell's in `tools/house.mjs` (`c.curtain is not a function`), fourteen in
`tools/drawn.mjs`, six in `tools/hear.mjs`.

- **As built, where the plan gave no number:** `CURTAIN.ease` 3 s, so the climb is its distance over 36 and 3 s more, then 2 s held;
  `pitch` 28. `createCurtain` also gives `end` (the clamped corner, for a cut) and `most` (how far the list goes up).
- **`ui.curtain` is `{ t, of, scroll }`,** and `src/hud.js` reads the pitch from `CURTAIN` itself.
- **The last screen says** THIS RUN and ALL LEVELS over its two clocks, and `BEST OF EACH LEVEL, ADDED`, or `BEST OF EACH CLEARED
  LEVEL, ADDED` when one is missing. The curtain's top band has no words.
- **A level cleared with no medal and a level never cleared are the same empty outline** in the last screen's row; in the list the
  second is greyed and has no clock. Looked at again in part 2.
- **`shell.again()` from `'curtain'` is `'playing'`,** as from anywhere but the title, and the shell's check holds it.
- **Left for part 3:** the curtain's numbers are not on the tuning panel (`knobs` in `src/main.js` and `FILES` in `src/panel.js`).
- **The ear, measured and not heard:** with the player left at the start and the ear moved, the wheel's water reads -20.7 dB
  with the ear beside it and -43.9 with the ear far off (as `tools/hear.mjs` prints them), and comes from the side it is on; with no ear the render differs from the old by 1.56e-7 at the most.
- **Seen only as stills** drawn by a canvas of rectangles over a made-up backdrop, never in a page.

## Done: parts 2 and 3 (2026-11-29)

Built one after the other by one `builder` on Sonnet in one worktree (2: `db92dbb`, `c791cfb`, `a178f0b`; 3: `158decc`), read, replayed
and merged by the session that planned it, and landed together as the plan said.

**The landing run asked for every check** (`src/main.js` does), the first time all of them were timed with seventeen levels: 41 of its 42 stages held in 70 min 10 s on
the GPU (the quick check 9 min, the lens 15, the phone 6, the crate's check 5 1/2, the seventeen plays 20 between them; Sluice's own play 56 ok, won at 707.6 s). **`play:sixteen`
failed**, one check of 78: "and down the chute again, to the vine", the pilot out of its fourteen seconds at 483, 467 over a floor at 480. **It is not the ending's.** Counted that
day, turn about, each from a worktree on the GPU: `main` without parts 2 and 3 (`c1769f4`) held 2 plays of 6 and the branch 5 of 6, every failure that check. The play was mended
on a branch of its own (`sixteen-chute`: the descent asks for the drop and not a landing in a pool; 8 plays of 8 on that check), and CLAUDE.md's _What is not held_ has the count,
what is not known of it (`main` before part 1 held 6 of 6 in a second sitting) and a second check of that play, the scales' door held shut, that failed once in the day's 26 plays and
is not mended. Told of the first, the user said, 2026-11-29, "Push the ending once the mend holds." The mend's own landing run held (the quick check and
level sixteen's play, 10 min 50 s); this branch was then merged up to date with it, and the quick check and level sixteen's play were run on the result and held. The other forty
stages of the long run were not run again after that merge, which changed one play and words.

- **Each new check was seen failing first.** Part 2's in `tools/house.mjs` (3 FAIL), `tools/phone.mjs` (12, two of them a slip in
  the test's own quoting, put right), `tools/settings.mjs` (2), `tools/lint.mjs` (2), `tools/rules.mjs` (1) and `tools/drawn.mjs` (1). Part 3's without the code: `tools/house.mjs` 6 FAIL and then a crash, `tools/settings.mjs` 3, `tools/phone.mjs` 4
  and a crash on the SKIP that was not there, `tools/pad.mjs` 1; with it 320, 158, 442 and 50 ok and none failed.
- **Sluice's point is `{ x: 36, y: 17 }`, not the plan's `{ x: 30, y: 17 }`.** The level is 512 pixels wide and the view 480, so the view
  rests at the east edge (the corner at 32, 5) whatever x says short of the west; at 30 the great valve was wholly behind the list's
  column, at 36 it stands at the column's edge, half under it. The tower's head and the great tank are in the view either way.
- **The lower band is 60 pixels and not 48, and SKIP sits 6 pixels under its top:** at 844 by 390 with a notch either side the button
  as first drawn ran into the bottom inset (`tools/phone.mjs`). With the top band's 24 the level is seen in 186 of the picture's 270.
- **The climb takes 37.4 s in Sluice** (1,165 pixels at 36 a second, 3 s of easing, 2 s held), not "about 35".
- **A real play to its win with the curtain on** (the merger's, `tmp/ending-3-real.mjs`, the play's own beats on the GPU at speed 4, once):
  56 checks of the play held, won at 701.2 s; in `'curtain'` on the step of the win with `run.last` made; 527 looks at the climb, its clock
  from 0.05 to 37.30 of 37.36 and never back, the view from y 1,170 to 5 and never down; `'cleared'` by itself with the view at (32, 5);
  the lens not under water; no error on the console. `tools/play.mjs` has no way to ask for the curtain and was not given one. **In that
  last view the great tank stands empty,** since the ride threw it open, and the list's sixteen other lines are grey in a save that has only
  Sluice: the pictures the user was sent are of that play.
- **Skip takes the view on the frame after the press:** `act('skip')` moves the corner and the camera is handed it at the next step.
- **Held upright, everything stands:** the curtain's clock, the game and the picture's clock, as when paused.
- **The panel's four numbers are read when the line is made,** so a change shows at the next clear; `pitch` is also read by the list as it
  is drawn, and the hint says so. `tools/panel.mjs` lists and changes them; nobody tried them on a climb.
- **`lastOf` counts a level as cleared when it has a best time,** adds only those clocks, and holds each count to the level's total.
  A level never cleared has its number in slate in the last screen's row, so it reads apart from one cleared with no medal.
- **Not done, and said in `CLAUDE.md` under _What is not held_:** the climb in motion, the ear by ear, any phone, the CPU adapter,
  the stuck hunt, a second play with the curtain on.
