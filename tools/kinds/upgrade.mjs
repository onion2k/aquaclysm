// The improvements' own check: the kind `upgrade` (src/parts/upgrade.js), the magnet's pull in the
// gem's rule (src/parts/gem.js), and what is kept of them in the saved record (src/save.js), each
// in made-up levels stepped in Node with no liquid. It holds that each gift changes exactly what
// it says and nothing else, through the game's pack, which the tuning panel still reaches; that a
// level's `assumes` are held from the first step; that a gift is picked up once; that the magnet
// draws a gem in reach and not one behind a wall, a grate or a gap too narrow for the player;
// that tools/reach.mjs proves a level in two halves, before the twin burner and after it; that
// every stage of level one proves the same with the magnet held; and that the record keeps what
// was found, an old record still loads, and rubbish is refused. And that the pictures are whole
// pixels in the palette, in every state.
//
//   node tools/kinds/upgrade.mjs
import '../steady.mjs';
import { sheet, maskOf, buildLevel, TILE, CELL, W, H, ROCK, GRATE, SOLID_PLAYER, SOLID_WATER } from '../../src/level.js';
import { createGame, step, listEvents, PROBES, PACK } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import { GIFTS } from '../../src/parts/upgrade.js';
import { PLINTH_FOOT } from '../../src/pictures/upgrade.js';
import { MAGNET } from '../../src/parts/gem.js';
import { T } from '../../src/tuning.js';
import { C } from '../../src/palette.js';
import { drawHud } from '../../src/hud.js';
import { explore, exploreEach, met } from '../reach.mjs';
import { SAVE } from '../../src/save.js';
import { readRecord, loadSave, saveRun, loadFound, noteFound } from '../bound.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const dt = T.step;
const sensors = new Float32Array(PROBES * 4);
const seen = new Float32Array(PROBES * 4);
const run = (g, n, input = {}, each = null) => {
  const said = [];
  for (let i = 0; i < n; i++) {
    step(g, input, sensors, seen, dt);
    said.push(...g.events);
    each?.(g, i);
  }
  return said;
};

// A room: a floor at row 56, the shell round it, and whatever `more` paints. The player starts
// standing on the floor at tile `at`.
const FLOOR = 56 * TILE;
function room(given = [], more = () => {}, at = 4, extra = {}) {
  const { tiles, fill } = sheet();
  fill(0, 0, W - 1, 1, ROCK);
  fill(0, 56, W - 1, H - 1, ROCK);
  fill(0, 0, 1, H - 1, ROCK);
  fill(W - 2, 0, W - 1, H - 1, ROCK);
  more(fill);
  return { id: 'gifts', tiles, base: maskOf(tiles), start: { x: at * TILE, y: FLOOR - T.playerH }, parts: given, ...extra };
}
// A plinth with its gift's middle at this x, standing on the floor.
const PLINTH = PLINTH_FOOT;
const plinth = (id, gift, x) => ({ kind: 'upgrade', id, gift, x, y: FLOOR - PLINTH });
const packOf = (g) => JSON.stringify(g.pack);
const twinPack = JSON.stringify({ ...PACK, ...GIFTS.twin });
const keelPack = JSON.stringify({ ...PACK, ...GIFTS.keel });

// How high one tank lifts the player off flat ground, as tools/reach.mjs measures it, and how
// long a full tank burns, in seconds, and the fastest they climb.
function lift(holds = []) {
  const g = createGame(room([], () => {}, 20, { assumes: holds }));
  run(g, 30);
  const y0 = g.player.y;
  let best = 0;
  let burn = 0;
  let fastest = 0;
  let out = false;
  run(g, 300, { jet: true }, (g) => {
    best = Math.max(best, y0 - g.player.y);
    // Only the first burn is the tank's: the one after the landing is a refill's.
    out ||= burn > 0 && !g.player.thrusting;
    if (g.player.thrusting && !out) burn++;
    fastest = Math.max(fastest, -g.player.vy);
  });
  return { rise: best, burn: burn * dt, fastest };
}

console.log('-- each gift, and what it changes');
{
  check('there are four gifts: the twin burner, the magnet, the ember and the keel', Object.keys(GIFTS).join() === 'twin,magnet,ember,keel');
  for (const gift of Object.keys(GIFTS)) {
    const g = createGame(room([], () => {}, 4, { assumes: [gift] }));
    const want = gift === 'twin' ? twinPack : gift === 'keel' ? keelPack : JSON.stringify(PACK);
    check(`assuming the ${gift}, the player holds it alone and the pack is ${gift === 'twin' ? 'the twin burner' : gift === 'keel' ? 'the plain pack with no grip' : 'the plain pack'}`, [...g.kit].join() === gift && packOf(g) === want, packOf(g));
  }
  check(
    'the twin burner is a tank 1.6 times as long and a pack that climbs a little faster, and nothing more',
    Object.keys(GIFTS.twin).sort().join() === 'fuelSeconds,maxRise,thrust' && GIFTS.twin.fuelSeconds === 1.6 && GIFTS.twin.thrust > 1 && GIFTS.twin.thrust <= 1.2 && GIFTS.twin.maxRise > 1 && GIFTS.twin.maxRise <= 1.2,
    JSON.stringify(GIFTS.twin),
  );

  // Nothing else: the same flight in a level with nothing in it is the same flight step for
  // step with the magnet held, and with the twin burner it is the flight of a
  // plain pack given the twin's numbers by hand.
  const script = [
    [40, {}],
    [70, { jet: true, right: true }],
    [60, { left: true }],
    [90, { jet: true }],
    [80, {}],
  ];
  const trace = (assumes, pack = null) => {
    const g = createGame(room([], () => {}, 20, { assumes }));
    if (pack) Object.assign(g.pack, pack);
    const out = [];
    for (const [n, input] of script) run(g, n, input, (g) => out.push(`${g.player.x.toFixed(6)},${g.player.y.toFixed(6)},${g.player.fuel.toFixed(6)},${g.events.map((e) => e.type).join('+')}`));
    return out.join(';');
  };
  const plain = trace([]);
  check('the magnet changes nothing about the flight', trace(['magnet']) === plain);
  check('the twin burner changes the flight, and only as its numbers do', trace(['twin']) !== plain && trace(['twin']) === trace([], GIFTS.twin));

  const a = lift();
  const b = lift(['twin']);
  console.log(`     one tank lifts the player ${a.rise.toFixed(1)}px with the plain pack and ${b.rise.toFixed(1)}px with the twin burner; it burns ${a.burn.toFixed(2)}s and ${b.burn.toFixed(2)}s; the fastest climb is ${a.fastest.toFixed(1)} and ${b.fastest.toFixed(1)}px/s`);
  check('the twin burner burns 1.6 times as long', Math.abs(b.burn / a.burn - 1.6) < 0.03, `${a.burn.toFixed(3)}s and ${b.burn.toFixed(3)}s`);
  check('and climbs faster, by its share of the fastest rise', Math.abs(b.fastest - T.maxRise * GIFTS.twin.maxRise) < 1e-6 && Math.abs(a.fastest - T.maxRise) < 1e-6);
  check('so one tank lifts the player well over half as high again', b.rise > a.rise * 1.6, `${a.rise.toFixed(1)}px and ${b.rise.toFixed(1)}px`);

  // The pack holds multiples of T's numbers, so a number changed in the tuning panel reaches a
  // player who holds the twin burner at once, multiplied.
  const was = T.maxRise;
  T.maxRise = 60;
  const live = lift(['twin']);
  T.maxRise = was;
  check('a change to T reaches a player holding the twin burner at once, multiplied', Math.abs(live.fastest - 60 * GIFTS.twin.maxRise) < 1e-6, `${live.fastest.toFixed(2)}px/s with T.maxRise at 60`);

  let refused = '';
  try {
    createGame(room([plinth('odd', 'jetboots', 100)]));
  } catch (e) {
    refused = e.message;
  }
  check('a plinth with a gift there is not is refused, by its id and the gift', refused.includes('"odd"') && refused.includes('"jetboots"'), refused);
}

console.log('-- held from the first step, and picked up once');
{
  const g = createGame(room([plinth('twinA', 'twin', 4 * TILE + 5)], () => {}, 4, { assumes: ['twin', 'magnet'] }));
  check("a level's assumes are held before the first step, and the pack has what they do", g.time === 0 && [...g.kit].join() === 'twin,magnet' && packOf(g) === twinPack);
  check('a plinth of a gift already held stands empty from the start', g.byId.twinA.taken && g.byId.twinA.out === 1);
  const said = run(g, 60);
  check('and standing on it says nothing and gives nothing more', !said.some((e) => e.type === 'upgrade') && packOf(g) === twinPack);

  // A plinth right under the player, and a second of the same gift further on.
  const h = createGame(room([plinth('one', 'twin', 4 * TILE + 5), plinth('two', 'twin', 12 * TILE)]));
  check('with nothing assumed, nothing is held and the pack is plain', h.kit.size === 0 && packOf(h) === JSON.stringify(PACK));
  const first = run(h, 30).filter((e) => e.type === 'upgrade');
  const e = first[0];
  check('touching a gift picks it up at once, and says so once, with where, which and its id', first.length === 1 && e.gift === 'twin' && e.id === 'one' && e.x === h.byId.one.x && e.y === h.byId.one.y && Object.keys(e).sort().join() === 'gift,id,type,x,y', JSON.stringify(first));
  check('and from that step the player holds it, with its numbers once', h.kit.has('twin') && packOf(h) === twinPack && h.byId.one.taken && h.byId.one.out === 1 && h.byId.one.at > 0);
  const again = run(h, 60).filter((e) => e.type === 'upgrade');
  h.player.x = 12 * TILE - T.playerW / 2;
  const second = run(h, 30).filter((e) => e.type === 'upgrade');
  check('it is not picked up twice, and a second plinth of the same gift gives nothing more', again.length === 0 && second.length === 0 && packOf(h) === twinPack && h.byId.two.taken, packOf(h));
  check('its event is in the list the sound is held to', listEvents().some((x) => x.name === 'upgrade' && x.fields.join() === 'x,y,gift'));
  check("the gem's drift is too", listEvents().some((x) => x.name === 'drift' && x.fields.join() === 'x,y,d'));

  // Each gift picked up gives what assuming it does.
  const each = Object.keys(GIFTS).map((gift) => {
    const g = createGame(room([plinth('p', gift, 4 * TILE + 5)]));
    run(g, 5);
    const a = createGame(room([], () => {}, 4, { assumes: [gift] }));
    return [...g.kit].join() === gift && packOf(g) === packOf(a);
  });
  check('each gift picked up is held as it is when a level assumes it', each.every(Boolean), each.join());
}

console.log('-- the magnet');
{
  // The player stands at tile 20; a gem is put at a distance to their right, at the middle of
  // their height, in a room that `more` paints.
  const at = 20 * TILE;
  const mid = { x: at + T.playerW / 2, y: FLOOR - T.playerH / 2 };
  // While a gem drifts, the place it is in is one the player could have flown to: their box, slid
  // a pixel at a time from where they stand straight towards that place, is clear of everything
  // solid until it would touch the gem. Worked out here afresh, from the mask, for every step of
  // every pull below.
  const astray = [];
  const clear = (g, x, y) => {
    for (let cy = Math.floor(y / CELL); cy <= Math.floor((y + T.playerH - 0.001) / CELL); cy++)
      for (let cx = Math.floor(x / CELL); cx <= Math.floor((x + T.playerW - 0.001) / CELL); cx++) if (g.mask[cy * (W * (TILE / CELL)) + cx] & SOLID_PLAYER) return false;
    return true;
  };
  const flown = (g, m) => {
    const p = g.player;
    // The nearest place the player's box would touch the gem, and the line to it.
    const tx = Math.min(Math.max(p.x, m.x - T.gemReach - T.playerW + 0.01), m.x + T.gemReach - 0.01);
    const ty = Math.min(Math.max(p.y, m.y - T.gemReach - T.playerH + 0.01), m.y + T.gemReach - 0.01);
    const n = Math.ceil(Math.hypot(tx - p.x, ty - p.y));
    for (let i = 0; i <= n; i++) {
      const x = p.x + ((tx - p.x) * i) / Math.max(1, n);
      const y = p.y + ((ty - p.y) * i) / Math.max(1, n);
      if (x < m.x + T.gemReach && x + T.playerW > m.x - T.gemReach && y < m.y + T.gemReach && y + T.playerH > m.y - T.gemReach) return true;
      if (!clear(g, x, y)) return false;
    }
    return true;
  };
  const pull = (dx, dy, { more = () => {}, magnet = true, steps = 120 } = {}) => {
    const g = createGame(room([{ kind: 'gem', id: 'g', x: mid.x + dx, y: mid.y + dy }], more, 20, { assumes: magnet ? ['magnet'] : [] }));
    const path = [];
    const said = run(g, steps, {}, (g) => {
      path.push(Math.hypot(g.byId.g.x - mid.x, g.byId.g.y - mid.y));
      if (g.byId.g.drifting && !flown(g, g.byId.g)) astray.push(`${g.byId.g.x.toFixed(1)},${g.byId.g.y.toFixed(1)}`);
    });
    const gem = g.byId.g;
    return { g, gem, path, said, moved: gem.x !== mid.x + dx || gem.y !== mid.y + dy, drift: said.filter((e) => e.type === 'drift'), got: said.filter((e) => e.type === 'gem') };
  };
  const open = pull(30, 0);
  const steps = open.path.findIndex((d, i) => open.g.byId.g.taken && i > 0 && open.path[i] === open.path[i - 1]);
  check('a gem 30px away in the open drifts to the player and is taken on touch', open.got.length === 1 && open.gem.taken, `taken after ${steps} steps`);
  const closer = open.path.slice(0, Math.max(1, steps)).every((d, i, a) => i === 0 || d < a[i - 1]);
  const speeds = open.path.slice(1, Math.max(2, steps)).map((d, i) => open.path[i] - d);
  check('it comes ever closer, and faster as it nears', closer && speeds.every((v, i) => i === 0 || v >= speeds[i - 1] - 1e-9) && speeds.at(-1) > speeds[0], speeds.map((v) => (v / dt).toFixed(0)).join(' ') + ' px/s');
  check('it says it has begun to drift once, from where and how far', open.drift.length === 1 && Math.abs(open.drift[0].d - 30) < 1e-9 && open.drift[0].id === 'g' && Object.keys(open.drift[0]).sort().join() === 'd,id,type,x,y', JSON.stringify(open.drift));
  check('without the magnet the same gem never moves', !pull(30, 0, { magnet: false }).moved);
  const above = pull(0, -MAGNET.reach + 2);
  check(`a gem ${MAGNET.reach - 2}px over the player's head comes down to them`, above.gem.taken);
  check(`a gem ${MAGNET.reach + 6}px away is out of reach and never moves`, !pull(MAGNET.reach + 6, 0).moved);
  // A wall a tile thick between them, from the roof to the floor.
  const wall = pull(30, 0, { more: (fill) => fill(22, 2, 22, 55, ROCK) });
  check('a gem behind a wall never moves', !wall.moved && !wall.drift.length);
  // A grate stops the player and lets water through: the gem stays behind it.
  const grate = pull(30, 0, { more: (fill) => fill(22, 2, 22, 55, GRATE) });
  check('a gem behind a grate never moves', !grate.moved);
  // A wall with a gap a tile high at the foot: the line from the player to the gem goes through
  // it, and the player does not.
  const slit = pull(30, 2, { more: (fill) => fill(22, 2, 22, 54, ROCK) });
  check('a gem behind a gap too narrow for the player never moves, though the line to it is clear', !slit.moved, `the gap is ${TILE}px, the player ${T.playerH}px tall`);
  // The same wall with a gap the player fits through: then it comes.
  const gap = pull(30, 2, { more: (fill) => fill(22, 2, 22, 52, ROCK) });
  check('through a gap the player fits, it comes', gap.gem.taken);
  // The top of a flight with the tank dry, and a gem over the player's head that a full tank
  // would reach: nothing can take them up to it now, so it stays where it is as they fall.
  const dry = (() => {
    const g = createGame(room([{ kind: 'gem', id: 'g', x: mid.x, y: mid.y - 160 - 30 }], () => {}, 20, { assumes: ['magnet'] }));
    Object.assign(g.player, { y: FLOOR - T.playerH - 160, vy: 0, fuel: 0, onGround: false });
    const was = { ...g.byId.g };
    run(g, 20);
    return { moved: g.byId.g.y !== was.y, fell: g.player.y > FLOOR - T.playerH - 160 };
  })();
  const full = (() => {
    const g = createGame(room([{ kind: 'gem', id: 'g', x: mid.x, y: mid.y - 160 - 30 }], () => {}, 20, { assumes: ['magnet'] }));
    Object.assign(g.player, { y: FLOOR - T.playerH - 160, vy: 0, fuel: 1, onGround: false });
    run(g, 1);
    return g.byId.g.drifting;
  })();
  check('a gem out of the reach of what fuel is left stays where it is, and one in reach of a full tank comes', dry.fell && !dry.moved && full);
  // A ledge over the player's head, and a gem over the ledge's end: it comes only once the line
  // to it clears the ledge, and comes round no corner.
  const ledge = pull(20, -40, { more: (fill) => fill(18, 51, 22, 51, ROCK) });
  check('a gem over a ledge over the player stays where it is', !ledge.moved);
  check('wherever a gem drifted above, the player could have flown to it in a line', astray.length === 0, astray.slice(0, 4).join(' ') || 'every step of every pull');

  // Every stage of level one, which tools/reach.mjs proves with the plain pack, holds with the
  // magnet held too: no gem it says is not yet reachable is drawn out early, and nowhere is a
  // place to be stuck. The magnet changes no proof.
  const one = buildLevel('one');
  const found = await exploreEach(one, one.stages.map((s) => ({ ...s, holds: ['magnet'] })));
  const same = one.stages.map((s, i) => {
    const f = found[i];
    const leaks = s.not.filter((t) => met(t, f));
    const ok = s.reach.every((t) => met(t, f)) && !leaks.length && !f.stuck.length && !f.unsettled;
    return `${s.name}: ${ok ? 'ok' : 'FAIL' + (leaks.length ? ' (' + leaks.map((t) => t.say ?? t).join(',') + ' drawn out)' : '')}`;
  });
  check('every stage of level one holds with the magnet held', same.every((s) => s.endsWith(': ok')), same.join('; '));
}

console.log('-- a level proved in two halves');
{
  // The start room, with a twin burner on a plinth behind a latch to the left, and to the right
  // a chimney too tall for the plain pack, onto a ledge with the exit on it. The latch is a kind
  // made up here: a wall from the roof to the floor until a stage works it.
  const latch = {
    create: (def) => ({ ...def, open: false }),
    solids: (p, put) => put(p.x * 4, 2 * 4, 4, p.open ? 0 : 54 * 4, SOLID_WATER | SOLID_PLAYER),
    work(p) {
      p.open = true;
    },
  };
  const kinds = { ...KINDS, latch };
  const LEDGE = 41;
  const level = room(
    [
      { kind: 'latch', id: 'latch', x: 12 },
      plinth('twin', 'twin', 6 * TILE + 4),
      { kind: 'exit', id: 'exit', x: 36 * TILE, y: LEDGE * TILE - 24, w: 16, h: 24 },
    ],
    (fill) => {
      // The chimney's left wall, open at its foot to walk in by; its right side is the ledge.
      fill(24, 20, 24, 51, ROCK);
      fill(29, LEDGE, 44, 55, ROCK);
      fill(45, 2, W - 1, 55, ROCK);
    },
    20,
  );
  const ledge = { rest: [29 * TILE, LEDGE * TILE - 1, 45 * TILE, LEDGE * TILE], say: 'the ledge' };
  const tall = FLOOR - LEDGE * TILE;
  const a = lift();
  const b = lift(['twin']);
  check('the chimney is too tall for one plain tank and not for one twin tank', a.rise < tall && b.rise > tall + 10, `${tall}px tall; ${a.rise.toFixed(1)}px and ${b.rise.toFixed(1)}px`);
  const stages = [
    { name: 'before the latch', worked: [], reach: [], not: ['twin', ledge, 'exit'] },
    { name: 'the latch open', worked: ['latch'], reach: ['twin'], not: [] },
    { name: 'the twin burner found', worked: ['latch'], reach: [ledge, 'exit'], not: [], holds: ['twin'] },
    { name: 'the twin burner held from the start', worked: [], reach: [ledge, 'exit'], not: [], holds: ['twin'] },
  ];
  for (const s of stages) {
    const f = explore(level, s, kinds);
    const short = s.reach.filter((t) => !met(t, f));
    const leaks = s.not.filter((t) => met(t, f));
    const say = (t) => (typeof t === 'string' ? t : t.say);
    check(`${s.name}${s.holds ? ', holding it' : ''}: ${[...s.reach.map((t) => `${say(t)} reached`), ...s.not.map((t) => `${say(t)} not`)].join(', ')}, nowhere to be stuck`, !short.length && !leaks.length && !f.stuck.length && !f.unsettled, `${f.rests} resting places${short.length ? '; not reached: ' + short.map(say).join(', ') : ''}${leaks.length ? '; reached: ' + leaks.map(say).join(', ') : ''}${f.stuck.length ? '; stuck at ' + f.stuck.length : ''}`);
  }
}

console.log('-- what has been found, in the saved record');
{
  const store = (entries = {}) => {
    const data = new Map(Object.entries(entries));
    return { data, writes: 0, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem(k, v) { this.writes++; data.set(k, String(v)); } };
  };
  const empty = store();
  check('an empty store has found nothing', loadFound(empty).length === 0 && readRecord(empty).found.length === 0);
  const old = store({ [SAVE.key]: JSON.stringify({ v: 2, levels: { one: { time: 50, gems: 4, blooms: 1, splits: [1, 2, 3, 4, 50], gold: true, ghost: null } } }) });
  const oldBest = loadSave('one', old).best;
  check('a record written before the field loads whole, and has found nothing', loadFound(old).length === 0 && oldBest.time === 50 && oldBest.gems === 4 && oldBest.gold === true && oldBest.splits.join() === '1,2,3,4,50');
  check('the first record of all, under the old key, has found nothing', loadFound(store({ [SAVE.old]: JSON.stringify({ time: 12, gems: 3, blooms: 1 }) })).length === 0);

  // Found in a run: what is held and was not assumed.
  let found = noteFound([], new Set(['magnet', 'twin']), ['twin'], old);
  check('a gift held and not assumed is found, and one assumed is not', found.join() === 'magnet' && loadFound(old).join() === 'magnet', found.join());
  check('and the record it is written into keeps its levels whole', loadSave('one', old).best.time === 50 && loadSave('one', old).best.gold === true);
  const writes = old.writes;
  const same = noteFound(found, new Set(['magnet', 'twin']), ['twin'], old);
  check('nothing new found writes nothing, and gives back the same list', same === found && old.writes === writes);
  found = noteFound(found, new Set(['magnet', 'twin']), [], old);
  check('a second gift is found beside the first', found.join() === 'magnet,twin' && loadFound(old).join() === 'magnet,twin');
  saveRun('one', loadSave('one', old), { time: 40, gems: 5, blooms: 2, splits: [], ghost: null }, old);
  check('a run saved afterwards keeps what was found', loadFound(old).join() === 'magnet,twin' && loadSave('one', old).best.time === 40);

  const junk = ['"twin"', '42', '{}', 'null', '[1, "TWIN", "twin", "twin", "../x", "' + 'a'.repeat(30) + '", "frost"]', JSON.stringify(Array.from({ length: SAVE.found + 1 }, (_, i) => `g${i}`))];
  const read = junk.map((v) => {
    try {
      return loadFound(store({ [SAVE.key]: `{"v":2,"levels":{"one":{"time":50}},"found":${v}}` }));
    } catch (e) {
      return `threw ${e.message}`;
    }
  });
  // "frost" is a plain name that a record written while the game had that gift lists: it loads.
  check('rubbish for what was found is none, a list is kept only for its plain names, each once, and it never throws', read.slice(0, 4).every((r) => Array.isArray(r) && !r.length) && read[4].join() === 'twin,frost' && read[5].length === 0, JSON.stringify(read));
  check('and the level beside the rubbish is kept', loadSave('one', store({ [SAVE.key]: '{"v":2,"levels":{"one":{"time":50}},"found":"lots"}' })).best.time === 50);
  const refused = { getItem: () => null, setItem: () => { throw new Error('SecurityError'); } };
  let kept = null;
  try {
    kept = noteFound([], new Set(['twin']), [], refused);
  } catch {
    kept = null;
  }
  check('a forbidden store forgets what was found, and nothing else: the visit still knows it', kept?.join() === 'twin');

  // A level starts with what it assumes, whatever the record says it has found.
  const everything = store();
  noteFound([], new Set(Object.keys(GIFTS)), [], everything);
  const g = createGame(room([], () => {}, 4, { assumes: ['magnet'] }));
  check('a level starts with what it assumes, whatever has been found', loadFound(everything).length === 4 && [...g.kit].join() === 'magnet' && packOf(g) === JSON.stringify(PACK));
}

console.log('-- the pictures, whole pixels in the palette');
{
  const PICTURES = await import('../../src/pictures/index.js');
  const picture = PICTURES.upgrade;
  const palette = new Set(Object.values(C));
  const wrong = [];
  let rects = 0;
  const canvas = () => {
    let fill = '#000000';
    const ctx = {
      get fillStyle() {
        return fill;
      },
      set fillStyle(v) {
        if (!palette.has(v)) wrong.push(`colour ${v}`);
        fill = v;
      },
      fillRect(x, y, w, h) {
        rects++;
        if (![x, y, w, h].every(Number.isInteger) || !(w > 0 && h > 0)) wrong.push(`fillRect(${x}, ${y}, ${w}, ${h})`);
      },
    };
    return ctx;
  };
  const art = { back: canvas(), front: canvas() };
  // The bottom of the level, where the plinths stand.
  const view = { x: 0, y: H * TILE - 270, w: 480, h: 270, clock: 0 };
  const level = room([plinth('a', 'twin', 101.5), plinth('b', 'magnet', 140)]);
  const plinths = (list) => list.filter((p) => p.kind === 'upgrade');
  for (const def of plinths(level.parts)) picture.paint(art, def, level, {});
  const g = createGame(level);
  const lit = [];
  const put = (x, y, light, scale) => lit.push(light.radius > 0 && scale > 0);
  const painted = rects;
  for (let i = 0; i < 90; i++) {
    g.time = i * 0.037;
    for (const p of plinths(g.parts)) picture.front(canvas(), p, g, view);
    for (const p of plinths(g.parts)) picture.lights(p, g, put);
  }
  check(
    'a gift on its plinth is drawn and lit in whole pixels and the palette, wherever it bobs',
    !wrong.length && painted > 0 && rects > painted + 90 * 2 * 7 && lit.length === 180 && lit.every(Boolean),
    wrong.slice(0, 3).join('; ') || `${painted} rectangles painted, ${rects - painted} drawn`,
  );
  const shows = [];
  for (const gift of ['twin', 'magnet']) {
    g.time += 0.1;
    g.kit.add(gift);
    g.byId[{ twin: 'a', magnet: 'b' }[gift]].at = g.time;
    shows.push(picture.kindReadout(g));
  }
  check('the readouts show every gift held, side by side, once for the kind and not for any plinth', shows.every((r, i) => r.icon[0].length === 7 * (i + 1) + 2 * i && r.lit && r.text === ['TWIN', 'MAGNET'][i]) && !picture.readout, shows.map((r) => `${r.icon[0].length}px ${r.text}`).join(', '));
  g.time += 10;
  check('and the name of the one just found goes after a moment', picture.kindReadout(g).text === '' && !picture.kindReadout(g).lit);
  // A level that assumes gifts and has no plinth shows them on the readouts all the same.
  const bare = createGame(room([], () => {}, 4, { assumes: ['twin', 'magnet'] }));
  const hud = { canvas: { width: 480, height: 270 }, fillStyle: '', rects: [], clearRect() {}, fillRect(x, y, w, h) { this.rects.push([x, y, w, h, this.fillStyle]); } };
  const ui = { state: 'playing', clock: 3, since: 3, ready: true, touch: false, muted: false, full: false, best: { time: null, gems: 0, blooms: 0, splits: [], gold: false }, medal: null, totals: { gems: 0, blooms: 0 }, reach: null, split: null, splits: [], against: [], run: null };
  const plates = (g) => {
    hud.rects = [];
    drawHud(hud, g, ui);
    return hud.rects.filter(([, y, , h, c]) => y === 5 && h === 9 && c === C.night).length;
  };
  const shown = picture.kindReadout(bare);
  check('a level that assumes gifts and has no plinth shows them held', shown?.text === '' && shown.icon[0].length === 7 * 2 + 2 && plates(bare) === plates(createGame(room())) + 1, `${plates(bare)} plates with the gifts, ${plates(createGame(room()))} without`);
  const before = rects;
  for (const p of g.parts) picture.front(canvas(), p, g, view);
  check('a gift held is no longer on its plinth', rects === before);
  check('the title is given a picture of every gift found it knows, none for a gift that is gone, and none for none', picture.found(['frost', 'nonesuch', 'twin']).text === 'TWIN' && picture.found([]) === null && picture.found(['nonesuch']) === null);
  check('every picture key is in the palette', Object.values(picture.found(['twin', 'magnet']).key).every((c) => palette.has(c)));
  const three = picture.found(['ember', 'magnet', 'twin']);
  check('the title shows all three, in the order they are listed, the ember last, each seven pixels wide', three.text === 'TWIN MAGNET EMBER' && three.icon[0].length === 7 * 3 + 2 * 2 && three.icon.length === 7 && three.icon.every((r) => r.length === three.icon[0].length), three.text);
  const lone = createGame(room([], () => {}, 4, { assumes: ['ember'] }));
  const four = picture.found(['keel', 'ember', 'magnet', 'twin']);
  check('the title shows all four, in the order they are listed, the keel last, each seven pixels wide', four.text === 'TWIN MAGNET EMBER KEEL' && four.icon[0].length === 7 * 4 + 3 * 2 && four.icon.length === 7 && four.icon.every((r) => r.length === four.icon[0].length), four.text);
  const keeled = createGame(room([], () => {}, 4, { assumes: ['keel'] }));
  check('a level that assumes the keel shows it on the readouts, and it is told from the other three by its picture', picture.kindReadout(keeled)?.icon[0].length === 7 && ['twin', 'magnet', 'ember'].every((o) => picture.found(['keel']).icon.join() !== picture.found([o]).icon.join()));
  check('a level that assumes the ember shows it on the readouts, and the ember is told from the other two by its picture', picture.kindReadout(lone)?.icon[0].length === 7 && picture.found(['ember']).icon.join() !== picture.found(['magnet']).icon.join() && picture.found(['ember']).icon.join() !== picture.found(['twin']).icon.join());
}

console.log(failed ? `\n${failed} failed` : '\nthe improvements hold');
process.exit(failed ? 1 : 0);
