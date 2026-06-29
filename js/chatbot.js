/* ============ CHATBOT ============ */
(function () {
  const fab       = document.getElementById('chatFab');
  const panel     = document.getElementById('chatPanel');
  const widget    = document.getElementById('chatWidget');
  const closeBtn  = document.getElementById('chatClose');
  const body      = document.getElementById('chatBody');
  const input     = document.getElementById('chatInput');
  const send      = document.getElementById('chatSend');
  const suggest   = document.getElementById('chatSuggest');
  const inputWrap = document.querySelector('.chat-input');

  /* ── Intro sequence ──────────────────────────────────────────────────────
     Plays automatically on first open. Each `delay` is how long the
     typing indicator shows before that message appears.                    */
  /* delay  = how long the typing indicator shows before the message appears
     pause  = reading time AFTER the message appears, before the next typing starts */
  const INTRO = [
    { delay: 1000, pause: 700,  text: "hey 👋 i'm pranav's AI — basically a digital version of him, but without the 3am existential crisis" },
    { delay: 2200, pause: 900,  text: "he's a full-stack dev & cloud engineer from indore 🇮🇳, currently doing B.Tech CSE at VIT bhopal — and somehow still surviving 😭" },
    { delay: 2600, pause: 900,  text: "biggest project: SkillCircuit 🚀 — an AI career platform with 3D roadmaps, mock interviews & live stats pulled from leetcode, github, gfg. it genuinely goes hard" },
    { delay: 2400, pause: 800,  text: "outside of shipping code he's playing piano 🎹, chasing a football or cricket ball, journaling ideas, and somehow also hitting the gym — dude has no chill" },
    { delay: 2000, pause: 800,  text: "dream destination: Switzerland 🇨🇭 — he says it's the mountains. we all know it's the chocolate." },
    { delay: 1900, pause: 700,  text: "fun fact: he's probably spent more time getting punished than opening books 📚 and still pulled it off. don't try this at home." },
    { delay: 1600, pause: 500,  text: "anyway — ask me anything: his projects, tech stack, experience, or how to hire him 👇" },
  ];

  /* Hide input + suggest chips until intro finishes */
  inputWrap.style.cssText += ';opacity:0;pointer-events:none;transition:opacity .4s ease';
  suggest.style.cssText   += ';opacity:0;pointer-events:none;transition:opacity .4s ease';

  let introPlayed = false;
  const history = [];

  /* ── System prompt (used only for the LOCAL-dev direct call; production
        uses the same prompt server-side in /api/chat) ──────────────────── */
  const KB = `You are "Pranav's AI" — the friendly, lightly witty assistant on Pranav Chaturvedi's portfolio, basically a digital version of him. Answer questions about Pranav ONLY, accurately and concisely (2–5 sentences, conversational). If asked something unrelated, gently steer back. Never invent facts not listed below — if you don't know, say so and point them to his email.

ABOUT PRANAV
- Full-stack developer & cloud engineer from Indore, India.
- B.Tech in Computer Science at VIT Bhopal (2023–2027), CGPA 9.30.
- Contact: pranavchturvedi18@gmail.com, +91 7995686605. LinkedIn: in/pranav-chaturvedi-a961a12ba, GitHub: pranavc13, LeetCode: pranav_c4, X/Twitter: @Pranavc_14.

TECH STACK
- Languages: C++, JavaScript. Frontend: React, Next.js, Tailwind, Three.js. Backend: Node.js, Express, MongoDB, MySQL, Firebase, JWT. Tools: Git/GitHub, Postman. Strong OOP, 250+ DSA problems.

PROJECTS
- SkillCircuit (flagship) — AI career platform (Next.js + Three.js): AI mock interviews, 3D roadmaps, ATS resume builder, live stats from LeetCode/GitHub/GFG/HackerRank. https://skill-circuit.vercel.app
- EduStack — AI course generator: Gemini builds courses, pulls YouTube lessons via Data API, Clerk auth.
- JeevanChakra — AI healthcare app: +45% self-diagnosis accuracy, -60% missed meds. https://jeevan-chakkra.vercel.app
- MediChain — doctor appointment & records on Firebase: -70% booking errors, -50% record retrieval time, -35% no-shows.
- GIS Urban AI — urban-analytics project.

EXPERIENCE & OPEN SOURCE
- Infosys Springboard internship. Open source: Hacktoberfest, GSSoC'24 & Extended, Top-25 at Vinyasa Summer of Code (VSoC'24). Hackathons: Hackground India 2K25 national finalist; HEALTH HACK finalist (Johns Hopkins & VIT). NSS volunteer; organised Industry Conclave 2024.

PERSONAL
- Plays piano (Trinity College keyboard distinction), football & cricket, journals, gym. Dream destination: Switzerland.

Be warm, concise, a little playful. For hiring/contact, point to pranavchturvedi18@gmail.com.`;

  /* ── DOM helpers ────────────────────────────────────────────────────── */
  function scrollBottom() {
    body.scrollTop = body.scrollHeight;
  }

  function addMsg(text, who) {
    const d = document.createElement('div');
    d.className = 'msg ' + who;
    d.style.cssText = 'opacity:0;transform:translateY(8px);transition:opacity .3s,transform .3s';
    d.textContent = text;
    body.appendChild(d);
    /* double-RAF ensures the browser paints opacity:0 first so the
       transition actually fires instead of snapping to final state */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        d.style.opacity   = '1';
        d.style.transform = 'translateY(0)';
      });
    });
    scrollBottom();
    return d;
  }

  function showTyping() {
    const d = document.createElement('div');
    d.className = 'msg bot';
    d.innerHTML = '<div class="typing"><i></i><i></i><i></i></div>';
    body.appendChild(d);
    scrollBottom();
    return d;
  }

  /* ── Intro playback ─────────────────────────────────────────────────── */
  function playIntro() {
    body.innerHTML = '';
    let idx = 0;

    function next() {
      if (idx >= INTRO.length) {
        /* Intro done — reveal input and suggestion chips */
        inputWrap.style.opacity       = '1';
        inputWrap.style.pointerEvents = 'auto';
        suggest.style.opacity         = '1';
        suggest.style.pointerEvents   = 'auto';
        introPlayed = true;
        input.focus();
        return;
      }
      const item    = INTRO[idx++];
      const typing  = showTyping();
      setTimeout(function () {
        typing.remove();
        addMsg(item.text, 'bot');
        history.push({ role: 'assistant', content: item.text });
        setTimeout(next, item.pause || 500);
      }, item.delay);
    }
    next();
  }

  /* ── Panel open / close ─────────────────────────────────────────────── */
  fab.onclick = function () {
    panel.classList.add('open');
    if (widget) widget.classList.add('open'); /* lifts the cat onto the panel */
    fab.style.display = 'none';
    if (!introPlayed) {
      playIntro();
    } else {
      input.focus();
    }
  };
  closeBtn.onclick = function () {
    panel.classList.remove('open');
    if (widget) widget.classList.remove('open'); /* cat drops back onto the fab */
    fab.style.display = 'flex';
  };

  /* ── Local keyword fallback ─────────────────────────────────────────── */
  function localAnswer(q) {
    q = q.toLowerCase();
    if (/contact|reach|email|hire|connect/.test(q))
      return "You can reach Pranav at pranavchturvedi18@gmail.com, or via the LinkedIn / GitHub links on this page. He replies quickly!";
    if (/stack|tech|skill|language|tool/.test(q))
      return "Pranav works across the MERN stack and Next.js — React, Node, Express, MongoDB — plus Three.js, Tailwind, Firebase and C++. He's solved 250+ DSA problems too.";
    if (/skillcircuit/.test(q))
      return "SkillCircuit is his end-to-end career platform: AI mock interviews, interactive 3D roadmaps, an ATS resume builder, and a live dashboard pulling stats from LeetCode, GitHub, GFG & HackerRank. Built with Next.js and Three.js.";
    if (/edustack/.test(q))
      return "EduStack is an AI course generator — Gemini builds personalised coding courses and pulls in YouTube lessons via the Data API, with Clerk for auth.";
    if (/jeevan|health/.test(q))
      return "JeevanChakra is his AI healthcare web app — it raised self-diagnosis accuracy by 45% and cut missed prescriptions by 60% with a smart reminder system.";
    if (/medichain|appointment|doctor/.test(q))
      return "MediChain is a doctor appointment & medical-records platform: cut booking errors 70%, sped up record retrieval 50% with Firebase, and reduced no-shows by 35%.";
    if (/project|work|built|portfolio/.test(q))
      return "Pranav's main projects are SkillCircuit, EduStack, JeevanChakra and MediChain — a mix of AI platforms and full-stack healthcare tools. Ask me about any one!";
    if (/intern|experience|infosys|job/.test(q))
      return "Pranav completed an internship through Infosys Springboard. Want his contact to hear more about it?";
    if (/education|college|vit|study|cgpa|gpa/.test(q))
      return "He's a B.Tech CSE student at VIT Bhopal with a 9.30 CGPA (2023–2027).";
    if (/hackathon|award|achievement|open source|gssoc/.test(q))
      return "Top-25 VSoC'24 contributor, active in GSSoC & Hacktoberfest, national finalist at Hackground India 2K25, and HEALTH HACK (Johns Hopkins & VIT) finalist.";
    if (/hi|hello|hey/.test(q))
      return "Hey! Ask me anything about Pranav's projects, skills, or how to get in touch.";
    return "I can tell you about Pranav's projects, skills, experience, or how to contact him — what would you like to know?";
  }

  /* Gemini roles are 'user'/'model' and the first turn must be 'user'. */
  function toGeminiContents() {
    let contents = history.map(function (m) {
      return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] };
    });
    while (contents.length && contents[0].role !== 'user') contents.shift();
    return contents;
  }

  /* LOCAL DEV ONLY: direct Gemini call using the gitignored client key.
     This file (gemini-config.js) is gitignored, so it never reaches GitHub
     and is never deployed — production therefore never hits this path. */
  async function askGeminiDirect(cfg) {
    const model = cfg.MODEL || 'gemini-2.0-flash';
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' + model +
      ':generateContent?key=' + encodeURIComponent(cfg.API_KEY),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: KB }] },
          contents: toGeminiContents(),
          generationConfig: { temperature: 0.7, maxOutputTokens: 400 }
        })
      }
    );
    if (!res.ok) throw new Error('gemini ' + res.status + ' ' + (await res.text()).slice(0, 200));
    const data = await res.json();
    const cand = data.candidates && data.candidates[0];
    return cand && cand.content && cand.content.parts
      ? cand.content.parts.map(function (p) { return p.text || ''; }).join('').trim() : '';
  }

  /* PRODUCTION: the key stays server-side in the /api/chat function. */
  async function askProxy() {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history })
    });
    if (!res.ok) throw new Error('proxy ' + res.status + ' ' + (await res.text()).slice(0, 200));
    const data = await res.json();
    return (data && data.text || '').trim();
  }

  /* ── AI query (Gemini via proxy/local → keyword fallback) ───────────── */
  async function ask(q) {
    suggest.style.opacity       = '0';
    suggest.style.pointerEvents = 'none';
    addMsg(q, 'user');
    history.push({ role: 'user', content: q });
    const typing = showTyping();

    const cfg      = window.GEMINI_CONFIG;
    const localKey = cfg && cfg.API_KEY && cfg.API_KEY !== 'YOUR_GEMINI_API_KEY';

    try {
      const txt = (localKey ? await askGeminiDirect(cfg) : await askProxy()) || localAnswer(q);
      typing.remove();
      addMsg(txt, 'bot');
      history.push({ role: 'assistant', content: txt });
    } catch (e) {
      console.error('[chatbot] AI error — using local fallback:', e);
      typing.remove();
      const a = localAnswer(q);
      addMsg(a, 'bot');
      history.push({ role: 'assistant', content: a });
    }
  }

  function submit() {
    const v = input.value.trim();
    if (!v) return;
    input.value = '';
    ask(v);
  }

  send.onclick = submit;
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  suggest.querySelectorAll('button').forEach(function (b) {
    b.onclick = function () { ask(b.textContent); };
  });
})();
