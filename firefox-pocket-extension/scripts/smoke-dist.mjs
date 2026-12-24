// Opens every page of the built extension in jsdom and fails if React renders nothing.
// Unit tests run the TypeScript sources, so only this catches a bundle broken by the minifier.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { JSDOM, VirtualConsole } = createRequire(require.resolve('jest-environment-jsdom'))('jsdom');

const dist = path.resolve(process.argv[2] ?? 'dist');
const PAGES = ['popup', 'dashboard', 'reader'];
const TIMEOUT_MS = 5_000;

const event = () => ({ addListener() {}, removeListener() {} });
const fakeBrowser = () => ({
  runtime: { id: 'smoke', getURL: (p) => p, onMessage: event(), sendMessage: async () => ({ success: false, items: [] }) },
  storage: { local: { get: async () => ({}), set: async () => {}, remove: async () => {} }, onChanged: event() },
  tabs: { query: async () => [], create: async () => ({}) },
});

const render = async (page) => {
  const errors = [];
  const virtualConsole = new VirtualConsole().on('jsdomError', (e) => errors.push(e.message));
  const dom = new JSDOM('<!doctype html><div id="root"></div>', {
    url: `https://extension.invalid/${page}.html`, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole,
  });
  const { window } = dom;
  window.browser = fakeBrowser();
  window.chrome = { runtime: { id: 'smoke' } };
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  window.TextEncoder = TextEncoder;
  window.eval(readFileSync(path.join(dist, `${page}.js`), 'utf8'));
  const root = window.document.getElementById('root');
  const deadline = Date.now() + TIMEOUT_MS;
  while (!root.childElementCount && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50));
  const rendered = root.childElementCount;
  window.close();
  return { rendered, errors };
};

let failed = false;
for (const page of PAGES) {
  if (!existsSync(path.join(dist, `${page}.html`))) {
    console.error(`FAIL ${page}.html is missing from ${dist}`);
    failed = true;
    continue;
  }
  const { rendered, errors } = await render(page);
  if (rendered) console.log(`ok   ${page}.html rendered`);
  else console.error(`FAIL ${page}.html is blank: React rendered nothing`, ...errors);
  failed ||= !rendered;
}
process.exit(failed ? 1 : 0);
