/* Gemini AI floating chat widget for the Visitor Portal */
/* Injects itself into visitor.html -- no body HTML changes needed */

(function () {
  'use strict';

  /* ── Load saved keys from localStorage on startup ─────────────────── */
  (function () {
    try {
      var saved = localStorage.getItem('gc_api_keys');
      if (saved) {
        var parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) {
          setGeminiKeys(parsed);
        }
      }
    } catch (e) { /* ignore parse errors */ }
  })();

  /* ── Inject styles ────────────────────────────────────────────────── */
  var style = document.createElement('style');
  style.textContent = [
    /* Toggle button */
    '#gc-toggle{',
    '  position:fixed;bottom:24px;right:24px;z-index:1000;',
    '  width:52px;height:52px;border-radius:50%;border:none;cursor:pointer;',
    '  background:#c0392b;color:#fff;font-size:22px;',
    '  box-shadow:0 4px 12px rgba(0,0,0,.25);',
    '  display:flex;align-items:center;justify-content:center;',
    '  transition:transform .15s;',
    '}',
    '#gc-toggle:hover{transform:scale(1.08);}',

    /* Panel */
    '#gc-panel{',
    '  position:fixed;bottom:88px;right:24px;z-index:1000;',
    '  width:320px;max-height:480px;',
    '  background:#fff;border-radius:12px;',
    '  box-shadow:0 8px 28px rgba(0,0,0,.18);',
    '  display:flex;flex-direction:column;overflow:hidden;',
    '}',
    '#gc-panel[hidden]{display:none;}',

    /* Header */
    '#gc-header{',
    '  background:#c0392b;color:#fff;',
    '  padding:12px 16px;font-weight:600;font-size:14px;',
    '  display:flex;align-items:center;justify-content:space-between;',
    '}',
    '#gc-header button{',
    '  background:none;border:none;color:#fff;cursor:pointer;',
    '  font-size:18px;line-height:1;padding:0 2px;',
    '}',

    /* Messages */
    '#gc-messages{',
    '  flex:1;overflow-y:auto;padding:12px;',
    '  display:flex;flex-direction:column;gap:8px;',
    '  min-height:0;',
    '}',

    /* Bubbles */
    '.gc-msg{',
    '  max-width:85%;padding:8px 11px;border-radius:10px;',
    '  font-size:13px;line-height:1.45;word-break:break-word;white-space:pre-wrap;',
    '}',
    '.gc-msg.user{align-self:flex-end;background:#c0392b;color:#fff;border-bottom-right-radius:3px;}',
    '.gc-msg.bot{align-self:flex-start;background:#f1f1f1;color:#222;border-bottom-left-radius:3px;}',
    '.gc-msg.error{align-self:flex-start;background:#fdecea;color:#b71c1c;border:1px solid #f5c6cb;border-bottom-left-radius:3px;}',

    /* Footer */
    '#gc-footer{border-top:1px solid #eee;padding:8px;display:flex;gap:6px;}',
    '#gc-input{',
    '  flex:1;border:1px solid #ddd;border-radius:8px;',
    '  padding:7px 10px;font-size:13px;resize:none;',
    '  font-family:inherit;outline:none;max-height:100px;overflow-y:auto;',
    '}',
    '#gc-input:focus{border-color:#c0392b;}',
    '#gc-send{background:#c0392b;color:#fff;border:none;border-radius:8px;padding:7px 13px;cursor:pointer;font-size:13px;white-space:nowrap;}',
    '#gc-send:disabled{opacity:.5;cursor:default;}',
    '#gc-send:not(:disabled):hover{background:#a93226;}',

    /* Bounce keyframe */
    '@keyframes gc-bounce{0%,80%,100%{transform:translateY(0);}40%{transform:translateY(-6px);}}',

    /* Mobile */
    '@media (max-width:400px){',
    '  #gc-panel{right:0;bottom:0;width:100vw;border-radius:12px 12px 0 0;max-height:70vh;}',
    '  #gc-toggle{right:16px;bottom:16px;}',
    '}',

    /* Welcome card */
    '#gc-welcome{',
    '  flex:1;display:flex;flex-direction:column;align-items:center;',
    '  justify-content:center;padding:24px 20px;gap:12px;text-align:center;',
    '}',
    '#gc-welcome[hidden]{display:none;}',
    '#gc-welcome .gc-welcome-icon{font-size:42px;}',
    '#gc-welcome h3{margin:0;font-size:16px;color:#222;font-weight:700;}',
    '#gc-welcome p{margin:0;font-size:13px;color:#666;line-height:1.5;}',
    '#gc-welcome-add-btn{',
    '  background:#c0392b;color:#fff;border:none;border-radius:10px;',
    '  padding:11px 22px;font-size:14px;font-weight:600;cursor:pointer;',
    '  margin-top:4px;box-shadow:0 3px 10px rgba(192,57,43,.35);',
    '  transition:background .15s,transform .1s;',
    '}',
    '#gc-welcome-add-btn:hover{background:#a93226;transform:translateY(-1px);}',

    /* Full-screen overlay */
    '#gc-overlay{',
    '  position:fixed;inset:0;z-index:2000;',
    '  background:rgba(0,0,0,.55);',
    '  backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);',
    '  display:flex;align-items:center;justify-content:center;',
    '}',
    '#gc-overlay[hidden]{display:none;}',

    /* Modal card */
    '#gc-modal-card{',
    '  background:#fff;border-radius:16px;padding:28px;',
    '  width:90%;max-width:420px;',
    '  box-shadow:0 20px 60px rgba(0,0,0,.25);',
    '  position:relative;display:flex;flex-direction:column;gap:14px;',
    '  max-height:90vh;overflow-y:auto;',
    '}',
    '#gc-modal-close{',
    '  position:absolute;top:14px;right:16px;',
    '  background:none;border:none;font-size:20px;cursor:pointer;',
    '  color:#888;line-height:1;',
    '}',
    '#gc-modal-close:hover{color:#333;}',
    '#gc-modal-card h3{margin:0;font-size:17px;color:#c0392b;font-weight:700;}',
    '#gc-modal-card > p{margin:0;font-size:13px;color:#555;line-height:1.5;}',
    '#gc-modal-card label{display:flex;flex-direction:column;gap:5px;font-weight:600;font-size:12px;color:#444;}',
    '.gc-key-row{display:flex;gap:4px;align-items:center;}',
    '.gc-key-row input{flex:1;border:1px solid #ddd;border-radius:8px;padding:9px 11px;font-size:13px;font-family:inherit;outline:none;}',
    '.gc-key-row input:focus{border-color:#c0392b;box-shadow:0 0 0 2px rgba(192,57,43,.12);}',
    '.gc-key-toggle{background:none;border:none;cursor:pointer;font-size:16px;padding:0 5px;color:#888;}',
    '#gc-modal-error{color:#c0392b;font-size:12px;min-height:16px;}',
    '#gc-modal-save{',
    '  background:#c0392b;color:#fff;border:none;border-radius:10px;',
    '  padding:12px 18px;cursor:pointer;font-size:14px;font-weight:600;',
    '  box-shadow:0 3px 10px rgba(192,57,43,.3);',
    '}',
    '#gc-modal-save:hover{background:#a93226;}',
    '#gc-modal-cancel{',
    '  background:none;border:1px solid #ddd;border-radius:8px;',
    '  padding:9px 16px;cursor:pointer;font-size:13px;color:#555;',
    '}',
    '#gc-modal-card details{font-size:12px;color:#777;}',
    '#gc-modal-card summary{cursor:pointer;color:#888;user-select:none;}'
  ].join('');
  document.head.appendChild(style);

  /* ── Build DOM ────────────────────────────────────────────────────── */

  /* Toggle button */
  var toggleBtn = document.createElement('button');
  toggleBtn.id = 'gc-toggle';
  toggleBtn.setAttribute('aria-label', 'Open AI assistant');
  toggleBtn.setAttribute('title', 'Open AI assistant');
  toggleBtn.setAttribute('aria-expanded', 'false');
  toggleBtn.textContent = '💬';

  /* Panel */
  var panel = document.createElement('div');
  panel.id = 'gc-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'AI Visitor Assistant');
  panel.setAttribute('aria-modal', 'true');
  panel.hidden = true;

  /* Header */
  var header = document.createElement('div');
  header.id = 'gc-header';

  var headerTitle = document.createElement('span');
  headerTitle.textContent = '🏥 Visitor Assistant';

  var headerActions = document.createElement('span');
  headerActions.style.cssText = 'display:flex;gap:4px;align-items:center;';

  var settingsBtn = document.createElement('button');
  settingsBtn.id = 'gc-settings-btn';
  settingsBtn.setAttribute('aria-label', 'API key settings');
  settingsBtn.setAttribute('title', 'API key settings');
  settingsBtn.textContent = '⚙';

  var clearBtn = document.createElement('button');
  clearBtn.setAttribute('aria-label', 'Clear chat history');
  clearBtn.setAttribute('title', 'Clear chat');
  clearBtn.textContent = '🗑';

  var panelCloseBtn = document.createElement('button');
  panelCloseBtn.setAttribute('aria-label', 'Close AI assistant');
  panelCloseBtn.textContent = '✕';

  headerActions.appendChild(settingsBtn);
  headerActions.appendChild(clearBtn);
  headerActions.appendChild(panelCloseBtn);
  header.appendChild(headerTitle);
  header.appendChild(headerActions);

  /* Welcome card (shown when no key set) */
  var welcomeDiv = document.createElement('div');
  welcomeDiv.id = 'gc-welcome';
  welcomeDiv.hidden = true;

  var welcomeIcon = document.createElement('div');
  welcomeIcon.className = 'gc-welcome-icon';
  welcomeIcon.textContent = '🏥';

  var welcomeHeading = document.createElement('h3');
  welcomeHeading.textContent = 'AI Visitor Assistant';

  var welcomeSub = document.createElement('p');
  welcomeSub.textContent = 'Powered by Google Gemini';

  var welcomeAddBtn = document.createElement('button');
  welcomeAddBtn.id = 'gc-welcome-add-btn';
  welcomeAddBtn.type = 'button';
  welcomeAddBtn.textContent = '🔑 Add Your API Key';

  welcomeDiv.appendChild(welcomeIcon);
  welcomeDiv.appendChild(welcomeHeading);
  welcomeDiv.appendChild(welcomeSub);
  welcomeDiv.appendChild(welcomeAddBtn);

  /* Messages */
  var messages = document.createElement('div');
  messages.id = 'gc-messages';
  messages.setAttribute('aria-live', 'polite');
  messages.setAttribute('aria-atomic', 'false');
  messages.hidden = true;

  /* Footer */
  var footer = document.createElement('div');
  footer.id = 'gc-footer';
  footer.hidden = true;

  var input = document.createElement('textarea');
  input.id = 'gc-input';
  input.rows = 1;
  input.placeholder = 'Ask about visiting hours, booking…';
  input.setAttribute('aria-label', 'Type your question');

  var sendBtn = document.createElement('button');
  sendBtn.id = 'gc-send';
  sendBtn.textContent = 'Send';

  footer.appendChild(input);
  footer.appendChild(sendBtn);

  /* Assemble panel */
  panel.appendChild(header);
  panel.appendChild(welcomeDiv);
  panel.appendChild(messages);
  panel.appendChild(footer);

  /* ── Overlay modal ────────────────────────────────────────────────── */
  var overlay = document.createElement('div');
  overlay.id = 'gc-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Set your Gemini API key');
  overlay.hidden = true;

  var modalCard = document.createElement('div');
  modalCard.id = 'gc-modal-card';

  /* Close button */
  var modalCloseBtn = document.createElement('button');
  modalCloseBtn.id = 'gc-modal-close';
  modalCloseBtn.type = 'button';
  modalCloseBtn.setAttribute('aria-label', 'Close modal');
  modalCloseBtn.textContent = '✕';

  /* Heading */
  var modalHeading = document.createElement('h3');
  modalHeading.textContent = '🔑 Set Your Gemini API Key';

  /* Subtext with link */
  var modalSub = document.createElement('p');
  modalSub.innerHTML = 'Get a free key at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener">aistudio.google.com/app/apikey</a>';

  /* Key input rows */
  function makeKeyRow(labelText, inputId, toggleId) {
    var label = document.createElement('label');
    label.textContent = labelText;
    var row = document.createElement('div');
    row.className = 'gc-key-row';
    var inp = document.createElement('input');
    inp.type = 'password';
    inp.id = inputId;
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'gc-key-toggle';
    toggle.id = toggleId;
    toggle.setAttribute('aria-label', 'Show/hide key');
    toggle.textContent = '👁';
    toggle.addEventListener('click', function () {
      if (inp.type === 'password') {
        inp.type = 'text';
        toggle.textContent = '🙈';
      } else {
        inp.type = 'password';
        toggle.textContent = '👁';
      }
    });
    row.appendChild(inp);
    row.appendChild(toggle);
    label.appendChild(row);
    return label;
  }

  var key1Label = makeKeyRow('Primary Key (required)', 'gc-key1', 'gc-toggle-k1');
  var key2Label = makeKeyRow('Backup Key 2 (optional)', 'gc-key2', 'gc-toggle-k2');
  var key3Label = makeKeyRow('Backup Key 3 (optional)', 'gc-key3', 'gc-toggle-k3');

  /* Error */
  var modalError = document.createElement('div');
  modalError.id = 'gc-modal-error';

  /* Save button */
  var modalSaveBtn = document.createElement('button');
  modalSaveBtn.id = 'gc-modal-save';
  modalSaveBtn.type = 'button';
  modalSaveBtn.textContent = 'Save & Start Chatting →';

  /* Cancel button */
  var modalCancelBtn = document.createElement('button');
  modalCancelBtn.id = 'gc-modal-cancel';
  modalCancelBtn.type = 'button';
  modalCancelBtn.textContent = 'Cancel';
  modalCancelBtn.hidden = true;

  /* Why details */
  var details = document.createElement('details');
  var summary = document.createElement('summary');
  summary.textContent = 'Why do I need this?';
  var whyText = document.createElement('p');
  whyText.style.cssText = 'margin-top:6px;';
  whyText.textContent = 'This chatbot calls Google Gemini directly from your browser. Keys are stored only in this browser\'s localStorage and never sent anywhere else.';
  details.appendChild(summary);
  details.appendChild(whyText);

  /* Assemble modal card */
  modalCard.appendChild(modalCloseBtn);
  modalCard.appendChild(modalHeading);
  modalCard.appendChild(modalSub);
  modalCard.appendChild(key1Label);
  modalCard.appendChild(key2Label);
  modalCard.appendChild(key3Label);
  modalCard.appendChild(modalError);
  modalCard.appendChild(modalSaveBtn);
  modalCard.appendChild(modalCancelBtn);
  modalCard.appendChild(details);

  overlay.appendChild(modalCard);

  /* Mount everything */
  document.body.appendChild(toggleBtn);
  document.body.appendChild(panel);
  document.body.appendChild(overlay);

  /* ── State ────────────────────────────────────────────────────────── */
  var history = [];
  var greetingShown = false;

  var GREETING = 'Hi! I\'m your hospital visit assistant. 🏥\n\nVisiting hours: 09:00–21:00 daily.\n\nAsk me anything about booking a visit, your pass, or ward rules.';

  var SYSTEM_CONTEXT = [
    'You are a helpful hospital FAQ assistant for City General Hospital.',
    'Answer only questions about visiting. Keep replies short and friendly.',
    '',
    'Facts you know:',
    '- Visiting hours: 09:00 to 21:00 every day.',
    '- To book a visit: verify your mobile with an OTP, then pick the patient and time slot, then submit.',
    '- To cancel: sign in with your mobile number, find your request, and cancel it.',
    '- Ward capacity: ICU allows 1 visitor at a time; General and other wards allow 2 at a time.',
    '- Digital pass: show your VST-XXXXXXXX ID at the security desk on arrival.',
    '',
    'You do NOT have access to patient data, medical information, or staff credentials.',
    'If asked about those, politely decline and redirect to hospital staff.'
  ].join('\n');

  /* ── Panel helpers ────────────────────────────────────────────────── */
  function keysExist() {
    return !geminiKeysArePlaceholders();
  }

  function showChatView() {
    welcomeDiv.hidden = true;
    messages.hidden = false;
    footer.hidden = false;
  }

  function showWelcomeView() {
    welcomeDiv.hidden = false;
    messages.hidden = true;
    footer.hidden = true;
  }

  function openPanel() {
    panel.hidden = false;
    toggleBtn.setAttribute('aria-expanded', 'true');

    if (geminiKeysArePlaceholders()) {
      showWelcomeView();
    } else {
      showChatView();
      if (!greetingShown) {
        addMessage(GREETING, 'bot');
        greetingShown = true;
      }
      input.focus();
    }
  }

  function closePanel() {
    panel.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.focus();
  }

  function clearChat() {
    history = [];
    greetingShown = false;
    messages.innerHTML = '';
    addMessage(GREETING, 'bot');
    greetingShown = true;
  }

  /* ── Modal helpers ────────────────────────────────────────────────── */
  function openModal(withKeys) {
    /* Pre-fill inputs if keys exist */
    var saved = [];
    try {
      var raw = localStorage.getItem('gc_api_keys');
      if (raw) { saved = JSON.parse(raw) || []; }
    } catch (e) { /* ignore */ }

    document.getElementById('gc-key1').value = saved[0] || '';
    document.getElementById('gc-key2').value = saved[1] || '';
    document.getElementById('gc-key3').value = saved[2] || '';
    modalError.textContent = '';

    /* Cancel button visible only when keys already saved */
    modalCancelBtn.hidden = !withKeys;

    overlay.hidden = false;
    document.getElementById('gc-key1').focus();
  }

  function closeModal() {
    overlay.hidden = true;
  }

  /* ── Modal event handlers ─────────────────────────────────────────── */
  modalCloseBtn.addEventListener('click', function () {
    closeModal();
    if (!keysExist()) {
      closePanel();
    }
  });

  modalCancelBtn.addEventListener('click', function () {
    closeModal();
  });

  modalSaveBtn.addEventListener('click', function () {
    var k1 = (document.getElementById('gc-key1').value || '').trim();
    var k2 = (document.getElementById('gc-key2').value || '').trim();
    var k3 = (document.getElementById('gc-key3').value || '').trim();

    if (!k1 || k1.length < 10) {
      modalError.textContent = 'Primary key is required and must be at least 10 characters.';
      return;
    }
    modalError.textContent = '';

    var keys = [k1, k2, k3].filter(Boolean);
    setGeminiKeys(keys);
    localStorage.setItem('gc_api_keys', JSON.stringify(keys));

    closeModal();
    showChatView();
    if (!greetingShown) {
      addMessage(GREETING, 'bot');
      greetingShown = true;
    }
    input.focus();
  });

  /* ── Panel event handlers ─────────────────────────────────────────── */
  welcomeAddBtn.addEventListener('click', function () {
    openModal(false);
  });

  settingsBtn.addEventListener('click', function () {
    openModal(true);
  });

  panelCloseBtn.addEventListener('click', closePanel);

  clearBtn.addEventListener('click', clearChat);

  toggleBtn.addEventListener('click', function () {
    if (panel.hidden) {
      openPanel();
    } else {
      closePanel();
    }
  });

  /* ── Message helpers ─────────────────────────────────────────────── */
  function addMessage(text, role) {
    var el = document.createElement('div');
    el.className = 'gc-msg ' + role;
    el.textContent = text;
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
    return el;
  }

  function addTypingIndicator() {
    var el = document.createElement('div');
    el.className = 'gc-msg bot';
    var dotStyles = [
      'display:inline-block;width:7px;height:7px;border-radius:50%;background:#999;margin:0 2px;animation:gc-bounce 1s infinite ease-in-out;animation-delay:0s',
      'display:inline-block;width:7px;height:7px;border-radius:50%;background:#999;margin:0 2px;animation:gc-bounce 1s infinite ease-in-out;animation-delay:0.2s',
      'display:inline-block;width:7px;height:7px;border-radius:50%;background:#999;margin:0 2px;animation:gc-bounce 1s infinite ease-in-out;animation-delay:0.4s'
    ];
    for (var i = 0; i < dotStyles.length; i++) {
      var dot = document.createElement('span');
      dot.style.cssText = dotStyles[i];
      el.appendChild(dot);
    }
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
    return el;
  }

  function setInputBusy(busy) {
    input.disabled = busy;
    sendBtn.disabled = busy;
  }

  /* Auto-grow textarea */
  input.addEventListener('input', function () {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 100) + 'px';
  });

  /* ── Gemini call ─────────────────────────────────────────────────── */
  function sendToGemini(userText) {
    var endpoint = getGeminiEndpoint();
    if (!endpoint) {
      addMessage('⚠ No API key set. Use the ⚙ button to add your Gemini API key.', 'error');
      return;
    }

    history.push({ role: 'user', parts: [{ text: userText }] });

    if (history.length > 20) {
      history = history.slice(2);
    }

    var contents = [
      { role: 'user', parts: [{ text: SYSTEM_CONTEXT }] },
      { role: 'model', parts: [{ text: 'Understood. I am ready to help visitors.' }] }
    ].concat(history);

    var thinkingEl = addTypingIndicator();
    setInputBusy(true);

    var reqBody = JSON.stringify({ contents: contents });

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: reqBody
    })
      .then(function (res) {
        if (!res.ok) {
          if ((res.status === 429 || res.status === 403) && rotateGeminiKey()) {
            var retryEndpoint = getGeminiEndpoint();
            return fetch(retryEndpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: reqBody
            }).then(function (r2) {
              if (!r2.ok) {
                return r2.text().then(function (b) {
                  throw new Error('API error ' + r2.status + ': ' + b.slice(0, 120));
                });
              }
              return r2.json();
            });
          }
          return res.text().then(function (body) {
            throw new Error('API error ' + res.status + ': ' + body.slice(0, 120));
          });
        }
        return res.json();
      })
      .then(function (data) {
        thinkingEl.remove();
        var reply = '';
        try {
          reply = data.candidates[0].content.parts[0].text;
        } catch (e) {
          throw new Error('Unexpected response format from Gemini.');
        }
        history.push({ role: 'model', parts: [{ text: reply }] });
        addMessage(reply, 'bot');
      })
      .catch(function (err) {
        thinkingEl.remove();
        history.pop();
        var msg = err && err.message ? err.message : 'Network error. Please check your connection.';
        addMessage('⚠ ' + msg, 'error');
      })
      .finally(function () {
        setInputBusy(false);
        input.focus();
      });
  }

  /* ── Send ─────────────────────────────────────────────────────────── */
  function handleSend() {
    var text = input.value.trim();
    if (!text || input.disabled) { return; }
    addMessage(text, 'user');
    input.value = '';
    input.style.height = 'auto';
    sendToGemini(text);
  }

  sendBtn.addEventListener('click', handleSend);

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  /* Escape closes panel */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!overlay.hidden) {
        closeModal();
        if (!keysExist()) { closePanel(); }
      } else if (!panel.hidden) {
        closePanel();
      }
    }
  });
}());
