// A film's words, as pixels in the game's colours (src/palette.js), written as a PNG with nothing
// but Node: a card of words on the dark, or words alone to lay over a picture. The cutter scales
// them up with hard pixels, as the page does the game.
// It is not a tool itself, which is why it is not an .mjs.
//
// The lettering is the film's own, five cells by seven, and not the game's three by five
// (src/font.js): that one is drawn to be read a few pixels high beside a fuel bar, and a hundred
// pixels high on a card its O is a D and its N an H ("AQUA.ODER.COH", in the first cut).
import { deflateSync } from 'node:zlib';
import { C } from '../../src/palette.js';

// The game's picture, in its own pixels: a card is drawn at this size and scaled four times.
export const CARD = { w: 480, h: 270 };

// Seven rows of five cells a letter, top to bottom.
const FONT = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '01110 00100 00100 00100 00100 00100 01110',
  J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00010 00100 01000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  '.': '00000 00000 00000 00000 00000 01100 01100', ',': '00000 00000 00000 00000 01100 00100 01000', '!': '00100 00100 00100 00100 00100 00000 00100',
  '?': '01110 10001 00001 00010 00100 00000 00100', ':': '00000 01100 01100 00000 01100 01100 00000', '-': '00000 00000 00000 11111 00000 00000 00000',
  "'": '00100 00100 01000 00000 00000 00000 00000', '/': '00001 00001 00010 00100 01000 10000 10000', '+': '00000 00100 00100 11111 00100 00100 00000',
  '&': '01100 10010 10100 01000 10101 10010 01101',
};
const ROWS = 7;
const glyph = (ch) => FONT[ch]?.replace(/ /g, '') ?? null;

const rgb = (name) => {
  const hex = C[name];
  if (typeof hex !== 'string') throw new Error(`"${name}" is no colour of the palette (src/palette.js): white, cyan, sky, yellow, orange and the rest`);
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
};

// The letters there are none of; words with any are refused by the letter, since nothing would be
// drawn for it and nothing said.
export function unknownLetters(text) {
  return [...new Set([...String(text).toUpperCase()].filter((ch) => ch !== ' ' && !glyph(ch)))];
}

// How many cells wide a line is. A letter is five cells, or six drawn `bold` (each lit cell and the
// one to its right, which shuts the M and the W: "HELT THE ICE"; it is there for words without them),
// and a cell apart from the next.
const widthOf = (line, bold) => Math.max(1, line.length * (bold ? 7 : 6) - 1);

// `lines` of words as pixels: `{ w, h, rgba }`. Each line is centred; `scale` is the size of a cell
// in pixels, `gap` the cells between lines, `ink` a palette name or one for each line. With a
// `ground` (a palette name) the picture is `w` by `h` of it, the words in its middle; with none it
// is the words' own box and clear round them. `edge` (a palette name, or null) outlines every lit
// cell by a cell, as the game inks what stands in front of the liquid, so that words read over any
// picture; `plate` (a palette name) lays a plate of that colour behind the words and three cells
// past them, three parts in four solid, for words over a picture too busy for an edge alone.
export function lettering(lines, { ink = 'white', edge = 'pitch', ground = null, plate = null, bold = false, scale = 1, gap = 4, w = null, h = null } = {}) {
  lines = [lines].flat().map((l) => String(l).toUpperCase());
  for (const line of lines) {
    const missing = unknownLetters(line);
    if (missing.length) throw new Error(`the film's lettering has no ${missing.map((m) => `"${m}"`).join(', ')}, in "${line}"`);
  }
  const inks = lines.map((_, i) => [...rgb([ink].flat()[i] ?? [ink].flat()[0]), 255]);
  const pad = plate ? 3 : edge ? 1 : 0;
  const wide = Math.max(...lines.map((l) => widthOf(l, bold))) + pad * 2;
  const tall = lines.length * ROWS + (lines.length - 1) * gap + pad * 2;
  // A cell is 0 for nothing, 1 for the edge, and 2 and up for a line's ink.
  const cells = new Uint8Array(wide * tall);
  lines.forEach((line, row) => {
    const left = pad + Math.floor((wide - pad * 2 - widthOf(line, bold)) / 2);
    [...line].forEach((ch, i) => {
      const g = glyph(ch);
      if (!g) return;
      for (let b = 0; b < g.length; b++) {
        if (g[b] !== '1') continue;
        const at = (pad + row * (ROWS + gap) + Math.floor(b / 5)) * wide + left + i * (bold ? 7 : 6) + (b % 5);
        cells[at] = 2 + row;
        if (bold) cells[at + 1] = 2 + row;
      }
    });
  });
  if (edge) {
    for (let y = 0; y < tall; y++)
      for (let x = 0; x < wide; x++) {
        if (cells[y * wide + x] < 2) continue;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (cells[(y + dy) * wide + x + dx] === 0) cells[(y + dy) * wide + x + dx] = 1;
      }
  }
  const outW = w ?? wide * scale;
  const outH = h ?? tall * scale;
  if (wide * scale > outW || tall * scale > outH) throw new Error(`"${lines.join(' / ')}" at ${scale} pixels a cell is ${wide * scale} by ${tall * scale}, which does not fit in ${outW} by ${outH}`);
  const rgba = new Uint8Array(outW * outH * 4);
  if (ground) {
    const g = rgb(ground);
    for (let i = 0; i < outW * outH; i++) rgba.set([...g, 255], i * 4);
  }
  const behind = plate ? [...rgb(plate), 190] : null;
  const colours = [behind, edge ? [...rgb(edge), 255] : behind, ...inks];
  const ox = Math.floor((outW - wide * scale) / 2);
  const oy = Math.floor((outH - tall * scale) / 2);
  for (let y = 0; y < tall; y++)
    for (let x = 0; x < wide; x++) {
      const colour = colours[cells[y * wide + x]];
      if (!colour) continue;
      for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) rgba.set(colour, ((oy + y * scale + sy) * outW + ox + x * scale + sx) * 4);
    }
  return { w: outW, h: outH, rgba };
}

// The largest whole scale at which `lines` fill no more than `share` of a card's width and no more
// than four fifths of its height.
export function fitScale(lines, share = 0.8, card = CARD) {
  lines = [lines].flat().map(String);
  const wide = Math.max(...lines.map((l) => widthOf(l, false))) + 2;
  const tall = lines.length * ROWS + (lines.length - 1) * 4 + 2;
  return Math.max(1, Math.min(Math.floor((card.w * share) / wide), Math.floor((card.h * 0.8) / tall)));
}

// A PNG of `rgba`, eight bits a channel.
const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc = (bytes) => {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc(body), body.length + 4);
  return out;
};
export function png({ w, h, rgba }) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  const rows = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(rows, y * (w * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
