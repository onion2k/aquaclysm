// The readouts: fuel, gems, blooms, the clock, the hints and the end of a run. They are fixed
// to the screen and drawn on a layer of their own, so whatever is done to the picture of the
// world (light, glow, shake) is not done to them. Nothing here decides anything.
import { T } from './tuning.js';
import { C } from './palette.js';
import { drawText, textWidth, centred } from './font.js';
import { sprite, GEM, GEM_KEY, FLOWER, PLANT_KEY } from './draw.js';

const clock = (t, tenths) => {
  const s = Math.floor(t);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${tenths ? '.' + Math.floor((t % 1) * 10) : ''}`;
};

// One readout: a dark plate, a small picture and a count. The count is lit for a moment after it changes.
function readout(ctx, x, rows, key, text, lit) {
  const icon = rows[0].length;
  const w = icon + 6 + textWidth(text);
  ctx.fillStyle = C.night;
  ctx.fillRect(x, 5, w, 9);
  sprite(ctx, rows, x + 2, 6, false, key);
  drawText(ctx, text, x + icon + 4, 7, lit ? C.yellow : C.silver);
  return x + w + 4;
}

// The end of a run: this run beside the best there has been, which by now includes this one.
function drawEnd(ctx, g, ui) {
  const best = ui.best ?? { time: null, gems: 0, blooms: 0 };
  ctx.fillStyle = 'rgba(26,28,44,0.86)';
  ctx.fillRect(104, 44, 272, 150);
  ctx.fillStyle = C.slate;
  ctx.fillRect(104, 44, 272, 1);
  ctx.fillRect(104, 193, 272, 1);
  ctx.fillRect(104, 44, 1, 150);
  ctx.fillRect(375, 44, 1, 150);
  centred(ctx, 'LEVEL CLEAR', 54, C.lime, 4);

  const quickest = best.time === null || g.wonAt <= best.time;
  const rows = [
    ['TIME', clock(g.wonAt, true), best.time === null ? '-' : clock(best.time, true), quickest],
    ['GEMS', `${g.gems.got}/${g.gems.total}`, `${Math.min(best.gems, g.gems.total)}/${g.gems.total}`, g.gems.got >= g.gems.total],
    ['BLOOMS', `${g.blooms.got}/${g.blooms.total}`, `${Math.min(best.blooms, g.blooms.total)}/${g.blooms.total}`, g.blooms.got >= g.blooms.total],
  ];
  drawText(ctx, 'THIS RUN', 205, 88, C.steel);
  drawText(ctx, 'BEST', 299, 88, C.steel);
  rows.forEach(([label, now, was, good], i) => {
    const y = 98 + i * 16;
    drawText(ctx, label, 133, y, C.silver, 2);
    drawText(ctx, now, 205, y, good ? C.yellow : C.white, 2);
    drawText(ctx, was, 299, y, C.silver, 2);
  });
  const all = g.gems.got >= g.gems.total && g.blooms.got >= g.blooms.total;
  const cheer = all ? 'EVERY GEM AND EVERY BLOOM!' : quickest ? 'YOUR QUICKEST RUN!' : `${g.gems.total - g.gems.got} GEMS AND ${g.blooms.total - g.blooms.got} BLOOMS STILL OUT THERE`;
  centred(ctx, cheer, 152, all || quickest ? C.yellow : C.sky);
  centred(ctx, ui.touch ? 'TAP RESTART TO PLAY AGAIN' : 'PRESS R TO PLAY AGAIN', 172, C.silver);
}

// The readouts, fixed to the screen, on a layer of their own: whatever is done to the picture
// of the world (light, glow, shake) is not done to them. `ui` is { touch, muted, best }.
export function drawHud(ctx, g, ui) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const p = g.player;
  ctx.fillStyle = C.night;
  ctx.fillRect(5, 5, 64, 9);
  drawText(ctx, 'FUEL', 7, 7, C.silver);
  ctx.fillStyle = C.slate;
  ctx.fillRect(25, 7, 42, 5);
  ctx.fillStyle = p.fuel < 0.25 ? C.red : C.yellow;
  ctx.fillRect(26, 8, Math.round(40 * p.fuel), 3);

  // Gems, blooms and the clock sit beside the fuel, clear of the corner a phone's buttons take.
  const lit = (at) => at !== null && g.time - at < 0.7;
  let x = readout(ctx, 73, GEM, GEM_KEY, `${g.gems.got}/${g.gems.total}`, lit(g.gems.at));
  x = readout(ctx, x, FLOWER, PLANT_KEY, `${g.blooms.got}/${g.blooms.total}`, lit(g.blooms.at));
  const time = clock(g.won ? g.wonAt : g.time, false);
  ctx.fillStyle = C.night;
  ctx.fillRect(x, 5, textWidth(time) + 4, 9);
  drawText(ctx, time, x + 2, 7, g.won ? C.lime : C.silver);

  const y = ctx.canvas.height - 14;
  const cx = p.x + T.playerW / 2;
  const thirsty = g.blooms.got === 0 && g.blooms.list.some((s) => !s.open && Math.abs(s.x - cx) < 40 && Math.abs(s.y - p.y) < 40);
  if (g.won) {
    drawEnd(ctx, g, ui);
  } else if (!g.moved) {
    centred(ctx, ui.touch ? 'ARROWS TO MOVE - HOLD JET TO FLY' : 'ARROWS TO MOVE - UP OR SPACE TO FLY', y, C.white);
  } else if (thirsty) {
    centred(ctx, 'A THIRSTY SPROUT - IT WANTS WATER', y, C.white);
  } else if (!g.valves[0].open) {
    centred(ctx, 'FLY INTO THE RED VALVE', y, C.white);
  }
}
