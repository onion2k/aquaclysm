// Level thirteen with some of its numbers changed, for the checks that measure a room before it is drawn round the measure (tools/kinds/thirteen/): the
// level's own `build` takes `over`, entries of its `AT` to put in place of the ones it is drawn to, and the page's registry is served this one beside it
// (tools/kinds/lab.js). Not a check, which is why it is not an .mjs.
import { build } from '../../../src/levels/thirteen.js';

export const lab = { id: 'thirteen-lab', name: 'Ballast, as measured', build: (over) => build(over ?? null) };
