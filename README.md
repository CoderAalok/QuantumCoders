# CarePass – Hospital Visitor Management System

CarePass is a front-end hospital visitor management web application built with **semantic HTML5, CSS3, and Vanilla JavaScript**, enhanced with **Google Gemini AI** capabilities. It digitizes the entire hospital visiting workflow—visitor registration, OTP verification, staff approval, security gate pass verification, entry/exit tracking, ward capacity enforcement, and patient visitor visibility—without requiring a backend server or external database.

In addition to the core three-portal workflow, CarePass features a floating **AI Visitor Assistant** chatbot in the Visitor Portal and a one-click **AI Visit Summarizer** in the Patient Portal, powered by the Google Gemini API (`gemini-3.5-flash-lite`) with in-browser API key management.

> **Project Type:** Front-end web application with client-side AI integration  
> **Core Stack:** HTML5, CSS3, Vanilla JavaScript  
> **AI Integration:** Google Gemini API (`gemini-3.5-flash-lite`) via runtime browser key setup  
> **Persistence:** Browser `localStorage` & `sessionStorage` (zero backend required)

---

## Table of Contents

1. [Key Features](#1-key-features)
2. [Visit Lifecycle & Workflow](#2-visit-lifecycle--workflow)
3. [Booking Rules, Capacity & Validation](#3-booking-rules-capacity--validation)
4. [Accessibility & Responsive UI](#4-accessibility--responsive-ui)
5. [Technologies & AI Tools Used](#5-technologies--ai-tools-used)
6. [Project Structure](#6-project-structure)
7. [Configuration & Browser Storage](#7-configuration--browser-storage)
8. [How to Run & Test](#8-how-to-run--test)
9. [Demo Credentials & Seed Data](#9-demo-credentials--seed-data)
10. [Limitations & Future Enhancements](#10-limitations--future-enhancements)

---

## 1. Key Features

### Landing Page (`index.html`)
- Clean entry point introducing CarePass with a sample digital visitor pass preview (`VST-1003`).
- Direct portal navigation cards for **Visitor**, **Staff / Admin**, and **Patient** portals.
- High-level 4-step overview (**Request → Approval → Entry → Exit**).

### Visitor Portal (`visitor.html`)
- **Split-Screen Mobile Wizard:** Combines visiting guidelines on the left with a 4-step mobile-frame registration flow on the right:
  1. **Contact:** Enter full name and 10-digit mobile number.
  2. **OTP Verification:** Verify identity using an on-screen 6-digit **Demo code**.
  3. **Patient & Slot Selection:** Choose a patient, visit date, and available time slot (auto-refreshes every 30 seconds so elapsed slots disable dynamically).
  4. **Confirmation & Digital Pass:** Generates a sequential Pass ID (`VST-1001`, `VST-1002`, ...) and displays live status progress.
- **Request Tracking & Cancellation:** View submitted requests in **My Visit Requests & Digital Passes** (with a Show more/less toggle after 3 records) and cancel `PENDING` or `APPROVED` requests before arrival.
- **AI Visitor Assistant (`js/gemini-chat.js`):**
  - Floating bottom-right chat widget (`💬`) injected cleanly above page content (`z-index: 1000`).
  - **Runtime API Key Setup Modal:** Prompts first-time users to add a Google Gemini API key (plus up to 2 optional backup keys) stored only in browser `localStorage`—no keys are hardcoded in source files.
  - Supports `⚙` key settings, `🗑` chat reset, `Enter` to send / `Shift+Enter` for newline, `Escape` to close, typing indicator animation, conversation history trimming (last 20 turns), and automatic key rotation on HTTP `429`/`403` errors.
  - Scoped to hospital visiting FAQs (visiting hours `09:00–21:00`, booking/cancellation steps, ward limits, digital passes) and politely redirects medical, patient-data, or credential questions to hospital staff.

### Staff / Admin Portal (`staff.html`)
- **Security Desk Sign-In:** Session-scoped authentication (`staff` / `staff123`) inside a split-screen security desk UI.
- **Real-Time Notifications:** Live pending-request badges across navigation and dashboard headers with pulse animations, browser tab-title counters, and 30-second automatic polling.
- **Approval Queue:** Approve pending requests or reject them with a mandatory reason via a native HTML `<dialog>`.
- **Gate Check-In & Check-Out:** Verify a visitor's `VST-...` Pass ID at the security desk to transition visits to `ACTIVE` (recording `entryTime`) and later record departure (`EXITED` with `exitTime`).
- **Active Visitor & Overstay Monitoring:** Tracks visitors currently inside and triggers **Overstay Alerts** when a visit exceeds `60` minutes (`OVERDUE_MINUTES = 60`).
- **Search, Audit Logs & Demo Reset:** Filter records by status or search across Pass ID, visitor name, mobile number, patient name, or patient ID; inspect timestamped audit logs; or reset demo data back to seed state.

### Patient Portal (`patient.html`)
- **Profile Switcher:** Switch between seeded patient profiles and view Patient ID, Name, Ward, and Room number.
- **Real-Time Visit Stats:** Live counters for **Inside now**, **Upcoming**, and **Past visits**.
- **Privacy-First Visitor Table:** Lists visitor names, dates, slots, statuses, entry times, and exit times while strictly hiding visitor mobile numbers.
- **AI Visit Summarizer (`js/gemini-summarize.js`):**
  - Adds a **✨ Summarize my visitors** button above the visitor table.
  - Reads patient-scoped visit records from `loadData()`, masks mobile numbers with `maskMobile()` (`******1234`), and prompts Gemini for a concise 3–5 sentence plain-language summary with visit counts and upcoming visitor names.
  - Includes a **📋 Copy** button with visual feedback and uses a `MutationObserver` on `#visitor-rows` (plus a `#patient-picker` listener) to clear stale summaries whenever the selected patient changes.

---

## 2. Visit Lifecycle & Workflow

CarePass manages every visit through a centralized state machine (`setStatus()` and `canChange()` in `js/common.js`). Every valid transition is logged to the audit trail with a timestamp and actor.

![CarePass Complete Visit Workflow](./Complete%20Workflow.svg)

```text
[VISITOR] --request--> PENDING --[STAFF]--> APPROVED --pass check--> ACTIVE --> EXITED
                          |                    |
                          |--> REJECTED        |--> CANCELLED   (visitor can cancel)
                          |                    |
                          +--------------------+--> EXPIRED     (auto-expired after slot)
```

| Status | Meaning | Allowed Next Statuses |
|---|---|---|
| `PENDING` | Request submitted by visitor, awaiting staff review | `APPROVED`, `REJECTED`, `CANCELLED`, `EXPIRED` |
| `APPROVED` | Approved by staff; digital pass ready for gate check | `ACTIVE`, `CANCELLED`, `EXPIRED` |
| `ACTIVE` | Verified at security desk; visitor currently inside | `EXITED` |
| `EXITED` | Visitor checked out and visit closed | — |
| `REJECTED` | Declined by staff with a stated reason | — |
| `CANCELLED` | Cancelled by the visitor prior to entry | — |
| `EXPIRED` | Scheduled date/slot passed while `PENDING` or `APPROVED` | — |

---

## 3. Booking Rules, Capacity & Validation

All business rules are enforced in `js/common.js`:

- **No Past Dates or Elapsed Slots:** Visitors cannot book past dates or same-day slots whose end time has already passed.
- **No Duplicate Slot Bookings:** A visitor cannot hold two open (`PENDING`, `APPROVED`, `ACTIVE`) bookings for the same date and slot.
- **One Open Request Per Patient Per Day:** Limits a visitor to one open request for a given patient on any single day.
- **Active Visitor Block:** Visitors currently `ACTIVE` inside the hospital cannot submit a new same-day booking until they check out.
- **Automatic Expiration:** `expireStaleVisits()` automatically transitions overdue `PENDING` and `APPROVED` visits to `EXPIRED` and records a `System` audit log entry.
- **Ward Capacity Limits:**
  - **ICU:** Maximum **1 visitor** inside at a time (`ICU_LIMIT = 1`).
  - **General & Other Wards:** Maximum **2 visitors** inside at a time (`NORMAL_LIMIT = 2`).
- **Overstay Alert Threshold:** Visits active for more than **60 minutes** (`OVERDUE_MINUTES = 60`) are flagged in the Staff Portal.
- **Gate Entry Time Window:** When `ENFORCE_SLOT_TIME` is enabled (`true`), entry is allowed from **15 minutes before** the slot starts (`EARLY_ENTRY_MINUTES = 15`) until the slot ends. It defaults to `false` for smoother live demonstrations.

---

## 4. Accessibility & Responsive UI

- **Semantic HTML & Landmarks:** Proper use of `<header>`, `<nav>`, `<main>`, `<section>`, `<address>`, `<footer>`, `<dl>`, and native `<dialog>`.
- **Navigation & Tables:** Skip-to-content links (`.skip-link`), descriptive `aria-label` attributes, table `<caption>` elements, and `<th scope="col">` headers.
- **Live Feedback & Keyboard Support:** `aria-live="polite"` status regions, keyboard focus management, and `Escape`-key closing for dialogs and the AI chat drawer.
- **Responsive Breakpoints:** Desktop and mobile adaptations at `980px` and `600px` (plus `400px` full-width mobile chat drawer), along with `prefers-reduced-motion` support.

---

## 5. Technologies & AI Tools Used

### Application Stack
| Technology | Purpose |
|---|---|
| **HTML5** | Semantic page structure, accessible forms, SVG icons, and native `<dialog>` |
| **CSS3** | Shared design tokens, split-screen portal frames, status badges, and responsive breakpoints |
| **Vanilla JavaScript** | State machine (`setStatus`), validation rules, DOM rendering, and `MutationObserver` |
| **Web Storage API** | Client-side persistence via `localStorage` and `sessionStorage` |
| **Google Gemini API** | Powers the Visitor AI chatbot (`js/gemini-chat.js`) and Patient Visit Summarizer (`js/gemini-summarize.js`) via `generateContent` (`gemini-3.5-flash-lite`) with `429`/`403` key rotation |

### AI Development Tools & Agents
| Tool / Agent | Role in Project |
|---|---|
| **Claude** | Architecture planning, UI/prompt design review, and code refinement |
| **Antigravity** | Agentic IDE used for technical plan review (`gemini-plan-review.md`), feature implementation, debugging, documentation, and git workflow |
| **Kiro Agent** | Agentic coding assistance during iterative development and workflow refinement |
| **Google Gemini API** | Generative AI backend powering live visitor Q&A and patient visit summaries |

---

## 6. Project Structure

```text
CarePass with Chat Bot/
├── index.html                 # Landing page, sample pass preview & portal directory
├── visitor.html               # 4-step visitor booking wizard, pass tracker & AI chatbot
├── staff.html                 # Staff login, approval queue, gate check-in/out & audit log
├── patient.html               # Patient profile view, visit stats & AI visit summarizer
├── Complete Workflow.svg      # Visual state-transition diagram of the visit lifecycle
├── gemini-plan-review.md      # Architecture & security review of the Gemini AI integration
├── README.md                  # Project documentation
├── css/
│   ├── common.css             # Shared typography, tokens, header, footer, tables & dialogs
│   ├── home.css               # Landing page hero, sample pass & portal card styles
│   ├── portal-split.css       # Split-screen layout, step dots & mobile frame container
│   ├── visitor.css            # Visitor portal step controls & pass list styles
│   ├── staff.css              # Staff login, gate controls, alerts & audit log styles
│   └── patient.css            # Patient header cards & visit summary table styles
├── js/
│   ├── config.js              # Gemini model config, runtime key pool & rotation helpers
│   ├── common.js              # Constants, seed data, storage helpers & visit state machine
│   ├── visitor.js             # OTP flow, slot refresh, booking validation & pass list
│   ├── staff.js               # Staff auth, approvals, pass verification, alerts & logs
│   ├── patient.js             # Patient switcher, visit counters & masked visitor table
│   ├── gemini-chat.js         # Floating AI Visitor Assistant & runtime API key modal
│   └── gemini-summarize.js    # Patient Portal AI Visit Summarizer & copy helper
└── images/
    ├── hospital-bg.webp
    ├── hospital-reception.webp
    ├── patient-icon.png
    ├── red-cross.png
    ├── staff-icon.png
    └── visitor-icon.png
```

---

## 7. Configuration & Browser Storage

### Google Gemini API Key Setup (No Hardcoded Keys)
CarePass does **not** store any API keys in `js/config.js`. Instead, keys are entered at runtime in the browser:

1. Generate a free Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Open `visitor.html` and click the floating **💬** chat button in the bottom-right corner.
3. Click **🔑 Add Your API Key** (or **⚙** in the chat header to edit keys later).
4. Enter your **Primary Key** and optionally up to **2 Backup Keys** for automatic rotation if a key hits quota (`429`) or permission (`403`) limits.
5. Keys are saved locally in your browser's `localStorage` (`gc_api_keys`) and never transmitted anywhere except directly to Google's Gemini API endpoint.

> **Developer Note:** `js/gemini-chat.js` populates the in-memory key pool (`setGeminiKeys`) from `localStorage` when `visitor.html` loads. Because `patient.html` loads `js/config.js` and `js/gemini-summarize.js` without `js/gemini-chat.js`, `GEMINI_API_KEYS` starts empty on `patient.html` unless `gc_api_keys` is also loaded into `setGeminiKeys()` on that page or a backend proxy is used. See [`gemini-plan-review.md`](./gemini-plan-review.md) for production proxy recommendations.

### Application Rules (`js/common.js`)
| Constant | Default Value | Description |
|---|---|---|
| `STORAGE_KEY` | `'carepass_data_v4'` | `localStorage` key for patients, staff, visits, and logs |
| `VISIT_SLOTS` | `'10:00 - 11:00'` … `'19:00 - 20:00'` | Five daily visiting slots (`10:00`, `14:00`, `17:00`, `18:00`, `19:00`) |
| `ICU_LIMIT` | `1` | Maximum concurrent active visitors for ICU patients |
| `NORMAL_LIMIT` | `2` | Maximum concurrent active visitors for non-ICU wards |
| `OVERDUE_MINUTES` | `60` | Minutes before an active visit triggers an overstay alert |
| `EARLY_ENTRY_MINUTES` | `15` | Allowed early check-in window before slot start |
| `ENFORCE_SLOT_TIME` | `false` | Toggles strict slot-time enforcement at security check-in |
| `LOG_PREVIEW_COUNT` | `6` | Default audit log entries shown before expanding |
| `RECORD_PREVIEW_COUNT` | `3` | Default visitor pass cards shown before expanding |
| `REFRESH_EVERY_MS` | `30000` | Auto-refresh interval (30 seconds) for slots and staff dashboard |

### Browser Storage Keys
| Storage | Key | Contents |
|---|---|---|
| `localStorage` | `carepass_data_v4` | Seeded patients, staff list, visit records, and audit logs |
| `localStorage` | `gc_api_keys` | User-supplied Gemini API key array |
| `sessionStorage` | `carepass_visitor` | Verified visitor name & mobile for the current browser tab |
| `sessionStorage` | `carepass_staff` | Signed-in staff session for the current browser tab |

---

## 8. How to Run & Test

No installation, build step, package manager, or backend server is required.

1. Clone the repository:
   ```bash
   git clone https://github.com/CoderAalok/QuantumCoders.git
   ```
2. Open `index.html` directly in a modern browser (Chrome, Edge, Firefox), or serve the project directory with any static HTTP server.

### Testing Multi-Portal Sync
1. Open `visitor.html`, `staff.html`, and `patient.html` in separate tabs within the **same browser profile** (so they share `localStorage`).
2. In `visitor.html`, complete the 4-step flow using the on-screen **Demo code** OTP to create a `PENDING` visit request.
3. In `staff.html`, sign in (`staff` / `staff123`), approve the request, then enter the generated `VST-...` Pass ID at the desk to check the visitor in (`ACTIVE`) and out (`EXITED`).
4. Observe real-time status, counter, and history updates in `visitor.html` and `patient.html`.

---

## 9. Demo Credentials & Seed Data

- **Staff Portal Login:** Username `staff` / Password `staff123` (Security Desk: *Rajesh Kumar*)
- **Visitor OTP:** Generated locally and shown on-screen under **Demo code** (no SMS is sent)
- **Seeded Patients (`SEED_PATIENTS`):**

| Patient ID | Name | Ward | Room | Concurrency Limit |
|---|---|---|---|---|
| `P1` | Raj Kumar | General Ward | `204-A` | 2 visitors |
| `P2` | Neha Singh | ICU | `ICU-03` | 1 visitor |
| `P3` | Amit Patel | Cardiology | `105-B` | 2 visitors |
| `P4` | Priya Verma | Maternity | `302-C` | 2 visitors |

---

## 10. Limitations & Future Enhancements

### Current Demo Limitations
- **Browser-Scoped Storage:** Data is stored in `localStorage` on a single browser/device rather than a shared server database.
- **Simulated Authentication & OTP:** Staff credentials and OTP verification run client-side for demonstration only; the Patient Portal has no login gate.
- **Client-Side Gemini Requests:** Browser-to-Gemini calls require the user to supply an API key locally; production deployments should route AI calls through a server-side proxy.
- **Manual Pass Verification:** The barcode graphic on the sample/digital pass is visual; staff enter the `VST-...` Pass ID manually.

### Potential Future Enhancements
- Node.js / Express (or FastAPI) backend with PostgreSQL or MySQL persistence.
- Server-side Gemini API proxy with rate limiting and authentication.
- JWT/session authentication for staff and patient accounts, plus real SMS OTP delivery.
- Scannable QR-code generation and webcam/scanner verification at hospital gates.

---

**CarePass – A simpler, safer, AI-assisted approach to hospital visitor management.**
