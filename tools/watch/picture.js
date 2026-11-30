// A still picture of a level as it was played in a session: the level's map flat, the path of each run
// over it, each cell tinted from yellow to red by the time spent in it, the parts a player works
// outlined and named, and a mark for where a run ended, where the tank ran dry again and again, and
// where the same press was made again and again. Drawn in Node into pixels and written as a PNG with
// Node's own zlib, so it needs nothing the game does not already have. Called by tools/watch.mjs and
// held by tools/watch/check.mjs. It is not a check, which is why it is not an .mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync, crc32 } from 'node:zlib';
import { TILE } from '../../src/levels/grid.js';
import { sizeOfLevel } from '../../src/levels/index.js';
import { eachCell, textWidth } from '../../src/font.js';
import { T } from '../../src/tuning.js';
import * as KINDS from '../../src/parts/index.js';
import { WATCH, boxesOf } from './find.js';

export const PICTURE = {
  // Device pixels to a level pixel: the picture is this many times the level, whole pixels only.
  scale: 2,
  // The side of a cell of heat, in level pixels.
  cell: 16,
  // What is behind everything: open air.
  background: [14, 16, 26],
  // The tile kinds' colours, by the number in `level.tiles` (grid.js): rock, metal, glass, grate,
  // drain pit, lip, hatch.
  tiles: { 1: [52, 56, 74], 2: [84, 90, 110], 3: [60, 96, 120], 4: [70, 74, 90], 5: [40, 44, 60], 6: [52, 56, 74], 7: [84, 90, 110] },
  // Heat, from least to most time in a cell: the colour is yellow at the least and red at the most
  // (the green falls from `heatGreen` by the share of the hottest cell), laid over the map at an
  // opacity that begins at `heatFrom` and grows by `heatBy`, so that a cell stood in once still shows.
  heatRed: 255,
  heatGreen: 200,
  heatBlue: 40,
  heatFrom: 0.25,
  heatBy: 0.6,
  // The path of the latest run, exact; and how much of it an earlier run's path keeps when it is laid
  // over what is below (an earlier attempt dimmer, so the latest reads first).
  path: [120, 230, 255],
  pathEarlier: 0.45,
  // The outline of a part a player works, one level pixel thick, and the names of the goals (a valve,
  // a lever, the way out) over it.
  outline: [255, 255, 255],
  // The ink of every text, and the opaque dark box behind it (so it reads over rock, heat or path),
  // with this many level pixels of margin round the letters.
  ink: [235, 238, 250],
  box: [8, 10, 18],
  pad: 2,
  // Where the title and key sit, in level pixels, and the row each key line takes.
  margin: 0,
  row: 12,
  // The marks: a state is told by shape as well as colour, so the four differ in shape and not only
  // in hue. A run's end is an X (two diagonals, `ended.size` level pixels across); a tank run dry is
  // an open ring (`dry.size` across); a press made again and again is a filled diamond (`pressed.size`
  // across). Each has a dark halo one level pixel wide so it reads over heat and path. The ring is the
  // largest so that, drawn first, it holds the cross, the diamond and the X when all four are in one place.
  ended: { color: [255, 64, 160], size: 9 },
  dry: { color: [80, 255, 140], size: 15 },
  pressed: { color: [190, 130, 255], size: 11 },
  // A note the player made (the B key): an upright cross, `noted.size` across, with its number beside it. It is the
  // widest after the ring and drawn after it, so that a note at the place of a press or an end shows all three.
  noted: { color: [255, 245, 110], size: 13 },
  halo: [8, 10, 18],
  // The steps of the ramp in the key, and their width in level pixels.
  ramp: 8,
  rampWidth: 5,
};

const S = PICTURE.scale;

// The size of the level a picture is of, in tiles and level pixels, found by the level's id as a ghost's is (the registry's
// `sizeOfLevel`, as tools/bound.js hands it to the recording), and never the wide level's: eleven levels are 64 by 180 tiles.
function sizeOf(level) {
  const size = sizeOfLevel(level.id) ?? level.size;
  if (!size) throw new Error(`the picture has no size for level "${level.id}"`);
  return size;
}

// The canvas: pixels in level units, scaled by `PICTURE.scale`. Every call takes whole level pixels.
function canvas(size) {
  const width = size.pxW * S;
  const height = size.pxH * S;
  const rgba = new Uint8Array(width * height * 4);
  // One device pixel, mixed over what is there by `a` (1 replaces it).
  const put = (px, py, c, a = 1) => {
    if (px < 0 || py < 0 || px >= width || py >= height) return;
    const o = (py * width + px) * 4;
    for (let k = 0; k < 3; k++) rgba[o + k] = Math.round(rgba[o + k] * (1 - a) + c[k] * a);
    rgba[o + 3] = 255;
  };
  // A level pixel, which is S by S device pixels.
  const blend = (x, y, c, a = 1) => {
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) put(x * S + i, y * S + j, c, a);
  };
  const rect = (x, y, w, h, c, a = 1) => {
    for (let j = 0; j < h * S; j++) for (let i = 0; i < w * S; i++) put(x * S + i, y * S + j, c, a);
  };
  // A line of level pixels, one thick, from one place to another (a point if they are the same).
  const line = (x0, y0, x1, y1, c, a = 1) => {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      blend(x0, y0, c, a);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  };
  // Text in the font's capitals on its own dark box, the letters' top left at (x, y).
  const text = (s, x, y, c = PICTURE.ink) => {
    const pad = PICTURE.pad;
    rect(x - pad, y - pad, textWidth(s) + 2 * pad, 5 + 2 * pad, PICTURE.box);
    eachCell(s, (col, row) => blend(x + col, y + row, c));
  };
  return { width, height, rgba, put, blend, rect, line, text };
}

// The marks, each the level pixels it covers round its centre: an X, an open ring, a filled diamond, an upright cross.
function shapeOf(kind) {
  const pts = [];
  if (kind === 'ended') {
    const r = (PICTURE.ended.size - 1) / 2;
    for (let d = -r; d <= r; d++) pts.push([d, d], [d, -d]);
  } else if (kind === 'dry') {
    const r = (PICTURE.dry.size - 1) / 2;
    for (let dy = -r - 1; dy <= r + 1; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) if (Math.abs(Math.hypot(dx, dy) - r) < 0.5) pts.push([dx, dy]);
  } else if (kind === 'noted') {
    const r = (PICTURE.noted.size - 1) / 2;
    for (let d = -r; d <= r; d++) pts.push([d, 0], [0, d]);
  } else {
    const r = (PICTURE.pressed.size - 1) / 2;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r) pts.push([dx, dy]);
  }
  return pts;
}
function mark(g, kind, cx, cy) {
  const pts = shapeOf(kind);
  for (const [dx, dy] of pts) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) g.blend(cx + dx + i, cy + dy + j, PICTURE.halo);
  for (const [dx, dy] of pts) g.blend(cx + dx, cy + dy, PICTURE[kind].color);
}

// The centre of the player's box, in whole level pixels: where time, path and marks are taken from.
export const centreOf = (s) => [Math.round(s.x + T.playerW / 2), Math.round(s.y + T.playerH / 2)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// The heat colour and opacity of a share of the hottest cell.
const heatOf = (f) => ({ c: [PICTURE.heatRed, Math.round(PICTURE.heatGreen * (1 - f)), PICTURE.heatBlue], a: PICTURE.heatFrom + PICTURE.heatBy * f });
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function drawLevel(level, runs) {
  const size = sizeOf(level);
  const { pxW, pxH, w: tilesAcross } = size;
  const g = canvas(size);
  const cell = PICTURE.cell;

  // The background and the map.
  g.rect(0, 0, pxW, pxH, PICTURE.background);
  for (let i = 0; i < level.tiles.length; i++) {
    const c = PICTURE.tiles[level.tiles[i]];
    if (c) g.rect((i % tilesAcross) * TILE, Math.floor(i / tilesAcross) * TILE, TILE, TILE, c);
  }

  // The heat: each pair of samples within a jump of each other adds its time to the cell of the first.
  const across = Math.ceil(pxW / cell);
  const heat = new Map();
  for (const r of runs) {
    const samples = r.read.samples;
    for (let i = 0; i + 1 < samples.length; i++) {
      if (dist(samples[i], samples[i + 1]) > WATCH.jump) continue;
      const [cx, cy] = centreOf(samples[i]);
      if (cx < 0 || cy < 0 || cx >= pxW || cy >= pxH) continue;
      const k = Math.floor(cy / cell) * across + Math.floor(cx / cell);
      heat.set(k, (heat.get(k) ?? 0) + 1);
    }
  }
  const most = Math.max(1, ...heat.values());
  for (const [k, n] of heat) {
    const { c, a } = heatOf(n / most);
    g.rect((k % across) * cell, Math.floor(k / across) * cell, cell, cell, c, a);
  }

  // The paths, the latest run on top and exact, the earlier ones dimmer.
  runs.forEach((r, n) => {
    const last = n === runs.length - 1;
    const samples = r.read.samples;
    for (let i = 0; i + 1 < samples.length; i++) {
      if (dist(samples[i], samples[i + 1]) > WATCH.jump) continue;
      const [x0, y0] = centreOf(samples[i]);
      const [x1, y1] = centreOf(samples[i + 1]);
      g.line(x0, y0, x1, y1, PICTURE.path, last ? 1 : PICTURE.pathEarlier);
    }
  });

  // The parts a player works, outlined.
  const parts = boxesOf(level).map(({ id, kind, box }) => ({ id, kind, x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.w), h: Math.round(box.h) }));
  for (const { x, y, w, h } of parts) {
    g.rect(x, y, w, 1, PICTURE.outline);
    g.rect(x, y + h - 1, w, 1, PICTURE.outline);
    g.rect(x, y, 1, h, PICTURE.outline);
    g.rect(x + w - 1, y, 1, h, PICTURE.outline);
  }

  // The marks, from every run's findings, the largest first (the ring, then the diamond, then the X),
  // so that three in one place all show.
  const placed = [];
  for (const kind of ['dry', 'noted', 'pressed', 'ended']) {
    for (const r of runs) {
      for (const f of kind === 'noted' ? r.read.notes ?? [] : r.found) {
        if (kind === 'noted') {
          const [cx, cy] = centreOf(f);
          mark(g, kind, cx, cy);
          g.text(String(f.n), cx + (PICTURE.noted.size - 1) / 2 + 3, cy - 2);
          placed.push([cx, cy]);
          continue;
        }
        if (f.kind !== kind || !Number.isFinite(f.x) || !Number.isFinite(f.y)) continue;
        const [cx, cy] = centreOf(f);
        mark(g, kind, cx, cy);
        placed.push([cx, cy]);
      }
    }
  }

  // The goals named: above the box, or below it where a mark would lie on the name (the name is the
  // last thing drawn, so a mark must not be under it) or the top of the picture is in the way.
  for (const { id, kind, x, y, w, h } of parts) {
    if (!KINDS[kind]?.goal) continue;
    const name = id.toUpperCase();
    const nx = Math.max(PICTURE.pad, Math.min(x, pxW - textWidth(name) - PICTURE.pad));
    const above = y - 6 - PICTURE.pad;
    const below = y + h + 1 + PICTURE.pad;
    const hides = (ny) => placed.some(([cx, cy]) => cx > nx - 8 && cx < nx + textWidth(name) + 8 && cy > ny - 8 && cy < ny + 12);
    g.text(name, nx, above >= 0 && !(hides(above) && !hides(below)) ? above : below);
  }

  // The title, and under it the key: each mark beside its name, and the ramp of the heat.
  const seconds = runs.reduce((n, r) => n + (r.read.seconds ?? 0), 0);
  const title = `${String(level.name ?? level.id).toUpperCase()}: ${runs.length} ${runs.length === 1 ? 'RUN' : 'RUNS'}, ${clock(seconds)} PLAYED`;
  const m = PICTURE.margin + PICTURE.pad;
  g.text(title, m, m);
  const keys = [['ended', 'RUN ENDED'], ['dry', 'RAN DRY'], ['pressed', 'PRESSED AGAIN'], ['noted', 'NOTE']];
  const wide = Math.max(...keys.map(([, s]) => textWidth(s)));
  const top = m + 5 + PICTURE.row;
  const rampWide = PICTURE.ramp * PICTURE.rampWidth;
  const ramp = 'TIME SPENT';
  const panelW = Math.max(14 + wide, rampWide + 4 + textWidth(ramp));
  g.rect(PICTURE.margin, top - 4, panelW + 2 * PICTURE.pad + 2, keys.length * PICTURE.row + PICTURE.row, PICTURE.box);
  keys.forEach(([kind, label], i) => {
    mark(g, kind, m + 7, top + 2 + i * PICTURE.row);
    g.text(label, m + 14, top + i * PICTURE.row);
  });
  const rampY = top + keys.length * PICTURE.row;
  for (let i = 0; i < PICTURE.ramp; i++) {
    const { c, a } = heatOf(i / (PICTURE.ramp - 1));
    g.rect(m + i * PICTURE.rampWidth, rampY - 1, PICTURE.rampWidth, 7, PICTURE.background);
    g.rect(m + i * PICTURE.rampWidth, rampY - 1, PICTURE.rampWidth, 7, c, a);
  }
  g.text(ramp, m + rampWide + 4, rampY);

  return { width: g.width, height: g.height, rgba: g.rgba };
}

// A PNG: the signature, IHDR (eight bits, RGBA), one IDAT of rows each led by a zero filter byte, IEND.
export function encodePng({ width, height, rgba }) {
  const chunk = (type, body) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, 'ascii');
    const tail = Buffer.alloc(4);
    tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])) >>> 0, 0);
    return Buffer.concat([head, body, tail]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// Draws the level's picture, writes it to `<dir>/<level id>.png`, and says where.
export function writePicture(level, runs, dir) {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${level.id}.png`);
  writeFileSync(path, encodePng(drawLevel(level, runs)));
  return path;
}
