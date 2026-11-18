# Toys: new things to do, each a part in the kit

State: landed on main at 831d81a, 2026-11-13.

S, I, U, R, T, Z and Y: pass 3 of `plans/great.md`, built on the branch `juice`, since brought to `main` and deleted. Z, the freeze tool, was taken out again on 2026-11-18 (`089523c`, `plans/playtest.md`): its section below is kept as what was built, and the fourth control is now `down`.

New things to do, each a kind (or a few) in the kit. None of them builds a level: each
proves itself in a small made-up level in its own check, and pass 4 builds the levels that
use them. The user has heard the sound and likes it as it is: a new event gets a sound in
the style of what is there, and nothing that exists is retuned.

What holds for all of them: the player can never be stuck; nothing hurts the player;
every rule runs in Node with made-up readings; `tools/reach.mjs` can work each one without
the liquid (`work()`), so a level that uses it can still be proved; level one does not
change (the recorded trace, its picture to the pixel in mode `dry`, its sound within the
renderer's own noise, the panel's knobs at the same paths and values).

## Order

- [x] **S. Sockets**, alone, first (landed 2026-11-13): the few things the kit lacks that more than one of
  the parts below would otherwise each have to cut into shared files for.
- [x] Then side by side: **I** (ice, landed 2026-11-13), **U** (improvements, landed 2026-11-13), **R** (routing, landed 2026-11-13), **T** (toys, landed 2026-11-13).
- [x] Then **Z** (the freeze tool, landed 2026-11-13), which makes ice and so needs I.
- [x] Then **Y** (the tidy before levels, landed 2026-11-13): what the builders above found wanting in the kit.

## Adding a kind

The recipe, from the builder who finished the kit. A kind `<k>` is three files and three lines:

1. **The rule:** `src/parts/<k>.js`, a default export as the header of `src/parts/index.js`
   describes; one line appended to that index.
2. **The picture:** `src/pictures/<k>.js`, with `depth` and any of `paint`, `under`, `back`,
   `front`, `lights`, `pours`, `keep`. Its numbers stay in the file, exported as
   `knobs: { lights, picture }`, under names no other picture uses (a clash is refused at
   load). `view.clock` for what should move on the title, `game.time` for what follows the
   game or its light. One line appended to `src/pictures/index.js`.
3. **The effect:** `src/effects/<k>.js` (`sounds`, `sparks`, `voice`, `grind`, `spray` and
   the rest, with `knobs: { sound, sparks, camera }`). Its line goes at the **end** of
   `EFFECTS` in `src/effects/index.js`: the order there is the order chance is drawn in.
4. **A new event** carries `x`, `y` and `id: part.id`, is said in the kind's `events` as
   `name: '{fields} what it means'` (there is no shared header), and has a sound in the
   effect, or `tools/hear.mjs` fails.
5. **`<k>` is named nowhere else in `src/`.** `tools/rules.mjs` greps for it. Tools may name it.
6. **It is proved in a made-up level,** in `tools/kinds/<k>.mjs` (Node, run by `npm run
   check`) and with the real liquid in `tools/kinds/<k>/liquid.mjs` (run by `npm run full`),
   served by `openLab` in `tools/kinds/lab.js`; `createGame(level, { ...KINDS, ...more })`
   and `explore(level, stage, kinds)` from `tools/reach.mjs` as before. Its rule says what a
   made-up one looks like (`sample`), or `tools/drawn.mjs` fails.
7. **The checks:** `npm run check` (rules with its grep, the recorded trace, sparks,
   drawn, reach, and every check under `tools/kinds/`), `node tools/hear.mjs`,
   `node tools/panel.mjs`, `node tools/play.mjs --gpu`, then `npm run full`.

8. **The sockets,** each documented in the three index headers. On the rule: `field`,
   `begin(game, level)`, `inlet(part)`, `events`, `water(part)`, `knobs`, `sample`, and
   `source` as a function of the level's entry. On the picture: `readout(part, game)`,
   `kindReadout(game)`, `found(names)`. In a step, on `ctx`: `input`, `ice(box)`,
   `solid(cx, cy)`, `look(cx, cy)` and `window`, `kit` and `pack`, `want(name, on)`,
   `inlet(entry)`, `carry(dx)`. Everything a part is lives on the part, as plain data.

## S. Sockets

Files: whatever of `src/` and `tools/` the list needs. Nobody else is building while it is.

1. **Ice in the mask.** `ICE = 8` exported beside the other mask bits. A part can put a
   field of cells into the mask (a box, and a byte of flags for each cell in it), stamped
   again only when the part says it has changed: ice is not a box, and melts a cell at a
   time. `ctx.ice(box)` counts the ice cells in a box of cells.
2. **A fourth control.** `freeze`, held like the others: keys X and Shift, a touch button
   in the space kept for it (shown only while something in the game says it is wanted:
   `game.wants.freeze`), `sluice.hold({ freeze })`, and `ctx.input` so a part can read the
   controls. The ghost and the recorded trace do not change.
3. **The game can ask where water is.** `ctx.look(cx, cy)` asks; `src/main.js` passes the
   asking on to `liquid.look`; the answer comes back into `step` beside the sensors and is
   `ctx.window` (`{ x0, y0, w, h, cells, stamp }`, or null: with no liquid there is none,
   and a part must cope). In Node a check hands in a made-up window.
4. **What the player holds.** `game.kit`, the set of gifts held, and `game.pack`, the
   jetpack's numbers for this run (a copy of the ones in `T` that `stepPlayer` reads, which
   it then reads from the pack instead), so that a part can change the pack without
   touching the player's rule. `level.assumes` is a list of gifts held from the first
   step: a kind may export `begin(game, level)`, called once when the game is made, which
   is where a kind that gives gifts hands over the assumed ones.
5. **Readouts from pictures.** A picture may export `readout(part, game)`, giving a small
   icon and a few characters, and the readouts lay those out after the gems and blooms
   without knowing what they are.
6. **Sources from parts.** The table of inlets that the liquid is handed is asked of each
   source part (`inlet(part)`: a box, a velocity, whether it takes water back, whether it
   holds it), with today's band along the top as what a part gets if it says nothing; and
   when a part changes its inlet while the game runs, `src/main.js` passes that on
   (`liquid.source`). `src/returns.js` keeps the default and names no kind.
7. **Events said where they are made.** A kind exports `events`, the name and shape of
   each event it emits, and `tools/hear.mjs` gathers the list from the kinds and from the
   game (the player's own), so a builder adding an event does not edit a shared header.
8. **A place for each kind's check.** `npm run check` runs every `tools/kinds/*.mjs`, so a
   builder adds a check by adding a file. `tools/reach.mjs` learns `holds` in a stage: the
   gifts the player holds while that stage is searched.

Proved by: the recorded trace the same; level one's picture the same to the pixel and its
knobs the same; each socket exercised by a made-up kind in `tools/rules.mjs`, seen to
fail with its bug put back; `npm run full` green and `node tools/play.mjs --gpu` green.

## I. Ice, melted by the jetpack

A kind, `ice`: a shape in cells that is ice in the mask (bit 8) from the start, with or
without water frozen into it (`wet`: the level lays particles in it, and the liquid holds
them until the cell thaws).

The jetpack's flame melts it. Each ice cell keeps a heat from 0 to 1. While the player is
thrusting, every ice cell in the flame's cone (the same cone that blows the liquid about:
7 pixels either side of the pack, down to 22 below the feet) gains heat, faster the nearer
it is: a cell at the feet melts in about a third of a second, one at the cone's end in a
second and a half. At 1 the cell stops being ice, and any water in it runs. Heat not being
added drains away in a few seconds, so half-melted ice is whole again if left. Melting
costs nothing but the fuel the burn was using anyway.

The flame points down, so ice is melted from above: floors, plugs, lids, the top of a
frozen fall. That is the lesson a level teaches: stand on it and burn, and you fall
through. Events: `melt {x, y}`, said a few times a second while ice is going, not once a cell.

Uses a level can make of it: an ice plug in a tank's mouth, instead of a valve; a lid of
ice over a gem; a frozen store of water over a basin that must be melted in the right
place to fall where it is wanted; an ice floor over a drop, crossed quickly on foot or
melted to go down.

Proved by: rules in Node (a cell in the cone melts in the stated time, one outside never
does, heat drains, the player is never inside ice); on the liquid, wet ice releases its
water where it melts and none before.

## Z. The freeze tool

The fourth control, `freeze` (the sockets part wires it): shown only once the player has
the tool. It is an improvement that is found (see U), named the frost coil.

Pressing it throws a pulse of cold around the player's feet, 26 pixels across. The game
asks the liquid for its window of density there (`liquid.look`), and when it arrives a few
steps later every cell in the pulse that holds water (half the resting density or more)
becomes ice, except any cell within two cells of the player's own box, so they are never
frozen in. The ice belongs to a part of its own kind, `frost`, and melts under the flame
exactly as any ice does: the heat and the melting are a helper that part I writes for
both kinds to use, beside the parts and not a kind itself.

Frost does not last: twenty-five seconds after it forms it thaws from its edges inward
over three more. That is what keeps the player from ever being stuck behind their own
ice, where a flame cannot reach it. The tool holds three charges, each back in eight
seconds, shown on the readouts.

A frozen particle is not counted by the sensors. So a part that weighs or measures water
counts the ice in its box as well: `ctx.ice(box)` gives the cells of ice in a box, and a
cell of ice weighs what a resting cell of water does.

Reasons for it, for pass 4 to build levels around: a falling stream frozen into a pillar
to stand on, refuel, and climb from; a pool's surface frozen to walk where floating will
not do; a leaking vessel frozen so its weight holds a gate; one mouth of a fork dammed so
the water all goes the other way; a raft held at a height.

Events: `freeze {x, y, cells}`, `thaw {x, y}`, `noCharge`.

Proved by: rules in Node with a made-up window (water cells freeze, air does not, the
player's cells never do, charges run down and come back, frost thaws on time); on the
liquid, a pool's surface freezes and bears the player, a frozen bucket still weighs.

## U. Improvements to collect

A kind, `upgrade`, picked up by touch like a gem, with a `gift`:

- **Twin burner:** the tank lasts 1.6 times as long and the pack climbs a little faster.
  This changes what the player can reach, so a level that has it is proved in two halves:
  before the pickup with the plain pack, after it with the twin.
- **Magnet:** gems within 44 pixels drift to the player, faster as they near, and are taken
  on touch as now. It changes no proof: a gem a magnet can draw could be flown to.
- **Frost coil:** the freeze tool (Z). Until it is held the button is not shown.

What the player holds is `game.kit`, a set of gifts. A level says what it assumes
(`level.assumes`), and the player starts it holding those, whatever the saved record says,
so every level stands by itself and its proof does not depend on the order levels were
played in. What has ever been found is kept in the record, for the title to show.

Events: `upgrade {x, y, gift}`. The readouts show what is held.

Proved by: rules in Node (each gift changes exactly what it says; a level's `assumes` are
held at its start); `tools/reach.mjs` taught the two halves.

## R. Routing

Two kinds. A `lever`, flown into to throw it: its `out` flips between 0 and 1, and it
cannot be thrown again for half a second. A `flap`: a plate with two positions, stamped in
the mask as one shape or the other, moved by its `from`. At a fork in a channel a flap
shuts one mouth or the other.

With water returning to its tank (pass 2), a flow sent the wrong way is not lost. So a
level can ask for water in one place and then another, in an order.

And a `tipper`: a bucket on a pivot that fills, and at a weight tips, opening its side for
a second and a half to throw what it holds, then rights itself. With water returning it
keeps time: a level can use the throw to reach across a gap.

Events: `lever {x, y, on}`, `tip {x, y}`.

Proved by: rules in Node; on the liquid, a flap sends a stream to one basin and then the
other, and a tipper fills, throws and fills again.

## T. Water toys

A `fountain`: a source whose water comes back not at a tank's top but up through a nozzle,
at speed (pass 2 gives each source's inlet a velocity). While its `from` is on, returning
water is thrown upward in a column, and the player is carried up by it as any current
carries them. A level uses it as a lift made of water.

A `crate`: a small raft, a tile and a half across, that also drifts sideways with the
current under it and can be shoved by walking into it. Solid to the player, not to the
liquid. It can never pin the player: it moves away from them, not through them.

Events: none new. A fountain sounds as running water does, from its sensor.

Proved by: rules in Node (a crate floats, drifts, is shoved, never overlaps the player);
on the liquid, a fountain lifts the player a stated height and a crate rides a flooding pit.

## Y. The tidy before levels

What the five builders found wanting. One part, alone, after Z, before any level is built
on the kit. Level one does not change (the trace, its picture, its sound within the
renderer's noise, its knobs), and every kind's own check stays green.

1. **The search remembers everything.** `tools/reach.mjs` keeps, with each resting place,
   only the state of parts that have `solids`. So a gift picked up, a lever thrown or ice
   melted in one trial flight stays so for the rest of the search, and "nowhere to be
   stuck" is said of a level kinder than the real one. It keeps the whole of the game's
   state with each place (what is held, the pack, every part, every field) and puts it
   back. The lever's empty `solids` goes.
2. **A source is a part's to say, not a kind's.** Dry ice takes one of the sixteen
   sources the liquid has, and gives nothing back. Only a part that lays water or takes it
   back is a source.
3. **Held water is not drawn as water.** The liquid draws every particle as a dot,
   those held in ice among them, so wet ice has to be drawn opaque to hide them. It draws
   none that lies in an ice cell.
4. **The lens knows which level it is in.** The post pass builds its map of what lets
   light through (glass, grates) from level one whatever level is played.
5. **What is held is shown, plinth or no.** A level that assumes gifts and has no plinth
   shows nothing held. A picture can give a readout for its kind with no part.
6. **A part can carry the player sideways,** so a crate drifts with its rider and does
   not stand still under them; and a crate meets the game's solids as they are now (a gate,
   a lift, another crate), not only the level's rock.
7. **The rules' numbers are in the panel.** A part's rule has numbers that decide the
   feel (how fast ice melts, how long frost lasts, how far a tipper leans, the twin
   burner's multiples, the magnet's reach) and no way to lend them to the panel as pictures
   and effects do. It gets one, under a group of their own.
8. **One name, one thing.** The tile `FLAP` (a hatch the player walks through) and the
   kind `flap` (a plate at a fork) are two things; the tile is renamed.
9. **One shape for a kind's checks.** In Node, `tools/kinds/<k>.mjs`, run by the quick
   check, which goes back under ninety seconds; with the real liquid,
   `tools/kinds/<k>/liquid.mjs`, run by the full check. One helper serves a made-up level
   to the page for all of them, and `tools/look.mjs` can be handed one to take pictures of.
10. **The two-of-everything levels take in every kind.** `tools/drawn.mjs` and
    `tools/sparks.mjs` each build a level of every kind there is from what each kind says
    a made-up one of it looks like, so a new kind is drawn and stormed without either tool
    being told.
11. **The headers say what there is.** Every member a kind may have, in the three index
    files; `CLAUDE.md` is brought up to date by whoever holds it.
12. **Counting ice is cheap.** `ctx.ice(box)` reads a box of the mask cell by cell, for
    every part that weighs, every step. With no ice in the level it now answers at once;
    with ice it does not, and `tools/reach.mjs` on such a level would take many minutes.
    The count is kept as the fields are stamped (a running sum over the grid, made again
    only when a field changes), so a box is four reads.
13. **A part can ask whether a cell is solid now** (`ctx.solid(cx, cy)`), so frost need
    not keep the game's mask for itself from `begin`.
14. **Frost and ice are seen over bright water.** The lens's glow on water and its gloss
    on wet solids wash frost out to a faint slab; it reads clearly with the lens off. Ice
    in the mask is drawn through the lens as ice.
15. **The freeze tool's refusal is the plan's.** A level that offers or assumes the frost
    coil and lists no frost part is refused, whether or not it has `stages`: the made-up
    rooms in `tools/kinds/upgrade.mjs` that offer the coil get a frost part.
16. **A check does not fail on chance.** The tipper's throw landed 36% in its span once
    in a dozen runs, against the half it is asked for: the check takes the median of its
    throws, or more of them. Any other check that failed once and passed on a second run
    is found and treated the same way.
