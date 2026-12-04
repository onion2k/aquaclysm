// Which liquid the page runs on (plans/webgl.md part 8): WebGPU's (src/liquid.js) where it can be made, and WebGL2's
// (src/liquidgl.js) where it cannot. The rule reads no browser global: `src/main.js` hands it the two makers, each an
// async function that gives a liquid or throws why it could not, and decides nothing. `tools/liquids.mjs` holds it in Node.
//
//   asked   'gl' when the address says `?gl`: WebGL2 alone, and WebGPU is never asked (its canvas is left untouched).
//   soft    `?soft`, the CPU adapter, which is WebGPU's alone: its failure is thrown as it is, and WebGL2 is not tried.
//   warn    told, once, why WebGPU was passed over when WebGL2 is made in its place.
//
// A page with neither is given one error that says both reasons, WebGPU's first, each named where its own words do not
// name it, and keeps them apart as `reasons: { webgpu, webgl2 }`.

// A thrown thing's words, as one sentence ending in a stop.
const reasonOf = (thrown) => {
  const said = thrown instanceof Error ? thrown.message : thrown === undefined || thrown === null ? '' : String(thrown);
  const words = said.replace(/\s+/g, ' ').trim() || 'it threw nothing said';
  return /[.!?]$/.test(words) ? words : `${words}.`;
};
const named = (backend, reason) => (reason.includes(backend) ? reason : `${backend}: ${reason}`);

export async function chooseLiquid({ asked = null, soft = false, makers, warn = () => {} } = {}) {
  if (typeof makers?.webgpu !== 'function' || typeof makers?.webgl2 !== 'function') throw new Error('chooseLiquid is handed its makers, `{ webgpu, webgl2 }`, and was given none.');
  if (asked === 'gl') return makers.webgl2();
  let first;
  try {
    return await makers.webgpu();
  } catch (thrown) {
    if (soft) throw thrown;
    first = reasonOf(thrown);
  }
  try {
    const liquid = await makers.webgl2();
    warn(`The liquid runs on WebGL2: ${named('WebGPU', first)}`);
    return liquid;
  } catch (thrown) {
    const second = reasonOf(thrown);
    const error = new Error(`${named('WebGPU', first)} ${named('WebGL2', second)}`);
    error.reasons = { webgpu: first, webgl2: second };
    throw error;
  }
}
