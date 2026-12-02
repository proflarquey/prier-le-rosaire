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
