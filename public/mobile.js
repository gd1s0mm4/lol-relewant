(() => {
  'use strict';
  const fullscreen = document.getElementById('fullscreen');
  const continuePortrait = document.getElementById('play-portrait');
  continuePortrait?.addEventListener('click', () => document.body.classList.add('portrait-allowed'));
  // CSS naturally dismisses the rotation prompt when the phone is turned.
  fullscreen?.addEventListener('click', async () => {
    if (document.fullscreenElement) {
      try { await document.exitFullscreen(); } catch (_) {}
      return;
    }
    try {
      await document.documentElement.requestFullscreen();
      try { await screen.orientation?.lock?.('landscape'); } catch (_) {}
    } catch (_) {
      // iOS Safari may not support fullscreen for generic elements.
      fullscreen.textContent = '↻ Ruota il telefono';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    if (fullscreen) fullscreen.textContent = document.fullscreenElement ? '⛶ Esci' : '⛶ Schermo intero';
  });
})();
