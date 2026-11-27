// What is seen of an improvement: a riveted plinth, painted once, with its gift hovering over it
// until it is taken, turning a glint round it and giving a light in the gift's own colour; then
// the plinth stands empty. On the readouts, every gift held, side by side, with the name of the
// one just found lit for a moment; and on the title, every gift that has ever been found.
//
// The gift's middle is the part's { x, y }, and the plinth stands under it: its foot is
// `PLINTH_FOOT` pixels below that, which is where a level puts the floor.
import { C } from '../palette.js';
import { sprite, seen, around } from './common.js';

// Its lights, kept here and lent to `LIGHTS` in src/lights.js, where the tuning panel finds them:
// each gift glows in its own colour while it waits on its plinth, and breathes.
const LIGHTS = {
  giftTwin: { radius: 34, strength: 0.9, breath: 0.2, rgb: [1, 0.62, 0.3] },
  giftMagnet: { radius: 34, strength: 0.9, breath: 0.2, rgb: [1, 0.4, 0.5] },
  giftEmber: { radius: 38, strength: 1, breath: 0.25, rgb: [1, 0.5, 0.2] },
  giftKeel: { radius: 36, strength: 0.9, breath: 0.2, rgb: [0.4, 0.85, 1] },
};
// Its numbers of the drawing, lent to `DRAW` in src/draw.js likewise.
const DRAW = {
  // How far the gift bobs over its plinth, in pixels, and how many times a second.
  giftBob: 1.5,
  giftBobRate: 0.6,
  // How long the name of a gift just found stays lit on the readouts, in seconds of the game.
  giftNamed: 3,
};

// One key for every gift's picture, so that the pictures of several can be laid side by side as
// one picture on the readouts.
const KEY = { W: C.white, L: C.silver, S: C.steel, M: C.slate, Y: C.yellow, O: C.orange, R: C.red, P: C.plum, C: C.cyan, K: C.sky, B: C.blue };

// Each gift, by its name: its picture, seven pixels square, its light, and the short name the
// readouts give it. The twin burner is two tanks over two flames; the magnet a horseshoe with
// bright tips; the ember a coal with a white-hot heart; the keel a fin under a waterline.
const GIFT = {
  twin: { rows: ['.WL.WL.', '.LS.LS.', '.LS.LS.', '.SMSSM.', '.SM.SM.', '.YO.YO.', '..R..R.'], light: 'giftTwin', name: 'TWIN' },
  magnet: { rows: ['..RRR..', '.RRPRR.', 'RP...RP', 'RP...RP', 'RP...RP', 'WL...WL', 'LS...LS'], light: 'giftMagnet', name: 'MAGNET' },
  ember: { rows: ['...R...', '..ROR..', '..ROOR.', '.ROYYOR', '.ROYWOR', '..ROOR.', '...RR..'], light: 'giftEmber', name: 'EMBER' },
  keel: { rows: ['...L...', '...S...', 'CCCCCCC', '.BKKKB.', '..BCB..', '..BCB..', '...B...'], light: 'giftKeel', name: 'KEEL' },
};

// The plinth, from its cap to its foot: a cap of plate, a riveted column, a broad foot.
const PLINTH = ['LLLLLLLLLLL', 'SSSSSSSSSSS', '..MSSWSSM..', '..MSSSSSM..', '..MSWSSSM..', '..MSSSSSM..', '.MMMMMMMMM.', 'MMMMMMMMMMM'];
// How far under the gift's middle the plinth's cap and its foot are.
const PLINTH_TOP = 6;
export const PLINTH_FOOT = PLINTH_TOP + PLINTH.length;

// The gifts there is a picture of, among these names, in the order they are listed above.
const known = (names) => Object.keys(GIFT).filter((g) => names.has(g));

// The pictures of these gifts side by side, two pixels apart, as one picture.
function together(gifts) {
  const rows = GIFT[gifts[0]].rows.map(() => '');
  gifts.forEach((g, i) => GIFT[g].rows.forEach((row, r) => (rows[r] += (i ? '..' : '') + row)));
  return rows;
}

// Whether a gift is still on its plinth: not taken, and not already held, which empties it.
const waiting = (u, game) => !u.taken && !game.kit?.has(u.gift);

export default {
  knobs: { lights: LIGHTS, picture: DRAW },
  depth: 30,
  // The states a player must tell apart, for tools/shapes.mjs: its gift waiting on it, and gone.
  pairs: [{ name: 'with its gift and without', a: (u) => Object.assign(u, { taken: false, out: 0 }), b: (u) => Object.assign(u, { taken: true, out: 1 }) }],
  paint(art, u) {
    const x = Math.round(u.x) - 5;
    sprite(art.back, PLINTH, x, Math.round(u.y) + PLINTH_TOP, false, KEY);
  },
  front(ctx, u, game, view) {
    if (!waiting(u, game) || !GIFT[u.gift]) return;
    const t = game.time;
    const x = Math.round(u.x) - 3;
    const y = Math.round(u.y) - 3 + Math.round(Math.sin((t * DRAW.giftBobRate + u.index * 0.3) * Math.PI * 2) * DRAW.giftBob);
    if (!seen(view, x - 6, y - 6, 19, 19)) return;
    sprite(ctx, GIFT[u.gift].rows, x, y, false, KEY);
    // A glint going round it, and a cap of light on the plinth under it: light, with no ink.
    if (view.inking) return;
    const a = t * 2.4 + u.index;
    ctx.fillStyle = C.white;
    ctx.fillRect(x + 3 + Math.round(Math.cos(a) * 6), y + 3 + Math.round(Math.sin(a) * 4), 1, 1);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(x + 3 - Math.round(Math.cos(a) * 6), y + 3 - Math.round(Math.sin(a) * 4), 1, 1);
  },
  lights(u, game, put) {
    if (!waiting(u, game) || !GIFT[u.gift]) return;
    const light = LIGHTS[GIFT[u.gift].light];
    put(u.x, u.y, light, 1 + light.breath * Math.sin(game.time * 2.5 + u.index));
  },
  keep: (u) => ({ mushrooms: [around(u.x, u.y + PLINTH_TOP, 14)] }),
  // Everything held, once on the readouts, for the kind and not for a plinth: a gift held is the
  // player's, not its plinth's, and a level that assumes a gift and has no plinth shows it too. The
  // name of the gift found last is lit for a moment after it is.
  kindReadout(game) {
    if (!game.kit) return null;
    const gifts = known(game.kit);
    if (!gifts.length) return null;
    let last = null;
    for (const p of game.parts ?? []) if (p.kind === 'upgrade' && p.at !== null && p.at !== undefined && (!last || p.at > last.at)) last = p;
    const named = last && game.time - last.at < DRAW.giftNamed;
    return { icon: together(gifts), key: KEY, text: named ? GIFT[last.gift].name : '', lit: !!named };
  },
  // What the title shows of the gifts ever found, given their names: one picture of them all, or
  // null for none it knows.
  found(names) {
    const gifts = known(new Set(names ?? []));
    return gifts.length ? { icon: together(gifts), key: KEY, text: gifts.map((g) => GIFT[g].name).join(' ') } : null;
  },
};
