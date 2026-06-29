/* ============ PRELOADER — line fills left→right, then screen collapses ============ */
(function () {
  const line  = document.getElementById('plLine');
  const numEl = document.getElementById('plNum');
  const pl    = document.getElementById('preloader');

  var finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    if (pl) pl.classList.add('done');
    document.body.classList.remove('loading');     /* unlocks page scroll */
    try { if (typeof startHero === 'function') startHero(); } catch (e) { /* never block unlock */ }
  }

  /* Hard failsafe: never leave the page scroll-locked, even if rAF stalls
     or something throws before finish() runs (esp. on mobile). */
  setTimeout(finish, 5000);

  /* Graceful fallback if markup is missing */
  if (!line || !pl) { finish(); return; }

  const dur = 2000, start = performance.now();

  function tick(t) {
    const p     = Math.min((t - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);          /* ease-out cubic */
    const pct   = eased * 100;

    line.style.width = pct + '%';                  /* line grows left → right */
    if (numEl) numEl.textContent = Math.round(pct);

    if (p < 1) requestAnimationFrame(tick);
    else setTimeout(finish, 320);                  /* hold full line, then collapse */
  }
  requestAnimationFrame(tick);
})();
