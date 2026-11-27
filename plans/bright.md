# Bright: the title picture while it loads, the name Aquaclysm, and sun outside with lamps inside

State: done, 2026-11-27: part 5, colours said once, was built as part C of `plans/finale.md`.

Read against `main` on 2026-11-18. The eight landed on 2026-11-15, the last at `9945805`. Part 5 is as it was: `src/fx.js` still keeps a palette of its own, `createLiquid` takes no colours, and the `rgba()` written where it is used is still there. The three faults of Floodgate's shaft this line used to speak of are overtaken: the shaft was rebuilt without the freeze tool on 2026-11-18 (`2d568a5`, `plans/playtest.md`), so what is said below of a frost press in it is how it was.

On branch `bright`, from `juice` at 042090e. Parts 1 to 3 were agreed by the user on 2026-11-14, and
parts 5 to 9 later the same day, in the harness's plan file; this is the copy that is ticked.

## Context

The user made a title picture, a bright painted cartoon lettered Aquaclysm, and asked for it to be
shown while the game loads and for the game's graphics to be brought towards it. The game (folder
`water`, Sluice in its code) is dark lamp-lit pixel art at 480 by 270. Decided by the user on 2026-11-14:

- **Bright pixel art.** Still pixel art at 480 by 270.
- **The name Aquaclysm, where it shows.** Saves, settings and the code's names stay `sluice`.
- **The loading picture fades when the game is ready,** after at least a second or so.
- **Look D** of the sheet (`tmp/bright/sheet.png` in the `bright-sheet` worktree): a sunny world with a dark outline.
- **Sun outside, lamps inside.** Look D "loses some of the dynamism of the lighting from the old
  cave". So each chamber of a level says whether it is open to the sky. Open ones get look D; shut
  ones keep the dark cave with its lamps, shadows and shafts. Daylight is a live number, so that a
  mechanic can move it later. No new mechanic in this pass.

## Where it stands (2026-11-14, branch `bright` from `juice` at 042090e, nothing committed)

- **Parts 1 and 2** (the loading picture, the name): the builder was stopped part-way when this
  session went back into plan mode. Part 1 is built and its own checks are green, but eight older
  checks of `tools/house.mjs` now fail: tools that press a key the moment `window.sluice` appears
  have it taken by the picture, which holds the input until the first frame is drawn. **The fix
  decided:** `window.sluice` is published at the end of the first `frame()`, straight after the
  picture is told the game is ready, so the sign every tool already waits for means "a frame has
  been drawn" and no tool changes. Part 2 is not started. The same builder is sent on with this.
- **Part 3** (the look sheet): done, and D chosen.
- **Measured on the mock of D:** `tools/drawn.mjs` fails 7 checks (half pixels, an empty rectangle,
  a colour not in the palette, and four that count gold rectangles); `tools/shapes.mjs` fails 5 of
  47 pairs (frost twice, the wheel twice, the gold mark), every one from lifting the old colours'
  values; `tools/sparks.mjs` holds. On `juice` the most rectangles in a frame is 627 of the 700 ceiling.
- **The light pass already knows where in the level each pixel is** (`wp`, `src/post.js:629`), and
  its texture's alpha is unused: daylight can be worked out there and carried to the scene pass.

## Built, and not yet checked (2026-11-14)

The user asked for the checks to wait until the end, so that the new look could be played as soon
as it could be, and for the work to be split across agents on Opus. So the order above was not
kept, and no box below is ticked: a box is ticked when its check is green, and none has been run
since. What is built, each seen running on the GPU and in pictures and no more than that:

- Parts 1 and 2, the loading picture and the name. `tools/house.mjs` was green before the name
  went in and has not been run since; `tools/phone.mjs` has not been run. Three `fresh()` helpers
  in `tools/house.mjs` now add `hold=0`, which is a change to an existing check, to be looked at.
- Part 6 in part: `src/places.js` and every level's `sky`. No lint rule, no check, no grep in `tools/rules.mjs`.
- Part 7, the sunny world, painted by place. Level one's box is its whole inside, not as the
  Decisions below proposed: it is one open shell, and a dark pit in it would end the sky in mid-air.
- Part 8, daylight in the post pass, blended for each pixel, with `P.day`.
- Of part 9: the outline (`src/ink.js`), the other levels' boxes and the title's name in two
  colours. The outline adds about 500 rectangles a frame and passes `DRAW.rectsAFrame`, left at 700.
- Not built: part 5 (colours said once), every new check, the docs, the passes.

Added after the user played it, and outside what was planned above:

- **Floodgate's first room is rebuilt.** The user found it impossible, unclear and no fun, and asked
  why the tub's walls swung: its cup and curtain were hatches used as walls. It now teaches one
  thing, plugging a leak: a glass shaft with a door at its foot holds a puddle, one press freezes
  its drain, and the flood carries the player to the ledge. The cup, the curtain, the sunken tub
  and the corridor's gate are gone, and a wall picture shows the press. Still being trialled on the
  liquid when this was written. The level's `stages`, `proof()` and `tools/plays/three.mjs` are owed.
  As it was left (GPU, real controls): one press from the shaft's floor carried the player to the
  ledge 18 times in 19; the one miss was a press against the left lip that left a slow leak. From
  the press the ledge is reached in 7.9 to 9.3 seconds, and the frost stands 25. A press from a
  low hover was not measured on the last layout. The shaft is two tiles wide, fed by a pipe.
- **The menus are simpler, and a touch reaches them.** On a phone no touch on a drawn button ever
  landed: it was measured on a canvas the post pass hides, so every tap was a tap on nothing (the
  phone's checks run dry, where nothing is hidden). Touches are measured on the frame. The title
  is a grid of level buttons, the pause and the cleared screen are buttons (NEXT, AGAIN, MENU),
  a touch that is on no button does nothing, and `menu()` goes back to the title.
- **Ice and frost are redrawn** to read in sun and in cave: an inked edge from the field's cells,
  a whiter face, and frost that greys and breaks up as it thaws; `rime` and `rimeShade` in the
  palette, and a day value for the ice's light in `P.day`.

## Checked, and landed (2026-11-15)

`main` was merged in (level five, the stuck hunt, the pilot), and then the checks were run and
mended at their causes:

- `tools/plays/three.mjs` and the level-three block of `tools/wander/check.mjs` are rewritten for
  the shaft, and level three's medals set again from a clean run (gold 112, silver 176, bronze 235).
- `tools/lens.mjs` hung, waiting for `window.sluice` with every frame held; it runs one frame
  first. It now holds each number live where it is for, the cave's on level five and the day's on
  level five under a made-up sky, and lets the paused picture come to rest before it is used.
- The flap's and tipper's picture checks tell ink from the rest. `tools/house.mjs` reads the levels
  from the registry. A level's `sky` is linted, and `tools/rules.mjs` holds that the game, the parts
  and the proof never read it (seen failing with a read put into `src/returns.js`).
- The outline was cut from 1180 rectangles a frame to 680, the same picture to the pixel at all
  three tiers against the commit before it.
- `npm run full` on the CPU adapter: one run green up to `tools/lens.mjs`, which failed on the
  unsettled picture; then, with that mended, `tools/lens.mjs`, every `tools/kinds/*/liquid.mjs` and
  `tools/play.mjs` green. It was not run again from the top.

Not done, and said:

- **Part 5, colours said once, is not built.** `src/fx.js` keeps its own palette.
- **Floodgate's shaft:** a press in about the first seven seconds leaves a slow leak; one in two made
  the moment the player sinks back fails; standing still lifts the player onto the stream. The play
  waits round the first two. A mend that stood the trap full with pools cured both and left a puddle
  that floats the player, and was not kept. To try next: the chamber and slots stood full and not
  the riser, with the riser made smaller.
- The pass's pictures: the levels were looked at as they were built, on the GPU, not all five
  again at the end at both sizes, and no kind in its own made-up level in sun. `tools/perf.mjs` was
  run on the branch and is within its budget; it was not run against `juice`.
- Nothing was tried on a phone or a pad. Level five has no sky.

## Part 1: the loading picture

**What.** `art/title.webp` (the user's file, as given) fills the frame from the first paint. It
goes when the game has drawn its first frame and the picture has been seen for `LOAD.hold`
(1.2 s), fading over `LOAD.fade` (0.4 s) into the title's level list, and is then taken off the page.

**Files.**
- `art/title.webp`: the user's picture, 1672 by 941, as they gave it.
- `index.html`: `<img id="loading" src="art/title.webp" alt="">` in `#frame` after `#screen` and before `#msg`, so a message is always over it; `position: absolute; inset: 0; object-fit: cover; pointer-events: none`, not pixelated.
- `src/loading.js` (new): the rule alone, no page. `LOAD = { hold, fade }` and `createLoading({ hold, fade })` with `seen(t)`, `ready(t)`, `press(t)`, `fail()`, `at(t, motion)` giving `{ state: 'waiting' | 'up' | 'going' | 'gone', opacity }`. `holdFrom(query)` reads `?hold=N` as if anyone wrote it (finite, 0 to 10, else the default).
- `src/main.js`: wires it. `seen` when the image has loaded, `ready` at the end of the first `frame()`, `fail()` in the two places `#msg` is shown and on the image's `error`; sets the opacity each frame from the frame's own clock and removes the element at `gone`. `onKey`, `onTap`, `onPad` and `onDrag` are not passed to the shell while it is up: they call `press`. The backtick and `onFirstTouch` (sound) are as they were. `sluice.loading` joins the test API.
- `serve.mjs`: `.webp` is `image/webp`.
- `tools/browser.mjs`: `open()` adds `hold=0` unless asked `loading: true`, as it adds `play` unless asked `title`. No other tool changes.

**Acceptance criteria.**
1. On the title, the picture's box is the frame's box to the pixel, served as `image/webp`, at 960 by 540 and at a phone's 667 by 375 and 844 by 390.
2. It is up until the first frame is drawn and it has been seen for the hold, then fades and is gone from the page; a press after that starts the level as before.
3. While it is up no key, tap, pad button or drag reaches the shell. A press once the game is ready begins the fade at once; one before it does nothing.
4. The game never waits for the picture: one that has not arrived when the game is ready, or fails to load, is never shown, and no broken-image mark is.
5. The no-WebGPU message and the unknown-level message are never under it.
6. With `?play` there is no picture. With motion still the fade is a cut; with less, half as long.

**Edge cases.** Four states: only the title is under it (`?play` has none); pause on a hidden tab
still works under it. Two clocks: the hold and fade run on the frame's clock, never the game's.
Three ways to run and `?flat`: the same in each. Phone: under the rotate card when upright; its
address is relative, so `tools/phone.mjs`'s sub-path holds. Restart and a change of level do not
reload the page: not reachable. Persisted shape, sensors, events, lights, tiers, the proof: not reachable.
`LOAD` is not lent to the tuning panel: it is over before a panel can be opened.

**Checks, written first and seen failing.**
- `tools/loading.mjs` (new, Node, in `npm run check`): the rule with made-up times. Criteria 2, 3, 4 and 6, `holdFrom` with rubbish, and that `gone` is never left.
- `tools/house.mjs`, a section "the loading picture" in dry mode with `loading: true`: criteria 1 to 6 in the page, with the real keys; the image refused by `page.route` for 4; `?level=nope` for 5.
- `tools/phone.mjs`: its box at both phone sizes.
- Mutation: the input guard taken out, the image put after `#msg`, the hold made nought: each fails its check.

## Part 2: the name

`Aquaclysm` in `index.html` (`<title>`, `apple-mobile-web-app-title`), `manifest.json` (`name`,
`short_name`; its `id` stays, so an installed game is the same game), `src/hud.js:241` (the
riveted sign, `HUD.nameCell` 7 so nine letters stand clear of a phone's top buttons), the
`serve.mjs` line, and the headings of `README.md` and `CLAUDE.md`. Kept: `sluice.save.v2`,
`sluice.settings.v1`, `sluice.panel.v1`, `window.sluice`, the package's name, the repository.

Check first: `tools/phone.mjs:650` moved to `Aquaclysm` and seen failing; `tools/house.mjs:404`
(the name's lit pixels) and `tools/phone.mjs` (buttons clear of the readouts) stay green.

**Decided since (2026-11-14):** `window.sluice` is published at the end of the first `frame()`,
straight after the picture is told the game is ready, so the sign every tool waits for means a
frame has been drawn; `tools/browser.mjs` waits for nothing new.

## The restyle: what is built

**The rule of it.** Nothing the cave is drawn in changes: the nineteen colours keep their values,
`paintFar`, `paintMid`, the dark brick and the mossy rock stay, and the post pass's numbers stay.
The sunny world is added beside it, and a level's `sky` says where each is. A level with no `sky`
is, until the outline lands, the picture it is on `juice` to the pixel.

### Part 5. Colours said once, and the new ones

- `src/palette.js`: new keys for the sunny world, from the mock (sky in four bands, cloud shade,
  far and near tank tones, sandstone in four, stone in four, soil in two, grass in three, a pink
  petal, rust in two, `ink`). No two keys share a value: what is white is `C.white`.
- `src/fx.js` reads `C` and loses its private copy of seventeen colours.
- `src/liquid.js` is handed the water's four colours (`createLiquid(canvas, { software, colours })`); `src/main.js` hands them from `C`.
- The `rgba(...)` literals in `src/hud.js`, `src/settings-screen.js` and `src/draw.js` are built from `C` by the `see(hex, alpha)` the pictures already have, moved to `src/palette.js`.
- **Checks:** `tools/drawn.mjs` gains "no two keys of the palette are one colour", seen failing; `tools/drawn.mjs`, `tools/shapes.mjs`, `tools/sparks.mjs`, `tools/hear.mjs` untouched and green; `tools/lens.mjs --gpu --against 042090e` holds the picture to the pixel (nothing seen has changed).

### Part 6. A level says where it is open to the sky

- A level's `build` may return `sky: [{ x, y, w, h, light }]`: boxes in tiles, eight at most, `light` from 0 to 1 (1 if not said). None means all cave.
- `src/places.js` (new, no page): `DAY = { dusk }` (how far daylight eases in at a box's edge, in pixels) and `daylightAt(level, px, py)`, from 0 to 1.
- `sky` is optional and is not added to `LEVEL_HAS` (`src/level.js:44`): `tools/rules.mjs:662` would then ask it of every made-up level. `placeOf(level)` (`src/pictures/place.js:22`) gives it to the drawing as `place.sky`.
- **It is the picture's alone.** `src/game.js`, `src/parts/` and `tools/reach.mjs` never read `sky`; `tools/rules.mjs` greps for it, as it does for a kind's name outside the kit.
- A lint rule (`tools/lint/`, with a made-up level that breaks it): a box lies inside the level, there are no more than eight, and `light` is from 0 to 1.
- **Checks:** `daylightAt` in Node with made-up boxes (deep inside is 1, a tile outside is 0, monotone across the edge, two boxes that meet leave no seam); the lint rule silent put right; `npm run check` green.

### Part 7. The sunny world, drawn once

In `src/draw.js`, all of it painted once in `createArt`, ported from the mock and put right against `tools/drawn.mjs`:

- `paintSky` and `paintWorks`: the sky's bands, clouds and far tanks, and the nearer tanks, railed in orange. `drawBack` draws the cave's far and middle layers as now, then for each `sky` box on screen copies that box's part of the sky layers over them, at their own parallax (two copies a box).
- The wall, the rims, rock and metal are painted by place (`daylightAt` at the tile): sandstone, stone blocks, turf with soil under it, flowers, and rust trim on a vessel's rim where it is open; exactly as now where it is shut.
- Level one is given its boxes (see Decisions) so there is something to look at.
- **Checks:** `tools/drawn.mjs` green as it stands (whole pixels, the palette, the allowed calls, the ceiling: the most in a frame is written down before and after); a new check there that a level with no `sky` draws the rectangles it draws on `juice`, and one with a box draws sky colours inside it and none outside.

### Part 8. Daylight in the post pass

- `P.day` in `src/post.js`: the day's value of each number that differs (ambient, the share of a lamp's light that shows, haze, shaft, bloom and its threshold, vignette, mist glow, the water's body and foam), from the mock.
- The light pass is handed the boxes on screen each frame (view pixels and `light`), works out `day` for each pixel, blends the ambient and the lamps' share by it, and carries it in the light texture's alpha to the scene pass (`src/post.js:826`). Numbers that are the whole screen's are blended by one number a frame, the share of the view that is in daylight.
- Found in the survey, and to be built round: `bloom` and `vignette` reach the last pass as `override` constants, whose pipeline is rebuilt when one changes, so they are not blended a frame at a time as they stand: they become uniforms of that pass, or keep one value. Every new number of `P` is in `LOOK` or is such a constant, or `tools/panel.mjs:283` fails. The frame's uniform has room from slot 29.
- `post.draw({ ..., sky })`; `sluice.daylight` in the test API (the boxes, and the share of the view). Daylight is at every tier.
- **Checks:** `tools/lens.mjs` gains a scene in daylight: a pixel deep in an open box is lit as day and one deep in a shut chamber as the cave is on `juice`; every `day` number halved changes the picture; the old knobs are still held live in a shut chamber; `--against 042090e` on a level with no `sky` holds to the pixel at all three tiers.

**Then the work stops for the user to look:** level one, sun and cave joined, on the GPU at 960 by 540 and a phone's 844 by 390, at the three tiers. What they say settles the join before the outline and the other levels.

### Part 9. The outline, the other levels, the title, and the pass

- **Ink.** Painted once: a pixel of `C.ink` along every edge of rock, metal and the like that faces open air. Each frame: hatches, every part's `front()` and the player are drawn twice through a wrapping context, first every opaque rectangle grown by a pixel in ink, then as they are. The three pictures that copy a sprite painted once (`flap`, `tipper`, `wheel`) ink it when it is painted. Flames, sparks, glass and anything else see-through are not inked. Only `well` keeps a memory when drawn, by the game's clock, so a second drawing in a frame changes nothing: a check holds that. `DRAW.rectsAFrame` is moved to what is measured, and the commit says so.
- Found in the survey: the wrapper lives in the stage (`drawFront`), not in a picture, since `tools/kinds/drawn.js` allows a picture only `fillStyle` and `fillRect`; `paintRims` already paints a dark rim behind the water and must not double with the ink; the hatch checks (`tools/drawn.mjs:553`) count every rectangle in a tile's box; the ceiling has been as high as 696 of 700 with more kinds in the made-up levels.
- **Checks:** in `tools/drawn.mjs`, over the two-of-everything levels: in front of the liquid, no clear pixel beside an opaque one is anything but ink; drawing twice writes nothing and the same states still draw the same rectangles; `tools/shapes.mjs` green with its thresholds untouched.
- **The other levels' boxes** (see Decisions), **the title's name in two colours**, the player's pack in orange.
- **Docs:** `CLAUDE.md` (Layout: places and the two worlds; Edge cases: a new thing is right in sun and in cave; Commands), `README.md`, `plans/great.md` and a line in `plans/juice.md` saying the dark cave is now one of two places.
- **The pass, once:** `npm run full` on the CPU adapter with nothing else running; every new check seen to fail with its bug put back; `tools/perf.mjs` against `juice` on the GPU in a sunny scene and a cave scene; pictures of all four levels and the title at 960 by 540 and `--phone --size 844x390`, and each kind in its own made-up level in sun, every one looked at.

## Decisions

- **Which chambers are open.** My proposal, changed by a line each: level one open but for the pit, the well and the secret shaft; Coldstore shut but for its start room; Floodgate open in its first rooms and its far bank, shut in the hall; Undertow shut, a flooded works, with its last room open. Level one is shown after part 8, the rest in the pass.
- **Parts keep their colours.** The mock lifted every old colour; with caves kept, the old values stay, so no pair in `tools/shapes.mjs` moves. A part that reads too dark in sun is put right at the look, and listed.
- **The page round the frame stays dark,** and the icons as they are: `tools/phone.mjs` holds both.

## Edge cases

Four states and two clocks: the sky is still, painted once. Three ways to run and `?flat`: the
drawing and the outline are the same in each; daylight is the post pass's, so `?flat` and `?dry`
show the sunny art unlit, as they show the cave's. Three tiers: daylight at each. Twenty-four
lights: unchanged; a lamp in sun is a lantern. A state told by shape: pairs unchanged. A moving
solid, late sensors, the proof, sound, the persisted shape, the controls: not reachable. A new
kind: its made-up level is looked at in sun and in cave.

## Performance risk

The outline about doubles the rectangles drawn in front of the liquid: measured by
`tools/drawn.mjs` and by `tools/perf.mjs` against `juice`. The light pass gains a loop of eight
boxes a pixel at a third of the size; the scene pass one read it already makes. No budget has a
baseline here: the cost is said, and that a frame still fits headless on the GPU.

## How it is built

One builder at a time on `bright`, in its worktree, on `sonnet`, a part to a brief; this session
checks each hand-back against the files and looks at the pictures. Nothing is committed, merged or
pushed until the user says. The `bright-sheet` worktree is removed once part 7 has taken what it
needs from the mock.

## Parts

- [x] 1. The loading picture. `node tools/loading.mjs`, `tools/house.mjs`, `tools/phone.mjs`.
- [x] 2. The name. `tools/phone.mjs`, `tools/house.mjs`.
- [x] 3. The look sheet, put to the user: D chosen, with sun outside and lamps inside.
- [x] 4. The pass for parts 1 and 2: `npm run full`, the mutations, the pictures.
- [x] 5. Colours said once (2026-11-27, as part C of `plans/finale.md`). `tools/drawn.mjs`, `tools/lens.mjs --gpu --against 4d62126`.
- [x] 6. A level's `sky`. `daylightAt` in Node, the lint rule, `tools/rules.mjs`.
- [x] 7. The sunny world, drawn once. `tools/drawn.mjs`.
- [x] 8. Daylight in the post pass, and level one shown to the user. `tools/lens.mjs`.
- [x] 9. The outline, the other levels, the title, the docs, and the pass.

## Not held, and said now

- How the join between sun and cave looks is unseen: no mock was made of it. Part 8 ends by showing it.
- The player is still the white-suited figure. Making them the kid on the picture is worth doing, and is not in this pass.
- A light mechanic (a shutter that lets the sun thaw ice, lamps lit by a wheel) is a pass of its own; `light` on a box is what it would move.
- Nothing is known of the cost on any phone.
