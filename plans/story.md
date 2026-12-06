# The story: painted comic pages, staged by code

State: built, parts 1 to 4; part 5 is the user's. Agreed 2026-12-04; the user said the same day "build part 1 while I paint", and gave the arrival page
repainted to _The paintings_ below (`art/story/arrival.webp`, 1672 by 941, 379 KB, four square panels: x 9 to 829 and 843
to 1663, y 10 to 463 and 477 to 927). Part 1 landed 2026-12-05: its landing run held every check, 70 of 70 in 116 minutes on the GPU. Part 2 built 2026-12-05 (`7a29af3`): its landing run held 71 of 73 in 123 minutes; `play:nine` and `piece:tipperThrow` failed, each failed 1 of 3 alone, and counted turn about with `main` the tipper's piece failed 1 of 4 on the branch and 3 of 4 on `main` and level nine held 12 of 12 on each (_What is not held_ in `CLAUDE.md`). All six pages are painted and in `art/story/`. Part 3 built 2026-12-05 (`fe3d10e`) and part 4 (`dd580e9`: every page's corners within 1.41 pixels of the table's, coldstore's bent gutter said and not fitted). Parts 2 to 4 landed together 2026-12-05: their one landing run, of `bdbe2f1`, held every check, 72 of 72 in 127 minutes on the GPU, `play:nine` and `piece:tipperThrow` among them. The coldstore page is painted too (kept in `tmp/story/` of the main checkout with its measured panels, for part 3).

## Context

The game is complete and fun, and the user wants a more compelling reason to play: a story. Three styles were tried as
throwaways on 2026-12-04 (code-drawn pixels, a code-drawn cartoon, the cartoon made pixels) and refused as too far from
the title painting. The fourth was agreed ("That's spot on. I love it."): **the user paints a whole comic page in the
title's style, and code stages it**: each panel is cut from the page along its gutters, lands on its beat, moves a
little inside its frame, and a camera travels panel to panel and pulls back to the whole page. The throwaway that
proved it is `tmp/strip/comic.js` with `tmp/strip/art/arrival.webp` (ignored by git; its maths is the starting point).

Chosen by the user, 2026-12-04:
- **When:** at the story's turns, about six pages, not between every level.
- **Premise:** a works to wake. The works has gone quiet and the land below is dry; the hero restarts it part by part.
- **Replay:** a STORY button on the title shows the pages a player has unlocked; a page plays by itself only once.
- Wordless, as the game's lessons are.

## What is built

### The pages and when they play

A page is one entry of a table and one image. A page plays **before** a level is first started from the title, or
**after** a level, when its cleared screen (or the last screen) is left by NEXT or MENU. Never mid-level, never on AGAIN.

| id | plays | subject (the user's to paint and to change) |
|---|---|---|
| `arrival` | before `one` | the hero comes to the silent works |
| `coldstore` | before `two` | the twin burner and the magnet, waiting in level two (moved from after it, 2026-12-05: the user, "the player has collected the tools in it already") |
| `undertow` | before `four` | the flooded cistern, the packs turned over, the dive (added 2026-12-06 with greenhouse and hoist: the user, "There are many levels between the first two and the next one") |
| `spillway` | before `six` | the block, and the first water down the tall works (moved from after it, 2026-12-05: the user, it "seems to show the box after the player first uses that mechanic") |
| `greenhouse` | before `nine` | a shoot watered, a ladder of leaves up the shaft |
| `glacier` | before `eleven` | the ember, waiting in level eleven (moved with coldstore) |
| `hoist` | before `fourteen` | the hall of machines, a bucket filled and thrown, the lift ridden |
| `summit` | before `seventeen` | the foot of the last tower |
| `ending` | after `seventeen` | the great valve thrown, water reaches the land below |

The gifts sit in levels two, eleven and seventeen (`kind` entries in `src/levels/two.js`, `eleven.js`, `seventeen.js`),
so "one page a gift" is three levels, not four. Only `arrival` exists as a painting. **A page with no image on disk is
left out of the table**, so the feature lands with one page and grows by one entry and one file at a time.
`arrival.webp` as painted shows the works gushing and is 3:2: it ships as it is and is swapped when repainted.

### New files

- **`src/story.js`**, pure, runs in Node. `PAGES` (the table: `id`, `art`, `size`, `before` or `after`, `panels`,
  `back`, `length`); `pageFor(moment, levelId, seen)`; the seen record under its own key **`sluice.story.v1`**,
  `{ v: 1, seen: [id, …] }`, with `cleanStory`, `loadStory(store)`, `noteSeen(seen, id, store)`. A key of its own
  because `writeRecord` in `src/save.js` drops every field it does not know. Read back as if anyone wrote it; a null
  store (storage refused) means every page plays each visit and nothing throws.
- **`src/comic.js`**, pure, no browser global at module level. The staging, taken from `tmp/strip/comic.js`:
  `stage(page, t, motion)` gives the camera's view and, for each panel, whether it has landed and its inner transform;
  `drawComic(ctx, image, page, t, motion)` draws it; `comicKey`, `comicPad`, `comicTouch` say what a press means, shaped
  as `helpKey`, `helpPad`, `helpTouch` in `src/help-screen.js`. A panel's inner motion is plain data: one of four named
  presets (`slide`, `push`, `land`, `jolt`) with a focus point, never a function. Its numbers are one knob object, `COMIC`.
- **`art/story/<id>.webp`**: the paintings. `listShipped` in `tools/ship.mjs` already takes all of `art/`.
- **`tools/story.mjs`**, Node, in the quick check. **`tools/story/dry.mjs`**, a real page in dry mode.
  **`tools/story/measure.mjs`**, by hand: finds a painted page's white gutters and prints its `panels` polygons, with a
  picture of them drawn over the page in `tmp/story/` to check by eye.

### Changed files

- **`index.html`**: a `<canvas id="comic" hidden>` in `#frame` after `#screen`, with no `image-rendering: pixelated`.
  No existing canvas can show a painting sharper than 480 by 270 (`#hud` is 480 by 270 and `#screen` belongs to the GPU).
  `tools/house.mjs:743` holds `#loading`'s neighbours and is changed to name `comic` before it.
- **`src/shell.js`**: `comic: null`, `tell(id, then)` and `untell()`, beside `help`, `guide`, `unguide`: **no state of
  the shell**. Allowed on `title` and `cleared` only, never over the settings or the help; `to()` clears it; `answer`,
  `pad` and `touch` ask the comic first. `then` is what was pressed (`'start'`, `'onward'`, `'menu'`) or null for the
  title's STORY button.
- **`src/main.js`**: owns the canvas (backing size the frame's CSS box times the device's pixel ratio, 1920 by 1080 at
  most), loads a page's image on demand, and in `act`: on `'start'`, `'onward'` or `'menu'`, if `pageFor` gives an unseen
  page whose image is decoded, `shell.tell` it; when it ends or is skipped, `noteSeen` through `store()` and carry on
  with `then`. The comic's clock is the shell's, held while a phone is upright as the curtain's is; `game.time` stands.
  An image that fails to load, or a throw while drawing, closes the comic and carries on: it costs only itself (its own
  `try`). `?story=0` turns auto-play off. Test API: `sluice.story` (`{ open, id, t, of, seen, pages }`) and
  `sluice.tell(id)`; `sluice.skip()` already calls `act('skip')` and leaves a comic too.
- **`src/hud.js`**: the title's STORY plate, shown once a page has been seen, placed as the HELP plate is
  (`HUD.helpGap`'s lesson: two targets meet and never overlap). The comic's own SKIP plate is drawn with the existing
  `button` and `target` of `src/settings-screen.js` onto a 480 by 270 layer copied over the comic unsmoothed, so its
  target is in hud pixels like every other.
- **`src/settings.js`**: `KEPT` gains `KeyT: 'story'` (refused to a control, as H and B are; a kept settings record
  with a control on T reads as one with a control on H does). A pad opens it with a button free on the title (`select`
  first; the builder reads `pad` in `src/shell.js`).
- **`tools/browser.mjs`**: `open()` adds `story=0` unless asked `story: true`, exactly as it does `curtain=0`, so no
  existing tool that starts from the title meets a comic. `openLab` the same.
- **`tools/touched.js`**: `src/story.js` and `src/comic.js` join the "page round the game" rule; the two new tools get lines.
- **`package.json`**: `tools/story.mjs` in `check`, `tools/story/*.mjs` in the `node --check` globs, `tools/story/dry.mjs` in `full`.
- **`tools/phone.mjs`**: the comic's SKIP and the title's STORY plate held to 48 CSS pixels, none over another.
- **`CLAUDE.md`**: Layout, Commands, the test API, an Edge case ("a page is an entry and an image"), What is not held.

### How it behaves

- **Controls.** Enter, Space, a pad's A or a tap on the page: if panels are still to come, show the whole page at once;
  if the page is whole, leave. Escape, a pad's B or the SKIP plate: leave at once. Nothing answers for the first 0.4 s,
  so the press that started a level does not skip its page. R, P and the controls of play answer nothing; M and F as everywhere.
- **The STORY button** opens the first seen page; left and right step through the seen ones; leaving goes back to the title.
- **Motion.** With motion still the page is whole at once with no camera, pop, flash or shake, and waits for a press;
  with less, shakes and pops are halved. Every shake, flash and pop is multiplied by the motion number.
- **Sound.** Nothing new: what plays on the title or the cleared screen plays on. A sound for a panel landing is not built.
- **The recorder** is told `mark('story')` when a page opens during a run. No new way a run ends.
- **A release.** Each page is held to 500 KB (`art/title.webp` is 362 KB). Six pages add up to about 3 MB to an install
  that now sends about 1.7 MB, and the worker fetches all of it before it is ready. That is the cost of the feature.

## The paintings (given to the user 2026-12-04, who will repaint `arrival` to it)

- **The page:** exactly 16:9, 2560 by 1440 (1920 by 1080 at the least), PNG; it is made a webp here. Whether 500 KB
  holds at that size is found on the first page, and the bar is changed by that count if it does not.
- **The panels:** four, two over two, read left to right and top to bottom, each near 16:9 so that it fills the screen
  when the camera is on it. Four straight sides each; the gutters may slant by up to about fifteen degrees.
- **The gutters:** pure white, one width throughout (about 24 pixels at 2560), and the same white round the page's edge.
  Nothing crosses a gutter: no figure breaking its frame, no panel laid over another, no inset.
- **Safe area in a panel:** faces and whatever the panel is about lie in the middle 80 per cent of its width and height
  (a panel grows by up to a fifth and slides inside its frame), and nothing that matters in its bottom sixth at the right
  (the SKIP plate lies there). One plain subject a panel: on a phone the whole page is about 700 pixels wide.
- **No lettering.** Marks such as "!!" are fine.
- **The hero** is the title's, with one pack on `arrival` and two from `coldstore` on. **Water** is in no panel of
  `arrival`, and there is more of it page by page.

## Parts

Each is built by a `builder` agent on `sonnet` in a worktree, test first, and merged by whoever holds the session.

1. **The rules in Node.** `src/story.js`, `src/comic.js`, `tools/story.mjs`, `art/story/arrival.webp` (copied from
   `tmp/strip/art/`), its `panels` taken from `tmp/strip/comic.js`. Check: `node tools/story.mjs`.
2. **The page.** `#comic`, the shell's `tell` and `untell`, `main.js` for a `before` page, `?story=0`,
   `tools/browser.mjs`, the test API, `tools/story/dry.mjs`, `tools/house.mjs`, `tools/touched.js`. Check:
   `node tools/story/dry.mjs`, then `npm run land`.
3. **After a level, and the title.** `after` pages on NEXT and MENU, the STORY plate and its gallery, `KeyT`, the pad,
   `tools/phone.mjs`, `tools/settings.mjs`. Check: `node tools/story/dry.mjs`, `node tools/phone.mjs`, `npm run land`.
4. **Adding a page.** `tools/story/measure.mjs`, and `CLAUDE.md`. Check: it prints `arrival`'s polygons within two
   pixels of the table's.
5. **The user's.** Paint the pages (16:9 fills the screen; any shape is shown whole with bars), watch each one, and say
   whether the staging and the timing are right. Each new page is a small landing of its own.

## Verification

- **`node tools/story.mjs`** (Node, seen to fail with each bug put back): every id unique and well-formed, every level
  named is in `EVERY`, every image is on disk and 500 KB or less, every panel's polygon lies inside its page, beats in
  order; rubbish read back as a seen record gives an empty one; `pageFor` gives a page once and never after it is seen;
  with motion 0 every panel is present at 0 s and the view is the whole page; at the page's end the whole page is in
  view at any motion; what each key, pad button and touch means; the shell tells from `title` and `cleared` and nowhere else.
- **`node tools/story/dry.mjs`** (a page, dry mode, opened with `story: true`): with fresh storage, start on level one
  opens `arrival`, `game.time` stands, `#comic` is shown and not pixelated; Enter shows it whole, Enter again plays the
  level; started again, no page; reloaded, still none; storage made to refuse, the page plays each time and nothing
  throws; the image made to fail, the level starts with no page and no fault; with `story=0` nothing plays; the STORY
  plate appears and replays it; a made-up `after` page plays on NEXT and on MENU and not on AGAIN; with motion still
  the page is whole at once. `--shots <dir>` at 960 by 540, a phone's 844 by 390 and a window of 1500 by 900.
- **`npm run land`** green on each part, on the GPU, alone on it.
- **Looked at** as the `--shots` stills by whoever merges. **Not verified by any tool or agent:** whether it is good to
  watch moving, any phone, any Safari, a real pad, and how long an install takes with the pages in it.

## Not planned

- A page in the middle of a level, at the moment a gift is picked up.
- The ending page before the curtain's climb: it plays when the last screen is left.
- Layered paintings (a hero that moves across a background, water that pours): pages are flat.
- Words, speech bubbles added by code, sound for the comic, a page for a bonus level.
- A seen page in the save or the recording's shape: neither changes.
