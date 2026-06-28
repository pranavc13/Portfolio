/* ============ PRELOADER ============ */
(function () {
  const cols = [...document.querySelectorAll('.digit-col')];
  const bar  = document.querySelector('.pl-bar i');
  const term = document.getElementById('termtxt');
  const lines = ['initializing portfolio', 'loading projects', 'compiling experience', 'ready'];
  let li = 0, ci = 0;

  function typeTerm() {
    if (li >= lines.length) return;
    if (ci <= lines[li].length) {
      term.textContent = lines[li].slice(0, ci++);
      setTimeout(typeTerm, 28);
    } else {
      ci = 0; li++;
      setTimeout(typeTerm, 260);
    }
  }
  typeTerm();

  cols.forEach(function (c) {
    const s = c.querySelector('.digit-strip');
    s.innerHTML = '';
    for (let i = 0; i <= 10; i++) {
      const sp = document.createElement('span');
      sp.textContent = i % 10;
      s.appendChild(sp);
    }
  });

  function setCount(n) {
    const str = String(n).padStart(3, '0');
    cols.forEach(function (c, idx) {
      const d = +str[idx];
      c.querySelector('.digit-strip').style.transform = 'translateY(-' + d + 'em)';
    });
    bar.style.width = n + '%';
  }

  let n = 0;
  const dur = 2100, start = performance.now();
  function tick(t) {
    const p = Math.min((t - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    n = Math.round(eased * 100);
    setCount(n);
    if (p < 1) requestAnimationFrame(tick);
    else setTimeout(finish, 260);
  }
  requestAnimationFrame(tick);

  function finish() {
    document.getElementById('preloader').classList.add('done');
    document.body.classList.remove('loading');
    startHero(); // defined in hero.js
  }
})();
