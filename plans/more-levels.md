# More levels: four to ten, and what they are made of

State: taken up by `plans/eleven-to-fifteen.md`, agreed 2026-11-21: Glacier, Tidewater and Sluice are that plan's eleven, twelve and fifteen, designed again for the tall form and without the freeze tool, and the float valve is its; the sluice board is a door wired from its treadle. What is below is kept as it was written.

Read against `main` on 2026-11-18. Built: the down burn, level four (`ede2775`) and level five (`83349e5`), and the kinds the next two levels here teach, the scales and the vine. Level five's stuck hunt was finished (`2f7c457`); its route for the quick is still owed. Not started: the five levels below, the float valve and the sluice board. Since `plans/tall.md` was agreed on 2026-11-18, levels six and seven are that plan's (blocks, then mixing), and the five below follow as eight to twelve, each laid out tall, 64 tiles by 180, with the start at the top and the exit at the foot: they are numbered so here. Glacier and Tidewater were designed around the freeze tool, which was taken out on 2026-11-18, and want designing again before they are built. Since `plans/eight-to-ten.md` was agreed on 2026-11-19, levels eight to ten are that plan's: Counterweight and Greenhouse are folded into its eight and nine (the scales going down, the vine going up), its ten is a new level, and the three left here, Glacier, Tidewater and Sluice, follow as eleven to thirteen and are numbered so below.

Planned 2026-11-13 on the branch `juice`, since brought to `main` and deleted. The user wants at least ten levels and, while away, gave leave to invent mechanics, tools and effects for them. This is the plan they come back to: every invention here is written so it can be said no to. It follows `plans/faster-levels.md`, whose tools each level here is built with.

What holds for every level is in `plans/levels.md`: never stuck, nothing hurts, a thing is
shown working before it must be worked, first use safe and alone, taught without words.

## Two changes to what there is, both the user's own

### The down burn

The user, after playing: melting ice is hard because the jet must be feathered just above
it, harder under water, and a burn off centre leaves the hole too narrow. Their idea was
a control that fires the jetpack without flying, burning wider than the player.

One new control, **down**, turns the jetpack over: it thrusts the player downward.

- **Standing,** it cannot push them through the floor, so it only burns: the flame plays on
  what is under their feet, a tile wider than the player on each side, and melts ice there
  at the rate a hovering flame does at its best. The player stands still and melts down
  through what they stand on. This is the "burn in place".
- **In water,** it drives them down against their float: a dive. Let go, and they rise.
  Ice at the bottom of a pool is dived onto and burnt. Gems under water are dived for.
- **In the air,** it speeds the fall to the fastest fall and no faster.
- It burns fuel as the jet does. Fuel comes back standing and floating as now, so a dive
  is as long as a tank, and a player who runs dry under water floats up: never stuck.
- It is the down arrow and S on a keyboard, the d-pad or stick down on a pad, and on a
  phone a fifth button shown only where it has a use (over ice, in water), as the freeze
  button is shown only when the tool is held.
- The jet and the down burn held together are the jet: up wins.

What it changes that is already proved: nothing, where it is not pressed. The proof
(`tools/reach.mjs`) learns to press it, since a dive reaches places a float does not, and
levels one to three are proved again with it: a place only a dive reaches must have a way
out that a float or a held burn makes.

- [x] The rule in `src/game.js`, its numbers in the tuning, the control in `src/input.js`
  (keys, pad, the phone's button, the settings' list of controls), the flame drawn
  turned over, its sound the jet's. After pass 5's part C, which is in those files now.
- [x] The proof presses it; levels one to three proved and played again.
- [x] A wall picture for it where it is first of use; the burn's flame gives light as the
  jet's does; the ghost shows it. (With level four.)

Landed 2026-11-14, with levels one and two (level three takes it when it lands). A floor
of ice four tiles thick: 1.03 seconds standing, 2.82 hovering with the jet. A dive sinks at
78 pixels a second and one tank reaches the floor of a pool six tiles deep. The tank does
not come back while the burn is held, or a standing burn would never run dry. No level
needed changing: with dives searched, every claim of levels one and two holds.

### Slivers of ice melt away

Landed 2026-11-14: ice the flame has touched that is left one or two cells thin,
with air or water at both ends, crumbles within half a second. The frost's pillars are not
touched by it. At level two's frozen fall a burn three pixels off centre left a strip of 58
cells holding the reservoir back; it leaves none, and the fall burns through in 3.7
seconds where it took ten.

Widened the same day from "one or two cells" to "thinner than a tile": on the CPU adapter an
off-centre burn of the fall once left a strip three cells wide, which stood and held the
reservoir back, the very thing the rule is for.

## New kinds, each with the level that teaches it

Each is three files in the kit and its checks, as every kind is, and comes with rooms of
its own (`plans/faster-levels.md`).

- **The pipe.** A mouth that takes water in and a spout somewhere else that lets it out:
  water that goes down the mouth is laid at the spout, by the same means that water lost
  down a drain is laid back in its tank. A pipe may have a **pump** on it that passes water
  only while something turns it (a wheel's `out`, a lever). It is how water goes uphill,
  and how one room's waste is the next room's supply. Drawn as the pipes already on the
  backdrop, lit where water is in them.
  Landed 2026-11-14 (the kind; its level is to come). On the real liquid on both adapters:
  3,762 particles poured into a mouth at the bottom of a made-up level, 3,680 in the basin
  at the top thirty seconds on and the rest a film on the tank's floor, none lost; a still
  pump keeps every drop; turned, it passes 150 a second to within one. A pipe costs one of
  the sixteen sources and one sensor. Left for level five's builder: the level's rules
  cannot yet follow water through a pipe (a wheel fed only through one is told it is fed
  by nothing); a tank wired from a lever draws wrongly; and the drawing's ceiling of
  rectangles a frame is nearly met (693 of 700).
- **The scales.** Two pans on a beam. Water in a pan weighs it down and the other rises,
  by as much as the difference: unlike the bucket it does not latch, so it is a platform
  the player raises by filling the far pan and lowers by draining it. Frozen, a pan keeps
  its weight when its water would have run out.
  Landed 2026-11-14 (the kind; its level is to come). On the real liquid on both adapters a
  tank poured into one pan brings it down 96 pixels and the other up 96; a leaking pan is
  level again 22 seconds after its tank shuts, and frozen first it holds its tilt 28
  seconds, to the thaw. A pan is lifted at 40 pixels a second: slower or faster and a
  rising floor throws its water out (392 of 600 particles at 3 pixels a second, none at 40).
- **The vine.** A shoot at the foot of a wall that grows while it is watered, a tile at a
  time up to its height, each tile a leaf the player can stand on. It does not shrink. It
  is the sprout made useful: the player routes water to the foot of the climb they want.
  Landed 2026-11-14 (the kind; its level is to come). Its leaves are one-way: the player
  rises through them and lands on them, and water falls through. On a tank's stream it
  grows twenty tiles in fourteen seconds, and the plain pack then climbs a wall of 160
  pixels leaf by leaf where a held burn reaches 85. It does not sway: a picture cannot yet
  know the motion setting, and it should before anything in a picture moves for show.
- **The float valve.** A valve worked by water, not the player: a ball in a cage that
  rises with the water in its chamber and shuts a mouth above it. It makes a tank that
  fills itself to a line and stops, and so a basin that can be drained and comes back.
  With it a level can have a **tide**: water that rises and falls by itself on a rhythm
  the player learns.
- **The sluice board.** A board across a channel that the player lifts by standing on a
  treadle beside it and lets fall by stepping off: water runs only while they stand
  there, or while something heavy does (a crate, a frozen block). The first thing in the
  game held open by weight the player places.

## The levels

Seven more were planned here, to make ten. With the two of `plans/tall.md` and the three of `plans/eight-to-ten.md` before them, the last three are eleven to thirteen; Counterweight and Greenhouse are kept below as they were first written, and are built as that plan says. Each is one idea, met alone, then asked for, then combined; each
has a golden gem off the main line and a route for the quick. The names are the user's to
change.

4. **Undertow.** The down burn. A flooded works: dive for the first gem; a gate's valve
   under a lid of ice at the bottom of a tank, dived onto and burnt; thick ice in a floor
   that only a standing burn goes through in time; a shaft climbed by flooding it and
   floating, then crossed by diving under a wall. Assumes the twin burner and the magnet.
5. **Pumphouse.** The pipe and the pump. Water lifted from the bottom of the level to a
   tank at the top by a pump the player must first get turning; the same water then used
   three times on its way back down. The first level where the player plans a loop.
8. **Counterweight** (now `plans/eight-to-ten.md`'s level eight). The scales. Platforms raised by filling the far pan; a pan frozen to
   hold a platform up while the player rides it; two scales in a row where draining the
   first to come down raises the second.
9. **Greenhouse** (now `plans/eight-to-ten.md`'s level nine, without the ice). The vine, and ice as irrigation. Meltwater sent down one gutter or the
   other chooses which vine grows; a vine grown too soon blocks a way that must be taken
   first, and the level is built so that it can always still be finished the long way.
11. **Glacier.** A level that is mostly ice, laid wet. There is no route but the one the
   player cuts: down by the down burn, sideways by melting from above and letting
   slivers go, with meltwater pooling where they have been and floating them back up.
   The freeze tool builds what was cut away. The one level with nearly no machinery.
12. **Tidewater.** The float valve and the tide. The level's lower half floods and drains
   every forty seconds. Low tide opens the floor; high tide carries crates and the raft
   to the upper ledges; the freeze tool holds a moment of the tide in place.
13. **Sluice.** The last: the board and the treadle, and everything before it. One long
    channel from the top of the level to the exit, in pieces, that the player joins up
    room by room with every tool they have, and then opens from the top and rides down.

## Effects that come with them

- Water in a pipe seen through a glass length of it, and heard.
- The down burn's flame turned over, with steam where it meets water and a ring of
  bubbles driven down in a dive.
- Under water, light that falls in shafts from the surface and a dimming with depth, so a
  dive reads as going down. (The lens already bends and lights the water: this is its
  numbers, with depth.)
- Leaves that catch the light and sway (still, with motion still).
- A tide line on the walls: wet stone below, dry above, which the wetness map already keeps.

## Order

The down burn first (it is the user's, and level four is made of it), then the pipe with
level five, and on down the list, each kind landing with the level that teaches it. After
each level: the play, the proof, the sweep along the play, a full check, a push, and its
time to build written here.

- [x] The down burn, and levels one and two proved with it (three when it lands)
- [x] Level four: Undertow (landed 2026-11-14)
- [x] The pipe and the pump (the kind landed 2026-11-14); level five: Pumphouse (landed 2026-11-14; its stuck hunt was finished the same day, and a route for the quick is still owed)
- [-] The scales (the kind landed 2026-11-14); level eight: Counterweight (taken up by `plans/eight-to-ten.md`, 2026-11-19)
- [-] The vine (the kind landed 2026-11-14); level nine: Greenhouse (taken up by `plans/eight-to-ten.md`, 2026-11-19)
- [-] Level eleven: Glacier (taken up by `plans/eleven-to-fifteen.md`, 2026-11-21)
- [-] The float valve; level twelve: Tidewater (taken up by `plans/eleven-to-fifteen.md`, 2026-11-21)
- [-] The sluice board; level thirteen: Sluice (taken up by `plans/eleven-to-fifteen.md` as its treadle and its level fifteen, 2026-11-21)

## What each level took

For comparison, built before the tools of `plans/faster-levels.md`: level two took 3.9
hours and 364 tool calls; level three about fourteen hours over four builders.

- **Level four, Undertow: 68 minutes, 187 tool calls** (2026-11-14). The rules named one
  uncarved tank and nothing else; the proof took 5 to 20 seconds a run; a play at four
  times speed begun from a kept stage took about 25. What cost time: finding that a dive
  with the twin burner goes 94 pixels, not the 50 the brief gave for the plain pack, and
  that deep water stands far lower than it is laid (two rebuilds of the last room, 15
  minutes); a kept state gone stale without saying so when a part was moved (10 minutes);
  the stuck hunt and the three real-time runs, simply waited on (12 minutes). Asked for: a
  tool that says where each body of water really stands and how deep a dive goes; a stale
  kept state said when a part moves, not only a tile; pools the proof can feel.

- **Level five, Pumphouse: 3 hours 55 minutes, 367 tool calls** (2026-11-14). Not the hour
  hoped for. An hour of it went on making the pump turn and stop on the real liquid: a
  wheel's `out` is how far it has wound and never comes down, so a wheel cannot turn a pump
  that must stop or go faster, and the turner had to be found by trial (it is a small well
  the streams fall through; the wheel is for the eye). Forty minutes on laying the level
  out three times, once it was found that the rules' flood only falls and runs and cannot
  see a basin that fills and runs over. Forty-five on the stuck hunt stalling twice at one
  stage. What would have saved most: a turner whose `out` follows the water passing it.
  Not built: a route for the quick. Not finished: the stuck hunt, past its third stage.

