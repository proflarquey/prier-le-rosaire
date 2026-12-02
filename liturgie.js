// liturgie.js — Temps liturgique et couleur du jour (rite romain, calendrier de France)
// Calcul local, sans connexion. Les mémoires des saints ne changent pas la couleur ici :
// seuls les temps, les dimanches, les solennités et les fêtes du Seigneur sont pris en compte.

const DAY = 86_400_000;

export const liturgicalColors = {
  violet: { name: 'Violet', rgb: '128, 70, 172' },
  rose: { name: 'Rose', rgb: '228, 128, 172' },
  blanc: { name: 'Blanc', rgb: '255, 238, 204' },
  rouge: { name: 'Rouge', rgb: '206, 46, 52' },
  vert: { name: 'Vert', rgb: '64, 152, 92' },
};

const utc = (y, m, d) => Date.UTC(y, m - 1, d);
const dayOfWeek = time => new Date(time).getUTCDay();
const ordinal = (n, masculine = false) => (n === 1 ? (masculine ? '1er' : '1re') : `${n}e`);

// Dimanche de Pâques (calendrier grégorien, algorithme de Meeus)
export function easter(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(year, month, day);
}

function firstAdventSunday(year) {
  const christmas = utc(year, 12, 25);
  const sundayBefore = christmas - (dayOfWeek(christmas) || 7) * DAY;
  return sundayBefore - 21 * DAY;
}

// En France, l'Épiphanie est fêtée le dimanche entre le 2 et le 8 janvier.
function epiphany(year) {
  const jan2 = utc(year, 1, 2);
  return jan2 + ((7 - dayOfWeek(jan2)) % 7) * DAY;
}

function baptismOfTheLord(year) {
  const epi = epiphany(year);
  return new Date(epi).getUTCDate() >= 7 ? epi + DAY : epi + 7 * DAY;
}

const day = (color, season, label, feast) => ({ color, season, label, feast, ...liturgicalColors[color] });

function fixedFeast(month, date, time, year, sunday, holyWeekOrOctave) {
  const E = easter(year);
  const key = `${month}-${date}`;
  // Saint Joseph et Annonciation : déplacées si dimanche de Carême ou Semaine sainte
  const joseph = (() => {
    const t = utc(year, 3, 19);
    if (t >= E - 7 * DAY && t <= E + 7 * DAY) return E - 8 * DAY; // samedi avant les Rameaux
    return dayOfWeek(t) === 0 ? t + DAY : t;
  })();
  const annunciation = (() => {
    const t = utc(year, 3, 25);
    if (t >= E - 7 * DAY && t <= E + 7 * DAY) return E + 8 * DAY;
    return dayOfWeek(t) === 0 ? t + DAY : t;
  })();
  if (time === joseph) return ['blanc', 'Saint Joseph, époux de la Vierge Marie'];
  if (time === annunciation) return ['blanc', 'Annonciation du Seigneur'];
  if (holyWeekOrOctave) return null;

  const immaculate = utc(year, 12, 8);
  const immaculateDay = dayOfWeek(immaculate) === 0 ? immaculate + DAY : immaculate;
  if (time === immaculateDay) return ['blanc', 'Immaculée Conception de la Vierge Marie'];

  const feasts = {
    '2-2': ['blanc', 'Présentation du Seigneur au Temple'],
    '6-24': ['blanc', 'Nativité de saint Jean-Baptiste'],
    '6-29': ['rouge', 'Saint Pierre et saint Paul'],
    '8-6': ['blanc', 'Transfiguration du Seigneur'],
    '8-15': ['blanc', 'Assomption de la Vierge Marie'],
    '9-14': ['rouge', 'La Croix glorieuse'],
    '11-1': ['blanc', 'Tous les saints'],
    '11-2': ['violet', 'Commémoration de tous les fidèles défunts'],
    '11-9': ['blanc', 'Dédicace de la basilique du Latran'],
  };
  return feasts[key] ?? null;
}

export function liturgicalDay(isoDate) {
  const [year, month, date] = isoDate.split('-').map(Number);
  const time = utc(year, month, date);
  const sunday = dayOfWeek(time) === 0;
  const E = easter(year);
  const advent = firstAdventSunday(year);
  const ashWednesday = E - 46 * DAY;
  const pentecost = E + 49 * DAY;
  const weekOf = start => Math.floor((time - start) / (7 * DAY)) + 1;

  // Temps de Noël (fin décembre et début janvier)
  if (time >= utc(year, 12, 25) || time <= baptismOfTheLord(year)) {
    const christmasFeasts = {
      '12-25': ['blanc', 'Nativité du Seigneur'],
      '12-26': ['rouge', 'Saint Étienne, premier martyr'],
      '12-27': ['blanc', 'Saint Jean, apôtre et évangéliste'],
      '12-28': ['rouge', 'Les saints Innocents'],
      '1-1': ['blanc', 'Sainte Marie, Mère de Dieu'],
    };
    const holyFamily = (() => {
      const xmas = utc(year, 12, 25);
      const nextSunday = xmas + (7 - dayOfWeek(xmas)) * DAY;
      return dayOfWeek(xmas) === 0 ? utc(year, 12, 30) : nextSunday;
    })();
    let feast = christmasFeasts[`${month}-${date}`];
    if (time === holyFamily) feast = ['blanc', 'La Sainte Famille'];
    if (time === epiphany(year)) feast = ['blanc', 'Épiphanie du Seigneur'];
    if (time === baptismOfTheLord(year)) feast = ['blanc', 'Baptême du Seigneur'];
    return day(feast?.[0] ?? 'blanc', 'noel', 'Temps de Noël', feast?.[1]);
  }

  // Avent
  if (time >= advent) {
    const week = weekOf(advent);
    const fixed = !sunday && fixedFeast(month, date, time, year, sunday, false);
    if (fixed) return day(fixed[0], 'avent', `Avent · ${ordinal(week)} semaine`, fixed[1]);
    if (sunday && week === 3) return day('rose', 'avent', `Avent · ${ordinal(week)} semaine`, '3e dimanche de l’Avent · Gaudete');
    return day('violet', 'avent', `Avent · ${ordinal(week)} semaine`, sunday ? `${ordinal(week, true)} dimanche de l’Avent` : undefined);
  }

  // Carême et Semaine sainte
  if (time >= ashWednesday && time < E) {
    const holy = {
      [E - 7 * DAY]: ['rouge', 'Dimanche des Rameaux et de la Passion'],
      [E - 3 * DAY]: ['blanc', 'Jeudi saint'],
      [E - 2 * DAY]: ['rouge', 'Vendredi saint'],
      [E - DAY]: ['violet', 'Samedi saint'],
    }[time];
    if (holy) return day(holy[0], 'careme', 'Semaine sainte', holy[1]);
    if (time >= E - 7 * DAY) return day('violet', 'careme', 'Semaine sainte');
    if (time === ashWednesday) return day('violet', 'careme', 'Carême', 'Mercredi des Cendres');
    const firstSunday = ashWednesday + 4 * DAY;
    const week = time < firstSunday ? 0 : weekOf(firstSunday);
    const label = week ? `Carême · ${ordinal(week)} semaine` : 'Carême';
    if (sunday && week === 4) return day('rose', 'careme', label, '4e dimanche de Carême · Laetare');
    const fixed = !sunday && fixedFeast(month, date, time, year, sunday, false);
    if (fixed) return day(fixed[0], 'careme', label, fixed[1]);
    return day('violet', 'careme', label, sunday ? `${ordinal(week, true)} dimanche de Carême` : undefined);
  }

  // Temps pascal
  if (time >= E && time <= pentecost) {
    const week = weekOf(E);
    const easterFeasts = {
      [E]: 'Dimanche de Pâques',
      [E + 7 * DAY]: '2e dimanche de Pâques · Divine Miséricorde',
      [E + 39 * DAY]: 'Ascension du Seigneur',
    };
    if (time === pentecost) return day('rouge', 'paques', 'Temps pascal', 'Pentecôte');
    const fixed = !sunday && fixedFeast(month, date, time, year, sunday, time <= E + 7 * DAY);
    if (fixed) return day(fixed[0], 'paques', `Temps pascal · ${ordinal(week)} semaine`, fixed[1]);
    return day('blanc', 'paques', time <= E + 7 * DAY ? 'Octave de Pâques' : `Temps pascal · ${ordinal(week)} semaine`,
      easterFeasts[time] ?? (sunday ? `${ordinal(week, true)} dimanche de Pâques` : undefined));
  }

  // Temps ordinaire
  const ordinaryFeasts = {
    [pentecost + 7 * DAY]: ['blanc', 'La Sainte Trinité'],
    [pentecost + 14 * DAY]: ['blanc', 'Le Saint-Sacrement du Corps et du Sang du Christ'],
    [pentecost + 19 * DAY]: ['blanc', 'Le Sacré-Cœur de Jésus'],
    [advent - 7 * DAY]: ['blanc', 'Le Christ, Roi de l’univers'],
  };
  const moveable = ordinaryFeasts[time];
  if (moveable) return day(moveable[0], 'ordinaire', 'Temps ordinaire', moveable[1]);
  const fixed = fixedFeast(month, date, time, year, sunday, false);
  if (fixed) return day(fixed[0], 'ordinaire', 'Temps ordinaire', fixed[1]);
  return day('vert', 'ordinaire', 'Temps ordinaire');
}
