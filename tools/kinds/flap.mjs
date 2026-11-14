// The flap's own check, in Node with no liquid, on the fork of the made-up routing level
// (tools/kinds/routing/level.js): it takes its two shapes, and at each one mouth is shut to the
// water and the other open; it swings between them in a bounded number of restamps over a
// moment and not in a step; it never swings into the player, and waits for them; nothing it
// swings into is held in it, and nowhere it rests or passes holds water; it is drawn where it is
// solid; and tools/reach.mjs can work it.
//
//   node tools/kinds/flap.mjs
import '../steady.mjs';
import { CELL, GW, SOLID_WATER, SOLID_PLAYER } from '../../src/level.js';
import { listEvents } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import PICTURE from '../../src/pictures/flap.js';
import { T } from '../../src/tuning.js';
import routing, { AT } from './routing/level.js';
import { check, done, play, wet, drains, pushed, recorder, covered, apart, sparks } from './routing/kit.mjs';

const level = { id: 'routing', ...routing.build() };
const CPT = 4;
const box = (b) => [b.x * CPT, b.y * CPT, (b.x + b.w) * CPT, (b.y + b.h) * CPT];
const LEFT = box(AT.left);
const RIGHT = box(AT.right);
// Where the stream from the tank falls, half-way between the tank's mouth and the plate.
const STREAM = [AT.hinge.x * CPT - 2, 70];
const STEPS = 6;

// The mask as it would be with the plate at shape `at`: the level, the plate, and its pin.
function maskAt(f, at) {
  const m = new Uint8Array(level.base);
  const s = f.shapes[at];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) m[(s.y + y) * GW + s.x + x] |= s.cells[y * s.w + x];
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) m[(AT.hinge.y * CPT - 1 + y) * GW + AT.hinge.x * CPT - 1 + x] |= SOLID_WATER | SOLID_PLAYER;
  return m;
}

console.log('-- its two shapes, and the mouth each shuts');
{
  const s = play(level);
  const f = s.g.byId.flap;
  // The mask over the box every shape of the plate fits in, which nothing else in the level reaches.
  const same = (at) => {
    const want = maskAt(f, at);
    const b = f.shapes[0];
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (s.g.mask[y * GW + x] !== want[y * GW + x]) return false;
    return true;
  };
  check('it starts at its first place, as its lever (off) says, and the mask is the level with the plate in it', f.at === 0 && f.out === 0 && same(0));
  check('there, the stream reaches the right basin and not the left', wet(s.g.mask, STREAM, RIGHT) && !wet(s.g.mask, STREAM, LEFT));
  s.g.byId.route.on = true;
  s.g.byId.route.out = 1;
  s.run(60);
  check('thrown over, it rests at its second place, and the mask is the level with the plate there', f.at === STEPS && f.out === 1 && same(STEPS));
  check('there, the stream reaches the left basin and not the right', wet(s.g.mask, STREAM, LEFT) && !wet(s.g.mask, STREAM, RIGHT));
  const begun = play({ ...level, parts: level.parts.map((p) => (p.id === 'route' ? { ...p, on: true } : p)) });
  check('a level that begins with its lever on begins with the plate over, and says nothing of it', begun.g.byId.flap.at === STEPS && (begun.step(), begun.said.length === 0));
  check('its events are in the list the sound is held to', ['flapSwing', 'flapShut'].every((n) => listEvents().some((e) => e.name === n && e.fields.join() === 'x,y,to')));
}

console.log('-- the swing');
{
  const s = play(level);
  const f = s.g.byId.flap;
  const moves = [];
  s.g.byId.route.on = true;
  s.g.byId.route.out = 1;
  let was = f.at;
  s.run(60, {}, (i) => {
    if (f.at !== was) moves.push({ i, from: was, to: f.at });
    was = f.at;
  });
  const swing = s.said.filter((e) => e.type === 'flapSwing');
  const shut = s.said.filter((e) => e.type === 'flapShut');
  check(`it swings in ${STEPS} restamps, a shape at a time, never two in a step`, moves.length === STEPS && moves.every((m, k) => m.to - m.from === 1 && (k === 0 || m.i > moves[k - 1].i)), moves.map((m) => m.i).join(' '));
  const took = (moves.at(-1).i - moves[0].i + 1) * T.step;
  check('over a moment, not in a step: a third of a second from first shape to last', took >= 0.3 && took < 0.5, `${took.toFixed(3)}s`);
  check('it says once that it swings and once that it is home, at the end', swing.length === 1 && shut.length === 1 && swing[0].to === 1 && shut[0].to === 1 && shut[0].time >= swing[0].time + 0.3);
  s.g.byId.route.on = false;
  s.g.byId.route.out = 0;
  s.run(60);
  check('thrown back, it swings back the same way and says so', f.at === 0 && s.said.filter((e) => e.type === 'flapShut').length === 2 && s.said.at(-1).to === 0);
  // Turned back part-way: it is said again as a swing, and the restamps are still one a shape.
  s.g.byId.route.out = 1;
  s.run(9);
  const mid = f.at;
  s.g.byId.route.out = 0;
  s.run(60);
  check('turned back part-way, it goes back from where it is, and says it swings again', mid > 0 && mid < STEPS && f.at === 0 && s.said.filter((e) => e.type === 'flapSwing').length === 4);
}

console.log('-- the player in its way');
{
  const s = play(level);
  const f = s.g.byId.flap;
  // The player hovers just right of upright over the hinge, where the plate passes on its way over.
  const spot = { x: AT.hinge.x * 8 + 4, y: AT.hinge.y * 8 - 26, vx: 0, vy: 0 };
  let inside = 0;
  let stepped = 0;
  s.g.byId.route.out = 1;
  for (let i = 0; i < 90; i++) {
    Object.assign(s.g.player, spot);
    const before = f.at;
    s.step({});
    if (f.at !== before) stepped++;
    if (s.hits()) inside++;
  }
  check('it swings until the next shape would be where the player is, and there it waits', f.at > 0 && f.at < STEPS && f.held, `waiting at shape ${f.at} of ${STEPS}`);
  check('the player is never inside it', inside === 0);
  s.g.player.x = 60 * 8;
  s.g.player.y = 56 * 8 - T.playerH;
  s.run(30);
  check('once they move away it finishes its swing', f.at === STEPS && !f.held);
  // And on the way back the other side of upright, standing on the divider's top.
  s.g.byId.route.out = 0;
  const back = { x: AT.hinge.x * 8 - 12, y: AT.hinge.y * 8 - 24, vx: 0, vy: 0 };
  inside = 0;
  for (let i = 0; i < 90; i++) {
    Object.assign(s.g.player, back);
    s.step({});
    if (s.hits()) inside++;
  }
  check('nor on the way back', f.at > 0 && f.at < STEPS && f.held && inside === 0, `waiting at shape ${f.at}`);
}

console.log('-- nothing held in it, or by it');
{
  const f = play(level).g.byId.flap;
  // Every shape it rests at or passes: every cell of the fork water can be in can run to a drain
  // going only down or along, so the slant sheds and no corner of plate and wall holds a pool.
  const s = f.shapes[0];
  const pooled = [];
  for (let at = 0; at <= STEPS; at++) {
    const m = maskAt(f, at);
    const ok = drains(m);
    for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) if (!(m[y * GW + x] & SOLID_WATER) && !ok[y * GW + x]) pooled.push(`${x},${y} at shape ${at}`);
  }
  check('at every shape, water anywhere about the plate runs off to a drain, none is held', pooled.length === 0, pooled.slice(0, 4).join('; '));
  // Every cell the plate takes in a restamp, either way: the drop there is put where the liquid
  // puts it, and from there it too runs off to a drain.
  const held = [];
  let taken = 0;
  for (let at = 0; at <= STEPS; at++)
    for (const to of [at - 1, at + 1]) {
      if (to < 0 || to > STEPS) continue;
      const before = maskAt(f, at);
      const after = maskAt(f, to);
      const ok = drains(after);
      for (let i = 0; i < after.length; i++) {
        if (!(after[i] & SOLID_WATER) || before[i] & SOLID_WATER) continue;
        taken++;
        const to_ = pushed(after, i % GW, Math.floor(i / GW));
        if (!to_ || !ok[to_[1] * GW + to_[0]]) held.push(`${i % GW},${Math.floor(i / GW)}`);
      }
    }
  check('every drop a restamp lands on is put somewhere it runs off from, none is held', taken > 50 && held.length === 0, `${taken} cells taken over all restamps; held at ${held.slice(0, 4).join(' ') || 'none'}`);
}

console.log('-- the picture');
{
  const { make, wrong } = recorder();
  const s = play(level);
  const f = s.g.byId.flap;
  const view = { x: 0, y: 0, w: 480, h: 270, clock: 1 };
  const off = [];
  const stray = [];
  let inked = 0;
  let all = true;
  const drawn = [];
  for (let at = 0; at <= STEPS; at++) {
    f.at = at;
    const c = make(480, 270);
    PICTURE.front(c.getContext('2d'), f, s.g, view);
    drawn.push(JSON.stringify(c.rects));
    // Every cell of the plate is drawn on, and nothing of it but its ink more than a pixel off the
    // plate's cells: the ink lies a pixel outside what it outlines, so it is held to lie beside it.
    const px = covered(c.rects);
    const shown = apart(c.rects);
    inked += shown.ink.size;
    stray.push(...shown.stray.map((k) => `${k} at shape ${at}`));
    const sh = f.shapes[at];
    const near = (x, y) => {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const cx = Math.floor((x + dx) / CELL) - sh.x;
        const cy = Math.floor((y + dy) / CELL) - sh.y;
        if (cx >= 0 && cy >= 0 && cx < sh.w && cy < sh.h && sh.cells[cy * sh.w + cx]) return true;
      }
      return false;
    };
    for (let y = 0; y < sh.h; y++)
      for (let x = 0; x < sh.w; x++) {
        if (!sh.cells[y * sh.w + x]) continue;
        const X = (sh.x + x) * CELL;
        const Y = (sh.y + y) * CELL;
        if (![[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => px.has(`${X + a},${Y + b}`))) all = false;
      }
    const hinge = { x: AT.hinge.x * 8, y: AT.hinge.y * 8 };
    for (const k of shown.stuff) {
      const [x, y] = k.split(',').map(Number);
      if (Math.abs(x - hinge.x) <= 3 && Math.abs(y - hinge.y) <= 3) continue;
      if (!near(x, y)) off.push(`${x},${y} at shape ${at}`);
    }
  }
  check('it is drawn whole pixels in the palette, rectangles and its own canvases only', wrong.size === 0, [...wrong].join('; '));
  check('at every shape every cell of the plate is drawn on', all);
  check('and what of it is not ink is drawn no more than a pixel off where it is solid, and its ink no more than a pixel beyond that', off.length === 0 && stray.length === 0 && inked > 0, `${inked} pixels of ink over all shapes; off: ${off.slice(0, 4).join('; ') || 'none'}; ink beside nothing: ${stray.slice(0, 4).join('; ') || 'none'}`);
  check('every shape of the swing is a picture of its own', new Set(drawn).size === STEPS + 1);
}

console.log('-- the effects');
{
  const s = play(level);
  const f = s.g.byId.flap;
  s.g.player.x = AT.hinge.x * 8 - 40;
  s.g.player.y = AT.hinge.y * 8 - 40;
  const made = [];
  for (const type of ['flapSwing', 'flapShut']) {
    const r = await sparks(s.g, { type, x: AT.hinge.x * 8, y: AT.hinge.y * 8 - 20, to: 1, id: 'flap' });
    made.push(r.made);
    if (r.wrote) made.push(-1);
  }
  check('its swing and its home each throw something up, and never write to the game', made.length === 2 && made.every((n) => n > 0), made.join(', '));
}

console.log('-- tools/reach.mjs');
{
  const s = play(level);
  const f = s.g.byId.flap;
  KINDS.flap.work(f);
  check('worked, it is over at its second place', f.at === STEPS && f.out === 1);
  s.run(60);
  check('and with its lever not worked, it swings back to where the lever says', f.at === 0);
  check('it is a thing that moves to the search, so a resting place keeps where it was', typeof KINDS.flap.solids === 'function');
}

done('the flap holds');
