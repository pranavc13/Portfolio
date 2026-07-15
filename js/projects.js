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

  if (!section || !box || !wrap) return;

  var faces = Array.prototype.slice.call(box.querySelectorAll('.wcard'));
  var N     = faces.length;
  if (N === 0) return;

  var SIDES = N - 1;      /* faces 0..N-2 are the vertical sides (yaw)          */
  var LAST  = N - 1;      /* final face is the TOP lid (revealed by tilt)       */

  /* ── Mobile: bail out to the simple horizontal-swipe fallback ── */
  if (window.matchMedia('(max-width: 760px)').matches) {
    section.classList.add('work-mobile');
    return;
  }

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CARD_COLORS = ['#ff7a18', '#10b981', '#818cf8', '#ff7a18'];

  /* ── Motion configuration — every magic number named ────────────────────── */
  var CFG = {
    scrollPerFace: 640,   /* px of scroll to rotate the box one quarter-turn    */
    yawPerFace:    90,    /* deg the box yaws to bring the next SIDE face front */
    tiltReveal:    90,    /* deg the box tilts to drop the TOP lid down to front*/
    diagYaw:       26,    /* extra yaw swung mid-reveal → diagonal lid motion   */
    depthScale:    0.5,   /* face translateZ = depthScale × its own dimension   */
    lerp:          0.085  /* render→target easing per frame (heavier = silkier) */
  };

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

  function setupLayout() {
    layoutFaces();
    cachedTop = section.getBoundingClientRect().top + window.pageYOffset;
    section.style.minHeight = (window.innerHeight + (N - 1) * CFG.scrollPerFace) + 'px';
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
  var activeIdx = -1, glowTimer = null;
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

    /* Floating info card: rebuild from the active face, alternate its side
       (project 1 → left, 2 → right, 3 → left …), and replay the entrance. */
    if (infoEl) {
      var face = faces[idx];
      var q = function (sel) { var el = face.querySelector(sel); return el ? el.textContent : ''; };
      var num = (idx + 1 < 10 ? '0' : '') + (idx + 1) + ' / ' + (N < 10 ? '0' : '') + N;
      infoEl.innerHTML =
        '<span class="work-info-idx">' + num + '</span>' +
        '<span class="work-info-tag">' + (q('.wcard-cat') || 'Selected Work') + '</span>' +
        '<h3 class="work-info-title">' + (q('.wcard-name') || '') + '</h3>' +
        (q('.wcard-desc') ? '<p class="work-info-desc">' + q('.wcard-desc') + '</p>' : '');
      /* Even index → left rail, odd index → right rail */
      infoEl.classList.toggle('work-info--left',  idx % 2 === 0);
      infoEl.classList.toggle('work-info--right', idx % 2 === 1);
      infoEl.classList.remove('show');
      void infoEl.offsetWidth;              /* reflow → restart the entrance anim */
      infoEl.classList.add('show');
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
    var maxScroll = (N - 1) * CFG.scrollPerFace;
    var clamped   = Math.max(0, Math.min(maxScroll, scrolled));
    targetP = CFG.scrollPerFace > 0 ? clamped / CFG.scrollPerFace : 0;

    if (prog) {
      var pct = maxScroll > 0 ? (clamped / maxScroll) * 100 : 0;
      prog.style.width = Math.min(100, pct).toFixed(1) + '%';
    }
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
  function onScroll() { readTarget(); kick(); }

  /* ── Programmatic jump ──────────────────────────────────────────────────── */
  function scrollToFace(idx) {
    idx = Math.max(0, Math.min(LAST, idx));
    window.scrollTo({ top: cachedTop + idx * CFG.scrollPerFace, behavior: 'smooth' });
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

  /* ── Header entrance (GSAP if present) ──────────────────────────────────── */
  if (window.gsap) {
    var headFired = false;
    var headObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && !headFired) {
          headFired = true;
          gsap.from('.work-sec .stacklabel',  { opacity: 0, x: -24, duration: 0.55, ease: 'power3.out' });
          gsap.from('.work-sec .stack-title', { opacity: 0, y: 42, duration: 0.82, ease: 'power4.out', delay: 0.1 });
          gsap.from('.wnav-btns',             { opacity: 0, x: 20, duration: 0.52, ease: 'power3.out', delay: 0.22 });
          gsap.from('#workProg',              { opacity: 0, scaleX: 0, transformOrigin: 'left center', duration: 0.5, ease: 'power3.out', delay: 0.34 });
          if (titleUL) { setTimeout(function () { titleUL.classList.add('visible'); }, 650); titleUL._shown = true; }
          headObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    headObs.observe(section);
  }

  /* ── Visibility observer: fade the stage in, toggle will-change ─────────── */
  var stageRevealed = false;
  function revealStage() { if (!stageRevealed) { stageRevealed = true; wrap.classList.add('work-3d-in'); } }
  var visObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        section.classList.add('ws-visible');
        revealStage();
        box.style.willChange = 'transform';
        kick();
      } else {
        section.classList.remove('ws-visible');
        box.style.willChange = 'auto';
      }
    });
  }, { rootMargin: '200px 0px 200px 0px' });
  visObs.observe(section);
  setTimeout(revealStage, 2000);   /* failsafe: never leave the stage hidden   */

  /* ── Init ───────────────────────────────────────────────────────────────── */
  setupLayout();
  readTarget();
  renderP = targetP;
  if (!REDUCED) box.style.transform = boxTransform(renderP);
  setActive(Math.max(0, Math.min(LAST, Math.round(renderP))));

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { setupLayout(); readTarget(); kick(); });
})();
