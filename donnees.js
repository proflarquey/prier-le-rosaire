// donnees.js — Sources de données externes du Rosaire
// Utilisé par le serveur (worker/) ET directement par le navigateur quand l'appli
// est publiée sans serveur (GitHub Pages). AELF, geo.api.gouv.fr, Nominis, OpenStreetMap.

function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || date.startsWith('0000-')) return false;
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

async function getJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error('Source indisponible');
  return response.json();
}

export async function readingsData(date) {
  if (!validDate(date)) throw new RangeError('date');
  const { informations, messes } = await getJson(`https://api.aelf.org/v1/messes/${date}/france`);
  const references = (messes ?? []).flatMap(mass => mass.lectures ?? [])
    .filter(lecture => typeof lecture.ref === 'string')
    .map(({ type, ref }) => ({ type, ref }));
  const text = value => (typeof value === 'string' ? value : '');
  // Textes complets de chaque messe du jour (le navigateur nettoie le HTML avant affichage)
  const masses = (messes ?? []).slice(0, 6).map(mass => ({
    name: text(mass.nom),
    readings: (mass.lectures ?? []).slice(0, 12).map(lecture => ({
      type: text(lecture.type),
      title: text(lecture.titre),
      ref: text(lecture.ref),
      intro: text(lecture.intro_lue),
      refrain: text(lecture.refrain_psalmique),
      verse: text(lecture.verset_evangile),
      verseRef: text(lecture.ref_verset),
      html: text(lecture.contenu),
    })),
  }));
  return {
    feast: informations?.fete || informations?.jour,
    day: text(informations?.ligne1),
    color: text(informations?.couleur),
    references,
    masses,
  };
}

export async function saintData(date) {
  if (!validDate(date)) throw new RangeError('date');
  const [year, month, day] = date.split('-').map(Number);
  const url = new URL('https://nominis.cef.fr/json/saintdujour.php');
  url.search = new URLSearchParams({ jour: day, mois: month, annee: year }).toString();
  const data = await getJson(url);
  return { figure: data.response?.saintdujour ?? null };
}

const normalized = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-’']/g, ' ');

export async function communesData(value) {
  const query = value?.trim().replace(/\s+/g, ' ');
  if (!query || query.length > 95 || !/^[\p{L}\p{M}\d .’'()-]+$/u.test(query)) throw new RangeError('lieu');
  const [, postcode] = query.match(/\b(\d{5})\b/) ?? [];
  const name = postcode ? query.replace(postcode, '').trim() : query;
  const url = new URL('https://geo.api.gouv.fr/communes');
  url.search = new URLSearchParams({ fields: 'nom,mairie,centre,codesPostaux,codeDepartement', limit: '12' }).toString();
  if (postcode) url.searchParams.set('codePostal', postcode);
  else {
    url.searchParams.set('nom', name);
    url.searchParams.set('boost', 'population');
  }
  const data = await getJson(url);
  const places = data.filter(item => !postcode || !name || normalized(item.nom).includes(normalized(name)))
    .flatMap(item => {
      const [longitude, latitude] = item.mairie?.coordinates ?? item.centre?.coordinates ?? [];
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
      return [{ name: item.nom, postcode: postcode || item.codesPostaux?.[0] || item.codeDepartement,
        latitude, longitude }];
    });
  return { places: places.slice(0, 8) };
}

// Commune correspondant à une position (pour nommer « Autour de … » après la géolocalisation)
export async function communeAtData(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new RangeError('position');
  const url = new URL('https://geo.api.gouv.fr/communes');
  url.search = new URLSearchParams({ lat: lat.toFixed(3), lon: lon.toFixed(3), fields: 'nom,codesPostaux,codeDepartement' }).toString();
  const [item] = await getJson(url);
  return { place: item ? { name: item.nom, postcode: item.codesPostaux?.[0] || item.codeDepartement } : null };
}

// Églises catholiques autour d'un point, d'après OpenStreetMap (API Overpass, licence ODbL)
const notCatholic = /protestant|reformed|lutheran|evangelical|baptist|pentecostal|adventist|orthodox|anglican|methodist|mormon|jehovah|apostolic|armenian|coptic|old_catholic|new_apostolic/;

function distance(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const a = Math.sin((lat2 - lat1) * rad / 2) ** 2
    + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(a));
}

export function parseChurches(data, lat, lon) {
  const seen = new Set();
  return (data?.elements ?? []).flatMap(item => {
    const tags = item.tags ?? {};
    const latitude = item.lat ?? item.center?.lat;
    const longitude = item.lon ?? item.center?.lon;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
    const denomination = (tags.denomination ?? '').toLowerCase();
    if (denomination && notCatholic.test(denomination)) return [];
    if (tags.disused === 'yes' || tags['disused:amenity'] || tags.abandoned === 'yes') return [];
    const chapel = tags.building === 'chapel' || /chapelle|oratoire/i.test(tags.name ?? '');
    const name = tags.name || (chapel ? 'Chapelle' : 'Église');
    const street = [tags['addr:housenumber'], tags['addr:street'] ?? tags['addr:place']].filter(Boolean).join(' ');
    const city = [tags['addr:postcode'], tags['addr:city']].filter(Boolean).join(' ');
    const key = `${name}|${latitude.toFixed(3)}|${longitude.toFixed(3)}`;
    if (seen.has(key)) return [];
    seen.add(key);
    const website = tags.website || tags['contact:website'] || '';
    return [{
      name,
      kind: chapel ? 'chapelle' : 'église',
      latitude,
      longitude,
      distance: Math.round(distance(lat, lon, latitude, longitude)),
      address: [street, city].filter(Boolean).join(', '),
      website: /^https?:\/\//.test(website) ? website : '',
      phone: tags.phone || tags['contact:phone'] || '',
      times: tags.service_times || '',
      wheelchair: tags.wheelchair || '',
    }];
  }).sort((a, b) => a.distance - b.distance).slice(0, 15);
}

export async function churchesData(latitude, longitude, radius) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  const around = Math.min(Math.max(Number(radius) || 4000, 500), 15000);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new RangeError('position');
  const point = `${lat.toFixed(4)},${lon.toFixed(4)}`;
  const query = `[out:json][timeout:12];nwr["amenity"="place_of_worship"]["religion"="christian"](around:${around},${point});out center tags 80;`;
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: new URLSearchParams({ data: query }),
    signal: AbortSignal.timeout(14000),
  });
  if (!response.ok) throw new Error('Overpass indisponible');
  return { churches: parseChurches(await response.json(), lat, lon), radius: around };
}
