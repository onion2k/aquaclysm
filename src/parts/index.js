// Every kind of part a level can be made of, one line each. A new kind is a new file in this
// folder and one line here; nothing else names it. `src/game.js` is the one place that wires
// parts together, and no part imports another.
//
// A part is plain data with a `kind` and an `id`, given in a level's list. Everything a part is,
// it holds on itself, as plain data (numbers, strings, lists, objects, typed arrays, Sets): the
// game is copied whole and put back (`snapshot` and `restore` in src/game.js), which is how
// tools/reach.mjs keeps the game as it was with each place it rests, and state a kind kept
// anywhere else (a WeakMap, its module) would not be put back. What a part shares with its
// level's entry (a raft's `rest`, a crate's `base`) is the level's, read and never written, and is
// shared by every copy; so is whatever a part freezes (`Object.freeze`), which is how a kind says
// that something it worked out once (a tipper's shapes) never changes and need not be copied.
//
// A kind is an object, the default export of its file, and every member is optional:
//
//   create(def, level, place)  the part's live state, from its entry in the level; the entry itself,
//                        copied, if there is no `create`. The game adds `kind`, `id`, `from`,
//                        `index` (its place among the parts of its kind), `out` (0 until the
//                        part says otherwise) and, if it asks for sensors, `slot` (the first).
//                        `place` is { source }, the part's place in the table of inlets (-1 for a
//                        part that is no source), for a part that names itself in the mask; a
//                        tool that makes a part only to ask it something may leave it out.
//   probes(part)         the boxes it wants the liquid counted in, in cells, each [x0, y0, x1, y1],
//                        as many every time as the first time it is asked.
//   step(part, ctx)      one step, before the player moves: the machines.
//   solids(part, put)    the boxes it puts in the mask, in cells, each put(x, y, w, h, flags),
//                        asked after every step of the machines. A box of no size is none.
//   field(part)          a field of cells it puts in the mask, for what is not a box (ice, which
//                        melts a cell at a time): { x, y, w, h, cells, stamp }, a box in cells and
//                        `cells` a Uint8Array of w * h mask bits, row by row, 0 for none in a cell
//                        (ICE | SOLID_WATER | SOLID_PLAYER for ice: ICE is in src/levels/grid.js).
//                        Asked after every step of the machines, and stamped again only when
//                        `stamp` or the box differs from when it was last stamped: a part that
//                        changes its cells changes its stamp (`f.stamp++`), and costs nothing in
//                        a step it does not. Where a field and a solid or another field share a
//                        cell, the cell has the bits of both, whatever their order, and a solid
//                        that moves away leaves the field's cells as they were.
//   box(part)            where the player touches it, in level pixels, { x, y, w, h }: looked at
//                        once and let go, so it may be the same object every time.
//   touch(part, player, ctx)  once the player has moved, on a step their box overlaps `box`.
//   after(part, ctx)     once the player has moved, every step.
//                        Neither `touch` nor `after` is called once the run is over at the exit.
//   work(part)           puts it as it is once worked, without the liquid, for tools/reach.mjs:
//                        it may change the part, and may give back `readings`, which its boxes
//                        are then to read every step, and `water`, still water standing in level
//                        pixels { x0, x1, surface, bed } that the player is to float in.
//   water(part)          still water it holds as it is now, for tools/reach.mjs, as `work`'s
//                        `water` is, or null for none: asked every step of the search, so a tank
//                        is felt full until its plug is opened and a player dropped in floats.
//   lay(part, rnd, put)  for a source of liquid: lays its particles at the start, put(x, y)
//                        for each, with `rnd` the seeded generator.
//   source: true         it is a source of liquid, in `sources(level)`, in the level's order: a
//                        part that lays water (`lay`) or takes it back (`inlet`). Or a function,
//   source(def)          of the part's entry in the level, for a kind only some of whose parts are
//                        (`isSource` in src/level.js): wet ice is a source and dry ice is not. A
//                        level has sixteen at most, and a part that is none takes none of them.
//   inlet(part)          for a source: where its water comes back to, asked of the level's entry
//                        when the liquid is made: { x, y, w, h, vx, vy, back, hold } in level
//                        pixels and pixels a second (`reset` in src/liquid.js says the rest), or
//                        null to take nothing back. Without it, or given back undefined, it is the
//                        band along the top of its box (`band` in src/returns.js). An inlet that
//                        changes while the game runs is said with `ctx.inlet(entry)`.
//   tally: 'name'        `ctx.score()` counts it in `game.tally[name]`, { got, total, at }.
//   goal: true           the player must always be able to get to it while there is anything
//                        left to do: tools/reach.mjs proves there is nowhere they lose it.
//   ends: true           it is the part that ends the run, by `ctx.win()` in its `touch`: the way out. src/hints.js finds the last
//                        room's part by this, since a goal is not always the way out (optional valves are goals).
//   begin(game, level)   once, as every game is made, for every kind whether the level has a part
//                        of it or not, after the parts are made and before anything is stamped.
//                        A kind that gives gifts does here what holding the ones the level
//                        assumes does: `game.kit` already holds `level.assumes`, and `game.pack`
//                        is the jetpack's numbers as multiples of T's (PACK in src/game.js).
//   knobs: { name: object }  the rule's numbers that decide the feel, each object lent to the
//                        tuning panel under its name, at `rules.<name>.<number>` (`ruleKnobs` in
//                        src/game.js gathers them; the panel lists, changes and keeps them as it
//                        does every module's). The rule reads the object itself, so a change made
//                        there is the rule's own. A number read only when the page loads or a game
//                        is made wants a line in `HINTS` in src/panel.js. Two kinds may lend one
//                        object under one name; one name for two objects is refused.
//   sample: { size, make(room), move?, quiet?, lively?, one? }  what a made-up one of it looks
//                        like, for the tools that build a level of every kind (tools/kinds/samples.js,
//                        which tools/drawn.mjs and tools/sparks.mjs draw and storm), so that a new
//                        kind is drawn and stormed there without either tool being told of it.
//                        `size` is [w, h], the room it wants in tiles; `make(room)` gives back its
//                        entries, its own first of its kind, with whatever drives it, laid in the
//                        room: { x, y, w, h } in tiles, the floor under it at row y + h; X, Y and
//                        `floor` the same in level pixels; `tile`; `id(name)`, an id of its own in
//                        the level; and the brushes `fill`, `tank`, `trough` and `drain` of
//                        src/levels/grid.js's sheet. `move(part, k)` puts the part k of the way
//                        (0 to 1) through what it does, as the game would ('work' for as `work`
//                        puts it); `quiet(part)` stops what it gives off all the time, and
//                        `lively(part)` starts it. `one: true` for a kind a level has one of.
//   lint(def, level, look)  what its builders learnt by experiment on the real liquid, as a rule:
//                        asked of each of its parts' entries in a level, built, by `checkLevel` in
//                        src/levels/index.js, and gives back a list of sentences, none for a part
//                        that keeps the lesson. Each names the part by its id and the place in tiles,
//                        says what is wrong and what to do about it, and leaves out the level's name,
//                        which checkLevel puts first. `level` is the level as built, with its `id`;
//                        `look` is what to ask it with (`makeLook` there says it all): the tile and
//                        the mask at a place, where water let go there runs and whether it finds a
//                        drain, how deep water stands when it is filled to its line, the level's
//                        sources and what each holds and gives, the height a held burn climbs for a
//                        set of gifts and the depth that floats a player. It only reads: nothing of
//                        the level, the entry or the look is written. tools/lint.mjs breaks each
//                        kind's rules on a made-up level and puts them right again.
//   carries(def, level, look)  for a part that takes water in at one place and lets it go at
//                        another (a pipe, a tipper's throw, a fountain's column): a list of
//                        { takes, lets, of? }, `takes` a box of cells [x0, y0, x1, y1], the far
//                        edges not in it, where water that comes is taken, `lets` a list of cells
//                        [cx, cy] where the part lets it go, and `of` the id of the one source
//                        whose water alone it carries, if it carries no other's. The look's
//                        `feeds` follows water through it: a flood from a source that comes into
//                        `takes` goes on from `lets`, so what a wheel or a bucket is fed by is
//                        whatever any chain of carriers brings it. Asked of the entry, as `lint`
//                        is, with the same look, and it only reads; the flood knows no kind.
//   stops(def)           more that stops the water, as a list of cells [cx, cy], asked of the part's
//                        entry in the level: where a part means to stop it that is not stamped in the
//                        mask yet (the cells of the blocks a level plans the player to set). `makeLook`
//                        in src/levels/index.js gathers every kind's and hands them to its flood as
//                        the `solid` it takes, so `feeds` sees the water go where the level means it
//                        to. It only reads, and the flood knows no kind.
//   hides(part)          a place it keeps a secret in this step, a box in level pixels { x, y, w, h }, or null for
//                        none: asked of every part that has it by `hiddenOf` in src/game.js, each time the lights are
//                        gathered and each time the sparks are stepped or an event is answered, from the part as it
//                        is, and kept nowhere (so it is never late, and needs nothing in `snapshot`). `src/lights.js` takes no light whose place is
//                        inside one and `src/fx.js` throws nothing up from inside one, whoever asks, so what is
//                        covered gives no glow and no spark through the cover. It only reads, and the lights and
//                        the sparks know no kind: a kind that covers something says where, and not why.
//   events: { name: 'shape' }  every event it emits, each with a line saying its shape: its
//                        fields in braces, then what it means, as '{x, y, got} a gem was picked
//                        up'. Every event of a part carries `id: part.id` and, said or not, an
//                        `x` and `y` in level pixels where it happened. tools/hear.mjs gathers
//                        these (`listEvents` in src/game.js) and fails on any without a sound.
//
// `ctx`, the same for every part, set for each in turn:
//
//   dt              the step, in seconds
//   time            the game's clock
//   size            the level's size, { w, h, gw, gh, pxW, pxH }: tiles, cells and pixels. What a
//                   part needs of it outside a step it keeps on itself in `create`, from the level
//   player         the player, to be read and not written
//   readings        one [count, vx, vy] for each box the part asked for, in order: the
//                   particles counted, and their summed velocity. A reading is a few steps old.
//   seen            the boxes those readings were taken in, each [x0, y0, x1, y1] in cells,
//                   which is not where the boxes are now if the part has moved since
//   signal(id)      that part's `out`, from 0 to 1; 0 for no id. This is all that passes
//                   between parts, so a level can wire any driver to any mover.
//   emit(event)     says what happened, for the sound, the sparks and the camera: an event in
//                   the kind's `events`
//   touching(box)   whether the player's box overlaps a box in level pixels
//   fits(x, y)      whether the player's box would be clear of everything solid there
//   score()         counts the part in its kind's tally and gives back the count
//   win()           the run is over: this part was reached, and the win is said with its id
//                   and the middle of its `box` (of the part itself, if it has none)
//   input           the controls held this step, { left, right, jet, down, place }, each true or
//                   missing: to be read and not written
//   want(name, on)  says a control is wanted shown on the page (`place`, the one a part may want):
//                   the game keeps `wants`, and the page shows a control's button only while it is
//                   wanted there. A part says it every step, as a part of the level does for as
//                   long as it is there.
//   ice(box)        how many cells of ice the mask has in a box of cells [x0, y0, x1, y1], the
//                   far edges not in it, whichever part's ice it is. It is four reads of a running
//                   sum made again only after a field is stamped, so any part may ask it of any
//                   box every step. Ice is counted only where it comes from a field: a solid that
//                   carried ICE in its flags would not be
//   solid(cx, cy)   whether a cell, in cells, stops the player or the water now: the level, every
//                   field and every solid as last stamped (after the last step's machines, so a
//                   part's own solids are in it where they were). Off the grid is solid
//   stops(cx, cy)   whether a cell, in cells, stops the player and is none of the level's own tiles and
//                   none of this part's own solids: ice, a crate, a lift, a gate, anything a part has put
//                   there. What stops the water alone (a block) does not. Read as `solid` is, from the mask
//                   as last stamped, so it answers what stands over a plate and not the plate
//   look(x, y)      asks to be shown the liquid about a point in level pixels. One window is
//                   asked for a step, the last part's to ask, and it lands a few steps later
//   window          the last window of the liquid to land, or null: { x0, y0, w, h, cells,
//                   stamp }, its box in cells, `cells` the particles in each cell row by row, and
//                   `stamp` rising with each that lands. It is of where it was asked for, which
//                   may be another part's asking: its box is all a part may assume. With no
//                   liquid (`?dry`, and in Node unless a check makes one up) it is always null
//   kit             the gifts the player holds, a Set of names; a part that gives one adds it
//   pack            the jetpack's numbers for this run, each a multiple of T's: { thrust,
//                   maxRise, fuelSeconds, refillGround, refillWater }; a part may change them
//   carry(dx)       carries the player across by dx level pixels this step, as a thing they
//                   stand on that moves does: the game moves them so before they move themselves,
//                   stopped by what stops them, their own speed left as it was. A part says it
//                   only when the player rides it (a crate's lid moving under them), and by how
//                   far its solid moved, on its cells. Up and down needs no saying: a solid that
//                   rises into the player lifts them (`unstick`), and one that sinks lets them fall
//   inlet(entry)    for a source: changes where its water comes back to while the game runs, an
//                   entry as `inlet` gives one, or null for none. It reaches the liquid after
//                   the step, by `relay` in src/game.js
export { default as tank } from './tank.js';
export { default as pool } from './pool.js';
export { default as valve } from './valve.js';
export { default as bucket } from './bucket.js';
export { default as bars } from './bars.js';
export { default as well } from './well.js';
export { default as lift } from './lift.js';
export { default as wheel } from './wheel.js';
export { default as pit } from './pit.js';
export { default as raft } from './raft.js';
export { default as gem } from './gem.js';
export { default as sprout } from './sprout.js';
export { default as exit } from './exit.js';
export { default as lamp } from './lamp.js';
export { default as upgrade } from './upgrade.js';
export { default as lever } from './lever.js';
export { default as flap } from './flap.js';
export { default as tipper } from './tipper.js';
export { default as ice } from './ice.js';
export { default as fountain } from './fountain.js';
export { default as crate } from './crate.js';
export { default as mural } from './mural.js';
export { default as pipe } from './pipe.js';
export { default as scales } from './scales.js';
export { default as vine } from './vine.js';
export { default as block } from './block.js';
export { default as falsewall } from './falsewall.js';
export { default as float } from './float.js';
export { default as treadle } from './treadle.js';
