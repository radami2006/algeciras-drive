import { createHash } from 'node:crypto';

const kindOf = b => b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : 'bin';

// Photographs and relief grids live in src/data as base64 text, which the
// browser would have to download a third longer, parse as code, keep as a string
// and decode a second time. The site gets them as files of their own, asked for
// together with the code. The portable page and the development server keep the
// text: unpack() and decodePhoto() take either.
export const dataFiles = {
  name: 'data-files', apply: 'build', enforce: 'pre',
  transform(code, id) {
    const name = id.match(/[\\/]src[\\/]data[\\/](aerial2?|flora|leaves|masonry|surfaces|relief2?|landform)\.js$/)?.[1];
    if (!name) return;
    let out = '', from = 0, n = 0;
    // By hand: a regular expression runs out of stack over megabytes of text.
    for (let a = code.indexOf('"'), b; a >= 0; a = code.indexOf('"', b + 1)) {
      b = code.indexOf('"', a + 1);
      if (b < 0) break;
      if (b - a < 4096) continue;
      const source = Buffer.from(code.slice(a + 1, b), 'base64');
      const hash = createHash('sha256').update(source).digest('base64url').slice(0, 8);
      const file = `${name}${n++}-${hash}.${kindOf(source)}`;
      this.emitFile({ type: 'asset', fileName: 'assets/' + file, source });
      out += code.slice(from, a) + `import.meta.url.replace(/[^/]*$/,'')+${JSON.stringify(file)}`;
      from = b + 1
    }
    if (!n) throw Error('No pictures or grids found in ' + name);
    return { code: out + code.slice(from), map: null }
  },
  transformIndexHtml: { order: 'post', handler(html, { bundle }) {
    return Object.keys(bundle || {}).filter(f => /assets\/(aerial|flora|leaves|masonry|surfaces|relief|landform)\w*-.*\.(jpg|webp|bin)$/.test(f))
      .map(f => ({ tag: 'link', injectTo: 'body', attrs: { rel: 'preload', crossorigin: true, as: f.endsWith('.bin') ? 'fetch' : 'image', href: './' + f } }))
  } },
};

// Megabytes of coordinates: JSON is read twice as fast as the same text as code.
export const dataTables = {
  name: 'data-tables', apply: 'build', enforce: 'pre',
  transform(code, id) {
    if (!/[\\/]src[\\/]data[\\/](city|bay|tanger|urban)\.js$/.test(id)) return;
    const [, name, text] = code.match(/^export const (\w+)=([\s\S]*);\s*$/m) || [];
    if (!name) throw Error('Expected one table in ' + id);
    JSON.parse(text);
    return { code: `export const ${name}=JSON.parse('${text.replace(/[\\']/g, '\\$&')}');`, map: null }
  },
};
