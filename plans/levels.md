# Levels: two more, and the reasons to play all three

State: landed on main at 2df7d35, 2026-11-14.

Levels two and three and the reasons to play all three: pass 4 of `plans/great.md`, built on the branch `juice`, since brought to `main` and deleted. The last box, level three taking the jetpack's rule, was ticked on 2026-11-18: the level was built under it (`2134826`), and the proof of all five levels and `tools/jet.mjs` held in that day's landing runs. Read against `main` the same day: level three, Floodgate, was rebuilt without the freeze tool by `plans/playtest.md` (`2d568a5`), so the section on it below, and the kit's lessons about frost, are how it was first built. One thing the stuck hunt's notes below say is owed (the lever at "the loop closed") was not checked.

A level is a module in `src/levels/`: its tiles, its parts in order, the `stages` that
`tools/reach.mjs` proves, its medals. Every level is the size of the liquid's grid (180 by
64 tiles), holds at most sixteen sources of water and thirty-two sensors, and keeps the
count of particles near level one's (about 19,000), since that is what has been seen to
hold a frame.

What holds for every level: the player is never stuck (the proof finds nowhere to be
stuck at every stage); nothing hurts them; the first use of a new thing is safe, alone on
the screen, and cannot be missed; the second use asks a little of the player; the third
is combined with something they already know. A level teaches without words: a thing is
shown working before the player must work it, and where a picture on the wall helps, it is
a picture.

Each level is one builder's part, built beside the other. A level's builder lays the
tiles, places the parts, writes the stages, and plays it through with the real liquid in
`tools/play.mjs` (which takes a level's own script from `tools/plays/<id>.mjs`).

## Level two: Coldstore

What it is for: ice melted by the jetpack, and two improvements found. It assumes nothing:
the player arrives with the plain pack.

1. **Thin ice.** The way on is a floor of ice over a drop, with a gem frozen under it in
   plain sight. Walking on it is safe. The gem is the bait: hover over it and the flame
   opens the floor. The player falls through, takes the gem, and lands by a sprout that
   the meltwater (the ice was wet) is already running towards. Lesson: the flame melts
   what is under it.
2. **The frozen store.** A tank frozen solid, open at the top, over two chutes: one runs
   to a bucket on a gate, the other to a drain. The player stands on the ice and burns a
   hole down through it. Burn over the right chute and the gate opens; burn over the
   wrong one and the water goes to the drain and comes back as water, lying on the ice,
   to be sent again. Lesson: where it is melted is where it goes.
3. **The twin burner,** on a plinth behind that gate, at the foot of a chimney too tall
   for the plain pack. The first half of the level is proved with the plain pack and the
   second with the twin: the chimney is the proof the player feels.
4. **The magnet,** at the top of the chimney, at the mouth of a hall hung with a loose
   cloud of gems. Run through and they come. This is the level's moment of plain joy and
   asks nothing.
5. **The frozen fall.** A waterfall frozen where it stands, damming the channel that feeds
   a wheel. It is melted from the top, a little at a time, with ledges beside it to land
   and refuel on; as it goes the water runs, the wheel turns, the door opens. The exit.

Off the main line: a golden gem under a lid of ice in a basin of water, which must be
melted without flooding the way out; three sprouts, one watered only by meltwater sent
the long way round.

Landed 2026-11-13, and tuned the same day: its play passes on the GPU, 34 of 34, in 73 to
82 seconds.

- [x] The last door: the wheel's own need (2000) opens it 15 to 23 seconds after the first
  water reaches the wheel, against a bar of 30.
- [x] The bucket: its own need (600), so one hole burnt over the far grate fills it and the
  gate opens about 7 seconds on. A hole over the near grate still sends it nothing.
- [x] The chimney: 16 tiles. The plain pack held stops 43 pixels short; the twin burner
  held straight up clears the hall floor by 30.

Medals 70, 110 and 145 seconds, from a scripted run of 73: no person has played to them.

## Level three: Floodgate

What it is for: the freeze tool, routing and the water toys. It assumes the twin burner
and the magnet, which the player holds from its first step.

1. **The frost coil,** found in the first room, beside a stream that falls across the way
   on from a tank that never empties (its water drains and comes back). The ledge beyond
   is too high. Freeze the stream and it is a pillar: land on it, refuel, hop up. Lesson:
   frozen water is somewhere to stand.
2. **The leaking bucket,** on a gate. It has a hole: it empties as fast as it fills, and
   the gate only twitches. Frozen while water is in it, it holds its weight, and the gate
   stays open until the frost thaws, twenty-five seconds on. Through, at a run. Lesson:
   frozen water stays where it is, for a while.
3. **The fork.** A lever throws a flap and wakes a fountain: left, the stream fills a well
   and a lift rises; right, the stream goes to a drain and the fountain, which has water
   of its own, runs (a fountain cannot be fed from another source: water returns only to
   the source it came from). The lift's ledge has gems and nothing else. The fountain
   (in a shaft nine tiles wide or more, with a wall against its nozzle to walk into, a drain
   under it, and a ledge to step off a tile below where it holds the feet) carries the
   player up to the level's upper half, and to a second lever that
   sends the same water on. Lesson: one stream, more than one use, in an order.
4. **The shallows.** A wide basin under a low roof, too shallow to float in and too wide
   to fly. A crate drifts in it. Freeze the surface ahead and walk; or ride the crate; or
   both. The first place the level lets the player choose.
5. **The tipper,** filling and throwing in time across a gap, onto the paddles of a wheel
   that winds the last door. Between throws the player crosses under its arc. The exit.

Off the main line: a golden gem in a tank that can only be reached by freezing a stair of
three pillars out of one falling stream before the first thaws; four sprouts, one of them
watered only by a thrown bucketful.

Built and committed 2026-11-14 (its fourth builder: about fourteen hours of builders' time in
all, which is why `plans/faster-levels.md` exists). Its play passes three runs in a row on
the GPU, 141 to 176 seconds; the last door opens 14 seconds after the second lever and the
player never waits at it. The tub's leak is a trap (a slot a tile wide and two deep, with a
riser that drains over its top), and the freeze plugs it twenty times in twenty; the
shallows are crossed twenty times in twenty by a press made dropping with the flame off.
Landed 2026-11-14 with those tools put right, and its start moved into an alcove beyond
the tub so that no phone button covers the player (the coil is still the first thing
walked to; the player now sets out to the left). It was not landed until two tools were put right: the rules could not follow water a tipper
throws, and the stuck hunt, above. Two things it found in the game, both being built: a
freeze pressed over a lit jet makes almost no ice (the flame melts it as it forms), and a
play's pilot loses its aim at four times speed.

## Level one, taught without words

Landed 2026-11-13: four murals in the first room, and no hint in words but how to restart.

The first thirty seconds of level one, redrawn: the player starts facing a wall painting
of a figure, a flame under it, rising to a valve; the first valve is where the first
burn carries them; the first tank pours before they have had to find anything. Every hint
that is text today becomes a picture on a wall or goes. One hint may stay in words: how to
restart.

## Reasons to play again

- **A title that lists the levels (landed 2026-11-13),** each with its best clock, its medal, and four marks:
  every gem, every bloom, the golden gem, and a gold medal. A level is open when the one
  before it has been cleared once.
- **Medals** for each level, set from its builder's own clean run: gold a little under
  it, silver half as long again, bronze twice.
- **Routes for the quick.** In each level one shortcut that skips nothing the proof needs
  but saves seconds for a player who has the knack: a burn held to the last drop, a wall
  cleared by a hair. Each is shown possible by `tools/reach.mjs` and is not needed.

## A hunt for places to be stuck

`tools/wander.mjs`: a player that knows nothing, playing each level with the real liquid
on the GPU for some minutes: random flights, every valve and lever it meets, the freeze
tool at random. Every few seconds it stops and asks the proof's own question from where
it stands, with the water as it now lies: can every goal still be reached? It keeps what
it did, so a place it finds can be walked to again. It runs outside the full check, and a
level is not finished until an hour of it finds nothing.

Landed 2026-11-13, and found wanting in one thing: it finds a planted trap (a tank that
leaks dry under the player, the well without its grate) in under a minute of the game, but
a player that knows nothing does not climb, and in ten minutes never left level one's
first room. So the wander is carried along the proof (landed the same day): its minutes
are shared among the level's stages, the player is set down on each stage's worked goals
in turn, the real water does what it does, and the wanderer plays from there. It says,
stage by stage, what share of the proof's resting places it stood in. On level one that
was 11 to 50 in a hundred after twenty minutes, and it did not find the well without its
grate from the level's real start: a wanderer that knows nothing does not cover a stage.

So the tool stops relying on one (landed the same day): at each stage it sweeps, setting
the player down at every resting place the proof knows, one a square, letting the real
game bring them to rest, and asking from there with the water as it lies. A place lost
twice is a finding. That asks from every place by construction; the wanderer is kept for
what lies between. A level is finished when its sweep finds nothing and an hour's wander
finds nothing.

What the sweep has said: the leaking tank and the well without its grate are both found
by the sweep alone. Level one, swept from 688 places in sixteen minutes, gives nothing.
Level two is swept only at its start: its later stages are come to by melting ice, which
is no goal to be set down on, or set the player down somewhere of their own, and the carry
can come to neither.

- [x] The carry follows the level's play where the stages cannot be come to by goals: the
  play says when each stage has been reached (`await stage(name)`), and the sweep is made
  there, with the game as the play left it. Landed 2026-11-13. Level two, swept along its
  play in seven minutes, all six stages: nothing. Level one along its play, 684 places:
  nothing. A dry well planted in level two's second half is found at every stage after
  the twin burner. A place behind ice not yet melted is left for the stage that melts it.
- [x] A sweep leaves the game as it found it (landed 2026-11-14: levels two, three and four
  swept along their plays give nothing, in 6, 8 and 4 minutes). Found 2026-11-14 on level three: a player set
  down by the running fountain was carried onto the first lever and threw it back, the
  play's ride then failed, and every place after it was "lost": 82 findings, all noise.
  The game is to be kept at the start of each stage's sweep and put back after it and
  after any set-down that changes something, and a stage whose play check failed is not
  swept. Being built.
- [x] Level three's play says its stages, and the level is swept along it. Its stage "the
  door wound" is swept since the forecast learnt to tell the tipper's own swing from what a
  set-down does: 51 of its 85 places asked from, the rest inside rock or sealed off. (Swept
  2026-11-14: 13 findings at its first two stages, all the tool's mistake: a stage worked
  only by frost standing was taken as reached from the first step, since frost is no goal.
  Being put right, with the plain carry's crash on the same level.)

- [x] A stage off the main line says so, and the hunt's cost is bounded (landed 2026-11-14).
  Level five's hunt stalled at "the golden shaft": it asked for the optional gem's shaft from
  every place, 77 of 82 lost at eighteen seconds each and three stronger searches after. A
  stage may say `aside: true`; the hunt asks there what the main line's stage before it asks.
  A target lost from five places running is given up as one finding, `--most` stops a run,
  and a run cut short never says "found nothing". Level five swept whole, 480 places in 22
  minutes; levels one to four, 740, 422, 170 and 241 places, nothing. Level five's two
  findings are both the tool's and are owed:
  - lever3 at "the loop closed" is lost from everywhere because the play names the stage
    before its water is worked (the trough is a sixth full) and the proof asks with it full.
    To do: where a stage's water is not yet worked in the game, ask the stage before's question.
  - A player set down in the lift's shaft as the lift came down came to rest inside the
    sealed well beside it, behind glass. It was the game's: the search for the nearest free spot
    went through a wall a tile thick. Put right 2026-11-14 on the branch `unstick` (the search gives
    up a direction at the level's own walls and at ice; `tools/unstick.mjs` holds it), and brought
    up to `main` on 2026-11-18. Its landing run held 24 of 25: `kind:scales` failed once (the pans
    threw out 65 of 787 where four in a hundred are allowed, with another build sharing the GPU) and
    passed 3 of 3 run again alone (17, 36 and 5 out of about 800), as `main` without the fix did
    (15 and 8 in the two read): the check's own spread, not the fix.
  The bound does not cover a target lost from many places and never five running: only
  `--most` stops that.

What it cannot see: a trap made by moving water (it asks with the water standing still),
or one shorter than the 45 seconds a goal must stay lost before it counts.

## Holding the jet is the best way up

Found 2026-11-13 by level two's builder and measured again: the jetpack lifted further
tapped than held. Held from standing, the plain pack rises 85 pixels. Tapped five to seven
times a second, as a hand can, it rose 115 to 128; tapped to the frame, 145 (the twin
burner: 158 held, 308 tapped). The reason was the rule's: a held burn at full climbing
speed burns at the full rate though less than half of it is holding the player up, and a
tap coasts upward for nothing. The proof took the held figure for the pack's reach, so a
wall it called too tall might not have been.

The user decided it the same day: holding is to be best.

**The rule.** Letting go of the jet while climbing cuts the climb: on the step the jet is
let go with fuel still in the tank, the player's rise is brought down to `T.letGo` (0.4) of
the pack's full climbing speed, if it was faster. Nothing else changes. A burn held until
the tank is dry coasts on as it did, so the held climb is the same to the pixel (85.1, and
158.4 with the twin). Falling, hovering about a height, and catching a fall never meet the
cut. Tried in a scratch copy before it was built:

| let go at | plain: held, best tapped | twin: held, best tapped |
|---|---|---|
| no cut | 85.1, 144.5 | 158.4, 307.8 |
| 0.6 | 85.1, 99.7 | 158.4, 204.1 |
| 0.5 | 85.1, 84.1 | 158.4, 171.8 |
| 0.4 | 85.1, 68.0 | 158.4, 139.1 |

The best tapping under a cut is to feather just under the cut's speed, which is the old
trick with a lower ceiling: so the cut must sit under the share that held is of tapped
(0.59 plain, 0.51 twin), with room. 0.4 leaves a seventh.

What it cost, in the same scratch copy: the recorded trace of level one differs (it lets
go mid-climb) and is recorded again; level one's proof loses one thing, a place to be
stuck beside the raft in the dry shaft, which had been got out of by a tapped flight
higher than the pack's held reach; level two's proof is unchanged.

- [x] The rule, its number in the tuning, and a check that no way of tapping beats holding,
  for every pack a gift can make (`tools/jet.mjs`; a stronger search than the trial's, which
  found 0.5 too much for the plain pack as well). Landed 2026-11-13.
- [x] Level one's stuck place given a way out. It was not height: the cut let a player drop
  off the rising lift back under it, and the lift came down and pinned them in its seat.
  The seat now runs on under the wall as a drain.
- [x] Levels one and two proved and played again.
- [x] Level three takes the rule (its builder has it).
- [x] Level two's chimney was 152 pixels against the twin burner's held 158: shortened to
  128, so the twin clears it by 30 and the plain pack falls 43 short.
- [x] The lift waits a tile over the head of a player under it, so no level's lift pins one.

## What the kit can and cannot do, as the levels' builders found it

Learned while the kinds were built, and binding on a level's design. Since 2026-11-13 most of it
is a rule, answered in Node in well under a second a level by `checkLevel` in
`src/levels/index.js` (a kind's rule is its `lint`; `tools/lint.mjs`, in the quick check, breaks
each on a made-up level). Each lesson is given with the rule that holds it, in brackets, as
`kind: what it names`; what is left as prose is what could not be made a rule, and says why.

- **The leaking vessel on a gate** is a pit or a well over the vessel's inside, driving the bars,
  as the frost's own check builds it; frozen over its leak, the frost plugs it and it fills. The
  frost cannot freeze a grate, only the three rows of cells over it, so the water must stand over
  the leak (`frost: a leak under a vessel on a gate more than a tile wide`). **The bucket does not
  come back up:** it latches when full. Prose, since nothing in a level says that a bucket was
  meant to rise again.
- **A frozen stream is thin.** Falling water breaks into drops within five tiles of the mouth.
  Freeze within three tiles under a deep tank's mouth, from beside the stream; a pulse gives a
  pillar about two cells wide, which is enough to land and refuel on. Prose: where a player
  freezes is in the play, not in the level; the frost's `proof` boxes say where the proof stands
  frost, not where a hand makes it.
- **A pool's surface:** hover with the feet about 6 pixels over it; each pulse makes about
  22 pixels of walkway, so three charges cross about 60. Prose, for the same reason: how far a
  crossing is, is a play's.
- **The fountain** takes up only a player standing on its nozzle: put a wall against one side to
  walk into (`fountain: no wall against a side of its nozzle`, within 4 pixels). Its shaft is nine
  tiles wide or more (`fountain: a shaft under nine tiles where it holds the player`), with a drain
  under the nozzle (`fountain: stands on no drain`), floor that leads the fallen water to a drain
  (`fountain: water that falls about its head and lies still`), and a ledge to step off a tile
  below where it holds the feet (`fountain: no ledge`). It has water of its own. Ledges in the
  spray made of grate is prose: a rock ledge whose water runs off it to a drain is no fault the
  rule above can see, and one that holds it is named by it.
- **The tipper** throws most of its water six to twelve tiles out and five down, with spray
  beyond; it wants clear air to swing into (`tipper: no clear air to swing into`, every shape it
  passes against the rock) and a floor that leads to a drain under where it stands and where it
  throws (`tipper: lets water go onto a floor that leads to no drain`).
- **Wet ice floods its own hole,** and the player floats away from the flame: keep a wet store
  about four tiles deep, or give its water somewhere to run (`ice: the floor under it leads to no
  drain`, for ice water is sent through). How deep the hole floods as it is burnt is prose: it is
  the liquid's while the flame works, and no still water stands for it.
- **The proof is made on foot.** `tools/reach.mjs` cannot ride a crate or a thrown arc of
  water, takes a part-drained tank as dry, and stages frost with `proof` boxes on the
  frost part: every beat must be provable by flying, standing, floating in still water, a
  fountain worked, or frost stood where the level says. Prose: it is what the proof can do, and
  the proof says so itself when a beat is not provable.
- **A tank that runs from the start** is wired to a lever or valve that starts on (`tank: wired to
  nothing, so it never opens`). **A tank is carved for** (`tank: laid in rock`): its water is
  squeezed out into the nearest open space.
- **Water lying still never comes back.** Only water that reaches a drain returns to its
  source: a film on ice, a flat gutter or a flat step keeps it for good. Floors under
  melting ice are grate, or steps two tiles deep (`ice`, `tipper` and `fountain`, as above: water
  let go there falls, runs at most twenty tiles along a floor, never climbs, and must find a
  drain). Ice that only drops its own meltwater once (level two's thin ice, over the sprout's dip)
  is a door, and is not asked.
- **A pond deep enough to fill a bucket floats the player** off their own flame. A shallow
  tank on a wide store, or a bucket with a smaller need (`ice: water standing on it deeper than
  floats a player`: all that comes to stand on it, filled to its line, against the depth the game
  lifts a standing player at, 10.5 pixels; level two's store stands 9.6).
- **A wheel or a bucket is fed** by more than it needs, and in thirty seconds (`wheel` and
  `bucket: fed by nothing`, `needs more than what feeds it holds`, `more than it gives in thirty
  seconds`): what feeds it is every source whose water, let go, comes into it; a tank's mouth of
  one to four tiles pours as `POUR` in `src/levels/index.js` says, measured on the GPU by
  `tools/pour.mjs`, which empties a ten-tile tank but for a film within ten seconds.
- **The bucket's beam runs level** to its gate at the first solid row above the bucket: the
  gate is to the bucket's right, with open air between (`bucket: its beam's run is shut by rock`,
  `what it hauls is not to its right`).
- **A lift's seat** is one a player can leave with the lift waiting a tile over their head: it
  runs on two tiles past one side (`lift: a seat a player cannot get out of`).
- **A climb a gift is for** clears by 24 pixels held with it, and stops 40 short without it,
  said on the gift's entry as `carries: { from, to }`, rows in tiles (`upgrade`); level two's
  chimney says so on the twin burner (30.4 over, 42.9 short), and level one has no gift to say it.
- **What the liquid holds:** sixteen sources, thirty-two sensors, and 20,000 particles, a little
  over level one's 18,890, the most seen to hold a frame (`the level`'s own, in `checkLevel`).
- **A stage's search keys a resting place by where it is,** not by what the player holds
  there: prove what comes after a gift with `holds`, not by taking the gift mid-stage. Prose: it
  is the proof's, as above.
- **A wheel cannot turn a pump that must stop.** Its `out` is how far it has wound, and it
  never comes down. A pump is turned by something whose `out` follows the water there now:
  a well or a pit the stream falls through, with a floor to its reading so a stray drop
  does not turn it. Prose: no rule holds it, and a turner made for the job would be a kind
  worth having (found on level five, 2026-11-14).
- **The rules cannot see water that fills a basin and runs over.** Their flood falls and
  runs and never rises: a wheel, a bucket or a pipe's mouth fed only by an overflow is told
  it is fed by nothing. Feed the main line by a falling or a running path. Prose: it is the
  rules' own limit.
- **A pipe's own `out` reads low at a high flow** (88 said, with about 790 a second passing).
