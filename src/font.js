// The game's lettering: a 3x5 pixel font drawn with rectangles, so text is pixels like
// everything else and needs no typeface loaded.
import { C } from './palette.js';

// A 3x5 font, five rows of three bits a glyph, so text is pixels like everything else.
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '111101101101111',
  P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '.': '000000000000010', '!': '010010010000010', ':': '000010000010000', '-': '000000111000000',
  '/': '001001010100100', '+': '000010111010000', ',': '000000000010100', "'": '010010000000000', '?': '110001010000010', '%': '100001010100001',
};

// Calls `fn(column, row)` for every lit cell of a string, in cells, for lettering that is
// drawn some other way than as flat squares: the title's name is.
export function eachCell(s, fn) {
  for (let i = 0; i < s.length; i++) {
    const glyph = FONT[s[i]];
    if (!glyph) continue;
    for (let b = 0; b < 15; b++) if (glyph[b] === '1') fn(i * 4 + (b % 3), Math.floor(b / 3));
  }
}

// Whether every character of a string is one the font draws (a space is one: it draws nothing). One it has not is not drawn at all.
export const canSay = (s) => typeof s === 'string' && [...s].every((c) => c === ' ' || Object.hasOwn(FONT, c));

export function textWidth(s, scale = 1) {
  return s.length * 4 * scale - scale;
}

export function drawText(ctx, s, x, y, color, scale = 1) {
  ctx.fillStyle = color;
  for (let i = 0; i < s.length; i++) {
    const glyph = FONT[s[i]];
    if (!glyph) continue;
    for (let b = 0; b < 15; b++) {
      if (glyph[b] === '1') ctx.fillRect(x + (i * 4 + (b % 3)) * scale, y + Math.floor(b / 3) * scale, scale, scale);
    }
  }
}

// Text across the middle of the canvas, with a dark copy a pixel down and right so it reads on anything.
export function centred(ctx, s, y, color, scale = 1) {
  const x = Math.round((ctx.canvas.width - textWidth(s, scale)) / 2);
  drawText(ctx, s, x + scale, y + scale, C.night, scale);
  drawText(ctx, s, x, y, color, scale);
}
