// The freeze tool's own check, in Node, with a made-up liquid that hands the game windows of a
// made-up density a stated number of steps after they are asked for, as the real one does two to
// twelve steps late. The real liquid is tools/kinds/frost/liquid.mjs, which `npm run full` runs.
//
//   node tools/kinds/frost.mjs
//
// It holds: the button is wanted while the coil is held and not otherwise; a press is the step the
// control goes down; water cells in the pulse freeze and air, thin water and rock do not; the
// player's cells never do, however they move between the press and the window and however late it
// is; charges run down and come back each eight seconds after it was spent; a press with none, or
// with no liquid, or with a window that never lands, says noCharge and spends nothing; frost
// thaws from its edges inward from twenty-five seconds to twenty-eight, and not before; the flame
// melts it step for step as it melts ice made by the same helper, once it is no longer newly made;
// newly made it is hard, and a pulse thrown from a hover stands its first FROST.fresh seconds under
// the flame and then melts as it did, one thrown with no flame is what it was all its life, the
// level's ice takes heat from its first step, and a game kept mid-hardness and put back is the
// same game; at the bound the oldest pulse
// gives way; the restamps are bounded; every rule that weighs water weighs the ice in its box, and
// the sprout and the wheel do not; a level with the coil and no frost part is refused by name; a
// worked proof stands in for the frost in tools/reach.mjs; and the picture is whole pixels in the
// palette, shows the frost's age and the charges, and never writes the game.
import '../steady.mjs';
import { TILE, CELL, CPT, GW, GH, ICE, SOLID_WATER, SOLID_PLAYER, sheet, maskOf, W, H, ROCK, EMPTY } from '../../src/level.js';
import { createGame, step, listEvents, PROBES, snapshot, restore } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import { iceField, thaw, HEAT } from '../../src/parts/icefield.js';
import { FROST } from '../../src/parts/frost.js';
import { T } from '../../src/tuning.js';
import { C } from '../../src/palette.js';
import { explore, met } from '../reach.mjs';
import scenes, { AT } from './frost/scenes.mjs';
import gauge from './ice/gauge.mjs';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const kinds = { ...KINDS, gauge };
const dt = T.step;
// The numbers plans/toys.md says the tool has, which the rule is held to here: a pulse 26 pixels
// across; two cells kept clear of the player; water at half the resting density or more; three
// charges, each back in eight seconds; frost that stands twenty-five seconds and thaws over three.
// How long a press waits for its window and how many pulses stand at once are the rule's own.
const SAID = { across: 26, margin: 2, water: 0.5, charges: 3, back: 8, lasts: 25, thaws: 3 };
const f2 = (v) => v.toFixed(2);

// An open room with nothing in it but the tool, the player standing in the middle of its floor.
const FLOOR = 40;
function room(extra = {}, more = () => {}) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(2, 4, W - 3, FLOOR - 1, EMPTY);
  more(fill);
  return { id: 'room', tiles, base: maskOf(tiles), start: { x: 60 * TILE, y: FLOOR * TILE - T.playerH }, parts: [{ kind: 'frost', id: 'coil' }], assumes: ['frost'], stages: [], medals: [], splits: [], ...extra };
}

// A made-up liquid: `density(cx, cy)` is the particles in a cell, and a window asked for in one
// step lands `late` steps after it, of the density as it was when it was asked, as the real
// liquid's is. One window in flight at a time, the next asking waiting for it, as the real one.
function liquid(density, late = 3) {
  let stamp = 0;
  let flight = null;
  let landed = null;
  let asked = 0;
  return {
    get window() {
      return landed;
    },
    get asked() {
      return asked;
    },
    // Nothing in flight and nothing landed, as a liquid just made: so that a game kept and put back
    // can be played on twice with the liquid starting the same both times.
    reset() {
      flight = null;
      landed = null;
    },
    after(g, i) {
      if (flight && i >= flight.due) {
        landed = { ...flight.w, stamp: ++stamp };
        flight = null;
      }
      if (g.looking && !flight) {
        asked++;
        const x0 = Math.max(0, Math.min(GW - 64, Math.floor(g.looking.x / CELL) - 32));
        const y0 = Math.max(0, Math.min(GH - 64, Math.floor(g.looking.y / CELL) - 32));
        const cells = new Float32Array(64 * 64);
        for (let j = 0; j < 64; j++) for (let k = 0; k < 64; k++) cells[j * 64 + k] = density(x0 + k, y0 + j);
        flight = { due: i + late, w: { x0, y0, w: 64, h: 64, cells } };
      }
    },
  };
}

// A game of a level and a way to step it, with the made-up liquid (or none) answering its asking.
function play(level = room(), lq = null, ks = kinds) {
  const g = createGame(level, ks);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  let i = 0;
  const events = [];
  const tick = (input = {}) => {
    step(g, input, sensors, seen, dt, lq ? lq.window : null);
    lq?.after(g, i);
    i++;
    events.push(...g.events);
    return g.events;
  };
  return { g, tick, events, coil: g.byId.coil };
}
const run = (t, n, input = {}) => {
  for (let i = 0; i < n; i++) t.tick(input);
};
// A press: the control down for a step and let go.
const press = (t) => {
  const said = [...t.tick({ freeze: true })];
  said.push(...t.tick({}));
  return said;
};
const iceAt = (g, cx, cy) => (g.mask[cy * GW + cx] & ICE) !== 0;
const iceCount = (g) => g.mask.reduce((n, v) => n + (v & ICE ? 1 : 0), 0);
const feetOf = (p) => ({ x: p.x + T.playerW / 2, y: p.y + T.playerH });
// The cells of the player's box and the margin round it, in cells.
const near = (p, m = SAID.margin) => ({ x0: Math.floor(p.x / CELL) - m, y0: Math.floor(p.y / CELL) - m, x1: Math.floor((p.x + T.playerW - 0.001) / CELL) + m, y1: Math.floor((p.y + T.playerH - 0.001) / CELL) + m });
const inBox = (b, cx, cy) => cx >= b.x0 && cx <= b.x1 && cy >= b.y0 && cy <= b.y1;
// Water everywhere in the room's air.
const sea = (lv) => (cx, cy) => (lv.base[cy * GW + cx] ? 0 : T.rest);

console.log('-- the button, the press and the charges');
{
  const lv = room();
  const held = play(lv);
  held.tick({});
  const bare = play(room({ assumes: [] }));
  bare.tick({});
  check('the button is wanted while the coil is held, and not without it', held.g.wants.freeze === true && bare.g.wants.freeze === false);
  // Without the coil a press does nothing at all: it asks nothing and says nothing.
  const lq = liquid(sea(bare.g.level));
  const bare2 = play(room({ assumes: [] }), lq);
  const said = press(bare2);
  run(bare2, 40);
  check('without the coil a press asks nothing and says nothing', lq.asked === 0 && !bare2.events.some((e) => ['freeze', 'noCharge'].includes(e.type)));

  // Held down for a second, it is one press.
  const t = play(lv, liquid(sea(lv)));
  run(t, 60, { freeze: true });
  run(t, 30);
  const freezes = t.events.filter((e) => e.type === 'freeze');
  check('a press is the step the control goes down: held for a second, it is one pulse', freezes.length === 1 && t.coil.spent.length === 1, `${freezes.length} pulses`);
  check('the pulse is said with its place, its cells and its part', freezes.length === 1 && Object.keys(freezes[0]).sort().join() === 'cells,id,type,x,y' && freezes[0].id === 'coil' && freezes[0].cells > 0, JSON.stringify(freezes[0]));
}
{
  // Three charges: three pulses, then a press with none says so and freezes nothing; each comes
  // back eight seconds after it was spent, on its own clock.
  const lv = room();
  const t = play(lv, liquid(sea(lv)));
  const at = [];
  for (let i = 0; i < 3; i++) {
    const p = t.g.player;
    Object.assign(p, { x: (30 + 20 * i) * TILE, y: 20 * TILE, vx: 0, vy: 0 });
    press(t);
    run(t, 10);
    at.push(t.events.filter((e) => e.type === 'freeze').length);
  }
  const before = iceCount(t.g);
  Object.assign(t.g.player, { x: 120 * TILE, y: 20 * TILE });
  press(t);
  run(t, 40);
  const none = t.events.filter((e) => e.type === 'noCharge');
  check('three charges make three pulses, and a fourth press with none says noCharge and freezes nothing', at.join() === '1,2,3' && none.length === 1 && iceCount(t.g) === before && Object.keys(none[0]).sort().join() === 'id,type,x,y', `${at.join(',')} pulses, then ${none.length} noCharge and ${iceCount(t.g) - before} cells more`);
  const spent = [...t.coil.spent];
  const back = [];
  for (let i = 0; i < 60 * 30 && back.length < 3; i++) {
    const was = t.coil.spent.length;
    t.tick({});
    if (t.coil.spent.length < was) back.push(t.g.time);
  }
  const late = back.map((b, i) => b - spent[i]);
  check('each charge comes back eight seconds after it was spent', back.length === 3 && late.every((d) => Math.abs(d - SAID.back) <= dt + 1e-9), late.map(f2).join(', ') + 's');
}
{
  // With no liquid, and with a window that never lands over the pulse, a press waits FROST.wait,
  // then says noCharge and has spent nothing.
  const lv = room();
  const dry = play(lv);
  const t0 = dry.g.time;
  press(dry);
  let when = null;
  for (let i = 0; i < 120 && when === null; i++) if (dry.tick({}).some((e) => e.type === 'noCharge')) when = dry.g.time - t0;
  const elsewhere = play(lv, liquid(sea(lv), 2));
  // Something else asks to be shown a far corner every step, after the tool has: the window that
  // lands is never over the pulse.
  const greedy = { step: (p, ctx) => ctx.look(10, 10) };
  const other = play({ ...lv, parts: [...lv.parts, { kind: 'greedy', id: 'greedy' }] }, liquid(sea(lv), 2), { ...kinds, greedy });
  press(other);
  run(other, 60);
  check(
    `with no liquid a press spends nothing and says noCharge after waiting ${FROST.wait}s`,
    when !== null && Math.abs(when - FROST.wait) <= 2 * dt + 1e-9 && dry.coil.spent.length === 0 && iceCount(dry.g) === 0,
    `said after ${when === null ? 'never' : f2(when) + 's'}, ${dry.coil.spent.length} spent`,
  );
  check('a window that never lands over the pulse lets the tool go the same way', other.events.filter((e) => e.type === 'noCharge').length === 1 && other.coil.spent.length === 0 && !other.coil.pending && iceCount(other.g) === 0);
  void elsewhere;
}

console.log('-- what freezes');
{
  // A made-up density over the pulse: water at rest in its lower half, air above, a band of thin
  // water (under half the resting density) through it, and water at exactly half; and a block of
  // rock standing in it, which is given water in the window as the blur would give it.
  const lv = room({}, (fill) => fill(64, 18, 64, 18, ROCK));
  const at = { x: 63 * TILE, y: 18 * TILE };
  const cy0 = at.y / CELL;
  const density = (cx, cy) => (cy < cy0 - 2 ? 0 : cy === cy0 - 2 ? T.rest * SAID.water * 0.99 : cy === cy0 - 1 ? T.rest * SAID.water : T.rest);
  const t = play(lv, liquid(density, 4));
  // The player is held a little above and to the left of the pulse's middle once they have pressed.
  Object.assign(t.g.player, { x: at.x - T.playerW / 2, y: at.y - T.playerH, vx: 0, vy: 0 });
  t.tick({ freeze: true });
  const p = t.g.player;
  let formed = null;
  for (let i = 0; i < 20 && !formed; i++) {
    Object.assign(p, { x: at.x - T.playerW / 2 - 6, y: at.y - T.playerH - 8, vx: 0, vy: 0 });
    const box = near(p);
    const said = t.tick({});
    if (said.some((e) => e.type === 'freeze')) formed = box;
  }
  const r2 = (SAID.across / 2) ** 2;
  const wrong = [];
  let frozen = 0;
  let water = 0;
  for (let cy = cy0 - 10; cy <= cy0 + 10; cy++)
    for (let cx = at.x / CELL - 10; cx <= at.x / CELL + 10; cx++) {
      const inDisc = ((cx + 0.5) * CELL - at.x) ** 2 + ((cy + 0.5) * CELL - at.y) ** 2 < r2;
      const rock = lv.base[cy * GW + cx] & SOLID_WATER;
      const want = inDisc && !rock && !inBox(formed, cx, cy) && density(cx, cy) >= T.rest * SAID.water;
      const got = iceAt(t.g, cx, cy);
      if (want) water++;
      if (got) frozen++;
      if (want !== got) wrong.push(`${cx},${cy} ${got ? 'froze' : 'did not'} (${density(cx, cy).toFixed(2)}${rock ? ', rock' : ''}${inBox(formed, cx, cy) ? ', by the player' : ''})`);
    }
  check('every cell in the pulse with half the resting density or more freezes, and air, thin water, rock and the player\'s margin do not', formed && wrong.length === 0 && frozen > 40, wrong.slice(0, 4).join('; ') || `${frozen} cells froze of ${water}`);
  const rock = t.g.mask[18 * CPT * GW + 64 * CPT];
  check('the rock in the pulse is left as it was, with no ice in it', rock === (SOLID_WATER | SOLID_PLAYER));
}
{
  // However the player moves between the press and the window, and however late it lands, no ice
  // forms within two cells of their box as it is when it forms, and they are never inside ice.
  const lv = room();
  let seed = 11;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0), seed / 4294967296);
  let trials = 0;
  let close = 0;
  let inside = 0;
  let cells = 0;
  let touching = 0;
  for (let late = 1; late <= 12; late++) {
    for (let k = 0; k < 6; k++) {
      const t = play(lv, liquid(sea(lv), late));
      const p = t.g.player;
      const x0 = (20 + rnd() * 140) * TILE;
      const y0 = (10 + rnd() * 25) * TILE;
      Object.assign(p, { x: x0, y: y0, vx: 0, vy: 0 });
      t.tick({ freeze: true });
      // Moved about the pulse each step, flying, falling and walking, at random.
      for (let i = 0; i < late + 3; i++) {
        if (rnd() < 0.5) Object.assign(p, { x: x0 + (rnd() - 0.5) * 30, y: y0 + (rnd() - 0.5) * 30, vx: (rnd() - 0.5) * 200, vy: (rnd() - 0.5) * 400 });
        const box = near(p);
        const said = t.tick({ jet: rnd() < 0.5, left: rnd() < 0.3, right: rnd() < 0.3 });
        const made = said.find((e) => e.type === 'freeze');
        if (made) {
          trials++;
          cells += made.cells;
          for (let cy = box.y0; cy <= box.y1; cy++) for (let cx = box.x0; cx <= box.x1; cx++) if (cy >= 0 && cx >= 0 && iceAt(t.g, cx, cy)) close++;
          // And the margin is no wider than it says: a cell just beyond it, in the pulse, froze.
          const ring = near(p, SAID.margin + 1);
          let edge = 0;
          for (let cy = ring.y0; cy <= ring.y1; cy++) for (let cx = ring.x0; cx <= ring.x1; cx++) if (!inBox(box, cx, cy) && iceAt(t.g, cx, cy)) edge++;
          if (edge) touching++;
        }
        const now = near(p, 0);
        for (let cy = now.y0; cy <= now.y1; cy++) for (let cx = now.x0; cx <= now.x1; cx++) if (iceAt(t.g, cx, cy)) inside++;
      }
    }
  }
  check(
    'the player\'s cells and the two round them never freeze, however they move between the press and a window up to twelve steps late',
    trials === 72 && close === 0 && inside === 0 && cells > 72 * 30 && touching > 36,
    `${trials} pulses, ${cells} cells frozen; ${close} cells in a margin, ${inside} steps with the player in ice; the cell just past the margin froze in ${touching}`,
  );
}

console.log('-- how frost goes');
{
  // A pulse left alone stands whole for twenty-five seconds, then thaws a ring at a time from its
  // edges inward, and is gone at twenty-eight; and it is said gone, where it was thrown.
  const lv = room();
  const t = play(lv, liquid(sea(lv), 3));
  // Pressed, and put out of the way before it lands, so the pulse is a whole disc of frost.
  Object.assign(t.g.player, { x: 60 * TILE, y: 20 * TILE, vx: 0, vy: 0 });
  t.tick({ freeze: true });
  Object.assign(t.g.player, { x: 20 * TILE, y: FLOOR * TILE - T.playerH });
  let born = null;
  let u = null;
  while (!u) {
    t.tick({});
    u = t.coil.pulses[0];
  }
  born = u.born;
  const f = u.f;
  const gone = new Float64Array(f.cells.length).fill(-1);
  const total = f.total;
  // The player is put out of the way, on the floor far off, so neither flame nor margin is near.
  Object.assign(t.g.player, { x: 20 * TILE, y: FLOOR * TILE - T.playerH });
  let thawed = null;
  for (let i = 0; i < 60 * 30 && thawed === null; i++) {
    const said = t.tick({});
    for (let k = 0; k < f.cells.length; k++) if (gone[k] < 0 && u.depth[k] && !f.cells[k]) gone[k] = t.g.time - born;
    const e = said.find((e) => e.type === 'thaw');
    if (e) thawed = { at: t.g.time - born, e };
  }
  const times = [...gone].filter((v, k) => u.depth[k]);
  const early = times.filter((v) => v < SAID.lasts - 1e-9).length;
  // A cell of depth d goes at 25 + 3d/D seconds, D the deepest, within a step.
  const off = [...gone].map((v, k) => (u.depth[k] ? Math.abs(v - (SAID.lasts + (SAID.thaws * u.depth[k]) / u.rings)) : 0));
  const order = [...gone.keys()].filter((k) => u.depth[k]).every((k) => [...gone.keys()].filter((j) => u.depth[j] && u.depth[j] < u.depth[k]).every((j) => gone[j] <= gone[k]));
  check(
    `frost stands whole ${SAID.lasts}s, then thaws from its edges inward and is gone at ${SAID.lasts + SAID.thaws}s`,
    early === 0 && Math.max(...off) <= dt + 1e-9 && order && thawed && Math.abs(thawed.at - SAID.lasts - SAID.thaws) <= dt + 1e-9 && u.rings >= 5,
    `${total} cells in ${u.rings} rings: the first went at ${f2(Math.min(...times))}s, the last at ${f2(Math.max(...times))}s; said gone at ${thawed ? f2(thawed.at) : 'never'}s`,
  );
  check('its going is said once, where it was thrown, and the mask holds none of it', thawed && Object.keys(thawed.e).sort().join() === 'id,type,x,y' && thawed.e.x === u.x && thawed.e.y === u.y && iceCount(t.g) === 0 && t.coil.pulses.length === 0 && t.coil.f.w === 0);
}
{
  // The flame melts frost as it melts ice: a second game holds the same cells in a field of the
  // helper's alone (a made-up kind, as ice made by src/parts/icefield.js is), and the same burn over
  // both melts the same cells at the same steps, says the same, and moves the player the same.
  const lv = room();
  const t = play(lv, liquid(sea(lv), 3));
  Object.assign(t.g.player, { x: 60 * TILE, y: 20 * TILE, vx: 0, vy: 0 });
  t.tick({ freeze: true });
  Object.assign(t.g.player, { x: 20 * TILE, y: FLOOR * TILE - T.playerH });
  while (!t.coil.pulses.length) t.tick({});
  // Once it is no longer newly made, and hard (FROST.fresh, below).
  while (t.g.time - t.coil.pulses[0].born < FROST.fresh - 1e-9) t.tick({});
  const f = t.coil.pulses[0].f;
  const copy = f.cells.slice();
  const helper = {
    events: { melt: '{x, y} the made-up ice is melting under the flame' },
    create: (def, level) => ({ ...def, f: iceField({ x: f.x, y: f.y, w: f.w, h: f.h }, (cx, cy) => copy[(cy - f.y) * f.w + (cx - f.x)] !== 0, level.base) }),
    field: (p) => p.f,
    step(p, ctx) {
      const said = thaw(p.f, ctx.player, ctx.dt);
      if (said) ctx.emit({ type: 'melt', x: said.x, y: said.y, id: p.id });
    },
  };
  const other = play({ ...lv, assumes: [], parts: [{ kind: 'helper', id: 'coil' }] }, null, { ...kinds, helper });
  // Both start from the player standing on top of the frost, in the middle.
  const top = (() => {
    const i = Math.floor(f.w / 2);
    let j = 0;
    while (j < f.h && !f.cells[j * f.w + i]) j++;
    return { x: (f.x + i) * CELL - T.playerW / 2, y: (f.y + j) * CELL - T.playerH };
  })();
  for (const s of [t, other]) Object.assign(s.g.player, top, { vx: 0, vy: 0, fuel: 1 });
  let differ = -1;
  let melts = 0;
  for (let i = 0; i < 600 && differ < 0; i++) {
    // A tapped hover. Since letting go cuts the climb (src/game.js) each tap hops lower, and over
    // the ten seconds the melt is said 7 times where it was 13, with nearly as much melted (72
    // cells where it was 80): the floor on how often it is said is set under that.
    const input = { jet: i % 20 < 8, right: i % 200 > 170 };
    const a = t.tick(input).filter((e) => e.type === 'melt');
    const b = other.tick(input).filter((e) => e.type === 'melt');
    melts += a.length;
    const same = JSON.stringify(a.map(({ x, y }) => [x, y])) === JSON.stringify(b.map(({ x, y }) => [x, y]));
    if (!same || t.g.mask.some((v, k) => v !== other.g.mask[k]) || t.g.player.y !== other.g.player.y || t.g.player.x !== other.g.player.x) differ = i;
  }
  const melted = f.total - f.left;
  check('the flame melts frost step for step as it melts ice of the same helper, and says so as ice does', differ < 0 && melted > 30 && melts > 5, differ < 0 ? `${melted} cells melted alike over ten seconds, melt said ${melts} times` : `they part at step ${differ}`);
}
{
  // Frost newly made is hard: for its first FROST.fresh seconds the flame does not heat it, so a
  // pulse thrown from a hover, the jet lit over the water, stands. Each run here is a game of the
  // room with water from row `sea` down, the player held six pixels over it every step, and a
  // press in the first; `fresh` is put in FROST for the run, 0 being the tool as it was before.
  const S = 30 * TILE;
  const wet = (lv) => (cx, cy) => (cy * CELL >= S && !lv.base[cy * GW + cx] ? T.rest : 0);
  const at = { x: 60 * TILE, y: S - 6 - T.playerH };
  const aside = { x: 20 * TILE, y: FLOOR * TILE - T.playerH };
  // `plan(i, age)` says, for step i and the pulse's age then (null before it forms), where the
  // player is held and whether the jet is lit. Gives back the game, the step each cell of the first
  // pulse melted at counted from the step it formed, the mask and the events of every step.
  const hovered = (fresh, plan, steps) => {
    const was = FROST.fresh;
    FROST.fresh = fresh;
    try {
      const lv = room();
      const t = play(lv, liquid(wet(lv), 3));
      let u = null;
      let born = -1;
      let gone = null;
      const masks = [];
      const said = [];
      const lefts = [];
      for (let i = 0; i < steps; i++) {
        const age = u ? t.g.time - u.born : null;
        const { where, jet } = plan(i, age);
        Object.assign(t.g.player, where, { vx: 0, vy: 0, fuel: 1 });
        const e = t.tick({ jet, freeze: i === 0 });
        said.push(JSON.stringify(e));
        if (!u && t.coil.pulses.length) {
          u = t.coil.pulses[0];
          born = i;
          gone = new Int32Array(u.f.cells.length).fill(-1);
        }
        if (u) {
          for (let k = 0; k < gone.length; k++) if (gone[k] < 0 && u.depth[k] && !u.f.cells[k]) gone[k] = i - born;
          lefts.push({ age: t.g.time - u.born, left: u.f.left, total: u.f.total });
        }
        masks.push(t.g.mask.join());
      }
      return { t, u, gone, masks, said, lefts };
    } finally {
      FROST.fresh = was;
    }
  };
  const lit = () => ({ where: at, jet: true });
  const grace = Math.round(FROST.fresh / dt);
  const now = hovered(FROST.fresh, lit, 360);
  const before = hovered(0, lit, 360 - grace);
  const early = now.lefts.filter((l) => l.age < FROST.fresh - 1e-9);
  const broke = early.filter((l) => l.left !== l.total).length;
  const meltedThen = before.lefts.filter((l) => l.age < FROST.fresh - 1e-9).at(-1);
  // Every cell melts `grace` steps later than it did, and no other way: the same cells, in the
  // same order, at the same steps apart.
  const shifted = [...now.gone].every((s, k) => (before.gone[k] < 0 ? s < 0 : s === before.gone[k] + grace));
  const melted = [...before.gone].filter((s) => s >= 0).length;
  check(
    `a pulse thrown from a hover, the jet lit over it, stands whole for its first ${FROST.fresh}s`,
    now.u && early.length >= grace - 1 && broke === 0 && meltedThen.left < meltedThen.total,
    `${now.u?.f.total} cells, whole for ${early.length - broke} of its first ${early.length} steps; as it was, ${meltedThen.total - meltedThen.left} of them had melted by then`,
  );
  check(
    'and then the flame melts it as it did, cell for cell, only that much later',
    shifted && melted >= 10 && now.u.f.total === before.u.f.total,
    `${melted} cells melted in ${f2((360 - grace) * dt)}s, each ${grace} steps later than it did${shifted ? '' : ': they differ'}`,
  );

  // A pulse thrown with no flame is what it was through the whole of its life: left, burnt over
  // two seconds on for three, and left to thaw, step for step and cell for cell.
  const life = (i, age) => (age === null || age < 2 ? { where: at, jet: false } : age < 5 ? { where: at, jet: true } : { where: aside, jet: false });
  const steps = Math.ceil((FROST.lasts + FROST.thaws + 1) / dt);
  const a = hovered(FROST.fresh, life, steps);
  const b = hovered(0, life, steps);
  const parts = a.masks.findIndex((m, i) => m !== b.masks[i] || a.said[i] !== b.said[i]);
  const burnt = [...b.gone].filter((s) => s >= 0 && s * dt < 5.5).length;
  check(
    'a pulse thrown with no flame is what it was, cell for cell and step for step, through its whole life',
    parts < 0 && a.u && burnt >= 10 && a.t.coil.pulses.length === 0,
    parts < 0 ? `${a.u.f.total} cells over ${f2(steps * dt)}s, ${burnt} of them burnt off from two seconds on, the rest thawed` : `they part at step ${parts}`,
  );

  // The level's own ice takes heat from its first step, as it did: a slab of it with the player
  // hovering over it from the start.
  const lv = room({ assumes: [], parts: [{ kind: 'ice', id: 'slab', x: 58, y: 30, w: 6, h: 2 }] });
  const g = play(lv);
  // The parts are stepped before the player, so the flame is lit here as the step before left it.
  Object.assign(g.g.player, { x: 60 * TILE, y: 30 * TILE - 4 - T.playerH, vx: 0, vy: 0, fuel: 1, thrusting: true });
  g.tick({ jet: true });
  const slab = g.g.byId.slab.f;
  const warm = slab.heat.reduce((n, h) => n + (h > 0 ? 1 : 0), 0);
  check('the level\'s own ice takes heat from the first step the flame is on it', slab.fresh === 0 && warm > 0, `${warm} cells warm after one step`);
  const shape = (f) => Object.keys(f).join();
  check('and a field of frost has the one shape a field of ice has', shape(now.u.f) === shape(slab) && shape(now.u.f) === shape(iceField({ x: 0, y: 0, w: 1, h: 1 })));

  // A game kept and put back while its frost is still hard is the same game: kept a third of a
  // second after the pulse formed, played on two seconds, put back and played on again.
  const klv = room();
  const k = play(klv, liquid(wet(klv), 3));
  const on = () => {
    Object.assign(k.g.player, at, { vx: 0, vy: 0, fuel: 1 });
    return k.tick({ jet: true });
  };
  Object.assign(k.g.player, at, { vx: 0, vy: 0, fuel: 1 });
  k.tick({ jet: true, freeze: true });
  for (let i = 0; i < 60 && !k.coil.pulses.length; i++) on();
  while (k.coil.pulses.length && k.g.time - k.coil.pulses[0].born < FROST.fresh / 2 - 1e-9) on();
  const s = snapshot(k.g);
  const onFor = (n) => {
    const out = [];
    for (let i = 0; i < n; i++) out.push(JSON.stringify(on()) + k.g.mask.join() + k.coil.pulses.map((u) => u.f.left).join());
    return out;
  };
  const first = onFor(120);
  const lost = k.coil.pulses[0]?.f.total - k.coil.pulses[0]?.f.left;
  restore(k.g, s);
  const again = onFor(120);
  const differs = again.findIndex((v, i) => v !== first[i]);
  check('a game kept while its frost is hard and put back is the same game', k.coil.pulses.length && differs < 0 && lost > 0, differs < 0 ? `the same over two seconds, ${lost} cells melting in them once the frost was no longer hard` : `they part at step ${differs}`);
}
{
  // The bridge. A made-up pool from row S down, the player held six pixels over it, and the hole a
  // lit jet blows in it: no water within five pixels of the middle of the player. What should
  // freeze is worked out here from the rule as the file's header says it: water in the pulse, clear
  // of the player and not rock; and, the jet or the burn lit at the press, the air in the flame's
  // reach in a row with frozen water to its left and to its right in that row.
  const S = 30 * TILE;
  const at = { x: 60 * TILE, y: S - 6 - T.playerH };
  const mid = at.x + T.playerW / 2;
  const feet = at.y + T.playerH;
  const hole = (cx) => Math.abs((cx + 0.5) * CELL - mid) < 5;
  const pool = (lv, { left = true, right = true, gap = true } = {}) => (cx, cy) => {
    if (cy * CELL < S || lv.base[cy * GW + cx]) return 0;
    if (gap && hole(cx)) return 0;
    const side = (cx + 0.5) * CELL < mid ? left : right;
    return side || hole(cx) ? T.rest : 0;
  };
  // `gap` is how long the flame has been let go of before the press, in steps.
  const pressOver = (density, lit, gap = 0) => {
    const lv = room();
    const lq = liquid(density(lv), 3);
    const t = play(lv, lq);
    const hold = () => Object.assign(t.g.player, at, { vx: 0, vy: 0, fuel: 1 });
    let input = lit === 'jet' ? { jet: true } : lit === 'burn' ? { down: true } : {};
    for (let i = 0; i < 5; i++) hold() && t.tick(input);
    if (gap) input = {};
    for (let i = 0; i < gap; i++) hold() && t.tick(input);
    hold();
    const said = [...t.tick({ ...input, freeze: true })];
    for (let i = 0; i < 40 && !said.some((e) => e.type === 'freeze' || e.type === 'noCharge'); i++) {
      hold();
      said.push(...t.tick(input));
    }
    return { t, lv, lq, density: density(lv), said, u: t.coil.pulses[0] ?? null };
  };
  // What the rule says, cell by cell, over the pulse's box, and what the mask holds there.
  const want = (r, lit) => {
    const box = near(at);
    const r2 = (SAID.across / 2) ** 2;
    const free = (cx, cy) => ((cx + 0.5) * CELL - mid) ** 2 + ((cy + 0.5) * CELL - feet) ** 2 < r2 && !inBox(box, cx, cy) && !(r.lv.base[cy * GW + cx] & SOLID_WATER);
    const water = (cx, cy) => free(cx, cy) && r.density(cx, cy) >= T.rest * SAID.water;
    const cx0 = Math.floor((mid - 14) / CELL);
    const cy0 = Math.floor((feet - 14) / CELL);
    const out = { water: 0, bridge: 0, wrong: [], got: 0 };
    for (let cy = cy0; cy < cy0 + 15; cy++)
      for (let cx = cx0; cx < cx0 + 15; cx++) {
        const dy = (cy + 0.5) * CELL - feet;
        const reach = Math.abs((cx + 0.5) * CELL - mid) < (lit === 'jet' ? HEAT.side : HEAT.wide) && dy > -HEAT.above && dy < HEAT.below;
        let both = false;
        if (lit && reach && free(cx, cy) && !water(cx, cy)) {
          let l = false;
          let rr = false;
          for (let k = cx0; k < cx0 + 15; k++) if (water(k, cy)) k < cx ? (l = true) : k > cx && (rr = true);
          both = l && rr;
        }
        const w = water(cx, cy);
        if (w) out.water++;
        if (both) out.bridge++;
        const got = iceAt(r.t.g, cx, cy);
        if (got) out.got++;
        if (got !== (w || both)) out.wrong.push(`${cx},${cy} ${got ? 'froze' : 'did not'}${both ? ' (bridge)' : w ? ' (water)' : ''}`);
      }
    return out;
  };
  const jet = pressOver(pool, 'jet');
  const a = want(jet, 'jet');
  check(
    'pressed over a lit jet, the hole it has blown in the water is bridged, and nothing else freezes that is not water',
    jet.u && a.wrong.length === 0 && a.bridge >= 6 && jet.u.dry === a.bridge && jet.u.f.total === a.water + a.bridge,
    a.wrong.slice(0, 4).join('; ') || `${a.water} cells of water and ${a.bridge} of the bridge; the pulse says ${jet.u?.dry} of its ${jet.u?.f.total} held no water`,
  );
  const burn = pressOver(pool, 'burn');
  const b = want(burn, 'burn');
  check('and over the down burn the same, in its wider reach', burn.u && b.wrong.length === 0 && b.bridge >= 6 && burn.u.dry === b.bridge, b.wrong.slice(0, 4).join('; ') || `${b.water} and ${b.bridge}`);
  // A flame let go of just before the press still counts, for FROST.lit seconds, and no longer. The
  // parts are stepped before the player, so a jet let go of is seen lit for one step more.
  const lately = Math.round(FROST.lit / dt) - 1;
  const just = pressOver(pool, 'jet', lately);
  const late = pressOver(pool, 'jet', lately + 2);
  const e = want(just, 'jet');
  const l = want(late, null);
  check(
    `a press ${f2(lately * dt)}s after the jet was let go is bridged as if it were lit, and one ${f2((lately + 2) * dt)}s after is not`,
    just.u && e.wrong.length === 0 && just.u.dry === jet.u.dry && late.u && l.wrong.length === 0 && late.u.dry === 0,
    (e.wrong[0] ?? l.wrong[0]) || `${just.u?.dry} cells of the bridge, then ${late.u?.dry}`,
  );
  const one = pressOver((lv) => pool(lv, { right: false }), 'jet');
  const c = want(one, null);
  check('water on one side of the hole only, it is not bridged', one.u && c.wrong.length === 0 && one.u.dry === 0 && c.water > 5, c.wrong.slice(0, 4).join('; ') || `${c.water} cells of water froze, none of the air`);
  const off = pressOver(pool, null);
  const d = want(off, null);
  check('with no flame lit there is no bridge: the same cells as before, water alone', off.u && d.wrong.length === 0 && off.u.dry === 0 && off.u.f.total === d.water, d.wrong.slice(0, 4).join('; ') || `${d.water} cells`);
  const dry = pressOver(() => () => 0, 'jet');
  check('over a dry floor, the jet lit, a press freezes nothing', !dry.u && dry.said.some((e) => e.type === 'freeze' && e.cells === 0) && iceCount(dry.t.g) === 0, `${iceCount(dry.t.g)} cells`);

  // The bridge thaws to nothing: none of it held water, and the pulse's own count says so; once it
  // has all gone no ice is left, and the cells that held water are the water there was.
  const tj = jet.t;
  const u = jet.u;
  const held = u.f.total - u.dry;
  Object.assign(tj.g.player, { x: 20 * TILE, y: FLOOR * TILE - T.playerH, vx: 0, vy: 0 });
  for (let i = 0; i < (FROST.lasts + FROST.thaws + 1) / dt && tj.coil.pulses.length; i++) tj.tick({});
  check('the bridge holds no water and thaws to none: what the pulse held is the water it froze', held === a.water && tj.coil.pulses.length === 0 && iceCount(tj.g) === 0, `${held} cells held water of ${u.f.total}, ${u.dry} the bridge; ${iceCount(tj.g)} cells of ice left`);

  // A game kept between the press and the pulse, the jet lit, and put back, makes the same bridge
  // and plays on the same: the liquid starts afresh both times.
  {
    const lv = room();
    const lq = liquid(pool(lv), 3);
    const t = play(lv, lq);
    const step1 = (jet, freeze = false) => {
      Object.assign(t.g.player, at, { vx: 0, vy: 0, fuel: 1 });
      return t.tick({ jet, freeze });
    };
    // The jet lit, then let go of a tenth of a second, and kept; a tenth more and the press.
    for (let i = 0; i < 5; i++) step1(true);
    for (let i = 0; i < 6; i++) step1(false);
    const s = snapshot(t.g);
    const on = () => {
      lq.reset();
      const out = [];
      for (let i = 0; i < 96; i++) out.push(JSON.stringify(step1(false, i === 6)) + t.g.mask.join() + t.coil.pulses.map((u) => `${u.f.left}/${u.dry}`).join());
      return { out, dry: t.coil.pulses[0]?.dry ?? 0 };
    };
    const first = on();
    restore(t.g, s);
    const again = on();
    const parts = again.out.findIndex((v, i) => v !== first.out[i]);
    check('a game kept just after the jet was let go, and put back, makes the same bridge at the press and is the same game', first.dry > 0 && parts < 0, parts < 0 ? `a bridge of ${first.dry} cells both times, the same over a second and a half` : `they part at step ${parts}`);
  }
}
{
  // At the bound the oldest pulse gives way to the newest, all of it at once, and says so.
  const lv = room();
  const t = play(lv, liquid(sea(lv), 2));
  const said = [];
  for (let i = 0; i <= FROST.most; i++) {
    t.coil.spent.length = 0;
    Object.assign(t.g.player, { x: (20 + 25 * i) * TILE, y: 20 * TILE, vx: 0, vy: 0 });
    press(t);
    for (let k = 0; k < 10; k++) said.push(...t.tick({}));
  }
  const thaws = said.filter((e) => e.type === 'thaw');
  const first = 20 * TILE + T.playerW / 2;
  check(
    `no more than ${FROST.most} pulses stand at once: the oldest gives way, all of it, and is said gone`,
    t.coil.pulses.length === FROST.most && thaws.length === 1 && thaws[0].x === first && !t.coil.pulses.some((u) => u.x === first) && said.filter((e) => e.type === 'freeze').length === FROST.most + 1,
    `${t.coil.pulses.length} standing, ${thaws.length} gone`,
  );
  // The mask is restamped only when frost changes: once as each forms, and once for each ring of
  // its thaw, and never twice in a step.
  const lv2 = room();
  const s = play(lv2, liquid(sea(lv2), 2));
  let stamps = 0;
  let twice = 0;
  let was = s.coil.f.stamp;
  for (let i = 0; i < 3; i++) {
    Object.assign(s.g.player, { x: (30 + 30 * i) * TILE, y: 20 * TILE, vx: 0, vy: 0 });
    press(s);
    run(s, 5);
  }
  Object.assign(s.g.player, { x: 10 * TILE, y: FLOOR * TILE - T.playerH });
  const rings = () => s.coil.pulses.reduce((n, u) => n + u.rings, 0);
  const want = 3 + rings();
  stamps = s.coil.f.stamp - was;
  was = s.coil.f.stamp;
  for (let i = 0; i < 60 * 30; i++) {
    s.tick({});
    const d = s.coil.f.stamp - was;
    if (d > 1) twice++;
    stamps += d;
    was = s.coil.f.stamp;
  }
  check('the mask is restamped once as a pulse forms and once a ring as it thaws, and no more', stamps <= want && stamps >= want - 3 && twice === 0 && s.coil.pulses.length === 0, `${stamps} restamps for 3 pulses of ${want - 3} rings`);
}

console.log('-- what weighs water weighs the ice in it');
{
  // Each rule that weighs or measures water, alone in a room with its box filled with frost (put
  // by the tool's proof, as tools/reach.mjs works it) and every sensor reading nothing: it reads
  // the ice as resting water. The sprout does not drink it and the wheel is not turned by it.
  const pxBox = ([x0, y0, x1, y1]) => ({ x: x0 * CELL, y: y0 * CELL, w: (x1 - x0) * CELL, h: (y1 - y0) * CELL });
  const one = (def, read) => {
    const probe = KINDS[def.kind].probes(KINDS[def.kind].create ? KINDS[def.kind].create(def, room()) : def)[0];
    const lv = room();
    lv.parts = [{ kind: 'frost', id: 'coil', proof: [pxBox(probe)] }, def];
    const t = play(lv);
    KINDS.frost.work(t.coil);
    const cells = (probe[2] - probe[0]) * (probe[3] - probe[1]);
    run(t, 120);
    const ice = t.g.parts[1] && (() => {
      let n = 0;
      for (let cy = probe[1]; cy < probe[3]; cy++) for (let cx = probe[0]; cx < probe[2]; cx++) if (iceAt(t.g, cx, cy)) n++;
      return n;
    })();
    return { got: read(t.g.byId[def.id]), ice, cells };
  };
  const bucket = one({ kind: 'bucket', id: 'b', x: 40, y: 20, w: 4, h: 4, drop: 16 }, (b) => b.fill);
  const pit = one({ kind: 'pit', id: 'p', x: 40, y: 20, w: 4, h: 3 }, (p) => p.out);
  const well = one({ kind: 'well', id: 'w', x: 40, y: 20, w: 10, h: 6 }, (w) => w.out);
  const raft = one({ kind: 'raft', id: 'r', x: 40 * TILE, y: 30 * TILE, w: 24, h: 4, travel: 40, vessel: { x: 40, y: 22, w: 3, h: 8 } }, (r) => r.fill);
  const tipper = one({ kind: 'tipper', id: 't', x: 40, y: 30, w: 4, h: 5, side: 1 }, (t) => t.fill);
  const sprout = one({ kind: 'sprout', id: 's', x: 41 * TILE, y: FLOOR * TILE - T.sproutH / 2 }, (s) => s.water);
  const wheel = one({ kind: 'wheel', id: 'h', cx: 40 * TILE, cy: 30 * TILE, r: 20, zone: { x: 40, y: 26, w: 4, h: 6 } }, (w) => w.progress);
  const want = {
    bucket: Math.min(1, (bucket.ice * T.rest) / T.bucketNeed),
    pit: Math.min(1, (pit.ice * T.rest) / (pit.cells * T.rest)),
    well: Math.max(0, Math.min(1, (well.ice * T.rest - T.wellEmpty) / (T.wellFull - T.wellEmpty))),
    tipper: Math.min(1, (tipper.ice * T.rest) / KINDS.tipper.create({ kind: 'tipper', x: 40, y: 30, w: 4, h: 5, side: 1 }).need),
  };
  const close = (a, b) => Math.abs(a - b) < 1e-9;
  check(
    'the bucket, the pit, the well and the tipper weigh each cell of ice in their boxes as a resting cell of water',
    [bucket, pit, well, tipper].every((r) => r.ice === r.cells) && close(bucket.got, want.bucket) && close(pit.got, 1) && close(well.got, want.well) && close(tipper.got, want.tipper) && bucket.got > 0.1 && well.got > 0.1 && tipper.got > 0.1,
    `bucket ${f2(bucket.got)}, pit ${f2(pit.got)}, well ${f2(well.got)}, tipper ${f2(tipper.got)} from ice alone`,
  );
  const floats = (raft.ice * T.rest - T.raftEmpty) / (T.raftFull - T.raftEmpty);
  check('the raft floats on the ice in its shaft as on the water it was', raft.ice === raft.cells && Math.abs(raft.got - floats) < 0.01 && raft.got > 0.2, `filled ${f2(raft.got)} on ${raft.ice} cells of ice, for ${f2(floats)}`);
  check('the sprout does not drink ice, and the wheel is not turned by it', sprout.got === 0 && wheel.got === 0 && sprout.ice > 0 && wheel.ice > 0);
}

console.log('-- the level');
{
  const refused = (lv) => {
    try {
      createGame(lv, kinds);
      return '';
    } catch (e) {
      return e.message;
    }
  };
  const bare = room({ id: 'bare', parts: [] });
  const assumes = refused(bare);
  const offers = refused(room({ id: 'offers', assumes: [], parts: [{ kind: 'upgrade', id: 'gift', gift: 'frost', x: 40 * TILE, y: FLOOR * TILE - 14 }] }));
  const two = refused(room({ id: 'two', parts: [{ kind: 'frost', id: 'a' }, { kind: 'frost', id: 'b' }] }));
  const fine = refused(room({ id: 'fine', parts: [{ kind: 'upgrade', id: 'gift', gift: 'frost', x: 40 * TILE, y: FLOOR * TILE - 14 }, { kind: 'frost', id: 'coil' }], assumes: [] }));
  const other = refused(room({ id: 'other', assumes: ['magnet'], parts: [{ kind: 'gem', id: 'frosty', x: 40 * TILE, y: 30 * TILE }] }));
  const loose = refused({ ...bare, stages: undefined, id: 'loose' });
  check('a level with the coil assumed and no frost part is refused by name', assumes.includes('"bare"') && assumes.includes('frost'), assumes);
  check('and one with the coil on a plinth and none, and one with two', offers.includes('"offers"') && two.includes('"two"') && two.includes('"a"') && two.includes('"b"'), `${offers} / ${two}`);
  check('one with the coil and a frost part, or with neither, is made', fine === '' && other === '', fine || other);
  check('and a room a check makes up, with no stages, is held to it as a level of the game is', loose.includes('"loose"') && loose.includes('frost'), loose);
  const list = listEvents(kinds);
  const has = (name, fields) => list.some((e) => e.name === name && e.fields.join() === fields && e.from.includes('frost'));
  check('its events are in the list the sound is held to', has('freeze', 'x,y,cells') && has('thaw', 'x,y') && has('noCharge', 'x,y') && has('melt', 'x,y'));
  const scene = { id: scenes.id, ...scenes.build() };
  const g = createGame(scene, kinds);
  check('the made-up scenes of the liquid check are made, holding the coil', g.kit.has('frost') && g.byId.coil && g.byId.gate && g.byId.leak);
}
{
  // How a level's builder stages frost for tools/reach.mjs: a proof in the frost part's entry, a
  // pillar where the player would freeze one, worked in a stage. A ledge too high for one tank is
  // reached from the pillar, and not without it; and nowhere is the player stuck either way.
  const lv = room({ start: { x: 30 * TILE, y: FLOOR * TILE - T.playerH } }, (fill) => {
    fill(2, 4, W - 3, 21, ROCK);
    fill(2, 4, 30, 21, EMPTY);
    fill(2, 22, 25, 22, ROCK);
  });
  const pillar = { x: 28 * TILE, y: 31 * TILE, w: 6, h: 12 };
  lv.parts = [{ kind: 'frost', id: 'coil', proof: [pillar] }, { kind: 'gem', id: 'gem', x: 10 * TILE, y: 22 * TILE - 6 }, { kind: 'exit', id: 'exit', x: 70 * TILE, y: (FLOOR - 4) * TILE, w: 16, h: 32 }];
  const without = explore(lv, { worked: [], reach: ['exit'], not: ['gem'] }, kinds);
  const worked = explore(lv, { worked: ['coil'], reach: ['gem', 'exit'], not: [] }, kinds);
  check('a frozen pillar staged in a proof lets reach find the ledge, which it cannot without', met('gem', worked) && !met('gem', without) && met('exit', without), `${worked.rests} resting places with the pillar, ${without.rests} without`);
  check('and nowhere is the player stuck with it or without it', !worked.stuck.length && !without.stuck.length && !worked.unsettled && !without.unsettled, `${worked.stuck.length} and ${without.stuck.length} stuck`);
}

console.log('-- the picture');
{
  // Drawn onto a context that keeps every call: rectangles only, at whole pixels, in the palette's
  // colours (or one of them with some let through), and never writing the game.
  const PICTURES = await import('../../src/pictures/index.js');
  const pic = PICTURES.frost;
  const palette = new Set(Object.values(C).map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)).join(',')));
  const inPalette = (s) => {
    const m = /^rgba\((\d+),(\d+),(\d+),(0?\.\d+|1)\)$/.exec(s);
    return m ? palette.has(`${m[1]},${m[2]},${m[3]}`) : /^#[0-9a-f]{6}$/i.test(s) && palette.has([1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)).join(','));
  };
  const record = () => {
    const log = [];
    let style = '';
    const ctx = new Proxy({}, { get: (_, k) => (k === 'fillRect' ? (x, y, w, h) => log.push([x, y, w, h, style]) : k === 'fillStyle' ? style : () => log.push(['refused', k])), set: (_, k, v) => (k === 'fillStyle' ? ((style = v), true) : (log.push(['refused', k]), true)) });
    return { ctx, log };
  };
  const lv = room();
  const t = play(lv, liquid(sea(lv), 3));
  const view = { x: 0, y: 0, w: 1440, h: 512, clock: 1 };
  const shots = [];
  const sprite = (r) => (r ? r.icon.join('/') : null);
  const shot = (name) => {
    const before = JSON.stringify(t.coil, (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));
    const r = record();
    pic.front(r.ctx, t.coil, t.g, view);
    const lights = [];
    pic.lights(t.coil, t.g, (x, y, l, s = 1) => lights.push([x, y, l.radius, l.strength * s]));
    const readout = pic.readout(t.coil, t.g);
    const after = JSON.stringify(t.coil, (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));
    shots.push({ name, log: r.log, lights, readout, wrote: before !== after, tones: new Set(r.log.map((l) => l[4])) });
  };
  shot('three');
  Object.assign(t.g.player, { x: 60 * TILE, y: 20 * TILE, vx: 0, vy: 0 });
  t.tick({ freeze: true });
  while (!t.coil.pulses.length) t.tick({});
  shot('pulse');
  Object.assign(t.g.player, { x: 20 * TILE, y: FLOOR * TILE - T.playerH });
  run(t, 60);
  shot('frozen');
  for (let i = 0; i < 2; i++) {
    Object.assign(t.g.player, { x: (90 + 30 * i) * TILE, y: 20 * TILE, vx: 0, vy: 0 });
    press(t);
    run(t, 5);
  }
  Object.assign(t.g.player, { x: 20 * TILE, y: FLOOR * TILE - T.playerH });
  shot('none');
  Object.assign(t.g.player, { x: 20 * TILE, y: FLOOR * TILE - T.playerH });
  t.tick({ freeze: true });
  t.tick({});
  shot('denied');
  while (t.g.time - t.coil.pulses[0].born < SAID.lasts - 1) t.tick({});
  shot('near its thaw');
  while (t.g.time - t.coil.pulses[0].born < SAID.lasts + 1.5) t.tick({});
  shot('thawing');
  const bad = shots.flatMap((s) => s.log.filter((r) => r[0] === 'refused' || !r.slice(0, 4).every(Number.isInteger) || !inPalette(r[4])).map((r) => `${s.name}: ${r.join(' ')}`));
  check('the picture is rectangles at whole pixels in the palette, and never writes the game', bad.length === 0 && shots.every((s) => !s.wrote), bad.slice(0, 3).join('; ') || shots.map((s) => `${s.name} ${s.log.length}`).join(', '));
  const by = Object.fromEntries(shots.map((s) => [s.name, s]));
  check('the pulse is drawn as a ring and lit with a cold flash, and frost is lit as long as it stands', by.pulse.lights.some((l) => l[2] === pic.knobs.lights.frostPulse.radius) && by.frozen.lights.length === 1 && by.three.lights.length === 0 && by.pulse.log.length > by.frozen.log.length - 10);
  const differ = (a, b) => [...a.tones].some((c) => !b.tones.has(c)) || [...b.tones].some((c) => !a.tones.has(c));
  check('its age shows: near its thaw it crazes, and thawing it is wet', differ(by.frozen, by['near its thaw']) && differ(by['near its thaw'], by.thawing), `${by.frozen.tones.size}, ${by['near its thaw'].tones.size} and ${by.thawing.tones.size} tones`);
  const marks = ['three', 'frozen', 'none', 'denied'].map((n) => sprite(by[n].readout));
  check('the readouts show the charges as marks: three, two, none, and red when a press comes to nothing', new Set(marks).size === 4 && marks.every(Boolean) && by.denied.readout.icon.join('').includes('R') && !by.none.readout.icon.join('').includes('R'), marks.map((m) => m.length).join(', '));
  const bare = play(room({ assumes: [] }));
  check('and nothing while the coil is not held', pic.readout(bare.coil, bare.g) === null);
}

console.log(failed ? `\n${failed} failed` : '\nthe freeze tool holds');
process.exit(failed ? 1 : 0);
