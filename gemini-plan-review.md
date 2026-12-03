# Gemini AI Integration Plan Review
**CarePass Visitor Management System**
Reviewed: 2026-12-04

---

## 1. API Key Exposed in Browser JS

**Verdict: Acceptable for hackathon/demo. Not for production.**

Storing `GEMINI_API_KEY` in `js/config.js` and calling the Gemini REST endpoint directly from the browser means anyone who opens DevTools → Sources (or views page source) can read the key. They can then use your quota, run up your bill, or access your project.

**Production fix:** A thin backend proxy (Node/Express, Python/FastAPI, or a serverless function) receives the request, adds the key server-side, and forwards to Gemini. The browser never sees the key.

**For this demo:** Fine. Add a comment in `config.js` noting the key is demo-only and must move to a proxy before any real deployment.

---

## 2. Chat Widget vs. Step-Flow UI on `visitor.html`

**Verdict: No conflict — with one caution.**

`visitor.html` uses a split-layout with a fixed mobile device frame on the right (`.mobile-frame-device`) and a "My Visit Requests" section below. A `position: fixed` floating chat widget in the bottom-right corner won't touch either panel.

**One real risk:** The step-flow UI is built inside a `position: relative` container with a device-frame overlay. If the chat widget's z-index is not set high enough (at least `z-index: 1000`), it can render behind the frame or the toast (`<output id="toast">`). Set `z-index` explicitly on the widget's container.

Also: `visitor.html` already uses `showToast()` for status messages. Make sure `gemini-chat.js` does not call `showToast()` itself — it should manage its own message display inside the widget div, or it will clash with the booking toast.

---

## 3. Summarizer in `patient.html` — Data Source

**Verdict: Correct, but confirm scope.**

`patient.js` reads all data from `localStorage` via `loadData()` and renders visitor rows entirely in the browser. If `gemini-summarize.js` reads from the DOM (the already-rendered `#visitor-rows` table or the stat counters `#count-inside`, `#count-upcoming`, `#count-past`) it makes zero extra backend or API calls — it just formats text already on screen and sends it to Gemini.

**Recommendation:** Read directly from `loadData()` in `gemini-summarize.js` (the same function already in scope via `common.js`) rather than scraping the DOM. This is cleaner and gives you structured data to build a better prompt from. Either way, no extra backend calls needed.

**Minor privacy note:** The patient portal hides visitor mobile numbers on-screen (the hint at the bottom says so). If you read from `loadData()`, raw mobile numbers are in the visits array. Strip or mask them (`maskMobile()` already exists in `common.js`) before including them in the Gemini prompt.

---

## 4. Dependency Loop Between the Two Features

**Verdict: No loop.**

The two features are fully independent:

- `gemini-chat.js` → only on `visitor.html`, reads no data from `patient.html`
- `gemini-summarize.js` → only on `patient.html`, reads no data from `visitor.html`

They share `common.js` (already loaded on both pages) and will share `config.js` for the API key. Neither calls the other. Load order: `common.js` → `patient.js` / `visitor.js` → the new Gemini script. That order is safe.

---

## 5. Other Flaws

**`config.js` does not exist yet.**
The plan says "already exists for backend config" but `js/` only contains `common.js`, `visitor.js`, `patient.js`, and `staff.js`. You need to create `js/config.js`. If you add it without a `<script>` tag in every HTML file that needs it, the constant will be undefined. Add the script tag to `visitor.html` and `patient.html` before the Gemini scripts, and confirm `index.html` and `staff.html` don't need it.

**Gemini prompt design for the summarizer.**
`patient.js` renders visitors newest-first from `localStorage`. The summarizer prompt should include the patient's name, ward, and room (from `patient-view-name`, etc., or `findPatient()`) alongside the visit list, or Gemini will produce a generic summary with no context. Without that, the output is not useful.

**Error handling for fetch() calls.**
The plan doesn't mention what happens when the Gemini API call fails (network offline, quota exceeded, invalid key). Both widgets need a visible error state — a message inside the chat widget or below the button — so the user isn't left with a spinner or silent failure.

**Content Security Policy.**
If a CSP `<meta>` tag or server header is ever added (common for hospital-related demos to look credible), `connect-src` must include `https://generativelanguage.googleapis.com`. Not a blocker now since there is no CSP, but worth noting if the demo is demoed from a server.

---

## Summary

| Item | Status |
|------|--------|
| API key in browser JS | ✅ OK for demo, document the prod risk |
| Chat widget z-index / toast clash | ⚠️ Set z-index ≥ 1000, don't reuse showToast() |
| Summarizer data source | ✅ OK — read loadData(), mask mobile numbers |
| Dependency loop | ✅ None |
| config.js missing | ❌ Must be created and added via script tags |
| Summarizer prompt needs patient context | ⚠️ Include name/ward/room in prompt |
| Error handling for fetch() | ⚠️ Both widgets need a visible failure state |
| CSP (future) | ℹ️ Note for later, not a blocker |
