// The machine's queue for browsers on the CPU adapter (`softSlot` in tools/browser.mjs), in Node,
// with no browser: processes that each take a slot, in a folder of their own so that no real
// check's slots are touched. Four ask at once for three slots: never more than three hold one, and
// the fourth has one as soon as one is given back. A process killed while it holds a slot leaves
// its lock behind, and the slot is taken by the next to ask.
//
//   node tools/slots.mjs
import './steady.mjs';
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
const SLOTS = 3;
const dir = mkdtempSync(join(tmpdir(), 'sluice-slots-check-'));
const browser = new URL('./browser.mjs', import.meta.url).href;
const t0 = Date.now();
const now = () => Date.now() - t0;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

// A process that takes a slot, says when it has it, holds it `hold` ms (or until killed), and gives it back.
function holder(hold) {
  const body = `
    const { softSlot } = await import(${JSON.stringify(browser)});
    const free = await softSlot({ dir: ${JSON.stringify(dir)}, slots: ${SLOTS}, say: () => console.log('waiting') });
    console.log('got');
    ${hold === null ? 'setInterval(() => {}, 1000);' : `setTimeout(() => { free(); console.log('freed'); }, ${hold});`}
  `;
  const p = spawn(process.execPath, ['--input-type=module', '-e', body]);
  const h = { p, got: null, freed: null, waited: false, exited: new Promise((done) => p.on('exit', done)) };
  let text = '';
  p.stdout.on('data', (d) => {
    text += d;
    for (const line of text.split('\n').slice(0, -1)) {
      if (line === 'got' && h.got === null) h.got = now();
      if (line === 'freed') h.freed = now();
      if (line === 'waiting') h.waited = true;
    }
    text = text.slice(text.lastIndexOf('\n') + 1);
  });
  p.stderr.on('data', (d) => process.stderr.write(d));
  return h;
}
// The locks in the folder whose owner is alive.
const held = () =>
  readdirSync(dir).filter((f) => {
    try {
      process.kill(Number(readFileSync(join(dir, f), 'utf8')), 0);
      return true;
    } catch (e) {
      return e.code === 'EPERM';
    }
  }).length;

// Four at once, each holding its slot for a second and a half.
const four = [0, 1, 2, 3].map(() => holder(1500));
let most = 0;
const watch = setInterval(() => (most = Math.max(most, held())), 20);
await Promise.all(four.map((h) => h.exited));
clearInterval(watch);
const got = four.filter((h) => h.got !== null).sort((a, b) => a.got - b.got);
const live = Math.max(...four.map((h) => four.filter((o) => o.got !== null && o.got <= h.got && (o.freed ?? Infinity) > h.got).length));
check('four ask at once for three slots: all four have one in the end', got.length === 4, `${got.length} had one`);
check('never more than three hold a slot at once', most <= SLOTS && live <= SLOTS, `at most ${most} live locks seen, ${live} holding at once by what they said`);
const first = Math.min(...four.map((h) => h.freed ?? Infinity));
const last = got.at(-1);
check('the fourth waits, and has its slot as soon as one is given back, not before', got.length === 4 && last.waited && last.got >= first && last.got - first < 1000, `the first given back at ${first} ms, the fourth had one at ${last?.got} ms`);

// One killed while it holds a slot: its lock stays, and the slot is free to the next three.
const killed = holder(null);
while (killed.got === null) await pause(20);
killed.p.kill('SIGKILL');
await killed.exited;
const left = readdirSync(dir).length;
// Each holds its slot for three seconds, so the third has one in time only if it takes the dead one's.
const three = [0, 1, 2].map(() => holder(3000));
const asked = now();
await Promise.all(three.map((h) => h.exited));
const slowest = Math.max(...three.map((h) => (h.got ?? Infinity) - asked));
check('a slot left by a killed process is taken by the next to ask', left === 1 && slowest < 1500, `${left} lock left by the killed one; the three after it all had one within ${slowest} ms`);

rmSync(dir, { recursive: true, force: true });
check('the slots are kept apart from the real ones, and cleaned away', !existsSync(dir));
console.log(failed ? `\n${failed} failed` : '\nthe queue for the CPU adapter holds');
process.exit(failed ? 1 : 0);
