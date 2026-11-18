// The tipper's own check, in Node with no liquid, on the made-up routing level
// (tools/kinds/routing/level.js), its readings made up and coming 2 to 12 steps late: it fills,
// leaning as it does, tips once at its weight, stays over a second and a half, rights itself and
// does it again, in time; water arriving while it is over, a reading that flickers about its
// weight, or one that is late, never makes it chatter, tip twice on one fill or stick part-way;
// it never moves into the player; nothing it moves into is held in it, and over all the way it
// holds nothing; it is drawn where it is solid; and tools/reach.mjs can work it.
//
//   node tools/kinds/tipper.mjs
import '../steady.mjs';
import { CELL, GW, SOLID_WATER } from '../../src/level.js';
import { listEvents, PROBES } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import { mulberry32 } from '../../src/level.js';
import PICTURE from '../../src/pictures/tipper.js';
import { T } from '../../src/tuning.js';
import routing from './routing/level.js';
import { check, done, play, drains, pushed, recorder, covered, apart, sparks } from './routing/kit.mjs';

const level = { id: 'routing', ...routing.build() };
const TOP = 10;
const LEAN = 2;

// The water in the bucket, made up: a stream pours in at `rate` particles a second whenever the
// bucket is upright under it, and it all pours out within half a second of the bucket going over
// past its leans. The sensor reads it while the bucket is upright; while it is over, the box it
// reads is where the stream now falls through and the splash flies, and it reads anything from
// none to half again what the bucket tips at. Every reading is 2 to 12 steps late.
function filling(rate = 260, seed = 5) {
  const rnd = mulberry32(seed);
  let water = 0;
  let t = null;
  const s = play(level, {
    read(p) {
      if (p.id !== 'tipper') return null;
      t = p;
      if (p.at <= LEAN) water += rate * T.step;
      else water = Math.max(0, water - p.need * 2 * T.step);
      return [[p.at <= LEAN ? water : rnd() * p.need * 1.5, 0, 0]];
    },
    late: () => 2 + Math.floor(rnd() * 11),
  });
  return { s, t: () => t ?? s.g.byId.tipper, water: () => water };
}

console.log('-- filling, tipping and righting, with water that never stops');
{
  const { s, water } = filling();
  const t = s.g.byId.tipper;
  const ats = [];
  const states = [];
  const atTip = [];
  s.run(60 * 60, {}, () => {
    ats.push(t.at);
    states.push(t.state);
    if (s.g.events.some((e) => e.type === 'tip')) atTip.push(water());
  });
  const tips = s.said.filter((e) => e.type === 'tip');
  const backs = s.said.filter((e) => e.type === 'tipBack');
  check('in a minute it tips again and again, each time righting itself after', tips.length >= 6 && (backs.length === tips.length || backs.length === tips.length - 1), `${tips.length} tips, ${backs.length} back`);
  const alternate = s.said.filter((e) => e.type === 'tip' || e.type === 'tipBack').every((e, i) => e.type === (i % 2 ? 'tipBack' : 'tip'));
  check('a tip, then upright again, then a tip: never twice over on one fill', alternate);
  check('it tips only once it is truly full, never on a late reading or the splash while it is over', atTip.every((w) => w >= t.need), `water at each tip ${atTip.map(Math.round).join(', ')} against ${t.need}`);
  const over = tips.slice(0, backs.length).map((e, i) => backs[i].time - e.time);
  check('over and back in under three seconds every time: it never sticks part-way', over.every((d) => d > 2.2 && d < 3), over.map((d) => d.toFixed(2)).join(' '));
  const gaps = tips.slice(1).map((e, i) => e.time - tips[i].time);
  const spread = Math.max(...gaps) - Math.min(...gaps);
  check('it keeps time: the throws come at the same beat, give or take a fifth of a second', spread < 0.2, `every ${gaps.map((g) => g.toFixed(2)).join(' ')}s`);
  // One whole beat, from one tip to the next: how many times the bucket was restamped.
  const first = Math.round(tips[1].time / T.step) - 1;
  const second = Math.round(tips[2].time / T.step) - 1;
  let moves = 0;
  for (let i = first + 1; i <= second; i++) if (ats[i] !== ats[i - 1]) moves++;
  check('a whole beat, leaning, over and back, is 20 restamps', moves === 20, `${moves}`);
  // It leans as it fills, a shape at a time and never back, before it goes over.
  let rocked = false;
  for (let i = first + 1; i < second; i++) if (states[i] === 'fill' && states[i - 1] === 'fill' && ats[i] < ats[i - 1]) rocked = true;
  check('it leans as it fills, one lean then the next, and never rocks back while filling', !rocked && ats.slice(first, second).includes(1) && ats.slice(first, second).includes(2));
  check('its events are in the list the sound is held to', ['tip', 'tipBack'].every((n) => listEvents().some((e) => e.name === n && e.fields.join() === 'x,y')));
}

console.log('-- a reading that flickers about its weight');
{
  let n = 0;
  const s = play(level, {
    read: (p) => (p.id === 'tipper' ? [[(n++ % 12 < 9 ? 1.05 : 0.9) * p.need, 0, 0]] : null),
    late: () => 2 + (n % 11),
  });
  const t = s.g.byId.tipper;
  const ats = [];
  s.run(600, {}, () => ats.push(t.at));
  check('full for less than a quarter of a second at a time, it never tips', !s.said.some((e) => e.type === 'tip'));
  check('and having leant all the way, it does not rock', ats.at(-1) === LEAN && ats.every((a, i) => i === 0 || a >= ats[i - 1]));
}

console.log('-- the player in its way');
{
  const { s } = filling();
  const t = s.g.byId.tipper;
  // The player hovers off the ledge's edge, where the bucket goes over to.
  const spot = { x: t.pivot.x + 22, y: t.pivot.y - 20, vx: 0, vy: 0 };
  let inside = 0;
  let waited = 0;
  for (let i = 0; i < 60 * 8; i++) {
    Object.assign(s.g.player, spot);
    s.step({});
    if (s.hits()) inside++;
    if (t.held) waited++;
  }
  check('going over, it waits at the shape before the one where the player is', t.state === 'over' && t.at > LEAN && t.at < TOP && waited > 60, `waiting at shape ${t.at} for ${waited} steps`);
  check('the player is never inside it', inside === 0);
  s.g.player.x = 60 * 8;
  s.g.player.y = 56 * 8 - T.playerH;
  s.run(60 * 4);
  const after = s.said.filter((e) => e.type === 'tipBack');
  check('once they move away it goes over, stays, and rights itself', after.length >= 1 && after[0].time - s.said.find((e) => e.type === 'tip').time > 8);
}

console.log('-- nothing held in it, or by it');
{
  const t = play(level).g.byId.tipper;
  const maskAt = (at) => {
    const m = new Uint8Array(level.base);
    const s = t.shapes[at];
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) m[(s.y + y) * GW + s.x + x] |= s.cells[y * s.w + x];
    return m;
  };
  // Every cell a wall takes in a restamp, either way, has a free cell near enough for the liquid
  // to put its drop in.
  const held = [];
  let taken = 0;
  for (let at = 0; at <= TOP; at++)
    for (const to of [at - 1, at + 1]) {
      if (to < 0 || to > TOP) continue;
      const before = maskAt(at);
      const after = maskAt(to);
      for (let i = 0; i < after.length; i++) {
        if (!(after[i] & SOLID_WATER) || before[i] & SOLID_WATER) continue;
        taken++;
        if (!pushed(after, i % GW, Math.floor(i / GW))) held.push(`${i % GW},${Math.floor(i / GW)}`);
      }
    }
  check('every drop a restamp lands on has somewhere to be put', taken > 100 && held.length === 0, `${taken} cells over all restamps; held at ${held.slice(0, 4).join(' ') || 'none'}`);
  // The cells of its inside at a shape, each with how far it is up from the floor, in pixels.
  const W = t.w * 8;
  const H = t.h * 8;
  const insideAt = (at) => {
    const m = maskAt(at);
    const deg = (t.angles[at] * Math.PI) / 180;
    const s = t.shapes[at];
    const out = [];
    for (let y = s.y; y < s.y + s.h; y++)
      for (let x = s.x; x < s.x + s.w; x++) {
        const mx = ((x + 0.5) * CELL - t.pivot.x) * t.side;
        const dy = (y + 0.5) * CELL - t.pivot.y;
        const ux = mx * Math.cos(deg) + dy * Math.sin(deg);
        const uy = -mx * Math.sin(deg) + dy * Math.cos(deg);
        if (ux <= -W || ux >= 0 || uy <= -H || uy >= 0 || m[y * GW + x] & SOLID_WATER) continue;
        out.push({ i: y * GW + x, up: -uy });
      }
    return { m, cells: out };
  };
  // Upright and leaning, it holds: the bottom of its inside does not run off, even corner to corner.
  const leaks = [];
  for (let at = 0; at <= LEAN; at++) {
    const { m, cells } = insideAt(at);
    const ok = drains(m);
    for (const c of cells) if (c.up < 12 && ok[c.i]) leaks.push(`${c.i % GW},${Math.floor(c.i / GW)} at shape ${at}`);
  }
  check('upright and leaning, the bottom of its inside holds its water', leaks.length === 0, leaks.slice(0, 4).join('; '));
  // Over all the way, every cell of its inside runs off to a drain: it holds nothing back.
  const { m, cells } = insideAt(TOP);
  const ok = drains(m);
  const kept = cells.filter((c) => !ok[c.i]).map((c) => `${c.i % GW},${Math.floor(c.i / GW)}`);
  check('over all the way, every cell of its inside runs out of it and down to a drain', cells.length > 100 && kept.length === 0, `${cells.length} cells inside; kept at ${kept.slice(0, 4).join(' ') || 'none'}`);
}

console.log('-- the picture');
{
  const { make, wrong } = recorder();
  const s = play(level);
  const t = s.g.byId.tipper;
  const view = { x: 700, y: 100, w: 480, h: 270, clock: 1 };
  const pictures = [];
  let all = true;
  const off = [];
  const stray = [];
  let inked = 0;
  for (let at = 0; at <= TOP; at++) {
    t.at = at;
    const c = make(1440, 512);
    PICTURE.front(c.getContext('2d'), t, s.g, view);
    pictures.push(JSON.stringify(c.rects));
    const px = covered(c.rects);
    // The ink lies a pixel outside what it outlines: what is not ink is held to where it is solid,
    // and the ink to lie beside it.
    const shown = apart(c.rects);
    inked += shown.ink.size;
    stray.push(...shown.stray.map((k) => `${k} at shape ${at}`));
    const sh = t.shapes[at];
    const solid = (x, y) => {
      const cx = Math.floor(x / CELL) - sh.x;
      const cy = Math.floor(y / CELL) - sh.y;
      return cx >= 0 && cy >= 0 && cx < sh.w && cy < sh.h && sh.cells[cy * sh.w + cx];
    };
    for (let y = 0; y < sh.h; y++)
      for (let x = 0; x < sh.w; x++) {
        if (!sh.cells[y * sh.w + x]) continue;
        const X = (sh.x + x) * CELL;
        const Y = (sh.y + y) * CELL;
        if (![[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => px.has(`${X + a},${Y + b}`))) all = false;
      }
    for (const k of shown.stuff) {
      const [x, y] = k.split(',').map(Number);
      if (Math.abs(x - t.pivot.x) <= 2 && Math.abs(y - t.pivot.y) <= 2) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1 && !near; dx++) near = !!solid(x + dx, y + dy);
      if (!near) off.push(`${x},${y} at shape ${at}`);
    }
  }
  check('it is drawn whole pixels in the palette, rectangles and its own canvases only', wrong.size === 0, [...wrong].join('; '));
  check('every shape it takes, leaning and going over, is a picture of its own', new Set(pictures).size === TOP + 1);
  check('at every shape every cell of its walls is drawn on', all);
  check('and what of it is not ink is drawn no more than a pixel off where it is solid, and its ink no more than a pixel beyond that', off.length === 0 && stray.length === 0 && inked > 0, `${inked} pixels of ink over all shapes; off: ${off.slice(0, 4).join('; ') || 'none'}; ink beside nothing: ${stray.slice(0, 4).join('; ') || 'none'}`);
  const lit = [];
  PICTURE.lights(t, s.g, (x, y, light) => lit.push({ x, y, light }));
  check('its work lamp gives its own light, beside it on the side it does not tip to', lit.length === 1 && lit[0].light === PICTURE.knobs.lights.tipper && lit[0].x < t.pivot.x - t.w * 8);
}

console.log('-- the effects');
{
  const s = play(level);
  const t = s.g.byId.tipper;
  s.g.player.x = t.pivot.x - 60;
  s.g.player.y = t.pivot.y - 20;
  const tip = await sparks(s.g, { type: 'tip', x: t.pivot.x - 16, y: t.pivot.y - 20, id: 'tipper' });
  const back = await sparks(s.g, { type: 'tipBack', x: t.pivot.x - 16, y: t.pivot.y - 20, id: 'tipper' });
  t.state = 'open';
  t.at = TOP;
  const drip = await sparks(s.g, { type: 'none' }, 120);
  check('its tip and its return each throw something up, and never write to the game', tip.made > 0 && back.made > 0 && !tip.wrote && !back.wrote, `${tip.made} and ${back.made} particles`);
  check('and while it stays over, it drips', drip.made > 0 && !drip.wrote, `${drip.made} drops in two seconds`);
}

console.log('-- tools/reach.mjs');
{
  const s = play(level);
  const t = s.g.byId.tipper;
  KINDS.tipper.work(t);
  s.run(60 * 10);
  check('worked, it is over all the way, and stays there with nothing read', t.at === TOP && t.out === 1 && t.state === 'open');
  check('it asks the liquid for one box, its inside', KINDS.tipper.probes(t).length === 1 && t.slot < PROBES);
}

done('the tipper holds');
