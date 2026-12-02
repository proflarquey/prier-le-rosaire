// api.js — Chaque donnée passe d'abord par le serveur du Rosaire (/api/...).
// Sans serveur (GitHub Pages, par exemple), l'appli interroge directement la source.

import { churchesData, communeAtData, communesData, readingsData, saintData } from './donnees.js';

let serverAvailable;

async function fromServer(path, signal) {
  if (serverAvailable === false) return undefined;
  let response;
  try {
    response = await fetch(path, { signal });
  } catch (error) {
    if (signal?.aborted || serverAvailable) throw error;
    serverAvailable = false;
    return undefined;
  }
  if (!(response.headers.get('content-type') ?? '').includes('json')) {
    // Page HTML ou 404 de l'hébergeur : il n'y a pas de serveur ici.
    serverAvailable = false;
    return undefined;
  }
  serverAvailable = true;
  if (!response.ok) throw new Error(`Service indisponible (${response.status})`);
  return response.json();
}

async function load(path, direct, signal) {
  const data = await fromServer(path, signal);
  return data !== undefined ? data : direct();
}

export const getReadings = (date, signal) =>
  load(`./api/lectures?date=${encodeURIComponent(date)}`, () => readingsData(date), signal);
export const getSaint = (date, signal) =>
  load(`./api/saint?date=${encodeURIComponent(date)}`, () => saintData(date), signal);
export const getCommunes = (query, signal) =>
  load(`./api/communes?lieu=${encodeURIComponent(query)}`, () => communesData(query), signal);
export const getCommuneAt = (latitude, longitude, signal) =>
  load(`./api/communes?lat=${latitude}&lon=${longitude}`, () => communeAtData(latitude, longitude), signal);
export const getChurches = (latitude, longitude, radius, signal) =>
  load(`./api/eglises?lat=${latitude.toFixed(4)}&lon=${longitude.toFixed(4)}&rayon=${radius}`,
    () => churchesData(latitude, longitude, radius), signal);
