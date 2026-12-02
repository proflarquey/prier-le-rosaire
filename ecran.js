const root = document.documentElement;
const button = document.getElementById('display-button');
const label = button.querySelector('.display-button-label');
const sessionKey = 'rosaire:lecture-quittée';
const phone = matchMedia('(pointer: coarse) and (max-width: 700px), (pointer: coarse) and (max-height: 520px)').matches;

let automatic = phone && !hasExited();
let reading = automatic;
let attempted = false;
let entering = false;
let wasFullscreen = false;

function hasExited() {
  try {
    return sessionStorage.getItem(sessionKey) === '1';
  } catch {
    return false;
  }
}

function stopAutomatic() {
  automatic = false;
  reading = false;
  try {
    sessionStorage.setItem(sessionKey, '1');
  } catch {
    // The automatic entry still stays disabled for this page.
  }
}

function paintDisplay() {
  const native = Boolean(document.fullscreenElement);
  const title = native ? 'Quitter le plein écran' : reading ? 'Quitter le mode lecture' : 'Plein écran';
  root.dataset.display = native ? 'fullscreen' : reading ? 'reading' : 'normal';
  button.dataset.active = String(native || reading);
  button.setAttribute('aria-label', title);
  button.title = title;
  label.textContent = native || reading ? 'Quitter' : 'Plein écran';
}

async function enterDisplay() {
  if (entering || document.fullscreenElement) return;
  entering = true;
  try {
    if (document.fullscreenEnabled && typeof root.requestFullscreen === 'function') {
      await root.requestFullscreen({ navigationUI: 'hide' });
      return;
    }
  } catch {
    // Embedded browsers can refuse native fullscreen.
  } finally {
    entering = false;
  }
  reading = true;
  paintDisplay();
}

button.addEventListener('click', async () => {
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch {
      // A host can reserve exiting fullscreen to its own controls.
    } finally {
      paintDisplay();
    }
  } else if (reading) {
    stopAutomatic();
    paintDisplay();
  } else {
    await enterDisplay();
  }
});

document.addEventListener('fullscreenchange', () => {
  const isFullscreen = Boolean(document.fullscreenElement);
  if (!isFullscreen && wasFullscreen) stopAutomatic();
  wasFullscreen = isFullscreen;
  paintDisplay();
});

document.addEventListener('click', event => {
  const target = event.target instanceof Element ? event.target : null;
  if (!automatic || attempted || !event.isTrusted
      || !target?.closest('#read-current, #next, #previous, [data-bead], [data-decade]')) return;
  attempted = true;
  void enterDisplay();
}, { capture: true });

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && reading && !document.fullscreenElement && !document.querySelector('dialog[open]')) {
    stopAutomatic();
    paintDisplay();
  }
});

paintDisplay();
button.hidden = false;
