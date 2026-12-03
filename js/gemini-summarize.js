/* Gemini AI visit summarizer for the Patient Portal */
/* Injects a "✨ Summarize my visitors" button above the table section */

(function () {
  'use strict';

  /* ── Helpers ─────────────────────────────────────────────────────── */

  /* Read the currently selected patient ID.
     Primary source: the patient-picker dropdown (set by patient.js).
     Fallback: read the rendered patient-view-id text node after a tick. */
  function getSignedInPatientId() {
    /* patient.js uses a <select id="patient-picker"> for the active patient */
    var picker = document.getElementById('patient-picker');
    if (picker && picker.value) {
      return picker.value;
    }
    /* Fallback: read from DOM after a tick (mirrors the task-specified pattern) */
    try {
      var raw = localStorage.getItem('carepass_patient_token');
      if (raw) {
        var p = JSON.parse(raw);
        return p.patientId || p.id || '';
      }
    } catch (e) { /* ignore */ }
    var el = document.getElementById('patient-view-id');
    return el ? el.textContent.trim().replace(/^-$/, '') : '';
  }

  /* Convert **bold** markers to <strong> and newlines to <br> */
  function formatSummaryHtml(text) {
    var escaped = String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    return escaped
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }

  /* ── Wait for the table section to exist ────────────────────────── */
  /* patient.js renders synchronously on load, so the table section is
     already in the DOM when this script runs. Find it and inject.    */
  var tableSection = document.querySelector('#main .table-section');
  if (!tableSection) {
    return; /* patient portal not found; nothing to do */
  }

  /* ── Build button and output div ────────────────────────────────── */
  var btn = document.createElement('button');
  btn.id = 'btn-gemini-summarize';
  btn.className = 'btn ghost';
  btn.style.cssText = 'margin-bottom:12px;display:inline-flex;align-items:center;gap:6px;';
  btn.innerHTML = '&#10024; Summarize my visitors';

  var outputDiv = document.createElement('div');
  outputDiv.id = 'gemini-summary-output';
  outputDiv.style.cssText = [
    'display:none;',
    'margin-bottom:16px;',
    'background:#fff;',
    'border-radius:8px;',
    'padding:14px 16px;',
    'box-shadow:0 2px 8px rgba(0,0,0,.10);',
    'font-size:14px;',
    'line-height:1.55;',
    'color:#222;',
    'white-space:pre-wrap;'
  ].join('');

  tableSection.parentNode.insertBefore(btn, tableSection);
  tableSection.parentNode.insertBefore(outputDiv, tableSection);

  /* ── Show result in the output div ─────────────────────────────── */
  function showOutput(text, isError) {
    outputDiv.style.display = 'block';
    if (isError) {
      outputDiv.style.background = '#fdecea';
      outputDiv.style.color = '#b71c1c';
      outputDiv.style.border = '1px solid #f5c6cb';
      outputDiv.textContent = text; /* textContent for errors to avoid XSS */
    } else {
      outputDiv.style.background = '#fff';
      outputDiv.style.color = '#222';
      outputDiv.style.border = 'none';
      outputDiv.innerHTML = formatSummaryHtml(text);

      /* Append copy button after a successful summary */
      var copyBtn = document.createElement('button');
      copyBtn.className = 'btn ghost';
      copyBtn.style.cssText = 'margin-top:10px;font-size:12px;';
      copyBtn.textContent = '📋 Copy';
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(text).then(function () {
            copyBtn.textContent = '✅ Copied!';
            setTimeout(function () {
              copyBtn.textContent = '📋 Copy';
            }, 1500);
          });
        }
      });
      outputDiv.appendChild(document.createElement('br'));
      outputDiv.appendChild(copyBtn);
    }
  }

  /* ── Reset output (called on patient switch or sign-out) ─────────── */
  function resetOutput() {
    outputDiv.style.display = 'none';
    outputDiv.innerHTML = '';
  }

  /* ── Build Gemini prompt from DOM + data ────────────────────────── */
  function buildPrompt(patientId) {
    var patientName = (document.getElementById('patient-view-name') || {}).textContent || 'Unknown';
    var ward = (document.getElementById('patient-view-ward') || {}).textContent || '';
    var room = (document.getElementById('patient-view-room') || {}).textContent || '';

    /* Get visits for this patient, mask mobile numbers */
    var data = loadData();
    var visits = [];
    for (var i = 0; i < data.visits.length; i++) {
      var v = data.visits[i];
      if (v.patientId !== patientId) {
        continue;
      }
      visits.push({
        id: v.id,
        visitorName: v.visitorName,
        mobile: maskMobile(v.mobile),
        date: v.date,
        slot: v.slot,
        status: v.status,
        entryTime: v.entryTime || null,
        exitTime: v.exitTime || null
      });
    }

    /* Counts */
    var inside = 0, upcoming = 0, past = 0;
    for (var j = 0; j < visits.length; j++) {
      var s = visits[j].status;
      if (s === 'ACTIVE') { inside++; }
      else if (s === 'PENDING' || s === 'APPROVED') { upcoming++; }
      else { past++; }
    }

    return [
      'You are a helpful assistant for City General Hospital.',
      'Summarize the following visitor information for patient ' + patientName +
        ' (Ward: ' + ward + ', Room: ' + room + ') in friendly, plain language.',
      'Include counts (inside now: ' + inside + ', upcoming: ' + upcoming + ', past: ' + past + ')' +
        ' and list upcoming visitor names.',
      'Mobile numbers are masked for privacy.',
      'Keep the summary concise (3-5 sentences).',
      '',
      'Visitor data (JSON):',
      JSON.stringify(visits, null, 2)
    ].join('\n');
  }

  /* ── Call Gemini ────────────────────────────────────────────────── */
  btn.addEventListener('click', function () {
    var patientId = getSignedInPatientId();
    if (!patientId) {
      showOutput('⚠ Could not read patient ID. Please sign in again.', true);
      return;
    }

    btn.disabled = true;
    outputDiv.style.display = 'block';
    outputDiv.style.background = '#fff';
    outputDiv.style.color = '#666';
    outputDiv.style.border = 'none';
    outputDiv.textContent = 'Generating summary…';

    var endpoint = getGeminiEndpoint();
    if (!endpoint) {
      showOutput('⚠ No API key set. Open the visitor chat widget and add your Gemini API key first.', true);
      btn.disabled = false;
      return;
    }

    var prompt = buildPrompt(patientId);

    var reqBody = JSON.stringify({
      contents: [
        { role: 'user', parts: [{ text: prompt }] }
      ]
    });

    fetch(endpoint, {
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
        var summary = '';
        try {
          summary = data.candidates[0].content.parts[0].text;
        } catch (e) {
          throw new Error('Unexpected response format from Gemini.');
        }
        showOutput(summary, false);
      })
      .catch(function (err) {
        var msg = err && err.message ? err.message : 'Network error. Please check your connection.';
        showOutput('⚠ ' + msg, true);
      })
      .finally(function () {
        btn.disabled = false;
      });
  });

  /* ── MutationObserver: watch #visitor-rows for DOM changes ───────── */
  /* When patient.js re-renders the table (picker change or storage event),
     visitor-rows is mutated. We use that signal to reset stale output.  */
  var visitorRows = document.getElementById('visitor-rows');
  if (visitorRows) {
    var observer = new MutationObserver(function () {
      /* Reset output when the visible patient changes */
      resetOutput();
    });
    observer.observe(visitorRows, { childList: true });
  }

  /* Also reset on picker change (fires before the observer, provides
     instant feedback and works even if observer fires first)           */
  var picker = document.getElementById('patient-picker');
  if (picker) {
    picker.addEventListener('change', function () {
      resetOutput();
    });
  }
}());
