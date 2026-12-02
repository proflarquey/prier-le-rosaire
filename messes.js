import { getChurches, getCommuneAt, getCommunes } from './api.js';

const byId = id => document.getElementById(id);
const form = byId('mass-search-form');
const place = byId('mass-place');
const locate = byId('mass-locate');
const status = byId('mass-status');
const choices = byId('mass-choices');
const results = byId('mass-results');
const external = byId('mass-external');
const base = 'https://messes.info';
let queryRequest;
const lastKey = 'rosaire:messes:dernier-lieu';
const appleDevice = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;
let churchRequest;

function formatDistance(meters) {
  return meters < 1000 ? `${Math.max(50, Math.round(meters / 50) * 50)} m`
    : `${(meters / 1000).toLocaleString('fr-FR', { maximumFractionDigits: meters < 10_000 ? 1 : 0 })} km`;
}

function link(label, href, className = 'button back') {
  const anchor = document.createElement('a');
  anchor.className = className;
  anchor.href = href;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.textContent = label;
  return anchor;
}

function renderChurch(church) {
  const item = document.createElement('li');
  item.className = 'church';
  const head = document.createElement('div');
  head.className = 'church-head';
  const name = document.createElement('h4');
  name.textContent = church.name;
  const distance = document.createElement('span');
  distance.className = 'church-distance';
  distance.textContent = formatDistance(church.distance);
  head.append(name, distance);
  item.append(head);
  if (church.address) {
    const address = document.createElement('p');
    address.className = 'church-address';
    address.textContent = church.address;
    item.append(address);
  }
  if (church.times) {
    const times = document.createElement('p');
    times.className = 'church-times';
    const days = { Mo: 'lun.', Tu: 'mar.', We: 'mer.', Th: 'jeu.', Fr: 'ven.', Sa: 'sam.', Su: 'dim.', PH: 'jours fériés' };
    const readable = church.times.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, day => days[day])
      .replace(/(\d{2}):(\d{2})/g, (_, h, m) => `${Number(h)} h ${m}`).replace(/;\s*/g, ' · ').replace(/-/g, '–');
    times.textContent = `Horaires notés sur la carte (à vérifier) : ${readable}`;
    item.append(times);
  }
  const destination = `${church.latitude},${church.longitude}`;
  const actions = document.createElement('div');
  actions.className = 'church-actions';
  actions.append(
    link('Itinéraire', appleDevice
      ? `https://maps.apple.com/?daddr=${destination}`
      : `https://www.google.com/maps/dir/?api=1&destination=${destination}`),
    link('Horaires', `${base}/horaires/${church.latitude.toFixed(3)}:${church.longitude.toFixed(3)}`),
  );
  if (church.website) actions.append(link('Site', church.website));
  if (church.phone) actions.append(link('Appeler', `tel:${church.phone.replace(/[^\d+]/g, '')}`));
  item.append(actions);
  return item;
}

async function findChurches(latitude, longitude, number) {
  const list = byId('church-list');
  const message = byId('church-status');
  churchRequest?.abort();
  const current = new AbortController();
  churchRequest = current;
  list.replaceChildren();
  byId('church-credit').hidden = true;
  message.textContent = 'Recherche des églises proches…';
  try {
    let found = [];
    for (const radius of [4000, 12000]) {
      found = (await getChurches(latitude, longitude, radius, current.signal)).churches ?? [];
      if (found.length >= 3) break;
    }
    if (number !== requestNumber) return;
    if (!found.length) {
      message.textContent = 'Aucune église trouvée à moins de 12 km sur la carte. MessesInfo reste la référence.';
      return;
    }
    message.textContent = `${found.length} lieu${found.length > 1 ? 'x' : ''} de culte, du plus proche au plus éloigné.`;
    list.replaceChildren(...found.slice(0, 10).map(renderChurch));
    byId('church-credit').hidden = false;
  } catch {
    if (number === requestNumber && !current.signal.aborted) {
      message.textContent = 'La liste des églises n’a pas pu être chargée. Les horaires restent disponibles sur MessesInfo.';
    }
  }
}
let requestNumber = 0;

function startSearch(message) {
  queryRequest?.abort();
  choices.replaceChildren();
  choices.hidden = true;
  results.hidden = true;
  status.textContent = message;
  byId('mass-open-site').hidden = true;
  locate.disabled = false;
  return ++requestNumber;
}

function showResults(url, label, detail) {
  external.href = url;
  byId('mass-result-title').textContent = label;
  byId('mass-result-detail').textContent = detail;
  status.textContent = '';
  choices.hidden = true;
  results.hidden = false;
  external.focus();
}

function remember(place) {
  try {
    localStorage.setItem(lastKey, JSON.stringify(place));
  } catch {
    // La recherche fonctionne sans mémorisation.
  }
  showLast();
}

function showLast() {
  const button = byId('mass-last');
  let place;
  try {
    place = JSON.parse(localStorage.getItem(lastKey));
  } catch {
    place = null;
  }
  if (!place?.name || !Number.isFinite(place.latitude)) {
    button.hidden = true;
    return;
  }
  button.textContent = `Autour de ${place.name}${place.postcode ? ` (${place.postcode})` : ''}`;
  button.onclick = () => {
    startSearch('');
    choosePlace(place);
  };
  button.hidden = false;
}

function nearby(latitude, longitude, label) {
  const point = [latitude.toFixed(3), longitude.toFixed(3)].join(':');
  showResults(`${base}/horaires/${point}`, label,
    'MessesInfo affiche les dates, les heures et les distances renseignées par les paroisses.');
  void findChurches(latitude, longitude, requestNumber);
}

function choosePlace(location) {
  remember({ name: location.name, postcode: location.postcode, latitude: location.latitude, longitude: location.longitude });
  nearby(location.latitude, location.longitude,
    `Autour de ${location.name}${location.postcode ? ` (${location.postcode})` : ''}`);
}

function manualFallback(query) {
  const url = `${base}/horaires/${encodeURIComponent(query)}`;
  showResults(url, `Chercher « ${query} »`,
    'Commune non confirmée. Vous pouvez lancer cette recherche dans MessesInfo ou essayer un autre nom ou code postal.');
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const query = place.value.trim().replace(/\s+/g, ' ');
  if (!query) {
    startSearch('Saisissez une commune ou un code postal.');
    return;
  }
  const number = startSearch('Recherche de la commune…');
  const current = new AbortController();
  queryRequest = current;
  const timeout = setTimeout(() => current.abort(), 8000);
  try {
    const { places } = await getCommunes(query, current.signal);
    if (number !== requestNumber) return;
    if (!places.length) {
      manualFallback(query);
      return;
    }
    const clean = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-’']/g, ' ').trim();
    const exact = places.filter(item => clean(item.name) === clean(query.replace(/\b\d{5}\b/, '')));
    if (places.length === 1 || exact.length === 1) {
      choosePlace(exact[0] ?? places[0]);
      return;
    }
    for (const candidate of exact.length > 1 ? exact : places) {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button back';
      button.textContent = `${candidate.name}${candidate.postcode ? ` (${candidate.postcode})` : ''}`;
      button.addEventListener('click', () => choosePlace(candidate));
      row.append(button);
      choices.append(row);
    }
    status.textContent = 'Choisissez la commune qui correspond.';
    choices.hidden = false;
    choices.querySelector('button').focus();
  } catch {
    if (number === requestNumber) manualFallback(query);
  } finally {
    clearTimeout(timeout);
    if (queryRequest === current) queryRequest = undefined;
  }
});

function locationUnavailable(message, embedded) {
  locate.disabled = false;
  status.textContent = message + ' Vous pouvez rechercher par commune ou code postal.';
  byId('mass-open-site').hidden = !embedded;
}

locate.addEventListener('click', () => {
  const number = startSearch('Recherche de votre position…');
  const policy = document.permissionsPolicy ?? document.featurePolicy;
  const embedded = window.top !== window.self;
  const localFile = !/^https?:$/.test(location.protocol);
  if (!window.isSecureContext || !navigator.geolocation || policy?.allowsFeature('geolocation') === false || localFile) {
    locationUnavailable(localFile
      ? 'La localisation ne marche pas quand l’appli est ouverte comme un fichier sur le téléphone : elle fonctionnera une fois l’appli en ligne.'
      : 'La localisation est indisponible dans cet affichage.', embedded || localFile);
    return;
  }
  locate.disabled = true;
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    if (number !== requestNumber) return;
    locate.disabled = false;
    nearby(coords.latitude, coords.longitude, 'Horaires autour de vous');
    // On nomme la commune pour que l'utilisateur vérifie que la position est juste.
    getCommuneAt(coords.latitude, coords.longitude)
      .then(data => {
        if (number !== requestNumber || !data?.place) return;
        const place = { ...data.place, latitude: coords.latitude, longitude: coords.longitude };
        remember(place);
        byId('mass-result-title').textContent = `Autour de ${place.name}${place.postcode ? ` (${place.postcode})` : ''}`;
        const precision = coords.accuracy > 2000 ? ' Position approximative : vérifiez la commune ou saisissez-la.' : '';
        byId('mass-result-detail').textContent = `Position détectée près de ${place.name}.${precision}`;
      })
      .catch(() => {
        // Le lien vers MessesInfo reste utilisable sans le nom de la commune.
      });
  }, error => {
    if (number !== requestNumber) return;
    const message = error.code === 1
      ? 'La localisation est bloquée. Vous pouvez l’autoriser dans les réglages de votre navigateur.'
      : 'Votre appareil n’a pas pu déterminer sa position.';
    locationUnavailable(message, embedded);
  }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 120_000 });
});

showLast();
