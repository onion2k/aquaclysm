// The live tuning panel and frame-time readout. This is a stub: `src/main.js` mounts it on
// `?panel` or the backtick, and another part writes the panel itself in its place.
//
// `mountPanel({ knobs, stats })` is handed `knobs`, `{ game, sparks, camera, lights, sound,
// picture }`, each the one object of numbers at the top of its module, live, so a change made
// to one is felt on the next step; and `stats`, `{ frameMs, stepMs, steps, quality }`, which
// main updates every frame. It gives back `{ unmount() }`, which takes the panel down again.
export function mountPanel() {
  return { unmount() {} };
}
