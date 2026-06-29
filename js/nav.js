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
