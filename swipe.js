// swipe.js — Passer d'un onglet à l'autre en balayant l'écran (mobile)
// Balayage vers la gauche  → onglet suivant  (Prier → Mystères → Calendrier…)
// Balayage vers la droite → onglet précédent

const SEUIL_X = 60;     // distance horizontale minimale (px)
const RATIO = 1.5;      // le geste doit être nettement plus horizontal que vertical
const DUREE_MAX = 600;  // un balayage, pas un glisser lent (ms)
const BORD = 24;        // on laisse les bords libres pour le geste « retour » du téléphone

// Zones où un balayage ne doit PAS changer d'onglet
// (le chapelet n'en fait pas partie : un appui sur un grain reste un appui,
// un vrai balayage horizontal change d'onglet)
const ZONES_EXCLUES = [
  'input', 'textarea', 'select', 'dialog', '[contenteditable]',
  '.top-inner nav', '.decade-jumps', '.series-jumps', '.library-filter', '.news-filters',
  '[data-no-swipe]'            // à ajouter sur tout élément à protéger
].join(',');

// Petite animation d'entrée du nouvel onglet
const style = document.createElement('style');
style.textContent = `
@keyframes rosaire-depuis-droite { from { opacity: 0; transform: translateX(2.5rem); } }
@keyframes rosaire-depuis-gauche { from { opacity: 0; transform: translateX(-2.5rem); } }
@keyframes rosaire-butee { 50% { transform: translateX(var(--butee)); } }
html[data-swipe=suivant]   main > section:not([hidden]) { animation: rosaire-depuis-droite .28s ease-out; }
html[data-swipe=precedent] main > section:not([hidden]) { animation: rosaire-depuis-gauche .28s ease-out; }
html[data-swipe=butee]     main > section:not([hidden]) { animation: rosaire-butee .25s ease-in-out; }
@media (prefers-reduced-motion: reduce) {
  html[data-swipe] main > section { animation: none !important; }
}`;
document.head.append(style);

const onglets = () => [...document.querySelectorAll('.top-inner nav a[data-nav]')];

function indexCourant(liens) {
  const i = liens.findIndex(a => a.hasAttribute('aria-current'));
  if (i >= 0) return i;
  const vue = document.querySelector('main > section[id^="view-"]:not([hidden])');
  return vue ? Math.max(0, liens.findIndex(a => `view-${a.dataset.nav}` === vue.id)) : 0;
}

// Ne pas voler le geste à un élément qui défile horizontalement
function dansZoneDefilante(el) {
  for (; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 2) {
      const ox = getComputedStyle(el).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
  }
  return false;
}

let minuterie;
function animer(etat, sens = 0) {
  const html = document.documentElement;
  clearTimeout(minuterie);
  delete html.dataset.swipe;
  void html.offsetWidth; // relance l'animation si on balaie vite
  html.style.setProperty('--butee', `${sens * 0.9}rem`);
  html.dataset.swipe = etat;
  minuterie = setTimeout(() => delete html.dataset.swipe, 350);
}

let depart = null;

addEventListener('touchstart', e => {
  depart = null;
  if (e.touches.length !== 1) return;
  const t = e.touches[0];
  if (t.clientX < BORD || t.clientX > innerWidth - BORD) return;
  if (document.querySelector('dialog[open]')) return;
  if (e.target.closest(ZONES_EXCLUES) || dansZoneDefilante(e.target)) return;
  depart = { x: t.clientX, y: t.clientY, t: performance.now() };
}, { passive: true });

addEventListener('touchmove', e => {
  if (depart && e.touches.length > 1) depart = null; // zoom à deux doigts
}, { passive: true });

addEventListener('touchcancel', () => { depart = null; });

addEventListener('touchend', e => {
  if (!depart) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - depart.x;
  const dy = t.clientY - depart.y;
  const dt = performance.now() - depart.t;
  depart = null;

  if (dt > DUREE_MAX) return;
  if (Math.abs(dx) < SEUIL_X || Math.abs(dx) < Math.abs(dy) * RATIO) return;
  if (getSelection()?.toString()) return; // l'utilisateur sélectionne du texte

  const liens = onglets();
  if (!liens.length) return;
  const sens = dx < 0 ? 1 : -1;
  const cible = indexCourant(liens) + sens;

  if (cible < 0 || cible >= liens.length) {
    animer('butee', -sens); // petit rebond : premier ou dernier onglet
    return;
  }
  animer(sens > 0 ? 'suivant' : 'precedent');
  liens[cible].click(); // même chemin qu'un appui sur l'onglet → app.js gère l'affichage
  scrollTo({ top: 0, behavior: 'instant' });
}, { passive: true });
