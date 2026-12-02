// taille.js — Taille du texte de lecture (prières, lectures, vies de saints)

const sizes = [
  { scale: 1, label: 'normale' },
  { scale: 1.15, label: 'grande' },
  { scale: 1.32, label: 'très grande' },
];
const key = 'rosaire:taille-texte';
const button = document.getElementById('text-size');

function saved() {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isInteger(value) && sizes[value] ? value : 0;
  } catch {
    return 0;
  }
}

let current = saved();

function apply() {
  const size = sizes[current];
  document.documentElement.style.setProperty('--reading-scale', String(size.scale));
  const next = sizes[(current + 1) % sizes.length];
  button.dataset.size = String(current);
  button.title = `Taille du texte : ${size.label}. Passer à ${next.label}`;
  button.setAttribute('aria-label', `Taille du texte : ${size.label}`);
}

button.addEventListener('click', () => {
  current = (current + 1) % sizes.length;
  try {
    localStorage.setItem(key, String(current));
  } catch {
    // Le réglage reste actif jusqu'au prochain chargement.
  }
  apply();
});

apply();
button.hidden = false;
