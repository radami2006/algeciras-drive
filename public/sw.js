// Keeps the files of the build that is being played. Their names carry a hash
// of what they hold, so they never change: GitHub Pages only lets browsers
// trust them for ten minutes, and each visit would ask again for two hundred.
// The page itself is never kept, so a new build is seen at once.
const BOX = 'build', hashed = /\/assets\/[^/?]+-[\w-]{8}\.(js|css|bin|jpg|webp)$/;
const good = answer => answer.status === 200 && answer.type === 'basic' && !/text\/html/.test(answer.headers.get('content-type') || '');

addEventListener('install', () => skipWaiting());
addEventListener('activate', event => event.waitUntil(clients.claim()));
addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range') || !request.url.startsWith(registration.scope) || !hashed.test(request.url)) return;
  event.respondWith((async () => (await caches.match(request.url).catch(() => null)) || fetch(request))())
});
// The page sends the list of what it has used: the rest belongs to other builds.
addEventListener('message', event => event.waitUntil((async () => {
  const wanted = new Set(event.data.filter(url => hashed.test(url))), box = await caches.open(BOX);
  if (!wanted.size) return;
  for (const { url } of await box.keys()) if (!wanted.delete(url)) await box.delete(url);
  // One by one, so as not to get in the way of the game.
  for (const url of wanted) {
    const answer = await fetch(url);
    if (good(answer)) await box.put(url, answer)
  }
})().catch(() => { /* no room, or no network: next time */ })));
