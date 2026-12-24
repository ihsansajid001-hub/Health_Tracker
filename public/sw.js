// Makes LifeScore open fast, and show a friendly page without a connection.
// Pages and health data are never stored here. Only files that are the same for everyone are.
const SHELL = 'shell-v1';
const FILES = 'files-v1';
const MOST_FILES = 200;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL).then(c => c.addAll(['/offline.html', '/icon-192.png'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names.filter(n => n !== SHELL && n !== FILES).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function fromCacheFirst(request) {
  const cache = await caches.open(FILES);
  const saved = await cache.match(request);
  if (saved) return saved;
  const fresh = await fetch(request);
  if (fresh.ok) {
    await cache.put(request, fresh.clone());
    const all = await cache.keys();
    await Promise.all(all.slice(0, Math.max(0, all.length - MOST_FILES)).map(old => cache.delete(old)));
  }
  return fresh;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') event.respondWith(fetch(request).catch(() => caches.match('/offline.html')));
  else if (url.pathname.startsWith('/_next/static/')) event.respondWith(fromCacheFirst(request)); // names change with every release
  else if (url.pathname === '/icon-192.png') event.respondWith(caches.match(request).then(saved => saved ?? fetch(request)));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = event.notification.data?.url ?? '/dashboard';
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then(async open => {
    const app = open.find(c => new URL(c.url).pathname.startsWith('/dashboard'));
    if (!app) return self.clients.openWindow(url);
    await app.focus();
    return app.navigate(url);
  }));
});
