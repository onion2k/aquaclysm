# The freeze tool and Floodgate's first room, for a person

State: parked, the freeze tool was removed on 2026-11-18 and Floodgate's first room rebuilt without it.

That was done by `plans/playtest.md` (`089523c`): what follows is what was planned for the tool while the game had it. Parts A and B are marked dropped, the tool being gone and the room rebuilt another way. Part C, a newcomer's look at the rest of level three and at levels four and five, was not done, and was dropped on 2026-11-27 (`plans/finale.md`, part W).

Planned 2026-11-14, on branch `juice`. The user played level three (they called it
Coldstore; it is Floodgate, the frost coil's level) and said: "unplayable. The storage
tanks in the first part of the level are broken and the sides keep opening, the freeze tool
does nothing, and it's unclear what to actually do." All three are true, and none of them
is the user's mistake. This plan puts them right.

## What was found

Looked at and measured on the GPU the same day (`plans/pictures/floodgate-first-room-before.png`).

- **The tanks are built of doors.** The cup under the tank, the two troughs of the gold
  stair and a curtain twelve tiles tall beside the tub are all hatch tiles: "a door hung
  from a hinge: the player pushes through it and it falls shut behind". They were used
  because a hatch holds water and not the player, so that only frozen water in them can be
  stood on. To a person it is a tank whose sides swing open when touched and drop them: a
  broken tank.
- **The freeze tool freezes almost nothing.** Its pulse is a disc 26 pixels across at the
  feet, less four pixels all round the player, who is ten wide: two cells each side. A
  press at four places a newcomer tries (beside the spill, on the bare floor, standing in
  the tub, beside the tank's stream) froze 0, 0, 2 and 1 cells, and **spent a charge each
  time**. The play passes because its pilot hovers to the pixel and presses on the step.
- **Nothing shows what to do.** The level has no wall picture, though one for the freeze is
  already drawn (`freeze` in `src/pictures/mural.js`). The room holds a tank, a cup, a
  curtain, a tub, a sump, a riser, a lit glass floor and two troughs before the player has
  learnt one thing.

Why the checks did not see it: every check of a level is a script's. A play proves a level
can be worked, a proof that it can be finished, a sweep that it cannot trap. None of them
asks whether a person who has never seen it can tell what a thing is or what a button does.

## A. The freeze tool is generous, and is seen

In `src/parts/frost.js` (the rule), `src/pictures/frost.js` and `src/effects/frost.js`.

1. **A wider pulse.** `FROST.across` from 26 to about 56 pixels (three and a half tiles
   from the feet each way). Tried in a scratch copy at 44 and 56: at 56 a press standing in
   the tub leaves blocks either side of the player that are plainly ice, and a press beside
   the cup freezes all of it (`plans/pictures/freeze-prototype-tub.png`, `-cup.png`).
2. **Rime.** Water that freezes takes the open air about it with it, `FROST.rime` cells
   out (3, tried), inside the pulse and clear of the player: a thin stream freezes to a
   column wide enough to stand on, a film on a floor to a slab that is seen. Rime is dry
   frost, as the bridge is: it holds no water and thaws to nothing. The water's threshold
   (`FROST.water`) comes down from 0.5 to about 0.3 so that a stream falling in gouts is
   caught.
3. **Never under a lid.** No cell freezes in the columns over the player (their box and the
   margin, from the feet up): with a pulse this tall, water over the head would freeze into
   a lid the flame cannot reach. The way up is always clear.
4. **A press that freezes nothing spends nothing.** It still throws its ring, drawn out to
   the pulse's full reach, so the player sees how far the cold goes, and a soft puff that
   is not the dead click (the click stays for no charge left). `freeze` is said with
   `cells: 0`.
5. **The ring is the reach.** On every press the ring is drawn at the pulse's real size.

What is kept: three charges, eight seconds each, frost lasts 25 and thaws in 3, four
pulses stand, new frost takes no heat for 0.6, the bridge over the flame's hole.

Edge cases, each with a check: a press with no water (nothing spent, ring drawn); a press
under a fall (no lid: the player rises straight up through where they stood); a press in a
corridor a tile taller than the player; rime never laid in rock, in a part's solid or
within the margin; a pulse at the level's edge; the fourth and fifth pulse (the oldest
goes whole, rime and all); a kept game put back with rime standing (`tools/kept/check.mjs`);
with the tool not held, the game step for step what it was (`tools/golden.mjs`).

Checks: `tools/kinds/frost.mjs` in Node with made-up windows (each rule above, each seen
to fail with its rule taken out); `tools/kinds/frost/liquid.mjs` on the real liquid gains
**a newcomer's presses**: beside a falling stream, standing in water a tile deep, standing
in a film, on a dry floor. Each of the first three leaves frost of at least a stated count
of cells that is drawn, and beside the stream something the player comes to rest on, twenty
times in twenty; the last spends no charge.

## B. Floodgate's first room reads, and teaches

In `src/levels/three.js` and `tools/plays/three.mjs`.

1. **No vessel is made of doors.** No hatch tile holds water anywhere in the room: not the
   cup, not the curtain, not the troughs. A hatch is a door for the player and nothing else.
   A rule in the kit's lint says so for every level (hatch with a source's water standing on
   or against it), and names the shallows of this level too, which is part C's.
2. **Beat one is the plan's own:** a stream that falls clear from the tank to the tub, the
   ledge too high, and the stream frozen is a pillar. With part A the stream itself freezes
   to something to stand on, so the cup and its curtain go. The bar: a press made in a
   hover beside the stream, anywhere along the part of its fall that is high enough for the
   ledge, leaves a place the player lands on, refuels, and reaches the ledge from, twenty
   times in twenty on the GPU and then on the CPU adapter. A press made too low leaves a
   step to make the next from. If a free stream cannot be made to meet this (a taller tank,
   a wider mouth, a shorter fall are all the builder's to try), the builder stops and
   reports with numbers. Hatch does not come back.
3. **The gold stair** is three pillars out of one falling stream, as the plan first said, or
   it is cut down to what part A makes reliable. It is off the main line: it may be simpler,
   it may not be made of doors.
4. **Two wall pictures:** the `freeze` mural beside the coil's plinth, where the player
   takes the coil and faces the stream; and one by the tub that shows a leak, the flake, and
   the gate up (a new drawing in `src/pictures/mural.js`, in the manner of the others).
5. **Less in the room.** What a newcomer sees from the plinth is the coil, the picture, the
   stream, the tub and the ledge. The mains lever under its glass floor stays if it is out
   of the first view or reads as machinery, and goes if a builder cannot say what a player
   would make of it.
6. The tub and its gate keep their lesson. With part A a press anywhere in the leak's half
   of the tub plugs it; the play and the proof say so.

Then the whole level again, since the tool changed under all of it: the proof, the play
three times on the GPU and once on the CPU adapter, the sweep along the play, the medals
set again from the new clean run, the route for the quick shown or said to be gone.

## C. The rest of the level, looked at as a newcomer would

Not built in this plan's first piece. Once A and B have landed, each later beat (the fork,
the fountain, the shallows, the tipper and the wheel) is photographed as it is first met
and after a naive try at it, and judged by the same three questions: does everything read
as what it is, does every button do something seen, is the next thing to try in view. The
shallows are known already to fail the first: their floor is hatch, so a player who wades
in falls through the bottom of the water. What replaces it is decided from the pictures,
and is the user's to say no to.

Levels four and five get the same look after that. They were landed, as three was, on a
script's word alone.

## A check that is too tight, found on the way

2026-11-14, in the full check on the CPU adapter with the machine at load 15: "pressed from a
hover six pixels up with the jet lit, each press freezes 12 cells or more ... ten in ten"
gave 26, 27, 28, 27, 25, 26, **9**, 26, 28, 29, and failed. Run again by itself it gave 25,
17, 18, 27, 26, 26, 27, 26, 27, 37. The bar is a press to the step from a hover to the
pixel, which is the very thing this plan says a person cannot do: part A's wider pulse
should leave it far over its bar, and its builder is to say what it gives then.

## Out of scope

The picture's style (paused by the user). New levels (paused). Sound, but for the one new
puff. Level two, which has no freeze tool and whose ice the user has played.

## Order

- [-] A. The tool: the rule, its picture and sound, its checks in Node and on the liquid.
- [-] B. The first room, the murals, the lint rule, and the level proved and played again.
- [-] C. The newcomer's look at the rest of level three, then four and five. (Dropped 2026-11-27, `plans/finale.md`: the plan is parked and its tool gone.)

A and B are one builder's, A first: B's numbers are A's. Done is: the quick check and the
full check green, the three levels that do not use the tool unchanged to the step, and
pictures of the first room as first met, after a press beside the stream, standing on the
pillar, and with the tub plugged and the gate up.
