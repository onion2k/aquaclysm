// What is seen of every kind of part, one line each. A new kind's picture is a new file in this
// folder and one line here; `src/draw.js` and `src/lights.js` know no kind, and ask this list.
// A kind with no line here is not seen, and is no trouble. `common.js` and `place.js` in this
// folder are what the pictures share, and are not kinds.
//
// A picture is an object, the default export of its file, and every member is optional. It is
// handed its part and reaches for no other kind: where its drawing needs another part's place
// (a rope runs to the gate it hauls, a pipe from the well that drives the lift), it finds the
// part it drives or is driven by through `from` and `game.byId`, or `place.driven` and
// `place.byId` before there is a game, and never by kind.
//
//   depth                where it is drawn among the parts, lowest first: parts of the same depth
//                        are drawn in the level's order. 0 if not said.
//   paint(art, part, level, place)   once, onto the level's static art: `art.back` is the wall
//                        behind the liquid and `art.front` the tiles in front of it, each a 2D
//                        context the size of the level. `part` is the level's entry. What it gives
//                        back is kept for the part in that art, and handed back as `view.own`.
//   under(ctx, part, game, view)     each frame, in front of the liquid and behind the tiles.
//   back(ctx, part, game, view)      each frame, behind the liquid.
//   front(ctx, part, game, view)     each frame, in front of the liquid and the tiles. It is
//                        called twice a frame: first with `view.inking` set and a stand-in for
//                        `ctx` that draws only the dark line round each opaque rectangle
//                        (src/ink.js), then for real. What is light rather than stuff (a glint, a
//                        spark, a flame) returns early or is left out while `view.inking` is set.
//   lights(part, game, put, place)   the light it gives this frame, each put(x, y, light, scale,
//                        rgb): `light` is one of its own `knobs.lights`, as `LIGHTS` in
//                        src/lights.js has them, { radius, strength, rgb, shadow }, its strength
//                        times `scale` (1 if not said), in its own colour unless `rgb` is given.
//   socket(part)         where a wire from a lever ends on it, { x, y } in level pixels, asked of the
//                        level's entry: the larger lamp the lever's line of lamps runs to, so that what
//                        a lever changes is seen to be it. A part a lever drives must give one, which
//                        tools/kinds/lever.mjs holds of every real level.
//   mark(part)           where a hint's marker stands, { x, y } in level pixels: the top middle of what the
//                        player sees of the part as it is now (a raft's deck, a crate, a pan of the scales,
//                        a vessel's mouth or rim, a vine's foot, a pipe's mouth). Asked of the live part, so a
//                        moving one reads where it is. Written for a kind a hint may point at whose rule has no
//                        `box` (a rule's `box` is where the player touches it and is read by the game's touch);
//                        `whereOf` in where.js (no kind, so not listed here) gives the mark, else the rule's box. src/hints.js is handed it.
//   rod: false           a part whose box in tiles is no valve's place in pixels: a tank it opens draws no rod to it
//                        (`place.rods`).
//   wiredFrom(part)      the ids of the parts it answers beside its `from`, asked of the level's entry:
//                        `place.driven` has it among what each of them drives, so a lever's wire
//                        runs to it (a pipe: the part that pumps it).
//   pours(part)          where liquid falls from it, as [{ x, y }] in level pixels, for whatever
//                        hangs a lamp or a housing clear of a stream.
//   keep(part, size)     the room it keeps clear of the stage's own things, each a list of boxes
//                        { x, y, w, h } in level pixels: `wall`, where no masonry is painted
//                        behind it; `chains`, where none hangs from the roof; `mushrooms`, where
//                        none grows.
//   readout(part, game)  what it shows on the readouts this frame, or null for nothing: { icon,
//                        key, text, lit }, `icon` rows of letters and `key` their colours as
//                        `sprite` in common.js takes them (an icon about 7 pixels square, as the
//                        gem's is), `text` a few characters in the readouts' font, and `lit` true
//                        to light the text as a count is lit when it rises. The readouts lay out
//                        whatever the level's parts give, in the level's order, after the gems and
//                        the blooms, and know nothing of what any of it is.
//   kindReadout(game)    what it shows on the readouts for its kind as a whole this frame, or
//                        null: the same shape as `readout`, asked once a frame of the kind's
//                        picture whether the level has a part of it or not, and laid out before
//                        the parts' readouts, in the order of this list. What the player holds is
//                        shown so: a level that assumes a gift and has no plinth still shows it.
//   found(names)         what the title shows of the kind for the gifts ever found, given their
//                        names: { icon, key, text }, as `readout` gives, or null for none it knows.
//   pairs                the states of it a player must tell apart, for tools/shapes.mjs, which draws
//                        each pair as the game does and holds that the two differ by more than their
//                        colour: [{ name, a(part, game), b(part, game) }], `name` saying the pair
//                        ('shut and open') and `a` and `b` each putting a made-up part (the first of
//                        its kind in its sample's room, on a fresh game) in one of the two states.
//                        Either may give back { water: [{ x, y, w, h }] }, boxes in level pixels where
//                        the liquid stands in that state, for a state the water itself tells; the
//                        tool lays still water there. A kind with none is listed as saying no states.
//   knobs: { lights, picture }       its numbers, said once in its own file and read there: each
//                        member of `lights` is lent to `LIGHTS` in src/lights.js and each of
//                        `picture` to `DRAW` in src/draw.js, under the same name, so the tuning
//                        panel finds them at `lights.<name>` and `picture.<name>` and a change made
//                        there is the picture's own. A name already taken there is refused.
//
// A part is the game's (`game.parts`, the same object every frame) in every member but `paint`,
// `pours` and `keep`, which are asked of the level's entry before there is a game. Drawing only
// reads the game. `view` is the screen this frame, { x, y, w, h } in level pixels, with `place`,
// `own` and `clock`. `place` is where the level's fixtures are, from `src/pictures/place.js`.
// `clock` is the picture's, which runs whenever the picture is alive, on the title too, where the
// game's (`game.time`) stands still: what should move there moves by it, and what follows the
// game, as everything that the lights also follow does, keeps the game's.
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
