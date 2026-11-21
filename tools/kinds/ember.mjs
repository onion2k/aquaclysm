// The ember's own check, in Node: the gift (src/parts/upgrade.js) that makes the flame melt what is beside
// the player and over their head, read by the ice through `ctx.kit` (`thaw` in src/parts/icefield.js).
// A made-up corridor two tiles tall, roofed with rock, with plugs of ice in it, stepped with no liquid.
//
//   node tools/kinds/ember.mjs
//
// It holds that: with the ember a plug across the corridor beside the player melts, the whole of it, in
// about HEAT.ember.takes, and without it it stands, with the jet and with the down burn; that ice over their
// head melts with it, a tile over the head and no more, and the rock over their head keeps the flame off
// what is over that; that the ember changes no number of the pack and no flight; that ice the flame has
// not touched stands with the ember held; that it is kept in a snapshot and put back, and a restart has
// not got it; that picking it up from its plinth gives it; and that the game with the ember not held is step
// for step what it was (the ice's own check, tools/kinds/ice.mjs, holds the cone itself).
import '../steady.mjs';
import { TILE, CELL, CPT, sheet, maskOf, ROCK, EMPTY, W, H } from '../../src/level.js';
import { createGame, step, snapshot, restore, PROBES, PACK } from '../../src/game.js';
import { HEAT, iceAt } from '../../src/parts/icefield.js';
import { GIFTS } from '../../src/parts/upgrade.js';
import { PLINTH_FOOT } from '../../src/pictures/upgrade.js';
import { T } from '../../src/tuning.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const dt = T.step;
const f2 = (v) => v.toFixed(2);
const FLOOR = 56 * TILE;

// A corridor: rows 54 and 55, a floor at row 56, a roof of rock from row 53 up, and a plug of ice three tiles
// by two at tiles 14 to 16. `more` lays the rest.
function corridor(parts = [], more = () => {}, extra = {}) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, H - 1, ROCK);
  fill(3, 40, 60, 55, EMPTY);
  fill(3, 40, 60, 53, ROCK);
  more(fill);
  return { id: 'ember', tiles, base: maskOf(tiles), start: { x: 8 * TILE, y: FLOOR - T.playerH }, parts, ...extra };
}
const plug = { kind: 'ice', id: 'plug', x: 14, y: 54, w: 3, h: 2, ember: true };
// The player is put where they stand, a hand's breadth off the plug, as if they could hold the burn there.
const AT = { x: 14 * TILE - 3 - T.playerW, y: FLOOR - T.playerH };

function play(level, { held = [], input = { jet: true }, seconds = 3, at = AT, pin = true } = {}) {
  const g = createGame({ ...level, assumes: held });
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const f = g.byId.plug?.f;
  let gone = null;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    if (pin) Object.assign(g.player, at, { vx: 0, vy: 0, fuel: 1 });
    step(g, input, sensors, seen, dt);
    if (f && gone === null && f.left === 0) gone = g.time;
  }
  return { g, f, gone };
}

console.log('-- the gift');
{
  check('the ember is a gift, with no number of the pack to change', Object.hasOwn(GIFTS, 'ember') && Object.keys(GIFTS.ember).length === 0);
  const script = [[40, {}], [70, { jet: true, right: true }], [60, { left: true }], [90, { jet: true }], [80, { down: true }]];
  const trace = (held) => {
    const g = createGame(corridor([], () => {}, { assumes: held }));
    const sensors = new Float32Array(PROBES * 4);
    const seen = new Float32Array(PROBES * 4);
    const out = [];
    for (const [n, input] of script) for (let i = 0; i < n; i++) {
      step(g, input, sensors, seen, dt);
      out.push(`${g.player.x.toFixed(6)},${g.player.y.toFixed(6)},${g.player.fuel.toFixed(6)}`);
    }
    return { out: out.join(';'), pack: JSON.stringify(g.pack) };
  };
  const a = trace([]);
  const b = trace(['ember']);
  check('held, the ember changes nothing about the flight, the pack or the fuel', a.out === b.out && a.pack === b.pack && a.pack === JSON.stringify(PACK));
}

console.log('-- a plug across a roofed corridor, the ember held and not');
{
  const level = corridor([plug]);
  const total = 3 * 2 * CPT * CPT;
  // What the heat reaches from where the player is pinned: the cells whose middles are less than HEAT.ember.side from theirs.
  const mid = AT.x + T.playerW / 2;
  const reach = [];
  for (let cx = 14 * CPT; cx < 17 * CPT; cx++) if (Math.abs((cx + 0.5) * CELL - mid) < HEAT.ember.side) reach.push(cx);
  const near = reach.length * 2 * CPT;
  const without = play(level, { held: [] });
  const withIt = play(level, { held: ['ember'] });
  check('without the ember the plug stands, whole, after three seconds of the jet beside it', without.f.total === total && without.f.left === total, `${without.f.left} of ${total} cells`);
  check('with it, the cells in reach beside the player melt, the corridor high, and no more', withIt.f.left === total - near && near > 0 && withIt.gone === null, `${withIt.f.left} of ${total} left, ${near} in reach (${reach.length} columns of cells)`);
  const slow = play(level, { held: ['ember'], seconds: 0.3 });
  check('and not in three tenths of a second', slow.f.left === total, `${slow.f.left} of ${total} cells left`);
  const quick = play(level, { held: ['ember'], seconds: HEAT.ember.takes + 3 * dt + HEAT.every + 0.02 });
  check('but in HEAT.ember.takes, a step or two and a stamp', quick.f.left === total - near, `${quick.f.left} of ${total} left after ${f2(HEAT.ember.takes + 3 * dt + HEAT.every + 0.02)} s`);
  const down = play(level, { held: ['ember'], input: { down: true } });
  check('the down burn melts what is in reach too, with the ember', down.f.left < total - near + 1 && down.f.left < total, `${down.f.left} cells left`);
  const downPlain = play(level, { held: [], input: { down: true } });
  check('and without the ember the down burn leaves all but the lowest row standing', downPlain.f.left > total * 0.8, `${downPlain.f.left} of ${total} cells left`);
  const far = play(level, { held: ['ember'], at: { x: AT.x - 20, y: FLOOR - T.playerH } });
  check('a player further off than a tile past their edge melts none of it', far.f.left === total, `${far.f.left} of ${total} cells left`);
  const off = play(level, { held: ['ember'], input: {} });
  check('and with no flame lit, even with the ember held, none of it', off.f.left === total && [...off.f.heat].every((h) => h === 0));

  // Walked into with the flame lit, a plug is a door: it melts as far as the heat reaches, the player walks on into what is melted, and so through it.
  const walk = (held) => {
    const g = createGame({ ...level, assumes: held });
    const sensors = new Float32Array(PROBES * 4);
    const seen = new Float32Array(PROBES * 4);
    for (let i = 0; i < Math.round(10 / dt); i++) {
      g.player.fuel = 1;
      step(g, { jet: true, right: true }, sensors, seen, dt);
      if (g.player.x > 17 * TILE) return { through: g.time, left: g.byId.plug.f.left };
    }
    return { through: null, left: g.byId.plug.f.left, x: g.player.x };
  };
  const w0 = walk([]);
  const w1 = walk(['ember']);
  check('a player walking into the plug with the flame lit is stopped by it without the ember', w0.through === null && w0.left > 0, `x ${w0.x?.toFixed(1)}, ${w0.left} cells left`);
  check('and goes through it with the ember, melting as they go', w1.through !== null, `through in ${w1.through === null ? 'never' : f2(w1.through)} s, ${w1.left} cells left`);
  console.log(`     a plug three tiles by two, walked into with the jet lit, is passed in ${w1.through === null ? 'never' : f2(w1.through)} s with HEAT.ember.takes at ${HEAT.ember.takes} (HEAT.far ${HEAT.far}, HEAT.near ${HEAT.near}); pinned, the whole of what is in reach goes in ${f2(HEAT.ember.takes)} s and a step or two`);
}

console.log('-- ice over the head, and the rock that stops the flame');
{
  // A shelf of ice, a tile tall, hung from the roof over the player, and another over a tile of rock.
  const over = { kind: 'ice', id: 'plug', x: 14, y: 53, w: 4, h: 1 };
  const shelf = corridor([over], (fill) => fill(14, 53, 17, 53, EMPTY));
  const under = { x: 15 * TILE - T.playerW / 2, y: FLOOR - T.playerH };
  const a = play(shelf, { held: [], at: under });
  const b = play(shelf, { held: ['ember'], at: under });
  check('ice hung over the player stands with the plain flame', a.f.left === a.f.total, `${a.f.left} of ${a.f.total} cells left`);
  check('and with the ember melts, but for what is over a tile past their head', b.f.left > 0 && b.f.left < b.f.total, `${b.f.left} of ${b.f.total} cells left`);
  // Higher up, with the player hovering in a wide cave, a slab of rock under a shelf of ice: the rock stops the flame going up, and with the slab away the same ice melts.
  const cave = (slab) => corridor([{ kind: 'ice', id: 'plug', x: 14, y: 49, w: 4, h: 1 }], (fill) => {
    fill(3, 40, 60, 53, EMPTY);
    if (slab) fill(14, 50, 17, 50, ROCK);
  });
  const hover = { x: 15 * TILE - T.playerW / 2, y: 420 - T.playerH };
  const e = play(cave(true), { held: ['ember'], at: hover });
  const d = play(cave(false), { held: ['ember'], at: hover });
  check('ice over a slab of rock is not melted by the ember: the rock stops the flame going up', e.f.left === e.f.total, `${e.f.left} of ${e.f.total} cells left`);
  check('and the same ice with the slab away is melted, so that it was the rock', d.f.left < d.f.total, `${d.f.left} of ${d.f.total} cells left`);
}

console.log('-- ice the flame has not touched');
{
  const r = play(corridor([plug]), { held: ['ember'], input: {}, seconds: 4, pin: false });
  check('stands with the ember held and nothing burning, however thin it is made by nothing', r.f.left === r.f.total);
}

console.log('-- kept, put back, restarted, picked up');
{
  const level = corridor([plug]);
  const sensors = new Float32Array(PROBES * 4);
  const seen = new Float32Array(PROBES * 4);
  const through = (g, n) => {
    for (let i = 0; i < n; i++) {
      Object.assign(g.player, AT, { vx: 0, vy: 0, fuel: 1 });
      step(g, { jet: true }, sensors, seen, dt);
    }
  };
  const walkOn = (g, n) => {
    for (let i = 0; i < n; i++) {
      g.player.fuel = 1;
      step(g, { jet: true, right: true }, sensors, seen, dt);
    }
  };
  const g = createGame({ ...level, assumes: ['ember'] });
  through(g, 60);
  const kept = snapshot(g);
  const half = g.byId.plug.f.left;
  walkOn(g, 200);
  const done = g.byId.plug.f.left;
  const h = createGame(level);
  restore(h, kept);
  check('a game kept part way, with the ember held, is put back holding it and the plug as it was', h.kit.has('ember') && h.byId.plug.f.left === half && half > 0 && half < g.byId.plug.f.total, `${half} cells left, ${[...h.kit].join()}`);
  walkOn(h, 200);
  check('and played on, goes the way the first went, to the same mask', h.byId.plug.f.left === done && h.mask.every((v, k) => v === g.mask[k]) && done < half);
  // A restart is a game made again: the ember picked up in a run is not held in the next.
  const plinth = { kind: 'upgrade', id: 'gift', gift: 'ember', x: 8 * TILE + 3, y: FLOOR - PLINTH_FOOT };
  const lv = corridor([plug, plinth]);
  const p = createGame(lv);
  check('the ember on its plinth is not held at the start', !p.kit.has('ember') && p.byId.gift.taken === false);
  step(p, {}, sensors, seen, dt);
  const e = p.events.find((x) => x.type === 'upgrade');
  check('walking into it picks it up, once, and the pack is as it was', p.kit.has('ember') && e?.gift === 'ember' && JSON.stringify(p.pack) === JSON.stringify(PACK) && p.byId.gift.out === 1);
  const q = createGame(lv);
  check('a restart is the game made again: the plug stands and the ember is on its plinth', !q.kit.has('ember') && q.byId.plug.f.left === q.byId.plug.f.total && q.byId.gift.taken === false);
  let carried = false;
  for (let i = 0; i < 200 && !carried; i++) {
    Object.assign(p.player, { ...AT, vx: 0, vy: 0, fuel: 1 });
    step(p, { jet: true }, sensors, seen, dt);
    carried = p.byId.plug.f.left < p.byId.plug.f.total;
  }
  check('and the plug a player melts with the ember they picked up is melted', carried);
  check('ice is an ice cell of the field until it goes', iceAt(g.byId.plug.f, 14 * CPT, 54 * CPT) === false && iceAt(q.byId.plug.f, 14 * CPT, 54 * CPT) === true && CELL === 2);
}

console.log(failed ? `\n${failed} failed` : '\nthe ember holds');
process.exit(failed ? 1 : 0);
