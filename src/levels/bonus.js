// The bonus levels: levels beside the main run, shown on the title in a section of their own. Nothing in the main run opens or shuts one, and none is counted in
// the ending's figures. `src/levels/index.js` hands this list on, and `EVERY` there is the main run and these.
import cascade from './cascade.js';
import downpour from './downpour.js';
import twinfall from './twinfall.js';
import sluicegate from './sluicegate.js';
import flapper from './flapper.js';
import thaw from './thaw.js';
import catapult from './catapult.js';
import deadweight from './deadweight.js';
import balance from './balance.js';
import waterworks from './waterworks.js';

export const BONUS = [cascade, downpour, twinfall, sluicegate, flapper, thaw, catapult, deadweight, balance, waterworks];
