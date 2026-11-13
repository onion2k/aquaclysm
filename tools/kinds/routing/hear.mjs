// Hears the routing kinds' events, as tools/hear.mjs hears every event, but in a game of the
// made-up routing level, where there is a lever, a flap and a tipper to say them. tools/hear.mjs
// plays each event in level one, and an event of a kind level one has no part of is said by no
// part there and so answered by no effect: this is where these are heard until it can be given
// a level with them in it. Each event is rendered offline on its own over the bed, from beside
// the part that says it, and must add a sound, never clip, and never write to the game.
//
//   node tools/kinds/routing/hear.mjs      about half a minute, in a page with no liquid
import { open } from '../../browser.mjs';
import { listEvents } from '../../../src/game.js';
import * as KINDS from '../../../src/parts/index.js';

// What counts as heard and as nothing, in decibels, as tools/hear.mjs counts them.
const HEARD = -45;
const SILENT = -75;
const MINE = ['lever', 'flap', 'tipper'];
const events = listEvents().filter((e) => e.from.some((k) => MINE.includes(k)));

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};
check('the routing kinds say five events between them', events.map((e) => e.name).sort().join() === 'flapShut,flapSwing,lever,tip,tipBack', events.map((e) => e.name).join(' '));
check('and every kind of them is a kind of the game', MINE.every((k) => KINDS[k]));

const tool = await open({ mode: 'dry' });
const results = await tool.read(async (list) => {
  const RATE = 48000;
  const DT = 1 / 60;
  const sound = await import('/src/sound.js');
  const game = await import('/src/game.js');
  const routing = (await import('/tools/kinds/routing/level.js')).default;
  const L = { id: 'routing', ...routing.build() };
  const picture = (g) => JSON.stringify({ ...g, level: 0, mask: 0, solids: 0, parts: g.parts.map((p) => ({ ...p, shapes: 0 })) });
  // Renders three seconds: the bed, and if `event` is given, that event said half a second in by
  // the first part of the kind that says it, with the player beside it.
  async function render(event) {
    const ctx = new OfflineAudioContext(2, 3 * RATE, RATE);
    const s = sound.buildSound(ctx);
    const g = game.createGame(L);
    const sensors = new Float32Array(game.PROBES * 4);
    const part = event && g.parts.find((p) => event.from.includes(p.kind));
    if (part) {
      const box = part.box ?? { x: (part.pivot?.x ?? part.x * 8) - 10, y: (part.pivot?.y ?? part.y * 8) - 10 };
      g.player.x = box.x;
      g.player.y = box.y;
    }
    let wrote = 0;
    let most = 0;
    const steps = Math.floor(3 / DT);
    const tick = (i) => {
      g.time = i * DT;
      const said = [];
      if (part && i === 30) {
        const e = { type: event.name, id: part.id, x: g.player.x + 5, y: g.player.y + 7 };
        for (const f of event.fields) if (!(f in e)) e[f] = 1;
        said.push(e);
      }
      const before = picture(g);
      for (const e of said) s.event(e, g);
      s.update(g, sensors, DT);
      if (picture(g) !== before) wrote++;
      most = Math.max(most, s.voices());
      if (i + 1 < steps) ctx.suspend((i + 1) * DT).then(() => tick(i + 1));
      if (i > 0) ctx.resume();
    };
    tick(0);
    const buf = await ctx.startRendering();
    return { l: buf.getChannelData(0), r: buf.getChannelData(1), wrote, most, limit: s.limit };
  }
  const db = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);
  const over = (a, b, from, to) => {
    let sum = 0;
    let peak = 0;
    let nan = 0;
    const i0 = Math.floor(from * RATE);
    const i1 = Math.floor(to * RATE);
    for (const [x, y] of [[a.l, b.l], [a.r, b.r]])
      for (let i = i0; i < i1; i++) {
        const v = x[i] - y[i];
        if (!Number.isFinite(x[i])) nan++;
        sum += v * v;
        peak = Math.max(peak, Math.abs(x[i]));
      }
    return { rms: db(Math.sqrt(sum / (2 * (i1 - i0)))), peak, nan };
  };
  const bed = await render(null);
  const out = [];
  for (const e of list) {
    const take = await render(e);
    out.push({ name: e.name, added: over(take, bed, 0.5, 2), early: over(take, bed, 0, 0.49), wrote: take.wrote, voices: take.most, limit: take.limit });
  }
  return out;
}, events);
for (const r of results) {
  check(`${r.name} adds a sound`, r.added.rms > HEARD && r.early.rms < SILENT && r.voices > 0, `${r.added.rms.toFixed(1)} dB over the bed, peak ${r.added.peak.toFixed(3)}, ${r.voices} voices`);
  check(`${r.name} does not clip, has no NaN, and never writes to the game`, r.added.peak < r.limit && r.added.nan === 0 && r.wrote === 0);
}
check('no errors on the console', tool.errors.length === 0, tool.errors.slice(0, 3).join(' | '));
await tool.close();
console.log(failed ? `\n${failed} failed` : '\nevery routing event is heard');
process.exit(failed ? 1 : 0);
