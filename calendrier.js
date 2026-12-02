import { showMeditation, showReadings } from './lectures.js';
import { reperes } from './reperes.js';
import { loadSaint, parisToday, savedSaint } from './saints.js';

const byId = id => document.getElementById(id);
const prettyDate = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
});
const formatNumber = new Intl.NumberFormat('fr-FR');
let displayedDate;
let followsToday = true;
let activeRequest;
let timers;

function dateLabel(date) {
  return prettyDate.format(new Date(`${date}T12:00:00Z`));
}

function capitalized(text) {
  return text[0].toLocaleUpperCase('fr-FR') + text.slice(1);
}

function setSaint(figure, date) {
  showMeditation(figure);
  byId('saint-status').hidden = true;
  byId('saint-date-label').textContent = capitalized(dateLabel(date));
  byId('saint-name').textContent = figure.name;
  byId('saint-subtitle').textContent = figure.subtitle;
  const bio = byId('saint-bio');
  bio.textContent = figure.bio;
  bio.hidden = !figure.bio;
  byId('saint-prayer').textContent = figure.prayer;
  byId('saint-source').href = figure.url;
  byId('saint-display').hidden = false;
}

function saintMessage(message, date) {
  showMeditation(undefined);
  byId('saint-display').hidden = true;
  const status = byId('saint-status');
  status.textContent = message;
  status.hidden = false;
  byId('saint-section').textContent = date === parisToday() ? 'Saint du jour' : 'Saint de la date';
}

async function selectDate(date, follow = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(`${date}T12:00:00Z`))) return;
  followsToday = follow;
  if (date === displayedDate && activeRequest) return;
  displayedDate = date;
  void showReadings(date);
  byId('saint-date').value = date;
  byId('saint-section').textContent = date === parisToday() ? 'Saint du jour' : 'Saint de la date';
  const fallback = savedSaint(date);
  if (fallback) setSaint(fallback, date);
  else saintMessage('Chargement du saint de la date…', date);

  const request = loadSaint(date);
  activeRequest = request;
  try {
    const figure = await request;
    if (activeRequest !== request) return;
    if (figure) setSaint(figure, date);
    else saintMessage('Nominis ne propose pas de saint principal pour cette date.', date);
  } catch {
    if (activeRequest === request && !fallback) {
      saintMessage('La fiche n’a pas pu être chargée. Réessayez avec la date sélectionnée ou consultez le calendrier de Nominis.', date);
      const retry = Object.assign(document.createElement('button'), {
        type: 'button', className: 'button back', textContent: 'Réessayer',
      });
      retry.addEventListener('click', () => selectDate(date, followsToday));
      byId('saint-status').append(' ', retry);
    }
  } finally {
    if (activeRequest === request) activeRequest = undefined;
  }
}

function renderAnniversaries() {
  byId('anniversary-grid').innerHTML = reperes.map(item => `
    <article class="paper anniversary-card">
      <header class="anniversary-card-head">
        <span class="eclipse-icon ${item.astre}" aria-hidden="true"></span>
        <div><h3><time datetime="${item.date}">${capitalized(dateLabel(item.date))}</time></h3>
        <p>${item.eclipse}</p></div>
      </header>
      <div class="countdown" role="timer" aria-label="Compte à rebours jusqu’au ${dateLabel(item.date)}" data-countdown="${item.date}">
        <div class="countdown-units">
          ${['Jours', 'Heures', 'Min', 'Sec'].map(unit => `<span><b>–</b><small>${unit}</small></span>`).join('')}
        </div>
        <p class="countdown-state" hidden></p>
      </div>
      <div class="anniversary-content">
        <dl>
          <div><dt>Astronomie · ${item.heure}</dt><dd>${item.ciel}</dd></div>
          <div><dt>Calendrier catholique</dt><dd>${item.catholique}</dd></div>
          <div><dt>Calendrier juif</dt><dd>${item.juif}</dd></div>
        </dl>
        <button type="button" class="button back" data-saint-date="${item.date}">Saint de cette date</button>
        <details><summary>Sources</summary><ul>${item.sources.map(([label, url]) =>
          `<li><a class="source-link" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a></li>`
        ).join('')}</ul></details>
      </div>
    </article>
  `).join('');
  timers = [...document.querySelectorAll('[data-countdown]')].map(card => ({
    date: card.dataset.countdown,
    start: Date.parse(`${card.dataset.countdown}T00:00:00+02:00`),
    panel: card.querySelector('.countdown-units'),
    state: card.querySelector('.countdown-state'),
    units: [...card.querySelectorAll('b')],
  }));
}

export function remainingTime(start, now) {
  const seconds = Math.ceil((start - now) / 1000);
  if (seconds <= 0) return null;
  return [
    Math.floor(seconds / 86400),
    Math.floor(seconds % 86400 / 3600),
    Math.floor(seconds % 3600 / 60),
    seconds % 60,
  ];
}

function updateTimers() {
  const now = Date.now();
  const today = parisToday();
  for (const timer of timers) {
    const remaining = remainingTime(timer.start, now);
    timer.panel.hidden = !remaining;
    timer.state.hidden = Boolean(remaining);
    if (remaining) {
      remaining.forEach((value, i) => {
        const label = i === 0 ? formatNumber.format(value) : String(value).padStart(2, '0');
        if (timer.units[i].textContent !== label) timer.units[i].textContent = label;
      });
    } else {
      const label = timer.date === today ? 'C’est aujourd’hui' : 'Date passée';
      if (timer.state.textContent !== label) timer.state.textContent = label;
    }
  }
}

export function openCalendar(section) {
  updateTimers();
  const today = parisToday();
  if (section === 'saint' || section === 'lectures' || !displayedDate || (followsToday && displayedDate !== today)) selectDate(today, true);
  if (section === '2033') byId('anniversaries-title').focus();
  if (section === 'saint') byId('saint-section').focus();
  if (section === 'lectures') {
    byId('lectures').scrollIntoView({ block: 'start' });
    byId('lectures-title').focus({ preventScroll: true });
  }
}

export function initCalendar() {
  renderAnniversaries();
  byId('saint-date').value = parisToday();
  byId('saint-date').addEventListener('change', event => {
    if (event.target.validity.valid && event.target.value) selectDate(event.target.value);
  });
  byId('saint-today').addEventListener('click', () => selectDate(parisToday(), true));
  byId('anniversary-grid').addEventListener('click', event => {
    const date = event.target.closest('[data-saint-date]')?.dataset.saintDate;
    if (!date) return;
    selectDate(date);
    byId('saint-section').focus();
  });
  setInterval(() => {
    if (byId('view-calendrier').hidden || document.hidden) return;
    updateTimers();
    if (followsToday && displayedDate !== parisToday()) selectDate(parisToday(), true);
  }, 1000);
}
