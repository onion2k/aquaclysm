// The pieces a level is drawn from: shapes that two levels or more have used, each with a card of what it was measured to do and a check that pours it alone and fails
// when the numbers drift (tools/pieces/, plans/pieces.md). A piece is content, as a level is: it lays tiles on a sheet (src/levels/grid.js) and gives back plain data,
//   { parts, blocks, shut, in, out, stands, rooms, put? }
// the parts it adds in the order the game steps them, the places it plans blocks (top-left tiles, for the level's one `block` part), a gate's cells (`shut`, a group
// of the block's plan of their own, which the rules' flood takes as shut), what the pour tool sets for the piece to be worked (`put`), where its water comes in and goes
// out (tiles, `{ x, y, w }`), dry places a player acts from, and boxes for the water count. A level joins one piece's `out` to the next one's `in`, and keeps its own
// terrace, tank, start, stages, gems, pictures and lamps. A card is held only for what it `takes`; outside that a level is on its own, and says so in its header.
import * as gutter from './gutter.js';
import * as funnelJar from './funnel-jar.js';
import * as stairBack from './stair-back.js';
import * as standing from './standing.js';
import * as leverGate from './lever-gate.js';
import * as cratePen from './crate-pen.js';
import * as tipperThrow from './tipper-throw.js';
import * as roof from './roof.js';

export const PIECES = { gutter, funnelJar, stairBack, standing, leverGate, cratePen, tipperThrow, roof };
