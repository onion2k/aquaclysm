// What is kept of a run, as the tools use it: the save and the recording of src/save.js and src/record.js, each handed the
// registry's sizes (`sizeOfLevel`), as src/main.js hands them in. Those modules import no level and throw when
// they are handed no `sizes`, so a tool that wants the registry's takes these, and a tool that wants its own (tools/tall.mjs, for a level
// the registry does not have) passes `sizes` itself.
import * as save from '../src/save.js';
import { cleanRecording as clean } from '../src/record.js';
import { sizeOfLevel } from '../src/levels/index.js';

export const readRecord = (store = globalThis.localStorage, sizes = sizeOfLevel) => save.readRecord(store, sizes);
export const loadSave = (level, store = globalThis.localStorage, sizes = sizeOfLevel) => save.loadSave(level, store, sizes);
export const saveRun = (level, kept, run, store = globalThis.localStorage, sizes = sizeOfLevel) => save.saveRun(level, kept, run, store, sizes);
export const noteFound = (found, kit, assumes = [], store = globalThis.localStorage, sizes = sizeOfLevel) => save.noteFound(found, kit, assumes, store, sizes);
export const loadFound = save.loadFound;
export const cleanRecording = (raw, sizes = sizeOfLevel) => clean(raw, sizes);
