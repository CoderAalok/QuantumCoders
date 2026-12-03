// CarePass frontend configuration
// DEMO ONLY: API keys are visible in the browser.
// In production, move to a backend proxy -- the browser should never hold real keys.

const API_BASE = "";

// Add your Gemini API keys here (get them at https://aistudio.google.com/app/apikey)
// At least 1 key is required. Add 2-3 for automatic rotation on quota errors.
const GEMINI_API_KEYS = [
  "YOUR_GEMINI_API_KEY_1", // primary
  // "YOUR_GEMINI_API_KEY_2", // fallback 1 (uncomment to add)
  // "YOUR_GEMINI_API_KEY_3", // fallback 2 (uncomment to add)
];

const GEMINI_MODEL = "gemini-3.5-flash-lite";

// Key rotation state -- shared across both Gemini features on this page
let _geminiKeyIndex = 0;

/**
 * Returns the endpoint URL for the current key.
 */
function getGeminiEndpoint() {
  const key = GEMINI_API_KEYS[_geminiKeyIndex % GEMINI_API_KEYS.length];
  return `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`;
}

/**
 * Rotates to the next key. Call this when a request gets a 429 (quota) or 403 error.
 * Returns true if a new key is available, false if we have looped back to the start.
 */
function rotateGeminiKey() {
  const before = _geminiKeyIndex % GEMINI_API_KEYS.length;
  _geminiKeyIndex = (_geminiKeyIndex + 1) % GEMINI_API_KEYS.length;
  const after = _geminiKeyIndex % GEMINI_API_KEYS.length;
  return after !== before; // false when only 1 key -- no point retrying
}

/**
 * Returns true if all keys are still placeholders (user hasn't set any).
 */
function geminiKeysArePlaceholders() {
  return GEMINI_API_KEYS.every(function(k) {
    return !k || k.startsWith("YOUR_GEMINI_API_KEY");
  });
}
