// hors-ligne.js — Active la mise en cache de l'appli pour prier sans connexion
if ('serviceWorker' in navigator && window.isSecureContext && window.top === window.self) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Sans service worker, l'appli fonctionne normalement avec le réseau.
    });
  });
}
