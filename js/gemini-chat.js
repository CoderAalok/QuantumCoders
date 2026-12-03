/* Gemini AI floating chat widget for the Visitor Portal */
/* Injects itself into visitor.html -- no body HTML changes needed */

(function () {
  'use strict';

  /* ── Inject styles ───────────────────────────────────────────────── */
  var style = document.createElement('style');
  style.textContent = [
    '#gc-toggle{',
    '  position:fixed;bottom:24px;right:24px;z-index:1000;',
    '  width:52px;height:52px;border-radius:50%;border:none;cursor:pointer;',
    '  background:#c0392b;color:#fff;font-size:22px;',
    '  box-shadow:0 4px 12px rgba(0,0,0,.25);',
    '  display:flex;align-items:center;justify-content:center;',
    '  transition:transform .15s;',
    '}',
    '#gc-toggle:hover{transform:scale(1.08);}',
    '#gc-panel{',
    '  position:fixed;bottom:88px;right:24px;z-index:1000;',
    '  width:320px;max-height:480px;',
    '  background:#fff;border-radius:12px;',
    '  box-shadow:0 8px 28px rgba(0,0,0,.18);',
    '  display:flex;flex-direction:column;overflow:hidden;',
    '}',
    '#gc-panel[hidden]{display:none;}',
    '#gc-header{',
    '  background:#c0392b;color:#fff;',
    '  padding:12px 16px;font-weight:600;font-size:14px;',
    '  display:flex;align-items:center;justify-content:space-between;',
    '}',
    '#gc-header button{',
    '  background:none;border:none;color:#fff;cursor:pointer;',
    '  font-size:18px;line-height:1;padding:0 2px;',
    '}',
    '#gc-messages{',
    '  flex:1;overflow-y:auto;padding:12px;',
    '  display:flex;flex-direction:column;gap:8px;',
    '  min-height:0;',
    '}',
    '.gc-msg{',
    '  max-width:85%;padding:8px 11px;border-radius:10px;',
    '  font-size:13px;line-height:1.45;word-break:break-word;white-space:pre-wrap;',
    '}',
    '.gc-msg.user{',
    '  align-self:flex-end;',
    '  background:#c0392b;color:#fff;border-bottom-right-radius:3px;',
    '}',
    '.gc-msg.bot{',
    '  align-self:flex-start;',
    '  background:#f1f1f1;color:#222;border-bottom-left-radius:3px;',
    '}',
    '.gc-msg.error{',
    '  align-self:flex-start;',
    '  background:#fdecea;color:#b71c1c;border:1px solid #f5c6cb;',
    '  border-bottom-left-radius:3px;',
    '}',
    '#gc-footer{',
    '  border-top:1px solid #eee;padding:8px;',
    '  display:flex;gap:6px;',
    '}',
    '#gc-input{',
    '  flex:1;border:1px solid #ddd;border-radius:8px;',
    '  padding:7px 10px;font-size:13px;resize:none;',
    '  font-family:inherit;outline:none;',
    '  max-height:100px;overflow-y:auto;',
    '}',
    '#gc-input:focus{border-color:#c0392b;}',
    '#gc-send{',
    '  background:#c0392b;color:#fff;border:none;border-radius:8px;',
    '  padding:7px 13px;cursor:pointer;font-size:13px;white-space:nowrap;',
    '}',
    '#gc-send:disabled{opacity:.5;cursor:default;}',
    '#gc-send:not(:disabled):hover{background:#a93226;}',
    /* Typing indicator animation */
    '@keyframes gc-bounce{',
    '  0%,80%,100%{transform:translateY(0);}',
    '  40%{transform:translateY(-6px);}',
    '}',
    /* Mobile responsive */
    '@media (max-width:400px){',
    '  #gc-panel{right:0;bottom:0;width:100vw;border-radius:12px 12px 0 0;max-height:70vh;}',
    '  #gc-toggle{right:16px;bottom:16px;}',
    '}'
  ].join('');
  document.head.appendChild(style);

  /* ── Build DOM ───────────────────────────────────────────────────── */
  /* Toggle button */
  var toggleBtn = document.createElement('button');
  toggleBtn.id = 'gc-toggle';
  toggleBtn.setAttribute('aria-label', 'Open AI assistant');
  toggleBtn.setAttribute('title', 'Open AI assistant');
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
  var closeBtn = document.createElement('button');
  closeBtn.setAttribute('aria-label', 'Close AI assistant');
  closeBtn.textContent = '✕';
  var clearBtn = document.createElement('button');
  clearBtn.setAttribute('aria-label', 'Clear chat history');
  clearBtn.setAttribute('title', 'Clear chat');
  clearBtn.textContent = '🗑';
  header.appendChild(headerTitle);
  /* Header right side: clear then close */
  var headerActions = document.createElement('span');
  headerActions.style.cssText = 'display:flex;gap:4px;align-items:center;';
  headerActions.appendChild(clearBtn);
  headerActions.appendChild(closeBtn);
  header.appendChild(headerActions);

  /* Message list */
  var messages = document.createElement('div');
  messages.id = 'gc-messages';
  messages.setAttribute('aria-live', 'polite');
  messages.setAttribute('aria-atomic', 'false');

  /* Footer / input area */
  var footer = document.createElement('div');
  footer.id = 'gc-footer';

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
  panel.appendChild(header);
  panel.appendChild(messages);
  panel.appendChild(footer);

  document.body.appendChild(toggleBtn);
  document.body.appendChild(panel);

  /* ── State ───────────────────────────────────────────────────────── */
  /* Gemini contents array: { role: 'user'|'model', parts: [{text}] } */
  var history = [];

  var GREETING = 'Hi! I\'m your hospital visit assistant. 🏥\n\nVisiting hours: 09:00-21:00 daily.\n\nAsk me anything about booking a visit, your pass, or ward rules.';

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

  /* ── Helpers ─────────────────────────────────────────────────────── */
  function addMessage(text, role) {
    /* role: 'user' | 'bot' | 'error' */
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
    /* Three bouncing dots */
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

  /* Auto-grow textarea height on input */
  input.addEventListener('input', function () {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 100) + 'px';
  });

  /* ── Gemini call ─────────────────────────────────────────────────── */
  function sendToGemini(userText) {
    /* Append user turn to history */
    history.push({ role: 'user', parts: [{ text: userText }] });

    /* Cap history to 20 entries (10 turns) */
    if (history.length > 20) {
      history = history.slice(2);
    }

    /* Build contents array: prepend system context as first user turn */
    var contents = [
      { role: 'user', parts: [{ text: SYSTEM_CONTEXT }] },
      { role: 'model', parts: [{ text: 'Understood. I am ready to help visitors.' }] }
    ].concat(history);

    var thinkingEl = addTypingIndicator();
    setInputBusy(true);

    var reqBody = JSON.stringify({ contents: contents });

    fetch(getGeminiEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: reqBody
    })
      .then(function (res) {
        if (!res.ok) {
          if ((res.status === 429 || res.status === 403) && rotateGeminiKey()) {
            // retry once with new key
            return fetch(getGeminiEndpoint(), { method: 'POST', headers: {'Content-Type':'application/json'}, body: reqBody })
              .then(function(r2) { if (!r2.ok) return r2.text().then(function(b){ throw new Error('API error ' + r2.status + ': ' + b.slice(0,120)); }); return r2.json(); });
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
        /* Remove the user turn we just added so it is not replayed on retry */
        history.pop();
        var msg = err && err.message ? err.message : 'Network error. Please check your connection.';
        addMessage('⚠ ' + msg, 'error');
      })
      .finally(function () {
        setInputBusy(false);
        input.focus();
      });
  }

  /* ── Event handlers ──────────────────────────────────────────────── */
  function openPanel() {
    /* Bug fix #1: check API key before allowing use */
    if (geminiKeysArePlaceholders()) {
      panel.hidden = false;
      toggleBtn.setAttribute('aria-expanded', 'true');
      if (messages.children.length === 0) {
        addMessage('⚠ Set at least one Gemini API key in js/config.js to use this feature.', 'error');
      }
      input.focus();
      return;
    }

    panel.hidden = false;
    toggleBtn.setAttribute('aria-expanded', 'true');
    if (messages.children.length === 0) {
      addMessage(GREETING, 'bot');
    }
    input.focus();
  }

  function closePanel() {
    panel.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.focus();
  }

  function clearChat() {
    history = [];
    messages.innerHTML = '';
    addMessage(GREETING, 'bot');
  }

  toggleBtn.addEventListener('click', function () {
    if (panel.hidden) {
      openPanel();
    } else {
      closePanel();
    }
  });

  closeBtn.addEventListener('click', closePanel);
  clearBtn.addEventListener('click', clearChat);

  function handleSend() {
    var text = input.value.trim();
    if (!text || input.disabled) {
      return;
    }
    addMessage(text, 'user');
    input.value = '';
    /* Reset textarea height after clearing */
    input.style.height = 'auto';
    sendToGemini(text);
  }

  sendBtn.addEventListener('click', handleSend);

  input.addEventListener('keydown', function (e) {
    /* Send on Enter; allow Shift+Enter for newline */
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  /* Close on Escape */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) {
      closePanel();
    }
  });
}());
