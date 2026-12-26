(() => {
  const page = document.querySelector('.hc26');
  if (!page) return;
  const { eventNow, opens, closes, phase } = page.dataset;
  const end = Number(phase === 'upcoming' ? opens : closes);
  const digits = page.querySelectorAll('.hc26-clock b');
  const started = performance.now();
  // Elapsed time since render is independent of the visitor's timezone or clock setting.
  function tick() {
    const left = Math.ceil((end - Number(eventNow) - (performance.now() - started)) / 1000);
    if (left <= 0) {
      location.reload(); // Re-evaluate the window and all links on the server.
      return;
    }
    const values = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
    digits.forEach((digit, index) => { digit.textContent = String(values[index]).padStart(2, '0'); });
  }
  if (phase !== 'closed') setInterval(tick, 1000);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload(); // A returning user may have logged in or verified.
  });
})();
