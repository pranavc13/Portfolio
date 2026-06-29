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

  /* ── Mobile: skip the scroll-driven carousel entirely ──
     The scroll-jacking + tall min-height traps the page scroll on phones.
     Instead, render a simple horizontally-swipeable row (handled by CSS via
     the .work-mobile class) so the page scrolls normally. */
  if (window.matchMedia('(max-width: 760px)').matches) {
    section.classList.add('work-mobile');
    return;
  }

  /* Per-card accent colors for dynamic glow */
  var CARD_COLORS = ['#ff7a18', '#10b981', '#818cf8', '#ff7a18'];

  /* ── Scroll config ──────────────────────────────────────── */
  var SCROLL_PER_CARD = 700;
  var activeIdx    = 0;
  var snapTimer    = null;
  var isSnapping   = false;
  var scrollRafId  = null;   /* rAF handle — cap updates to 1 per frame */
  var cachedTop    = 0;      /* section offsetTop — re-read only on resize */
  var cachedCardW  = 560;    /* card width — re-read only on resize */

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

  /* ── setActive: card classes + deferred UI updates ─────── */
  var glowTimer = null;
  function setActive(idx) {
    activeIdx = idx;

    /* Card classes — only opacity + scale toggle, both compositor-only */
    cards.forEach(function (card, i) {
      card.classList.toggle('wcard--active',   i === idx);
      card.classList.toggle('wcard--inactive', i !== idx);
    });

    /* Dots + counter + glow: deferred so they don't block the translate frame.
       requestAnimationFrame queues them AFTER the current paint. */
    requestAnimationFrame(function () {
      dots.forEach(function (d, i) { d.classList.toggle('active', i === idx); });

      if (wcDisp) {
        var n = idx + 1;
        wcDisp.textContent = (n < 10 ? '0' : '') + n + ' / ' + (N < 10 ? '0' : '') + N;
      }

      /* Glow: debounced 150ms so it only fires when user pauses —
         background change on a filtered element is expensive */
      clearTimeout(glowTimer);
      glowTimer = setTimeout(function () {
        if (!glowEl) return;
        var color = CARD_COLORS[Math.min(idx, CARD_COLORS.length - 1)];
        glowEl.style.background =
          'radial-gradient(circle,' + hexRgba(color, 0.22) + ' 0%,transparent 68%)';
      }, 150);

      if (titleUL && !titleUL._shown) {
        titleUL._shown = true;
        titleUL.classList.add('visible');
      }
    });
  }

  /* ── Section sizing + layout cache ─────────────────────── */
  function setupLayout() {
    cachedCardW = cards[0] ? cards[0].offsetWidth : 560;
    /* Force a layout read while we're already doing layout work */
    cachedTop   = section.getBoundingClientRect().top + window.pageYOffset;
    section.style.minHeight = (window.innerHeight + (N - 1) * SCROLL_PER_CARD) + 'px';
    var pad = Math.max(20, (window.innerWidth - cachedCardW) / 2);
    track.style.paddingLeft  = pad + 'px';
    track.style.paddingRight = pad + 'px';
  }

  /* ── Core scroll update (runs inside rAF) ───────────────── */
  function updateFrame() {
    scrollRafId = null;
    var scrolled  = window.pageYOffset - cachedTop;
    var maxScroll = (N - 1) * SCROLL_PER_CARD;
    var progress  = Math.max(0, Math.min(maxScroll, scrolled));
    var targetX   = -(progress / SCROLL_PER_CARD) * (cachedCardW + 24);

    /* Direct style — faster than gsap.set() in the hot path */
    track.style.transform = 'translate3d(' + targetX + 'px,0,0)';

    /* Active index — only class toggles (opacity+scale = compositor-only) */
    var nearIdx = Math.min(N - 1, Math.round(progress / SCROLL_PER_CARD));
    if (nearIdx !== activeIdx) setActive(nearIdx);

    /* Progress bar */
    if (prog) {
      var pct = maxScroll > 0 ? (progress / maxScroll) * 100 : 0;
      prog.style.width = Math.min(100, pct).toFixed(1) + '%';
    }

    /* Snap after pause */
    clearTimeout(snapTimer);
    if (!isSnapping && scrolled >= 0 && scrolled <= maxScroll) {
      snapTimer = setTimeout(function () {
        var snapIdx    = Math.max(0, Math.min(N - 1, Math.round(progress / SCROLL_PER_CARD)));
        var snapTarget = cachedTop + snapIdx * SCROLL_PER_CARD;
        if (Math.abs(window.pageYOffset - snapTarget) > 6) {
          isSnapping = true;
          window.scrollTo({ top: snapTarget, behavior: 'smooth' });
          setTimeout(function () { isSnapping = false; }, 700);
        }
      }, 200);
    }
  }

  /* ── Scroll listener — throttled to one rAF per frame ───── */
  function onScroll() {
    if (scrollRafId) return;
    scrollRafId = requestAnimationFrame(updateFrame);
  }

  /* ── Programmatic jump ──────────────────────────────────── */
  function scrollToCard(idx) {
    idx = Math.max(0, Math.min(N - 1, idx));
    isSnapping = true;
    window.scrollTo({ top: cachedTop + idx * SCROLL_PER_CARD, behavior: 'smooth' });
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
    var total = 12;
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

  /* ── Visibility observer: pause atmosphere when off-screen ─
     • Adds .ws-visible to section → CSS unpauses particles/blobs
     • Sets will-change only while section is near viewport      */
  var visObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        section.classList.add('ws-visible');
        track.style.willChange = 'transform';
      } else {
        section.classList.remove('ws-visible');
        track.style.willChange = 'auto'; /* release GPU layer when off-screen */
      }
    });
  }, { rootMargin: '200px 0px 200px 0px' }); /* activate slightly before entering view */
  visObs.observe(section);

  /* ── Init ────────────────────────────────────────────────── */
  setupLayout();
  onScroll();

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { setupLayout(); updateFrame(); });
})();
