// A piece on the real liquid (src/levels/pieces/, plans/pieces.md): its made-up level (tools/pieces/rig.js) poured by the tool, nobody in the way, with the blocks the
// rig says set (and what the piece says to set for it to be worked, its `put`, where the rig asks for it), every particle counted in the rig's boxes 40 s on, and each number of the piece's card held to its range: a share of what left the tank.
//   node tools/pieces/pour.mjs --piece <name> [--pours 3] [--soft]
// A card that has not been measured (`measured: null`) is not held: the tool says what it read, for the card to be written from.
import '../steady.mjs';
import { openLab } from '../kinds/lab.js';
import { sources } from '../../src/level.js';
import { count } from '../water/count.js';
import { PIECES } from '../../src/levels/pieces/index.js';
import RIGLIST from './rig.js';

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : (process.argv[i + 1] ?? '');
};
const name = arg('--piece');
const pours = Number(arg('--pours', '3'));
const entry = RIGLIST.find((r) => r.piece === name);
if (!entry) {
  console.log(`FAIL no rig measures a piece called "${name}" (there are: ${RIGLIST.map((r) => r.piece).join(', ')})`);
  process.exit(1);
}
const card = PIECES[name].CARD;
const level = { id: entry.id, ...entry.build() };
const names = sources(level).map((s) => s.id);
const plan = level.parts.find((p) => p.kind === 'block')?.plan[0] ?? [];
let failed = 0;
const verdict = (what, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}   (${detail})`);
};
console.log(`== the piece "${name}" poured in its rig, ${pours} pours each way, at ${new Date().toTimeString().slice(0, 8)}`);
const lab = await openLab({ levels: [{ from: 'tools/pieces/rig.js' }], level: entry.id, mode: process.argv.includes('--soft') ? 'soft' : 'gpu', speed: 4 });
try {
  for (const [key, how] of Object.entries(entry.pours)) {
    const set = how.set === 'all' ? plan : how.set;
    const read = [];
    for (let i = 0; i < pours; i++) {
      await lab.read(() => sluice.restart());
      await lab.page.waitForFunction(() => sluice.game.time < 1, null, { polling: 'raf', timeout: 60000 });
      await lab.waitGame(0.5);
      const put = how.put ? level.piecePut : {};
      const began = await lab.read(([set, put]) => {
        const g = sluice.game;
        const b = g.level.parts.find((p) => p.kind === 'block');
        for (const [tx, ty] of set) g.byId[b.id].set.push({ tx, ty, at: g.time, armed: true });
        for (const [id, fields] of Object.entries(put)) Object.assign(g.byId[id], fields);
        for (const p of g.level.parts) if (p.kind === 'valve') Object.assign(g.byId[p.id], { open: true, out: 1, spin: 1 });
        return g.time;
      }, [set, put]);
      await lab.page.waitForFunction((to) => sluice.game.time >= to, began + 40, { polling: 'raf', timeout: 400000 });
      const { all } = await lab.censusAt();
      const c = count(all, level.rooms, names);
      const by = Object.fromEntries(c.rooms.map((r) => [r.name, r.total]));
      const left = c.total - (by.tank ?? 0);
      read.push((how.into ?? []).reduce((n, b) => n + (by[b] ?? 0), 0) / left);
    }
    const lo = Math.min(...read);
    const hi = Math.max(...read);
    const said = read.map((r) => r.toFixed(3)).join(', ');
    const range = card.gives[key];
    if (!card.measured) console.log(`     "${key}" read ${said}: the card is not measured yet, and is not held (it says ${JSON.stringify(range)})`);
    else verdict(`"${key}" is within the card's range, ${JSON.stringify(range)}, in ${pours} pours of ${pours}`, lo >= range[0] && hi <= range[1], said);
  }
  if (lab.errors.length) verdict('no error on the page', false, [...new Set(lab.errors)].slice(0, 3).join(' | '));
} finally {
  await lab.close();
}
console.log(failed ? `== ${failed} FAILED` : '== all held');
process.exit(failed ? 1 : 0);
