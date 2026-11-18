// A kind's own check, of the shape every check in this folder has: a kind made up here (in a
// real one, the kind is imported from src/parts/), put in a made-up level, stepped in Node with
// made-up readings, and held to what it says it does. `npm run check` runs every file in this
// folder, so a new kind's check is added by adding a file, and fails the quick check by exiting
// non-zero. This one is of the made-up kinds that proved the sockets in tools/rules.mjs: a block
// of ice that thaws a cell a step while the down burn is let go, says so, and is a gift as well.
//
//   node tools/kinds/sockets.mjs
import '../steady.mjs';
import { sheet, maskOf, TILE, W, H, GW, ROCK, ICE, SOLID_WATER, SOLID_PLAYER } from '../../src/level.js';
import { createGame, step, listEvents, PROBES } from '../../src/game.js';
import * as KINDS from '../../src/parts/index.js';
import { T } from '../../src/tuning.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

const FROZEN = ICE | SOLID_WATER | SOLID_PLAYER;
const rime = {
  events: { thawed: '{x, y} a cell of the made-up ice thawed' },
  create: (def) => ({ ...def, f: { x: def.x, y: def.y, w: def.w, h: def.h, cells: new Uint8Array(def.w * def.h).fill(FROZEN), stamp: 0 }, left: def.w * def.h }),
  field: (p) => p.f,
  // Holding it is a pack that lasts twice as long, handed over for a level that assumes it.
  begin(game) {
    if (game.kit.has('rime')) game.pack.fuelSeconds *= 2;
  },
  step(p, ctx) {
    if (ctx.input.down || !p.left) return;
    p.f.cells[--p.left] = 0;
    p.f.stamp++;
    ctx.emit({ type: 'thawed', x: (p.x + (p.left % p.w)) * 2, y: (p.y + Math.floor(p.left / p.w)) * 2, id: p.id });
  },
};
const kinds = { ...KINDS, rime };

const { tiles, fill } = sheet();
fill(0, 0, W - 1, 1, ROCK);
fill(0, 56, W - 1, H - 1, ROCK);
fill(0, 0, 1, H - 1, ROCK);
fill(40, 0, W - 1, H - 1, ROCK);
const level = { id: 'sockets', tiles, base: maskOf(tiles), start: { x: 4 * TILE, y: 56 * TILE - T.playerH }, parts: [{ kind: 'rime', id: 'rime', x: 60, y: 200, w: 4, h: 2 }], assumes: ['rime'] };

const g = createGame(level, kinds);
const sensors = new Float32Array(PROBES * 4);
const seen = new Float32Array(PROBES * 4);
const ice = () => g.mask.reduce((n, v) => n + (v & ICE ? 1 : 0), 0);
const said = [];
const run = (n, input) => {
  for (let i = 0; i < n; i++) {
    step(g, input, sensors, seen, T.step);
    said.push(...g.events.filter((e) => e.type === 'thawed'));
  }
};
check('the made-up ice is in the mask from the start', ice() === 8 && g.mask[200 * GW + 60] === FROZEN);
run(3, { down: true });
check('held by the down burn, none of it thaws', ice() === 8 && said.length === 0);
run(3, {});
check('let go, it thaws a cell a step, and says so each time', ice() === 5 && said.length === 3 && said.every((e) => e.id === 'rime'), `${ice()} cells left, ${said.length} said`);
check('its event is in the list the sound is held to', listEvents(kinds).some((e) => e.name === 'thawed' && e.fields.join() === 'x,y'));
check('the level assumes it, so the pack lasts twice as long from the first step', g.kit.has('rime') && g.pack.fuelSeconds === 2);

console.log(failed ? `\n${failed} failed` : '\nthe made-up kind holds');
process.exit(failed ? 1 : 0);
