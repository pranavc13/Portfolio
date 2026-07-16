/* ============================================================================
   WORK — ROTATING 3D BOX / CUBE  (scroll-driven)
   ----------------------------------------------------------------------------
   The four project panels are the FACES OF ONE SOLID BOX, not separate cards.
   The camera (CSS `perspective` on .work-track-wrap) is fixed; scrolling
   rotates the whole box so each face turns to the front in turn:

       Face 0 (SkillCircuit)  — front  : rotateY(0)   translateZ(R)
       Face 1 (JeevanChakra)  — right  : rotateY(90)  translateZ(R)
       Face 2 (GIS Urban AI)  — back   : rotateY(180) translateZ(R)
       Face 3 (GitHub)        — TOP    : rotateX(90)  translateZ(Rv)

   R  = half the face WIDTH  → the three side faces form a box of width W.
   Rv = half the face HEIGHT → the lid sits on top of that box.

   Scroll drives a continuous progress `p` in [0 .. 3]:
       p 0→1 : box yaws   0 → −90   (front  → right)   ── side faces share a
       p 1→2 : box yaws −90 → −180  (right  → back )      vertical edge, so it
       p 2→3 : box tilts  0 → +90   (back   → TOP  )      reads as one turning box
   A per-frame lerp eases the rendered angle toward the scroll target for the
   heavy, damped, "expensive" feel (no elastic overshoot). Only ONE transform
   (on the box container) is written per frame — the faces are static.
   ========================================================================== */
(function () {
  'use strict';

  var section = document.getElementById('projects');
  var wrap    = document.getElementById('workWrap');   /* perspective camera  */
  var box     = document.getElementById('workTrack');  /* the rotating cube   */
  var prev    = document.getElementById('wnavPrev');
  var next    = document.getElementById('wnavNext');
  var dotsEl  = document.getElementById('workDots');
  var prog    = document.getElementById('workProg');
  var glowEl  = document.getElementById('workActiveGlow');
  var wcDisp  = document.getElementById('wcDisplay');
  var ptWrap  = document.getElementById('workParticles');
  var titleUL = document.getElementById('workTitleUnderline');
  var infoEl  = document.getElementById('workInfo');
  var introEl = document.getElementById('workIntro');   /* big scroll-in title  */
  var headEl  = document.querySelector('#projects .work-head'); /* arrives w/box */

  if (!section || !box || !wrap) return;

  var faces = Array.prototype.slice.call(box.querySelectorAll('.wcard'));
  var N     = faces.length;
  if (N === 0) return;

  var SIDES = N - 1;      /* faces 0..N-2 are the vertical sides (yaw)          */
  var LAST  = N - 1;      /* final face is the TOP lid (revealed by tilt)       */

  var PHONE_Q   = window.matchMedia('(max-width: 760px)');
  var REDUCED   = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CARD_COLORS = ['#ff7a18', '#10b981', '#818cf8', '#ff7a18'];

  /* Phones get the SAME cube — this only tunes its pacing. (It used to bail out
     to a flat swipe rail here, which is why the 3D never appeared on a phone.) */
  var isPhone = PHONE_Q.matches;

  /* ── Motion configuration — every magic number named ────────────────────── */
  var CFG = {
    scrollPerFace: 640,   /* px of scroll to rotate the box one quarter-turn    */
    yawPerFace:    90,    /* deg the box yaws to bring the next SIDE face front */
    tiltReveal:    90,    /* deg the box tilts to drop the TOP lid down to front*/
    diagYaw:       26,    /* extra yaw swung mid-reveal → diagonal lid motion   */
    depthScale:    0.5,   /* face translateZ = depthScale × its own dimension   */
    lerp:          0.085, /* render→target easing per frame (heavier = silkier) */
    introHold:     1500,  /* ms the title holds alone before the box arrives    */
    infoSwap:      420    /* ms the info panel spends faded out while it swaps  */
  };

  /* Scroll the section owns — the intro is on a TIMER, so it costs no scroll. */
  function maxScrollPx() { return SIDES * CFG.scrollPerFace; }

  /* ── Layout cache — re-read only on resize ──────────────────────────────── */
  var cachedTop = 0, faceW = 560, faceH = 400, R = 280, Rv = 200;

  function layoutFaces() {
    faceW = faces[0] ? faces[0].offsetWidth  : 560;
    faceH = faces[0] ? faces[0].offsetHeight : 400;
    R  = faceW * CFG.depthScale;   /* half-width  → side-face push-out          */
    Rv = faceH * CFG.depthScale;   /* half-height → top-face push-out           */

    /* Each face gets its STATIC place on the box (written once, not per frame).
       translate(-50%,-50%) centres the face on the box origin; the rotate then
       translateZ pushes it out to its wall so the four faces enclose a volume. */
    faces.forEach(function (face, i) {
      var t;
      if (i === LAST) {
        /* TOP lid — laid flat on top of the box (rotateX +90 pushes it up by
           half the HEIGHT with its content facing up). The extra rotateY(180)
           pre-cancels the box's −180° yaw so, once the box has turned through
           all three side faces and tilts, the lid drops DOWN from the top edge
           and reads upright (not mirrored/upside-down). */
        t = 'translate(-50%,-50%) rotateY(180deg) rotateX(90deg) translateZ(' + Rv.toFixed(1) + 'px)';
        face.style.transformOrigin = '50% 50%';
      } else {
        /* Side wall — yawed to its quarter and pushed out by half the WIDTH */
        t = 'translate(-50%,-50%) rotateY(' + (i * 90) + 'deg) translateZ(' + R.toFixed(1) + 'px)';
        face.style.transformOrigin = '50% 50%';
      }
      face.style.transform = t;
    });
  }

  /* ── Layout ────────────────────────────────────────────────────────────────
     One path for every device now. The cube is scroll-driven, and scrolling is
     something a phone does natively, so there was never a real reason to swap
     in a flat card rail below 760px — only the old cost of the effect, which is
     gone now that the faces no longer carry backdrop-filters or animated
     shadows. Phones get the same box, sized and paced for a small screen. */
  function setupLayout() {
    isPhone = PHONE_Q.matches;

    /* A phone gets a longer runway per face. Touch flicks travel far more
       distance than a wheel notch — at the desktop budget a single hard flick
       covers all three quarter-turns at once and the projects blur past. The
       rotation SPEED per face is unchanged; there is simply more scroll behind
       each one, so an ordinary swipe advances about one face. */
    CFG.scrollPerFace = isPhone ? 760 : 640;

    /* wi-armed is what HIDES the stage. It is added by JS only — so if this
       script never runs, the box simply shows and nothing is lost. */
    if (!introStarted) section.classList.add('wi-armed');
    layoutFaces();
    cachedTop = section.getBoundingClientRect().top + window.pageYOffset;
    section.style.minHeight = (stableVH() + maxScrollPx()) + 'px';
  }

  /* Viewport height that does NOT flinch when the mobile URL bar shows or hides.
     window.innerHeight changes by ~60-100px as the bar slides away, and feeding
     that straight into the section height would resize the scroll track — and
     therefore shift every face's scroll position — in the middle of a swipe.
     The first measurement is kept and only a real change (rotation, window
     resize) replaces it. */
  var vhLock = 0;
  function stableVH() {
    if (!vhLock) vhLock = window.innerHeight;
    return vhLock;
  }

  /* ── hex → rgba (ambient glow) ──────────────────────────────────────────── */
  function hexRgba(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  /* ── Face number labels ─────────────────────────────────────────────────── */
  faces.forEach(function (face, i) {
    if (!face.classList.contains('wcard--gh')) {
      var num = document.createElement('span');
      num.className = 'wcard-num';
      num.textContent = '0' + (i + 1);
      face.appendChild(num);
    }
  });

  /* ── Nav dots ───────────────────────────────────────────────────────────── */
  var dots = [];
  if (dotsEl) {
    faces.forEach(function (_, i) {
      var d = document.createElement('button');
      d.className = 'wdot' + (i === 0 ? ' active' : '');
      d.setAttribute('aria-label', 'Go to project ' + (i + 1));
      d.addEventListener('click', function () { scrollToFace(i); });
      dotsEl.appendChild(d);
      dots.push(d);
    });
  }

  /* ── Active-face side effects: dots, counter, glow, per-face interactivity ─ */
  var activeIdx = -1, glowTimer = null, infoTimer = null, infoPrimed = false;

  /* Write the info panel for face `idx` and glide it in. Called only while the
     panel is faded out, so the content swap itself is never seen. */
  function fillInfo(idx) {
    if (!infoEl) return;
    var face = faces[idx];
    if (!face) return;
    var q = function (sel) { var el = face.querySelector(sel); return el ? el.textContent : ''; };
    var num = (idx + 1 < 10 ? '0' : '') + (idx + 1) + ' / ' + (N < 10 ? '0' : '') + N;

    infoEl.innerHTML =
      '<span class="work-info-idx">' + num + '</span>' +
      '<span class="work-info-tag">' + (q('.wcard-cat') || 'Selected Work') + '</span>' +
      '<h3 class="work-info-title">' + (q('.wcard-name') || '') + '</h3>' +
      (q('.wcard-desc') ? '<p class="work-info-desc">' + q('.wcard-desc') + '</p>' : '') +
      '<span class="work-info-rule"></span>';

    /* Even index → left rail, odd index → right rail */
    infoEl.classList.toggle('work-info--left',  idx % 2 === 0);
    infoEl.classList.toggle('work-info--right', idx % 2 === 1);
    infoEl.classList.add('show');
  }
  function setActive(idx) {
    if (idx === activeIdx) return;
    activeIdx = idx;

    faces.forEach(function (face, i) {
      var on = i === idx;
      face.classList.toggle('wcard--active', on);
      face.classList.toggle('wcard--inactive', !on);
      /* Only the face turned to the front is clickable; the others are angled
         away, so their buttons must not intercept the pointer. */
      face.style.pointerEvents = on ? 'auto' : 'none';
    });

    dots.forEach(function (d, i) { d.classList.toggle('active', i === idx); });

    /* Floating info card — cross-faded, never cut.
       The panel fades OUT first, swaps its content while it is invisible, then
       glides back in on the new project's rail. Swapping mid-fade is what keeps
       it smooth: rewriting the text while the panel is on screen (and forcing a
       reflow to replay the entrance) snaps it to the hidden rest position for
       one frame, which is the jolt this replaces. */
    if (infoEl) {
      infoEl.classList.remove('show');
      clearTimeout(infoTimer);
      infoTimer = setTimeout(function () { fillInfo(idx); }, infoPrimed ? CFG.infoSwap : 0);
      infoPrimed = true;
    }

    if (wcDisp) {
      var n = idx + 1;
      wcDisp.textContent = (n < 10 ? '0' : '') + n + ' / ' + (N < 10 ? '0' : '') + N;
    }

    clearTimeout(glowTimer);
    glowTimer = setTimeout(function () {
      if (!glowEl) return;
      var color = CARD_COLORS[Math.min(idx, CARD_COLORS.length - 1)];
      glowEl.style.background = 'radial-gradient(circle,' + hexRgba(color, 0.22) + ' 0%,transparent 68%)';
    }, 120);

    if (titleUL && !titleUL._shown) { titleUL._shown = true; titleUL.classList.add('visible'); }
  }

  /* ==========================================================================
     SCROLL → BOX ROTATION, eased per frame.
     ======================================================================== */
  var targetP = 0, renderP = 0, rafId = null, running = false;

  function readTarget() {
    var scrolled  = window.pageYOffset - cachedTop;
    var maxScroll = maxScrollPx();
    var clamped   = Math.max(0, Math.min(maxScroll, scrolled));
    targetP = CFG.scrollPerFace > 0 ? clamped / CFG.scrollPerFace : 0;

    if (prog) {
      var pct = maxScroll > 0 ? (clamped / maxScroll) * 100 : 0;
      prog.style.width = Math.min(100, pct).toFixed(1) + '%';
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     INTRO — a TIMED animation, not a scroll-driven one.
     The section announces itself the moment it comes into view: the title
     lands, holds alone for `introHold`, then dissolves as the box rises in.
     It runs on its own clock so a visitor who simply stops and looks still
     sees the whole beat — nothing here waits on further scrolling.
     All motion is CSS (see .wi-play / .wi-done); JS only flips the switches.
     ══════════════════════════════════════════════════════════════════════════ */
  var introStarted = false, introTimer = null;

  function finishIntro() {
    section.classList.add('wi-done');
    fireHeaderEntrance();
  }

  function playIntro() {
    if (introStarted) return;
    introStarted = true;
    section.classList.add('wi-armed');

    /* Already parked inside the section (reload / deep link / back-nav)?
       Show the finished state at once — replaying a 1.5s title beat under
       someone who is already reading the projects would just be in the way. */
    if (REDUCED || window.pageYOffset - cachedTop > 40) {
      section.classList.add('wi-instant', 'wi-play', 'wi-done');
      fireHeaderEntrance();
      return;
    }

    section.classList.add('wi-play');
    introTimer = setTimeout(finishIntro, CFG.introHold);
  }

  /* If the visitor scrolls into the rotation before the timer is up, the box
     must already be there — cut the hold short rather than rotate a hidden box. */
  function ensureIntroDone() {
    if (!introStarted || section.classList.contains('wi-done')) return;
    clearTimeout(introTimer);
    finishIntro();
  }

  /* Map progress → box angles.
     • yaw  spins the box through the SIDE faces (caps at the last side)
     • tilt only engages on the FINAL segment, lifting the top lid into view */
  function boxTransform(p) {
    if (REDUCED) return null;               /* handled by the flat fallback     */
    var u    = Math.max(0, Math.min(1, p - (SIDES - 1)));  /* final-segment 0..1 */
    /* Base yaw parks the box on its last side; a sine-bump of extra yaw swings
       out and back during the reveal so the lid sweeps in DIAGONALLY yet still
       settles square at the end (bump = 0 at u=0 and u=1). */
    var yaw  = -CFG.yawPerFace * Math.min(p, SIDES - 1) - CFG.diagYaw * Math.sin(u * Math.PI);
    /* Negative tilt → the box pitches back so the top lid drops DOWN from above. */
    var tilt = -CFG.tiltReveal * u;
    return 'rotateX(' + tilt.toFixed(2) + 'deg) rotateY(' + yaw.toFixed(2) + 'deg)';
  }

  function frame() {
    renderP += (targetP - renderP) * CFG.lerp;
    if (Math.abs(targetP - renderP) < 0.0005) renderP = targetP;

    if (REDUCED) {
      /* Reduced-motion: no rotation — faces stack flat and cross-fade. */
      faces.forEach(function (face, i) {
        face.style.transform = 'translate(-50%,-50%)';
        face.style.opacity   = (Math.round(renderP) === i) ? '1' : '0';
      });
    } else {
      box.style.transform = boxTransform(renderP);
    }

    setActive(Math.max(0, Math.min(LAST, Math.round(renderP))));

    if (Math.abs(targetP - renderP) > 0.0005) rafId = requestAnimationFrame(frame);
    else { running = false; rafId = null; }
  }

  function kick() { if (!running) { running = true; rafId = requestAnimationFrame(frame); } }
  function onScroll() {
    /* Safety net for the reveal: the box is hidden until the intro plays, so if
       the observer ever fails to fire we must still catch the section arriving
       — otherwise the stage stays blank for good. The rect read costs a layout,
       but only until the intro has started, after which this short-circuits. */
    if (!introStarted && section.getBoundingClientRect().top < window.innerHeight * 0.6) {
      playIntro();
    }
    /* Any scroll INTO the rotation means the box has to be on stage already. */
    if (window.pageYOffset - cachedTop > 30) ensureIntroDone();
    readTarget();
    kick();
  }

  /* ── Programmatic jump — lands mid-PARK, not on the edge of the turn ────── */
  function scrollToFace(idx) {
    idx = Math.max(0, Math.min(LAST, idx));
    ensureIntroDone();   /* jumping straight to a face must not skip the reveal */
    window.scrollTo({
      top: Math.round(cachedTop + idx * CFG.scrollPerFace),
      behavior: 'smooth'
    });
  }
  if (prev) prev.addEventListener('click', function () { scrollToFace(Math.round(targetP) - 1); });
  if (next) next.addEventListener('click', function () { scrollToFace(Math.round(targetP) + 1); });
  document.addEventListener('keydown', function (e) {
    var r = section.getBoundingClientRect();
    if (r.top > window.innerHeight || r.bottom < 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); scrollToFace(Math.round(targetP) + 1); }
    if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   { e.preventDefault(); scrollToFace(Math.round(targetP) - 1); }
  });

  /* ── Floating particles ─────────────────────────────────────────────────── */
  if (ptWrap) {
    var colors = ['rgba(255,122,24,.5)', 'rgba(255,158,44,.45)', 'rgba(255,200,100,.35)',
                  'rgba(255,255,255,.4)', 'rgba(129,140,248,.4)', 'rgba(16,185,129,.4)'];
    for (var pi = 0; pi < 12; pi++) {
      var pt = document.createElement('div');
      var size = 1.2 + Math.random() * 2.4, col = colors[Math.floor(Math.random() * colors.length)], dur = 7 + Math.random() * 11;
      pt.className = 'work-particle';
      pt.style.cssText = ['width:' + size + 'px', 'height:' + size + 'px',
        'left:' + (4 + Math.random() * 92) + '%', 'top:' + (8 + Math.random() * 84) + '%',
        'background:' + col, 'animation-duration:' + dur + 's', 'animation-delay:' + (-Math.random() * dur) + 's'].join(';');
      ptWrap.appendChild(pt);
    }
  }

  /* ── Header entrance (GSAP if present) ──────────────────────────────────────
     Fired by the intro hand-off on desktop (see finishIntro) and by plain
     intersection on mobile, where there is no intro beat. Either way it runs
     once, at the moment the header is actually on screen — never behind the
     intro's fade, which would spend the animation invisibly. */
  var headFired = false;
  function fireHeaderEntrance() {
    if (headFired) return;
    headFired = true;
    if (window.gsap) {
      gsap.from('.work-sec .stacklabel',  { opacity: 0, x: -24, duration: 0.55, ease: 'power3.out' });
      gsap.from('.work-sec .stack-title', { opacity: 0, y: 42, duration: 0.82, ease: 'power4.out', delay: 0.1 });
      gsap.from('.wnav-btns',             { opacity: 0, x: 20, duration: 0.52, ease: 'power3.out', delay: 0.22 });
      gsap.from('#workProg',              { opacity: 0, scaleX: 0, transformOrigin: 'left center', duration: 0.5, ease: 'power3.out', delay: 0.34 });
    }
    if (titleUL) { setTimeout(function () { titleUL.classList.add('visible'); }, 650); titleUL._shown = true; }
  }

  /* The header entrance is fired by the intro hand-off (finishIntro) on every
     device now that the intro plays everywhere — no separate observer needed. */

  /* ── Visibility observer: atmosphere + will-change ───────────────────────
     Deliberately NOT the stage reveal: this fires 200px BEFORE the section
     arrives, which is what used to flash the SkillCircuit face on screen ahead
     of the intro. The stage is owned solely by the intro's wi-done class. */
  var visObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        section.classList.add('ws-visible');
        box.style.willChange = 'transform';
        kick();
      } else {
        section.classList.remove('ws-visible');
        box.style.willChange = 'auto';
      }
    });
  }, { rootMargin: '200px 0px 200px 0px' });
  visObs.observe(section);

  /* Intro trigger — fires once the section's top edge has risen into the upper
     60% of the viewport, leaving it ~40vh of scroll to play the beat before the
     panel pins.

     NOT a ratio threshold: this section is several viewports tall, so its
     intersectionRatio maxes out around vh/sectionHeight (~0.26 at 900px) and any
     threshold above that would never fire at all — leaving the box hidden
     forever. A rootMargin band is measured against the viewport, not the
     target's own height, so it is immune to the section growing. */
  var introObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { playIntro(); introObs.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -40% 0px', threshold: 0 });
  introObs.observe(section);

  /* ── Init ───────────────────────────────────────────────────────────────── */
  function sync() {
    setupLayout();
    readTarget();
    renderP = targetP;   /* snap: a reload mid-section must not replay the turn */
    if (!REDUCED) box.style.transform = boxTransform(renderP);
    setActive(Math.max(0, Math.min(LAST, Math.round(renderP))));
  }
  sync();

  window.addEventListener('scroll', onScroll, { passive: true });

  /* ── Resize / rotate ───────────────────────────────────────────────────────
     Trailing edge only, and ignoring the mobile URL bar. A phone fires `resize`
     every time that bar slides in or out — a height-only change of ~60-100px
     with the width untouched. Re-measuring on those would rewrite the section
     height and cachedTop mid-scroll and visibly jump the cube, so we only
     re-measure when the width changes (rotation, real resize) or the height
     moves further than any browser chrome could account for. */
  var lastW = window.innerWidth, lastH = window.innerHeight;
  var URL_BAR_SLOP = 140;   /* px of height change attributable to browser chrome */
  var resizeTimer = null;

  function onResize() {
    var w = window.innerWidth, h = window.innerHeight;
    var widthChanged = w !== lastW;
    var bigHeightJump = Math.abs(h - lastH) > URL_BAR_SLOP;
    lastW = w; lastH = h;
    if (!widthChanged && !bigHeightJump) return;   /* URL bar only — ignore */

    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      vhLock = window.innerHeight;   /* genuine viewport change → re-lock */
      sync();
      kick();
    }, 140);
  }
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', function () {
    /* Rotation always invalidates the lock, and innerHeight is not reliable
       until after the rotation settles. */
    setTimeout(function () { vhLock = 0; lastW = 0; onResize(); }, 120);
  }, { passive: true });
})();
