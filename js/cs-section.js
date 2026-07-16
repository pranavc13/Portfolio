/* ============ CS HUB — viewport-filling 3D network ============ */
(function () {
  'use strict';

  var canvas  = document.getElementById('csCanvas');
  var section = document.getElementById('cs-hub');
  var panelR  = document.getElementById('csPanelRight');
  var backBtn = document.getElementById('csBack');
  var fTitle  = document.getElementById('csFTitle');
  var fDesc   = document.getElementById('csFDesc');
  var fList   = document.getElementById('csFList');
  var fQuote  = document.getElementById('csFQuote');

  if (!canvas || !section) return;

  var ctx = canvas.getContext('2d');
  var W, H, cx, cy;
  var SCALE = 400;   /* recomputed in resize() — viewport-relative */
  var FOV   = 960;   /* recomputed in resize() — always > max satellite depth */
  var autoRotY   = 0;
  var manRotY    = 0;
  var rotX       = 0.20;
  var isDrag     = false;
  var dragMoved  = 0;      /* px travelled — distinguishes a drag from a click  */
  var lastDX     = 0;
  var rafId      = null;
  var allCatProj = [];

  /* ── Interaction state ─────────────────────────────────────────────────────
     The fact nodes used to render identically to the decorative satellite dust
     and gave no hover feedback, so nothing marked them as clickable. These
     drive a hover highlight, a title label and a resting pulse — the cues that
     tell a visitor where to aim. */
  var mouseX = -1e5, mouseY = -1e5;   /* canvas-space pointer                   */
  var hoverIdx  = -1;                 /* index into allCatProj, live per frame  */
  var openFact  = -1;                 /* factIdx currently shown in the panel   */
  var hasPointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var T0 = (window.performance && performance.now) ? performance.now() : Date.now();
  function now() {
    return ((window.performance && performance.now) ? performance.now() : Date.now()) - T0;
  }

  /* ── 33 CS facts ────────────────────────────────────────── */
  var FACTS = [
    {
      title: 'The Very First Computer Mouse',
      desc:  'The first computer mouse was invented by Douglas Engelbart in 1964 and was carved entirely out of wood with only a single button.',
      bullets: ['Created at the Stanford Research Institute', 'Named "mouse" because the cord resembled a tail', 'Engelbart received no royalties — the patent expired before the mouse went mainstream'],
      quote:  '"The digital revolution is far more significant than the invention of writing." — Douglas Engelbart'
    },
    {
      title: 'A Byte Has Exactly 256 Values',
      desc:  'A single byte consists of 8 bits and can represent exactly 256 different values (0–255). All digital information — text, images, video — is built from billions of these tiny units.',
      bullets: ['8 bits = 2⁸ = 256 possible combinations', 'A 24-bit colour pixel uses 3 bytes (R, G, B)', 'ASCII encodes English characters using 7 bits per character'],
      quote:  '"Information is the resolution of uncertainty." — Claude Shannon'
    },
    {
      title: 'Apollo 11 vs a USB-C Charger',
      desc:  'The Apollo Guidance Computer that successfully landed humans on the moon in 1969 had less processing power than the microchip embedded inside a modern USB-C phone charger.',
      bullets: ['AGC ran at 0.043 MHz; modern chargers use ~48 MHz chips', 'The AGC had just 4 KB of RAM and 72 KB of read-only memory', 'Margaret Hamilton led the team that wrote its software by hand'],
      quote:  '"That\'s one small step for man, one giant leap for mankind." — Neil Armstrong'
    },
    {
      title: 'CAPTCHA is an Acronym',
      desc:  'CAPTCHA stands for "Completely Automated Public Turing test to tell Computers and Humans Apart." It was invented at Carnegie Mellon University in 2000.',
      bullets: ['Based on Alan Turing\'s concept of a machine that can mimic human behaviour', 'Modern CAPTCHAs helped digitise millions of books and street signs for Google', 'AI can now solve image-based CAPTCHAs more accurately than humans'],
      quote:  '"The best way to predict the future is to invent it." — Alan Kay'
    },
    {
      title: 'QWERTY Was Designed to Slow You Down',
      desc:  'The QWERTY keyboard layout was deliberately engineered to slow typists down and prevent the mechanical keys of early typewriters from jamming when struck too fast.',
      bullets: ['Invented by Christopher Sholes in 1873', 'The Dvorak layout is provably faster but never replaced QWERTY', 'The word "typewriter" can be typed using only the top row of keys'],
      quote:  '"We shape our tools, and thereafter our tools shape us." — Marshall McLuhan'
    },
    {
      title: 'The First Domain Name Ever Registered',
      desc:  'The very first domain name ever registered on the internet was Symbolics.com on March 15, 1985 — over a decade before most people had heard of the internet.',
      bullets: ['Registered by Symbolics Inc., a computer manufacturer', 'It was purchased by an internet history preservation company in 2009', 'Today over 350 million domain names are registered worldwide'],
      quote:  '"The internet is the world\'s largest experiment in anarchy." — Craig Newmark'
    },
    {
      title: 'An Algorithm is Just a Recipe',
      desc:  'An algorithm is a finite, unambiguous sequence of step-by-step instructions designed to solve a specific problem or accomplish a computation — like a recipe for a computer.',
      bullets: ['QuickSort can handle 1 million items in ~20 million comparisons', 'Dijkstra\'s algorithm powers every GPS navigation system on Earth', 'Google\'s search algorithm evaluates over 200 factors per query'],
      quote:  '"An algorithm must be seen to be believed." — Donald Knuth'
    },
    {
      title: 'Why 1 KB is Not 1,000 Bytes',
      desc:  'A kilobyte is technically 1,024 bytes, not 1,000, because computer architecture is built entirely on base-2 (binary) mathematics, not the base-10 system humans use for counting.',
      bullets: ['2¹⁰ = 1,024 — the closest power of 2 to 1,000', 'Hard drive manufacturers use 1,000 bytes = 1 KB to make drives look larger', 'A mebibyte (MiB) is 1,048,576 bytes; a megabyte (MB) is 1,000,000 bytes'],
      quote:  '"There are only 10 types of people in the world: those who understand binary and those who don\'t."'
    },
    {
      title: 'What Actually is "The Cloud"?',
      desc:  'The "cloud" in cloud computing simply means software and services running on someone else\'s servers in a data center, accessed over the internet rather than stored locally on your device.',
      bullets: ['Amazon Web Services, built to run Amazon.com, now powers a third of the internet', 'Cloud data centers consume roughly 200 terawatt-hours of electricity per year', 'The term was popularised after it appeared in a 2006 Google CEO presentation'],
      quote:  '"The cloud is just someone else\'s computer." — Common tech adage'
    },
    {
      title: 'The First Interactive Computer Game',
      desc:  'The first interactive computer game is widely considered to be "Spacewar!", developed in 1962 by students at MIT on a PDP-1 mainframe that cost $120,000.',
      bullets: ['Programmed by Steve Russell and collaborators at MIT', 'Ran on a computer with 9 KB of memory', 'Its code was freely shared — one of the earliest pieces of open-source software'],
      quote:  '"Exploration is play at its highest form." — Albert Einstein'
    },
    {
      title: 'CPU vs GPU: Brain vs Brawn',
      desc:  'A CPU (Central Processing Unit) handles complex, varied tasks sequentially — it\'s the brain. A GPU (Graphics Processing Unit) handles thousands of simple tasks in parallel — it\'s pure muscle.',
      bullets: ['A modern GPU has thousands of cores; a CPU typically has 8–32', 'GPUs were originally built for rendering game graphics', 'GPUs now train almost all large AI models including ChatGPT and Gemini'],
      quote:  '"Parallelism is the key to the future of computing." — Jensen Huang'
    },
    {
      title: 'HTML is NOT a Programming Language',
      desc:  'HTML (HyperText Markup Language) is not a programming language because it contains no functional logic, no variables, and no conditions. It is purely a markup language for structuring content.',
      bullets: ['Created by Tim Berners-Lee in 1991', 'CSS handles appearance; JavaScript handles behaviour; HTML handles structure', 'The latest version, HTML5, introduced native audio, video, and canvas support'],
      quote:  '"The Web is more a social creation than a technical one." — Tim Berners-Lee'
    },
    {
      title: 'Pixel = Picture + Element',
      desc:  'The word "pixel" is a portmanteau created by combining the words "picture" and "element." It refers to the smallest individual point of colour in a digital display.',
      bullets: ['A 4K display contains 8,294,400 pixels', 'Sub-pixel rendering tricks the eye by individually lighting R, G, B components', 'The human eye can distinguish about 1 million different colours'],
      quote:  '"Design is not just what it looks like and feels like. Design is how it works." — Steve Jobs'
    },
    {
      title: 'Stack Overflow: The Real Meaning',
      desc:  'A "stack overflow" error occurs when a program tries to use more memory in the call stack than has been allocated — almost always caused by a function calling itself indefinitely (infinite recursion).',
      bullets: ['The call stack typically holds 1–8 MB depending on the OS and language', 'Stack Overflow (the website) was founded in 2008 by Joel Spolsky and Jeff Atwood', 'Tail-call optimisation allows some recursive functions to avoid this problem entirely'],
      quote:  '"To understand recursion, you must first understand recursion."'
    },
    {
      title: 'Wi-Fi Does Not Stand for Anything',
      desc:  'Wi-Fi is NOT an abbreviation for "Wireless Fidelity." It is a trademarked brand name invented by a marketing firm simply because it sounded catchy and rhymed with Hi-Fi audio.',
      bullets: ['The IEEE 802.11 standard is the actual technical name for Wi-Fi', 'The Wi-Fi Alliance was founded in 1999 to certify wireless devices', 'Wi-Fi 7 (802.11be) can reach theoretical speeds of 46 Gbps'],
      quote:  '"A good name is more desirable than great riches." — Proverbs 22:1'
    },
    {
      title: 'The Turing Machine',
      desc:  'A Turing machine is a theoretical mathematical model of computation described by Alan Turing in 1936. It can simulate the logic of any computer algorithm ever conceived.',
      bullets: ['The model uses a tape of infinite length and a set of simple rules', 'It forms the theoretical foundation for all modern computing', 'Turing invented it to solve the "Entscheidungsproblem" (decision problem)'],
      quote:  '"We can only see a short distance ahead, but we can see plenty there that needs to be done." — Alan Turing'
    },
    {
      title: 'Deep Blue Defeats Kasparov',
      desc:  'In 1997, IBM\'s Deep Blue supercomputer made history by becoming the first machine to defeat a reigning world chess champion, Garry Kasparov, in a formal six-game match.',
      bullets: ['Deep Blue could evaluate 200 million chess positions per second', 'Kasparov accused IBM of cheating, citing an inexplicable winning move in Game 2', 'IBM dismantled Deep Blue immediately after the match'],
      quote:  '"Chess is the art of analysis." — Mikhail Botvinnik'
    },
    {
      title: 'What is an API?',
      desc:  'An API (Application Programming Interface) acts as a digital middleman, defining a standard set of rules that allow two completely different software applications to communicate and exchange data securely.',
      bullets: ['When you "Sign in with Google," that login process is handled by Google\'s API', 'Stripe\'s payment API is used by millions of websites without them building a payment system', 'The average smartphone uses 32+ different APIs simultaneously'],
      quote:  '"APIs are the connective tissue of the modern digital economy." — Kin Lane'
    },
    {
      title: 'Xbox Was "The DirectX Box"',
      desc:  'The original Microsoft Xbox was internally named the "DirectX Box" because it was designed specifically to showcase Microsoft\'s DirectX graphics technology to game developers.',
      bullets: ['The name was shortened to "Xbox" before launch in 2001', 'Bill Gates personally unveiled it at CES in January 2001', 'The Xbox used a standard Intel Pentium III processor and NVIDIA GPU'],
      quote:  '"Games are the most elevated form of investigation." — Albert Einstein'
    },
    {
      title: 'What is a Web Cookie?',
      desc:  'A web cookie is simply a small text file that a website sends to your browser to be stored on your computer, allowing the site to remember stateful information like your login status.',
      bullets: ['Invented by Lou Montulli at Netscape in 1994', 'Third-party cookies track you across different websites for advertising', 'The average website uses 15–25 cookies; some retail sites use over 100'],
      quote:  '"Privacy is not something that I\'m merely entitled to, it\'s an absolute prerequisite." — Marlon Brando'
    },
    {
      title: 'Open-Source is a Legal Contract',
      desc:  'Open-source software releases its source code under a formal license that legally grants anyone the right to study, modify, and distribute the code — often even for commercial purposes.',
      bullets: ['Linux, Android, and Firefox are all open-source', 'The GNU GPL (1989) was the first popular open-source license', 'Over 90% of the world\'s top servers run on open-source Linux'],
      quote:  '"Software is like sex: it\'s better when it\'s free." — Linus Torvalds'
    },
    {
      title: 'The First Web Browser',
      desc:  'The very first web browser was created by Tim Berners-Lee in 1990 and called "WorldWideWeb." It was later renamed "Nexus" to avoid confusion with the actual internet network.',
      bullets: ['It could only run on NeXT computers, limiting its early reach', 'The browser and web server were both running on the same NeXT machine at CERN', 'Berners-Lee deliberately did not patent the World Wide Web, giving it to the world for free'],
      quote:  '"The original purpose of the web was to be a collaborative space where you can communicate through sharing information." — Tim Berners-Lee'
    },
    {
      title: 'Quantum Computing & Qubits',
      desc:  'Classical computers use bits that are definitively 0 or 1. Quantum computers use "qubits" which exist in a state of 0, 1, or both simultaneously due to a quantum property called superposition.',
      bullets: ['A 300-qubit computer could represent more states than atoms in the observable universe', 'Google claimed "quantum supremacy" in 2019, solving a task in 200 seconds that would take classical computers 10,000 years', 'Quantum computers excel at cryptography, simulation, and optimisation — not general computing'],
      quote:  '"God does not play dice with the universe." — Albert Einstein (on quantum randomness)'
    },
    {
      title: 'The True Origin of "Hacker"',
      desc:  'The word "hacker" originated at MIT in the 1960s to describe incredibly skilled programmers who loved exploring the absolute limits of what code could do — long before it became associated with crime.',
      bullets: ['MIT\'s Tech Model Railroad Club first used "hack" in 1959 to mean an elegant technical solution', 'The media rebranded "hacker" as malicious following the 1983 film "WarGames"', '"Ethical hackers" (penetration testers) are now legally hired to break into systems'],
      quote:  '"The hacker ethic: access to computers should be unlimited and total." — Steven Levy'
    },
    {
      title: 'Big O Notation Explained',
      desc:  'Big O Notation classifies how an algorithm\'s time or memory requirements scale as the size of its input grows infinitely. It\'s the universal language for measuring algorithm efficiency.',
      bullets: ['O(1) = constant time: always the same speed regardless of input size', 'O(n²) = quadratic time: doubling input quadruples the work — very slow', 'O(log n) = logarithmic: each step halves the problem — binary search'],
      quote:  '"Premature optimisation is the root of all evil." — Donald Knuth'
    },
    {
      title: 'What Does a Compiler Actually Do?',
      desc:  'A compiler translates the entire human-readable source code written by a developer into raw machine code (binary 0s and 1s) that a processor can directly understand and execute.',
      bullets: ['GCC (GNU Compiler Collection) compiles C code used in Linux, Android, and most servers', 'Compiled code runs 10–100× faster than interpreted code (like Python)', 'The first compiler was written by Grace Hopper in 1952 — many said it was impossible'],
      quote:  '"The most important thing about a program is whether it accomplishes the intention of its user." — Michael Jackson'
    },
    {
      title: 'The Cambridge Coffee Pot Webcam',
      desc:  'The world\'s first webcam was set up at Cambridge University\'s Computer Science department in 1991 for one simple purpose: to monitor a coffee pot so researchers wouldn\'t waste a trip if it was empty.',
      bullets: ['It captured 1 frame per minute and was only 128×128 pixels', 'In 1993 it was connected to the internet, becoming the world\'s first live streaming webcam', 'The coffee pot was auctioned off for £3,350 when the lab moved in 2001'],
      quote:  '"Necessity is the mother of invention." — Plato'
    },
    {
      title: 'Deleting a File Does Not Erase It',
      desc:  'When you delete a file, the operating system does NOT immediately destroy the data. It simply removes the pointer that led to the file, marking that disk space as available to be overwritten later.',
      bullets: ['This is why forensic software can recover "deleted" files from crime scenes', 'An SSD\'s TRIM command is one of the few ways deletion actually erases data promptly', 'Secure erase tools overwrite the space 7+ times to prevent recovery'],
      quote:  '"Data is like garbage. You\'d better know what you are going to do with it before you collect it." — Mark Twain (adapted)'
    },
    {
      title: 'Brute Force: Guessing Every Password',
      desc:  'A "brute force attack" involves a program systematically trying every possible combination of characters until the correct password is guessed — essentially the most straightforward cyberattack possible.',
      bullets: ['An 8-character password using letters, numbers, and symbols = 6 quadrillion possibilities', 'Modern GPUs can test billions of password guesses per second', 'Adding just 2 characters to a password makes it roughly 10,000× harder to crack'],
      quote:  '"Security is only as strong as the weakest link." — Common security maxim'
    },
    {
      title: 'The Ping of Death',
      desc:  'The "Ping of Death" was a cyberattack from the 1990s that involved sending a malformed network packet larger than 65,535 bytes to a target, causing its networking stack to overflow and crash.',
      bullets: ['It exploited a bug in the IPv4 TCP/IP implementation common across major operating systems', 'A simple patch released in 1997 permanently eliminated the vulnerability', 'A variant called "Ping of Death v2" resurfaced in 2013, targeting Windows 8 and Server 2012'],
      quote:  '"The only secure computer is one that\'s unplugged, locked in a safe, and buried 20 feet underground." — Gene Spafford'
    },
    {
      title: 'Classes are Blueprints; Objects are Buildings',
      desc:  'In object-oriented programming, a "Class" is a blueprint defining structure and behaviour, while an "Object" is a concrete instance created from that blueprint — like the difference between a floor plan and an actual house.',
      bullets: ['Java, Python, C++, and C# are the most popular object-oriented languages', 'A single class can be used to instantiate thousands of independent objects', 'Encapsulation, Inheritance, and Polymorphism are the three core OOP principles'],
      quote:  '"Object-oriented programming is an exceptionally bad idea which could only have originated in California." — Edsger Dijkstra'
    },
    {
      title: 'The Internet ≠ The World Wide Web',
      desc:  'The internet and the World Wide Web are not the same thing. The internet is the physical, global network of connected computers. The Web is just one service — a system of linked documents — that runs on top of that network.',
      bullets: ['Email, FTP, SSH, and VoIP are other services running on the internet that are NOT the web', 'The web was invented by Tim Berners-Lee in 1989; the internet\'s origins date to 1969 (ARPANET)', 'Over 60% of internet traffic is now video streaming — mostly not "web pages" in the traditional sense'],
      quote:  '"The internet is becoming the town square for the global village of tomorrow." — Bill Gates'
    },
    {
      title: 'What is Phishing?',
      desc:  'Phishing is a social engineering attack where a bad actor sends a fraudulent message — disguised as a trusted source — to trick a person into revealing passwords, credit card numbers, or installing malware.',
      bullets: ['The term comes from "fishing" — using bait to hook victims', 'Phishing is responsible for over 90% of all successful cyberattacks', '"Spear phishing" targets specific individuals with personalised messages for a much higher success rate'],
      quote:  '"The weakest link in any security system is the human who operates it." — Kevin Mitnick'
    }
  ];

  /* ── Node pool (unit-sphere coordinates, scaled at render time) ── */
  var N         = FACTS.length;
  /* Phones draw the same scene on a fraction of the GPU/CPU budget, and the
     decorative dust is the cheapest thing to spend less on — the fact nodes
     (the interactive part) are never reduced. */
  var SAT_COUNT = window.innerWidth <= 760 ? 55 : 140;

  /* ── Pre-rendered glow sprite ──────────────────────────────────────────────
     Every fact node used to build a fresh createRadialGradient + arc fill on
     every frame — 33 gradient objects allocated and rasterised per frame, 60
     times a second, which is the single heaviest thing in this loop and hurts
     phones worst. The glow is the same picture every time, so it is painted
     ONCE here and blitted per node with drawImage instead. */
  var GLOW_R = 64;
  var glowSprite = (function () {
    var c = document.createElement('canvas');
    c.width = c.height = GLOW_R * 2;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(GLOW_R, GLOW_R, 0, GLOW_R, GLOW_R, GLOW_R);
    grad.addColorStop(0,   'rgba(255,150,60,1)');
    grad.addColorStop(0.5, 'rgba(255,100,18,0.28)');
    grad.addColorStop(1,   'rgba(255,70,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, GLOW_R * 2, GLOW_R * 2);
    return c;
  })();

  var catNodes = [];   /* { bxU, byU, bzU, factIdx } — unit sphere (r=1) */
  var satNodes = [];   /* { bxU, byU, bzU, brightness, size } — r ≈ 1.15–1.75 */
  var satLinks = [];   /* pre-computed nearest-4 satellite indices per cat */

  (function buildGraph() {
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < N; i++) {
      var yy = 1 - (i / (N - 1)) * 2;
      var rr = Math.sqrt(Math.max(0, 1 - yy * yy));
      var th = golden * i;
      catNodes.push({
        bxU:     rr * Math.cos(th),
        byU:     yy,
        bzU:     rr * Math.sin(th),
        factIdx: i
      });
    }

    for (var s = 0; s < SAT_COUNT; s++) {
      var phi = Math.acos(2 * Math.random() - 1);
      var th2 = Math.random() * Math.PI * 2;
      var rU  = 1.15 + Math.random() * 0.60;   /* 1.15–1.75 × SCALE */
      satNodes.push({
        bxU:        rU * Math.sin(phi) * Math.cos(th2),
        byU:        rU * Math.cos(phi),
        bzU:        rU * Math.sin(phi) * Math.sin(th2),
        brightness: 0.10 + Math.random() * 0.35,
        size:       0.7  + Math.random() * 1.8
      });
    }

    /* Pre-compute: each cat → 4 nearest satellites (unit distances are stable) */
    catNodes.forEach(function (cat, ci) {
      var dists = satNodes.map(function (sat, si) {
        var dx = sat.bxU - cat.bxU, dy = sat.byU - cat.byU, dz = sat.bzU - cat.bzU;
        return { si: si, d: dx * dx + dy * dy + dz * dz };
      });
      dists.sort(function (a, b) { return a.d - b.d; });
      satLinks.push(dists.slice(0, 4).map(function (x) { return x.si; }));
    });
  })();

  /* Orbital rings in unit radii */
  var ORBITS = [
    { rU: 0.82, tX:  0.38, a: 0.055 },
    { rU: 1.12, tX: -0.28, a: 0.044 },
    { rU: 1.44, tX:  0.15, a: 0.033 },
    { rU: 1.76, tX: -0.44, a: 0.024 }
  ];

  /* ── 3D projection — unit coords × SCALE, skips behind-camera nodes ── */
  function project(bxU, byU, bzU, ry) {
    var bx = bxU * SCALE, by = byU * SCALE, bz = bzU * SCALE;
    var x1 =  bx * Math.cos(ry) + bz * Math.sin(ry);
    var z1 = -bx * Math.sin(ry) + bz * Math.cos(ry);
    var y2 =  by * Math.cos(rotX) - z1 * Math.sin(rotX);
    var z2 =  by * Math.sin(rotX) + z1 * Math.cos(rotX);
    var denom = FOV + z2 + 90;
    if (denom < 10) return null;           /* behind camera — skip */
    var ps = FOV / denom;
    return { px: cx + x1 * ps, py: cy + y2 * ps, z: z2, ps: ps };
  }

  /* ── Draw a filled square ───────────────────────────────── */
  function fillSquare(px, py, size, color) {
    var h = size * 0.5;
    ctx.fillStyle = color;
    ctx.fillRect(px - h, py - h, size, size);
  }

  /* ── Render ─────────────────────────────────────────────── */
  function render() {
    ctx.clearRect(0, 0, W, H);

    var ry = manRotY + autoRotY;

    /* Project all nodes — keep index-aligned arrays for O(1) link lookup */
    var catPAll = catNodes.map(function (n) {
      var p = project(n.bxU, n.byU, n.bzU, ry);
      return p ? { px: p.px, py: p.py, z: p.z, ps: p.ps, node: n } : null;
    });
    var satPAll = satNodes.map(function (n) {
      var p = project(n.bxU, n.byU, n.bzU, ry);
      return p ? { px: p.px, py: p.py, z: p.z, ps: p.ps, node: n } : null;
    });

    /* Filtered arrays for drawing loops */
    var catP = catPAll.filter(Boolean);
    var satP = satPAll.filter(Boolean);

    /* Sort fact nodes back → front for draw order + click detection */
    allCatProj = catP.slice().sort(function (a, b) { return a.z - b.z; });

    /* ── 1. Orbital ellipses ─────────────────────────────── */
    ORBITS.forEach(function (orb) {
      var r = orb.rU * SCALE;
      ctx.beginPath();
      var steps = 80, first = true;
      for (var i = 0; i <= steps; i++) {
        var angle = (i / steps) * Math.PI * 2;
        var bxU = (r / SCALE) * Math.cos(angle);
        var byU = (r / SCALE) * Math.sin(angle) * Math.sin(orb.tX);
        var bzU = (r / SCALE) * Math.sin(angle) * Math.cos(orb.tX);
        var p   = project(bxU, byU, bzU, ry);
        if (!p) { first = true; continue; }
        if (first) { ctx.moveTo(p.px, p.py); first = false; }
        else        ctx.lineTo(p.px, p.py);
      }
      ctx.strokeStyle = 'rgba(255,122,24,' + orb.a + ')';
      ctx.lineWidth   = 0.5;
      ctx.stroke();
    });

    /* ── 2. Center → ALL satellites (one batched path) ────── */
    ctx.beginPath();
    satP.forEach(function (s) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(s.px, s.py);
    });
    ctx.strokeStyle = 'rgba(255,122,24,0.030)';
    ctx.lineWidth   = 0.28;
    ctx.stroke();

    /* ── 3. Center → fact nodes ──────────────────────────── */
    ctx.beginPath();
    catP.forEach(function (c) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(c.px, c.py);
    });
    ctx.strokeStyle = 'rgba(255,122,24,0.095)';
    ctx.lineWidth   = 0.55;
    ctx.stroke();

    /* ── 4. Fact node → nearest satellites (O(1) index lookup) ─ */
    ctx.beginPath();
    catPAll.forEach(function (cp, ci) {
      if (!cp) return;
      satLinks[ci].forEach(function (si) {
        var s = satPAll[si];
        if (!s) return;
        ctx.moveTo(cp.px, cp.py);
        ctx.lineTo(s.px, s.py);
      });
    });
    ctx.strokeStyle = 'rgba(255,122,24,0.045)';
    ctx.lineWidth   = 0.30;
    ctx.stroke();

    /* ── 5. Satellite squares ────────────────────────────── */
    satP.forEach(function (s) {
      var alpha = Math.min(0.68, s.ps * 0.78) * s.node.brightness;
      if (alpha < 0.03) return;
      var size = Math.max(0.8, s.node.size * Math.min(1.4, s.ps));
      fillSquare(s.px, s.py, size,
        'rgba(255,122,24,' + alpha.toFixed(3) + ')');
    });

    /* ── 6. Hover pick — nearest fact node to the pointer, front-most wins ──
       Done here (not on mousemove) because the nodes orbit: the thing under the
       cursor changes even when the mouse is perfectly still. */
    hoverIdx = -1;
    if (hasPointer && !isDrag) {
      var bestD = HIT_R;
      allCatProj.forEach(function (c, i) {
        var dx = mouseX - c.px, dy = mouseY - c.py;
        var d  = Math.sqrt(dx * dx + dy * dy);
        if (d < bestD) { bestD = d; hoverIdx = i; }
      });
    }
    canvas.style.cursor = hoverIdx >= 0 ? 'pointer' : (isDrag ? 'grabbing' : 'grab');

    /* ── 7. Fact node squares (back → front) ─────────────── */
    var tms = now();
    allCatProj.forEach(function (c, i) {
      var scaledPs = Math.min(1.3, Math.max(0.5, c.ps));
      var isHover  = i === hoverIdx;
      var isOpen   = c.node.factIdx === openFact;

      /* Resting pulse: each node breathes on its own phase, so the cluster
         shimmers instead of blinking in unison. This is what separates a
         clickable fact node from the inert dust around it. */
      var pulse = 0.5 + 0.5 * Math.sin(tms * 0.0016 + c.node.factIdx * 1.7);
      var emph  = isHover ? 1 : (isOpen ? 0.75 : 0);

      var sz = Math.max(4, 6 * scaledPs) * (1 + 0.16 * pulse + 0.55 * emph);
      var h  = sz * 0.5;

      /* Soft glow halo — swells on pulse, blooms on hover. One blit of the
         pre-rendered sprite; alpha carries the intensity that the old
         per-frame gradient stops used to encode. */
      var glowA = 0.16 * scaledPs * (1 + 0.55 * pulse) + 0.3 * emph;
      var gr    = sz * (4.5 + 1.6 * emph);
      ctx.globalAlpha = Math.min(1, glowA);
      ctx.drawImage(glowSprite, c.px - gr, c.py - gr, gr * 2, gr * 2);
      ctx.globalAlpha = 1;

      /* Hover/open ring — the literal "you can click this" mark */
      if (emph > 0) {
        var rr = sz * (1.5 + 0.35 * pulse);
        ctx.globalAlpha = 0.5 * emph;
        ctx.strokeStyle = '#ffb870';
        ctx.lineWidth   = 1.1;
        ctx.beginPath();
        ctx.arc(c.px, c.py, rr, 0, Math.PI * 2);
        ctx.stroke();
      }

      /* Outer border */
      ctx.globalAlpha = (0.3 + 0.5 * emph) * scaledPs;
      ctx.strokeStyle = 'rgba(255,158,44,0.55)';
      ctx.lineWidth   = 0.7;
      ctx.strokeRect(c.px - h - 1.5, c.py - h - 1.5, sz + 3, sz + 3);

      /* Filled body */
      ctx.globalAlpha = Math.min(1, 0.55 + 0.3 * scaledPs + 0.4 * emph);
      fillSquare(c.px, c.py, sz, isHover ? '#ffd0a0' : '#ff7a18');

      /* Inner highlight */
      ctx.globalAlpha = Math.min(0.68, scaledPs * 0.65 + 0.3 * emph);
      fillSquare(c.px, c.py, sz * 0.36, '#ffb870');

      ctx.globalAlpha = 1;
    });

    /* ── 8. Hover label — name the fact under the cursor ──────────────────
       Drawn last so it sits above every node, and only for the hovered one:
       33 permanent labels would be noise, one on demand is an invitation. */
    if (hoverIdx >= 0) drawLabel(allCatProj[hoverIdx]);
  }

  /* Rounded-rect path (no ctx.roundRect — not in older Safari/Firefox) */
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y,     x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x,     y + h, r);
    ctx.arcTo(x,     y + h, x,     y,     r);
    ctx.arcTo(x,     y,     x + w, y,     r);
    ctx.closePath();
  }

  function drawLabel(c) {
    var fact = FACTS[c.node.factIdx];
    if (!fact) return;
    var text = fact.title;

    ctx.font = '600 13px "Space Grotesk", system-ui, sans-serif';
    var padX = 12, padY = 8;
    var tw = ctx.measureText(text).width;
    var bw = tw + padX * 2, bh = 30;

    /* Prefer above-right of the node; flip when it would leave the viewport. */
    var bx = c.px + 16, by = c.py - bh - 14;
    if (bx + bw > W - 12) bx = c.px - bw - 16;
    if (by < 12)          by = c.py + 18;
    bx = Math.max(12, bx);

    /* Leader line from node to chip */
    ctx.strokeStyle = 'rgba(255,158,44,.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c.px, c.py);
    ctx.lineTo(bx < c.px ? bx + bw : bx, by + bh * 0.5);
    ctx.stroke();

    roundRect(bx, by, bw, bh, 8);
    ctx.fillStyle = 'rgba(10,10,14,.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,122,24,.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + padX, by + bh * 0.5 + 0.5);
  }

  /* ── Animation loop ─────────────────────────────────────── */
  function loop() {
    rafId     = requestAnimationFrame(loop);
    autoRotY += 0.00025;   /* ~17% faster — subtly more lively */
    render();
  }

  /* ── Resize — viewport-relative SCALE ensures network fills screen ── */
  function resize() {
    W  = canvas.width  = window.innerWidth;
    H  = canvas.height = window.innerHeight;
    var mobile = W <= 760;
    /* Desktop: shift right into the space beside the left info panel.
       Mobile: centre it (panel moves to the top) and shrink it so the whole
       sphere fits on the narrow screen — otherwise right-side nodes fall
       off-screen and can't be tapped. */
    cx = mobile ? W * 0.5  : W * 0.68;
    cy = mobile ? H * 0.54 : H * 0.5;
    SCALE = Math.min(W, H) * (mobile ? 0.54 : 0.64);
    FOV   = SCALE * 2.5;
  }

  /* ── Mouse drag ─────────────────────────────────────────── */
  canvas.addEventListener('mousedown', function (e) {
    isDrag = true; dragMoved = 0; lastDX = e.clientX;
  });
  document.addEventListener('mouseup',   function ()  { isDrag = false; });
  document.addEventListener('mousemove', function (e) {
    /* Track the pointer whether or not we are dragging — the hover pick in
       render() needs it every frame, since the nodes move under a still mouse. */
    var p = toCanvas(e.clientX, e.clientY);
    mouseX = p.x; mouseY = p.y;

    if (!isDrag) return;
    var dx = e.clientX - lastDX;
    dragMoved += Math.abs(dx);
    manRotY += dx * 0.006;
    lastDX   = e.clientX;
  });
  canvas.addEventListener('mouseleave', function () { mouseX = mouseY = -1e5; });

  canvas.addEventListener('touchstart', function (e) {
    isDrag = true; dragMoved = 0; lastDX = e.touches[0].clientX;
  }, { passive: true });
  document.addEventListener('touchend',  function ()  { isDrag = false; });
  document.addEventListener('touchmove', function (e) {
    if (!isDrag) return;
    var tdx = e.touches[0].clientX - lastDX;
    dragMoved += Math.abs(tdx);
    manRotY += tdx * 0.006;
    lastDX   = e.touches[0].clientX;
  }, { passive: true });

  /* ── Click / tap → show fact ────────────────────────────── */
  var HIT_R      = 34;   /* hover pick radius (mouse)  */
  var CLICK_R    = 50;   /* click radius (mouse)       */
  var DRAG_SLOP  = 6;    /* px of travel that turns a click into a drag */

  function findFact(mx, my, radius) {
    var best = null, bestD = radius || CLICK_R;
    allCatProj.forEach(function (c) {
      var dx = mx - c.px, dy = my - c.py;
      var d  = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) { best = c; bestD = d; }
    });
    return best;
  }

  function showFact(idx) {
    var d = FACTS[idx];
    if (!d) return;
    openFact = idx;                       /* keeps the node lit while its fact is up */
    fTitle.textContent = d.title;
    fDesc.textContent  = d.desc;
    fList.innerHTML    = d.bullets.map(function (b) { return '<li>' + b + '</li>'; }).join('');
    fQuote.textContent = d.quote;
    if (panelR) panelR.classList.add('cs-visible');
    if (section) section.classList.add('cs-engaged');   /* retires the hint */
  }

  /* Map a screen point to canvas-buffer coordinates. The buffer (canvas.width/
     height) and the displayed size (rect) differ on phones — 100vh ≠ innerHeight
     because of the address bar — so we must scale, or taps land off the nodes. */
  function toCanvas(clientX, clientY) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (clientX - r.left) * (canvas.width  / r.width),
      y: (clientY - r.top)  * (canvas.height / r.height)
    };
  }

  canvas.addEventListener('click', function (e) {
    /* A click that travelled was a rotate gesture, not a pick — spinning the
       network used to fling open whichever fact you happened to release over. */
    if (dragMoved > DRAG_SLOP) return;
    var p   = toCanvas(e.clientX, e.clientY);
    var hit = findFact(p.x, p.y);
    if (hit) showFact(hit.node.factIdx);
  });

  canvas.addEventListener('touchend', function (e) {
    if (dragMoved > DRAG_SLOP) return;
    var t   = e.changedTouches[0];
    var p   = toCanvas(t.clientX, t.clientY);
    /* Larger hit radius for fingers than for a mouse cursor */
    var hit = findFact(p.x, p.y, 70);
    if (hit) showFact(hit.node.factIdx);
  }, { passive: true });

  if (backBtn) {
    backBtn.addEventListener('click', function () {
      openFact = -1;
      if (panelR) panelR.classList.remove('cs-visible');
    });
  }

  /* Cursor feedback lives in render(): the nodes orbit continuously, so what
     sits under the pointer changes frame to frame even when the mouse is idle.
     A mousemove-only test goes stale the instant the visitor stops moving. */

  /* Fact count comes from the data so the prompt can never go stale, and the
     verb follows the input device — "Click" is simply wrong on a phone, which
     is also the only place this hint has to carry the affordance alone (there
     is no hover state on touch). */
  var hintCount = document.getElementById('csHintCount');
  if (hintCount) hintCount.textContent = ' — ' + FACTS.length + ' facts';
  var hintTxt = document.querySelector('.cs-hint-txt');
  if (hintTxt && hintTxt.firstChild && !hasPointer) {
    hintTxt.firstChild.textContent = 'Tap any glowing node';
  }

  /* ── Pause when off-screen; resume when back ────────────── */
  var visObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      } else {
        if (!rafId) loop();
      }
    });
  }, { threshold: 0.02 });

  window.addEventListener('resize', function () { resize(); });
  resize();

  loop();           /* start immediately — observer pauses it when off-screen */
  visObs.observe(section);
})();
