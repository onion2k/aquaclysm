# Harden: a note key, a fault that is seen, and every level hunted and counted

State: building: W and 1 to 6 are landed; 7, the last, is the user's (they play, and the notes are read).

Agreed by the user on 2026-11-30 ("Agreed, begin"), drawn up that day from `main` at `a4236f9` on Fable 5.2 (the house rule
says a plan is made on `opus`; a session cannot change its model).

## Context

The game's content is complete (`plans/finale.md`, `plans/ending.md`). On 2026-11-30 the user said: "It's time to start polishing
and hardening it to be something I can share with other people", "I want specific things that can be done with AI", and "I'll be
testing it by playing it a lot." Eight pieces of work were put to them, and they asked for the first three as a plan: a key that
marks a moment in the session recording, failures the player can see, and the stuck hunt and the water count on every level.

What was read before this was written (three readers, their claims then checked against the files at `a4236f9`):

- **A mark is `[step, wall, what]`**, `what` any string of 1 to 24 characters (`mark` in `src/record.js`, line 205;
  `cleanRecording` checks its shape and no list of names). A new name needs no new `v`. A mark has no place of its own: the place
  is read from the run's samples at that step, as `tools/watch/read.js` does for a press. Marks are capped at 2,000 a session
  (`RECORD.marks`), and passing the cap ends the recording. Only `pause`, `resume` and `hidden` are made today, and only
  `speedOf` in `tools/watch/say.js` reads them.
- **A key reaches the shell as a code**: `src/input.js` reports every keydown that is not a repeat, `answer` in `src/shell.js`
  decides (in play: Escape and P pause, R restarts, nothing else), and `act` in `src/main.js` carries it out. B, C, E, G, H, I, J,
  K, L, T, U, V, Y and Z are used by nothing; on a pad buttons 4, 5, 10 and 11 are free. A key the shell keeps is listed in `KEPT`
  in `src/settings.js`, so that no control is given it.
- **A post is made only at a pause, a win, a hidden tab and every thirty seconds of play** (`send` in `src/main.js`, line 440),
  and anything but `{ kept: true }` stops posting for good: a tool's server answers 204 and the live site 404.
- **The watch picture is drawn 180 by 64 for every level** (`tools/watch/picture.js` imports `PX_W`, `PX_H` and `W` from
  `grid.js`). Eleven of the seventeen levels are 64 by 180. `CLAUDE.md` has this as a fault the user accepted on 2026-11-29.
- **The GPU device is made once** (`createLiquid`, `src/liquid.js` line 637) and shared with the post pass. Nothing reads
  `device.lost`. An uncaptured WebGPU error is written to the console and nowhere else.
- **`frame` in `src/main.js` (line 734) has no try/catch**, and asks for the next frame in its last statement: a throw anywhere
  in a frame stops the game on its last picture with nothing said. Nothing in `src/` listens for `error` or
  `unhandledrejection`. `index.html` has one script, the module, so a module that fails to load or to parse says nothing either.
- **A save that cannot be written is lost in silence** (`saveRun` in `src/save.js` swallows both tries). And `src/main.js` reads
  `globalThis.localStorage` bare at start-up (line 138), as `src/save.js` does in its default arguments: in a browser where
  reading it throws, the page would stop before its first frame. That was read, not tried.
- **The test API gives no tool the device**, so no tool can lose it today.
- **The stuck hunt has been run on every level, and not since each was last changed.** One to ten were last hunted between
  2026-11-13 and 2026-11-21, sixteen on 2026-11-24, eleven to fifteen on 2026-11-27 and seventeen on 2026-11-28, before the mend
  of its fountain's spray. Since the oldest of those the game's own step has changed (the keel, 2026-11-27; a crate's lip,
  2026-11-21). `src/levels/twelve.js` still says a finding stands that a later hunt did not find. The hunt sweeps only the stages
  a play's beats come to: ten of Sluice's sixteen stages and five of Junction's eleven are never swept.
- **The water count has been made on three levels** (twelve and seventeen to an hour, sixteen to five minutes), and those are
  the only plays that say `rooms`. Both dead ends it found, twelve's last lock and seventeen's fountain, were water that left its
  room slowly while one thing was short.
- **Nothing queues the GPU.** Two GPU tools at once move each other's timing (`CLAUDE.md`, _What is not held_).

## Decided here (mine, each sayable no)

- **The key is B, and RB on a pad.** No button on a phone: `tools/phone.mjs` holds the exact list of buttons, and a phone's
  screen has no room to spare. B is added to `KEPT`, so it can no longer be bound to a control.
- **A note is a mark named `note`, and nothing else is kept with it.** No words are typed. Notes are numbered through the
  session, the readouts show the number, and the user says in a sentence afterwards what note 3 was.
- **`NOTED 3` is shown only once the server has kept it.** A press posts the recording at once, and the words are drawn when
  that post is answered `{ kept: true }`. So on the live site, where nothing is kept, the key shows nothing, and a note is not
  lost with a tab closed thirty seconds later.
- **The watch picture is drawn at the level's own size.** This reopens a fault the user accepted, because a note's mark on the
  picture of a tall level would otherwise be in the wrong place.
- **A fault stops the game and says so in the page's own words, with a RELOAD button.** The device is not made again in place:
  the run is lost and the save is not. The message is the `#msg` element, not a drawn screen, since a frame that threw cannot draw.
- **Only a lost device and a throw in a frame stop the game.** An error thrown anywhere else is counted, marked in the recording
  and shown to nobody, as now.
- **A save that could not be written is said** on the cleared screen and the last screen: `NOT SAVED`.
- **The hunt and the count run on the GPU, one tool at a time, while nobody plays on this Mac**, in one bounded loop, each
  writing to a file of its own under `tmp/harden/`.
- **The count is made on ten levels,** six to eleven and thirteen to sixteen. Twelve and seventeen were counted to an hour. One to
  five are left out to keep the run to a night; they are named under _What this leaves_.

## Parts, in the order they are done

- [x] W. Agreed, and written down (2026-11-30)
- [x] 1. The hunt, every level (2026-11-30)
- [x] 2. A note in the report (2026-11-30)
- [x] 3. The note key (2026-11-30)
- [x] 4. A fault is seen (2026-11-30)
- [x] 5. Rooms for nine levels (2026-11-30)
- [x] 6. The count, ten levels (2026-11-30)
- [ ] 7. The user plays, and the notes are read

1 and 6 are runs, made by the session that holds this plan; 2, 3, 4 and 5 are each built by a `builder` on Sonnet in a worktree
of its own. 1 needs nothing built and runs first, while 2 is built (2 is Node alone and leaves the GPU to the hunt). 3 and 4
both change `src/main.js` and `src/hud.js`, so they are built one after the other and **landed together**: `src/main.js` asks
the landing run for every check (70 minutes on 2026-11-29), which is paid once. 5 lands alone. Whoever merges replays what a
builder hands back, pushes `main` (a public deploy), and after 3 and 4 reads the live `sw.js` and runs
`node tools/offline/dry.mjs --at https://aqua.ooer.com/` (`index.html` and a new shipped file change). A builder never pushes.

### W. Agreed, and written down

Words only; the quick check. This file's state line to `agreed`. `CLAUDE.md`, _Plans_: the one in hand is `plans/harden.md`.

### 1. The hunt, every level

For each of the seventeen ids, in order, one at a time:

    perl -e 'alarm 4500; exec @ARGV' node tools/wander.mjs --level <id> --out tmp/harden/hunt-<id> > tmp/harden/hunt-<id>.txt 2>&1

The tool's own defaults otherwise: the GPU, `--most 60`, a level swept along its play where its stages are not all come to by
goals. The exit status of each is written to `tmp/harden/hunts.txt` (0 nothing found, 1 a finding or the play failed, 2 cut
short). About four hours in all: an estimate, from the times on record for fourteen levels (2.3 to 32.6 minutes each, 187
together) and a guess of ten for each of eight, twelve and sixteen, which have none.

- **Read:** every table, not only its last line (`CLAUDE.md`: "Read its table before trusting 'found nothing'"): the stages
  swept of the stages there are, the places asked from, what was left alone and why.
- **Each finding is asked again** with `node tools/wander.mjs --load <folder>`, and then put in one of three classes, with its
  evidence: the tool's (the hunt cannot press `place`; a stage swept dry), the level's, or one already accepted (Hoist's cave
  outside the shaft). A NOT DONE level is run again alone with a longer `--most`.
- **Done when** the table below is filled for all seventeen and every finding has a class. A finding that is the level's is put
  to the user with its picture: mending it is not this part's.
- **Words that may change:** `src/levels/twelve.js`'s header, if the hunt again finds nothing where it says a finding stands;
  `CLAUDE.md`, the date each level was last hunted, said once.
- Out of scope: sweeping the stages no beat comes to; any change to the hunt.

| level | swept of stages | places asked | findings | whose | file |
| ----- | --------------- | ------------ | -------- | ----- | ---- |
| one | 6 of 9 | 745 | 0 | | `tmp/harden/hunt-one.txt` |
| two | 6 of 6 | 421 | 0 | | `tmp/harden/hunt-two.txt` |
| three | 7 of 12 | 421 | 0 | | `tmp/harden/hunt-three.txt` |
| four | 9 of 9 | 270 | 0 | | `tmp/harden/hunt-four.txt` |
| five | 8 of 8 | 510 | 1 | the tool's, owed since 2026-11-14 | `tmp/harden/hunt-five.txt`, `tmp/harden/hunt-five/finding-1` |
| six | 6 of 6 | 472 | 0 | | `tmp/harden/hunt-six.txt` |
| seven | 6 of 6 | 306 | 0 | | `tmp/harden/hunt-seven.txt` |
| eight | 6 of 6 | 283 | 0 | | `tmp/harden/hunt-eight.txt` |
| nine | 7 of 7 | 419 | 0 | | `tmp/harden/hunt-nine.txt` |
| ten | 7 of 7 | 458 | 0 | | `tmp/harden/hunt-ten.txt` |
| eleven | 6 of 6 | 466 | 0 | | `tmp/harden/hunt-eleven.txt` |
| twelve | 7 of 7 | 573 | 0 | | `tmp/harden/hunt-twelve.txt` |
| thirteen | 8 of 8 | 182 | 0 | | `tmp/harden/hunt-thirteen.txt` |
| fourteen | 7 of 8 | 467 | 0 | | `tmp/harden/hunt-fourteen.txt` |
| fifteen | 6 of 11 | 475 | 0 | | `tmp/harden/hunt-fifteen.txt` |
| sixteen | 9 of 9 | 526 | 0 | | `tmp/harden/hunt-sixteen.txt` |
| seventeen | 6 of 16 | 629 | 0 | | `tmp/harden/hunt-seventeen.txt` |

**What was run (2026-11-30, of `726d765`, on the GPU, one level at a time, 274 minutes by the wall):** every hunt ended by itself, none cut
short (exit 0 sixteen times, 1 once), each in 2 to 46 minutes. 7,623 places were asked from, in 117 of the game's 141 stages. One and
three were carried to their stages and wandered as well (40 minutes of the game each, 431 and 349 askings); the other fifteen were swept
along their plays with no wandering, the tool's own default, and every check of every one of those plays held (32 to 76 each). The tool
counts 89 goals "lost at the first asking" (five 47, three 18, twelve 10, fourteen 5, fifteen 4, one and eleven 2, four 1), which its
stronger searches then ask again; a place whose goal stayed lost after them is gone back to, and outside level five there were two,
both in fourteen's "the raft ridden" and both found on going back. `tmp/` is not kept by git: the files are this machine's.

**The one finding is the tool's.** Level five, "the loop closed": lever3 cannot be got to from five places running on the far floor (x
806 to 904, y 434). Asked again in Node (`node tools/wander.mjs --load tmp/harden/hunt-five/finding-1`): stuck, and three of three
stronger searches agree. The play names that stage before its water is worked (the trough reads 0.166 in the finding's kept game) and the
proof asks with the trough full, so the hunt asks for a float the game does not yet give. `plans/levels.md` has had it as owed since
2026-11-14 ("where a stage's water is not yet worked in the game, ask the stage before's question"). It is not mended here: a change to
the hunt is out of this part's scope. What it costs is said by the table: 31 of the 55 places asked there lost lever3, the sweep gave the stage up
after five running, and 56 of its 111 squares were not asked from.

**What no sweep came to,** as the plan's context said it would not: 24 stages. One's three and three's five are places of their own that a
carry does not come to; fourteen's is its golden gem, which the play takes on the way and has no beat for; fifteen's five are the hidden
room, the golden gem, the trapdoor and the weighing wing and the cistern alone (its play takes the wings in one order); seventeen's ten
are the golden gem, the great valve thrown and the eight stages that begin `from` a place, which are the ride. And one stage that was
come to was hardly asked: level five's last, "the last lift", from 3 of its 127 squares. The play ends it at the top of the lift, and the
hunt left the 124 below alone as sealed off from there. A lift rises only with the player aboard and waits at the bottom otherwise
(`src/parts/lift.js`), so a player below is not shut out by it; but the question "can the exit be got to from the last room, the well
full" was put by the play and the proof alone, not by the hunt.

**What was left alone inside the stages swept** was each time one of the tool's two reasons, a place inside something solid now or one
sealed off from where the play is: the most were fifteen's "the lift up" (45 of 112), fourteen's "the first lift ridden" (21 of 41) and
eleven's "start" and "the ember held" (16 of 30 and 20 of 49), every one a stage whose later rooms are behind ice or a gate not yet
opened.

**Level twelve's standing finding is gone, and its header no longer says it stands.** `src/levels/twelve.js` said the hunt "still says
valve3 is lost from the second room's floor". That was the hunt taking the block back by a set-down, mended in the hunt on 2026-11-21
(`plans/eleven-to-fifteen.md`); the hunt then found nothing, and this one asked "the second lock filled" from 67 places of 67 with none
lost, for the third room, lever3 and valve3.

**Hoist's cave outside the shaft, the finding the user accepted, was not found this time:** "the raft ridden" asked 68 places of 68, two
lost once and both found on going back.

### 2. A note in the report

Node alone: `tools/watch/` and its check. Nothing of `src/` changes, so it lands on the quick check and the recording's own.

- **`tools/watch/read.js`**: `readRun` gives `notes`, one for each mark whose `what` is `note`, in order: `{ n, step, wall, x, y,
  stage }`, the place from the samples at that step and the stage the run had come to then, `n` counted through the session's
  runs from 1. A mark of any other name is carried as now.
- **`tools/watch/say.js`**: under each run, every note, whether or not its stage is long: `NOTE 3 at 2:13, in "the lift raised",
  by lift1 (1010, 300)`, the place said by `where`. And at the head of the report, how many notes the session holds.
- **`tools/watch/picture.js`**: a fourth mark, `noted`, an upright cross, in `PICTURE`, `shapeOf`, the drawing loop and the key,
  with its number beside it. **And the picture is the size of the level it is of**, found by the level's id as a ghost's is
  (`tools/bound.js`), never from `grid.js`: every mark and every heat cell of a tall level lies where the player was.
- **Proved by, each written first and seen failing,** in `tools/watch/check.mjs` with `made()`, whose script already has `mark`:
  a run with two notes reads as two, numbered, each at the place the player stood on that step and in the stage come to; the
  words name the note, its time, stage and place; a note in a stage that is not long is still said; a mark of an unknown name
  is said nowhere and breaks nothing; `tools/watch/corpus/v1.json` and `v1-tall.json` read as they did; the picture of a
  made-up run on a tall level is 512 by 1,440 level pixels before its scale and has the cross's pixels at the note's place, and
  a wide one is the size it was. The cross and the three marks there are differ in shape (the check that holds the three).
- **Words:** `plans/watch.md`, the list of marks; `CLAUDE.md`, _A session recorded_ (what a note reads as) and the level
  seventeen entry (the tall picture is mended, with the date).
- Out of scope: any key, readout or change to the recorder; a picture from `tools/look.mjs` for each note (whoever reads a
  report runs it by hand at the place the note gives).

### 3. The note key

- **`src/shell.js`**: in `'playing'`, `KeyB` answers `'note'`, and so does the pad's `'rb'`. In every other state both answer
  what they answer today (nothing). **`src/input.js`**: `PAD_NAMES` gains `5: 'rb'`.
- **`src/settings.js`**: `KEPT` gains `KeyB: 'note'`. A settings record that had a control on B is read as `cleanKeys` reads
  any key the shell keeps; the builder says in its report what that does to the rest of the record, from the code.
  **`src/settings-screen.js`**: B's line among the keys it describes.
- **`src/main.js`**: `act('note')`, only with a run open: `record.mark('note', wall())`, the session's count of notes up by one,
  and `send()`. The note is kept once a post begun at or after that press is answered `{ kept: true }`; one asked for while
  another is in flight counts when its own post lands. `sluice.noted` is `{ n, kept }`: how many notes the session has made and
  how many of them the server holds. The readouts are handed `ui.noted`, `{ n, since }`, from the moment the newest is kept.
- **`src/hud.js`**: `NOTED 3` for `HUD.notedFor` seconds (1.5) of the picture's clock, in play and under the pause, drawn once
  and not blinking, clear of the other readouts. Nothing is drawn for a note that is not kept.
- **A note never writes the game**, and no rule, part or proof reads one: `tools/golden.mjs` is not moved.
- **Proved by, first and failing:** `tools/house.mjs`, the shell's test: B and RB answer `'note'` in play and nothing on the
  title, the pause, the curtain and the cleared screen, and with the settings open. `tools/settings.mjs`: B is refused as a
  control's key. `tools/watch/dry.mjs`, with a folder: B pressed in play, with no pause after it, is in the kept file as a
  `note` mark within the tool's wait, `sluice.noted` reads `{ n: 1, kept: 1 }` and the readouts' targets or pixels show it
  (as that tool reads the page today); two presses are two marks in order. With no folder (the 204): `kept` stays 0 and nothing
  is drawn. `tools/drawn.mjs`: a `ui` with `noted` draws whole rectangles in the palette's colours. `tools/phone.mjs`: the
  list of buttons is what it was. `tools/pad.mjs`: RB in play.
- **Edge cases gone through:** the five states; a press with the recording full or stopped (nothing, no throw); a press in
  the first thirty seconds; a held B (one mark: the input drops repeats); a pad on a phone (the words clear of the thumbs'
  buttons, by `tools/phone.mjs`'s own measure of the readouts); motion still (nothing moves); `?dry`, `?soft`, the GPU.
- **Words:** `CLAUDE.md`: _A session recorded_ (the key, and that it shows nothing where nothing is kept), _The test API_
  (`noted`), _Edge cases_ under the controls (a sixth key the shell keeps, which is no control). `README.md`: the key, in a line.
- Out of scope: a button on a phone; words typed with a note; a sound for it (the sound is held by ear, and unheard).

### 4. A fault is seen

- **`src/fault.js`** (new; a rule with no browser global, as `src/offline.js` is). `createFaults({ most = 20 })` gives
  `stop(by, error)` (the first call wins; `by` is `'lost'` or `'error'`), `note(error)` (kept up to `most`, the oldest dropped,
  and counted beyond it), and reads `stopped` (null or `{ by, message }`) and `errors`. A message is the error's own, one line,
  cut to 200 characters.
- **`src/liquid.js`**: nothing but what it has; `src/main.js` reads `liquid.device.lost`.
- **`src/main.js`**: one `halt(by, error)`: `faults.stop`, no further frame asked for, the sound quietened as a pause quietens
  it, `record.mark('fault', wall())`, `record.end('fault', wall())`, `send()`, `document.body.dataset.fault = by`, and `#msg`
  shown with its words and its button. It is called from `device.lost` (whatever its reason) and from a `try` round the whole
  body of `frame`. `window`'s `error` and `unhandledrejection` call `faults.note` and, at most `most` times a session,
  `record.mark('error', wall())`; they stop nothing. Every read of `localStorage` in the page goes through one helper that
  gives null where reading it throws, and every call of `src/save.js` is handed it. `sluice.fault` is `{ stopped, errors }`,
  and `sluice.lose()`, for tools alone, destroys the device.
- **`src/save.js`**: what `saveRun` gives back says `unkept: true` when neither write was taken. Nothing persisted changes.
  `src/main.js` hands it on as `run.unkept`; **`src/hud.js`** draws `NOT SAVED` on the cleared panel and on the last screen then.
- **`src/record.js`**: `ENDS` gains `'fault'`. No new `v`: `CLAUDE.md` has a new way to end as a name added there.
  **`tools/watch/say.js`**: a run ended `fault` is said so, and each `error` mark is said as a note is, with its place and stage.
- **`index.html`**: a small classic script before the module: until `window.sluice` is there, a window `error` (listened for
  on the way down, so a module that fails to load is heard) or an `unhandledrejection` shows `#msg`, if nothing has yet, with
  the start-up words and the error's own. `#msg` gains a `<button>`, 48 CSS pixels tall or more, that reloads the page; Enter
  and Space do the same while a fault stands. The touch buttons are hidden while `data-fault` is set.
- **The words** (the user's to change): started and stopped, "The graphics device was lost and the game has stopped. Your
  saved times are safe; this run is not." or "Something went wrong and the game has stopped: <the error>. Your saved times are
  safe; this run is not."; never started, "Aquaclysm could not start: <the error>. Try a current Chrome, Edge or Safari."
- **`tools/fault.mjs`** (new; begins with `import './steady.mjs'`), registered where `tools/house.mjs` is (`PAGE` in
  `tools/touched.js`, the full check, `CLAUDE.md`'s commands), with a line in `tools/touched.js` for `src/fault.js`.
  **Proved by, first and failing.** In Node: the rule (the first stop wins, the list is bounded, a message is one line).
  In dry mode: a frame made to throw from the page (a method of `sluice.camera` replaced, no hook in the game) shows `#msg`
  with the error's words, `sluice.fault.stopped.by` is `'error'`, no frame runs after it (the game's clock stands), the
  recording's run ended `fault`, and the button, and Enter, bring the title back with the save as it was; an error thrown in a
  handler stops nothing and is counted; with the module's request for `src/shell.js` failed by the tool the start-up words
  show; with reading `localStorage` made to throw the title is reached and a level is played; with `setItem` made to throw,
  level one cleared says `run.unkept` and draws `NOT SAVED`, and with a store that works neither. With the liquid (the CPU
  adapter, and `--gpu`): `sluice.lose()` in the middle of level one shows the lost words within a second, the same four things
  hold, and after the reload the level is played again with no error. `tools/watch/check.mjs`: a made-up run ended `fault`
  reads and is said, and one made before this reads as it did. `tools/phone.mjs`: the button's size, inside the safe area.
  `tools/offline/dry.mjs` passes with the new script and file in the release.
- **Edge cases gone through:** a fault in each of the five states (on the title no run is open: nothing is recorded, the
  message all the same); under the upright card; behind the curtain; `?dry` (no device to lose), `?soft`, the GPU, `?flat`;
  the message `src/main.js` already shows for no WebGPU is left as the only one on the screen; a second fault after the first.
- **Words:** `CLAUDE.md`: _Commands_, _The test API_ (`fault`, `lose()`), _Edge cases_ (a fault, and what a new thing that can
  throw owes), _What is not held_: a real device loss has been seen by nobody, only a destroyed one in a headless Chromium,
  and no browser that refuses `localStorage` has been tried.
- Out of scope: making the device again without a reload; telling the player the post pass is missing; a shell state for a
  fault; keeping an error's words in the recording (a mark is 24 characters, and a field would be a new `v`).

**What landing 3 and 4 found (2026-11-30, merged as `2581fff`).** The landing run of the two together took 71 minutes on the GPU and
held but for one check, and `node tools/fault.mjs --gpu` held 91 of 91.

- **Level fifteen's play failed once, by a spread that `main` has too.** "With the block short the dyes do not meet enough to wind the
  wheel that wants green … for 30 seconds" read the wheel at 0.67 for a bar of 0.5. Played alone on the GPU, turn about, five times
  each: the branch held 5 of 5 (0.009, 0, 0.022, 0.00002, 0.164) and `main` at `726d765` held 5 of 5 (0.002, 0.004, 0.391, 0.230,
  0.068); the hunt's play of that level earlier in the day read 0. Nothing of the two parts is in the game's step, and `main` came
  within a tenth of the bar without them, so the change was landed. **Not known:** why a wheel that reads nothing in most plays reads a
  quarter to two thirds in others within thirty seconds of the stores being burnt. It is the cold wing's, where a creep over nine
  minutes was found and accepted on 2026-11-24 (`CLAUDE.md`, level fifteen): this is the same wheel wound much sooner, a wheel never
  unwinds and gate one passes at 0.875, and it is put to the user, not mended here. **Explained and mended on 2026-12-01**, at
  the user's asking and outside this plan's parts: the yellow that falls past the tunnel's mouth sprayed into it, lay there until
  the floor was covered (about 100 particles, 35 s on) and then spilled down the hole in spurts, and the thirty seconds ended
  about when the first spurt came. `src/levels/fifteen.js`'s header has the count and what stands there now.
- **The recording's page check was unsteady in its `NOTED` reading and is mended** (`8d56642`): it read the readouts once on the step
  the count of kept notes turned, a frame before they are drawn, and failed 5 runs of 5 on the fault's branch and 2 of 3 on the key's
  alone. It now waits for a lit frame: 6 of 6, and it fails with the readout's words taken out.
- **`tools/settings.mjs` failed once for each builder and has not failed since.** Two checks of the curtain with motion still, in the
  first run each builder made, green on the run after; 5 of 5 on `main` and 6 of 6 on the branch with the hunt running beside it, and
  green in the landing run. No cause is known.
- **A settings record that had a control on B** loses all its key bindings to the defaults when it is read (its motion, picture and
  sound are kept): B is now the shell's.

### 5. Rooms for nine levels

- **`tools/plays/<id>.mjs`** for six, seven, eight, nine, ten, eleven, thirteen, fourteen and fifteen: `export const rooms =
  [{ name, x, y, w, h }]`, tiles, as twelve's, sixteen's and seventeen's say theirs: a box for each tank, each room and each
  vessel or shaft that keeps water, the small listed before the large, named as the level's own header names them.
- **Proved by:** a check in Node beside `tools/water/check.mjs`, first and failing: every play's `rooms` lie inside the
  level's size, no two share a name, and each of a level's sources has its mouth in a box. And on the GPU, by hand, said in the
  report with its numbers: `node tools/water.mjs --level <id> --minutes 1` puts under a twentieth of what is alive in "elsewhere".
- A play's file asks the landing run for that level's play: nine plays on the GPU.
- **The GPU's proof, by hand (2026-11-30):** "elsewhere" 0 on all nine at one minute, and 0 for every source at every mark of part
  6's counts of them; the numbers are in part 6.
- Out of scope: any change to a level or to a play's beats.

### 6. The count, ten levels

For each of six, seven, eight, nine, ten, eleven, thirteen, fourteen, fifteen and sixteen, one at a time: the play once with
`--keep`, then from each stage it kept that is not `aside`:

    node tools/play.mjs --gpu --level <id> --keep
    node tools/water.mjs --level <id> --from "<stage>" --minutes 10 --every 120 > tmp/harden/water-<id>-<n>.txt 2>&1

each bounded as part 1's are. A kept state is the game as a player has just come to that stage, so what runs is what they have
opened and the next thing is still short. A source that waits for a touch is opened with `--do`, as the tool's header shows.
Sixty-three stages at about three minutes each, three and a half hours with the plays: an estimate.

- **Read:** every table. A source is flagged where its count in a box off its own way rises at each of the last three marks,
  or where any of it is gone.
- **Each flag is counted again to an hour** (`--minutes 60 --every 600`), and where it still rises the level's play is begun
  from that state after the hour, as twelve's was, to say whether the level can still be finished.
- **Done when** the table below has a row for each of the ten levels, every one of its stages counted, and every flag has its
  hour and its answer. A level that cannot be finished after an hour is put to the user with its numbers: mending it is not this part's.

| level | stages counted | flagged (source, box, at 2 / 6 / 10 min) | at an hour | still finished | files |
| ----- | -------------- | ---------------------------------------- | ---------- | -------------- | ----- |
| six | 5 of 5, and 1 with a source opened | `tank` in "gap and tunnel 1" at "the third gate open": 138 / 211 / 271 | 259, 247, 261, 248, 247, 237 at each ten minutes: it does not rise | not asked | `water-six-1` to `-5`, `short-six-1`, `water-six-4-hour` |
| seven | 5 of 5, and 2 | none | | | `water-seven-1` to `-5`, `short-seven-1`, `-4` |
| eight | 5 of 5, and 2 | none | | | `water-eight-1` to `-5`, `short-eight-1`, `-3` |
| nine | 6 of 6, and 1 | `tankY4` in "room 4" at "the second vine grown", 167 / 215 / 254, and at "the way on grown", 177 / 192 / 256; `tank3` in "room 3" at "the door open", 733 / 738 / 828 | from "the way on grown": `tankY4` in room 4 207, 242, 252, 248, 227, 232, which does not rise; `tank3` in room 3 689, 713, 780, 920, 1,010, 1,071, which does (its tank 381 down to 258) | yes: won at 3,796.1 s of the game after an hour in room four with no block, 22 checks of 23 | `water-nine-1` to `-6`, `short-nine-1`, `water-nine-4-hour`, `play-nine-hour` |
| ten | 6 of 6, and 4 | `tankB6` in "scales6 right pan" at "the second door open", 3 / 6 / 39, "the third door open", 0 / 6 / 36, and "the pump turned", 7 / 17 / 58; `tankY1` in "room 1" at the start with its valve opened, 265 / 341 / 382 | from "the pump turned": the pan 43, 83, 72, 120, 152, 196, which rises; room 1 from the start 356, 376, 384, 386, 345, 356, which does not | yes: won at 3,865.8 s after an hour in room six with no block, 25 checks of 26 | `water-ten-1` to `-6`, `short-ten-1` to `-4`, `water-ten-5-hour`, `short-ten-1-hour`, `play-ten-hour` |
| eleven | 5 of 5, and 1 | `store3` in "bucket3" at "the ember held" with the store melted whole and no block, 11 / 73 / 135 | the bucket 138, 211, 2, 10, 10, 22; "cave 3" 77, 73, 292, 305, 317, 332 and "room 4" 0, 0, 0, 10, 14, 20, which rise | yes: won at 14,579.3 s after an hour in room three with no block and an hour at each of its three other holds, 48 checks of 49 | `water-eleven-1` to `-5`, `short-eleven-2`, `short-eleven-2-hour`, `play-eleven-hour` |
| thirteen | 7 of 7, and 3 | none | | | `water-thirteen-1` to `-7`, `short-thirteen-1`, `-3`, `-6` |
| fourteen | 7 of 7, and 5 | none | | | `water-fourteen-1` to `-7`, `short-fourteen-1` to `-5` |
| fifteen | 6 of 9, and 5 | `tankW` in "trough W" at "the cold wing" with its valve opened and no block, 0 / 33 / 95 | 73, 73, 86, 86, 99, 79: it does not rise | not asked | `water-fifteen-1`, `-2`, `-3`, `-5`, `-8`, `-9`, `short-fifteen-1`, `-2`, `-3`, `-5`, `-8`, `short-fifteen-2-hour`, `-3-hour` |
| sixteen | 8 of 8, and 4 | `tank6` in "tide basin" at "the fountain running", 223 / 451 / 823; `tank3` in "lower cave" at "the door open" with its valve opened, 11 / 23 / 38 | the basin 420, 106, 293, 725, 231, 213, the tide's own rise and fall; the lower cave 38, 62, 66, 64, 65, 47: neither rises | not asked | `water-sixteen-1` to `-8`, `short-sixteen-1`, `-3`, `-6`, `-7`, `water-sixteen-8-hour`, `short-sixteen-3-hour`, `water-sixteen-8-boxes` |

Counted 2026-11-30, of `ea198fd`, on the GPU, one tool at a time (`tmp/harden/count.sh`, `short-run.mjs` and `round2.mjs`; every
file named above is `tmp/harden/<name>.txt`, which git ignores, and `tmp/harden/flags.mjs` reads them: a table's marks, what is
alive, waiting and gone, and each series that rises at each of its last three marks).

- **Two passes, because the first did not do what this part says.** The first counted each kept stage as the play left it, 60
  of the 63 for ten minutes each. A kept state has the next room's valve shut wherever a player opens it by touch, so in those
  rooms "the next thing still short" was a room with nothing running. The second pass counted 28 states again with the next
  room's source opened by `--do` and nothing else worked: a valve (`open = true; out = 1`), or a store of ice melted whole as
  the proof's `work` melts it (eleven's `store3`; fifteen's plug and both stores). So 88 counts of ten minutes, nine of an hour,
  and one of ten minutes with two more boxes.
- **Not counted:** three of fifteen's nine stages, "the trapdoor", "the weighing wing" and "the cistern", which no beat of its
  play begins at (it takes the wings in one order), so nothing keeps them. No lever was thrown by `--do` (seven's `lever2`,
  fifteen's `lever3`): a lever's doing is the next kept stage. A store melted by `--do` is not a player's burn, and nobody
  stands in the room in any count.
- **Nothing is gone but the three slabs that are made to go** (`back: null`): eleven's `slab5` 137 at "the needle lifted",
  fifteen's `slab` 180 from "the cold and the weighing", sixteen's `slab` 299 at "the slab burnt" and 324 after. Every other
  source of every count reads 0 gone at every mark.
- **"Elsewhere" is 0 for every source at every mark on six to fifteen, all 76 of their counts of ten minutes and their seven of an hour**, which is part 5's proof made
  again on water that runs (the one-minute counts part 5 asked for read 0 on all nine too, with nothing yet open on seven of
  them: six 11,310 alive, seven 14,760, eight 12,920, nine 11,436, ten 14,988, eleven 2,034, thirteen 8,246, fourteen 13,296,
  fifteen 14,604). Sixteen's boxes, which are older, leave some out: `tank1` 20 to 58 and `tank3` 18 to 36 at every mark from
  "the door open" on, neither rising, `tankY` 9 at the most, the fountain 50 at the most, and `tank6` 45 to 227 once the tide
  runs. With a box under the tide's tank and one under its basin (`water-sixteen-8-boxes`: "tide fall" 155,23,11,7 and "tide
  wheel" 155,36,11,7) `tank6` reads 0 elsewhere at every mark and 46 to 99 in the fall: it is the stream in flight. Where
  `tank1`'s and `tank3`'s few dozen lie is not said by any box.
- **Level nine, put to the user.** At an hour from "the way on grown" room three holds 1,071 of `tank3` where it held 689, and
  its tank 258 where it held 381: where in the room it gathers is not known, and its vines are grown by then and do not
  shrink. The play begun there with `NINE_HOLD=3600` stood an hour in room four with no block and then won, every later check
  holding. The one check that failed is the hold's own: the wheel that wants yellow read 0.636 after 3,600.1 s (the vine at the
  pit's foot 0.086 of a tile, the wheel that wants green 0), where the level's 180 seconds read under 0.02. So yellow creeps
  to that wheel at about a hundredth a minute, and at that pace it would be wound, and the water tank opened by it, in about
  an hour and a half: an estimate, not seen.
- **Level ten, put to the user.** With no block in room six a little of `tankB6` reaches the right pan, the one the block is
  meant to fill: 196 in its box an hour after "the pump turned" and still rising, the left pan's box at 340 to 389. The play
  begun there with `TEN_HOLD=3600` then won, the block opening the door in 6.7 s. The hold's own check failed: the pans weighed
  217 and 236, the needle at 0.57 and the door 0.57 open, where it asks 0.55 and 0.6. The door was not yet a way through;
  whether another hour makes it one was not counted.
- **Level eleven, put to the user.** With `store3` melted whole by the tool and no block, the bucket's box held 211 at twenty
  minutes (its `need` is 220) and 2 at thirty, and from then "cave 3" and "room 4" held what it had: it filled and its gate
  opened. The play begun at "the ember held" with `GLACIER_HOLD=3600` says the same of a real burn: the store burnt through by
  the player, no block, and the bucket read 1.00 after 3,600.3 s where the level's hold asks under 0.4 (it read 0.10 at 190 s
  when the level was built). When in the hour it filled is not known from the play; the count puts it between twenty and
  thirty minutes for a store melted at once. The play then won, at 14,579.3 s of the game, and its three other holds were an
  hour long too and held: water alone left the wheel that wants green at 0.000, the plug short left it at 0.000 for an hour
  more, and the slab unburnt left the needle at 0.42 and the door shut.
- **The user's answer, 2026-11-30:** "I think it's ok if a level completes itself after an long wait. If the player does that
  it's on them." So a room that works itself for a player who waits is accepted, as Junction's gate one was (2026-11-24), and
  none of the three is mended. What this part looked for and did not find is the other thing: a level that can no longer be
  finished.
- **Level fifteen's cold wing, counted because its play failed once in the landing run of parts 3 and 4** (the wheel at 0.670
  for a bar of 0.5 after thirty seconds with the block short, and 5 plays of 5 alone after it): with the plug and both stores
  melted whole and no block, an hour from "the lift up", the yellow in the wheel's box was 4, 1, 0, 2, 0 and 0 at each ten
  minutes and the water 16 to 38; with the wing done ("the cold wing") the yellow there is 26 to 45. The count does not read
  the wheel, so it says only that with nobody in the pit the yellow does not gather at the wheel in an hour. The failure is
  not explained. (It was, on 2026-12-01: a box counted at a mark sees little of a spurt that takes a second to fall through
  it, and the wheel sums every one. The wheel's own sum, read with its need made huge, was 113 at two minutes and 221 at two and
  a half with these stores melted and no block. The level's header has it, and the mend.) With `valveW` opened and no block, `tankW` reached "closet W" (6, 12, 28, 43, 54, 54) and the hall (11 from
  forty minutes): neither rose at the last mark, and neither was counted further.
- **What the rule's letter named and was not counted to an hour.** Forty-four series rise at each of their last three marks,
  26 in the first pass and 18 in the second; fourteen of them are the table's flags (ten's pan five times over). The other thirty were read as
  no flag, each for one of two reasons, and a reader who disagrees has the numbers. *In the source's own tank or the vessel
  it is meant to fill:* seven `tankW4` in "well4" (3,375 to 3,524, the last two marks 2 apart) and `tankY1` in "bucket1"
  (1,463 to 1,564, where it holds 1,449 to 1,585 in every other count); eight `tank` in "scales2 right pan"; nine `tankY4`,
  ten `tankY2`, eleven `storeY`, thirteen `tank3` and fifteen `tankW` and `storeW` in their own tanks; fifteen `storeY` and
  `storeW` in "wheelC" once the cold wing is done (26 to 45 and 19 to 54 over the hour from that stage); sixteen `tank6` in
  "elsewhere", which is its fall. *Ending under where it began, or inside what an hour's count of the same box reads:* six
  `tank` in "column room", "chamber 1" and "corridor"; eight `tank` in "floor 1"; nine `tank1` in "room 1" (480 to 517 over
  nine's hour); ten `tankW1` in "room 1" (99 to 130 over ten's), `tankW2` in "scales2 right pan" (444 to 482) and `tankB6`
  in "room 6" (472 to 511); fourteen `tankY4` in "room 4" and the fountain in "hall 5"; fifteen `storeY` in "cold drain" (13
  at the most in any count), `tankH` in "wheel pit" (155 to 194 over fifteen's hours) and `tankC` in "weighing chamber" (33
  to 109 over five counts); sixteen `tank1` in "sluice cave" (58 to 77 over its hours), "hall chute" (30 to 54) and
  "elsewhere", and `tank3` in "vine cave" (153 to 178).
- **Not held:** each count is one start. A flag is a rise at three marks two minutes apart, so a leak slower than the
  scatter of a box over ten minutes is not seen (twelve's lost ten a minute and would have been). Nothing here was counted
  past an hour, and levels one to five and twelve's and seventeen's rooms were not counted in this part.

### 7. The user plays, and the notes are read

The user plays from `node serve.mjs`, presses B where something is off, and says in a sentence what each note was. Whoever
reads runs `node tools/watch.mjs`, looks at the picture it names, and for a note that wants it
`node tools/look.mjs` at the note's place. What is found is listed here by note, each with what it is (a fault, a matter of
taste, a thing to tune) and put to the user: nothing is mended under this plan.

## What this leaves

- The other five of the eight: the plays of a player who does it wrong and a fuzzer for the shell and the save; medals from
  the user's own clock; slow machines; other people's sessions; the page as a stranger meets it.
- The stages the hunt never sweeps (ten of Sluice's, five of Junction's), and that it cannot press `place`.
- The water of levels one to five, of every level past the first ten minutes where nothing was flagged, and of anything past
  an hour. Three of Junction's stages, which no beat begins at.
- Three rooms that work themselves for a player who waits with the block left out (nine's fourth, ten's sixth, eleven's
  third): accepted by the user, 2026-11-30, and not mended.
- A device lost on a real machine, any Safari, any phone.
