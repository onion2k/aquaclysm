// The GPU's own time for a frame's work, read with timestamp queries where the device has them
// ('timestamp-query', asked for by src/liquid.js where the adapter offers it): the post pass's
// render passes, and the liquid's compute passes.
//
// Every pass is marked at its start and its end. The post pass's time is from the earliest start
// to the latest end of its passes: a GPU may run them overlapping (this machine's does, by half),
// so their own times summed would count the same time twice. The liquid's is the same for each of
// its steps, summed over the steps in the frame, so the time the GPU sits between two steps (while
// the game steps on the CPU) is not counted.
//
// The post pass asks for each of its passes' `timestampWrites` (`pass()`). The liquid is not
// changed for it: `around(fn)` wraps the liquid's step, and while that one call runs, each compute
// pass begun on an encoder the device makes is given its `timestampWrites`.
//
// `createGpuTime(device)` gives null where the device cannot time itself (the CPU adapter, as a
// rule, and no device at all), and otherwise `{ around, pass, finish, read }`:
//
//   around(fn)   fn, with the compute passes it begins timed (as many as there are marks for)
//   pass()       the `timestampWrites` for the next of the post pass's passes this frame, or null
//                when there is no room, or no buffer free to read them back into
//   finish(enc)  after the last pass, on the same encoder: resolves this frame's marks; gives back
//                a function to call once the encoder is submitted, which reads them back
//   read()       { post, liquid } in milliseconds, each the mean of the last `keep` frames read
//                back, and `now`, the same for the last frame alone; null until one has landed
//
// The browser may round each mark (Chrome to a tenth of a millisecond unless its developer
// features are on), which the mean smooths out. The GPU's clock slows when it has little to do,
// so a light frame can read longer than a heavy one.
export const FEATURE = 'timestamp-query';

export function createGpuTime(device, { posts = 32, liquids = 224, keep = 30, buffers = 3 } = {}) {
  if (!device?.features?.has?.(FEATURE)) return null;
  // A pair of marks for each pass: the post pass's from 0, the liquid's after them.
  const from = posts * 2;
  const count = from + liquids * 2;
  const set = device.createQuerySet({ type: 'timestamp', count });
  const resolved = device.createBuffer({ size: count * 8, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC });
  const idle = Array.from({ length: buffers }, () => device.createBuffer({ size: count * 8, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }));
  let postUsed = 0;
  let liquidUsed = 0;
  // Where each of this frame's steps of the liquid begins in its pairs.
  let steps = [];
  const kept = { post: [], liquid: [] };
  let now = null;

  const writes = (at) => ({ querySet: set, beginningOfPassWriteIndex: at, endOfPassWriteIndex: at + 1 });
  // From the earliest start to the latest end of the pairs from `at`, `n` of them, in milliseconds.
  // A pair that was never written, or reads backwards, is left out.
  const span = (t, at, n) => {
    let lo = 0n;
    let hi = 0n;
    for (let i = 0; i < n; i++) {
      const [a, b] = [t[at + i * 2], t[at + i * 2 + 1]];
      if (!(a > 0n && b > a)) continue;
      if (lo === 0n || a < lo) lo = a;
      if (b > hi) hi = b;
    }
    return hi > lo ? Number(hi - lo) / 1e6 : 0;
  };
  const mean = (list) => list.reduce((s, v) => s + v, 0) / list.length;

  return {
    around(fn) {
      return function (...args) {
        steps.push(liquidUsed);
        const make = device.createCommandEncoder;
        device.createCommandEncoder = function (...a) {
          const enc = make.apply(device, a);
          const begin = enc.beginComputePass;
          enc.beginComputePass = function (desc = {}) {
            if (liquidUsed >= liquids || desc.timestampWrites) return begin.call(enc, desc);
            return begin.call(enc, { ...desc, timestampWrites: writes(from + 2 * liquidUsed++) });
          };
          return enc;
        };
        try {
          return fn.apply(this, args);
        } finally {
          device.createCommandEncoder = make;
        }
      };
    },
    pass() {
      if (!idle.length || postUsed >= posts) return null;
      return writes(2 * postUsed++);
    },
    finish(enc) {
      const out = idle.pop();
      const [p, l, s] = [postUsed, liquidUsed, steps];
      postUsed = 0;
      liquidUsed = 0;
      steps = [];
      if (!out) return () => {};
      const size = from + l * 2;
      enc.resolveQuerySet(set, 0, size, resolved, 0);
      enc.copyBufferToBuffer(resolved, 0, out, 0, size * 8);
      return () =>
        out.mapAsync(GPUMapMode.READ).then(
          () => {
            const t = new BigUint64Array(out.getMappedRange(), 0, size);
            let liquid = 0;
            for (let i = 0; i < s.length; i++) liquid += span(t, from + s[i] * 2, (s[i + 1] ?? l) - s[i]);
            now = { post: span(t, 0, p), liquid };
            out.unmap();
            idle.push(out);
            for (const [k, v] of Object.entries(now)) {
              kept[k].push(v);
              if (kept[k].length > keep) kept[k].shift();
            }
          },
          () => idle.push(out),
        );
    },
    read() {
      if (!now) return null;
      return { post: mean(kept.post), liquid: mean(kept.liquid), now: { ...now } };
    },
  };
}
