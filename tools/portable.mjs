// Build the portable offline file dist/Algeciras Drive.html from a Vite
// build made with `--mode portable` (no module preload, see vite.config.js).
//
// Browsers do not load module scripts from file:// URLs, so every chunk is
// embedded as text. A classic bootstrap turns each chunk into a blob URL and
// maps the chunk names through an import map. Relative imports between
// chunks become bare `@chunk/` specifiers, which import maps resolve from
// any base URL, including blob: modules.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist-portable');
const assets = path.join(dist, 'assets');
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

const chunks = fs.readdirSync(assets).filter(f => f.endsWith('.js'));
const entry = html.match(/<script type="module" crossorigin src="\.\/assets\/([^"]+)"><\/script>/);
if (!entry) throw Error('Entry script not found in dist-portable/index.html');
html = html.replace(entry[0], '');

const names = new Set(chunks);
const relative = /(["'`])\.\/([\w.-]+\.js)\1/g;
const embedded = chunks.map(name => {
  let code = fs.readFileSync(path.join(assets, name), 'utf8');
  code = code.replace(relative, (m, quote, file) => names.has(file) ? `${quote}@chunk/${file}${quote}` : m);
  if (/<\/script/i.test(code)) code = code.replace(/<\/script/gi, '<\\/script');
  return `<script type="text/plain" data-chunk="${name}">${code}</script>`;
}).join('\n');

const bootstrap = `<script>
(() => {
  const imports = {};
  for (const chunk of document.querySelectorAll('script[data-chunk]')) {
    imports['@chunk/' + chunk.dataset.chunk] =
      URL.createObjectURL(new Blob([chunk.textContent], { type: 'text/javascript' }));
    chunk.remove();
  }
  const map = document.createElement('script');
  map.type = 'importmap';
  map.textContent = JSON.stringify({ imports });
  document.head.append(map);
  const main = document.createElement('script');
  main.type = 'module';
  main.textContent = 'import "@chunk/${entry[1]}"';
  document.body.append(main);
})();
</script>`;

const mime = { '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.svg': 'image/svg+xml' };
const dataUrl = file => `data:${mime[path.extname(file)]};base64,` +
  fs.readFileSync(path.join(dist, file)).toString('base64');
for (const font of ['barlow.ttf', 'display.ttf', 'rotulo.woff2', 'texto.woff2']) html = html.replaceAll(`url(${font})`, `url(${dataUrl(font)})`);
for (const file of ['tour.jpg', 'tour.mp4', 'favicon.svg']) html = html.replaceAll(`"./${file}"`, `"${dataUrl(file)}"`);

const voices = path.join(dist, 'voces');
const spoken = Object.fromEntries(fs.readdirSync(voices).filter(f => f.endsWith('.mp3')).map(f => [f.slice(0, -4), fs.readFileSync(path.join(voices, f)).toString('base64')]));
html = html.replace('<body', () => `<script type="application/json" id="voces">${JSON.stringify(spoken)}</script><body`);

const licenses = ['THREE-LICENSE.txt', 'OFL.txt', 'README.md']
  .map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n').replace(/<\/script/gi, '<\\/script');
// A replacer function keeps `$'` and `$\`` sequences in the code literal.
html = html.replace('</body></html>', () =>
  `${embedded}\n${bootstrap}\n<script type="text/plain" id="licenses">\n${licenses}\n</script></body></html>`);
if (!html.includes('id="licenses"')) throw Error('Closing body tag not found');

const output = path.join(root, 'dist', 'Algeciras Drive.html');
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html);
fs.rmSync(dist, { recursive: true, force: true });
console.log(output, fs.statSync(output).size, 'bytes');
