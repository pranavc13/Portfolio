/* ============================================================
   Gemini credentials TEMPLATE — this file IS committed to GitHub.
   ⚠ NEVER paste a real key in this file. Placeholder text only.

   Setup: copy this file to gemini-config.js and paste your real key
   THERE. gemini-config.js is gitignored, so it never reaches GitHub,
   and the pre-commit hook (.githooks/pre-commit) blocks any commit
   that contains a key-shaped string as a second line of defense.
   Production does NOT use this file — it uses the GEMINI_API_KEY
   env var read server-side in api/chat.js.
   ============================================================ */
window.GEMINI_CONFIG = {
  API_KEY: 'PASTE_YOUR_GEMINI_API_KEY_HERE',
  MODEL:   'gemini-2.5-flash'
};
