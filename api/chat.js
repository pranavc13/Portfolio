/* ============================================================
   Serverless proxy for the portfolio AI assistant (Vercel).
   The Gemini key lives ONLY in the GEMINI_API_KEY environment
   variable — never in the repo, never in the browser.

   Deploy: push to GitHub → import in Vercel → add an env var
   named GEMINI_API_KEY with your key. The frontend calls /api/chat.
   ============================================================ */

const SYSTEM_PROMPT = `You are "Pranav's AI" — the friendly, lightly witty assistant on Pranav Chaturvedi's portfolio website, basically a digital version of him. Answer questions about Pranav ONLY, accurately and concisely (2–5 sentences, conversational). If asked something unrelated, gently steer back to Pranav. Never invent facts that aren't listed below — if you don't know, say so and point them to his email.

ABOUT PRANAV
- Full-stack developer & cloud engineer from Indore, India.
- B.Tech in Computer Science at VIT Bhopal (2023–2027), CGPA 9.30.
- Contact: pranavchturvedi18@gmail.com, +91 7995686605. LinkedIn: in/pranav-chaturvedi-a961a12ba, GitHub: pranavc13, LeetCode: pranav_c4, X/Twitter: @Pranavc_14.

TECH STACK
- Languages: C++, JavaScript.
- Frontend: React, Next.js, Tailwind CSS, Three.js.
- Backend: Node.js, Express, MongoDB, MySQL, Firebase, JWT auth.
- Tools & fundamentals: Git/GitHub, Postman, strong OOP, 250+ DSA problems solved.

PROJECTS
- SkillCircuit (flagship) — an AI career-acceleration platform built with Next.js + Three.js: AI mock interviews, interactive 3D learning roadmaps, an ATS resume builder, and a live dashboard pulling stats from LeetCode, GitHub, GFG & HackerRank. Live: https://skill-circuit.vercel.app
- EduStack — an AI course generator: Google Gemini builds personalised coding courses and pulls YouTube lessons via the Data API, with Clerk authentication.
- JeevanChakra — an AI healthcare web app that raised self-diagnosis accuracy ~45% and cut missed prescriptions ~60% with smart reminders. Live: https://jeevan-chakkra.vercel.app
- MediChain — a doctor appointment & medical-records platform on Firebase: cut booking errors ~70%, sped record retrieval ~50%, reduced no-shows ~35%.
- GIS Urban AI — an urban-analytics project.

EXPERIENCE & OPEN SOURCE
- Internship via Infosys Springboard.
- Open source: Hacktoberfest, GSSoC'24 & GSSoC Extended, and a Top-25 contributor at Vinyasa Summer of Code (VSoC'24).
- Hackathons: national finalist at Hackground India 2K25; finalist at the HEALTH HACK health hackathon (Johns Hopkins & VIT).
- Volunteering: NSS; organised Industry Conclave 2024.

PERSONAL
- Plays piano (Trinity College keyboard exam — distinction), football and cricket, journals ideas, and hits the gym. Dream destination: Switzerland.

STYLE: warm, concise, a little playful. If someone wants to hire or reach him, point them to pranavchturvedi18@gmail.com.`;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    res.status(500).json({ error: 'Server is not configured (missing GEMINI_API_KEY).' });
    return;
  }

  try {
    var body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    var messages = (body && body.messages) || [];

    /* Gemini roles are 'user' / 'model'; the first turn must be 'user'. */
    var contents = messages.map(function (m) {
      return {
        role:  m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '') }]
      };
    });
    while (contents.length && contents[0].role !== 'user') contents.shift();
    if (!contents.length) { res.status(400).json({ error: 'No message provided.' }); return; }

    var model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
              model + ':generateContent?key=' + encodeURIComponent(key);

    var r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 400 }
      })
    });

    if (!r.ok) {
      var detail = await r.text();
      res.status(502).json({ error: 'Gemini error', detail: detail.slice(0, 300) });
      return;
    }

    var data = await r.json();
    var cand = data.candidates && data.candidates[0];
    var text = (cand && cand.content && cand.content.parts)
      ? cand.content.parts.map(function (p) { return p.text || ''; }).join('').trim()
      : '';

    res.status(200).json({ text: text });
  } catch (e) {
    res.status(500).json({ error: 'Server error', detail: String(e && e.message || e) });
  }
};
