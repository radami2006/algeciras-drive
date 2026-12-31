// Asks the worker of public/sw.js to keep the files of this build for the next
// visits, once the game is running and nothing else needs the network.
const query = new URLSearchParams(location.search);
function keepBuild() {
  if (!import.meta.env.PROD || !/^http/.test(location.protocol) || !navigator.serviceWorker || (query.has('debug') && !query.has('sw'))) return;
  if (navigator.connection?.saveData) return;
  setTimeout(async () => {
    try {
      await navigator.serviceWorker.register(new URL('sw.js', document.baseURI));
      const { active } = await navigator.serviceWorker.ready;
      const files = [...document.querySelectorAll('script[src],link[href]')].map(e => e.src || e.href);
      for (const { name } of performance.getEntriesByType('resource')) files.push(name);
      active.postMessage([...new Set(files)].filter(url => url.includes('/assets/')))
    } catch { /* private window: the browser's own cache will do */ }
  }, query.has('sw') ? 500 : 20000)
}
export { keepBuild };
