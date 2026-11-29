# The finale: Sluice, and the loose ends

State: done, 2026-11-29: all eleven parts; the last, E, was the user's play of Sluice.

Agreed by the user in plan mode on 2026-11-27, drawn up that day from `main` at `4d62126` on Fable 5.2 (the house rule says a plan is
made on `opus`; the session could not change its model, said so, and the user did not switch). The user asked for "planning the last
pieces", and chose "Sluice and loose ends". W, this file and the books, landed the same day.

## Context

Sixteen levels are on `main` and live. One level is still planned: **Sluice**, the finale `plans/eleven-to-fifteen.md` drew as L15 on
2026-11-21 and the user parked on 2026-11-24. It is now level **seventeen**, and its drawing predates what levels eleven to sixteen
found. Beside it are loose ends no plan holds as a part: a leak in level twelve, two checks that fail now and then, a tool owed since
level four, stuck hunts and looks not on record, stale books, and the slow machine never tried past level ten.

Chosen by the user on 2026-11-27:

- **Accept all as built:** Tidewater's fourth room (asks nothing), Junction's unbuilt vine and quick route, Reservoir's golden gem
  (its door never shuts). With them, decided by me and sayable no: Glacier's third room and Ballast's single block (each measured not
  to work as first drawn), and Reservoir's own tanks from its fourth room on.
- **An ending is decided after the user has played Sluice** (box E). Nothing of one is built before.
- **The slow machine at the very end:** the full check, then levels eleven to seventeen played once each on the CPU adapter (box S).
- **The way down is ridden, in Sluice only** ("Ride, in Sluice only", 2026-11-27, once M had measured that the game as it stood
  carries nobody: 0 of 100). Offered beside it and not chosen: the way down flown, and the rule changed for every level. Part R.

Decided by me, each sayable no:

- **Sluice stays tall** (64 by 180), with no new kind; it assumes the twin burner, the magnet and the ember. "No new gift" stood
  here until M: the ride the user chose is a fourth gift, the keel, taken on Sluice's terrace (part R).
- **The ride's rule is a gift and not a flag on the level:** a level starts with what it assumes whatever the save says, so a gift
  taken in Sluice is held in Sluice alone; and taken at the top, it leaves the climb as every other level plays.
- **Sluice is built last,** after the tool, the lint and the ride's measurement it leans on.
- **`plans/freeze.md` box C is dropped** (its plan is parked and its tool gone); `perf.mjs` is left as it is.

## Parts, in the order they are built

- [x] W. Written down, and the books put straight (2026-11-27)
- [x] T. The water count: a tool that says where each tank's water lies (2026-11-27)
- [x] L12. Tidewater: every room's water counted, the lesson made a rule, the leaks closed (2026-11-27)
- [x] K. Two checks that fail now and then: the tipper's fifth throw, the scales' "none is lost" (2026-11-27)
- [x] C. Colours said once (`plans/bright.md` part 5) (2026-11-27)
- [x] H. The hunts and looks not on record, levels eleven to sixteen (2026-11-27)
- [x] M. The ride measured, before a room of Sluice is drawn (2026-11-27)
- [x] R. The ride's rule: the keel, a gift that lets a stream carry a standing body (2026-11-27)
- [x] L17. Sluice: up, then the ride down (2026-11-28)
- [x] S. The slow machine: the full check, and eleven to seventeen played on the CPU adapter (2026-11-29)
- [x] E. The user plays Sluice, and says whether the game gets an ending (2026-11-29: played; an ending asked for the same day, and planned apart in `plans/ending.md`)

W is the planning session's. T is built first and lands alone. L12, K, C, H and M are then built side by side, each by a `builder`
on Sonnet in a worktree and a port of its own, each writing scratch files under a name of its own; **a count that decides a bar is
run with nothing else on the GPU**. L12, K and C are merged into one branch and held by one landing run; H and M land when green.
L17 is cut when T, L12, M and R have landed. Whoever merges replays what a builder hands back before it lands, pushes `main` (a public
deploy), then reads the live `sw.js` and runs `node tools/offline/dry.mjs --at https://aqua.ooer.com/`. A builder never pushes.

**L12, K and C landed together on 2026-11-27,** as one branch held by one landing run (52 min 38 s on the GPU, after 28 minutes in the
builders' queue): 33 of its 34 checks held, all sixteen plays among them, and `kind:scales` failed, not in the leak K split but in the
swings before it ("at the tuning's speed, 40 pixels a second, the pans swung full tilt to level and back three times throw out four in
a hundred of their water or less": 90 out of 678). Run again alone, the pour by itself: the branch 3 of 5 (95, 0, 21, 39 and 0 out) and
`main` 5 of 5 (0, 1, 7, 0, 3), the branch's five first and a builder's quick check starting a minute into them; then turn about, ten
each, the load printed beside every run (1.6 to 11): the branch 10 of 10 (2, 8, 1, 2, 2, 0, 0, 4, 0, 0 out) and `main` 10 of 10 (1, 0,
0, 0, 2, 0, 0, 0, 0, 0). So 13 of 15 against 15 of 15 alone, and nothing between them counted turn about. The user, told of the failure,
said "If it holds alone, push it"; it was pushed on the turn-about count. **Not known:** what made the swings throw out a tenth of
their water three times in sixteen (the same check did so in a landing run on 2026-11-18, 65 of 787); the two failures alone were
not under the highest load seen, and nothing the branch changes is read by the pans or the liquid. **The queue cost hours:** one
command at a time across four builders, the reruns waited 120 and 88 minutes for 6 and 13 minutes of running.

### W. Written down

Words only; the quick check.

- `plans/finale.md`: this plan.
- `plans/eleven-to-fifteen.md`: its L15 box dropped (`- [-]`, taken up here as L17) and its State line moved to match.
- `plans/great.md`: tick the two boxes sixteen levels satisfy (lines 107 and 114, each with a note); the phone box stays; State line made to agree with the boxes.
- `plans/faster-levels.md`: State line says the owed tool is this plan's T; `plans/freeze.md`: box C dropped.
- `README.md`: its first paragraph ("One level, four mechanisms") and lines 49 to 52 say what the game now is, without a count that goes stale.
- `CLAUDE.md`: the questions accepted above are said as accepted, with the date, where each stands.

### T. The water count

What three builders each wrote and threw away (twelve, fifteen, sixteen), kept. It also pays the first third of the open box in `plans/faster-levels.md`.

- New `tools/water.mjs`, by hand, on the GPU: `--level <id>`, `--from "<stage>"` (a kept state, as `tools/play.mjs --keep` writes:
  `planFrom` and `putBack` in `tools/kept/keep.js`), `--minutes N` (5), `--every <s>` (60), `--speed` (4), `--box name=x,y,w,h` in tiles.
  The game runs on from the kept state with nobody playing, and at each mark it prints a table: a row a room, a column a source by
  its part's id, then waiting to come back, gone, and the total.
- Rooms: `export const rooms = [{ name, x, y, w, h }]` in tiles in `tools/plays/<id>.mjs`, where a play has it; `--box` otherwise.
  Added for twelve, sixteen (and seventeen, by its builder).
- New `tools/water/count.js`: pure, no page. `count(all, rooms, sources)` bins what `censusAt()` gives (`tools/kinds/lab.js:84`,
  reused, not copied) and `table(...)` words it. New `tools/water/check.mjs` holds it in Node with made-up particles, and joins `check` in `package.json`.
- `tools/touched.js`: `tools/water.mjs` among the tools no check runs; `tools/water/` asks for its own check.
- **Proved by:** the Node check seen failing with a bin's edge off by one; and the tool, run on level twelve's fifth room with no
  block, reads inside what `CLAUDE.md` has (0 to 39 down the shaft at two minutes, about 70 at five), and on sixteen's dye room after
  five minutes reads what `src/levels/sixteen.js` says. Figures outside those are said, not bent.
- Out of scope: how deep a dive goes; pools the proof can feel without a `pit`.
- Cost: `package.json` asks the landing run for every check (about an hour on the GPU, an estimate from 57 minutes with fourteen levels).
- **Built 2026-11-27.** The landing run took 62 min 54 s with sixteen levels, every check held the first time. The Node check is 40
  checks, seen failing with the right edge and again with the bottom edge let in. No beat of twelve's play begins at the fifth room: it is counted from the kept
  state of "the lever thrown" with the room's valve opened by `--do "g.byId.valve5.open = true; g.byId.valve5.out = 1"` (how rooms two to four are begun alone is L12's to find).
  Down the fourth lock's shaft with no block, two runs: 10 and 21 at two minutes, 54 and 66 at five, 123 and 169 at twelve (`CLAUDE.md`:
  0 to 39, about 70, 153). Sixteen from "the dye room", yellow's valve open, five minutes, two runs: the hall 691 and 718 (the header: 684), the great tank 431
  and 454 (436), the raft shaft 381 and 381 (375), gone 309 and 309 (313); the dye room's landing read 11 and 21 where the header says 38, the header not saying
  its box. Not held by any check: the boxes in the plays, and `--soft`, which was never run.

### L12. Tidewater's water

`src/levels/twelve.js`, `tools/plays/twelve.mjs`, `src/levels/index.js`, `tools/lint/`.

- **Count** rooms two, three and four with T, each alone with no block, at 2, 5 and 12 minutes: their holes (the top of the lock
  below, x 6 to 9 on rows 144 and 88, x 54 to 57 on row 116) are 14 and 17 tiles from a pipe's mouth and have no drain between.
- **The rule:** in `lintLevel`, by `look.flood`: a hole in a floor within `RUN` of where a stream lands, with no drain between, takes
  the room's water. A made-up level in `tools/lint/` breaks it and is silent put right (the pattern of `tools/lint/float.js`).
  If the flood cannot see it (its `rest` is said only where no drain is found), that is said and the rule is drawn from the tiles alone.
- **Mend** each room the count or the rule finds, with drains as the fifth room has (three tiles by the mouth, two by the hole).
- **The fifth room to an hour:** counted at 15, 30 and 60 minutes with no block. Bar: a block set at 60 minutes still brings the
  last lock to its float's line (0.9) and the player to the terrace, 3 starts of 3. If not, the film is stopped at the hole and
  what was tried is said (already tried and no mend: one drain, a bigger tank, a lower line on the basin's float).
- **Proved by:** `node tools/lint.mjs`, `node tools/reach.mjs --level twelve`, the play 20 of 20 at `--speed 4` and once at
  `--speed 1` on the GPU, the stuck hunt along the play with its table read, `npm run land`.
- **Built 2026-11-27.** Counted with T, each room alone from its kept stage with no block: room two lost 22, 177 and 553 of its tank
  down the first lock's shaft at 2, 5 and 12 minutes, and 0, 0 and 2 with the fifth room's two drains in its floor; rooms three and
  four lost none, before or after (0 of 2,808 in twelve minutes), and have the drains all the same. The fifth room, no block, lost 67,
  162, 324 and 535 of 4,056 at 5, 15, 30 and 60 minutes (about ten a minute, then seven), and the bar held 3 starts of 3: a block set
  at sixty minutes brought the last lock to 0.90 to 0.91 of its box in 6.1 to 6.3 s and the player to the terrace. The play held 20
  of 20 at speed 4 (won in 250.5 to 276.4 s) and once at speed 1 (267.9 s); the hunt found nothing in seven stages, 576 places.
  **The rule is drawn from the tiles,** as the plan allowed: the flood follows water at its slowest and the film crosses the walls of
  the pit a stream lands in. As the builder wrote it, it spoke of six other levels (one, three, seven, eight, nine, ten) and turned
  the quick check red; the merger narrowed it to a hole that keeps what falls down it (one the source's own flood does not come
  down, with no drain and no carrier's mouth at its foot), and every level is silent, twelve as it was still spoken of for rooms two
  and three. **What this plan had wrong:** the holes are 17, 19 and 19 tiles from where each stream lands, not 14 and 17 from a
  pipe's mouth, and only room two leaked. **Not known:** the six other levels' holes were judged by their tiles and not counted on
  the liquid; the fifth room's leak is not closed, and past an hour is not counted.

### K. Two unsteady checks

- **The tipper** (`tools/kinds/routing/liquid.mjs:179`, the bar `gap.every((v) => v < 0.2)`). Counted alone on the GPU: 20 runs with
  all five shares printed, and one run of ten throws. If the fifth throw is the tail of the same spread as the others, the bar becomes
  the median with a worst case, as the check under it (`:181`) already is; it must still fail a throw that drops half at the pivot
  (the bug put back). If the fifth is another distribution, the throw is traced in `src/parts/tipper.js` and what is found is put to the user before the rule changes.
- **The scales** (`tools/kinds/scales/liquid.mjs:380`): one check asks four things. It is split into four, each named, so a failure
  says which; then 20 runs alone and 5 beside a play. A cause found is mended; none found is said with the counts.
- `CLAUDE.md` "What is not held": both entries rewritten with the counts.
- **Built 2026-11-27.** The tipper, alone on the GPU: 20 runs and one of ten throws, none failed; 16 of the 20 read the same five
  shares (12, 6, 17, 11, 9 per cent), and over all of them the third throw read 17 as often as the fifth did, so the fifth is the tail
  of one spread and the bar is the median under 15 per cent with none over 30 (`GAP`), seen to fail with the last throw read as if
  half had dropped at the pivot (`K_BUG=pivot`: 54 per cent). The scales' check is four, each named: 20 runs of 20 alone and 10
  beside a play of level two held, and no cause was found. **Not known:** why the tipper read 21 per cent in two landing runs, which
  of the scales' four failed on 2026-11-22, and the 21 runs were about three trajectories and not 21 independent ones.

### C. Colours said once

`plans/bright.md` part 5, as written there, less one bullet: `src/liquid.js` already reads `LIQUID` and is left alone.

- `src/palette.js` exports `see(hex, alpha)` (moved from `src/pictures/ice.js:21`); the `rgba(` literals of `src/hud.js` (10),
  `src/settings-screen.js` (3) and `src/draw.js` (2) are made from `C` with it; `src/fx.js` loses its seventeen and reads `C`. `src/panel.js` is not touched.
- **Proved by:** `tools/drawn.mjs` gains "no two keys of the palette are one colour", seen failing with a key doubled;
  `node tools/lens.mjs --gpu --against 4d62126` the same to the pixel; `shapes`, `sparks`, `hear` green; `npm run land`. `plans/bright.md` box 5 ticked.
- **Built 2026-11-27,** as written: `see` is the palette's, and the readouts, the settings screen, the stage and the sparks read `C`.
  The lens against `4d62126` was the same to the pixel in the builder's run, and the new check failed with a key doubled.

### H. Hunts and looks not on record

No file changes unless something is found.

- `node tools/wander.mjs --gpu --level <id> --along --minutes 0` for eleven, thirteen and fifteen, and fourteen's "the golden gem"; each table read and said.
- `tools/look.mjs` at 960x540 and `--phone --size 844x390`, every room of eleven to sixteen, each picture looked at.
- A place lost, or a thing that does not read: a mend of a tile, a drain or a lamp is made and proved by that level's play and proof;
  anything larger is put to the user with its picture.
- **Built 2026-11-27,** by two builders. The hunts along the plays, on the GPU: eleven's six stages, 473 places, nothing found;
  thirteen's eight, 182 places, nothing; fourteen's seven, 465 places, nothing; fifteen's six, 475 places, nothing. 112 pictures
  were looked at, one a room at each size, and fourteen's terrace after them. **One thing was found, and it was a play's:** eleven's
  "the needle lifted" was not swept at first, because the play's check that the pans hang level failed under the hunt (tilt 0.37 and
  0.32 where the play alone reads 0.42). Where the slab's pan rests is set by how late the liquid's first readings are at the start
  of the level (2 to 48 steps late: 0.29 to 0.46 in Node), the door is shut at every one and the level finished from each; the check
  now asks the pan down and the door shut, 0.25 to 0.6, and the stage was swept: 127 places, nothing found. **Not swept, and not
  to be by this tool:** fourteen's "the golden gem" and fifteen's "the hidden room", "the golden gem", "the trapdoor", "the weighing
  wing" and "the cistern", which no beat of a play comes to and the plain carry cannot work; no flag was built for them. **Noticed
  and left:** on a phone the thumbs' buttons lie over a corner gem in two pictures (fifteen's west basin, sixteen's sluice).

### M. The ride measured

The finale's point is a body carried down by the stream, and nothing in the repo has measured one (`src/game.js:677-683`: the
player takes half the water's mean speed, scaled by how much of their body is wet).

- New `tools/ride.mjs` and `tools/ride/level.js`, by hand, through `openLab`: a made-up channel two tiles wide with walls, five
  shelves of 6 to 16 tiles with falls between, fed by a mouth two wide. A player set down at its head with no control held, 20 starts.
- **Said:** how many of 20 reach the foot, in how long, where one stops, and the same with the channel one and three tiles deep.
- **20 of 20:** Sluice's way down is ridden, in a channel of that shape. **Fewer:** the figures go to the user before L17 is drawn;
  the standing fallback is the old plan's, the way down flown through the channel the player opened.
- `tools/touched.js`: both among the tools no check runs.
- **Built 2026-11-27.** No body was carried to the foot: 0 of 20 in each of five channels, 120 s of the game a start, on the GPU.
  As drawn (shelves 14, 10, 16, 8, 12, the stream 0.4 to 0.7 tiles deep at about 100 px/s): all 20 on the second shelf, having taken
  103 to 111 s over the first. A sill a tile high (1.7 to 1.8 deep, 7 to 11 px/s) and shelves of six with a sill of two (3.1 to 3.3
  deep, 9 to 12 px/s): all 20 on the first shelf, afloat. A roof two tiles over the bed (104 to 155 px/s): 18 against the roof over
  the first hole. A roof of three: spread over shelves one to four, one start as far as the fourth. With a tank of 3,000 a sill is
  the only thing that makes depth and it makes a pond: no shape had depth and speed together.
  **Why, read by the merger and stepped in Node:** with no direction held the game takes `T.frictionGround` (1,100 px/s a second) off
  a standing body's speed each step and `T.frictionAir` (150) off a floating one's, and the water gives at most 1.5 times `wet` times
  its speed a second: the ground holds unless the water runs at 733 px/s (the fastest fall is 280), and a float unless it is fast
  and deep at once. `createGame` with a made-up reading, half under in water at 100 px/s: 1.3 px/s (the GPU: 1.1); with
  `frictionGround` 0, 43.5. **And on the GPU with `--tune frictionGround=0`** (the flag is the merger's): 5 of 5 rode the channel as
  drawn to its foot in 19.8 to 30.9 s, median 27.0. Friction was off on dry ground too in that probe, and it was five starts.
  The user was asked and chose the ride in Sluice only: part R. The queue for the GPU cost this part hours (waits of 14 to 44
  minutes a command once it was first come first served, and far longer before).

### R. The ride's rule

By the user's choice of 2026-11-27. A fourth gift, **the keel**: held, a stream carries a body that holds no direction. As the
ember was added, and its commit is the pattern: `GIFTS` and the header of `src/parts/upgrade.js`, its picture and name in
`src/pictures/upgrade.js`, its answer in `src/effects/upgrade.js`, a lesson in `src/pictures/mural.js`, the title's marks
(`tools/house.mjs` holds three and will hold four), and a check of its own, `tools/kinds/keel.mjs`.

- **The rule,** in `stepPlayer` (`src/game.js`), read as `g.kit.has('keel')`: with no direction held and the body wet, the ground
  and the air hold it less the wetter it is, to nothing at a share of wetness that is a number of the gift's (lent to the panel
  with the gifts' others). Dry, and with a direction held, the game is what it was. The builder may find another form; what holds
  is below.
- **Held in Node first, each seen failing** (`tools/kinds/keel.mjs`, on the ember's): without the keel the game is step for step
  what it was, wet and dry, against `src/game.js` as it was before (the way `tools/down.mjs` does it); with it, a body standing
  half under in water at 100 px/s goes 35 px/s or more with the stream, and one standing dry stops as it always did; a walk
  against the fastest stream there is (280 px/s, wholly under) still makes headway; it is kept in a snapshot and put back and a
  restart has not got it; a plinth gives it. `tools/golden.mjs`, `tools/jet.mjs`, `tools/down.mjs` and `tools/reach.mjs` unmoved.
- **Then on the GPU,** with `tools/ride.mjs` given `--gift keel` (the made-up level assumes it) and no `--tune`: the channel as
  drawn, 20 of 20 to the foot inside 120 s. The other four channels are run and said, and bar nothing. If the first is not 20 of
  20 after three forms of the rule, the figures go to the user.
- **The header of `upgrade.js` says a gift only ever adds.** The keel moves a player who stands in a stream: the sentence is put
  right, and what keeps it from stranding anyone is said (a direction held is the game as it was, and the proof feels no water).
- `CLAUDE.md`: _What the player holds_ says four gifts, and an Edge cases entry says what M and R measured.
- Out of scope: any level (Sluice's plinth and its mural's place are L17's); the sound of a ride; a body carried upward.
- Cost: `src/game.js` asks the landing run for every check, about an hour on the GPU.
- **Built 2026-11-27,** in the first form: `PACK` has `grip`, 1, the keel takes it to nothing (`GIFTS.keel`, applied by `strengthen`,
  so the game names no gift), and the friction of a body holding no direction is scaled by `1 - (1 - grip) * min(1, wet / T.keelWet)`.
  Every Node check was seen failing first; the merger ran `tools/kinds/keel.mjs` again and it held. **On the GPU the bar held, and
  the number moved after it:** at a threshold of a half, 20 of 20 on `first` in 72.6 / 82.4 / 98.8 s, three times M's 27 s with no
  friction, since the stream wets a standing body by only about three tenths; the merger tried a quarter (6 of 6, median 30.2 s)
  and a tenth (6 of 6, 23.8 s), set it to a quarter, and the bar again: 20 of 20 in 25.9 / 30.3 / 39.5 s. The other channels, at a
  half and not read again: `sill1` 0 of 20, `deep2` 0 of 20, `roof2` 0 of 20, `roof3` 4 of 20. So the keel carries a body along a
  shallow open stream and down its falls; a sill a tile high, a pool and a roof of two or three tiles each stop it. **Not known:**
  the four channels at a quarter; whether 30 s for five shelves is a ride (a person's to say); nothing of it was heard.

### L17. Sluice: up, then the ride down

New `src/levels/seventeen.js` (`id: 'seventeen'`, `name: 'Sluice'`, `sheet(64, 180)`), `tools/plays/seventeen.mjs` (with `rooms`).
Changed: `src/levels/index.js` (import and `LEVELS`), `tools/rules.mjs:1331` (`TALL_LEVELS` gains `'seventeen'`), `CLAUDE.md` (an
Edge cases entry). The builder reads first `src/levels/ten.js`, `six.js`, `twelve.js` and `sixteen.js` with their plays.

As the old plan drew it (`plans/eleven-to-fifteen.md`, "L15. Sluice"): start and exit at the foot; the exit shut by a door a wheel
winds; a channel down the whole level in five pieces, each broken; a room a piece going up, each with a small tank behind a valve,
and a piece joined is what feeds the room's way up; a terrace in the sun with the great tank's valve; then the way down through
every room. Four blocks. Rooms: 1 a gap and a block, a vine; 2 a board held by a crate on its treadle, a lock; 3 a plug of ice
(`ember: true`), a well and a lift; 4 two dyes and a wheel that wants green, a fountain; 5 scales whose needle is a door, the last pan.
H found that where a slab's pan rests is set by the liquid's first readings (a tilt of 0.29 to 0.46): the fifth room's scales are
not asked to hang level at the start, only to hold their door shut until they are worked.

Brought up to what eleven to sixteen found (mine, sayable no):

- **A gate in each piece, opened from the terrace.** Each piece runs: head, the break, **a two-wide hole in its floor shut by `bars`
  wired `from` the great valve**, then the room's vessel and its drain. Shut, the gate is floor and the room's stream goes on to its
  vessel and comes home. Open, the stream and the rider fall through to the next piece's head. So no room's water reaches the
  foot, and a wheel there, which only ever sums, is wound by nothing until the valve is thrown.
- **The great tank is small** (about 3,000): it feeds the stretch over room five; below, the rooms' own streams join it.
- **Shelves of 16 tiles or under with falls between, never a long flat run** (sixteen: a quarter left as film); the channel as M and R
  measured it: corridors five tall, no sill and no low roof, a stream half a tile deep at about 100 px/s.
- **The keel stands on a plinth on the terrace, by the great valve,** with its lesson on the wall there: the climb is flown as every
  level is, and the ride begins at the top. A rider who lets the stream carry them needs no control; the play rides with none held.
- **Nothing below the fourth room `wants` a liquid:** the stream is green from there down. The foot wheel says no `wants`.
- **A weir or a rim is a `bars` part nothing opens** (six); the landing under a gate is the next head and wants no drain, every other hole in a floor is drained (ten, and L12's rule).
- **The lock** is twelve's: a shaft four wide, 15 tiles of water, a float that drives nothing for the proof. **The fountain** has a pillar up its side (ten) and a wall between it and any pan (fourteen).
- **Every way up still stands after the ride,** and a rider who leaves the channel is in a room they can climb out of dry.
- **The third secret:** the golden gem off the channel at a shelf the stream passes, behind a false wall, to the gem's own `lint`.
- Estimated, to be counted by the builder: 8 sources of 16, 16 sensors of 32, about 15,300 particles of 20,000.

Measured first, in `openLab`, before a room is drawn: the particles with every stream running at once; the foot wheel wound by
the whole stream within a minute and by no room's tank in 180 s; a gate that drops a rider and not a room's stream.

What holds, as for every tall level since eleven: never stuck, nothing hurts, taught on the wall; `stages` with an aside, the last
proving the exit from the terrace by the channel; `splits`, `medals` from the builder's runs; 12 gems or more with one golden, three
sprouts; `checkLevel`, the proof, the play three times at `--speed 4` and once at `--speed 1` on the GPU; each room held 180 s with
one thing short (`SEVENTEEN_HOLD`); **each room's water counted with T after five minutes with one thing short**; the stuck hunt
along the play, its table read; every room looked at at both sizes; the GPU's frame time with everything running; `npm run land`.
What building finds goes in the file's header with its numbers, and a limit of the kit becomes a `lint`.

Out of scope: a new kind; a way down outside the channel; an ending (E).

- **Built (stage A, 2026-11-28): the tower and the ride.** **The drawing was changed by the builder and accepted by the merger on 2026-11-28; the user has not yet
  been asked.** The old order (a room's channel piece: head, break, gate, vessel) does not fit and does not ride. A room's tank needs about eight rows over a shelf of
  seven, a cave nine, and a section is 28 rows; and a block set in a gap in the channel's floor is no obstacle to a body (a block stops water and not the player), so
  a rider falls through a plugged gap and takes the block back. So the level is two columns. **The tower**, the west twenty-odd tiles, is the channel from the terrace to
  the foot and nothing in it is worked: for each of five sections a tank over a shelf A (15 tiles, running west to a four-wide hole), a shelf B under it (running east to
  a five-wide hole), a pocket under B's end whose floor is the gate (`bars`, five wide, wired from the great valve) and, under the gate, the head of the next section.
  **The caves**, the east thirty-nine tiles, nine rows tall, one on each section's floor `F = [_, 165, 137, 109, 81, 53, 25]` (a 28-row step), take the room's stream
  out of the pocket's top slot and along the floor to the room's break and vessel (not yet built: stage B on). The gate shut is the pocket's floor, so a room's stream goes
  to its cave and home; open, the stream and the rider fall to the next head. **Built and measured so far:** the terrace (the great tank 12 by 8 on the ground over the
  head shaft, the great valve, the keel on its plinth, its mural), the five sections, the foot (a chamber under gate one: the wheel `wheelF` its zone under the shaft's
  five columns, a drain, a door `doorF` wired from the wheel over the exit). `checkLevel` is silent and `tools/rules.mjs` holds; no stages, medals or splits yet.
  **The ride, with every room's valve open and the great valve thrown, the keel taken from its plinth and the player dropped into the hole in the terrace at the head
  shaft, no control held (`tmp/l17-ride.mjs`, GPU): 20 of 20 reached the foot in 64.1 / 75.2 / 86.2 s (least / median / most).** What it took, each read on the GPU:
  as first drawn (a two-wide hole, a one-tile sill, room mouths two wide) 0 of 1 (stopped at the end of shelf A with a wet of 0.22, `T.keelWet` is 0.25: the stream at
  the far end of a shelf under tank five's pour was thin) and then 0 of 6 with all valves open, stopped in a pool above a two-wide hole (A1 held 1,500 to 1,600
  particles, B1 800: six tanks' streams through one hole); holes four wide in A and five wide in B and the gate, with the mouth of each room tank a tile wide (half the
  pour): 5 of 6, 7 of 8, 10 of 10; the failures were all one: the rider comes off the end of B with the stream's speed (about 66 pixels a second) and the keel's no
  hold in the air, and falls slowly through the water of the fall, so they crossed the open gate and out through a hatch in the pocket's wall (a hatch passes a player
  whatever carries them): the pocket's wall is rock to the floor but for a one-tile slot at its top that lets a shut gate's stream out, and then 12 of 12 and 20 of 20.
  A gate seven wide and the hatch beyond it made it worse (1 of 12): the rider crosses further, not less. **Counts:** with the great valve and every room valve open
  (`tmp/l17-wheel.mjs`, 180 s) 13,400 to 13,800 alive and 1,500 to 1,900 waiting to come back, 15,200 of the 20,000, 6 sources of 16, and the wheel at its need by 20 s
  (`need` 600; wound by the whole stream within a minute); with only the five room valves open and the gates shut, 180 s: the wheel at 0.000 and no particle in the foot
  (0 of 14,200), so no room's tank winds it. **Not read:** the frame time; the sensors (nothing but the foot wheel reads one yet); a gate that drops a rider and a room's
  stream with the gate shut, as a table of where each room's stream lies (the room alone, with its cave, is stage B's). **Two things the drawing leaves for the next
  stages:** a cave is not joined to the tower by anything a player walks, so a player who falls down a vessel's hole into a cave after the great valve is thrown has only
  that vessel to leave by (the merger's "every place leads to the exit" is to be made true in stage B on, by a hole in each cave that drops into the next head, if
  the proof allows it, or by the stages); and the shelves and the mouth's place are the ride's, not a room's: a room tank's pour is one tile wide.

- **Built (stage B, 2026-11-28, so far): the hatches, the flood, and room one.** **The way out of a cave after the valve** is a hatch two tiles tall in the rock between
  cave k and the east end of its own shelf B, a tile over B's bed (rows `f - 8`, `f - 7`, columns 23 and 24; shelf B's corridor is two tiles longer to meet it): from the cave a hop up
  the wall, through, and the player is over B's hole, so after the valve every cave leads into the channel; before it, section k of the tower is an annex of cave k (the stages
  say so in their `not`). **Measured with the hatches in, 12 starts:** a gate four wide, 4 of 12 (the lowest section backed up, riders floating in a pool in B1); the gate six
  wide, 12 of 12 in 68.0 / 90.5 / 137.0 s; and with the final drawing (shelf B two tiles longer, the weir of room one in) 12 of 12 in 72.4 / 95.9 / 149.1 s (`tmp/l17-ride-q.txt`;
  the first drawing's 20 of 20 were 64.1 / 75.2 / 86.2 s: the tail is the hatch's and the wider gate's, and 149 is close to the 160 s a start was given). **The rules' flood sees no
  board:** every source's flood fell through every gate (five wide, nothing fed in any cave: tank1's flood in cave one 0 cells). The gate is listed in the block's `plan` as three
  groups' worth of blocks (the six-wide gate is three blocks), which the flood takes as shut; and the pocket's way out onto the cave's floor is a slot a tile tall at the floor
  (water rising to a slot higher up the flood cannot follow): tank1's flood then reaches cave one (57 cells). The foot wheel is then fed by nothing in the flood (every gate shut to it), so
  it has a tank of its own, `tankF`, a small one in the rock over it wired from the door the wheel winds, so that it pours only once the door is open, and the wheel's `need` is 50.
  **A gate half planned fed neither:** the flood falls at one cell of a hole, the leftmost, and a floor of planned blocks under half of it left the other half open. **A run of 20 tiles
  is counted from where the water last fell,** and the pocket is where it falls, so a vessel in a cave is within 18 tiles of column 17: room one's vine is at x 36.
  **Room one** (`src/levels/seventeen.js`, its play `tools/plays/seventeen.mjs`): the valve at x 40, east of the vine so that the player does not cross a gap and a weir
  to throw it; a gap two tiles square at x 30 over a pit four deep and a drain; a weir two tiles high at x 33; the vine's shaft at x 35 to 37, three wide, drained under all three,
  height 28, `need` 24; blocks 3 (the gates' groups are no player's). **The weir is two tiles and not one:** with one, 180 s with no block grew the vine 3.93 tiles (the stream that runs past a
  gap takes only part of it), and a vine eleven tiles grown and a burn reach the next floor, so that was eight minutes of waiting for a way up; with two, 0.02 tiles in 180 s
  (`tmp/l17-hold-1b.txt`). **The play** (the first beat, `start`): the two gems, the valve, 30 s with no block (the vine under a tile), a block set from a hover over the gap, the stream stands
  on it and runs on over the weir and the vine grows, and the vine is climbed to the second cave in 85 s, taking gem three: 154.5 s of the game, all checks held at speed 4 (`tmp/l17-play-h.txt`).
  Held 180 s with no block (`SEVENTEEN_HOLD=180 SEVENTEEN_HOLD_ONLY=1 node tools/play.mjs --gpu --level seventeen --from "start"`): nothing opened. **Water, room one, valve open and no block, five
  minutes, `tools/water.mjs --from "start"`** (`tmp/l17-water-room1.txt`, before the weir was made two tiles): tank 472, shelf A 697, B 293, pocket 212, cave 171, the foot 0, 15,435 alive and 375 waiting of 15,810. `node tools/reach.mjs --level seventeen`: nine checks, all hold. Looked at, 960 by 540 and
  844 by 390 (`tmp/l17-look-1.png`, `tmp/l17-look-1p.png`). **Not built:** room two (a board held by a crate on its treadle, a lock as twelve's), rooms three to five, the terrace's stages, the golden gem and the sprouts; the last stage that proves the exit from the terrace.

- **Built (stage B, piece one of room two, 2026-11-28): the crate, the plate and the board.** Cave two (floor row 137): the stream comes out of the pocket's slot at column 25 and runs
  east to a wall two tiles wide at columns 27 and 28 with a doorway three tiles tall at its foot shut by `board2` (a `bars` wired from `plate2`) and one `DRAINPIT` tile in the wall's west
  face over the doorway, so that what stands behind a shut board goes home; then the mouth of the pipe (columns 30 to 34, a drain for now), then the first vine's hole (35 to 37, drained at
  its foot), then the dry half of the cave: a plate three tiles wide at columns 41 to 43 with a wall two tiles high at its west end (column 40), and the crate lying east of it (x 356), which the
  player shoves west, flush against the wall. **The plate is in the dry half, not beside the board:** a crate on the stream's side would be carried by it, and the play's player arrives from the vine at
  column 38, west of the plate, hops the wall and the plate to the valve (x 400, column 50) and shoves the crate west from the east. **Measured** (`tools/water.mjs --from "the first vine grown"`, five minutes, valve two open,
  `tmp/l17-water-room2-shut.txt` and `-open.txt`): with the crate where it lay the board is shut and nothing passes it (0 in the mouth, the hole and the rest of the cave; 265 stand behind the board, 617
  in the pocket, 475 on shelf A, 213 on B, 303 in the tank); with the crate set on the plate (`--do "g.byId.crate2.x = 328"`) the stream passes (49 in the mouth's box, which drains) and nothing stands behind
  it (49). **The play** (the beat `the first vine grown`): the board, tank and valve shut and the crate where it lay; the valve; the crate left alone 30 s, plate 0, board 0; the crate shoved to x 327.3 (the
  wall's face is 328), the player stepping off the plate and the plate still pressed 2 s later, the board up (1): all held (`tmp/l17-play-l.txt`, 17 checks). Foot wheel, the rooms' valves open and the great valve
  shut, 550 s: wheelF 0.000 and 0 in the foot at every minute (`tmp/l17-wheel-10min.txt`; 13,800 to 14,400 alive, 1,400 to 2,000 waiting). **Not yet:** the lock, the pipe, the held 180 s, the stages.

- **Built (stage B, room two whole, 2026-11-28): the lock.** **Budget, said before the lock was drawn:** the lock's water is its tank's own (the stream through the board and the mouth), no source of its own, so the lock costs one source
  (its pipe, 8 of 16 now) and what the tank holds beyond what the shelves keep: of a room's tank of 2,442 about 1,200 lies in its shelves and pocket with the valve open (room one's table, room two's: 709 on A, 338 on B, 635 in the pocket,
  463 left in the tank, 285 behind the board), so a lock of 12 tiles by four (about 1,500) wanted a taller tank: room two's has three rows more of the rock over it (inside 10 rows, 3,490 particles; the other four are 2,442), so the level lays 16,800 of
  20,000 and rooms three to five have 3,200 for a second tank of dye, a fountain's and two pans' water: **they will be made smaller (their tanks first) and the ride and the foot wheel run again after.** **The least lock:** the float's box 14 rows
  (`BOX`), `high` 0.9: the player floated to 10 tiles with the jet off and burnt out onto the third cave 5 starts of 5 (`tmp/l17-lock-box14-*.txt`); a box of 13, 0 of 5 (the burn from 10 tiles up ended 8.4 to 9.6 tiles over the floor with the tank dry,
  `tmp/l17-lock-box13-*.txt`): a body in water climbs little on its burn, so the float is taken up to the surface (10 tiles) and burns from there. The float reads 0.87 of its box 3.2 s after the board (the stream has stood behind it). **The pipe's mouth**
  is five tiles wide on the floor past the board (columns 30 to 34), its spout throws down at the lock's foot (the lock is at columns 54 to 57, a hatch two tiles tall in its west wall at column 53, an overflow tile 12 rows up in its east wall), pumped by
  `float2`; the first vine's hole follows the mouth at columns 35 to 37, drained at its foot (so what runs past the mouth is a loop). **Water, five minutes, valve two open** (`tmp/l17-water-room2-lock-shut.txt`, `-open.txt`): with the crate where it lay, the lock
  0, nothing past the board (0 in the mouth, the hole, the cave) and 285 standing behind it; with the crate on the plate, 1,628 in the lock, 102 in the tank, 5 in the mouth, 0 in the foot. **Held 180 s with the crate where it lay** (`SEVENTEEN_HOLD=180
  SEVENTEEN_HOLD_ONLY=1 node tools/play.mjs --gpu --level seventeen --from "the first vine grown"`): the board 0, the plate 0, the lock at 0, the crate unmoved (`tmp/l17-hold-2.txt`). **The play** (`tmp/l17-play-o.txt`, 20 checks, none failed): the beat `the first vine grown`
  now takes the gem, throws the valve, holds 30 s, shoves the crate west flush against the wall (the plate pressed 2 s after the player steps off it, the board up), waits for the lock, floats up it and stands on the third cave's floor. `node tools/reach.mjs --level seventeen`: 12 checks hold, among them
  `the second lock filled` (the third cave and its valve reached, the fourth and fifth, the terrace, the foot and the exit not). **The flood's reach:** a vessel stands within 18 tiles of column 17, so columns up to about 35 in a cave; the lock is at 54, and its water comes by a pipe (which carries
  it), so a vessel further east is fed through a pipe's mouth as this is, at a source each, never by a change to the flood. **The ride's time, read from `tmp/l17-ride-q.json` by where each rider was every two seconds (by the merger):** a section with no stall costs about 14 s (10 on shelf A, 4 on B), so five cost about 72 s;
  all of the tail is a rider held on shelf A of section four (10 to 80 s there; 44 and 80 in the two slowest) or on A or B of section one (4 to 42 s on A, 2 to 26 on B). Not worked on until every room is in. **The foot wheel with every room valve open and the great valve shut, 550 s** (`tmp/l17-wheel-10min.txt`): wheelF 0.000 and 0 in the foot at every minute.

- **Built (stage B, the mend of room two, 2026-11-28).** **The crate shut the lock for good on an ordinary walk** (the merger, in Node at ebbf3b4: from the plate the walk east to the valve shoves the crate from 356 to 412.3, flush against the
  lock's low hatch, the furthest east a body reached 414, the board shut for ever). Mended as thirteen's was: a second hatch two tiles tall in the lock's west wall (rows `f - 7`, `f - 6`, rock between it and the low one), a ledge a tile
  wide under it on the cave's side (column 52, row `f - 5`; a body is fourteen pixels in a gap of sixteen, so it is walked into from a ledge, not flown into), and valve two moved to the landing (column 38: opened as the player steps off the vine, the wrong walk gone). The crate's whole range then has its far side
  reachable: its west end is the plate's wall, where it is meant to stay; its east end is the low hatch, which the upper one gets round. **Proved by** `tmp/l17-crate.mjs` (Node, no liquid, 7 checks: shoved east to 412.3, no way by the low hatch, in by the upper one
  from the ledge, down to the shaft's floor, west through the low hatch, the crate back at 327.7, the plate pressed and the board up once the player steps off) and by the play's room-two beat, which sets the player on the plate, walks east as far as it goes (crate 412.3, board shut), flies to
  the ledge, walks in, **dives** (the player had stood on the plate and opened the board for a moment, so the lock held 0.26 of its box and they floated 2.7 tiles up: the way along its floor is the down burn) west through the low hatch pushing the crate to the plate, steps off, and the board is up. Held 180 s with the crate where it lay: board 0, plate 0, lock 0
  (`tmp/l17-hold-2b.txt`). reach: 12 checks hold; rules and lint hold. **A rule in the crate's `lint` was not written:** a crate's range ending at a hatch is said from tiles only with the crate's run of floor and the walls on it, which is the crate's `comes` and more than a few lines; it is held by the play and the Node script alone.
  **The lock's margin:** `BOX` 16 (the float's box, rows) and the tank grown to inside eleven rows (3,830 particles; the level lays about 17,000 of 20,000). Five whole plays from the start (`tmp/l17-whole-box16-1..5.txt`), 0 fails and 21 ok in each: the water stood so that the burn began 11.2 to 11.3 tiles over the floor (2.8 to 2.9 s afloat), and the fuel left as the player is over the third cave's floor was
  **0.01 in all five: under a quarter, and the margin is the burn's own 19.8 tiles, which 11.2 and the 28-tile climb with 2.25 tiles over the floor leave 0.8 of a tile**; at 14 (11.2 tiles minus about 1.4) it held 5 of 5 from one kept state, at 13 it failed 5 of 5. A quarter of the fuel (5 tiles) would want about 16 tiles of water, a box near 23 and 2,000 particles more of a tank the section has no room for: not done, and said before going higher.

- **Built (stage C, room three, and the lock's margin made, 2026-11-28).** **The lock's margin: a landing under its top** (the merger's (i)). The upper hatch comes down to rows `f - 5`, `f - 4` (sill three tiles up, rock between it and the low hatch, its ledge at row `f - 3`); a recess two deep and three
  tall in the shaft's east wall at rows 110 to 112, its floor 24 tiles over the lock's floor; a dry burn from the ledge 22.8 tiles (the recess 24, the hatch's old sill five up reached it dry, 24.8). The float's box is **19** (the water stands 13.1 to 13.3 tiles over the floor when the burn begins; box 16 gave 0.13 of the tank at the recess, 20 gave 14.3 tiles).
  **Six whole plays** (five at speed 4 and one at speed 1, `tmp/l17-lift2-1..5.txt`, `tmp/l17-lift2-speed1.txt`), each 29 checks and none failed: the fuel left landing in the recess 0.30, 0.31, 0.23, 0.23, 0.26 and 0.24 (speed 1), none under 0.2, and 0.62 at the top of the last hop in every one. **A burn begun afloat climbs about three tiles less than one from a floor** (the measured 11.2 + 12.8 = 24 with an empty tank, where 11.2 + 19 reached 30 with 0.01).
  The recess is walked into, not hovered at: a first form of the play hovered over its floor with the jet held until the tank was dry and read 0.00 at the landing (the play's, not the level's).
  **The crate's dive ends on the thing itself:** the drive west through the low hatch waits for the crate against the plate's wall (`g.byId.crate2.x <= px(41) + 2`) and the beat checks `met`. **Room three** (`src/levels/seventeen.js`, the beat `the second lock filled`): a tunnel two tiles tall roofed with rock at the cave's foot (columns 26 to 32), a plug of ice three wide (`ember: true`, columns 28 to 30) in it with a tile of drain in its roof west of it,
  a pit in the floor that is the well (columns 36 to 41, six by eight, past the tunnel's mouth, within the flood's reach), and a lift (columns 46 to 49, travel the 28 rows to the fourth cave) wired from the well; the valve east at column 59; tank three three rows taller (inside 9 rows, 3,140 particles). The player melts the plug from the mouth by walking into it with the flame feathered (7.3 s), the well reads 0.31 at 2.4 s and 0.70 later, the lift rises 0.70 (158 px) and a burn of about 8 tiles leaves the shaft onto the fourth cave (0.37 of the tank left).
  **Held 180 s with the plug standing:** the well 0.00, the lift 0 (`tmp/l17-hold-3.txt`). **Water, five minutes, valve three open, the plug standing** (`tmp/l17-water-room3-shut.txt`): tank 543, shelf A 751, B 272, pocket 600, 212 behind the plug in the tunnel, 0 in the well, the lift's shaft and the cave. (A table with the plug melted was tried with a hand put into the ice's cells and read the same: it did not melt; the beat's own readings are what holds.)
  **What the room taught that the next is asked:** the pit is a trap a player falls into on a short flight (a flight 'to land' with a hover too low went into it five times in ten; the pilot's flights to cross it are held high with a point past it), a lift shaft's wall pushes a rider off a platform a pixel from its edge (the pilot lands in the middle), and the valve is not on the way of anything that takes it early.
  `node tools/reach.mjs --level seventeen`: 15 checks hold, among them `the third lift raised`; rules and lint hold. Particles laid: 17,790 of 20,000 (3,024 great, 2,442 + 3,830 + 3,140 + 2,442 + 2,442 the five tanks, 576 the foot's). Sources 9 of 16.

### S. The slow machine

On `main`, once everything above has landed, with nothing else on the CPU adapter: `npm run full`, every stage run whether or not
one before it failed, each result said (about 90 minutes, an estimate); then `node tools/play.mjs --level <id>` for eleven to
seventeen, one after another (about two hours, an estimate). Level four is not played there, as the user said on 2026-11-21. A
play's own fault is mended; a level's is put to the user with the check's name and numbers. `CLAUDE.md` says what was run and when.

- **Built 2026-11-28 to 29,** of `1480cf3`, by a runner that ran each stage of `npm run full` apart, every one whether or not one before it failed (`npm run full` itself stops at
  the first), with nothing else on the CPU adapter: 4 h 22 min in all. **The full check, 126 minutes, 25 of 26 stages held:** the quick check 8 min 27 s, house 1:35, settings 0:37,
  phone 4:30, pad 0:25, kept 0:09, the recording 0:21, the release 0:23, pilot 0:09, panel 0:09, hear 0:15, liquid 2:13, mixing 2:05, lens 32:15, the kinds on the liquid (block 3:53,
  crate 23:28 FAILED, falsewall 1:33, float 17:47, fountain 1:17, ice 3:28, pipe 4:35, routing 0:50, scales 5:18, vine 4:43), the tall level 1:27, level one's play 4:04 (22 checks,
  won at 55.0 s). **The plays, 136 minutes, every check held:** eleven 9:26 (59 checks, won at 308.9 s of the game), twelve 15:16 (47, 253.3), thirteen 13:35 (63, 289.9), fourteen
  11:32 (53, 191.2), fifteen 20:48 (74, 333.8), sixteen 20:13 (78, 382.4), seventeen 44:52 (56, 683.5). Level four was not played. **The crate's check** failed on "it stays on the
  plate with a stream running over it for 60 seconds of the game" (294 of 302 frames; 299 of 302 alone), a fault of the check's: at four times speed on the CPU adapter a frame is
  twelve steps and the crate's reading that stale; at real speed it held there (1,203 of 1,203) and on the GPU. Mended (that minute at real speed: 3 of 3 on the CPU adapter). Run
  again, the same tool's "never twitches" failed in 2 of 4 whole runs and 2 of 21 of its half alone, a turn at 0.50 s under a bar of 0.5 with the water going 12 to 14 pixels; its bar
  is 0.4 s now and still fails the crate's reading taken raw (turns at 0.02 to 0.10 s). The whole mended check then held on the CPU adapter, 20 checks in 23 minutes. `CLAUDE.md`, _What is not held_, has the counts and what is not known. No level and no play
  was changed. The tables are in `tmp/full-2026-11-28/`, which git ignores.

### E. The user's

The user plays Sluice (and eleven to sixteen, if they will); `node tools/watch.mjs` reads the sessions. They say whether the game
gets an ending. If yes, two or three mock pictures are shown first and it is planned apart.

- **Done 2026-11-29.** The user's words: "I've played Sluice and it works nicely. I think that means the game content is complete. Clean up all the old branches and worktrees. I'll accept the two faults." No session of that play is in `recordings/` (the newest there is of
  2026-11-28, of the unfinished level), so it was not read with `tools/watch.mjs`: where it was played is not known here, and the live site keeps no recording.
  **No ending was asked for and none is built:** that is read from "the game content is complete", and is the user's to say otherwise. **Said otherwise the same day:** asked, the user answered "Plan an ending", was shown three mock pictures and chose the third, the curtain call, which is `plans/ending.md`. **The two faults accepted**
  are the session reader's, left as they are: `tools/watch/picture.js` draws every tall level 180 by 64, and the report says "the first vine grown: passed over"
  of a player who climbs on before the vine's last tile has grown. The worktree the unfinished level was played from (`l17-try`, at `2cc5ff8`) was removed that
  day; no branch but `main` is left, here or at `origin`.

## What stays the user's, and is no part here

A real phone (`plans/installed.md` part 5, and the phone box of `plans/great.md`); Undertow's difficulty; every medal, a script's
until a person plays; a frame-time baseline (`node tools/perf.mjs --update` on a quiet machine); telling anyone the game exists.

## Out of scope

The rules' flood seeing a board or a basin run over; a second play of Junction in the other order; `perf.mjs` playing more than
level one; Junction's creeping cold wing and level four on the CPU adapter (both accepted); the rooms accepted as built above.

## What will not be known when this is built

Whether Sluice is fun and its ride a ride; anything moving; any phone. Why the tipper or the scales failed, if the counts do not show it.

## Verification, end to end

`npm run land` green on `main` after each landing; `node tools/play.mjs --gpu --level seventeen` three times at `--speed 4` and once
at `--speed 1`; `node tools/reach.mjs --level seventeen` and `--level twelve` with every stage held; `node tools/water.mjs` tables for
twelve's five rooms and Sluice's five; the title shows seventeen levels over three pages, Sluice shut until Reservoir is cleared,
and Reservoir's cleared screen now offers NEXT; a best run of Sluice replays its ghost up and back down; the live site read after
each deploy; then S, and its results said stage by stage.

- **Built (stage D, rooms four and five and the terrace, 2026-11-28).** **The user's decision of 2026-11-28:** "It's great, and I really want it to work well. I don't think the player needs to be taken to the bottom by the water alone. They can walk if the water isn't pushing them if necessary." and "Finish it now." The tower beside the rooms is accepted; the ride's bar is the walking rule (a rider holds nothing while it moves and, once it has not moved 8 px in 5 s, holds the way the channel goes on from where it stands: west on a shelf A, east on a shelf B and on the foot's floor), and the no-control count is a figure. **Rooms four and five** are built and played (`de71d43`, `a96d64e`); laid total 19,518 of 20,000. **The terrace and the proof (`9bc688d`, `f576983`):** 13 gems (three on the terrace, one golden in a chamber in the tower's west wall off shelf A of section four, behind a `falsewall` and a hatch, to the gem's own lint), three sprouts, a mural of the keel at each cave's hatch, and stages 'the golden gem' (aside), 'the great valve thrown' and one `from` each cave, all of which reach the foot and the exit and are stuck nowhere. A valve has no `work`, so a stage may now say `put: { valveG: { open: true, out: 1, spin: 1 } }` (`tools/reach.mjs`, opt-in; no other level says it). **The play's last beat** takes the terrace's gems and the keel, throws the great valve, crosses the vine's hole and the open-topped tank by the tops of its two glass walls, drops through the gate and rides by the walking rule: the whole play holds, 50 ok and 0 failed, won at 720.2 s of the game (speed 4). **The ride, no control held, 12 starts on the GPU (`tmp/l17-ride-d.txt`):** 11 of 12 reached the foot, 76.2 / 100.5 / 133.9 s (least / median / most); start 6 stopped at tile (22, 158) wet 1.00, in section one's pocket above the gate. **Not done in this stage:** rooms four and five worked the wrong way about were tried (`SEVENTEEN_WRONG`, a variant of the beats) and the variant was dropped: each room's water valve is at the landing and is touched on arrival, so the order is not the player's, and the pilot's flight to the pan valve first ran out of time; the yellow alone, and the pan's valve before the stream, are not shown.

- **Built (stage E, level seventeen whole, 2026-11-28).** **The user, 2026-11-28, on the two-column drawing and the ride:** "It's great, and I really want it to work well. I don't think the player needs to be taken to the bottom by the water alone. They can walk if the water isn't pushing them if necessary." and "Finish it now." The two-column drawing is accepted. **Said in place of "the user has not yet been asked"** (stage A's note). The bar of the ride is the walking rule and the count with nothing held is a figure.
  **The ride (tools/ride.mjs --level seventeen, tools/ride/real.mjs, the rule in tools/plays/walking.js):** with nothing held 19 of 20 reached the foot, 83.4 / 122.0 / 147.4 s (`tmp/l17-ride-free20.txt`; the one that did not stopped at the sill of the first cave's hatch); under the rule 20 of 20, 64.4 / 86.9 / 139.8 s, walking 0.0 / 0.1 / 16.1 s (`tmp/l17-e-walk20c.txt`). Earlier twenties under the rule held 18 of 20 and 19 of 20 (`tmp/l17-ride-walk20.txt`, `tmp/l17-ride-walk20b.txt`): a rider at the sill of a hatch stood there 118 s with only `left` held, and one holding the jet into the lintel stood there too; the jet is now held only under the sill and pulsed after ten seconds, and a rider afloat in a shelf B dives. From the hatch 4 of 4 walked out (`tmp/l17-ride-hatch.txt`); from the third cave the rider walked to the plug of ice and stood there (`tmp/l17-ride-cave3.txt`): the rule is the tower's. The two lost starts of the earlier twelves were of the same two places (a rider at the east end of a shelf B beside the hatch, and one at the hatch into a shelf B).
  **Rooms four and five and the wrong move.** The order of the two valves is not the player's where one stands on the landing (valve4, valve5, opened on arrival); a variant play that worked them the wrong way about was dropped (it failed on the pilot's own flights). What is left is held: room four with the water valve open and the yellow shut, room five with the stream valve open and the pan valve shut, 180 seconds each, and rooms one to three with one thing short (`tmp/l17-h-hold1.txt` to `hold5.txt`: all five "nothing opened"). A player who drops back from above finds the way up standing: the stages "from the vine's foot", "from the great tank", "from the great tank emptied" and each cave's (`tools/reach.mjs --level seventeen`, 41 ok). With all three blocks spent on the floor and in the air room one is worked all the same (`tmp/l17-spend2.txt`, the first four beats).
  **The fountain's leak (found by counting, not by the stages):** the fourth room's play failed at the fountain in four runs (the column did not carry the player: `wet 0.16`), and a count by source and box (`tmp/l17-fcol-1.txt` to `4`, `tools/water.mjs --box fcol=59,59,2,22`) showed the spray running west over the rock into the lift's shaft and down into the third cave and its lock: 1,065 of the fountain's particles in the lock at three minutes, the column's box falling from 265 to 91. A drain over the rock between the shafts (tile 50, `tmp/l17-f-fcol1.txt`, `fcol2`) holds the column at 223 to 281 for three minutes; the lock still gained 233 in three minutes, so it was not closed. Six whole plays after it held at the fountain (four at speed 4, two at real speed). **Closed by the merger, 2026-11-28, before it landed:** counted to an hour from "the fountain on" with nobody playing, the lock held 588, 750, 855, 938, 979 and 1,014 of the fountain's particles at each ten minutes, and a player set down by the nozzle and walked into the column was carried to the ledge 3 tries of 3 at the start, 1 of 3 at ten minutes and 0 of 3 at thirty and sixty (the ledge is out of a dry burn's reach): a dead end for a player who came late. The top of the lift's shaft is now a row of hatch (it passes the rider and holds water); counted again, 13 to 52 of the fountain's particles lay under the fourth cave's floor at every mark to an hour, 422 to 445 in the column's box, and 12 tries of 12 were carried to the ledge. The proof (41 checks), a whole play (56 checks, won at 706.5 s) and the landing run were run on it; the stuck hunt, the holds and the rides were not run again.
  **The plays on the level as it ends** (`tmp/l17-h-play1.txt` to `play-speed1.txt`): 56 checks each, won at 695.2, 726.4 and 684.6 s at speed 4 and 686.7 s at speed 1; before the last edits six more whole plays won in 680.8 to 712.5 s (the vine's climb ran out of its 150 seconds in two, and is now given 240); every landing with 0.2 of the tank or more (checked). Medals 670, 1000, 1350 and six splits are the play's clock and no person's. **Counts:** 12 sources of 16, 18 sensors of 32, 19,518 of 20,000 laid. Frame time on the GPU at real speed with every stream running: median 16.7 ms, 95th 16.7, worst 16.8 (66.7 once in the tower), 1.000 game seconds a second (`tmp/l17-g-frame.txt`, `frame-tower.txt`): a frame fits, nothing more is known of any phone. **Water by source after five minutes with one thing short** (`tools/water.mjs`, `tmp/l17-h-water1.txt` to `water5.txt`): each room's tank stayed in its own boxes (rooms one, two, three, four, five, and three melted); the foot wheel with every room valve open and the great valve shut read 0 at every minute to 550 s (`tmp/l17-h-wheel10.txt`).
  **The stuck hunt along the play** (`node tools/wander.mjs --gpu --level seventeen --along --minutes 0`, 32.6 minutes, `tmp/l17-g-wander.txt`): nothing found in the six stages swept (629 places asked from, none lost); not swept, "not come to by the play": the golden gem, the great valve thrown and the ten stages `from` a place, which the proof holds and the hunt does not take without a beat of their own. **The user's session:** (a) a mural of the way down is in every shelf A and shelf B of the tower; (b) a block at the foot of the first pit grew the vine because the pit fills over its covered drain, said in the header, and the "no block" hold is not what it moves; (c) the watch's "passed over" for the first vine is the vine's `out` read at 0.98 of full, left; (d) the watch picture is 180 by 64 for every tall level, the tool's, left.
