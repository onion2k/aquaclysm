// Every kind of part a level can be made of, one line each. A new kind is a new file in this
// folder and one line here; nothing else names it. `src/game.js` is the one place that wires
// parts together, and no part imports another.
//
// A part is plain data with a `kind` and an `id`, given in a level's list. A kind is an object,
// the default export of its file, and every member is optional:
//
//   create(def, level)   the part's live state, from its entry in the level; the entry itself,
//                        copied, if there is no `create`. The game adds `kind`, `id`, `from`,
//                        `index` (its place among the parts of its kind), `out` (0 until the
//                        part says otherwise) and, if it asks for sensors, `slot` (the first).
//   probes(part)         the boxes it wants the liquid counted in, in cells, each [x0, y0, x1, y1],
//                        as many every time as the first time it is asked.
//   step(part, ctx)      one step, before the player moves: the machines.
//   solids(part, put)    the boxes it puts in the mask, in cells, each put(x, y, w, h, flags),
//                        asked after every step of the machines. A box of no size is none.
//   box(part)            where the player touches it, in level pixels, { x, y, w, h }: looked at
//                        once and let go, so it may be the same object every time.
//   touch(part, player, ctx)  once the player has moved, on a step their box overlaps `box`.
//   after(part, ctx)     once the player has moved, every step.
//                        Neither `touch` nor `after` is called once the run is over at the exit.
//   work(part)           puts it as it is once worked, without the liquid, for tools/reach.mjs:
//                        it may change the part, and may give back `readings`, which its boxes
//                        are then to read every step, and `water`, still water standing in level
//                        pixels { x0, x1, surface, bed } that the player is to float in.
//   lay(part, rnd, put)  for a source of liquid: lays its particles at the start, put(x, y)
//                        for each, with `rnd` the seeded generator.
//   source: true         it is a source of liquid, in `sources(level)`, in the level's order.
//   tally: 'name'        `ctx.score()` counts it in `game.tally[name]`, { got, total, at }.
//   goal: true           the player must always be able to get to it while there is anything
//                        left to do: tools/reach.mjs proves there is nowhere they lose it.
//
// `ctx`, the same for every part, set for each in turn:
//
//   dt              the step, in seconds
//   time            the game's clock
//   player          the player, to be read and not written
//   readings        one [count, vx, vy] for each box the part asked for, in order: the
//                   particles counted, and their summed velocity. A reading is a few steps old.
//   seen            the boxes those readings were taken in, each [x0, y0, x1, y1] in cells,
//                   which is not where the boxes are now if the part has moved since
//   signal(id)      that part's `out`, from 0 to 1; 0 for no id. This is all that passes
//                   between parts, so a level can wire any driver to any mover.
//   emit(event)     says what happened, for the sound, the sparks and the camera
//   touching(box)   whether the player's box overlaps a box in level pixels
//   fits(x, y)      whether the player's box would be clear of everything solid there
//   score()         counts the part in its kind's tally and gives back the count
//   win()           the run is over: this part was reached, and the win is said with its id
//                   and the middle of its `box` (of the part itself, if it has none)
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
