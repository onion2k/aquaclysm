// Every kind of part that is heard or answered, one line each: what its events sound like and
// throw up, the water it is heard as, what it sprays, how it grinds, shakes and buzzes.
// A new kind's effect is a new file in this folder and one line here. `src/sound.js`, `src/fx.js`,
// `src/camera.js`, `src/shell.js` and `src/hud.js` keep the machinery and know no kind: they ask
// these. A kind that is neither heard nor answered (a tank, a pool, a raft) has no file.
//
// An effect is the default export of its file, an object whose every member is optional. `part`
// is the game's live part, `game` the game, and everything is read and never written:
//
//   sounds: { [event](say, e, part) }    what an event of this kind sounds like. `say` is the
//                                        sound's kit: `t` (when), `game`, `tone`, `hiss`, `bell`,
//                                        `note`, `place(x, y, w, h)` and `at(box)` (how near and to
//                                        which side a box in level pixels is), `from(spot, level)`, `far`
//                                        (the echoing bus), `chance()` and `S` (the sound's knobs)
//   sparks: { [event](fx, e, part, game) }  what it throws up. `fx` is the effects' kit: `emit`,
//                                        `burst`, `shock`, `spill`, `flash`, `range`, `either`,
//                                        `times`, `chance()`, `near`, `stream`, `K` (the kinds of
//                                        particle), the lights' colours and `FX` (the knobs)
//   voice(part, game, S)                 the running water it is heard as, or null: { timbre, x, y,
//                                        w, h, slot }, a box in level pixels and the sensor read
//   grind(part, game, S)                 the machinery's grind, or null: { timbre, x, y, w, h } and
//                                        either `at`, a position that grinds while it changes (with
//                                        `fall`, how far the hum drops while it goes back), or `go`,
//                                        how hard it grinds from 0 to 1, and `beat`, the chop's rate
//   worked(part, game, heard)            whether it counts as worked, for the tune; `heard` is the
//                                        set of this part's events heard since the level began
//   spray(part, game, fx)                what it sprays while water runs through it
//   moving(part, game, fx, memo)         what it throws off while it moves; `memo` is the effects'
//                                        own note of the part, kept from one step to the next
//   ambient(part, game, fx)              what it gives off for as long as it is there
//   rumble(part)                         a progress from 0 to 1 that trembles the screen while it
//                                        rises short of 1, or null
//   buzz: { [event]: pattern }           what a phone buzzes for its events
//   unseen: { [event]: why }             its events that throw nothing up and shake nothing, and
//                                        why; tools/sparks.mjs fails on any other event of the kit
//                                        (`listEvents` in src/game.js) that nothing answers so
//   knobs: { sound, sparks, camera }     its numbers, said once here and handed on inside `S`, `FX`
//                                        and `CAM`, so the tuning panel finds them where it always
//                                        did: `sound.sites`, `sound.grind` and `sound.shots` go into
//                                        `S.water.sites`, `S.grind` and `S.shots`, `sparks` into
//                                        `FX`, and `camera.shakes` into `CAM.shakes`
//
// An event that carries an `id` is its part's, and that part's effect answers it. An event with
// no id is nobody's (the jetpack, a landing): the machinery answers it itself. The win is the
// exit's that was reached, and the machinery answers it too, since its fanfare and its rain are
// the run's.
//
// The order here is part of the effects. Each step `spray`, then `moving`, then `ambient` are
// asked of every part, kind by kind in this order and the parts of a kind in the level's order,
// and that is the order the seeded chance is drawn in: it is the order the effects were in when
// each knew its one mechanism by name, so the same steps throw up the same particles they did.
// A new kind goes at the end. Each line waits for its file, so that each kind is one line.
export const EFFECTS = {
  bars: (await import('./bars.js')).default,
  lift: (await import('./lift.js')).default,
  bucket: (await import('./bucket.js')).default,
  well: (await import('./well.js')).default,
  pit: (await import('./pit.js')).default,
  wheel: (await import('./wheel.js')).default,
  gem: (await import('./gem.js')).default,
  sprout: (await import('./sprout.js')).default,
  valve: (await import('./valve.js')).default,
  exit: (await import('./exit.js')).default,
  upgrade: (await import('./upgrade.js')).default,
  lever: (await import('./lever.js')).default,
  flap: (await import('./flap.js')).default,
  tipper: (await import('./tipper.js')).default,
  ice: (await import('./ice.js')).default,
  fountain: (await import('./fountain.js')).default,
  crate: (await import('./crate.js')).default,
  pipe: (await import('./pipe.js')).default,
  scales: (await import('./scales.js')).default,
  vine: (await import('./vine.js')).default,
  block: (await import('./block.js')).default,
  falsewall: (await import('./falsewall.js')).default,
  float: (await import('./float.js')).default,
  treadle: (await import('./treadle.js')).default,
};

// Every kind's numbers for one module and one place in it, gathered into one object: the very
// objects the effects hold, so a change made through the panel is the effect's own.
export function gather(module, key) {
  const out = {};
  for (const effect of Object.values(EFFECTS)) {
    const knobs = key ? effect.knobs?.[module]?.[key] : effect.knobs?.[module];
    if (knobs) Object.assign(out, knobs);
  }
  return out;
}

// The parts of a game that each effect is for, kind by kind in the order above, worked out once
// for each game: a step asks for them several times over, and a level has dozens of parts.
const BY_KIND = new WeakMap();
export function effectsOf(game) {
  let list = BY_KIND.get(game);
  if (!list) {
    list = Object.entries(EFFECTS).map(([kind, effect]) => ({ effect, parts: game.parts.filter((p) => p.kind === kind) }));
    list = list.filter((k) => k.parts.length);
    BY_KIND.set(game, list);
  }
  return list;
}

// The effect of a part, or null.
export const effectOf = (part) => (part && Object.hasOwn(EFFECTS, part.kind) ? EFFECTS[part.kind] : null);

// The part an event names, or null: the one with its id in this game.
export const partOf = (e, game) => (e && e.id !== undefined && e.id !== null && game?.byId ? (game.byId[e.id] ?? null) : null);

// Calls `handler(fn, part)` for the part an event names, if its effect answers that event.
export function answer(e, game, member, handler) {
  if (!e || !game) return;
  const named = partOf(e, game);
  const fn = named && effectOf(named)?.[member]?.[e.type];
  if (fn) handler(fn, named);
}
