// A kind's picture held to what tools/drawn.mjs holds every picture of a real level to, for a
// kind no real level has yet: drawn into a canvas that records, in each state a check puts the
// part in, it draws only rectangles of whole pixels in the palette, draws something, and writes
// nothing of the game. It is not a check, which is why it is not an .mjs.
import { createGame } from '../../src/game.js';
import { C } from '../../src/palette.js';

const PALETTE = new Set(Object.values(C).map((s) => s.toLowerCase()));

function recorder() {
  const out = { rects: [], wrong: [] };
  const ctx = {
    fillStyle: '#000000',
    fillRect(x, y, w, h) {
      if (![x, y, w, h].every(Number.isInteger) || !(w > 0 && h > 0)) out.wrong.push(`fillRect(${x}, ${y}, ${w}, ${h})`);
      if (!PALETTE.has(String(this.fillStyle).toLowerCase())) out.wrong.push(`colour ${this.fillStyle}`);
      out.rects.push([x, y, w, h, this.fillStyle]);
    },
  };
  // Anything but a rectangle and its colour is refused, as tools/drawn.mjs refuses it.
  return { out, ctx: new Proxy(ctx, { get: (t, k) => (k in t ? t[k] : out.wrong.push(`asked for ${String(k)}`) && undefined) }) };
}

// `states` are functions that put the part (picked from a game by `pick`) in a state to draw.
export function drawnRight(check, name, picture, pick, level, states) {
  let wrong = [];
  let drawn = 0;
  let lights = 0;
  const art = recorder();
  const def = level.parts.find((p) => p.kind === name);
  picture.paint?.({ back: art.ctx, front: art.ctx }, def, level, { at: () => 0, byId: {}, driven: {} });
  wrong.push(...art.out.wrong);
  for (const [i, put] of states.entries()) {
    const g = createGame(level);
    const part = put(pick(g));
    g.time = 3.7 + i;
    const before = JSON.stringify(g, (k, v) => (v instanceof Uint8Array ? v.length : v));
    const r = recorder();
    const view = { x: 0, y: 0, w: 1440, h: 512, own: {}, clock: 2.1 + i, place: {} };
    for (const layer of ['back', 'under', 'front']) picture[layer]?.(r.ctx, part, g, view);
    picture.lights?.(part, g, (x, y, light) => {
      if (Number.isFinite(x) && Number.isFinite(y) && light?.radius > 0) lights++;
    });
    if (JSON.stringify(g, (k, v) => (v instanceof Uint8Array ? v.length : v)) !== before) wrong.push(`state ${i} wrote to the game`);
    wrong.push(...r.out.wrong);
    if (r.out.rects.length) drawn++;
  }
  wrong = [...new Set(wrong)];
  check(`its picture draws in every state, only whole pixels in the palette, and writes nothing`, !wrong.length && drawn === states.length, wrong.slice(0, 3).join('; ') || `${states.length} states drawn${picture.lights ? `, ${lights} lights given` : ''}`);
  return { lights };
}
