import './messes.js';
import { openNews } from './actualites.js';
import { prieres, semaine, series, signe, sources } from './contenu.js';
import { initCalendar, openCalendar } from './calendrier.js';
import { initWindow } from './verriere.js';
import { accompany } from './accompagnement.js';
import { initAngelus } from './angelus.js';
import { bibleSource, passageHTML } from './bible.js';

const byId = id => document.getElementById(id);
const modes = [...document.querySelectorAll('[data-mode]')];
const navigation = [...document.querySelectorAll('[data-nav]')];
const progress = byId('progress');
const prayerContent = byId('prayer-content');
const next = byId('next');
const previous = byId('previous');
const beadLayer = byId('bead-layer');
const mobile = matchMedia('(max-width: 690px)');
const dialogue = byId('restart-dialog');
const intro = [
  { prayer: 'credo', bead: 'cross', note: 'Signe de la croix, puis Je crois en Dieu' },
  { prayer: 'pere', bead: 'intro-1', note: 'Sur le premier gros grain' },
  ...['La foi', 'L’espérance', 'La charité'].map((virtue, i) => ({
    prayer: 'marie', bead: `intro-${i + 2}`, note: `${i + 1} sur 3 · ${virtue}`,
  })),
  { prayer: 'gloire', bead: 'medal', note: 'Avant la première dizaine' },
];
const end = { prayer: 'fin', bead: 'medal', note: 'Signe de la croix' };

function localDateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

let today = new Date();
let dayKey = localDateKey(today);
let daySeries = semaine[today.getDay()][1];
let mode = 'jour';
let selectedSeries = daySeries;
let libraryFilter = -1;
let session = [];
let stepIndex = 0;
let view = 'prier';
let panelSeries = -1;

function storageKey() {
  const part = mode === 'jour' ? dayKey : mode === 'complet' ? 'complet' : series[selectedSeries].key;
  return `rosaire:v1:${part}`;
}

function remember() {
  try {
    localStorage.setItem(storageKey(), String(stepIndex));
  } catch {
    // The prayer remains usable when local storage is unavailable.
  }
}

function recalled() {
  try {
    const saved = Number(localStorage.getItem(storageKey()));
    if (Number.isInteger(saved) && saved >= 0 && saved < session.length) return saved;
  } catch {
    // A session can start without saved progress.
  }
  return 0;
}

function buildSession(activeSeries) {
  const steps = [...intro];
  for (const group of activeSeries) {
    for (let decade = 0; decade < series[group].mysteres.length; decade++) {
      steps.push({ prayer: 'pere', bead: `d${decade}-0`, group, decade, grain: 0 });
      for (let grain = 1; grain <= 10; grain++) {
        steps.push({ prayer: 'marie', bead: `d${decade}-${grain}`, group, decade, grain });
      }
      steps.push({ prayer: 'gloire', bead: `d${decade}-11`, group, decade, grain: 11 });
    }
  }
  return [...steps, end, { prayer: 'done' }];
}

function groupAt(index) {
  const step = session[index];
  if (step.group !== undefined) return step.group;
  if (mode === 'complet') return index < intro.length ? 0 : series.length - 1;
  return mode === 'jour' ? daySeries : selectedSeries;
}

function start(newMode, group) {
  mode = newMode;
  if (group !== undefined) selectedSeries = group;
  const active = mode === 'complet' ? series.map((_, i) => i) : [mode === 'jour' ? daySeries : selectedSeries];
  session = buildSession(active);
  stepIndex = recalled();
  panelSeries = -1;
  paint();
}

function goTo(index, { focus = false } = {}) {
  if (index < 0 || index >= session.length) return;
  stepIndex = index;
  remember();
  paint();
  accompany(session[index]);
  if (focus) showPrayer();
}

function showPrayer() {
  const panel = prayerContent.closest('.prayer-panel');
  if (mobile.matches || panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start' });
  prayerContent.querySelector('h2')?.focus({ preventScroll: true });
}

function updateDay() {
  const nextDate = new Date();
  const nextKey = localDateKey(nextDate);
  if (nextKey === dayKey) return;
  today = nextDate;
  dayKey = nextKey;
  daySeries = semaine[today.getDay()][1];
  paintCalendar();
  if (mode === 'jour') start('jour');
}

function paintCalendar() {
  byId('today-date').textContent = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(today);
  byId('today-mode').textContent = series[daySeries].label;
  byId('week-table').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(day => {
    const [label, group] = semaine[day];
    const current = day === today.getDay() ? ' aria-current="date"' : '';
    return `<tr${current}><th scope="row">${label}</th><td>${series[group].label}</td></tr>`;
  }).join('');
}

function bibleList(mystery) {
  const tradition = mystery.tradition ? `<p class="tradition">${mystery.tradition}
    <a class="source-link" href="${sources.cec}" target="_blank" rel="noopener noreferrer">Compendium, § 196</a></p>` : '';
  return `${tradition}<ul class="bible-list">${mystery.bible.map((ref, i) => `<li>
    <details class="bible-passage"${!mystery.tradition && i === 0 ? ' open' : ''}>
      <summary><b>${ref.label}</b><span>${ref.caption}</span>
        ${!mystery.tradition && i === 0 ? '<span class="passage-kind">Passage principal</span>' : ''}</summary>
      ${passageHTML(ref.label)}
    </details>
  </li>`).join('')}</ul>
  <p class="bible-credit">${bibleSource} · <a class="source-link" href="${mystery.bible[0].url}" target="_blank" rel="noopener noreferrer">Traduction liturgique sur l’AELF</a></p>`;
}

function prayerText(prayer) {
  return `<div class="prayer-text">${prayer.text.map(text => `<p>${text}</p>`).join('')}</div>`;
}

function optionalPrayer(name, label) {
  return `<details class="optional-prayer"><summary>${label} · facultatif</summary>${prayerText(prieres[name])}</details>`;
}

function mysteryBox(mystery, expanded) {
  return `<section class="mystery-box">
    <h3>${mystery.nom}</h3>
    ${expanded ? `<p>${mystery.meditation}</p>` : ''}
    <details><summary>${expanded ? 'Lire les passages de la Bible' : 'Méditation et lectures bibliques'}</summary>
      ${expanded ? '' : `<p>${mystery.meditation}</p>`}${bibleList(mystery)}
    </details>
  </section>`;
}

function renderPrayer(step, mystery) {
  const title = text => `<h2 class="prayer-title" tabindex="-1">${text}</h2>`;
  if (step.prayer === 'done') {
    const label = mode === 'complet' ? 'Rosaire terminé' : 'Chapelet terminé';
    return `<div class="prayer-kicker">Amen</div>${title(label)}
      <p class="prayer-subtitle">Prenez un instant de silence pour conclure votre temps de prière.</p>`;
  }
  if (step.prayer === 'fin') {
    return `<div class="prayer-kicker">Conclusion</div>${title('Signe de la croix')}
      <p class="prayer-subtitle">Vous pouvez dire le Salve Regina, puis faire le signe de la croix.</p>
      ${optionalPrayer('salve', 'Salut, ô Reine')}
      <div class="prayer-text prayer-text-block"><p>${signe}</p></div>`;
  }

  const prayer = prieres[step.prayer];
  const kicker = step.note ?? (step.grain === 0 ? 'Sur le gros grain' : step.grain === 11 ? 'Fin de la dizaine' : `Petit grain ${step.grain} sur 10`);
  if (step.prayer === 'credo') {
    return `<div class="prayer-kicker">Sur le crucifix</div>${title(prayer.title)}
      <p class="prayer-subtitle">${prayer.alias}</p>
      <div class="prayer-text-block">
        <div class="cross-sign prayer-text"><strong>Signe de la croix</strong><p>${signe}</p></div>
        ${prayerText(prayer)}
      </div>`;
  }

  return `<div class="prayer-kicker">${kicker}</div>${title(prayer.title)}
    ${mystery && step.grain === 0 ? mysteryBox(mystery, true) : ''}
    <div class="prayer-text-block">${prayerText(prayer)}</div>
    ${mystery && step.grain !== 0 ? mysteryBox(mystery, false) : ''}
    ${step.grain === 11 ? optionalPrayer('fatima', 'Ô mon Jésus') : ''}`;
}

const cross = { id: 'cross', x: 210, y: 367, form: 'cross' };
const medal = { id: 'medal', x: 210, y: 268, form: 'medal' };
const stem = [cross,
  { id: 'intro-1', x: 210, y: 333, form: 'large' },
  { id: 'intro-2', x: 210, y: 313, form: 'small' },
  { id: 'intro-3', x: 210, y: 300, form: 'small' },
  { id: 'intro-4', x: 210, y: 286, form: 'small' },
  medal,
];

function loopPoint(deg) {
  const angle = deg * Math.PI / 180;
  return { x: 210 - 142 * Math.sin(angle), y: 151 + 117 * Math.cos(angle) };
}

const circleBeads = Array.from({ length: 5 }, (_, decade) => {
  const relative = [0, 7, 12.35, 17.7, 23.05, 28.4, 33.75, 39.1, 44.45, 49.8, 55.15, 62];
  return relative.map((angle, grain) => ({
    id: `d${decade}-${grain}`, ...loopPoint(11 + decade * 69 + angle),
    form: grain === 0 ? 'large' : grain === 11 ? 'close-decade' : 'small',
  }));
}).flat();

const beadPoints = [...stem, ...circleBeads];

function drawChain() {
  const canvas = byId('rosary-figure').querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(2, 2);

  ctx.beginPath();
  ctx.ellipse(210, 151, 142, 117, 0, 0, 2 * Math.PI);
  ctx.moveTo(210, 268);
  ctx.lineTo(210, 348);
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.8;
  ctx.strokeStyle = '#160a0d';
  ctx.stroke();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = '#9b6b43';
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([.7, 4.1]);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#e2bb7dba';
  ctx.stroke();
  ctx.restore();
}

function beadLabel(step) {
  if (step.prayer === 'fin') return 'Médaille · Signe de croix final';
  const base = prieres[step.prayer].title;
  if (step.prayer === 'credo') return 'Croix · Signe de la croix, puis Je crois en Dieu';
  if (step.group === undefined) return `${step.note} · ${base}`;
  const mystery = series[step.group].mysteres[step.decade].nom;
  if (step.grain === 0) return `Gros grain · ${mystery} · ${base}`;
  if (step.grain === 11) return `Fin de la dizaine · ${mystery} · ${base}`;
  return `Grain ${step.grain} sur 10 · ${mystery} · ${base}`;
}

function indexForBead(id, group) {
  if (id === 'medal' && (session[stepIndex].prayer === 'fin' || session[stepIndex].prayer === 'done')) return session.length - 2;
  return session.findIndex(step => step.bead === id && (step.group === undefined || step.group === group));
}

function buildBeadButtons() {
  beadLayer.innerHTML = beadPoints.map(({ id, form, x, y }) =>
    `<button type="button" class="bead ${form}" data-bead="${id}" style="left:${x / 4.2}%;top:${y / 4}%" tabindex="-1"></button>`
  ).join('');
}

function paintRosary(group, step) {
  const current = series[group];
  byId('series-heading').textContent = current.label;
  byId('series-counter').textContent = mode === 'complet' ? `Série ${group + 1} sur 4` : '5 dizaines';
  byId('series-name').textContent = current.court;
  byId('series-theme').textContent = current.theme;
  byId('series-symbol').textContent = current.signe;

  for (const button of beadLayer.children) {
    const id = button.dataset.bead;
    const selected = id === step.bead;
    const label = beadLabel(session[indexForBead(id, group)]);
    if (button.title !== label) {
      button.title = label;
      button.setAttribute('aria-label', label);
    }
    button.tabIndex = selected || (step.prayer === 'done' && id === 'medal') ? 0 : -1;
    if (selected) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
}

function paintOverview(group, activeDecade) {
  if (group !== panelSeries) {
    panelSeries = group;
    byId('overview-title').textContent = mode === 'complet' ? 'Les mystères de cette série' : 'Les mystères de ce chapelet';
    byId('series-jumps').innerHTML = mode === 'complet' ? series.map((item, i) =>
      `<button type="button" data-jump-series="${i}" aria-pressed="${group === i}">${item.court}</button>`
    ).join('') : '';
    byId('decade-jumps').innerHTML = series[group].mysteres.map((mystery, i) => `<li>
      <button type="button" data-decade="${i}"><b aria-hidden="true">${['I', 'II', 'III', 'IV', 'V'][i]}</b><span>${mystery.nom}</span></button>
    </li>`).join('');
  }
  for (const button of byId('decade-jumps').querySelectorAll('button')) {
    if (Number(button.dataset.decade) === activeDecade) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
}

function paint() {
  const step = session[stepIndex];
  const group = groupAt(stepIndex);
  const mystery = series[group].mysteres[step.decade];
  const done = step.prayer === 'done';
  const closing = step.prayer === 'fin';
  const count = session.length - 1;
  const decadeCount = mode === 'complet' ? 20 : 5;
  const decade = step.decade === undefined ? 0 : (mode === 'complet' ? group * 5 : 0) + step.decade + 1;

  modes.forEach(button => button.setAttribute('aria-pressed', String(mode === button.dataset.mode)));
  byId('step-section').textContent = done ? 'Prière achevée' : closing ? 'Conclusion' : decade ? `Dizaine ${decade} sur ${decadeCount}` : 'Introduction';
  byId('step-counter').textContent = done ? 'Terminé' : `Étape ${stepIndex + 1} sur ${count}`;
  progress.max = count;
  progress.value = stepIndex;
  prayerContent.innerHTML = renderPrayer(step, mystery);
  byId('announce').textContent = done ? 'Prière terminée' : `${byId('step-section').textContent}. ${mystery ? `${mystery.nom}. ` : ''}${step.prayer === 'fin' ? 'Signe de la croix' : prieres[step.prayer].title}.${step.prayer === 'marie' ? ` ${step.note ?? `Grain ${step.grain} sur 10`}.` : ''}`;

  previous.disabled = stepIndex === 0;
  next.textContent = done ? 'Reprendre au début' : closing ? 'Terminer la prière'
    : step.grain === 11 && step.decade === 4 && mode === 'complet' && group < 3 ? 'Série suivante'
    : step.grain === 11 && step.decade === 4 ? 'Conclure' : 'Étape suivante';

  paintRosary(group, step);
  paintOverview(group, step.decade);
}

function paintLibrary() {
  const filters = [{ court: 'Toutes les séries' }, ...series];
  byId('library-filter').innerHTML = filters.map((item, i) => `<button type="button" data-filter="${i - 1}" aria-pressed="${i - 1 === libraryFilter}">${item.court}</button>`).join('');
  byId('series-library').innerHTML = series.map((item, i) => `<section class="paper" data-library-series="${i}">
    <div class="library-heading" data-series="${item.key}">
      <span class="library-symbol" aria-hidden="true">${item.signe}</span>
      <div><h2>${item.label}</h2><p>${item.jours} · ${item.theme}</p></div>
    </div>
    <div class="library-body">
      ${item.mysteres.map((mystery, j) => `<details>
        <summary>${j + 1}. ${mystery.nom}</summary>
        <p class="meditation">${mystery.meditation}</p>${bibleList(mystery)}
      </details>`).join('')}
      <button type="button" class="button back" data-pray-series="${i}">Prier cette série</button>
    </div>
  </section>`).join('');
}

function filterLibrary(filter) {
  libraryFilter = filter;
  byId('library-filter').querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(Number(button.dataset.filter) === filter));
  });
  byId('series-library').querySelectorAll('[data-library-series]').forEach(section => {
    section.hidden = filter >= 0 && Number(section.dataset.librarySeries) !== filter;
  });
}

// Sur téléphone, les onglets tiennent sur une ligne qui défile : on garde l'onglet actif en vue.
function showActiveTab() {
  const bar = document.querySelector('.top-inner nav');
  const active = bar?.querySelector('[aria-current]');
  if (!bar || !active || bar.scrollWidth <= bar.clientWidth) return;
  const left = active.offsetLeft - bar.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2;
  bar.scrollTo({ left: Math.max(0, left), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
const tabBar = document.querySelector('.top-inner nav');
tabBar?.addEventListener('scroll', () => {
  tabBar.classList.toggle('au-bout', tabBar.scrollLeft + tabBar.clientWidth >= tabBar.scrollWidth - 4);
}, { passive: true });

function route(focus = true) {
  const hash = location.hash.slice(1);
  if (hash === 'contenu') return;
  const views = ['prier', 'mysteres', 'calendrier', 'messes', 'actualites', 'guide'];
  view = ['2033', 'saint', 'lectures'].includes(hash) ? 'calendrier' : views.includes(hash) ? hash : 'prier';
  for (const name of views) byId(`view-${name}`).hidden = name !== view;
  navigation.forEach(link => {
    if (link.dataset.nav === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  showActiveTab();
  if (focus && hash !== '2033' && hash !== 'lectures') {
    window.scrollTo(0, 0);
    byId(`titre-${view}`).focus({ preventScroll: true });
  }
  if (view === 'calendrier') openCalendar(hash);
  if (view === 'actualites') openNews();
}

function jumpDecade(group, decade) {
  goTo(session.findIndex(step => step.group === group && step.decade === decade), { focus: true });
}

modes.forEach(button => button.addEventListener('click', () => {
  updateDay();
  start(button.dataset.mode);
}));
previous.addEventListener('click', () => goTo(stepIndex - 1));
next.addEventListener('click', () => {
  if (session[stepIndex].prayer === 'done') goTo(0, { focus: true });
  else goTo(stepIndex + 1);
});
byId('read-current').addEventListener('click', showPrayer);
byId('show-rosary').addEventListener('click', () => {
  byId('rosary-panel').scrollIntoView({ block: 'start' });
  beadLayer.querySelector('[tabindex="0"]')?.focus({ preventScroll: true });
});
byId('restart').addEventListener('click', () => {
  dialogue.returnValue = '';
  dialogue.showModal();
});
dialogue.addEventListener('close', () => {
  if (dialogue.returnValue === 'restart') goTo(0, { focus: true });
});
function pointedBead(event) {
  const bounds = beadLayer.getBoundingClientRect();
  let nearest;
  let smallest = 17;
  for (const bead of beadPoints) {
    const x = bounds.left + bead.x * bounds.width / 420;
    const y = bounds.top + bead.y * bounds.height / 400;
    const distance = Math.hypot(event.clientX - x, event.clientY - y);
    if (distance < smallest) {
      smallest = distance;
      nearest = bead.id;
    }
  }
  return nearest;
}

beadLayer.addEventListener('click', event => {
  const button = event.target.closest('[data-bead]');
  const id = (event.detail > 0 ? pointedBead(event) : undefined) ?? button?.dataset.bead;
  if (id) goTo(indexForBead(id, groupAt(stepIndex)), { focus: mobile.matches });
});
beadLayer.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const buttons = [...beadLayer.children];
  const current = buttons.indexOf(event.target);
  const offset = event.key === 'ArrowLeft' ? -1 : 1;
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (current + offset + buttons.length) % buttons.length;
  event.preventDefault();
  buttons[index].focus();
});
byId('decade-jumps').addEventListener('click', event => {
  const button = event.target.closest('[data-decade]');
  if (button) jumpDecade(groupAt(stepIndex), Number(button.dataset.decade));
});
byId('series-jumps').addEventListener('click', event => {
  const button = event.target.closest('[data-jump-series]');
  if (button) jumpDecade(Number(button.dataset.jumpSeries), 0);
});
byId('library-filter').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (button) filterLibrary(Number(button.dataset.filter));
});
byId('series-library').addEventListener('click', event => {
  const button = event.target.closest('[data-pray-series]');
  if (!button) return;
  start('libre', Number(button.dataset.praySeries));
  location.hash = 'prier';
});
window.addEventListener('hashchange', () => route());
window.addEventListener('focus', updateDay);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateDay();
});
setInterval(updateDay, 60_000);

byId('source-list').innerHTML = [
  [sources.vatican, 'Saint-Siège · Les mystères du saint Rosaire'],
  [sources.lettre, 'Jean-Paul II · Rosarium Virginis Mariae, notamment §§ 19–23 et 29–38'],
  [sources.guide, 'Diocèse de Paris · Comment réciter le chapelet'],
  [sources.aelf, 'AELF · Bible de la liturgie catholique en français'],
  [sources.cec, 'Compendium du Catéchisme de l’Église catholique, § 196'],
].map(([url, label]) => `<li><a class="source-link" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a></li>`).join('');

drawChain();
buildBeadButtons();
paintCalendar();
paintLibrary();
start('jour');
initCalendar();
initWindow();
initAngelus();
route(false);
