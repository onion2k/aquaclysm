# Eight to ten: three tall levels, down, up, and down and back

State: built. All five parts have landed (2026-11-21); what is left is under "Verification, end to end".

Agreed by the user in plan mode on 2026-11-19. Agreeing it is not a go-ahead to build: building
is asked for apart, on `sonnet`, by the `builder` agent, a part at a time. Drawn up from `main` at
`18a34f4`, with level seven read in its worktree at `82c21d4` (not landed). **Read again on
2026-11-20 against `main` at `d728d5a`,** at the user's word ("A lot of fixes have been done since
the plan was written. Check that it's still valid."): it holds, and what was changed in it is
under "Read again", below.

## Context

Seven levels are on `main`: the seventh, Dyeworks, which teaches mixing, was being built when
this was agreed and landed at `9c304aa` on 2026-11-19. The user asked that day for three more:

- "They should be vertical"
- "By the time they're implemented the dye combination feature will be done, so that can be used"
- "One should be vertical starting from the top and working downwards"
- "I think two should have secret areas, maybe accessed via a hidden passage"
- "The last one should combine multiple mechanics in it's puzzles"

Decided by the user, asked the same day:

- **Eight goes down, nine climbs, ten goes down and comes back up,** its exit beside its start.
- **They are new levels that take the scales and the vine,** which are built and which no level
  uses. Counterweight and Greenhouse of `plans/more-levels.md` are folded into eight and nine;
  Glacier, Tidewater and Sluice stay parked behind them. No float valve, no sluice board.
- **A secret area holds the level's golden gem,** with a few gems beside it. Nothing new is saved.
- **A hidden passage is a false wall:** rock the player can go through. Not a way behind a fall,
  and not a wall opened by a liquid nobody asked for.

Decided by me, each written so it can be said no to:

- **The secrets are in eight and ten.** Eight's is the easy one to find; ten's is seen through
  glass long before its way in is. Nine's golden gem is in plain sight and hard to get to.
- **A false wall holds water and not the player,** as a hatch does: under it the level's tiles
  are hatch, so the mask, the proof, the rules' flood and the two-tile rule for a door already
  know it, and no water ever shows where it is or lies still inside.
- **A false wall, once found, stays open for that run,** and is shut again by a restart.
- **Every level is 64 by 180,** assumes the twin burner and the magnet, and has three blocks.
- **Dyes are used where they do a job:** in eight to show whose water is in which pan, in nine
  for one gate, and all through ten.
- **Ten is a U:** two shafts side by side, down the left and up the right, a wall between them
  that is glass where a room is meant to be seen from the other side.
- **The names** Counterweight, Greenhouse and Confluence stand until the user gives others.

## What was found (2026-11-19, on `main` at `18a34f4`)

- **Used by no level:** scales, vine, crate. By one: raft (one), fountain and tipper (three).
- **No level's main direction is up.** What lifts a player past a held burn (158.4 px with the
  twin burner): a vine's leaves, a pan ridden, a column four tiles wide filled and floated, a
  lift, a raft, a fountain (to 55 tiles, in a shaft nine wide).
- **A wall the twin burner must not clear stands 40 px over its reach,** so a climb that needs a
  vine or a ride is 25 tiles or more with nowhere to stand (`CLIMB` in `src/parts/upgrade.js`).
- **Bars are as far open as their `from` says** (`src/parts/bars.js`), and the scales' `out` is
  their tilt, 0 to 1: a door wired from a pair of scales is their needle.
- **The proof sees a pan only at rest at either end,** and cannot ride a crate. A ride wants a
  stage that begins on the pan (`from`).
- **A vine** costs one sensor, never shrinks, wants a drain under the three tiles of its foot,
  and its `out` is how much has grown, so a door can be wired from it. Its leaves stand a tile
  either side of the stem, so water falling down the stem's column falls on the climber, and
  **a stream drags the player** (level six).
- **Nothing in the game looks solid and is not,** and the player is drawn after every part
  (`drawFront` in `src/draw.js`). Hatches are drawn from the tiles before the parts' `front`.
- **The magnet pulls a gem within 44 px if the player's box has a clear line to it,** and hatch
  is clear to the player: a gem near a false wall comes out through it.
- **The camera leads 12 px up and 34 down,** with the player 0.55 down the screen: about 18
  tiles are seen overhead. A climb's top is not seen from its foot.
- **Tall levels, from six and seven:** somewhere to rest every 26 tiles; a gap for a block is two
  tiles square in a floor two thick, under the stream; an open gap leaks, cured by weirs, and a
  weir is a `bars` nothing opens, since the rules' flood cannot see water rise; a little yellow
  turns all the water it meets green, so streams are kept apart by rock; a vessel that keeps
  what falls in it is spoiled by a mistake's green, so a vessel that wants a colour is a wheel.
- **A pipe hands on yellow as yellow and water as water, and green as the two it was made of**
  (read in `src/liquid.js` on 2026-11-20, not measured: no level sends a dye through a pipe, and
  seven has no pipe). A particle a pipe lays at its spout is laid as its own tank's liquid, as one
  that goes home is. So green goes into a mouth and comes out yellow and water side by side, which
  turn green again where they are in reach of each other: `T.mix` is 0.008 a substep and a step is
  six, about three chances a second, so most of it in about a second. How far down a spout's
  stream that is, is not known. The pipe's glass shows the liquid its sensor last saw.
- **How the post pass lights a picture of rock drawn over open air** is known from the sheet (P).
- **A new level is registered in three places:** `src/levels/index.js`, `tools/plays/<id>.mjs` and
  `TALL_LEVELS` in `tools/rules.mjs` (seven added itself to no line of `tools/touched.js`: a
  level's play is asked for there by its file's name). A new mural is its name in the list at the
  top of `src/parts/mural.js` and its drawing in `PICTURES` in `src/pictures/mural.js`. Every level
  needs one `aside` stage (`tools/wander/check.mjs`). The title's second page is in use: seven is
  on it, and `tools/house.mjs` holds the arrow.
- **Budgets:** 16 sources, 32 sensors (the player has three), 20,000 particles, 11,520 tiles.

## Parts, in the order they are built

- [x] P. The user picks from a sheet: a false wall's look, and level ten's outline
- [x] F. The false wall, a new kind
- [x] L8. Level eight, Counterweight: down, the scales, the first secret
- [x] L9. Level nine, Greenhouse: up, the vine
- [x] L10. Level ten, Confluence: down and back, everything, the second secret

Level seven has landed, with the mends these need (`tools/kinds/lever.mjs` drawing a tall level
whole, a door a lever drives having a `socket`). F follows P. L8 needs F; L9 needs neither and is built beside L8, each in a worktree
cut from `main`. L10 is cut once both have landed and is built to what they found.

Each part is held to its own checks, seen failing first, and lands on `npm run land` green,
merged and pushed by whoever merges; a builder never pushes. A builder works on the GPU. The
full check is run only when the user asks, so nothing here is tried on the CPU adapter.

### P. Shown first

One sheet, `plans/pictures/secret-sheet.png`, made with `tools/look.mjs --gpu --lab` from a
made-up level and a throwaway patch that is not committed. Each choice in the sun and in the cave.

1. **The tell,** on a false wall two tiles tall in a rock face: A1 a damp stain and a slow drip
   from its lintel; A2 mortar a tone lighter with a hairline crack; A3 no mark at all, found
   only by a trail of gems that runs into the rock.
2. **What is covered:** B1 the way in alone, the nook seen beyond it; B2 the whole nook, as
   rock, until the player is inside. Each with a golden gem inside, so its light is seen (or
   not) through the cover: what the post pass does here is not known until this is made.
3. **Level ten's outline:** the U as plain tiles at the game's scale, two shafts 30 tiles wide,
   beside level six's 64, to judge whether half the width is room enough before it is drawn.

Out of scope: anything kept. The user's choice is written under this heading.

**The user chose A1, B2 with the gem's glow held until the wall is found, and the U, on
2026-11-19.** So a false wall's tell is a damp stain and a slow drip; the whole nook is rock
until the player is inside, and what is inside gives no light and no sparks until then; and
level ten is two shafts 30 tiles wide. F and the levels are built to those.

**The sheet was made the same day:** `plans/pictures/secret-sheet.png` (1800 by 4565) and each
panel beside it as `plans/pictures/secret-*.png`, on the GPU at quality 2, by a builder in a
worktree (`2ccde0f`). Nothing of the patch is in the tree.

- **A1** a dark dithered stain with three streaks over the way in, and a pale drop that forms at
  the lintel and runs down the face about every 4.2 seconds; **A2** a one-pixel joint a tone
  lighter on three sides and a one-pixel crack; **A3** plain rock and four gems across the room
  that end at it. Each in the sun and by lamplight.
- **B1** the two-by-two over the hatch alone covered; **B2** the way in and the nook, nine tiles
  by three. Each as it stands and found, in the sun and in the cave.
- **C1** the U as plain tiles beside level six and a level of today's size; **C2** the game at a
  room of the U's left shaft, its twin through the glass, at 960x540 and at a phone's 844x390.

What making it found:

- **The cover cannot be told from the rock.** Painted by the game's own rock painting on a twin
  of the level with the box filled in, it is lit as the rock beside it is, in the sun and in the
  cave: no seam, no shadow, no outline.
- **A gem's light and sparks come through it.** In the cave the golden gem lit a soft disc of
  the rock about twenty tiles across, with its three sparks drawn over the cover; in the sun only
  the sparks showed, faintly. The gems' own pictures were covered. This is what the user's
  choice holds back.
- **The cover is a tile wider than its box on every side:** the real tiles draw a steel line and
  a shade on the rock over a hatch, and a cover cut to the box leaves them showing.
- **The magnet pulled nothing through** with the gems 48 px or more from the room's open air.
- **A picture cannot import `src/draw.js`,** which imports the pictures: the rock's painting is
  handed to it.

What the sheet does not show: the drip moving, the fade as a wall is found, how easily each
tell is missed at a run, a sun version of C2, and any phone but an emulated one. The sizes of
the stain and the joint were the builder's, and A1's stain is a smudge at the game's own size
in the cave.

### F. The false wall

A new kind, `falsewall`, in the three files and three lines `plans/toys.md` gives.

- **The entry:** `{ kind: 'falsewall', id, x, y, w, h }`, a box in tiles: what is drawn as rock.
  The level's own tiles inside it are the way in (hatch, two tall at most) and the nook (air).
- **The rule,** `src/parts/falsewall.js`, all state on the part: `found`, false until the
  player's box first touches a cell of the box, then true for the run; `out` 0 then 1; one
  event, `wallFound {x, y}`. No sensor, no source, no solid: it stops nothing, and the proof
  and the stuck hunt go through its hatch as they go through any.
  - `lint`: the box is inside the level; it holds a hatch tile with open air outside the box
    beside it (a way in); it holds no source and no drain; every gem inside it is further than
    `MAGNET.reach` from the open air outside its way in (or the magnet gives it away).
  - `knobs`, and `sample` (a nook in a wall of its room, one gem in it).
- **The picture,** `src/pictures/falsewall.js`, to P's choice: the box painted once as rock, by
  the function that paints the level's rock tiles (handed to pictures through `art`, so rock is
  drawn by one thing), and copied in `front` while not found, which costs no rectangle; faded
  over `fade` seconds of the game's clock once found, and cut at once with motion still. Its
  depth is the highest, so it covers the gems inside. The tell is A1's, in the palette's
  colours for the sun and for the cave, the drop moving by the picture's clock and still with
  motion still. No ink of its own. The cover is the box and a tile more on every side.
- **What is inside gives no light until it is found.** A new optional member of a rule,
  `hides(part)`: a box in level pixels, or null. The false wall's is its box while not found.
  The game gathers them each step as plain data; `src/lights.js` takes no light whose place is
  inside one and `src/fx.js` throws nothing up from inside one, and neither names a kind. It is
  documented in `src/parts/index.js`. A level that wants a hidden gem's glint seen (ten's,
  through its pane) covers the way in alone and leaves the gem outside the box. This is my
  design for the user's choice, made without reading how the lights are gathered: its builder
  says so if the code wants it another way.
- **The effect,** `src/effects/falsewall.js`: a sound and a little dust for `wallFound`. Its
  line goes at the end of `EFFECTS`. Nothing that exists is retuned.
- **`CLAUDE.md`:** an edge case for it (hatch under it; found for a run; gems kept clear of the
  magnet; nothing inside gives light until it is found, and a new thing that glows or sparks
  is held to that).

Proved by, each seen failing first:

- `tools/kinds/falsewall.mjs`, in Node: the player's path through the wall is step for step
  their path through a plain hatch; `found` and the event come once, on the step they touch the
  box; `snapshot` and `restore` keep it and a restart clears it; `explore` reaches the gem
  inside; a gem inside is not pulled while the player stands outside; a golden gem inside an
  unfound box gives no light to the lights' gathering and no sparks, and gives both once found.
- `tools/kinds/falsewall/liquid.mjs`, on the liquid: a tank poured against the wall for twenty
  seconds leaves no particle inside the box, and the player goes in dry. It counts with
  `censusAt()` and says where every particle is, as the pipe's check does since 2026-11-20, and
  flies the player once a step (the pilot, or `sluice.steer`), never once a frame.
- `tools/lint/falsewall.js`: a made-up level breaks each rule and is silent put right.
- `tools/rules.mjs` (the kind named nowhere else), `tools/drawn.mjs`, `tools/sparks.mjs`,
  `tools/shapes.mjs` (it says no states), `tools/hear.mjs`, `tools/panel.mjs`,
  `tools/settings.mjs` (no fade with motion still).
- Looked at with `tools/look.mjs --gpu --lab`: covered, half faded and found, in the sun and in
  the cave (covered, with a golden gem inside, beside `plans/pictures/secret-B2-cave.png`: no
  glow and no sparks on the rock), at tiers 0, 1 and 2 and `?flat`, at 960x540 and `--phone --size 844x390`.

Out of scope: a false floor or ceiling wider than a door; a wall that shuts again; a mark on
the title or a field in the save; a false wall that lets water through.

**Built on 2026-11-20,** by a builder on Sonnet in a worktree, in three commits (`d08d05d`,
`64af846`, `63e072e`), and read by the session that merged it. As specified, but for these:

- **`hides` is asked when it is wanted, not gathered each step.** `hiddenOf(game)` in
  `src/game.js` asks every part's rule, each time the lights are gathered and each time the sparks
  are stepped or answer an event (2.2 microseconds for level two's 56 parts). A list kept on the
  game was stale wherever a tool sets a part by hand and steps nothing.
- **What may stand in a hidden place is the thing's to say.** The first build had the false wall's
  lint import the gem's rule for the magnet's reach, and no part imports another: it was sent back.
  `look.hidden()` now gives a lint every place a part hides, with no kind named, and the gem's own
  `lint` says its two rules. `tools/rules.mjs` holds that no part imports another kind's file,
  seen failing on the first build.
- **A gem stands 6 pixels inside the box on every side,** a rule the plan did not have: its glints
  fly 5, and one thrown from a gem against the edge showed over the cover. So the box takes in the
  nook's floor and end wall: the made-up one is nine tiles by four.
- **Two checks that were there were changed.** `tools/drawn.mjs` allows a part that paints canvases
  of its own and nothing into the level's art. `tools/hear.mjs` says its left-over events every ten
  steps, not twelve, to have room for one more: the last four seconds of `--wav` are not what they
  were, and the game's own sounds are.
- **The rock's painting was lifted out as it stood** (`paintRock` in `src/draw.js`), read line for
  line against what it replaced. `view.motion` is new, for the fade.

Each check was seen to fail with its bug put back: the hiding, found once, kept and put back, a
restart, the magnet, the path through a plain hatch (a rule that moved the player, and one that
stopped them), the fade and the drop with motion still, each lint. On the liquid, with the hatch
made open air, 232 particles stood in the box and the player was wet; as built, none in twenty
seconds, every particle said for, the player dry.

**The landing runs,** both in the builder's worktree, on the GPU:

- Of `64af846`: all thirty stages held, 36 min 25 s, 14 min 50 s of it the lens. It runs every
  stage because the change touches `src/game.js` and `src/main.js`.
- Of `63e072e`, the mend: 41 min 36 s, **red on two.** The vine's check on the liquid ("shut off
  half way", 14.87 tiles twelve seconds on) held alone 2 times in 2. Level two's play failed on its
  flight to the frozen fall, and alone held 8 times in 13.
- **Level two's play was then counted by the merging session,** twelve at a time, turn about, on a
  quiet machine. `main`'s own code at `6039710`, played from the main checkout: 24 of 24. The same
  code from a worktree in the repo: 8, 9 and 10 of 12; from a worktree outside it: 7 of 12. The
  branch from its worktree: 9 and 9 of 12. So the false wall does not change it: **the play is
  unsteady from any checkout but the main one, 20 failed of 72 against none of 24,** at one of four
  beats (the gem under the thin ice, the first sprout's meltwater, the magnet taken at x 831 to 848
  where it is 785, the flight to the frozen fall). Why is not known, and it is not this plan's:
  it is said in `CLAUDE.md` under "What is not held".

Not seen: the drip and the fade moving; the stain in the cave at a run (it is a smudge, as the
sheet said); the new sound, by ear; a false wall in a real level; any phone but an emulated one;
the GPU's time with one on screen. Its pictures are `plans/pictures/falsewall-*.png`.

### What holds for all three levels

As `plans/levels.md` says a level is: never stuck, nothing hurts, a thing shown working before
it must be worked, first use safe and alone, taught on the wall without words. Each has
`stages` for the proof (one `aside` at least), `splits`, `medals` from its builder's runs, 12 or
more gems with one golden, three sprouts, a `block` with `plan` groups, and a play in beats
flown with `pilotFor(kit)`. Each room's water is its own (a tank wired to the gate before it, as
seven's are) unless said otherwise, and every drop that leaves a room finds a drain.

Each is proved by: `checkLevel` silent; `node tools/reach.mjs --level <id>`; `node tools/play.mjs
--gpu --level <id>` at `--speed 4` three times and `--speed 1` once; in every room that wants
more than one thing done, the play does one short and holds for thirty seconds that nothing
opens (level six was sent back for want of this), and that beat is begun alone (`--from`) and
held for 180 seconds of the game, three starts, or twenty where a vessel in the room wants a
colour: six's leaks showed only past thirty seconds, and seven's dyes once in 25 starts and once
in 150; `node tools/wander.mjs --gpu --level <id>`
with its table read; `tools/look.mjs` at every room at both sizes; the GPU's time for a frame in
its busiest room, by the panel's readout, said beside the same reading of level six taken that
day (`tools/perf.mjs` plays level one only, and no figure for six or seven is kept); then `npm run land`. Its file's
header says what building it found, and `CLAUDE.md` gains a bullet only for what the next
level's builder must know.

**Each is drawn to what level seven found,** which is in its file's header and in `CLAUDE.md`
("A level of the dyes"), and landed after this was agreed. What bears on these three:

- A run that must not leak through the air is a tunnel, roofed, with a tile hanging between its
  weirs; a wall a surge piles against has no top. A weir stops a run and not a splash.
- A gap takes all of a stream only under a fall or under a wall the run ends at; a run along a
  floor is 20 tiles at the most (`RUN`), and the levels' longest is twelve.
- A vestibule's floor drains to its hole, a tank over a shaft is grated over its mouth, and a
  ledge whose film drains into a vessel that wants a colour is drained away from it.
- A vessel that wants a colour and that a wrong move can reach is a wheel. A vessel that must
  keep what falls into it (a well that turns a pump) is reached by one of its two colours only
  through rock until the work is done, and held to the twenty starts above.
- A check that counts the liquid reads the clock with the count (`censusAt()`), holds a smoothed
  reading by its mean, and says where every particle is.

### L8. Level eight, Counterweight: the scales, going down

`src/levels/eight.js`, `tools/plays/eight.mjs`. The terrace at the top is in the sun. One stream
goes down it room to room by pipes, as six's does, with a yellow tank added in room four. In
every room the way down is shut by a door wired `from` that room's scales: **the door is the
needle.** A new mural, `scales` (water in one pan, the other rising, a door lifting with it).

1. **Met alone.** A valve opens the tank; its stream falls into the right pan; the pan sinks and
   the door rises as it does, in one screen. Nothing else to do.
2. **Asked for.** The stream falls through a gap into the left pan, which leaks: the door stays
   shut. A block in the gap carries the stream on to a hole over the right pan. The left pan
   empties, the right fills, the door opens. Taking the block back shuts it: the scales answer.
3. **Ridden.** A wide pair, and the way on a ledge 26 tiles up. A block fills the far pan; the
   near pan carries the player up. The pan goes four tiles higher than the ledge it is ridden
   for, and a trail of gems goes up with it: at the very top, in the wall, **the false wall,**
   and behind it the golden gem. Only a ride to the top reaches it.
4. **Two colours.** Yellow falls into the left pan from the first, and blue into the right once
   the valve is open: the pans are level and the door half shut. A block in the gap over the
   left pan sends the yellow on into the right. The door opens, and the right pan turns green,
   which is how the player sees that both streams are in it.
5. **The foot.** The exit.

Estimates: 4 pairs of scales (8 sensors), 4 pipes, 3 sprouts: 18 of 32 sensors; 6 sources.
Its own risks, each measured before the room is drawn round it: how far open a two-tile door
must be to pass a player and whether a level pair leaves it shut; what a pan's `travel` and
`arm` can be in 64 tiles for a ride of 30 (the lab's was 12 each way); whether a leaking pan
comes level fast enough to read (22 s in the lab) or wants a wider leak.

The dyes cannot spoil this level: the scales weigh every liquid alike, and nothing in it wants a
colour. Room four's green goes down its pipe and comes out at the foot as yellow and water, where
nothing counts it.

Out of scope: two pairs of scales chained; a pan held by ice; a crate as a weight.

**Built on 2026-11-20,** by a builder on Sonnet in a worktree, in eleven commits (`db29edd` to
`76c9318`) and a merge of `main` with level nine in it (`b70e3f6`), and read by the session that
merged it, which changed one line of its stages. As specified, but for these:

- **The dyes are room three and the ride is room four,** and the foot is under the ride. A way
  on from a ledge up a hall to a room under that hall crosses the hall and cuts it in two: the
  first drawing did, down a pillar, and a player who landed from the chute above flew to the
  ledge. The way on is now a chute down the rock beside the pans' columns.
- **The ride is 22 tiles, not 26:** a pair that lifts 26 has an arm of 27 and hangs its pans at
  the walls of a level 64 wide. 22 tiles is 176 pixels against a held burn's 158.4, so the
  margin is 17.6 pixels and not the 40 this plan asks of a wall; the proof holds that the top is
  not come to from the shelf. **The false wall's way in is at the height of the way on,** across
  the pan from it, not four tiles higher: the ride that goes on is the ride that finds it.
- **Room three's colours come from two tanks of its own, opened by one valve,** not from the
  stream: a stream that comes by a pipe cannot be held until a valve is opened. So the stream
  goes down as far as the hall, and there are three pipes, not four.
- **The scales' answer to a block taken back is shown in the hall, not in room two:** a pan
  risen to the slab hides the block set over it.
- **The right pan of the dyes' room turns green by itself,** 104 to 139 seconds after the valve
  with no block set (7 starts of 8), from a trickle of yellow over the tunnel's weirs. The door
  does not open and the yellow's pan stays yellow, 10 starts in 10 over 180 seconds. But the
  room's sign that both streams are in one pan is given, late, to a player who has done nothing.
  It is not mended.
- **A rule was added to the scales' lint:** two tiles clear over a pan at its highest. A pan
  raised to a roof is a sealed box, and the play sat a landing player in one, under their own
  block, about one run in thirty. Rooms two and three now stop two and three tiles under theirs.
  `tools/lint/scales.js` has the made-up level that breaks it.

What it measured first: a two-tile door passes a player at a tilt of 0.85 and not at 0.8, and a
level pair leaves it shut (in Node); a leaking pan four by three comes level 2.3 seconds after
the block, so no wider leak is wanted; the ride is 4.4 seconds, and the near pan is at the top
11 to 13 seconds after the block, the player on it within 3. In the dyes' room the water's mouth
over the tunnel's end turned the yellow's pan green in 3 seconds, and has a shaft of its own;
splash between the pans spoiled 10 starts of 12, and none of 32 with a rib hung between them.
Sensors 17 of 32, sources 6 of 16, 12,920 particles. The GPU's time for a frame, from the panel,
with the other builder on it: 2.1 to 4.3 ms (level six, the same day, 2.4 to 10.3).

**Its proofs:** `checkLevel` silent; the proof of all six stages; the play won 3 times in 3 at
speed 4 (244.3 to 249.5 s) and once at speed 1 (245.4 s), every gem and all three sprouts; one
short held 180 seconds in room two and in the hall, 3 starts in 3 each, and in the dyes' room
as above; the stuck hunt found nothing (283 places asked from, none lost), having first caught
two faults that were mended; every room looked at, at both sizes.

**Changed by the merging session:** the stages left the golden gem out of what each stage
before the ride must not reach. It is in now, and the proof holds it (19 lines, none failing).
After it the quick check held (1,686 lines) and the level's play won once more (249.6 s).

**The landing runs,** in the builder's worktree, on the GPU. The first stopped at the quick
check, on the new mural drawing a rectangle of no height, which was mended. The second, of
`b70e3f6`, the branch with `main` and level nine merged in: 40 min 44 s, 22 of 23 stages held,
**red on level five's play** ("what the bucket runs over fills the well under the last lift",
60 s waited), which then held alone 3 times in 3.

- **Level five's play was then counted by the merging session,** one play at a time on the GPU
  at four times speed, 114 plays in 85 minutes. It failed 24 times, 22 of them at one line, "the
  trough is crossed afloat" (25 s and not across). On the branch from its worktree, 3 of 12
  failed; on `main` at `57156cb`, 5 of 12 from a worktree and 4 of 12 from the main checkout.
- At the two commits before level nine landed it held 24 of 24, which looked like level nine's
  doing. It was not: with either half of that change taken out it still failed (4 of 10 and 2
  of 10, against 1 of 10 as it stood), and played turn about, `9b62e4d` failed 2 of 12 and
  `57156cb` 3 of 12. The 24 that held were eleven minutes in a row by the clock.
- So **level five's play is unsteady at its trough at every commit tried, in spells, and
  neither level eight nor level nine is the cause.** Why is not known. It is in `CLAUDE.md`
  under what is not held. The failing check is one the change's files ask for, so the push
  waited on the user, who said "Merge and push" with the counts before them.
- **The cause was found the same evening,** asked for by the user: level five's play was steered
  once a frame, and in a slow frame the player fell through the trough before a frame saw them
  wet. It now flies with the pilot, once a step: 18 of 18, turn about with the old play's 11.

### L9. Level nine, Greenhouse: the vine, going up

`src/levels/nine.js`, `tools/plays/nine.mjs`. The start is at the foot, in the cave; the exit
is at the top, in the sun under a glass roof. Each climb is a shaft 26 to 30 tiles tall with
nowhere to stand in it until its vine grows. **Water comes to a vine's foot along the floor from
a spout low at the side, never down the shaft the player climbs.** Falling back is always safe:
a vine never shrinks. A new mural, `vine` (water at a shoot's foot, leaves, a figure climbing).

1. **Met alone.** A valve at the foot. The first vine grows in sight as its foot is wetted, and
   the player climbs it leaf by leaf.
2. **Asked for.** The stream runs past the shoot and down a gap to a drain. A block in the gap
   sends it on to the foot.
3. **Chosen.** One stream, a lever and its flap, two vines: one to the way on, one to a ledge of
   gems and a sprout. Both can be grown, one after the other, and nothing is lost by the order.
   The golden gem is in sight in an alcove above and between them, reached only from the top
   leaf of the second once both are grown (the `aside` stage).
4. **Mixed.** A door in the shaft's roof wants green: a yellow stream and a blue one are joined
   by a block over a wheel that wants green, and the same water runs on to the vine's foot. One
   stream, two uses: the door winds open while the vine grows up to it.
5. **The roof.** The last vine pushes the glasshouse's hatch open as it grows (a door wired
   `from` the vine). Out into the sun, and the exit.

Estimates: 6 vines, a wheel, 3 sprouts: 13 of 32 sensors; 7 sources.
Its own risks: a vine's `need` for a climb of 28 tiles in about fifteen seconds; whether a
gutter along the floor keeps enough water under the foot's three tiles over a drain; whether a
climb reads with 18 tiles seen overhead, which is the user's to say with the level to play (the
camera's `leadUp` is a number in `CAM`, and changing it is not this plan's).

Room four is level seven's gutter turned on its side (a block sends the yellow to a wheel that
wants green, which the water reaches too), and is drawn as that room came to be by the time
it landed: the yellow's run a tunnel, the wheel a wheel. A vine grows on any liquid, so with the
block short it may grow on water alone to a door that stays shut: nothing is lost by that. No
run to a vine's foot is longer than twenty tiles.

Out of scope: a vine that shuts a way when grown too soon; meltwater and ice; a pumped pipe.

**Built on 2026-11-20,** by a builder on Sonnet in a worktree, in six commits (`da33989` to
`f469cb4`), and read by the session that merged it, which mended one thing. It landed before
level eight, so until eight lands it is opened by clearing seven. As specified, but for these:

- **The golden gem does not need both vines.** It is in an alcove over the chamber the second
  vine of room three climbs to, seen from room four and reached through a hole in the chamber's
  ceiling: the second vine alone gets it. The builder found no way to make it want both that kept
  "either order, nothing lost". So it is in sight and off the way, and not hard. The `aside`
  stage grows both, since the play does.
- **Room four's water waits for the yellow.** With both tanks wired alike, as drawn here, the
  wheel that wants green wound with no block set, at 21, 31 and 45 seconds of three starts: a
  pool of green stood between the weirs, crept over the first as drops, and a few drops turn all
  the water they meet. So the block sends the yellow over two weirs and through a small wheel
  that wants yellow, which opens the water tank; the water meets the yellow over the wheel that
  wants green, which winds the door, and runs on to the vine's foot. With the block short there
  is no water, nothing is green, and the vine does not grow: it is not "grown on water alone to
  a shut door". Held 180 seconds with no block, 20 starts in 20, all from one kept start.
- **Two blocks, not three:** only two gaps want one. **The sprouts stand in the streams' runs**
  (rooms one, three and five), not on the ledge of gems. **Every climb is 28 tiles.**
- **A room is nine rows tall with its tank carved in the rock over it,** a grate in each mouth:
  the first build stood a tank on the floor and the proof flew the shaft from its top.
- **`tools/watch/check.mjs` named `nine` as a level the game does not have,** and now says
  `nowhere`.
- **No lint rule was written** for the leak: level seven's gutter is wired the same way and
  holds, so a rule on tanks wired alike would refuse it. It is in the level's header and in
  `CLAUDE.md`.

What it measured first, in a made-up level on the GPU: a tank 8 by 8 with a wall behind its
stream gives a vine its gulp (48 particles a second) over a run of 18 tiles, and without the
wall half of it; so `need` is 24, and a vine is full 16 to 23 seconds from its water. Sensors 11
of 32, sources 6 of 16, 11,436 particles. The GPU's time for a frame, from the panel, with the
other builder on it: 2.66 ms in room four (level six, the same day, 3.62).

**Its proofs:** `checkLevel` silent; the proof of all seven stages (run again by the merging
session: 23 lines, none failing); the play won 7 times in 7 at speed 4 (225.7 to 230.4 s) and 2
in 2 at speed 1, and once more by the merging session (226.5 s); one short held 180 seconds in
rooms two and three, 3 starts in 3 each; the stuck hunt found nothing (586 places, 437 asked
from, none lost, 13 minutes); a best run's ghost says `tall` and ends at y 1,440; every room
looked at, at both sizes.

**The landing runs,** in the builder's worktree, on the GPU. The first was red on two, both
the level's own and both mended: the quick check (the recording's check above) and the phone's
(the player at the start stood under the right button at 844 by 390: the start was moved three
tiles). The second, of `7431b99`: all 21 stages held, 38 min 27 s, 20 min 25 s of it the lens.
Level two's play held in both.

**Mended by the merging session:** room four's two wheels stand 36 pixels apart and were drawn
one over the other, each 52 across. They are now small ones (`r` 12 and 16, which only the
picture and the sparks read), and they still glare in the dark of that room, which is the
user's to judge. After it: the quick check (1,663 lines), the house, the phone, the pad, the
kept game, the pilot and the level's play (226.7 s), all held, each run alone. The lens, the
liquid's own checks and the other levels' plays were not run again: nothing they read changed.

### L10. Level ten, Confluence: down and back

`src/levels/ten.js`, `tools/plays/ten.mjs`. The start is at the top left in the sun and the
exit at the top right, a wall between them that is glass where a room is meant to be seen from
the other side. Down the left shaft, across the foot, up the right. Every puzzle uses two kinds
or more. The player holds four blocks, one for each gap.

**Brought up to what eight and nine found, 2026-11-20,** by the session that landed them, before
a builder began: the rooms below are as changed, and what was changed, and why, is listed after
them. The user's go-ahead was "Build level ten", given with the three findings named.

**The rooms are in pairs across the wall,** each left room beside the right room it starts:
one and seven, two and six, three and five. A left room solved is seen, through the glass, to
start its twin, and the climb home is made on what the player set going. **The link is a wire
(`from`) wherever a wire will do.** Water crosses the wall only where the water is the point:
room three's pipe to a vine's foot, and the foot's pump.

**Nothing on the right hangs on a thing the left can undo.** The player cannot go back, so a
twin is wired only from what stays: a valve walked into, a wheel that has wound, a vine that has
grown. Never from a pair of scales or anything a block holds: a press with no block in hand
brings the oldest one, and scales answer at once.

Going down:

1. **Dyes, blocks, a wheel.** Twin: the fountain. A block sends the yellow to meet the water
   over a wheel that wants green, which winds the door. Drawn as level seven's gutter or as level
   nine's fourth room came to be (the yellow first through a small wheel that wants yellow, which
   opens the water), whichever holds. The fountain is wired from this door and is seen to wake.
2. **Scales, blocks, dyes.** Twin: room six. As level eight's dyes' room: a tank of yellow and a
   tank of water of its own behind one valve, a rib between the pans, the water's mouth in a
   shaft of its own. Level, the door is shut; the yellow sent across, the needle rises. Past the
   door a valve stands in the way down, and room six's tanks are wired from that valve. By this
   room or its way down, a pane in the dividing wall shows a golden gem inside the wall.
3. **A lever, a flap, a pipe, a vine.** Twin: room five. The stream falls on a flap. As it
   stands it runs to a sprout and a drain; with the lever thrown it goes down a pipe's mouth, and
   the pipe lays it at the foot of the vine across the wall, which is seen through the glass to
   grow. **The door down is wired from that vine,** so it lifts as the vine grows and nobody
   leaves this room with the climb home ungrown.
4. **The foot.** One room the whole width. A valve in the way opens a tank of yellow and a tank
   of water, which arrive apart; a block joins them in a well that wants green, and the well
   turns the pump that lifts the foot's water up the right shaft. Until the block is set the
   yellow reaches the well only through rock.

Coming up:

5. **A vine, a wheel, dyes.** The vine grown from room three stands in its shaft, and over its
   top is a door. The pump's spout pours over a wheel that wants green, and the wheel winds that
   door. The climb, and through it.
6. **Scales, a vine, a block, and the second secret.** Two tanks, opened from room two's valve.
   One lays its stream along the floor to this room's vine, which grows to a door over its top:
   the needle of this room's scales. The other falls through a gap into the pan that leaks; a
   block in the gap sends it on to the other pan, and the needle rises. **The second false wall**
   is in the dividing wall, off this vine's shaft, higher than a held burn reaches from the floor,
   so only the grown vine comes to it. Its box covers the way in alone: the chamber behind it,
   with the golden gem, is the one seen through the pane on the way down.
7. **The fountain.** Running since room one was solved. Walked into at the top of room six's
   climb, it is a ride of thirty tiles up into the sun, and the exit. It asks nothing: it is the
   level's moment of plain joy, as the magnet's hall is in level two.

Estimates: 2 pairs of scales, 2 vines, 2 or 3 wheels, a well, 2 pipes (room three's and the
pump's), a fountain, 3 sprouts: about 18 of 32 sensors with the player's three; about 12 sources
(nine tanks, two pipes, the fountain). **The particles are the tight budget:** nine tanks of
nine's size and a fountain are over 20,000, so the tanks are as small as their jobs allow.

Measured first, each in a made-up level on the GPU, before a room is drawn round it:

- **Green through the pump.** A pipe hands green on as yellow and water side by side, which are
  green again about a second on (read in `src/liquid.js`, never run): how far under the spout the
  wheel that wants green must stand to be turned by it.
- **The pump.** Level five spent an hour making one turn and stop: it is turned by a well, never
  a wheel, and the rule for a vessel fed by a pumped pipe is `VESSEL`. That the well is not
  filled by strays with no block set is held 180 seconds over twenty starts. **If the pump
  cannot be made steady, room five's wheel is fed by two tanks of its own, opened from the
  well,** and that is said as a departure.
- **A door wired from a vine across the level.** A two-tile door passes a player at 0.85, so
  the vine is then 24 tiles of 28: that the climb is finished from its top leaf by a burn, with
  the lever thrown back at that moment, or the door is made to pass only a full vine.
- **A door over a vine's top.** A vine's `out` goes on to 1 under a shut door and its leaves
  wait (read in `src/parts/vine.js`): that the last leaves open when the door does.
- **The fountain in half the width:** a rise of thirty tiles in a shaft nine tiles wide or more,
  inside a shaft of twenty-nine, its water falling back to drains, and what it costs in particles.
- **Scales in half the width:** an arm of eleven at the most, a travel of ten.

As for the other two: `stages` with the false wall as the `aside`, `splits`, `medals`, 12 gems
or more with the golden one, three sprouts, a `block` with its `plan`, a play in beats flown
with the pilot. One short is held 180 seconds in every room that wants more than one thing:
three starts, and twenty in rooms one, four and five, where a vessel wants a colour.

**What was changed from the plan as agreed, and why:**

- **Room six has no ride.** A pair of scales cannot lift further than its arm is long, and half
  the level's width gives an arm of eleven: a ride of ten tiles, where a held burn climbs
  nineteen. Level eight's ride took the whole width. So the scales are a needle here, as in
  eight, on a door over a vine.
- **The second secret is reached by the vine, not by a ride.** It is off the vine's shaft,
  where only the grown vine comes. As in eight, the way on is the way that finds it.
- **Room three's lever no longer chooses between two things the right side wants.** It cannot be
  reached again from the right, so a player who chose one and went on would be stranded for want
  of the other. It sends the stream across or does not, and the door waits for the vine.
- **The twins are started by wire, not by piped water,** but for room three's vine and the pump:
  green through a pipe arrives as two liquids, and a wire is seen through the glass as well.
- **The fountain has no lever.** It is woken by room one's door, which is the pairing.
- **Four blocks, not three,** for four gaps, so that nothing must be brought from a gap behind.
- **Room one is drawn to hold,** by seven's form or nine's: with both tanks running alike nine's
  wheel that wanted green wound in 21 to 45 seconds with no block set.

Known of eight and not asked of ten: the pan that keeps what it is given turns green by itself
about a hundred seconds on (eight's dyes' room). Room two has the same pans. If the pocket
between its tunnel's weirs can be drained to the yellow's own floor without the rules calling a
vessel unfed, it is, and that is said; if not, it is as eight's.

Out of scope: ice, the tipper, the raft, the crate, a lift; a way through the dividing wall; a
ride on a pan; a change to any kind's rule beyond a new lint with its made-up level.

**Built on 2026-11-20 and 21,** by a builder on Sonnet in a worktree, in seven commits (`359ff9f`
to `08d06cc`), and read by the session that merged it, which found two faults the builder's
proofs had passed, mended both and wrote one as a rule. The pump held, so the fallback (tanks of
room five's own) was not used. As this section draws it, but for these:

- **It is built in 118 of its 180 rows;** the lower 62 are rock. `tools/rules.mjs` holds a tall
  level to 64 by 180, and the level was not made a new size for it.
- **The way down a room is a door in the floor where the player lands,** not a door in a wall:
  the left half is 28 tiles wide and a doorway wants an alcove. Bars shut are a floor, and pass a
  falling player at 0.94. The first drawing put room one's in its pit's floor, and the pit's whole
  waterfall went down the chute and opened room two's door untouched; so each left room is
  entered and left at its west, with the run of its water away from the door.
- **Room three's door opens when its vine is full,** not at 0.85: a floor door passes at 0.94,
  which is 33 of 35 tiles. The question of a wall door wired from a vine was not asked.
- **The climbs are 35 tiles,** since the left half takes 101 rows and the fountain 30.
- **The water tanks of room one and of the foot are opened by a wheel that wants yellow,** as
  nine's is, not by the valve: wired alike, one start of two had the well green and the pump at
  0.4 in 18 seconds with no block set.
- **The pump's wheel is in a gallery beside the vine's shaft,** seen from room three through the
  glass, not in the shaft's roof.
- **The scales are small:** room six's arm 5 and travel 2, room two's travel 1 under its slab.
- **Room one is nine's fourth room as drawn, not mirrored.**
- **A door wired from a vine and a door over a vine's top were not measured in made-up levels:**
  they were read from the rules and then played.

What it measured first, on the GPU: a well 8 by 4 fills with about 1,100 green (`out` 0.41) and
its pump passes 165 to 185 particles a second; the green is green again within a tile of the
spout, and a wheel three tiles under it is wound 8 to 13 seconds after the pump begins; with no
block the pump did not turn in 120 seconds. A fountain rising 30 in a shaft 28 wide wants a
pillar the whole way up its side: walked into a low wall it carried nobody to its head in 8
tries, and with a pillar of 27 tiles 4 of 8 stood on the ledge in five seconds. A vine fed
through a pipe drinks about 15 particles a second, not 48, so its `need` is 14. Sensors 21 of
32, sources 12 of 16, 17,534 particles. The GPU's time for a frame: 4.96 ms, beside level six's
4.90 and 4.87.

What the merging session found and mended, each with a check seen to fail first:

- **The magnet drew the golden gem out through the false wall.** The chamber was four rows tall
  with its way in level with the gem and only the way in covered, so the gem's rule about a
  hidden place said nothing. A player standing on the vine's leaf beside the hatch had the gem
  come to them through the rock, the wall not found: in Node from anywhere across the shaft in
  8 to 18 steps, and in the play with the old chamber put back. The chamber is now a shaft ten
  rows tall with its way in under its roof and the gem at its foot, 57 pixels from a body in
  the hatch where the magnet reaches 44, still seen through the pane from room two. **The gem's
  `lint` now refuses a gem that would be drawn through a hidden place** from anywhere a player
  fits outside it, with a made-up level in `tools/lint/falsewall.js`; it refused level ten as
  the builder drew it and is silent on the nine other levels.
- **The west end of the foot flooded.** Room three's lever is on the way back to its door, so
  the play, and any player going home, throws it off again; the stream then runs on over its
  drain, down the open door and into the west end of the foot, which the gap's hatch shut in
  and nothing drained: 1,274 particles in two minutes and rising. The player floated there, too
  high to walk through the hatch to the gap. The play at real time failed on it (no block set),
  and from a kept start 3 runs of 6 did; the builder's plays and the landing run had passed with
  720 to 880 particles standing. The floor there is now drained wall to hatch, and the play
  holds that it is dry underfoot. No rule was written for it: the rules' flood does not follow
  water that runs on over a drain, which `plans/tall.md` already says is owed.
- **The proof's stages said less than they meant:** room six's tanks and vine are opened by the
  valve under room two, and were worked only from the pump's stage. They are worked from room
  three's, so "the chamber is not reached yet" is proved with that vine grown.

Proved by: `checkLevel` silent; `node tools/reach.mjs --level ten`, all seven stages, the chamber
its `aside`, the golden gem out of reach at every stage before the pump's; the play on the GPU
after the mends, three at speed 4 (won at 300.2, 301.6 and 315.0 seconds) and one at speed 1
(302.9), every gem, the golden one and all three sprouts each time; held 180 seconds with one thing short, each begun alone from a kept start: room one 20
starts in 20 and the foot 20 in 20 (the builder's, before the mends), the foot again 3 in 3 after
them, rooms two, three and six 3 in 3 each; the stuck hunt after the mends, 12.3 minutes, 458 places asked from and none lost, "found
nothing" (the places it left alone, 63, were inside a shut door or a pan). Room two's right pan turns
green by itself by 180 seconds, as eight's does, and its door does not care.

Landed on `npm run land` of `c2025db`: all held, in 35 min 40 s (the quick check 4 min 31 s, the
lens 14 min 54 s, every level's play on the GPU, level ten's in 1 min 40 s), and no check failed
once and passed again. The builder's own landing run, of `08d06cc` before the mends, had held
too, in 35 min 32 s: it passed over both faults. These words were added after the run, on the
quick check.

Not known: the CPU adapter, any phone, how it is by hand. A body standing beside room three's
pipe mouth slows the vine to 10 tiles in 65 seconds. Room six is cramped, and a step into the
hole beside its pans drops the player down room five's shaft. The fountain takes a player up
when they walk into its pillar, and not always at the first try (the play allows itself four).
The medals are a script's with five waits of thirty seconds in it. Whether "sealed" at two
tiles under a slab (room two's first pans) is a pilot's trouble or a player's was not asked:
the scales' rule allows two tiles and level eight has them.

## Read again, 2026-11-20

Asked for by the user, after level seven and three rounds of mends had landed (`a309a78` to
`d728d5a`: level seven and its liquid mend, level six's play, the ice, recording, pipe and vine
checks). Read against the code, nothing run on the liquid.

**It holds.** Nothing the user decided, no part and no room is changed. The scales, the vine and
the crate are still used by no level; the files the false wall leans on (`src/draw.js`,
`src/lights.js`, `src/fx.js`, the gem, the pictures' and the parts' lists) are as they were; the
budgets and the two-tile door are as they were; `SOFT` is empty, so every liquid check of a
landing run is on the GPU.

What was changed in this file, each where it belongs:

- **The pipe and the dyes,** which was "not known", is read from the code: level ten's pairing
  stands, and its first measurement is narrower.
- **Level seven's later findings** (the tunnel, the gap under a fall, the drained vestibule, the
  wheel) are named under "What holds for all three levels", since seven was read here before
  it was finished.
- **A room one short is held for 180 seconds over many starts,** not thirty seconds once: seven's
  leaks were rarer than thirty seconds shows.
- **Level ten's well** is said as a risk, with what it is drawn to.
- **A level is registered in three places,** not four, and a mural in two.
- **The GPU's time is read from the panel:** `tools/perf.mjs` still plays level one only, and
  there is no figure of level six's to stand beside.
- **The false wall's check on the liquid** counts and steers as the mended checks do.

What it costs that the plan did not say: the quick check is 201 s with seven levels and grows by
a level's proof with each of these.

## Out of scope, for the whole plan

- Glacier, Tidewater and Sluice, the float valve and the sluice board, which stay parked.
- The mends `plans/tall.md` says are owed: the rules' flood following water that fills and runs
  over (so weirs stay parts and no bucket sits under an overflow), the stuck hunt pressing
  `place`, `tools/perf.mjs` playing more than level one, the hand lists of tall levels.
- The camera, a third dye, a new gift, a mark for a secret on the title.

## What will not be known when this is built

- **Whether a secret is found,** by a person who is not told there is one, and whether a climb
  and a U read. Only a person playing can say.
- **How the new sound sounds,** and anything moving: every picture is a still.
- **Any phone,** and the CPU adapter, until the user asks for the full check.
- **The medals** are a script's.

## Verification, end to end

After L10 lands: `npm run land` green on `main`; `node tools/play.mjs --gpu --level <id>` for
all ten levels at `--speed 1`; the title lists ten over two pages, each shut until the one
before is cleared; a best run of nine replays its ghost to the top and of ten round the U; each
golden gem taken in a play lights its mark on the title; `npm run full` if the user asks.

**Done on 2026-11-21,** from `main` at `8b48a5d`, on the GPU:

- **Every level played at real time.** One to ten, one after another: nine held at the first
  playing (won at 55.9, 119.3, 70.4, 110.5, 186.8, 110.7, 244.7, 225.3 and 312.4 seconds of the
  game for one and three to ten), each with every gem and its golden one where it has one.
  **Level two's failed one check,** "the door is all the way open within 30 seconds of the first
  water reaching the wheel", with the door open and the wheel wound in ten seconds: the play's
  watcher notes the door on the step after it opens, and at real time, a step a frame, the script
  asked before that step. The fault was the play's, made on 2026-11-20 when it was moved to the
  pilot and counted only at speed 4. It now waits for the note: 3 of 3 at real time and 3 of 3 at
  speed 4, turn about. It was seen to fail once and was not counted before the mend.
- **The wall between the start and the exit is glass,** as this plan drew it and the builder did
  not: rock stood there, and the exit showed only because the camera is wide. Looked at, and the
  proof and the play hold with it.
- **The title lists ten over two pages,** seven to ten on the second, each with its padlock:
  looked at in the page. That a level is shut until the one before is cleared, and that a golden
  gem lights its mark, are held by `tools/house.mjs` on made-up lists and were not played by hand.
- **Ten's best run is kept as a ghost of a tall level and goes round the U** (its play holds it).
  Nine's ghost was not looked at replaying.
- **The landing run of level ten** played all ten on the GPU at four times speed and held.

`npm run full` was run when the user asked for it, on 2026-11-21, of `71aa5ac`, on the CPU adapter
with nothing else on it, every stage run whether or not one before it failed: all 24 held, in 85
minutes (the quick check 262 s; house 93, settings 37, phone 216, pad 26, kept 9, the recording 20,
pilot 10, panel 9, hear 14; the liquid 135, mixing 134, the lens 1,995; the kinds on the liquid:
block 247, crate 105, false wall 105, fountain 88, ice 146, pipe 307, routing 56, scales 388, vine
320; a level of another size 99; level one's play 277, won at 55.5 s of the game). None failed and
was run again. What that tried of eight, nine and ten on the slow adapter is their kinds in made-up
levels (the scales, the vine, the false wall, the block, the pipe, the fountain). The full check
plays level one alone, so the plays of eight, nine and ten have still not been on the CPU adapter.
