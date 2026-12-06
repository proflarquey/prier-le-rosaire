import './astronomy-2.1.19.mjs';
import { loadSaint, parisToday, savedSaint } from './saints.js';
import { liturgicalDay, liturgicalColors } from './liturgie.js';
import { loadDay } from './lectures.js';

const { Body, Equator, Horizon, Illumination, Observer } = globalThis.Astronomy;

// Le ciel est calculé pour le lieu de l'utilisateur, déduit du fuseau horaire
// du téléphone (sans GPS). Montpellier par défaut, outre-mer reconnu.
const places = {
  'America/Guadeloupe': [16.241, -61.533], 'America/St_Barthelemy': [17.897, -62.849],
  'America/Marigot': [18.068, -63.083], 'America/Martinique': [14.616, -61.059],
  'America/Cayenne': [4.937, -52.326], 'America/Miquelon': [46.780, -56.177],
  'Indian/Reunion': [-20.882, 55.451], 'Indian/Mayotte': [-12.781, 45.228],
  'Pacific/Tahiti': [-17.535, -149.569], 'Pacific/Marquesas': [-8.910, -140.100],
  'Pacific/Gambier': [-23.120, -134.970], 'Pacific/Noumea': [-22.276, 166.458],
  'Pacific/Wallis': [-13.282, -176.174],
};

function localObserver() {
  let zone = '';
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    // Montpellier reste la référence.
  }
  const place = places[zone];
  return place ? new Observer(place[0], place[1], 0) : new Observer(43.611, 3.876, 50);
}

const observer = localObserver();
const preferences = ['auto', 'light', 'dark'];
const themeKey = 'rosaire:apparence';
const portraits = new Map([
  ['208', './vitrail-bibiane.webp'],
  ['214', './vitrail-francois-xavier.webp'],
  ['227', './vitrail-nicolas.webp'],
]);
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export function skyLight(now = new Date()) {
  const horizontal = body => {
    const eq = Equator(body, now, observer, true, true);
    return Horizon(now, observer, eq.ra, eq.dec, 'normal');
  };
  const sun = horizontal(Body.Sun);
  const moon = horizontal(Body.Moon);
  const sunlight = clamp((sun.altitude + 10) / 48);
  const moonlight = clamp(moon.altitude / 35) * Illumination(Body.Moon, now).phase_fraction;
  const phase = sun.altitude >= 5 ? 'sun'
    : sun.altitude >= -10 ? 'twilight'
    : moon.altitude > 0 && moonlight > .008 ? 'moon' : 'night';
  return { phase, dark: sun.altitude < -6, sunlight, moonlight, altitude: sun.altitude };
}

// Couleur de la lumière selon la hauteur du soleil (en degrés), sans paliers :
// nuit bleue, heure bleue, crépuscule rosé, lever orangé, heure dorée, plein jour.
const skyColors = [
  [-18, [100, 116, 196]],
  [-11, [126, 112, 196]],
  [-5, [212, 116, 132]],
  [0, [246, 138, 92]],
  [6, [255, 168, 84]],
  [18, [255, 190, 110]],
  [40, [255, 211, 152]],
];
const moonColor = [142, 178, 255];

const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

export function lightColor(altitude, moonlight = 0) {
  let color = skyColors.at(-1)[1];
  if (altitude <= skyColors[0][0]) color = skyColors[0][1];
  else {
    for (let i = 1; i < skyColors.length; i++) {
      const [high, upper] = skyColors[i];
      const [low, lower] = skyColors[i - 1];
      if (altitude <= high) {
        color = mix(lower, upper, (altitude - low) / (high - low));
        break;
      }
    }
  }
  // La nuit, la lune bleuit la lumière selon sa hauteur et sa phase.
  const lunar = clamp((-altitude - 6) / 6) * clamp(moonlight * 2.5);
  return mix(color, moonColor, lunar).map(Math.round).join(', ');
}

export function sceneLight(sky, preference) {
  let { phase, dark, sunlight, moonlight, altitude = 20 } = sky;
  if (preference === 'light') {
    dark = false;
    if (phase !== 'sun') {
      phase = 'sun';
      sunlight = .57;
      altitude = 20;
    }
  } else if (preference === 'dark') {
    dark = true;
    if (phase === 'sun' || phase === 'twilight') {
      phase = 'night';
      moonlight = 0;
      altitude = -18;
    }
  }
  const luminous = phase === 'sun' || phase === 'twilight';
  return {
    phase,
    dark,
    color: lightColor(altitude, moonlight),
    power: luminous ? .43 + sunlight * .86 : .16 + moonlight * .37,
    glow: luminous ? .19 + sunlight * .52 : .08 + moonlight * .24,
    ambient: luminous ? .08 + sunlight * .19 : .10 + moonlight * .22,
  };
}

function readPreference() {
  try {
    const choice = localStorage.getItem(themeKey);
    if (preferences.includes(choice)) return choice;
  } catch {
    // Appearance still works for the current page.
  }
  return 'auto';
}

function renderLight(scene, preference) {
  const { phase, dark, color, power, glow, ambient } = sceneLight(skyLight(), preference);
  const root = document.documentElement;
  const theme = dark ? 'dark' : 'light';
  if (root.dataset.theme && root.dataset.theme !== theme) {
    // Passage jour/nuit en fondu plutôt qu'en coupure nette.
    root.classList.add('theme-fondu');
    clearTimeout(renderLight.fade);
    renderLight.fade = setTimeout(() => root.classList.remove('theme-fondu'), 1600);
  }
  root.dataset.theme = theme;
  root.style.setProperty('--ambient-color', color);
  root.style.setProperty('--ambient-strength', ambient.toFixed(3));
  document.querySelector('meta[name="theme-color"]').content = dark ? '#21181d' : '#f5eee2';
  scene.dataset.light = phase;
  scene.style.setProperty('--glass-power', power.toFixed(3));
  scene.style.setProperty('--light-color', color);
  scene.style.setProperty('--glow-level', glow.toFixed(3));
}

// Couleur liturgique du jour : lumière colorée sur la pierre et ligne sous le saint.
// Calcul local immédiat, puis couleur officielle de l'AELF quand elle est disponible
// (elle tient compte des mémoires de saints, par exemple le rouge des martyrs).
function showLiturgy(scene, color, label, title) {
  const tone = liturgicalColors[color];
  if (!tone) return;
  const line = scene.querySelector('.cathedral-season');
  scene.dataset.liturgy = color;
  scene.style.setProperty('--liturgy-color', tone.rgb);
  line.querySelector('.season-name').textContent = label;
  line.title = `${title} · couleur liturgique : ${tone.name.toLowerCase()}`;
  line.hidden = false;
}

function paintLiturgy(scene, date, isCurrent) {
  const today = liturgicalDay(date);
  showLiturgy(scene, today.color, today.feast || today.label, today.label);
  loadDay(date).then(data => {
    const official = String(data.color ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    if (!isCurrent() || !liturgicalColors[official] || official === today.color) return;
    const feast = data.feast && data.feast !== 'de la férie' ? data.feast : '';
    showLiturgy(scene, official, feast ? feast[0].toUpperCase() + feast.slice(1) : today.feast || today.label, today.label);
  }).catch(() => {
    // Sans connexion, la couleur calculée reste affichée.
  });
}

// Emblème traditionnel du saint, d'après son nom et la description de Nominis
function motifFor(figure) {
  if (!figure) return 'cross';
  const name = figure.name ?? '';
  const about = `${figure.subtitle ?? ''} ${name}`;
  if (/Notre-Dame|Vierge|^Marie\b|Sainte Marie\b/i.test(name)) return 'lily';
  if (/\bPierre\b/.test(name) && /apôtre/i.test(about)) return 'keys';
  if (/\bPaul\b/.test(name) && /apôtre/i.test(about)) return 'sword';
  if (/Catherine/.test(name) && /martyr/i.test(about)) return 'wheel';
  if (/martyr/i.test(about)) return 'palm';
  if (/\bpape\b/i.test(about)) return 'keys';
  if (/évêque|archevêque|patriarche/i.test(about)) return 'crozier';
  if (/\b(roi|reine|prince|princesse|empereur|impératrice|duc|duchesse|comte|comtesse)\b/i.test(about)) return 'crown';
  if (/soldat|chevalier|militaire|guerrier/i.test(about)) return 'sword';
  if (/docteur|théologien|écrivain|évangéliste|apôtre|prédicateur|enseignant|maître/i.test(about)) return 'book';
  if (/ermite|pèlerin|anachorète|missionnaire|évangélisateur/i.test(about)) return 'staff';
  if (/fondat|charité|pauvres|malades|infirmi|hospital|mystique|stigmat/i.test(about)) return 'heart';
  if (/moine|moniale|abbé|abbesse|religieu|prêtre|curé|diacre/i.test(about)) return 'book';
  return 'cross';
}

function drawMotif(canvas, motif) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, 160, 220);
  ctx.strokeStyle = '#d5a35b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(80, 105, 49, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#904b46';
  ctx.beginPath();
  ctx.arc(80, 105, 55, 0, Math.PI * 2);
  ctx.stroke();
  const gold = ctx.createLinearGradient(46, 50, 106, 162);
  gold.addColorStop(0, '#f8ddb0');
  gold.addColorStop(.4, '#eab963');
  gold.addColorStop(1, '#a95837');
  ctx.strokeStyle = '#2c1b27';
  ctx.fillStyle = gold;
  ctx.lineWidth = 2.4;

  if (motif === 'palm') {
    ctx.beginPath();
    ctx.moveTo(52, 150);
    ctx.quadraticCurveTo(100, 114, 110, 60);
    ctx.quadraticCurveTo(94, 115, 58, 153);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const x = 70 + i * 6;
      const y = 131 - i * 11;
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 13 * sign, y - 10, x + 17 * sign, y - 21);
        ctx.quadraticCurveTo(x + 20 * sign, y - 5, x, y);
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (motif === 'crozier') {
    ctx.lineWidth = 6;
    ctx.strokeStyle = gold;
    ctx.beginPath();
    ctx.moveTo(68, 156);
    ctx.lineTo(68, 83);
    ctx.bezierCurveTo(68, 53, 105, 63, 99, 86);
    ctx.bezierCurveTo(96, 100, 77, 95, 84, 83);
    ctx.stroke();
  } else if (motif === 'lily') {
    ctx.beginPath();
    ctx.moveTo(80, 153);
    ctx.lineTo(77, 120);
    ctx.bezierCurveTo(54, 117, 46, 98, 53, 86);
    ctx.bezierCurveTo(66, 85, 72, 96, 78, 105);
    ctx.bezierCurveTo(63, 80, 71, 71, 80, 64);
    ctx.bezierCurveTo(89, 71, 97, 80, 82, 105);
    ctx.bezierCurveTo(88, 96, 94, 85, 107, 86);
    ctx.bezierCurveTo(114, 98, 106, 117, 83, 120);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (motif === 'keys') {
    // Les clés de saint Pierre, croisées
    ctx.lineWidth = 5;
    ctx.strokeStyle = gold;
    for (const [angle, ring] of [[-0.62, '#f3d79f'], [0.62, '#e5b569']]) {
      ctx.save();
      ctx.translate(80, 105);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.arc(0, -36, 10, 0, Math.PI * 2);
      ctx.moveTo(0, -26);
      ctx.lineTo(0, 40);
      ctx.moveTo(0, 26);
      ctx.lineTo(10, 26);
      ctx.moveTo(0, 36);
      ctx.lineTo(12, 36);
      ctx.strokeStyle = ring;
      ctx.stroke();
      ctx.restore();
    }
  } else if (motif === 'book') {
    // Le livre ouvert des docteurs, des évangélistes et des moines
    ctx.beginPath();
    ctx.moveTo(80, 86);
    ctx.quadraticCurveTo(64, 76, 46, 80);
    ctx.lineTo(46, 128);
    ctx.quadraticCurveTo(64, 124, 80, 134);
    ctx.quadraticCurveTo(96, 124, 114, 128);
    ctx.lineTo(114, 80);
    ctx.quadraticCurveTo(96, 76, 80, 86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(80, 86);
    ctx.lineTo(80, 134);
    for (const y of [94, 104, 114]) {
      ctx.moveTo(53, y - 2);
      ctx.quadraticCurveTo(64, y - 5, 74, y);
      ctx.moveTo(86, y);
      ctx.quadraticCurveTo(96, y - 5, 107, y - 2);
    }
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else if (motif === 'staff') {
    // Le bâton de pèlerin, avec sa gourde et la coquille
    ctx.lineWidth = 5;
    ctx.strokeStyle = gold;
    ctx.beginPath();
    ctx.moveTo(70, 156);
    ctx.lineTo(90, 58);
    ctx.stroke();
    ctx.strokeStyle = '#2c1b27';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(97, 96, 9, 13, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Coquille Saint-Jacques en éventail
    ctx.beginPath();
    ctx.moveTo(60, 96);
    ctx.arc(60, 96, 16, Math.PI * 1.12, Math.PI * 1.88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let i = 1; i < 5; i++) {
      const a = Math.PI * (1.12 + 0.76 * i / 5);
      ctx.moveTo(60, 96);
      ctx.lineTo(60 + 16 * Math.cos(a), 96 + 16 * Math.sin(a));
    }
    ctx.stroke();
  } else if (motif === 'heart') {
    // Le cœur enflammé de la charité
    ctx.beginPath();
    ctx.moveTo(80, 140);
    ctx.bezierCurveTo(46, 118, 44, 92, 60, 86);
    ctx.bezierCurveTo(70, 82, 78, 88, 80, 96);
    ctx.bezierCurveTo(82, 88, 90, 82, 100, 86);
    ctx.bezierCurveTo(116, 92, 114, 118, 80, 140);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(80, 84);
    ctx.bezierCurveTo(70, 74, 82, 68, 76, 58);
    ctx.bezierCurveTo(90, 64, 92, 76, 84, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (motif === 'crown') {
    // La couronne des saints rois et reines
    ctx.beginPath();
    ctx.moveTo(50, 128);
    ctx.lineTo(46, 88);
    ctx.lineTo(63, 106);
    ctx.lineTo(80, 80);
    ctx.lineTo(97, 106);
    ctx.lineTo(114, 88);
    ctx.lineTo(110, 128);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#904b46';
    for (const [x, y] of [[46, 86], [80, 77], [114, 86]]) {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.rect(50, 120, 60, 8);
    ctx.stroke();
  } else if (motif === 'sword') {
    // L'épée (saint Paul, saints soldats)
    ctx.beginPath();
    ctx.moveTo(80, 56);
    ctx.lineTo(86, 66);
    ctx.lineTo(86, 126);
    ctx.lineTo(74, 126);
    ctx.lineTo(74, 66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(58, 126, 44, 7);
    ctx.rect(76, 133, 8, 18);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(80, 155, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (motif === 'wheel') {
    // La roue de sainte Catherine d'Alexandrie
    ctx.lineWidth = 5;
    ctx.strokeStyle = gold;
    ctx.beginPath();
    ctx.arc(80, 105, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.moveTo(80, 105);
      ctx.lineTo(80 + 30 * Math.cos(a), 105 + 30 * Math.sin(a));
    }
    ctx.stroke();
    ctx.strokeStyle = '#2c1b27';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(80 + 32 * Math.cos(a), 105 + 32 * Math.sin(a));
      ctx.lineTo(80 + 40 * Math.cos(a + 0.12), 105 + 40 * Math.sin(a + 0.12));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(80, 105, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(73, 63);
    ctx.lineTo(87, 63);
    ctx.lineTo(87, 91);
    ctx.lineTo(112, 91);
    ctx.lineTo(112, 104);
    ctx.lineTo(87, 104);
    ctx.lineTo(87, 152);
    ctx.lineTo(73, 152);
    ctx.lineTo(73, 104);
    ctx.lineTo(48, 104);
    ctx.lineTo(48, 91);
    ctx.lineTo(73, 91);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function paintSaint(scene, figure) {
  scene.querySelector('.cathedral-caption').hidden = !figure;
  scene.querySelector('.cathedral-saint').textContent = figure?.name || 'Saint du jour';
  const glass = scene.querySelector('.saint-window');
  const picture = glass.querySelector('img');
  const id = figure?.id ?? figure?.url?.match(/\/saint\/(\d+)\//)?.[1];
  const portrait = portraits.get(id);
  // Les photos des notices Nominis sont coupées par la fenêtre étroite du vitrail :
  // on n'y montre que les vitraux préparés, sinon l'emblème du saint.
  const address = portrait;
  drawMotif(glass.querySelector('canvas'), motifFor(figure));
  if (address === picture.getAttribute('src')) return;
  glass.dataset.figure = 'motif';
  delete glass.dataset.imageType;
  if (address) {
    glass.dataset.imageType = portrait ? 'vitrail' : 'notice';
    picture.src = address;
  } else {
    picture.removeAttribute('src');
  }
}

export function initWindow() {
  const scene = document.getElementById('verriere');
  const control = document.getElementById('appearance');
  const glass = scene.querySelector('.saint-window');
  const picture = glass.querySelector('img');
  let shownDate;
  let preference = readPreference();
  control.value = preference;
  picture.addEventListener('load', () => { glass.dataset.figure = 'photo'; });
  picture.addEventListener('error', () => { glass.dataset.figure = 'motif'; });
  control.addEventListener('change', () => {
    preference = control.value;
    try {
      localStorage.setItem(themeKey, preference);
    } catch {
      // The control remains effective until the next reload.
    }
    renderLight(scene, preference);
  });

  function refresh() {
    renderLight(scene, preference);
    const date = parisToday();
    if (date === shownDate) return;
    shownDate = date;
    paintLiturgy(scene, date, () => shownDate === date);
    paintSaint(scene, savedSaint(date));
    loadSaint(date).then(figure => {
      if (shownDate === date) paintSaint(scene, figure);
    }).catch(() => {
      // Keep the locally available figure or the cathedral motif.
    });
  }

  refresh();
  setInterval(refresh, 60_000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
}
