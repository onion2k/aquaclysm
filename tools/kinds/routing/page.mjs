// Opens the game on the made-up routing level, put in the registry for as long as the page is
// open by serving the page another `src/levels/index.js`, as tools/house.mjs serves its second
// level: nothing of it is kept, and the real registry is not touched.
//
// `tipper` is handed to the level's build, to put another size of tipper in it.
import { readFileSync } from 'node:fs';
import { open } from '../../browser.mjs';

export async function openRouting({ mode = 'soft', tipper = {}, viewport, context } = {}) {
  const real = readFileSync(new URL('../../../src/levels/index.js', import.meta.url), 'utf8');
  const made = `import routing from '/tools/kinds/routing/level.js';\nconst made = { ...routing, build: () => routing.build(${JSON.stringify(tipper)}) };\n`;
  const served = real.replace('export const LEVELS = [one];', `${made}export const LEVELS = [one, made];`);
  if (served === real) throw new Error('src/levels/index.js no longer says `export const LEVELS = [one];`, so the made-up level cannot be put beside it');
  const tool = await open({ mode, viewport, context });
  const { page } = tool;
  await page.route('**/src/levels/index.js', (route) => route.fulfill({ contentType: 'text/javascript', body: served }));
  const url = new URL(page.url());
  url.searchParams.set('level', 'routing');
  await page.goto(url.href);
  await page.waitForFunction(() => window.sluice && sluice.level.id === 'routing', null, { timeout: 60000 });
  return tool;
}
