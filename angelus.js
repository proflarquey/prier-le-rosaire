// angelus.js — L'Angélus à 6 h, 12 h et 18 h (Regina Caeli au temps pascal)

import { liturgicalDay } from './liturgie.js';
import { prieres } from './contenu.js';
import { parisToday } from './saints.js';

const hours = [6, 12, 18];
const WINDOW = 45; // minutes pendant lesquelles le bandeau reste proposé
const hourNames = { 6: 'Il est 6 heures', 12: 'Il est midi', 18: 'Il est 18 heures' };
const byId = id => document.getElementById(id);

const ave = prieres.marie.text.join(' ');

const angelus = {
  title: 'L’Angélus',
  intro: 'Prière à la Vierge Marie qui fait mémoire de l’Incarnation, traditionnellement dite le matin, à midi et le soir.',
  lines: [
    ['V', 'L’ange du Seigneur apporta l’annonce à Marie,'],
    ['R', 'Et elle conçut du Saint-Esprit.'],
    ['Ave', ave],
    ['V', 'Voici la servante du Seigneur,'],
    ['R', 'Qu’il me soit fait selon votre parole.'],
    ['Ave', ave],
    ['V', 'Et le Verbe s’est fait chair,'],
    ['R', 'Et il a habité parmi nous.'],
    ['Ave', ave],
    ['V', 'Priez pour nous, sainte Mère de Dieu,'],
    ['R', 'Afin que nous soyons rendus dignes des promesses du Christ.'],
    ['Prions', 'Seigneur, répandez votre grâce dans nos âmes, afin qu’ayant connu par la voix de l’ange l’incarnation de Jésus-Christ, votre Fils, nous parvenions par sa passion et par sa croix à la gloire de sa résurrection. Par le même Jésus-Christ, notre Seigneur. Amen.'],
  ],
};

const reginaCaeli = {
  title: 'Regina Caeli',
  intro: 'Pendant le temps pascal, de Pâques à la Pentecôte, le Regina Caeli remplace l’Angélus.',
  lines: [
    ['', 'Reine du ciel, réjouissez-vous, alléluia,'],
    ['', 'Car celui que vous avez mérité de porter, alléluia,'],
    ['', 'Est ressuscité comme il l’a dit, alléluia.'],
    ['', 'Priez Dieu pour nous, alléluia.'],
    ['V', 'Soyez dans la joie et l’allégresse, Vierge Marie, alléluia,'],
    ['R', 'Car le Seigneur est vraiment ressuscité, alléluia.'],
    ['Prions', 'Dieu qui, par la résurrection de votre Fils, notre Seigneur Jésus-Christ, avez bien voulu réjouir le monde, faites, nous vous en prions, que par la Vierge Marie, sa Mère, nous parvenions aux joies de la vie éternelle. Par le même Jésus-Christ, notre Seigneur. Amen.'],
  ],
};

function prayerOfTheDay() {
  return liturgicalDay(parisToday()).season === 'paques' ? reginaCaeli : angelus;
}

function slotKey(now) {
  const hour = hours.find(h => {
    const minutes = (now.getHours() - h) * 60 + now.getMinutes();
    return minutes >= 0 && minutes < WINDOW;
  });
  return hour === undefined ? null : { hour, key: `rosaire:angelus:${parisToday()}-${hour}` };
}

function dismissed(key) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function dismiss(key) {
  try {
    localStorage.setItem(key, '1');
    // Ménage : on ne garde que les clés du jour.
    for (const old of Object.keys(localStorage)) {
      if (old.startsWith('rosaire:angelus:') && !old.includes(parisToday())) localStorage.removeItem(old);
    }
  } catch {
    // Le bandeau reviendra au prochain chargement.
  }
}

function fillDialog(prayer) {
  byId('angelus-title').textContent = prayer.title;
  byId('angelus-intro').textContent = prayer.intro;
  byId('angelus-lines').replaceChildren(...prayer.lines.map(([mark, text]) => {
    const p = document.createElement('p');
    if (mark === 'Ave') {
      p.className = 'angelus-ave';
      p.textContent = text;
    } else {
      if (mark) {
        const b = document.createElement('b');
        b.textContent = mark === 'Prions' ? 'Prions. ' : `${mark}/ `;
        p.append(b);
      }
      p.append(text);
      if (mark === 'R') p.className = 'angelus-response';
    }
    return p;
  }));
}

export function openAngelus() {
  fillDialog(prayerOfTheDay());
  const dialog = byId('angelus-dialog');
  dialog.showModal();
  dialog.scrollTop = 0;
  byId('angelus-title').focus({ preventScroll: true });
}

let shownKey;

function refresh() {
  const banner = byId('angelus-banner');
  const slot = slotKey(new Date());
  if (!slot || dismissed(slot.key)) {
    banner.hidden = true;
    shownKey = undefined;
    return;
  }
  if (shownKey === slot.key) return;
  shownKey = slot.key;
  const prayer = prayerOfTheDay();
  byId('angelus-banner-title').textContent = `${hourNames[slot.hour]} : c’est l’heure ${prayer === angelus ? 'de l’Angélus' : 'du Regina Caeli'}`;
  byId('angelus-open').textContent = `Prier ${prayer === angelus ? 'l’Angélus' : 'le Regina Caeli'}`;
  banner.hidden = false;
}

export function initAngelus() {
  byId('angelus-open').addEventListener('click', () => {
    if (shownKey) dismiss(shownKey);
    byId('angelus-banner').hidden = true;
    openAngelus();
  });
  byId('angelus-later').addEventListener('click', () => {
    if (shownKey) dismiss(shownKey);
    byId('angelus-banner').hidden = true;
  });
  document.querySelectorAll('[data-open-angelus]').forEach(button => button.addEventListener('click', openAngelus));
  refresh();
  setInterval(refresh, 30_000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
}
