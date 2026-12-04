// Checks the rule that chooses the liquid (`chooseLiquid` in src/liquids.js, plans/webgl.md part 8), in Node, with made-up makers:
// no page, no GPU. WebGPU is taken when it can be made; WebGL2 when WebGPU throws; never WebGL2 on the CPU adapter (`?soft`), which is
// WebGPU's alone; `?gl` goes to WebGL2 and never asks WebGPU; and a page with neither is given one error that says both reasons.
//
//   node tools/liquids.mjs
//
// About a tenth of a second. It exits non-zero when anything fails.
import './steady.mjs';
import { chooseLiquid } from '../src/liquids.js';

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '   (' + detail + ')' : ''}`);
};

// Makers that say whether they were asked, and make a liquid that says its backend or throw the reason given.
const makers = ({ gpu = null, gl = null } = {}) => {
  const asked = [];
  const make = (backend, reason) => async () => {
    asked.push(backend);
    if (reason) throw new Error(reason);
    return { backend };
  };
  return { asked, makers: { webgpu: make('webgpu', gpu), webgl2: make('webgl2', gl) } };
};
const attempt = async (args) => {
  try {
    return { liquid: await chooseLiquid(args) };
  } catch (error) {
    return { error };
  }
};

console.log('-- which liquid is made');
{
  const m = makers();
  const r = await attempt({ makers: m.makers });
  check('WebGPU when it can be made, and WebGL2 is not asked', r.liquid?.backend === 'webgpu' && m.asked.join() === 'webgpu', m.asked.join());
}
{
  const m = makers({ gpu: 'This browser has no WebGPU.' });
  const told = [];
  const r = await attempt({ makers: m.makers, warn: (w) => told.push(w) });
  check('WebGL2 when WebGPU throws, asked after it', r.liquid?.backend === 'webgl2' && m.asked.join() === 'webgpu,webgl2', m.asked.join());
  check('and why WebGPU was passed over is told once', told.length === 1 && told[0].includes('This browser has no WebGPU'), JSON.stringify(told));
}
{
  const m = makers({ gpu: 'WebGPU found no graphics adapter.' });
  const r = await attempt({ makers: m.makers, soft: true });
  check('never WebGL2 with ?soft: WebGPU\'s error is thrown as it is', !r.liquid && m.asked.join() === 'webgpu' && r.error?.message === 'WebGPU found no graphics adapter.', `${m.asked.join()}: ${r.error?.message}`);
}
{
  const m = makers();
  const r = await attempt({ makers: m.makers, asked: 'gl' });
  check('?gl goes to WebGL2 and never asks WebGPU', r.liquid?.backend === 'webgl2' && m.asked.join() === 'webgl2', m.asked.join());
}
{
  const m = makers({ gl: 'This browser has no WebGL2.' });
  const r = await attempt({ makers: m.makers, asked: 'gl' });
  check('and a WebGL2 that cannot be made with ?gl is not put right by WebGPU', !r.liquid && m.asked.join() === 'webgl2' && r.error?.message === 'This browser has no WebGL2.', `${m.asked.join()}: ${r.error?.message}`);
}

console.log('-- a page with neither');
{
  const m = makers({ gpu: 'This browser has no WebGPU.', gl: 'This browser has no WebGL2.' });
  const r = await attempt({ makers: m.makers });
  const msg = r.error?.message ?? '';
  check('both are asked, WebGPU first, and nothing is made', !r.liquid && m.asked.join() === 'webgpu,webgl2', m.asked.join());
  check('one error that says both reasons, WebGPU\'s first', msg.includes('This browser has no WebGPU') && msg.includes('This browser has no WebGL2') && msg.indexOf('WebGPU') < msg.indexOf('WebGL2'), msg);
  check('and keeps them apart, for whoever reads it', r.error?.reasons?.webgpu === 'This browser has no WebGPU.' && r.error?.reasons?.webgl2 === 'This browser has no WebGL2.', JSON.stringify(r.error?.reasons));
  check('it reads as one sentence or two, ending in a stop', /^[A-Z].*\.$/.test(msg) && !msg.includes('..'), msg);
}
{
  const m = makers({ gpu: 'WebGPU found no graphics adapter.', gl: 'WebGL2 found no context' });
  const r = await attempt({ makers: m.makers });
  check('a reason said without a stop is given one', /context\.$/.test(r.error?.message ?? '') && !(r.error?.message ?? '').includes('..'), r.error?.message);
}
{
  // A maker that throws something that is not an Error is still said.
  const r = await attempt({ makers: { webgpu: async () => { throw 'gone'; }, webgl2: async () => { throw undefined; } } });
  check('a throw that is no Error is said all the same', r.error instanceof Error && r.error.message.includes('gone') && r.error.message.length > 10, r.error?.message);
}
{
  // The makers are required: a call without them is a fault of the page's, said at once.
  const r = await attempt({});
  check('a call with no makers throws, and says so', r.error instanceof Error && /makers/.test(r.error.message), r.error?.message);
}

console.log(failed ? `\n${failed} failed` : '\nthe liquid is chosen as the plan says');
process.exit(failed ? 1 : 0);
