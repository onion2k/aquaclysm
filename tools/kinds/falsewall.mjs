// The false wall's own check, in Node, in the made-up level of tools/kinds/falsewall/level.js: the player's
// path through it is, step for step, their path through a plain hatch; it is found once, on the step their
// box first touches its box, and says so once, where; a game kept and put back, and a game begun again, have
// it found or not as they had it; the proof goes in at its hatch and takes the gem inside; a gem inside is
// not drawn to a player who stands outside, and one nearer the air than the magnet reaches is, which is why
// the level's rule refuses it; and what is inside an unfound wall gives no light to the lights' gathering and
// throws no sparks, and gives both once the wall is found. What makes no sense of one is refused by name, its
// picture and sample are what the tools draw, and the picture is whole pixels and the fade is still with
// motion still. The same level on the page with the real liquid is tools/kinds/falsewall/liquid.mjs.
//
//   node tools/kinds/falsewall.mjs
import '../steady.mjs';
import { makeLook } from '../../src/levels/index.js';
import { createGame, snapshot, restore, listEvents, hiddenOf, PROBES } from '../../src/game.js';
import { TILE } from '../../src/levels/grid.js';
import { T } from '../../src/tuning.js';
import * as KINDS from '../../src/parts/index.js';
import KIND from '../../src/parts/falsewall.js';
import { MAGNET } from '../../src/parts/gem.js';
import PICTURE from '../../src/pictures/falsewall.js';
import EFFECT from '../../src/effects/falsewall.js';
import { collectLights, MAX_LIGHTS, LIGHT_FLOATS } from '../../src/lights.js';
import { createFx } from '../../src/fx.js';
import { explore, met } from '../reach.mjs';
import { twoOfEverything } from './samples.js';
import { check, done, play } from './routing/kit.mjs';
import { room, BOX, GOLD_AT, GEM_AT, FLOOR } from './falsewall/level.js';

const built = (args) => ({ id: room.id, ...room.build(args) });
const box = { x: BOX.x * TILE, y: BOX.y * TILE, w: BOX.w * TILE, h: BOX.h * TILE };
const touches = (p) => p.x < box.x + box.w && p.x + T.playerW > box.x && p.y < box.y + box.h && p.y + T.playerH > box.y;
const only = (list, type) => list.filter((e) => e.type === type);
// The controls of a walk to the right along the floor, into the nook and on to its far wall.
const walk = (i) => ({ right: true, jet: i % 90 > 80 });
const sameTrace = (a, b) => a.length === b.length && a.every((p, i) => JSON.stringify(p) === JSON.stringify(b[i]));

console.log('-- it stops nothing: the way through it is the way through a plain hatch');
{
  const trace = (level) => {
    const s = play(level);
    const out = [];
    s.run(900, walk, () => out.push({ ...s.g.player }));
    return { s, out };
  };
  const wall = trace(built());
  const plain = trace(built({ plain: true }));
  check('walked into the nook, the player\'s every step is what it is through a plain hatch', sameTrace(wall.out, plain.out) && wall.out.at(-1).x > box.x + 4 * TILE, `${wall.out.length} steps, ended at x ${wall.out.at(-1).x.toFixed(1)}`);
  check('and the gems inside are taken as they are in the plain level', wall.s.g.tally.gems.got === 2 && plain.s.g.tally.gems.got === 2);
  check('it has no sensor, no source and no solid: the mask and the sensors are the plain level\'s', wall.s.g.parts.find((p) => p.id === 'secret').slot === undefined && wall.s.g.mask.join() === plain.s.g.mask.join());
}

console.log('-- it is found once, on the step the player\'s box first touches its box');
{
  const s = play(built());
  const wall = () => s.g.byId.secret;
  check('at the start it is not found, and its out is 0', wall().found === false && wall().out === 0);
  let at = -1;
  let before = null;
  for (let i = 0; i < 900 && at < 0; i++) {
    before = touches(s.g.player);
    s.step(walk(i));
    if (touches(s.g.player)) at = i;
  }
  const said = only(s.said, 'wallFound');
  check('found on the step their box first overlaps its box, and not before', at >= 0 && !before && wall().found === true && wall().out === 1 && said.length === 1, `step ${at}`);
  const e = said[0];
  check('and it says so once, with where and which', !!e && e.id === 'secret' && Number.isFinite(e.x) && Number.isFinite(e.y) && e.x >= box.x - T.playerW && e.x <= box.x + box.w && Object.keys(e).sort().join() === 'id,time,type,x,y', JSON.stringify(e));
  s.run(600, walk);
  check('it is not said again while they stand in it, nor when they leave and come back', only(s.said, 'wallFound').length === 1);
  Object.assign(s.g.player, { x: 5 * TILE, y: FLOOR * TILE - T.playerH, vx: 0, vy: 0 });
  s.run(600, walk);
  check('found it stays found for the run, and says nothing the second time', wall().found && only(s.said, 'wallFound').length === 1);
  check('its hides is its box while it is not found and nothing once it is', KIND.hides({ ...wall(), found: false }) && KIND.hides({ ...wall(), found: false }).x === box.x && KIND.hides(wall()) === null);
}
{
  // Brushed against from outside the box, it is not found: the player's box must overlap a cell of it.
  const s = play(built());
  Object.assign(s.g.player, { x: box.x - T.playerW - 0.5, y: FLOOR * TILE - T.playerH, vx: 0, vy: 0 });
  s.run(30, {});
  check('a player standing against its face, not touching it, has not found it', !s.g.byId.secret.found);
}

console.log('-- a game kept and put back, and a game begun again');
{
  const s = play(built());
  const snap = snapshot(s.g);
  s.run(900, walk);
  const foundSnap = snapshot(s.g);
  check('it was found by the walk', s.g.byId.secret.found === true);
  restore(s.g, snap);
  check('put back as it was before, it is not found, and hides its box again', s.g.byId.secret.found === false && s.g.byId.secret.out === 0 && hiddenOf(s.g).length === 1);
  restore(s.g, foundSnap);
  check('put back as it was found, it is found, and hides nothing', s.g.byId.secret.found === true && s.g.byId.secret.out === 1 && hiddenOf(s.g).length === 0);
  check('the part is plain data, and the snapshot of it copies it', JSON.stringify(foundSnap.parts.find((p) => p.id === 'secret')).includes('"found":true'));
  const again = play(built());
  check('a game made again is not found', again.g.byId.secret.found === false && hiddenOf(again.g).length === 1);
}

console.log('-- the proof goes in at the hatch and takes the gem inside');
{
  const level = built();
  const up = explore(level, { worked: [], reach: ['nook0', 'nook1'], not: [] });
  check('tools/reach.mjs finds the golden gem and the gem in the nook, and is stuck nowhere', met('nook0', up) && met('nook1', up) && up.stuck.length === 0, `${up.rests} resting places, ${up.stuck.length} stuck`);
}

console.log('-- the magnet draws nothing through it that is not as near the air as it reaches');
{
  const standAtFace = (level) => {
    const s = play(level);
    s.g.kit.add('magnet');
    Object.assign(s.g.player, { x: box.x - T.playerW - 1, y: FLOOR * TILE - T.playerH, vx: 0, vy: 0, onGround: true });
    s.run(120, {});
    return s;
  };
  const far = standAtFace(built());
  const gold = far.g.byId.nook0;
  const gem = far.g.byId.nook1;
  check('with the magnet, a player at its face does not draw the gems in, which are further than the magnet reaches', !gold.drifting && !gem.drifting && gold.x === GOLD_AT.x && gem.x === GEM_AT.x && far.g.tally.gems.got === 0, `reach ${MAGNET.reach}, gold ${(GOLD_AT.x - box.x).toFixed(0)} px in`);
  const near = standAtFace(built({ gems: [[box.x + 20, 55 * TILE + 4]] }));
  check('a gem 20 pixels in is drawn through the hatch: the rule refuses it, since it gives the wall away', near.g.byId.nook0.drifting || near.g.byId.nook0.x < box.x + 20 || near.g.tally.gems.got === 1, `x ${near.g.byId.nook0.x.toFixed(1)}`);
}

console.log('-- what is inside gives no light and throws no sparks until it is found');
{
  const GATHERED = new Float32Array(MAX_LIGHTS * LIGHT_FLOATS);
  const lit = (s, fx) => {
    const n = collectLights(s.g, fx, GATHERED);
    let inside = 0;
    for (let i = 0; i < n; i++) {
      const x = GATHERED[i * LIGHT_FLOATS];
      const y = GATHERED[i * LIGHT_FLOATS + 1];
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) inside++;
    }
    return inside;
  };
  // Sparks are counted as the particles over the motes, which are always there.
  const MOTES = createFx().count;
  const sparkled = (s, fx, steps) => {
    const sensors = new Float32Array(PROBES * 4);
    let most = 0;
    for (let i = 0; i < steps; i++) {
      for (const e of s.g.events) fx.event(e, s.g);
      fx.update(s.g, sensors, T.step);
      // The first second is the player's own landing dust, which is nobody's secret.
      if (i >= 60) most = Math.max(most, fx.count - MOTES);
    }
    return most;
  };
  const stand = (s) => Object.assign(s.g.player, { x: box.x - T.playerW - 40, y: FLOOR * TILE - T.playerH, vx: 0, vy: 0, onGround: true });
  const s = play(built());
  const fx = createFx();
  stand(s);
  s.step({});
  const dark = lit(s, fx);
  const quiet = sparkled(s, fx, 900);
  check('unfound, the golden gem and the gem inside give no light to the lights\' gathering', dark === 0, `${dark} lights inside the box`);
  check('and throw no sparks in 15 seconds, after the player\'s own landing dust is gone', quiet === 0, `${quiet} particles at the most`);
  // The burst and the flash of an event inside it, as an effect that did not know would throw them, are not let through.
  fx.event({ type: 'gem', id: 'nook0', x: GOLD_AT.x, y: GOLD_AT.y, got: 1 }, s.g);
  check('nor are the flash and the burst answering an event inside it', lit(s, fx) === 0 && sparkled(s, fx, 5) === 0);
  const found = play(built());
  const fx2 = createFx();
  found.g.byId.secret.found = true;
  found.g.byId.secret.out = 1;
  stand(found);
  found.step({});
  const lights = lit(found, fx2);
  const more = sparkled(found, fx2, 900);
  check('found, the same two gems give their light', lights >= 2, `${lights} lights inside the box`);
  check('and their sparks', more > 0, `${more} particles at the most`);
  // Where nothing hides, the lights are what they were: a plain level gathers the same lights.
  const plain = play(built({ plain: true }));
  stand(plain);
  plain.step({});
  check('a level with no false wall hides nothing, and its gems give light', hiddenOf(plain.g).length === 0 && lit(plain, createFx()) >= 2);
}

console.log('-- the level\'s lint is told where it hides, without naming a kind');
{
  const hidden = makeLook(built()).hidden();
  check('look.hidden gives the box in level pixels, with the part\'s id, of a part as it is made (not found)', hidden.length === 1 && hidden[0].id === 'secret' && JSON.stringify(hidden[0].box) === JSON.stringify(box), JSON.stringify(hidden));
  check('and none for a level with no false wall', makeLook(built({ plain: true })).hidden().length === 0);
}

console.log('-- what makes no sense of one is refused by name');
{
  const refused = (change) => {
    try {
      play(built({ plain: true, gems: [] }));
      const level = built({ plain: true, gems: [] });
      level.parts.push(change());
      createGame(level);
      return 'made';
    } catch (e) {
      return e.message;
    }
  };
  const at = (more) => ({ kind: 'falsewall', id: 'secret', ...BOX, ...more });
  const noBox = refused(() => at({ w: undefined }));
  check('one with no size is refused, naming it', /false wall "secret"/.test(noBox) && /whole tiles/.test(noBox), noBox);
  const half = refused(() => at({ x: 40.5 }));
  check('one at half a tile is refused', /false wall "secret"/.test(half), half);
  const none = refused(() => at({ w: 0 }));
  check('one with no area is refused', /false wall "secret"/.test(none), none);
  check('and one made right is made', refused(() => at({})) === 'made');
}

console.log('-- its events, its picture, its effect and its sample');
{
  const events = listEvents().filter((e) => e.name === 'wallFound' && e.from.join() === 'falsewall');
  check('its one event is said in its events, with a shape', Object.keys(KIND.events).join() === 'wallFound' && /^\{x, y\}/.test(KIND.events.wallFound), JSON.stringify(KIND.events));
  check('the game lists it among the events there are, as its own', events.length === 1 && events[0].fields.join() === 'x,y', JSON.stringify(events));
  check('its effect answers it with a sound and with sparks', typeof EFFECT.sounds.wallFound === 'function' && typeof EFFECT.sparks.wallFound === 'function');
  check('its picture is the highest there is, so that it covers the gems', PICTURE.depth > 30 && Object.values(KINDS).length > 0);
  check('its picture knobs are named for it alone', Object.keys(PICTURE.knobs.picture).every((k) => /^wall/.test(k)), Object.keys(PICTURE.knobs.picture).join());
  check('and gives no light of its own and says no states', !PICTURE.lights && !PICTURE.pairs);
  check('its sample is a nook in a wall of its room, in the levels of every kind', !!KIND.sample && twoOfEverything().some((lv) => lv.rooms.some((x) => x.kind === 'falsewall')));
}

done('the false wall holds');
