const byId = id => document.getElementById(id);
const list = byId('news-list');
const status = byId('news-status');
const push = byId('news-push');
const pushStatus = byId('news-push-status');
const filters = [...document.querySelectorAll('[data-news-filter]')];
const notificationPreference = 'rosaire:alertes-actives';
const dateDisplay = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'Europe/Paris' });

let articles = [];
let filter = 'all';
let lastLoad = 0;
let loading = false;
let registration;
let publicKey;
let subscription;
let configuring = false;
let lastNotificationCheck = 0;

function renderArticles() {
  const visible = articles.filter(article => filter === 'all' || article.source === filter).slice(0, 14);
  list.replaceChildren(...visible.map(item => {
    const row = document.createElement('li');
    const title = document.createElement('a');
    title.textContent = item.title;
    title.href = item.href;
    title.target = '_blank';
    title.rel = 'noopener noreferrer';
    const meta = document.createElement('p');
    meta.textContent = `${item.outlet} · ${dateDisplay.format(new Date(item.published))}`;
    row.append(meta, title);
    return row;
  }));
  list.hidden = !visible.length;
}

async function loadArticles() {
  if (loading) return;
  loading = true;
  byId('news-refresh').disabled = true;
  status.textContent = 'Chargement des actualités…';
  try {
    const response = await fetch('./api/actualites');
    if (!response.ok) throw new Error();
    const data = await response.json();
    articles = data.articles;
    lastLoad = Date.now();
    status.textContent = data.unavailable?.includes(filters.find(b => b.dataset.newsFilter === filter)?.textContent)
      ? 'Cette source est temporairement indisponible.'
      : data.unavailable?.length ? `Flux indisponible · ${data.unavailable.join(', ')}` : '';
    if (data.stale) status.textContent = 'Derniers articles disponibles. La mise à jour est momentanément interrompue.';
    renderArticles();
  } catch {
    status.textContent = 'Les flux sont momentanément indisponibles. Vous pouvez consulter les sources ci-dessous.';
  } finally {
    byId('news-refresh').disabled = false;
    loading = false;
  }
}

function rememberNotifications(active) {
  try {
    if (active) localStorage.setItem(notificationPreference, '1');
    else localStorage.removeItem(notificationPreference);
  } catch {
    // Alerts can still run in the current page.
  }
}

function optedIn() {
  try {
    return localStorage.getItem(notificationPreference) === '1';
  } catch {
    return false;
  }
}

async function checkNotifications() {
  if (!subscription || document.hidden || Date.now() - lastNotificationCheck < 600_000) return;
  lastNotificationCheck = Date.now();
  try {
    await fetch('./api/actualites/diffuser', { method: 'POST' });
  } catch {
    // A later check can retry when connectivity returns.
  }
}

function markNotificationsActive() {
  rememberNotifications(true);
  push.textContent = 'Désactiver les notifications';
  pushStatus.textContent = 'Alertes activées sur cet appareil pendant que le Rosaire est ouvert.';
  void checkNotifications();
}

async function preparePush() {
  if (configuring || registration) return;
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) || window.top !== window.self) {
    pushStatus.textContent = 'Pour les notifications, ouvrez le Rosaire directement dans un navigateur compatible.';
    return;
  }
  configuring = true;
  try {
    const response = await fetch('./api/notifications');
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (!data.key) throw new Error();
    publicKey = data.key;
    await navigator.serviceWorker.register('./sw.js');
    registration = await navigator.serviceWorker.ready;
    subscription = await registration.pushManager.getSubscription();
    if (subscription && Notification.permission === 'granted') {
      await saveSubscription('POST');
      markNotificationsActive();
    }
    push.disabled = false;
  } catch {
    registration = undefined;
    pushStatus.textContent = 'Les notifications sont momentanément indisponibles.';
  } finally {
    configuring = false;
  }
}

async function saveSubscription(method) {
  const response = await fetch('./api/notifications', {
    method, headers: { 'content-type': 'application/json' },
    body: JSON.stringify(subscription),
  });
  if (!response.ok) throw new Error();
}

push.addEventListener('click', async () => {
  push.disabled = true;
  try {
    if (subscription) {
      await saveSubscription('DELETE');
      await subscription.unsubscribe();
      subscription = null;
      rememberNotifications(false);
      push.textContent = 'Activer les notifications';
      pushStatus.textContent = 'Notifications désactivées sur cet appareil.';
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      pushStatus.textContent = 'Autorisez les notifications dans votre navigateur pour les recevoir sur cet appareil.';
      return;
    }
    const key = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    try {
      await saveSubscription('POST');
    } catch (error) {
      await subscription.unsubscribe();
      subscription = null;
      throw error;
    }
    markNotificationsActive();
  } catch {
    pushStatus.textContent = 'Impossible de modifier l’abonnement. Réessayez depuis votre navigateur.';
  } finally {
    push.disabled = false;
  }
});

filters.forEach(button => button.addEventListener('click', () => {
  filter = button.dataset.newsFilter;
  for (const candidate of filters) candidate.setAttribute('aria-pressed', String(candidate === button));
  renderArticles();
}));
byId('news-refresh').addEventListener('click', loadArticles);

export function openNews() {
  if (Date.now() - lastLoad > 180_000) void loadArticles();
  void preparePush();
}

if (optedIn()) void preparePush();
window.addEventListener('focus', checkNotifications);
document.addEventListener('visibilitychange', checkNotifications);
setInterval(checkNotifications, 600_000);
