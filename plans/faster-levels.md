# Faster levels: ten of them, each made and proved in an hour or two

State: parked, the levels it served are built (sixteen by 2026-11-24), and of the one box open the tool that says where each tank's water lies is part T of `plans/finale.md` (2026-11-27); how deep a dive goes, and pools the proof can feel without a pit, are taken up by nothing.

Asked for by the user on 2026-11-13: "Creating new levels takes a very long time. I want to have at least 10 eventually." Read against `main` on 2026-11-18. Parts A, C and D landed on 2026-11-14, and levels four and five were built with them, in 68 minutes (`ede2775`) and in 3 hours 55 minutes (`83349e5`), neither of them of rooms: their two boxes are ticked for that. Part B, the rooms, was set aside on 2026-11-14 and its box is marked dropped. Of what level four's builder asked for, the kept state that says what changed landed (`8790897`); the tool that says where each body of water stands, and pools the proof can feel without a pit over them, are not built, and that box stays open. Built on the branch `juice`, since brought to `main` and deleted.

## Why a level takes so long today

Measured in this session, with builders on Opus:

| level | builder's time | tool calls | state |
|---|---|---|---|
| two | 3.9 hours | 364 | landed, then tuned for 23 minutes more |
| three | 2.7 hours, then 1.6, and going | 300 and 146 | not landed |

Where the hours went, from the builders' own reports:

1. **Every change is checked by playing the whole level from the start.** A play of level
   three is 200 seconds of the game in real time; a fix to its last room is seen three and
   a half minutes later. Dozens of those.
2. **Each builder finds the kit's limits again, by experiment.** A frozen stream is too
   thin to stand on. A pond deep enough to fill a bucket floats the player off their
   flame. Water lying on a flat step never comes back. A wheel wants more water than a
   tipper throws. Each cost tens of minutes on the real liquid, and each is now a
   paragraph in `plans/levels.md` that the next builder must read and still design round.
3. **Every room is laid by hand in tile numbers,** and nothing is carried from one level to
   the next: level three's fountain shaft, leaking tub and tipper hall were each built and
   proved from nothing, as level two's store and chimney were.
4. **Every play is written from nothing.** Level three's has a pilot of its own that flies
   to points with the real controls; it took hours to steady (a hover a few pixels off, a
   lever touched in passing).
5. **The machine.** Nine CPU-adapter browsers at once (put right), and one GPU shared.

None of it is the level's idea. The idea of each level was a page written in minutes.

## What changes

### A. The tools run faster than real time

- **`?speed=N`, for the tools.** The page's clock already steps the game up to three times a
  frame to catch up; with `speed` it owes N steps for each one and may run that many. On
  the GPU a frame has room: the play, the sweep and the wander ask for 4 and say what they
  ran at. The sensors then come back later in steps, as they do on the CPU adapter (12
  late), which the game already bears: so the bar is that every play passes at speed
  exactly as at 1, and a tool that measures time measures the game's clock.
- **A play begins where it is told.** At each `stage(name)` the play keeps the whole game
  and every particle (`sluice.snapshot()` and the particles themselves, which the page can
  already read back; the liquid's `reset` already takes particles). `node tools/play.mjs
  --level four --from "gate open"` puts them back and plays on from there. A kept stage is
  marked with the level's own text at the time; begun from one that is stale, the tool says
  so, and the whole play is still run once before a level lands.

Together: a change to a level's last room is seen in ten or twenty seconds, not two hundred.

### B. Rooms are made once and used again

A **room** is a beat of a level as a module of its own, as a kind of part is: its tiles as
a small picture in text, its parts, what the proof may claim of it (what is reached before
it is worked and after), how it is played (a short script on the shared pilot), where its
doors are, and what it needs (a gift held, water from the room before). It is proved alone
on the real liquid in a made-up level, as kinds are, in the time a room takes (twenty to
forty seconds on the GPU), and its numbers are the ones a level's builder found: the
chimney is the twin's held climb less thirty pixels, the bucket's need is a hole's worth.

- `src/rooms/<name>.js`, each `{ name, size, doors, build(at, opts), stages, play, needs }`,
  and `tools/rooms/<name>.mjs` its check on the real liquid.
- The first set is lifted out of the three levels as they were proved, as copies (the three
  levels themselves are not rebuilt from them): thin ice over a drop; the frozen store
  over two chutes; a chimney for a better pack; a plinth at a mouth; the frozen fall, wheel
  and door; the bucket and gate; the well and lift; the pit to flood; the raft's shaft; the
  cup under a stream; the leaking tub and its gate; the fork with a lever; the fountain's
  shaft; the shallows; the tipper's hall. About fifteen.
- A level is then a list of rooms and where each stands, with corridors between; its
  stages, splits and play are put together from theirs, and what is its own (one or two
  new rooms, its secrets, its golden gem) is all its builder makes from nothing.

### C. One pilot

The pilot level three's play flies with (to a point, hover, drop, burn here, walk to, wait
for) becomes `tools/plays/pilot.js`, with checks of its own, and every play uses it.

### D. What was learned is checked, not read

`checkLevel` in `src/levels/index.js` grows the kit's lessons as rules, each answered in a
second in Node, before any liquid runs. Each names the place and says what to do:

- a tank laid in rock that is not carved for it;
- a floor under melting ice, or under a tipper or a fountain, with no way for water to a drain;
- a climb the level needs that the pack held there cannot make with thirty pixels to
  spare, or a wall meant to stop a pack that stands less than forty over its reach;
- a wheel or a bucket that needs more than what feeds it can give in thirty seconds;
- a fountain's shaft under nine tiles, a tipper with no clear air or no drain under it;
- a bucket whose beam has no straight run to its gate;
- water deep enough to float in where the level means the player to stand;
- more sources, sensors or particles than the liquid holds.

### E. The order a level is proved in, and what each step costs

| step | what it says | time |
|---|---|---|
| the rules above | the level is built as the kit can bear | 1 second |
| the proof (`tools/reach.mjs`) | finishable, nothing skipped, nowhere to be stuck | 10 to 30 seconds |
| each new room's check | the room works on the real liquid | 20 to 40 seconds a room |
| the play, at speed, from the stage changed | the level works on the real liquid | under a minute |
| the sweep, along the play, at speed | nowhere to be stuck with the water as it lies | a few minutes |
| the full check, once, after merging | nothing else broke | 35 minutes, the planner's |

What part A came to, measured 2026-11-14 on the GPU: level one's play in 15 seconds where
it took 55, level two's in 20 where it took 78, and level two's last room alone, begun
from its kept state, in 1.3.

## What it should come to

A level made of rooms there already are: under an hour of a builder's time. A level with
two new rooms: under two. These are aims, not measurements: levels four and five are built
this way and timed, and the plan is put right from what they show.

## Parts

- [x] A. The tools at speed, and a play that begins at a stage. (landed 2026-11-14) (`src/main.js` for the
  clock's flag and a way to put a whole game and its particles back; `tools/play.mjs`,
  `tools/browser.mjs`, `tools/wander.mjs`.) The plays of levels one to three pass at speed
  4 as at 1, three runs each.
- [-] B. Rooms: the interface, the first fifteen lifted from the levels, each with its
  check, and a made-up level of three rooms put together and played. **Set aside,
  2026-11-14:** level four was built in 68 minutes with parts A and D alone, which is
  what rooms were meant to buy, and lifting fifteen rooms out and proving each would
  cost more builders' hours than the next six levels are now likely to. To be taken up
  again only if levels five and six show the same rooms being laid by hand a third time.
- [x] C. (Landed 2026-11-14: level three's play in 43 seconds at speed where it took 150.) The pilot, shared, and steered once a step of the game, not once a frame: level
  three's play loses its aim at four times speed for want of it. After level three lands.
- [ ] What level four's builder asked for: a tool that says where each body of water
  really stands and how deep a dive goes; pools the proof can feel without a pit laid
  over them; a kept state that says loudly what changed when it is stale (this last landed 2026-11-14). After level
  three lands (it is in the same file of rules).
- [x] D. (Landed 2026-11-13: 27 rules, a level checked in about 50 ms.) The kit's lessons as rules in `checkLevel`, each seen to fail on a made-up level
  built to break it, and all three levels passing them as they stand.
- [x] Level four, made of rooms, timed.
- [x] Level five, the same, with what four showed put right.

A first, alone: everything after it is built faster for it. Then B with C, and D beside
them. Not in this plan: an editor in the browser to paint a level by hand. It would let the
user make levels themselves; it is a different thing and is theirs to ask for.

## What stays as slow as it is

Thinking of a good level. A new mechanism (a kind) with rooms of its own. The full check on
the CPU adapter. And a person playing it, which nothing here replaces: the medals of every
level so far are a script's.
