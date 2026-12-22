// Filled in by build-web.mjs. Keeps the whole site on the device, one copy for each version.
const BASE = '__BASE__', CACHE = 'academy-__VERSION__', FILES = [/*FILES*/];
const HOME = BASE + '/';
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll([HOME, ...FILES.map((f) => BASE + '/' + f.split('/').map(encodeURIComponent).join('/'))].map((u) => new Request(u, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('academy-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(HOME)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (e.request.mode === 'navigate') { // every address is the same page. The network first, so a new version shows up
      try { const r = await fetch(HOME, { cache: 'no-cache', signal: AbortSignal.timeout(4000) }); if (r.ok) return r; } catch { /* offline */ }
      return (await c.match(HOME)) ?? Response.error();
    }
    return (await c.match(e.request)) ?? fetch(e.request);
  })());
});
