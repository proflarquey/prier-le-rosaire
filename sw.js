// sw.js — Le Rosaire hors connexion et notifications
// Les fichiers de l'appli sont gardés sur le téléphone dès la première visite :
// l'appli s'ouvre ensuite même sans réseau, et se met à jour en arrière-plan.

const CACHE = 'rosaire-v12';
const DATA = 'rosaire-donnees-v1';
// Données utiles hors connexion : on garde la dernière réponse reçue.
const KEPT_API = ['/api/lectures', '/api/saint', '/api/actualites'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(['./', './index.html']).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name !== CACHE && name !== DATA).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function freshFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (saved) return saved;
    if (request.mode === 'navigate') {
      const home = await cache.match('./index.html') ?? await cache.match('./');
      if (home) return home;
    }
    throw error;
  }
}

// Fichiers de l'appli : le réseau d'abord (les mises à jour apparaissent tout de suite),
// la copie du téléphone si le réseau manque ou tarde plus de 4 secondes.
async function quickFresh(event) {
  const cache = await caches.open(CACHE);
  const network = fetch(event.request).then(response => {
    if (response.ok && response.type === 'basic') cache.put(event.request, response.clone());
    return response;
  });
  const late = new Promise(resolve => setTimeout(resolve, 4000));
  try {
    const first = await Promise.race([network, late]);
    if (first) return first;
  } catch {}
  const saved = await cache.match(event.request);
  if (saved) {
    event.waitUntil(network.catch(() => {}));
    return saved;
  }
  return network;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) {
    if (KEPT_API.some(path => url.pathname.endsWith(path))) event.respondWith(freshFirst(request, DATA));
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(freshFirst(request, CACHE));
    return;
  }
  event.respondWith(quickFresh(event));
});

self.addEventListener('push', event => {
  let payload;
  try { payload = event.data?.json(); } catch { payload = null; }
  event.waitUntil(self.registration.showNotification('Actualités du Rosaire', {
    body: payload?.title ? `${payload.outlet} · ${payload.title}` : 'Une nouvelle actualité est disponible.',
    icon: './rosaire-192.png',
    tag: 'rosaire-actualites',
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL('./#actualites', self.registration.scope).href;
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const targetWindow = windows.find(client => client.url === target);
    if (targetWindow) await targetWindow.focus();
    else await self.clients.openWindow(target);
  })());
});
