/* ============ WORK CAROUSEL (scroll-driven + premium) ============ */
(function () {
  'use strict';

  var section  = document.getElementById('projects');
  var track    = document.getElementById('workTrack');
  var prev     = document.getElementById('wnavPrev');
  var next     = document.getElementById('wnavNext');
  var dotsEl   = document.getElementById('workDots');
  var prog     = document.getElementById('workProg');
  var glowEl   = document.getElementById('workActiveGlow');
  var wcDisp   = document.getElementById('wcDisplay');
  var ptWrap   = document.getElementById('workParticles');
  var titleUL  = document.getElementById('workTitleUnderline');

  if (!section || !track) return;

  var cards = Array.from(track.querySelectorAll('.wcard'));
  var N     = cards.length;
  if (N === 0) return;

  /* Per-card accent colors for dynamic glow */
  var CARD_COLORS = ['#ff7a18', '#10b981', '#818cf8', '#ff7a18'];

  /* ── Scroll config (unchanged) ──────────────────────────── */
  var SCROLL_PER_CARD = 700;
  var activeIdx  = 0;
  var snapTimer  = null;
  var isSnapping = false;

  /* ── Hex → rgba helper ──────────────────────────────────── */
  function hexRgba(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  /* ── Card number labels ─────────────────────────────────── */
  cards.forEach(function (card, i) {
    if (!card.classList.contains('wcard--gh')) {
      var num = document.createElement('span');
      num.className   = 'wcard-num';
      num.textContent = '0' + (i + 1);
      card.appendChild(num);
    }
  });

  /* ── Dots ───────────────────────────────────────────────── */
  var dots = [];
  if (dotsEl) {
    cards.forEach(function (_, i) {
      var d = document.createElement('button');
      d.className = 'wdot' + (i === 0 ? ' active' : '');
      d.setAttribute('aria-label', 'Go to project ' + (i + 1));
      d.addEventListener('click', function () { scrollToCard(i); });
      dotsEl.appendChild(d);
      dots.push(d);
    });
  }

  /* ── setActive: dots + card classes + glow + counter ───── */
  function setActive(idx) {
    activeIdx = idx;

    /* Dots */
    dots.forEach(function (d, i) { d.classList.toggle('active', i === idx); });

    /* Active / inactive card classes */
    cards.forEach(function (card, i) {
      card.classList.toggle('wcard--active',   i === idx);
      card.classList.toggle('wcard--inactive', i !== idx);
    });

    /* Dynamic glow colour per project */
    var color = CARD_COLORS[Math.min(idx, CARD_COLORS.length - 1)];
    if (glowEl) {
      glowEl.style.background =
        'radial-gradient(circle,' + hexRgba(color, 0.26) + ' 0%,transparent 68%)';
    }

    /* 01 / 04 counter */
    if (wcDisp) {
      var n = idx + 1;
      wcDisp.textContent =
        (n < 10 ? '0' : '') + n + ' / ' + (N < 10 ? '0' : '') + N;
    }

    /* Reveal heading underline on first activation */
    if (titleUL && !titleUL._shown) {
      titleUL._shown = true;
      titleUL.classList.add('visible');
    }
  }

  /* ── Section sizing (unchanged) ─────────────────────────── */
  function setupLayout() {
    section.style.minHeight = (window.innerHeight + (N - 1) * SCROLL_PER_CARD) + 'px';
    var cardW = cards[0] ? cards[0].offsetWidth : 560;
    var pad   = Math.max(20, (window.innerWidth - cardW) / 2);
    track.style.paddingLeft  = pad + 'px';
    track.style.paddingRight = pad + 'px';
  }

  /* ── Scroll driver (unchanged) ──────────────────────────── */
  function onScroll() {
    var sectionTop = section.getBoundingClientRect().top + window.pageYOffset;
    var scrolled   = window.pageYOffset - sectionTop;
    var maxScroll  = (N - 1) * SCROLL_PER_CARD;

    var progress = Math.max(0, Math.min(maxScroll, scrolled));
    var cardW    = cards[0] ? cards[0].offsetWidth : 560;
    var targetX  = -(progress / SCROLL_PER_CARD) * (cardW + 24);

    if (window.gsap) {
      gsap.set(track, { x: targetX });
    } else {
      track.style.transform = 'translateX(' + targetX + 'px)';
    }

    var nearIdx = Math.min(N - 1, Math.round(progress / SCROLL_PER_CARD));
    if (nearIdx !== activeIdx) setActive(nearIdx);

    if (prog) {
      var pct = maxScroll > 0 ? (progress / maxScroll) * 100 : 0;
      prog.style.width = Math.min(100, pct).toFixed(1) + '%';
    }

    clearTimeout(snapTimer);
    if (!isSnapping && scrolled >= 0 && scrolled <= maxScroll) {
      snapTimer = setTimeout(function () {
        var snapIdx    = Math.max(0, Math.min(N - 1, Math.round(progress / SCROLL_PER_CARD)));
        var snapTarget = sectionTop + snapIdx * SCROLL_PER_CARD;
        if (Math.abs(window.pageYOffset - snapTarget) > 6) {
          isSnapping = true;
          window.scrollTo({ top: snapTarget, behavior: 'smooth' });
          setTimeout(function () { isSnapping = false; }, 700);
        }
      }, 200);
    }
  }

  /* ── Programmatic jump (unchanged) ─────────────────────── */
  function scrollToCard(idx) {
    idx = Math.max(0, Math.min(N - 1, idx));
    var sectionTop = section.getBoundingClientRect().top + window.pageYOffset;
    isSnapping = true;
    window.scrollTo({ top: sectionTop + idx * SCROLL_PER_CARD, behavior: 'smooth' });
    setTimeout(function () { isSnapping = false; }, 900);
    setActive(idx);
  }

  /* ── Arrow buttons ──────────────────────────────────────── */
  if (prev) prev.addEventListener('click', function () { scrollToCard(activeIdx - 1); });
  if (next) next.addEventListener('click', function () { scrollToCard(activeIdx + 1); });

  /* ── Keyboard ───────────────────────────────────────────── */
  document.addEventListener('keydown', function (e) {
    var r = section.getBoundingClientRect();
    if (r.top > window.innerHeight || r.bottom < 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); scrollToCard(activeIdx + 1); }
    if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   { e.preventDefault(); scrollToCard(activeIdx - 1); }
  });

  /* ── 3D Tilt + image parallax (active card only) ─────────
     Inline transform on mousemove; CSS hover takes back on leave. */
  cards.forEach(function (card) {
    var imgEl = card.querySelector('.wcard-img');

    card.addEventListener('mousemove', function (e) {
      if (!card.classList.contains('wcard--active')) return;
      var rect = card.getBoundingClientRect();
      var cx   = (e.clientX - rect.left) / rect.width  - 0.5; /* -0.5 … 0.5 */
      var cy   = (e.clientY - rect.top)  / rect.height - 0.5;
      card.style.transform =
        'perspective(1100px) rotateY(' + (cx * 14) + 'deg)' +
        ' rotateX(' + (-cy * 9) + 'deg)' +
        ' translateY(-14px) scale(1.025)';
      if (imgEl) {
        imgEl.style.transform =
          'scale(1.12) translate(' + (cx * 14) + 'px,' + (cy * 9) + 'px)';
      }
    });

    card.addEventListener('mouseleave', function () {
      if (!card.classList.contains('wcard--active')) return;
      card.style.transform = '';
      if (imgEl) imgEl.style.transform = '';
    });
  });

  /* ── Floating particles ─────────────────────────────────── */
  if (ptWrap) {
    var colors = [
      'rgba(255,122,24,.5)', 'rgba(255,158,44,.45)',
      'rgba(255,200,100,.35)', 'rgba(255,255,255,.4)',
      'rgba(129,140,248,.4)', 'rgba(16,185,129,.4)'
    ];
    var total = 24;
    for (var p = 0; p < total; p++) {
      (function (i) {
        var pt   = document.createElement('div');
        var size = 1.2 + Math.random() * 2.4;
        var col  = colors[Math.floor(Math.random() * colors.length)];
        var dur  = 7 + Math.random() * 11;
        pt.className = 'work-particle';
        pt.style.cssText = [
          'width:'  + size + 'px',
          'height:' + size + 'px',
          'left:'   + (4 + Math.random() * 92) + '%',
          'top:'    + (8 + Math.random() * 84) + '%',
          'background:' + col,
          'animation-duration:'  + dur + 's',
          'animation-delay:'     + (-Math.random() * dur) + 's'
        ].join(';');
        ptWrap.appendChild(pt);
      })(p);
    }
  }

  /* ── GitHub card animated counters ─────────────────────── */
  var ghCard     = section.querySelector('.wcard--gh');
  var ghCounters = ghCard ? ghCard.querySelectorAll('.gh-stat-num[data-target]') : [];
  if (ghCounters.length) {
    var cntFired = false;
    var cntObs   = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !cntFired) {
          cntFired = true;
          ghCounters.forEach(function (el) {
            var target = parseInt(el.getAttribute('data-target'), 10);
            var start  = performance.now();
            var dur    = 1600;
            (function tick() {
              var now = performance.now();
              var t   = Math.min(1, (now - start) / dur);
              var val = Math.round((1 - Math.pow(1 - t, 3)) * target);
              el.textContent = val;
              if (t < 1) requestAnimationFrame(tick);
            })();
          });
        }
      });
    }, { threshold: 0.25 });
    cntObs.observe(ghCard);
  }

  /* ── GSAP entrance animations ───────────────────────────── */
  if (window.gsap) {
    /* Header: stagger label → title → nav */
    var headFired = false;
    var headObs   = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && !headFired) {
          headFired = true;
          gsap.from('.work-sec .stacklabel', {
            opacity: 0, x: -24, duration: 0.55, ease: 'power3.out'
          });
          gsap.from('.work-sec .stack-title', {
            opacity: 0, y: 42, duration: 0.82, ease: 'power4.out', delay: 0.1
          });
          gsap.from('.wnav-btns', {
            opacity: 0, x: 20, duration: 0.52, ease: 'power3.out', delay: 0.22
          });
          gsap.from('#workProg', {
            opacity: 0, scaleX: 0, transformOrigin: 'left center',
            duration: 0.5, ease: 'power3.out', delay: 0.34
          });
          if (titleUL) {
            setTimeout(function () { titleUL.classList.add('visible'); }, 650);
            titleUL._shown = true;
          }
          headObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    headObs.observe(section);

    /* Cards: rise into place, then hand off to CSS classes */
    gsap.set(cards, { opacity: 0, y: 64, scale: 0.92 });
    var appeared = false;
    var entryObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !appeared) {
          appeared = true;
          gsap.to(cards, {
            opacity: 1, y: 0, scale: 1,
            duration: 0.82, stagger: 0.1, ease: 'power3.out',
            onComplete: function () {
              gsap.set(cards, { clearProps: 'opacity,y,scale' });
              setActive(activeIdx);
            }
          });
          entryObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    entryObs.observe(section);

    setTimeout(function () {
      if (!appeared) {
        appeared = true;
        gsap.set(cards, { clearProps: 'opacity,y,scale' });
        setActive(activeIdx);
      }
    }, 2500);
  } else {
    /* No GSAP fallback */
    setActive(0);
  }

  /* ── Init ────────────────────────────────────────────────── */
  setupLayout();
  onScroll();

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { setupLayout(); onScroll(); });
})();
