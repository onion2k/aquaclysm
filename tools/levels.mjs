// The ids of every level in the registry, in order, on one line: what the check scripts in
// package.json loop over, so a new level is proved and played without a line added there.
import './steady.mjs';
import { LEVELS } from '../src/levels/index.js';

console.log(LEVELS.map((l) => l.id).join(' '));
