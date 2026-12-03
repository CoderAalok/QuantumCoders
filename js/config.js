// CarePass frontend configuration
// API keys are entered by the user at runtime (stored in localStorage).
// No keys are hardcoded here. See js/gemini-chat.js for the key setup flow.

const API_BASE = "";
const GEMINI_MODEL = "gemini-3.5-flash-lite";

// Runtime key pool -- populated from localStorage by gemini-chat.js on load.
// gemini-summarize.js reads getGeminiEndpoint() which always uses this pool.
let GEMINI_API_KEYS = [];

let _geminiKeyIndex = 0;

function getGeminiEndpoint() {
  if (!GEMINI_API_KEYS.length) return null;
  const key = GEMINI_API_KEYS[_geminiKeyIndex % GEMINI_API_KEYS.length];
  return `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`;
}

function rotateGeminiKey() {
  const before = _geminiKeyIndex % Math.max(GEMINI_API_KEYS.length, 1);
  _geminiKeyIndex = (_geminiKeyIndex + 1) % Math.max(GEMINI_API_KEYS.length, 1);
  const after = _geminiKeyIndex % Math.max(GEMINI_API_KEYS.length, 1);
  return after !== before;
}

function geminiKeysArePlaceholders() {
  return GEMINI_API_KEYS.length === 0 || GEMINI_API_KEYS.every(function(k) {
    return !k || k.startsWith("YOUR_GEMINI_API_KEY");
  });
}

// Called by gemini-chat.js after the user saves their keys.
function setGeminiKeys(keysArray) {
  GEMINI_API_KEYS = keysArray.filter(function(k) { return k && k.trim().length > 10; });
  _geminiKeyIndex = 0;
}
