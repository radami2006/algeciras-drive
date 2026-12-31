import { dataFiles, dataTables } from './tools/data-files.mjs';
import { packSky } from './tools/pack-sky.mjs';
import { defineConfig } from 'vite';

// The districts load one by one (groups/landmarks3d.js). Ask for their files
// from the start, or each would wait for a round trip of its own.
const early = {
  name: 'early-districts',
  transformIndexHtml: { order: 'post', handler(html, { bundle }) {
    const group = bundle && Object.values(bundle).find(c => c.type === 'chunk' && c.dynamicImports.length > 20);
    return group ? [group.fileName, ...group.dynamicImports].map(f => ({ tag: 'link', injectTo: 'body', attrs: { rel: 'modulepreload', crossorigin: true, fetchpriority: 'low', href: './' + f } })) : []
  } },
};

// `vite build --mode portable` feeds tools/portable.mjs, which embeds the
// chunks in one offline HTML file. Module preload links cannot resolve
// from blob: modules, so that build turns them off.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'portable' ? [packSky, dataTables] : [packSky, dataTables, dataFiles, early],
  // Relative URLs work on GitHub Pages project sites and in any subfolder.
  base: './',
  build: {
    target: 'es2022',
    outDir: mode === 'portable' ? 'dist-portable' : 'dist',
    modulePreload: mode !== 'portable',
    // The generated city, terrain and texture data are large by design.
    chunkSizeWarningLimit: 20000,
    assetsInlineLimit: 0,
    rolldownOptions: {
      // Keep classic-script evaluation order across shared chunks.
      output: { strictExecutionOrder: true },
    },
  },
}));
