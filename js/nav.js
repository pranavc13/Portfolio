/* ============ NAV scroll highlight ============ */
const nav = document.querySelector('.nav');
window.addEventListener('scroll', function () {
  nav.classList.toggle('scrolled', window.scrollY > 40);
});

/* ============ NAV wave letter effect ============ */
document.querySelectorAll('.nav-links a').forEach(function (link) {
  const text = link.textContent.trim();
  link.innerHTML = text.split('').map(function (ch) {
    return '<span class="nl-char">' + (ch === ' ' ? '&nbsp;' : ch) + '</span>';
  }).join('');

  link.addEventListener('mouseenter', function () {
    link.querySelectorAll('.nl-char').forEach(function (ch, i) {
      ch.style.animation = 'none';
      ch.getBoundingClientRect(); /* force reflow to restart animation */
      ch.style.animation = 'nav-letter-wave 0.48s ease ' + (i * 42) + 'ms both';
    });
  });
  link.addEventListener('mouseleave', function () {
    link.querySelectorAll('.nl-char').forEach(function (ch) {
      ch.style.animation = '';
    });
  });
});

/* ============ MOBILE MENU ============ */
(function () {
  const burger = document.getElementById('burger');
  const menu   = document.getElementById('mobileMenu');
  if (!burger || !menu) return;

  function openMenu() {
    burger.classList.add('open');
    menu.classList.add('open');
    burger.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    burger.classList.remove('open');
    menu.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  burger.addEventListener('click', function () {
    if (menu.classList.contains('open')) closeMenu(); else openMenu();
  });

  /* Close on link tap; route About / Get-in-Touch to their modals */
  menu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      const isAbout = a.hasAttribute('data-open-about');
      const isCta   = a.classList.contains('mm-cta');
      if (isAbout || isCta) e.preventDefault();
      closeMenu(); /* restore scroll first, modal re-locks it if opened */
      if (isAbout) { const ab = document.getElementById('aboutBtn'); if (ab) ab.click(); }
      if (isCta)   { const nc = document.getElementById('navCta');   if (nc) nc.click(); }
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) closeMenu();
  });
})();

/* ============ REVEAL on scroll ============ */
const io = new IntersectionObserver(function (entries) {
  entries.forEach(function (e) {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(function (el) {
  io.observe(el);
});
