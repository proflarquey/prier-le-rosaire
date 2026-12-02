import { bibleSource, passageHTML } from './bible.js';
import { getReadings } from './api.js';

const bible = 'https://www.aelf.org/bible/';
const aelf = 'https://www.aelf.org/';
const labels = {
  lecture_1: 'Première lecture', lecture_2: 'Deuxième lecture', psaume: 'Psaume', evangile: 'Évangile',
};
const books = new Set(('Gn Ex Lv Nb Dt Jos Jg Rt 1S 2S 1R 2R 1Ch 2Ch Esd Ne Tb Jdt Est 1M 2M '
  + 'Jb Ps Pr Qo Ct Sg Si Is Jr Lm Ba Ez Dn Os Jl Am Ab Jon Mi Na Ha So Ag Za Ml '
  + 'Mt Mc Lc Jn Ac Rm 1Co 2Co Ga Ep Ph Col 1Th 2Th 1Tm 2Tm Tt Phm He Jc 1P 2P 1Jn 2Jn 3Jn Jude Ap').split(' '));
const shortBooks = new Set(['Ab', 'Phm', '2Jn', '3Jn', 'Jude']);
const lectionary = {
  '2033-03-30': {
    feast: 'Mercredi de la quatrième semaine de Carême',
    link: '2019-04-03/romain/messe',
    readings: [['Première lecture', 'Is 49, 8–15', 'Is/49'], ['Évangile', 'Jn 5, 17–30', 'Jn/5']],
  },
  '2033-04-14': {
    feast: 'Jeudi saint · Messe du soir en mémoire de la Cène du Seigneur',
    link: '2022-04-14/romain/messe',
    readings: [
      ['Première lecture', 'Ex 12, 1–8.11–14', 'Ex/12'],
      ['Deuxième lecture', '1 Co 11, 23–26', '1Co/11'],
      ['Évangile', 'Jn 13, 1–15', 'Jn/13'],
    ],
  },
  '2033-10-08': {
    feast: 'Samedi de la 27ᵉ semaine du temps ordinaire · année impaire',
    link: '2019-10-12/romain/messe',
    readings: [['Première lecture', 'Jl 4, 12–21', 'Jl/4'], ['Évangile', 'Lc 11, 27–28', 'Lc/11']],
  },
};

const passages = {
  faith: ['Romains 8, 35–39', 'Rm/8', 'Qu’est-ce qui peut nous séparer de l’amour du Christ ? Saint Paul invite à garder confiance au cœur de l’épreuve.'],
  mission: ['Matthieu 28, 16–20', 'Mt/28', 'Jésus envoie ses disciples et leur promet sa présence. Comment porter cette parole autour de nous ?'],
  service: ['Matthieu 25, 31–40', 'Mt/25', 'Jésus s’identifie à ceux qui ont faim, qui sont malades ou étrangers. Ce passage invite à relire nos gestes de solidarité.'],
  shepherd: ['Jean 10, 11–16', 'Jn/10', 'L’image du bon pasteur invite à méditer la manière de prendre soin des autres.'],
  prayer: ['Luc 10, 38–42', 'Lc/10', 'Chez Marthe et Marie, Jésus invite à prendre le temps de l’écouter.'],
  mary: ['Luc 1, 39–56', 'Lc/1', 'À la Visitation, Marie partage sa joie et chante ce que Dieu accomplit pour les humbles.'],
  faithWorks: ['Michée 6, 6–8', 'Mi/6', 'Le prophète rappelle la justice, la bonté et l’humilité comme chemins de fidélité à Dieu.'],
};
const byId = id => document.getElementById(id);
let selectedDate;

export function readingLink(ref, fallback) {
  const parsed = ref.trim().match(/^(\d?\s*[A-Za-z]+)\s+(\d+)(?:\s*\(\d+\))?(?=\s*,|\b)/);
  if (!parsed) return fallback;
  const book = parsed[1].replace(/\s/g, '');
  if (!books.has(book) || Number(parsed[2]) < 1) return fallback;
  return `${bible}${book}/${shortBooks.has(book) ? 1 : parsed[2]}`;
}

function renderReferences(readings) {
  byId('aelf-readings').replaceChildren(...readings.map(([label, ref, href]) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = href;
    link.rel = 'noopener noreferrer';
    link.textContent = ref;
    item.append(`${label} · `, link);
    return item;
  }));
}

// ---- Textes complets du jour (API AELF via le serveur du Rosaire) ----

const cachePrefix = 'rosaire:lectures:';
const memory = new Map();

function typeLabel(type) {
  if (labels[type]) return labels[type];
  if (/^lecture_\d+$/.test(type)) return 'Lecture';
  if (/^psaume/.test(type)) return 'Psaume';
  return { cantique: 'Cantique', sequence: 'Séquence', epitre: 'Épître' }[type] ?? 'Lecture';
}

function stored(date) {
  try {
    const value = JSON.parse(localStorage.getItem(cachePrefix + date));
    return value?.masses ? value : null;
  } catch {
    return null;
  }
}

function store(date, data) {
  try {
    localStorage.setItem(cachePrefix + date, JSON.stringify(data));
    // On ne garde que les dix derniers jours consultés.
    const keys = Object.keys(localStorage).filter(key => key.startsWith(cachePrefix)).sort();
    for (const key of keys.slice(0, -10)) localStorage.removeItem(key);
  } catch {
    // Stockage plein ou indisponible : les textes restent affichés pour cette visite.
  }
}

// Charge une journée liturgique une seule fois, même si plusieurs parties de l'appli la demandent.
export function loadDay(date) {
  if (memory.has(date)) return memory.get(date);
  const request = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const data = await getReadings(date, controller.signal);
      if (Array.isArray(data.masses) && data.masses.length) store(date, data);
      return data;
    } catch (error) {
      const saved = stored(date);
      memory.delete(date);
      if (saved) return { ...saved, offline: true };
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  })();
  memory.set(date, request);
  return request;
}

const allowed = new Set(['P', 'BR', 'EM', 'I', 'STRONG', 'B', 'SUP', 'SUB', 'SMALL']);
const dropped = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'SVG', 'MATH', 'IMG', 'VIDEO', 'AUDIO', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT', 'LINK', 'META']);

// N'accepte que la mise en forme du texte : aucun attribut, aucun lien, aucun script.
export function cleanHTML(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const walk = parent => {
    for (const node of [...parent.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE) continue;
      if (node.nodeType !== Node.ELEMENT_NODE || dropped.has(node.tagName)) {
        node.remove();
        continue;
      }
      walk(node);
      if (allowed.has(node.tagName)) {
        for (const attribute of [...node.attributes]) node.removeAttribute(attribute.name);
      } else {
        node.replaceWith(...node.childNodes);
      }
    }
  };
  walk(template.content);
  return template.content;
}

function block(className, html) {
  const element = document.createElement('div');
  element.className = className;
  element.append(cleanHTML(html));
  return element;
}

function renderReading(reading, open) {
  const details = document.createElement('details');
  details.className = `reading reading-${reading.type.replace(/_\d+$/, '')}`;
  details.open = open;
  const summary = document.createElement('summary');
  const label = document.createElement('span');
  label.className = 'reading-label';
  label.textContent = typeLabel(reading.type);
  summary.append(label);
  if (reading.ref) {
    const ref = document.createElement('span');
    ref.className = 'reading-ref';
    ref.textContent = reading.ref;
    summary.append(ref);
  }
  details.append(summary);
  if (reading.intro) details.append(block('reading-intro', reading.intro));
  if (reading.title) details.append(block('reading-title', reading.title));
  if (reading.refrain) details.append(block('reading-refrain', reading.refrain));
  if (reading.verse) {
    const verse = block('reading-verse', reading.verse);
    if (reading.verseRef) {
      const small = document.createElement('small');
      small.textContent = reading.verseRef;
      verse.append(small);
    }
    details.append(verse);
  }
  if (reading.html) details.append(block('reading-text', reading.html));
  return details;
}

function renderMass(mass) {
  const container = byId('aelf-texts');
  const readings = mass.readings.filter(reading => reading.html || reading.refrain);
  container.replaceChildren(...readings.map((reading, i) =>
    renderReading(reading, readings.length <= 4 || reading.type === 'evangile' || i === 0)));
}

function renderTexts(data, date) {
  const tabs = byId('aelf-masses');
  const masses = (data.masses ?? []).filter(mass => mass.readings?.length);
  tabs.replaceChildren();
  tabs.hidden = masses.length < 2;
  if (!masses.length) {
    byId('aelf-texts').replaceChildren();
    return false;
  }
  masses.forEach((mass, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = mass.name || `Messe ${i + 1}`;
    button.setAttribute('aria-pressed', String(i === 0));
    button.addEventListener('click', () => {
      tabs.querySelectorAll('button').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
      renderMass(mass);
    });
    tabs.append(button);
  });
  renderMass(masses[0]);
  byId('aelf-credit').hidden = false;
  byId('aelf-credit-link').href = `${aelf}${date}/france/messe`;
  return true;
}

export async function showReadings(date) {
  if (date === selectedDate) return;
  selectedDate = date;
  const context = byId('aelf-context');
  const source = byId('aelf-day');
  const publishedLink = `${aelf}${date}/france/messe`;
  const known = lectionary[date];
  byId('aelf-texts').replaceChildren();
  byId('aelf-masses').hidden = true;
  byId('aelf-credit').hidden = true;
  byId('aelf-readings').hidden = false;
  source.href = known ? aelf + known.link : publishedLink;
  source.textContent = known ? 'Voir les mêmes lectures dans le lectionnaire AELF' : 'Lire les textes sur l’AELF';
  if (known) {
    context.textContent = known.feast;
    renderReferences(known.readings.map(([label, ref, path]) => [label, ref, bible + path]));
    return;
  }
  renderReferences([]);
  context.textContent = 'Chargement des textes…';
  try {
    const data = await loadDay(date);
    if (date !== selectedDate) return;
    context.textContent = [data.day, data.feast && data.feast !== 'de la férie' ? data.feast : '']
      .filter(Boolean).join(' · ') || 'Calendrier liturgique pour la France';
    if (data.offline) context.textContent += ' · hors connexion';
    if (renderTexts(data, date)) {
      byId('aelf-readings').hidden = true;
      return;
    }
    const readings = (data.references ?? []).filter(reading => labels[reading.type] && reading.ref);
    const unique = [...new Map(readings.map(reading => [reading.ref, reading])).values()];
    renderReferences(unique.slice(0, 10).map(reading => [labels[reading.type], reading.ref, readingLink(reading.ref, publishedLink)]));
  } catch {
    if (date !== selectedDate) return;
    selectedDate = undefined;
    context.textContent = 'Les textes de cette date sont à lire sur l’AELF.';
  }
}

export function showMeditation(figure) {
  const panel = byId('saint-meditation');
  panel.hidden = !figure;
  if (!figure) return;
  let reading = passages.faithWorks;
  if (figure.id === '888') reading = passages.service;
  else if (/martyr/i.test(figure.subtitle)) reading = passages.faith;
  else if (/Notre-Dame|Vierge|Marie/i.test(figure.name)) reading = passages.mary;
  else if (/missionnaire|évangélisateur/i.test(figure.subtitle)) reading = passages.mission;
  else if (/évêque|pape|prêtre/i.test(figure.subtitle)) reading = passages.shepherd;
  else if (/moine|moniale|religieus|ermite/i.test(figure.subtitle)) reading = passages.prayer;
  const [ref, chapter, note] = reading;
  byId('saint-meditation-note').textContent = note;
  const passage = byId('saint-meditation-passage');
  passage.querySelector('summary b').textContent = ref;
  passage.querySelector('.passage-body').innerHTML = passageHTML(ref);
  byId('saint-meditation-link').textContent = `${bibleSource} · Traduction liturgique sur l’AELF`;
  byId('saint-meditation-link').href = bible + chapter;
}
