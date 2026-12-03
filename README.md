# CarePass – Hospital Visitor Management System

CarePass is a front-end hospital visitor management web application with integrated **Google Gemini AI** features. It digitizes the entire hospital visit workflow—visitor registration, OTP verification, staff approval, security gate pass verification, entry/exit tracking, and patient visitor visibility—without requiring a backend server or external database.

In addition to the core three-portal workflow, CarePass includes an **AI Visitor Assistant** chatbot in the Visitor Portal and a one-click **AI Visit Summarizer** in the Patient Portal powered by the Google Gemini API.

> **Project Type:** Front-end web application with client-side AI integration  
> **Core Stack:** HTML5, CSS3, Vanilla JavaScript  
> **AI Integration:** Google Gemini API (`gemini-3.5-flash-lite`)  
> **Storage:** Browser `localStorage` & `sessionStorage` (no backend required)

---

## 1. Features

### Visitor Portal (`visitor.html`)
- **4-Step Registration Flow:** Enter visitor details (Contact), verify with a demo OTP, select a patient/date/time slot, and generate a digital pass (`VST-...`).
- **Request Management:** Track request status and cancel open `PENDING` or `APPROVED` requests.
- **AI Visitor Assistant (`js/gemini-chat.js`):** Floating bottom-right chat widget powered by the Google Gemini API to answer visitor FAQs about visiting hours (`09:00–21:00`), booking steps, cancellations, ward capacity limits, and digital pass usage.

### Staff / Admin Portal (`staff.html`)
- Sign in using demo credentials (`staff` / `staff123`).
- Approve or reject pending visitor requests.
- Verify visitors at the security desk using their Pass ID.
- Record visitor entry and exit timestamps.
- Monitor currently active visits and trigger overstay alerts (`> 60` minutes).
- Search visitor records, inspect audit logs, and receive pending-request notifications (with automatic 30-second refresh).

### Patient Portal (`patient.html`)
- Switch between patient profiles and view assigned ward/room details.
- View real-time visit counts (**Inside now**, **Upcoming**, **Past visits**) and visitor history.
- Protect visitor privacy by hiding/masking visitor phone numbers.
- **AI Visit Summarizer (`js/gemini-summarize.js`):** One-click **✨ Summarize my visitors** button that sends masked, patient-scoped visit data to the Google Gemini API and displays a concise 3–5 sentence summary with a copy-to-clipboard button.

---

## 2. Technologies & AI Tools Used

### Application Stack
| Technology | Purpose |
|---|---|
| **HTML5** | Semantic page structure, landmarks, accessible forms, and native `<dialog>` |
| **CSS3** | Responsive portal layouts, split-screen design, and mobile breakpoints (`980px`, `600px`) |
| **Vanilla JavaScript** | Portal logic, status lifecycle management, validation, DOM updates, and `MutationObserver` |
| **Browser Storage (`localStorage` / `sessionStorage`)** | Client-side persistence for patients, visits, staff sessions, and audit logs |
| **Google Gemini API (API Key)** | Powers the Visitor Portal AI chatbot (`js/gemini-chat.js`) and Patient Portal summarizer (`js/gemini-summarize.js`) via the Gemini REST `generateContent` endpoint (`gemini-3.5-flash-lite`), including automatic multi-key rotation on `429`/`403` responses |

### AI Development Tools & Agents
| Tool / Agent | Role in Project |
|---|---|
| **Claude** | AI assistance for architecture planning, prompt/UI design review, and code refinement |
| **Antigravity** | Agentic AI development environment used for plan review (`gemini-plan-review.md`), feature implementation, debugging, documentation, and repository workflow |
| **Kiro Agent** | Agentic coding assistance during iterative development and workflow enhancement |
| **Google Gemini API Key** | Runtime generative AI backend powering the live Visitor Assistant chatbot and Patient Visit Summarizer |

---

## 3. Visit Lifecycle

CarePass manages each visit through a centralized `setStatus()` state machine in `js/common.js`:

```text
[VISITOR] --request--> PENDING --[STAFF]--> APPROVED --pass check--> ACTIVE --> EXITED
                          |                    |
                          |--> REJECTED        |--> CANCELLED   (visitor can cancel)
```

**Supported Statuses:** `PENDING`, `APPROVED`, `ACTIVE`, `EXITED`, `REJECTED`, `CANCELLED`, `EXPIRED`.

---

## 4. Booking Rules & Validation

- Visitors cannot book past dates or unavailable time slots.
- Duplicate bookings for the same slot are blocked.
- Only one open request per visitor per patient per day is permitted.
- Visitors currently `ACTIVE` (inside the hospital) cannot create another booking.
- Pending and approved requests automatically transition to `EXPIRED` once their scheduled slot passes.
- **Ward Capacity Limits:**
  - **ICU:** Maximum **1 visitor** at a time (`ICU_LIMIT = 1`).
  - **Other Wards:** Maximum **2 visitors** at a time (`NORMAL_LIMIT = 2`).
- **Overstay Alert:** Active visits exceeding `60` minutes (`OVERDUE_MINUTES = 60`) trigger an overstay alert in the Staff Portal.

---

## 5. Project Structure

```text
CarePass with Chat Bot/
├── index.html                 # Landing page & portal directory
├── visitor.html               # Visitor registration, pass view & AI chat widget
├── staff.html                 # Staff/admin approval & gate entry/exit dashboard
├── patient.html               # Patient visitor view & AI visit summarizer
├── Complete Workflow.svg      # End-to-end CarePass workflow diagram
├── gemini-plan-review.md      # Technical review of Gemini AI integration
├── README.md                  # Project documentation
├── css/
│   ├── common.css             # Shared design tokens, header, footer, tables & dialogs
│   ├── home.css               # Landing page styles
│   ├── portal-split.css       # Split-screen layout & mobile frame UI
│   ├── visitor.css            # Visitor portal styles
│   ├── staff.css              # Staff portal styles
│   └── patient.css            # Patient portal styles
├── js/
│   ├── config.js              # Gemini API key configuration & key rotation helpers
│   ├── common.js              # Constants, seed data, storage & lifecycle helpers
│   ├── visitor.js             # Visitor OTP, booking & pass tracking logic
│   ├── staff.js               # Staff login, approvals, gate check-in/out & logs
│   ├── patient.js             # Patient selector, stats & masked visitor table
│   ├── gemini-chat.js         # Floating Gemini AI Visitor Assistant widget
│   └── gemini-summarize.js    # Patient Portal Gemini AI visit summarizer
└── images/
    ├── hospital-bg.webp
    ├── hospital-reception.webp
    ├── patient-icon.png
    ├── red-cross.png
    ├── staff-icon.png
    └── visitor-icon.png
```

---

## 6. Configuration

### Google Gemini API Key (`js/config.js`)
To enable the AI Visitor Assistant and AI Visit Summarizer:

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Open `js/config.js` and replace `"YOUR_GEMINI_API_KEY_1"` in `GEMINI_API_KEYS` with your key (you can optionally uncomment fallback keys for automatic rotation on `429` quota or `403` errors):

```js
const GEMINI_API_KEYS = [
  "YOUR_GEMINI_API_KEY_1", // primary
  // "YOUR_GEMINI_API_KEY_2", // fallback 1 (uncomment to add)
  // "YOUR_GEMINI_API_KEY_3", // fallback 2 (uncomment to add)
];
```

> **Note:** `js/config.js` runs directly in the browser for demonstration purposes. For production deployments, proxy Gemini requests through a backend server so API keys are never exposed client-side.

### Application Rules (`js/common.js`)
| Setting | Purpose |
|---|---|
| `VISIT_SLOTS` | Available daily visiting time slots |
| `ICU_LIMIT` | Max simultaneous visitors for ICU patients (`1`) |
| `NORMAL_LIMIT` | Max simultaneous visitors for other wards (`2`) |
| `OVERDUE_MINUTES` | Duration before flagging an overstay alert (`60`) |
| `EARLY_ENTRY_MINUTES` | Minutes before slot start when entry is allowed (`15`) |
| `ENFORCE_SLOT_TIME` | Toggle slot-time check at gate (`false` for demo convenience) |

---

## 7. How to Run

No build tools, package managers, or backend server are required.

1. Clone this repository:
   ```bash
   git clone https://github.com/CoderAalok/QuantumCoders.git
   ```
2. *(Optional)* Add your Google Gemini API key in `js/config.js` to enable the AI features.
3. Open `index.html` in a modern browser (or serve the folder with a local static server).

### Testing Live Portal Updates
1. Open `visitor.html` in one browser tab and `staff.html` in another tab (same browser profile).
2. Submit a visit request in the Visitor Portal.
3. Approve it and check the visitor in/out from the Staff Portal.
4. Observe updates across the Visitor and Patient portals via shared `localStorage`.

---

## 8. Demo Credentials

- **Staff Portal:** Username `staff` / Password `staff123`
- **Visitor OTP:** Displayed directly on-screen under **Demo Code** (no real SMS is sent)
- **Patient Portal:** Select any seeded patient from the profile dropdown (no login required)

---

## 9. Limitations

- **Client-side only:** Data lives in browser `localStorage` and is scoped to a single browser/device.
- **Demo authentication & OTP:** Staff credentials and OTP codes are simulated in client-side JavaScript.
- **Client-side API key:** `GEMINI_API_KEYS` in `js/config.js` is intended only for local/hackathon demos; use a server-side proxy in production.
- **Decorative pass barcode:** Staff verify visitors by entering the `VST-...` Pass ID manually.
