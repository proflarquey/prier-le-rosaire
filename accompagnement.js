// accompagnement.js — Prier sans regarder l'écran
// · une vibration à chaque grain, différente selon la prière (Android) ;
// · l'écran reste allumé tant que l'on avance dans le chapelet.

const PAUSE_MAX = 5 * 60_000; // l'écran peut s'éteindre après 5 min sans avancer

const patterns = {
  marie: 12,                  // petit grain : une touche légère
  pere: [32, 70, 32],         // gros grain : deux touches
  gloire: [16, 45, 16],       // fin de dizaine
  credo: 28,
  fin: [40, 90, 40, 90, 90],  // conclusion
};

const canVibrate = typeof navigator.vibrate === 'function';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let lock = null;
let lastStep = 0;
let idleTimer;

async function keepAwake() {
  if (!('wakeLock' in navigator) || document.hidden || lock) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
  } catch {
    // Batterie faible ou navigateur intégré : l'écran suit son réglage habituel.
  }
}

function letSleep() {
  lock?.release().catch(() => {});
  lock = null;
}

export function accompany(step) {
  if (canVibrate && !reducedMotion.matches) {
    const pattern = patterns[step?.prayer];
    if (pattern) navigator.vibrate(pattern);
  }
  lastStep = Date.now();
  void keepAwake();
  clearTimeout(idleTimer);
  idleTimer = setTimeout(letSleep, PAUSE_MAX);
}

document.addEventListener('visibilitychange', () => {
  // Le système libère le verrou quand l'appli passe en arrière-plan.
  if (!document.hidden && Date.now() - lastStep < PAUSE_MAX) void keepAwake();
});
