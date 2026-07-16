/* ============ MATTER.JS — attractor field (cursor-reactive) ============ */
(function () {
  const reduce  = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const wrapper = document.querySelector('#wrapper-canvas');
  if (reduce || !window.Matter || !wrapper) return;

  const { Engine, Render, Runner, World, Body, Bodies, Mouse, Common, Events } = Matter;

  function size() {
    return { w: wrapper.clientWidth || window.innerWidth, h: wrapper.clientHeight || window.innerHeight };
  }
  let s0 = size(), W = s0.w, H = s0.h;

  const engine = Engine.create();
  engine.world.gravity.x     = 0;
  engine.world.gravity.y     = 0;
  engine.world.gravity.scale = 0;

  const render = Render.create({
    element: wrapper,
    engine:  engine,
    options: { width: W, height: H, wireframes: false, background: 'transparent' },
  });

  const accents = ['#ff7a18', '#ff9e2c', '#ff4d00'];
  const bodies  = [];
  const clusters = W < 700 ? 28 : 60;

  for (let i = 0; i < clusters; i++) {
    const x  = Common.random(0, W);
    const y  = Common.random(0, H);
    const sz = Common.random() > 0.6 ? Common.random(10, 80) : Common.random(4, 60);
    const accent = Common.random() > 0.86;

    bodies.push(Bodies.polygon(x, y, Math.round(Common.random(3, 6)), sz, {
      mass: sz / 20, friction: 0, frictionAir: 0.02, angle: Math.random() * Math.PI * 2,
      render: {
        fillStyle:   accent ? '#241410' : '#1c1511',
        strokeStyle: accent ? accents[Math.floor(Common.random(0, accents.length))] : '#120d0a',
        lineWidth: 2,
      },
    }));

    const r = Common.random(0, 1);
    bodies.push(Bodies.circle(x, y, Common.random(2, 8), {
      mass: 0.1, friction: 0, frictionAir: 0.01,
      render: { fillStyle: r > 0.3 ? '#26201a' : '#332620', strokeStyle: '#120d0a', lineWidth: 2 },
    }));
    bodies.push(Bodies.circle(x, y, Common.random(2, 20), {
      mass: 6, friction: 0, frictionAir: 0,
      render: { fillStyle: r > 0.3 ? '#2a201a' : '#1f1712', strokeStyle: '#0d0a08', lineWidth: 4 },
    }));
    bodies.push(Bodies.circle(x, y, Common.random(2, 30), {
      mass: 0.2, friction: 0.6, frictionAir: 0.8,
      render: { fillStyle: '#181210', strokeStyle: '#0d0a08', lineWidth: 3 },
    }));
  }
  World.add(engine.world, bodies);

  // Attractor point: starts centre, eases toward cursor
  const A = { x: W / 2, y: H / 2 };

  /* Pure-black circle — acts as the cursor, but it's a real physics body:
     it rides the pointer and its momentum shoves the other shapes aside.
     Not added to `bodies` (so the attractor loop doesn't fight the cursor
     control), but added to the world last so it collides + renders on top. */
  const blackDot = Bodies.circle(A.x, A.y, 30, {
    mass: 10, friction: 0, frictionAir: 0,
    render: { fillStyle: '#000', strokeStyle: '#000', lineWidth: 0 },
  });
  World.add(engine.world, blackDot);

  /* Keep Matter mouse only to suppress wheel-scroll hijacking on the canvas */
  const mouse = Mouse.create(render.canvas);
  if (mouse.mousewheel) {
    mouse.element.removeEventListener('mousewheel',    mouse.mousewheel);
    mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel);
  }
  /* CRITICAL for mobile: Matter's Mouse binds touch handlers that call
     preventDefault() on touchmove — this blocks the page from scrolling over
     the hero. Remove them; we don't drag bodies, and our own passive listeners
     below handle the cursor effect without blocking scroll. */
  if (mouse.mousedown) mouse.element.removeEventListener('touchstart', mouse.mousedown);
  if (mouse.mousemove) mouse.element.removeEventListener('touchmove',  mouse.mousemove);
  if (mouse.mouseup)   mouse.element.removeEventListener('touchend',   mouse.mouseup);

  /* Own cursor tracker with strict bounds clamping.
     The built-in mouse.position.x is 0 (falsy) at the left edge, and can
     report coordinates outside [0,W]×[0,H] at screen extremes — both cause
     the attractor to jump and inject a sudden burst of force into every body. */
  const cursor = { x: W / 2, y: H / 2, inside: false };
  function trackPoint(clientX, clientY) {
    const rect = render.canvas.getBoundingClientRect();
    const px   = clientX - rect.left;
    const py   = clientY - rect.top;
    cursor.inside = px >= 0 && px <= W && py >= 0 && py <= H;
    if (cursor.inside) { cursor.x = px; cursor.y = py; }
  }
  window.addEventListener('mousemove', function (e) {
    trackPoint(e.clientX, e.clientY);
  });
  /* Touch — passive so the page can still scroll past the hero */
  window.addEventListener('touchmove', function (e) {
    if (e.touches && e.touches.length) trackPoint(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  window.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length) trackPoint(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  Events.on(engine, 'beforeUpdate', function () {
    if (cursor.inside) {
      A.x += (cursor.x - A.x) * 0.12;
      A.y += (cursor.y - A.y) * 0.12;
    }
    /* Hard clamp so A can never sit outside the viewport even on resize lag */
    A.x = Math.max(0, Math.min(W, A.x));
    A.y = Math.max(0, Math.min(H, A.y));

    /* Drive the black dot like a cursor: ease toward the pointer (or the
       attractor centre when the pointer is off-canvas), and carry that
       motion as velocity so collisions fling the surrounding shapes away. */
    const tx = cursor.inside ? cursor.x : A.x;
    const ty = cursor.inside ? cursor.y : A.y;
    const px = blackDot.position.x;
    const py = blackDot.position.y;
    const nx = px + (tx - px) * 0.35;
    const ny = py + (ty - py) * 0.35;
    Body.setPosition(blackDot, { x: nx, y: ny });
    Body.setVelocity(blackDot, { x: nx - px, y: ny - py });
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      Body.applyForce(b, b.position, {
        x: (A.x - b.position.x) * 1e-6,
        y: (A.y - b.position.y) * 1e-6,
      });
      // wrap around edges
      if      (b.position.x < -60)  Body.setPosition(b, { x: W + 50, y: b.position.y });
      else if (b.position.x > W + 60) Body.setPosition(b, { x: -50,   y: b.position.y });
      if      (b.position.y < -60)  Body.setPosition(b, { x: b.position.x, y: H + 50 });
      else if (b.position.y > H + 60) Body.setPosition(b, { x: b.position.x, y: -50  });
    }
  });

  const runner = Runner.create();
  Runner.run(runner, engine);
  Render.run(render);

  /* ── Pause the whole simulation once the hero leaves the screen ────────────
     Matter drives its own rAF loops for both physics and canvas painting, and
     neither stops on its own. Left running, the engine keeps integrating bodies
     and repainting a full-viewport canvas the entire time the visitor is far
     down the page — competing for frames with whatever they are actually
     looking at (the projects cube especially). Nothing here is visible when the
     hero is off-screen, so none of that work is worth doing. */
  let heroRunning = true;
  const heroObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting && !heroRunning) {
        heroRunning = true;
        Runner.run(runner, engine);
        Render.run(render);
      } else if (!entry.isIntersecting && heroRunning) {
        heroRunning = false;
        Runner.stop(runner);
        Render.stop(render);
      }
    });
  }, { threshold: 0 });
  heroObs.observe(render.canvas);

  let rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      const d = size(); W = d.w; H = d.h;
      render.canvas.width  = W;
      render.canvas.height = H;
      render.options.width  = W;
      render.options.height = H;
    }, 250);
  });
})();
