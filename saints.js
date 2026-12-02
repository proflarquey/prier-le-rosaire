import { leapSaint, portraits, references } from './reperes.js';
import { getSaint } from './api.js';

const paris = 'Europe/Paris';
const dateParts = new Intl.DateTimeFormat('fr-FR', {
  timeZone: paris, year: 'numeric', month: '2-digit', day: '2-digit',
});

const cache = new Map();
const pending = new Map();

export function parisToday(now = new Date()) {
  const values = Object.fromEntries(dateParts.formatToParts(now).map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}


export function savedSaint(date) {
  return cache.get(date) ?? (date.endsWith('-02-29') ? leapSaint : portraits[date.slice(5)]);
}

function safeIllustration(value) {
  if (!value) return undefined;
  try {
    const link = new URL(value, references.nominis);
    if (link.hostname === 'nominis.cef.fr' && /^https?:$/.test(link.protocol)
        && /^\/images\/gallerie\/.+\.(?:jpe?g|png|gif|webp)$/i.test(link.pathname)) {
      return new URL(link.pathname, references.nominis).href;
    }
  } catch {
    // The window can use a symbolic motif.
  }
  return undefined;
}

function safeNominisLink(url) {
  try {
    const link = new URL(url, references.nominis);
    if (link.hostname === 'nominis.cef.fr' && /^https?:$/.test(link.protocol) && link.pathname.startsWith('/contenus/')) {
      return new URL(link.pathname, references.nominis).href;
    }
  } catch {
    // The attribution link is still available for incomplete records.
  }
  return references.nominis;
}

function parseNotice(html) {
  if (typeof html !== 'string' || !html.length) return { bio: '' };
  const template = document.createElement('template');
  template.innerHTML = html;
  const illustration = [...template.content.querySelectorAll('img')]
    .map(image => safeIllustration(image.getAttribute('src')))
    .find(Boolean);
  template.content.querySelectorAll('script, style, svg, iframe, img, template').forEach(element => element.remove());
  template.content.querySelectorAll('br').forEach(element => element.replaceWith(' '));
  const paragraphs = [...template.content.querySelectorAll('p')].map(p => p.textContent.trim().replace(/\s+/g, ' '));
  const text = paragraphs.find(p => p.length >= 50 && !/^(?:voir|illustration|à lire)/i.test(p))
    ?? paragraphs.find(p => p.length >= 25)
    ?? template.content.textContent.trim().replace(/\s+/g, ' ');
  const words = text.split(/\s+/);
  if (words.length <= 24) return { bio: text, illustration };
  const shortened = words.slice(0, 24).join(' ');
  const sentenceEnd = [...shortened.matchAll(/[.?!](?=\s|$)/g)].at(-1)?.index;
  const bio = sentenceEnd >= 48 ? shortened.slice(0, sentenceEnd + 1) : `${shortened.replace(/[,:;]$/, '')}…`;
  return { bio, illustration };
}

function suggestedPrayer(name, subtitle) {
  const quality = [
    [/martyr/i, 'donne-nous le courage de rester fidèles à l’Évangile dans l’épreuve'],
    [/missionnaire|évangélisateur/i, 'apprends-nous à annoncer l’Évangile avec douceur et courage'],
    [/évêque|pape|prêtre/i, 'donne à ton Église des pasteurs attentifs et apprends-nous à servir nos frères et sœurs'],
    [/moine|moniale|abbé|abbesse|religieus|ermite/i, 'fais grandir en nous la fidélité à la prière et l’attention aux autres'],
    [/fondateu|fondatrice/i, 'apprends-nous à reconnaître les besoins de nos frères et sœurs et à y répondre avec générosité'],
  ].find(([pattern]) => pattern.test(subtitle))?.[1] ?? 'fais grandir en nous la foi, l’espérance et la charité';
  if (/^(?:saints?|saintes?|bienheureu[xs]|bienheureuses?)\s/i.test(name)) {
    const person = name.replace(/^\p{Lu}/u, letter => letter.toLocaleLowerCase('fr-FR'));
    return `Seigneur, par l’intercession de ${person}, ${quality}. Amen.`;
  }
  if (/Marie|Notre-Dame|Vierge/i.test(name)) {
    return 'Seigneur, à l’exemple de Marie, apprends-nous à écouter ta parole et à la mettre en pratique. Sainte Marie, Mère de Dieu, prie pour nous. Amen.';
  }
  return 'Seigneur, accueille notre prière en ce jour. Donne-nous de grandir dans la foi, l’espérance et la charité. Amen.';
}


async function fetchSaint(date) {
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), 6500);
  try {
    const data = (await getSaint(date, request.signal)).figure;
    if (!data?.nom) return savedSaint(date);
    const source = safeNominisLink(data.lien);
    const notice = parseNotice(data.contenu);
    const fallback = portraits[date.slice(5)];
    const id = source.match(/\/saints?\/(\d+)\//)?.[1];
    const matchesPortrait = fallback && id === fallback.id;
    const figure = matchesPortrait ? { ...fallback, illustration: notice.illustration } : {
      id,
      name: data.nom,
      subtitle: data.description || '',
      ...notice,
      prayer: suggestedPrayer(data.nom, data.description || ''),
      url: source,
    };
    cache.set(date, figure);
    return figure;
  } finally {
    clearTimeout(timeout);
  }
}

export function loadSaint(date) {
  if (cache.has(date) || date.endsWith('-02-29')) return Promise.resolve(savedSaint(date));
  if (!pending.has(date)) pending.set(date, fetchSaint(date).finally(() => pending.delete(date)));
  return pending.get(date);
}
