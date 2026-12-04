# A help screen: every mechanic, a picture and a few friendly words

State: landed on 2026-12-04 (agreed by the user that day, "Agreed, build it"), parts 1 to 3; part 4, reading it, is the user's and is not done.

## Context

The user, 2026-12-04: "The game needs a friendly instructions page that explains each of the
mechanics." The game teaches by pictures on its walls and says nothing in words but how to
restart. That stays: no level gains a word. This is a page a player may open when a picture did
not land, or to look a thing up, and never has to.

**The user chose (2026-12-04):** a screen in the game, not a web page beside it; and every
mechanic readable from the start, not filled in as levels open.

**Chosen here, and the user's to change:** it is called HELP where it is opened and HOW TO PLAY
at its head; H opens it; the words below are a draft.

## Where it stands now

- The settings screen is the model. It is no state of the shell: `shell.settings` is an object
  while it is open over the title or the pause, `src/settings-screen.js` says what it draws and
  what a key or a tap on it means, `src/shell.js` asks it (`key`, `pad`, `touch`), `src/main.js`
  does what it asks (`act`), and `drawHud` in `src/hud.js` draws it in place of everything else.
- The wall pictures are already the lessons. `PICTURES` in `src/pictures/mural.js` has 36 (24
  lessons, and twelve that show one of four controls by keys, pad or thumbs), each `{ w, h, moves,
  still, base(p), move(p, m, caps) }`, 30 by 30 to 48 by 34 pixels, four or five moves played at
  `muralRate` (1.6 a second). There is none for the wheel, a gem, the exit, a gift's plinth, the
  flap, the plates a vessel wears, or a scored level's jar.
- **`tools/rules.mjs` refuses a kind's name outside the kit** (`src/parts`, `pictures`,
  `effects`, `levels`): as a quoted string, a key or a property. Most lessons are named for their
  kind (`'valve'`, `'scales'`, `'lift'`), so the list of entries cannot be in `src/help-screen.js`.
  It goes in the kit.
- The lettering is three by five, capitals, digits and `. ! : - / + , ' ? %` (`src/font.js`). The
  readouts' canvas is 480 by 270. A letter is four pixels wide, so a line of 72 is 287 pixels.
- The pause's column is full: five buttons end at y 248 of 270. A sixth does not fit.
- The pad's names are `a b x y rb select start` and the d-pad (`PAD_NAMES` in `src/input.js`).
  Button 4, LB, is unnamed and free. Every face button is taken on the pause.
- Every key the shell uses is in `KEPT` (`src/settings.js`) and is refused to a control.

## What is built

### The entries: `src/pictures/guide.js`

A file of the kit that is no kind, as `common.js` and `place.js` are. It exports:

- `CHAPTERS`: `[{ say, entries: [{ say, words, lesson, covers }] }]`, three entries a chapter at
  the most. `say` is the heading. `words` is up to four lines, each 72 characters or fewer, or
  `{ keys, pad, thumbs }` of such lists where the words name a key. `lesson` is the name of a
  picture in `PICTURES`, or of a row of `WAYS` (`controls`, `down`, `dive`, `block`), or null.
  `covers` is the kinds the entry explains.
- `SILENT`: `{ <kind>: 'why it has no entry' }` for kinds a player is told nothing of (the
  mural, the lamp, the pool, the tank's own box, the false wall: a secret is not explained).
- `drawLesson(ctx, name, x, y, clock, controls, touch)`: the plaque, the picture's base and the
  move for that clock, at whole pixels. It is `pictureOf`, `plaque`, `base` and `move` from
  `src/pictures/mural.js`, which exports what this needs and is otherwise unchanged. It gives
  back `{ w, h }`. `controls` is what `controlsShown(input.last, settings.keys)` gives, so a
  lesson of a control shows the player's own keys, pad or thumbs, as the walls do.

`src/help-screen.js` imports this file by its path and names no kind and no lesson.

### The chapters, and the draft words

Eleven pages. The words are the user's to change. **Each sentence is held to the code by its
builder before it lands** (the file to read is named where it is not plain): one the code does
not bear out is put right, and the report says which. A lesson marked *new* is drawn in part 2.

1. **FLYING**
   - MOVING (`controls`): `WALK LEFT AND RIGHT. HOLD THE JET TO FLY.` / `HOLDING IT IS THE BEST
     WAY UP. TAPPING CLIMBS NO HIGHER.` (`tools/jet.mjs` holds it.)
   - FUEL (`refuel`): `THE JET BURNS FUEL AND THE TANK IS SMALL.` / `STAND ON SOMETHING, OR
     FLOAT, AND IT FILLS AGAIN.` (`src/game.js`: where the tank comes back.)
   - VALVES (`valve`): `FLY INTO A RED VALVE AND ITS TANK OPENS.` / `THE WATER DOES THE REST.
     WATCH WHERE IT GOES.`
2. **WATER AT WORK**
   - THE BUCKET (*new* `bucket`; `weight` is ice on the scales, as part 1 found): `FILL A BUCKET AND
     ITS WEIGHT HAULS A GATE OPEN.`
   - THE WELL (`lift`): `FILL A WELL AND ITS LIFT RISES. STAND ON IT AND RIDE.`
   - THE WHEEL (*new* `wheel`): `RUN A STREAM OVER A WHEEL AND IT WINDS A DOOR OPEN.`
3. **IN THE WATER**
   - FLOATING (`float`): `YOU FLOAT. FLOOD A PIT AND YOU CAN CROSS IT, OR RISE WITH IT.`
   - THE DOWN BURN (`down`): `HOLD DOWN AND THE PACK TURNS OVER.` / `IN THE AIR YOU FALL FASTER.
     ON ICE IT BURNS A WAY THROUGH.`
   - DIVING (`dive`): `IN WATER THE DOWN BURN IS A DIVE.` / `LET GO AND YOU FLOAT BACK UP.`
4. **THINGS TO FIND**
   - GEMS (*new* `gem`): `EVERY LEVEL HAS GEMS. A GOLDEN ONE IS WELL HIDDEN.` (Whether every
     level has a golden one: `FACTS`, or the levels' own lists.)
   - SPROUTS (`bloom`): `A SPROUT THAT IS WATERED COMES INTO FLOWER.`
   - THE WAY OUT (*new* `exit`): `REACH THE DOOR TO CLEAR THE LEVEL.` / `A QUICK RUN EARNS A
     MEDAL, AND YOUR BEST RUN FLIES BESIDE YOU.` (`src/ghost.js`.)
5. **GIFTS**
   - ON A PLINTH (*new* `gift`): `TOUCH A GIFT AND IT IS YOURS.` / `THE TWIN BURNER FLIES
     FURTHER. THE MAGNET DRAWS GEMS TO YOU.` (`GIFTS` in `src/parts/upgrade.js`.)
   - THE EMBER (`ember`): `YOUR FLAME MELTS ICE ALL ROUND YOU, NOT ONLY UNDER IT.` / `WALK INTO
     A PLUG OF ICE WITH THE JET LIT.`
   - THE KEEL (`keel`): `LET GO OF EVERYTHING AND A STREAM CARRIES YOU.`
6. **ICE, BLOCKS AND LEVERS**
   - ICE (`melt`): `YOUR FLAME MELTS ICE. HOVER OVER IT AND THE WATER IN IT RUNS AGAIN.`
   - BLOCKS (`block`): `PRESS BLOCK TO SET ONE WHERE YOU ARE. IT STOPS WATER, NOT YOU.` / `PLUG
     A GAP TO TURN A STREAM. TOUCH A BLOCK TO TAKE IT BACK.` / `WITH NONE LEFT, THE OLDEST COMES
     TO YOU.`
   - LEVERS (`lever`): `WALK INTO A LEVER TO THROW IT.` / `ITS LAMPS RUN TO WHAT IT WORKS. GREEN
     IS ON.`
7. **THE DYES**
   - MIXING (`mix`): `WATER AND YELLOW MAKE GREEN.` / `A LITTLE GREEN TURNS ALL IT TOUCHES, SO
     KEEP THEM APART.`
   - PLATES (*new* `wants`): `A VESSEL WITH A PLATE WANTS ONE LIQUID AND COUNTS NO OTHER.` / `THE
     PLATE SHOWS WHICH, BY ITS SHAPE AND ITS COLOUR.` (`MARKS` in `src/pictures/common.js`.)
8. **PIPES AND SPRAY**
   - PIPES (`pump`): `WHAT FALLS INTO A PIPE'S MOUTH COMES OUT AT ITS SPOUT.` / `SOME WAIT FOR A
     PUMP TO TURN.`
   - THE FOUNTAIN (`fountain`): `A FOUNTAIN THROWS A COLUMN OF WATER. STEP IN AND RIDE IT UP.`
   - THE FLAP (*new* `flap`): `A FLAP SENDS A FALL ONE WAY OR THE OTHER. ITS LEVER SWINGS IT.`
9. **WEIGHING AND GROWING**
   - SCALES (`scales`): `THE HEAVIER PAN SINKS. WATER WEIGHS, AND SO DOES ICE.` / `A DOOR ON THE
     SCALES OPENS AS FAR AS THEY TILT.`
   - VINES (`vine`): `A VINE GROWS WHILE WATER RUNS AT ITS FOOT. CLIMB ITS LEAVES.`
   - TIDES (`tide`): `A FLOAT VALVE FILLS A SHAFT TO ITS LINE, OR EMPTIES A FULL ONE.` / `FLOAT UP
     ON THE RISING WATER.`
10. **RIDES AND WEIGHTS**
    - THE RAFT (`raft`): `A RAFT RISES ON THE WATER UNDER IT. BE ON IT FIRST.`
    - THE TIPPER (`tipper`): `A TIPPER FILLS, TIPS AND THROWS ITS WATER ACROSS.`
    - PLATES AND CRATES (`crate`; covers the treadle too): `A PLATE IN THE FLOOR WORKS WHILE
      SOMETHING STANDS ON IT.` / `YOU WILL DO. SO WILL A CRATE, WHICH WATER FLOATS AND YOU CAN
      SHOVE.`
11. **THE REST**
    - BONUS LEVELS (*new* `jar`): `ONE TANKFUL, AND WHAT SPILLS IS GONE.` / `THE SCORE IS HOW
      MUCH OF IT REACHES THE JAR.`
    - STUCK? (no lesson; `{ keys, pad, thumbs }`): keys `R STARTS THE LEVEL AGAIN. P OR ESC
      PAUSES.`; pad and thumbs say the same by their own buttons, read from `src/shell.js` and
      `index.html`. Then, for all three: `WATER THAT DRAINS AWAY COMES BACK TO ITS TANK.`

### The screen: `src/help-screen.js`

Shaped as `src/settings-screen.js` is, with a `HELP` and a `HELP_TOUCH` layout object.

- `openHelp(from)` gives `{ from, page: 0 }`.
- `helpKey(help, code)`: left and right (the arrows, A and D) give `{ help: { page } }`, held to
  the first and last page; Escape, Backspace, H, Enter and Space give `'back'`; M and F as
  everywhere. `helpPad`: the d-pad turns, B, Start and LB go back. `helpTouch(help, on)`: `{
  help: 'on' }`, `{ help: 'backward' }`, `{ help: 'back' }`.
- `drawHelp(ctx, ui, targets)`: a dark panel 400 wide over whatever is behind. A head: `HOW TO
  PLAY`, the chapter's `say` in yellow, and `3/11`. Three rows of 56 pixels, each a lesson at the
  left (`drawLesson`, on `ui.clock`) and to its right the entry's `say` in yellow and its words in
  white; an entry with no lesson has its words across the row. A foot: an arrow back, an arrow
  on, each dim at its end, and BACK. Desk: the panel from y 22 to 250. A thumb: from 4 to 266,
  and the three targets 38 pixels each way at the least, as `SCREEN_TOUCH` has them.
- `drawHelpEntry(ctx, x, y, touch, targets)`: the plate that opens it, `H  HELP` on a desk and
  `HELP` for a thumb, recording `{ help: 'open' }`.
- It is drawn each frame, as the settings screen is. Its cost is measured (below).

### The wiring

- `src/shell.js`: `s.help`, null or what `openHelp` gave. `guide()` opens it from the title or
  the pause when neither it nor the settings is open, and `unguide()` leaves it. `key`, `pad`
  and `touch` ask the help first while it is open. `KeyH` on the title or the pause is `'help'`,
  and so is the pad's `lb`; `{ help: 'open' }` touched is `'help'`. The settings cannot open over
  it. The state never changes while it is open, so it is right in all five states by being
  reachable from two.
- `src/input.js`: button 4 is `lb`.
- `src/settings.js`: `KeyH: 'help'` in `KEPT`. `src/settings-screen.js`: `REFUSED.KeyH`, `H
  OPENS THE HELP`. **This costs what B cost:** a kept settings record with a control on H reads
  with its keys at the defaults and its motion, picture and sound as they were.
- `src/main.js`: `act` takes `'help'` (`shell.guide()`), `'back'` (whichever is open), and `{
  help: { page } }`. `document.body.dataset.help`. The two places that ask `!shell.settings`
  before the title's grid takes a key ask `!shell.help` too, and `pressedOn` says it. `ui()`
  hands `help` and the controls shown. `sluice.help` is `{ open, page, pages, from }`.
- `src/hud.js`: `drawHud` draws the help when `ui.help` is there, before anything else. The
  title draws the entry beside SETTINGS at the top left. The pause draws the same entry at its
  top left, since its column is full.
- Nothing is persisted: the page is not remembered. Nothing is told to the recorder. The game,
  the parts and the proof are not touched. Every new file is under `src/`, so `listShipped`
  takes it into a release unasked.

## The parts

Each is built on a short branch from `main`, by a `builder` on `sonnet`, criteria first and seen
to fail. A builder never pushes.

### Part 1: the screen, with the lessons there are

Files: `src/pictures/guide.js`, `src/help-screen.js`, `src/pictures/mural.js` (exports only),
`src/shell.js`, `src/input.js`, `src/settings.js`, `src/settings-screen.js`, `src/main.js`,
`src/hud.js`, `src/font.js` (a `canSay(s)`), `tools/help.mjs`, `tools/settings.mjs`,
`package.json`, `tools/touched.js`. The seven entries whose lesson is *new* say `lesson: null`
for now.

**The check, `tools/help.mjs`, in Node and in the quick check** (`import './steady.mjs'` first;
its file in the `node --check` globs):

1. Every kind in `src/parts/index.js` is in some entry's `covers` or in `SILENT`, and in no more
   than one of the two. Seen to fail with an entry taken out. **This is what keeps the page
   true:** a new kind fails the quick check until it is explained or said to be silent.
2. Every `lesson` that is not null draws: `drawLesson` on a recording canvas, every move, whole
   pixels, no larger than 48 by 34.
3. Every line of every way of the words is 72 characters or fewer and `canSay` takes it. Seen to
   fail with a lower-case letter and with a line of 73.
4. No chapter has more than three entries, and on each layout the rows end above the foot and the
   panel ends inside 270, as `tools/settings.mjs` holds of the list of controls.
5. `helpKey`, `helpPad` and `helpTouch`: on, back, held at both ends, the ways out.
6. The shell: it opens from the title and from the pause and from nowhere else, not over the
   settings and the settings not over it; left, it is where it was, the chosen level and the
   state unchanged; H in play is nothing.
7. Every page drawn by `drawHelp` on a recording canvas, by keys, pad and thumbs: the entry
   plates, three targets and no other, every colour one of the palette's.

`tools/settings.mjs`: H is refused in the screen's words, the count of `KEPT` holds, and a
record with a control on H reads as one with B does.

`tools/touched.js`: `help-screen` joins the page's files, and `src/pictures/guide.js` asks for
`page` and no more (unknown, it would ask for every check).

### Part 2: the eight lessons there are not

Files: `src/pictures/mural.js`, `src/pictures/guide.js`, `tools/help.mjs`.

`bucket`, `wheel`, `gem`, `exit`, `gift`, `flap`, `wants`, `jar` (eight: part 1 found the bucket had
none): each 46 by 34 or smaller, four moves, in
the palette, drawn as the others are (the figure, the stream, the arrows that are there), and
showing the thing as its own picture in `src/pictures/` draws it. `wants` shows the three plates
by `pen.plate`. The entries name them, and check 2 is tightened: every entry but STUCK? has a
lesson. `tools/drawn.mjs` and `tools/shapes.mjs` are run, since a wall may now show them.

Each is looked at as a still of every move, enlarged, by whoever builds it and whoever merges
it, beside the part it stands for. **Whether it reads is a person's to say.**

### Part 3: in the page, and written down

Files: `tools/help/dry.mjs` (new, in `PAGE` in `tools/touched.js` as `help`), `tools/house.mjs`,
`tools/phone.mjs`, `tools/pad.mjs`, `CLAUDE.md`, `AGENTS.md`, `README.md`, this plan.

- `tools/help/dry.mjs`, in dry mode: H on the title opens it and a click on the plate does;
  every page is come to by key and by click; on a page, two frames a move apart differ and the
  words do not; BACK, Escape and H leave it for the title, not started; from the pause it goes
  back to the pause, `game.time` where it was; with it open R, P and Enter start and restart
  nothing. `--shots <dir>` writes every page at 960 by 540, at a phone's 844 by 390 and in a
  window of 1500 by 900.
- `tools/house.mjs`: the title's and the pause's lists of what there is to press gain the entry
  (three checks name those lists and fail until they do), and the entry is clear of the name and
  of every level's button.
- `tools/phone.mjs`: the entry and the help's three targets are 48 CSS pixels or more and inside
  the safe area, at both sizes and both notch sides; every page is turned by thumb.
- `tools/pad.mjs`: LB opens it on the title and on the pause, the d-pad turns it, B leaves it.
- **Cost:** the time `drawHelp` takes for its fullest page, in Node and in the page; the frame
  rate held headless on the GPU with it open over the title. If a frame of it is over a
  millisecond, what never moves on a page is painted once to a canvas and copied, as a lever's
  line of lamps is.
- `CLAUDE.md`: the layout (the help beside the front of house), `sluice.help`, an edge case (a
  new kind owes an entry or a reason, a new control with a lesson owes its three ways, H is
  kept), and under _What is not held_ what part 4 leaves open. `AGENTS.md`: a kind is three
  files, three lines and an entry in the guide. `README.md`: H among the keys.
- `npm run land`, green, with its figures in the report.

### Part 4: the user's

They open it on the title and from a pause, on keys and on a phone, and say whether the words
are friendly and right, whether each new picture reads, and whether eleven pages is too many.
What they change in the words is a change to `src/pictures/guide.js` alone.

## Not in this plan

- No word in any level, and no change to a wall picture already there.
- No web page, and nothing filled in as levels open: both were offered and not chosen.
- The page is not opened by itself for a new player, and not from play without a pause.
- **A follow-up, not built unasked:** a mark named `help` in the session's recording when it is
  opened from a pause, and a line for it in the watch report, which would say where a player
  went looking for help.

## What will not be verified

Seen as stills in headless Chromium alone: not moving, on no phone, in no Safari, with no real
pad. Whether the words are friendly, and whether a lesson is understood, no check can say.

## As built

**Part 1, 2026-12-04.** `node tools/help.mjs` holds its seven checks (29 kinds, 25 covered and 4
silent; 22 lessons and 121 moves; 58 lines, the longest 70; 44 pages drawn). Check 1 was seen to
fail with the tipper's entry cut out, check 3 with a lower-case line and with a line of 73. What
the code did not bear out of the draft words, and what was done:

- The bucket has no wall picture: `weight` is ice on the scales. Part 2 draws eight, not seven.
- A lift rises only with the player on it (`src/parts/lift.js`): the well's words say so.
- Every one of the 27 levels has exactly one golden gem, and not every one is well hidden: it
  "takes finding".
- The way out is a doorway marked EXIT. The keel carries a body that holds neither left nor
  right, along and down and never up.
- The flap's heading is `FLAPS`, in the plural: `tools/rules.mjs` keeps the hatch tile's old
  name, that word in capitals and the singular, out of every file.
- The pad and a phone have no restart in play: their words send the player to the pause. Water
  comes back to its tank "except in bonus levels", and a bonus level's medal is by its score.
- On the pause the entry is at 6, 50 and not the top left, where the fuel and the gems are read.
- On a desk the foot says how the page is turned and left.
- `tools/settings.mjs` gave H to the down burn in an older check: it gives J now.

Looked at as stills in dry mode at 960 by 540 (the title and pages 1 and 6).

**Part 2, 2026-12-04.** Eight lessons drawn, each 46 by 34 and four moves, resting on the last:
`bucket`, `wheel`, `gem`, `exit`, `gift`, `flap`, `wants`, `jar`. Check 2 was seen to fail first
(eight entries without a lesson) and holds: 30 lessons and 153 moves. The gems are the game's
own sprites, which `src/pictures/mural.js` now imports from `src/pictures/gem.js`; the gift and
its plinth are copied rows. Each was looked at enlarged ten times, every move, by its builder
and by whoever merged it. The least sure: `jar` (the fall past the funnel is one wide block),
`gift` (that more can now be done is an arrow and a dotted line) and `flap`'s middle move.

**Part 3, 2026-12-04.** `tools/help/dry.mjs` holds 52 checks in a dry page in 101 s, and its
`--shots` writes 42 stills. `tools/house.mjs` (407 checks), `tools/phone.mjs` (642) and
`tools/pad.mjs` (68) know the HELP plate and the help, and `tools/settings.mjs` holds (164).
Seen to fail first: the house's three lists without the plate; the pad's with `lb` unnamed (10);
the dry check's with H taken from the ways back (2); and the phone's, which found a fault:

- **The help's foot lay outside a phone's safe area** at 844 by 390 with a notch (six checks).
  `HELP_TOUCH.h` is 250, not 262, and `footBottom` 1.
- **The HELP and SETTINGS targets lay over each other by four pixels** on the title, since each
  reaches four past its plate. `HUD.helpGap` is 8, and they meet.

On an emulated phone the plate's target is 49.1 to 54.9 CSS pixels square and the help's three
are the same. **Cost:** the fullest page is 3,634 rectangles and about 45 microseconds a draw in
Node; in a dry page a frame's readouts took 0.28 to 0.42 ms with the help open and 0.31 to 0.45
shut, so nothing is painted once. The dry check is in the full check's list after the pad's.
Stills looked at by whoever merged: pages 1, 2, 6 and 11, the title at a phone's size and the
pause, among the 42.

### The landing

`npm run land` on the branch with `main` at `1a07ad7` merged in: 70 checks of 70 held, in 115 min
4 s, on the GPU, behind another session's landing run and not beside it (the quick check 10 min
23 s, `help` 58 s, `phone` 7 min 40 s, `house` 3 min 7 s, the two lenses 15 and 19 min). `main`
moved while it ran (`9444ed8`, the fallback that chooses itself), and was merged in again: two
conflicts, each the same list with a check added by both sides (`package.json`'s quick check and
its line in `CLAUDE.md`), both kept. On that merge the whole landing run was not made again; the
quick check and what holds the page were, alone, each held: the quick check (609 s), `house` (410
ok), `settings` (164), `phone` (672), `pad` (68), `help` (43 ok lines, its 52 checks), `fault`
(92 of 92), `panel` (50), the release in a page (40), and level one's play on the GPU on each
liquid (22 and 22).

**Not verified:** it moving (every picture looked at was a still, in headless Chromium); any
phone, Safari or real pad; a frame's cost with the help open on the GPU (the dry page's readouts
alone were timed); and whether the words are friendly and the eight new pictures read, which is
part 4. A builder's stills and counts were looked at again by whoever merged; nobody has read it
as a player would.

**A follow-up, named and not built:** the help opened from a pause is not marked in the session's
recording, so the watch report cannot say a player went to read it.
