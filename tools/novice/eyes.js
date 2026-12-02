// Eyes (plans/novice.md): from where a block is set, can a player see what the block is for? Asked of a level that is scored, whose water is one tankful: the
// mouth the water comes from and the vessel it is for. What is out of view wants a picture on a wall the player can stand before; with neither, it is a finding.
// It is geometry: whether a picture is understood is a person's to say.
import { TILE } from '../../src/level.js';
import { T } from '../../src/tuning.js';
import { CAM } from '../../src/camera.js';
import { PICTURES } from '../../src/pictures/mural.js';
import { midOf } from './hands.js';

// Where the view comes to rest on a player standing still at `p` (their top left) and facing `facing` (1, -1, or 0 for neither): the corner and size of a view in
// a level of `size`. It is what the camera's `follow` settles to (src/camera.js), said without a camera; tools/novice/check.mjs holds it against the live one.
export function viewAt(p, size, { facing = 0, viewW = 480, viewH = 270 } = {}) {
  const hold = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  return {
    x: hold(p.x + T.playerW / 2 - viewW / 2 + facing * CAM.leadFacing, 0, Math.max(0, size.pxW - viewW)),
    y: hold(p.y + T.playerH / 2 - viewH * CAM.anchorY, 0, Math.max(0, size.pxH - viewH)),
    w: viewW,
    h: viewH,
  };
}

const share = (r, v) => {
  const w = Math.max(0, Math.min(r.x + r.w, v.x + v.w) - Math.max(r.x, v.x));
  const h = Math.max(0, Math.min(r.y + r.h, v.y + v.h) - Math.max(r.y, v.y));
  return r.w * r.h > 0 ? (w * h) / (r.w * r.h) : 0;
};
// The view from a body standing still, whichever way it faces: what both of its views hold.
const steady = (p, size) => {
  const v = viewAt(p, size);
  return { x: v.x + CAM.leadFacing, y: v.y, w: v.w - 2 * CAM.leadFacing, h: v.h };
};
const tiles = (r) => ({ x: r.x * TILE, y: r.y * TILE, w: r.w * TILE, h: r.h * TILE });
// How far a box lies outside a view, in tiles, and which way: for the sentence.
const away = (r, v) => {
  const dy = r.y >= v.y + v.h ? [Math.round((r.y - (v.y + v.h)) / TILE), 'below'] : r.y + r.h <= v.y ? [Math.round((v.y - (r.y + r.h)) / TILE), 'above'] : null;
  const dx = r.x >= v.x + v.w ? [Math.round((r.x - (v.x + v.w)) / TILE), 'east of'] : r.x + r.w <= v.x ? [Math.round((v.x - (r.x + r.w)) / TILE), 'west of'] : null;
  return [dy, dx].filter(Boolean).map(([n, way]) => `${n} tiles ${way}`).join(' and ') || 'partly out of';
};

// `points` are the action points (top-left tiles); `rests` every place a player can come to rest in the stage. Gives `{ asked, murals, findings }`.
export function eyes(level, points, rests) {
  if (!level.score) return { asked: false, murals: [], findings: [] };
  const size = level.size;
  const vessel = level.parts.find((p) => p.id === level.score.part);
  const mouths = level.parts.filter((p) => p.kind === 'tank' && p.plug).map((p) => ({ id: p.id, box: tiles({ x: p.plug.x, y: p.plug.y, w: p.plug.w, h: 1 }) }));
  // A picture is in sight if the whole of it is in the view from somewhere a player can stand.
  const murals = level.parts
    .filter((p) => p.kind === 'mural')
    .map((m) => ({ id: m.id, show: m.show, box: { x: m.x, y: m.y, w: PICTURES[m.show]?.w ?? 46, h: PICTURES[m.show]?.h ?? 34 } }))
    .filter((m) => rests.some((p) => share(m.box, steady(p, size)) >= 0.999));
  const findings = [];
  for (const point of points) {
    const m = midOf(point);
    const view = steady({ x: m.x - T.playerW / 2, y: m.y - T.playerH / 2 }, size);
    const unseen = [];
    for (const mouth of mouths) if (share(mouth.box, view) < 0.5) unseen.push(`the mouth of ${mouth.id} is ${away(mouth.box, view)} the view`);
    if (vessel && Number.isFinite(vessel.w) && share(tiles(vessel), view) < 0.5) unseen.push(`the vessel the water is for (${vessel.id}) is ${away(tiles(vessel), view)} the view`);
    if (unseen.length && !murals.length) findings.push({ ask: 'eyes', point, say: `from where the block at ${point.join(', ')} is set, ${unseen.join(', and ')}, and no picture is on any wall a player can stand before` });
  }
  return { asked: true, murals: murals.map((m) => `${m.id} (${m.show})`), findings };
}
