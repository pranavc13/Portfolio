/* ============ HERO: kinetic typography word morph ============ */
function startHero() {
  const el    = document.getElementById('bigword');
  const subEl = document.getElementById('heroSub');
  if (!el) return;

  const words = ['DEVELOPER', 'ENGINEER', 'CREATOR', 'PROBLEM SOLVER'];
  const subs  = [
    'MERN Stack Developer & DevOps',
    'Full Stack Engineer',
    'Building Scalable Applications',
    'Turning Ideas Into Products',
  ];

  const reduce = globalThis.matchMedia('(prefers-reduced-motion:reduce)').matches;

  let wi = 0;
  let si = 0;

  if (reduce) {
    el.textContent = words[0];
    if (subEl) subEl.textContent = subs[0];
    setInterval(function () {
      wi = (wi + 1) % words.length;
      si = (si + 1) % subs.length;
      el.textContent = words[wi];
      if (subEl) subEl.textContent = subs[si];
    }, 3500);
    return;
  }

  function letterSpans(text) {
    return text.split('').map(function (ch) {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? ' ' : ch;
      s.style.display = 'inline-block';
      return s;
    });
  }

  function buildWord(word) {
    el.innerHTML = '';
    const spans = letterSpans(word);
    spans.forEach(function (s) { el.appendChild(s); });
    return spans;
  }

  // Seed first word
  const initSpans = buildWord(words[0]);
  gsap.set(initSpans, { opacity: 0, scale: 0.85, filter: 'blur(10px)', y: 20 });
  gsap.to(initSpans, {
    opacity: 1, scale: 1, filter: 'blur(0px)', y: 0,
    duration: 0.55,
    stagger: { amount: 0.3, from: 'start' },
    ease: 'power3.out',
  });

  if (subEl) {
    gsap.fromTo(subEl,
      { opacity: 0, y: 10, filter: 'blur(4px)' },
      { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5, delay: 0.2, ease: 'power3.out' }
    );
  }

  function cycle() {
    const exitSpans = [...el.children];

    // Exit: letters dissolve out in random order
    gsap.to(exitSpans, {
      opacity: 0,
      scale: 1.2,
      filter: 'blur(12px)',
      y: -18,
      duration: 0.38,
      stagger: { amount: 0.22, from: 'random' },
      ease: 'power2.in',
      onComplete: enterNext,
    });

    // Sub exit simultaneously
    if (subEl) {
      gsap.to(subEl, {
        opacity: 0, y: -8, filter: 'blur(5px)',
        duration: 0.3, ease: 'power2.in',
      });
    }
  }

  function enterNext() {
    wi = (wi + 1) % words.length;
    si = (si + 1) % subs.length;

    const newSpans = buildWord(words[wi]);
    gsap.set(newSpans, { opacity: 0, scale: 0.82, filter: 'blur(12px)', y: 22 });
    gsap.to(newSpans, {
      opacity: 1, scale: 1, filter: 'blur(0px)', y: 0,
      duration: 0.55,
      stagger: { amount: 0.3, from: 'start' },
      ease: 'power3.out',
      onComplete: function () { setTimeout(cycle, 3200); },
    });

    if (subEl) {
      subEl.textContent = subs[si];
      gsap.fromTo(subEl,
        { opacity: 0, y: 12, filter: 'blur(5px)' },
        { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.45, ease: 'power3.out' }
      );
    }
  }

  setTimeout(cycle, 3500);
}

/* ============ HERO: tech-stack marquee ============ */
(function () {
  const track = document.getElementById('mtrack');
  if (!track) return;
  const tech = [
    { n: 'C++',        c: '#00599C' },
    { n: 'JavaScript', c: '#F7DF1E', d: 1 },
    { n: 'TypeScript', c: '#3178C6' },
    { n: 'HTML5',      c: '#E34F26' },
    { n: 'CSS3',       c: '#1572B6' },
    { n: 'React',      c: '#61DAFB', d: 1 },
    { n: 'Next.js',    c: '#2b2b2b' },
    { n: 'Node.js',    c: '#5FA04E' },
    { n: 'Express',    c: '#3f3f46' },
    { n: 'MongoDB',    c: '#47A248' },
    { n: 'MySQL',      c: '#4479A1' },
    { n: 'Tailwind',   c: '#06B6D4', d: 1 },
    { n: 'Three.js',   c: '#2b2b2b' },
    { n: 'Redux',      c: '#764ABC' },
    { n: 'Vite',       c: '#646CFF' },
    { n: 'Docker',     c: '#2496ED' },
    { n: 'Linux',      c: '#FCC624', d: 1 },
    { n: 'Git',        c: '#F05032' },
    { n: 'GitHub',     c: '#3f3f46' },
    { n: 'Postman',    c: '#FF6C37' },
    { n: 'Java',       c: '#E76F00' },
    { n: 'Firebase',   c: '#FFCA28', d: 1 },
    { n: 'JWT',        c: '#FB015B' },
    { n: 'Vercel',     c: '#3f3f46' },
    { n: 'Netlify',    c: '#00C7B7', d: 1 },
    { n: 'Prisma',     c: '#3a4658' },
  ];
  const row = tech.map(function (t) {
    return '<span class="badge' + (t.d ? ' dark' : '') + '" style="background:' + t.c + '"><span class="ic"></span>' + t.n + '</span>';
  }).join('');
  track.innerHTML = row + row;
  const t2 = document.getElementById('mtrack2');
  if (t2) t2.innerHTML = row + row;
})();
