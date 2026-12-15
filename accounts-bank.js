/* Impact Grid - bank statement import and reconciliation, on the Accounts "Bank" page.
   All sums are done by the API (/api/bank/*, see lib/recon.js); this file only shows them. */
(function () {
  'use strict';
  var state = null, queue = [], openLine = null, asAt = '';
  /* state also carries the month list, see drawMonths() */

  function h(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function gbp(n) { n = Number(n) || 0; var s = '£' + Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return n < 0 ? '-' + s : s; }
  function dmy(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }
  function $(id) { return document.getElementById(id); }
  function api() { return (typeof API_BASE !== 'undefined' && API_BASE) || 'https://impactgrid-events-api.onrender.com'; }
  function say(type, msg) { if (typeof toast === 'function') toast(type, msg); else alert(msg); }

  async function token() {
    try { var r = await _sb.auth.getSession(); if (r.data && r.data.session) return r.data.session.access_token; } catch (e) {}
    return typeof _accessToken !== 'undefined' ? _accessToken : '';
  }
  async function request(path, method, body) {
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 120000);
    try {
      var res = await fetch(api() + path, { method: method || 'GET', signal: ctl.signal,
        headers: Object.assign({ Authorization: 'Bearer ' + (await token()) }, body ? { 'Content-Type': 'application/json' } : {}),
        body: body ? JSON.stringify(body) : undefined });
      if (!res.ok) {
        var err = await res.json().catch(function () { return {}; });
        throw new Error(res.status === 401 || res.status === 403 ? 'Not authorised: please log in again.' : (err.error || 'Request failed (' + res.status + ')'));
      }
      return (res.headers.get('content-type') || '').indexOf('pdf') > -1 ? res.blob() : res.json();
    } catch (e) {
      throw e.name === 'AbortError' ? new Error('Timed out. The server may have been asleep, so try again.') : e;
    } finally { clearTimeout(timer); }
  }

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '.bk-bar{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap}.bk-bar input,.bk-bar select{width:auto}' +
      '.bk-note{font-size:12px;color:var(--text3);line-height:1.55;margin-top:8px}' +
      '.bk-act{display:flex;gap:6px;flex-wrap:wrap;align-items:center}' +
      '.bk-sub td{background:var(--bg2)}.bk-sub .bk-bar{margin-bottom:10px}.bk-sub select,.bk-sub input{max-width:100%;min-width:190px}';
    document.head.appendChild(s);
  }

  function card(title, body, flush) {
    return '<div class="card"><div class="card-head"><h2>' + title + '</h2></div><div class="card-body"' + (flush ? ' style="padding:0;overflow:auto;"' : '') + '>' + body + '</div></div>';
  }

  function mount() {
    var page = $('page-bank');
    if (!page || $('bkRoot')) return false;
    var root = document.createElement('div');
    root.id = 'bkRoot';
    root.innerHTML =
      card('Import bank statement',
        '<div class="bk-bar"><input type="file" id="bkFile" accept=".pdf,.csv,application/pdf,text/csv" multiple aria-label="Bank statement files"/>' +
        '<button class="btn btn-gold" id="bkImport" disabled>Import</button></div>' +
        '<div class="bk-note" id="bkPreview">Choose your bank statement (PDF or CSV). You can pick several months at once. Each file is checked against its own totals before anything is saved, and importing the same lines twice is safe: repeats are skipped.</div>') +
      card('Months', '<div id="bkMonths" class="bk-note">Loading…</div>') +
      card('Opening position',
        '<div class="bk-bar"><div><label class="field-label" for="bkStart">Bank start date</label><input type="date" id="bkStart"/></div>' +
        '<div><label class="field-label" for="bkOpening">Balance before that day (£)</label><input type="number" step="0.01" id="bkOpening"/></div>' +
        '<button class="btn btn-ghost" id="bkSaveStart">Save</button></div>' +
        '<div class="bk-note">Filled in from your first import. For a new account it should be 0.</div>') +
      card('Reconciliation statement',
        '<div class="bk-bar" style="margin-bottom:12px;"><div><label class="field-label" for="bkAsAt">As at</label><input type="date" id="bkAsAt"/></div>' +
        '<button class="btn btn-ghost" id="bkPdf">Download PDF</button></div><div id="bkStatement" style="max-width:820px;">Loading…</div>') +
      '<div id="bkReviewWrap" style="display:none;">' + card('Review and record', '<div id="bkReview"></div>') + '</div>' +
      card('Bank lines <button class="btn btn-gold btn-sm" id="bkAuto" style="margin-left:10px;">Match the obvious ones</button> <button class="btn btn-ghost btn-sm" id="bkReviewBtn">Record the rest…</button>',
        '<table class="tbl"><thead><tr><th>Date</th><th>Bank says</th><th style="text-align:right;">Amount</th><th>Matched to</th><th></th></tr></thead><tbody id="bkLines"></tbody></table>', true) +
      card('In your books but not yet in the bank',
        '<table class="tbl"><thead><tr><th>Date</th><th>Record</th><th style="text-align:right;">Amount</th><th></th></tr></thead><tbody id="bkOpen"></tbody></table>', true);
    var intro = page.querySelector('.dijo-bar');
    page.insertBefore(root, intro ? intro.nextSibling : null);
    var msg = $('dijoBankMsg');
    if (msg) msg.textContent = 'Import your bank statement, then match each line to an invoice, income or expense. The statement below shows whether your books agree with the bank.';

    $('bkFile').addEventListener('change', chooseFile);
    $('bkImport').addEventListener('click', importFile);
    $('bkSaveStart').addEventListener('click', function () { act('/api/bank/settings', { startDate: $('bkStart').value, openingBalance: $('bkOpening').value }, 'Saved', this); });
    $('bkAsAt').addEventListener('change', function () { asAt = this.value; load(); });
    $('bkPdf').addEventListener('click', downloadPdf);
    $('bkAuto').addEventListener('click', autoMatch);
    $('bkReviewBtn').addEventListener('click', openReview);
    $('bkReview').addEventListener('click', reviewClick);
    $('bkReview').addEventListener('change', reviewCount);
    $('bkLines').addEventListener('click', onClick);
    $('bkMonths').addEventListener('click', onClick);
    $('bkOpen').addEventListener('click', onClick);
    return true;
  }

  async function load() {
    try {
      state = await request('/api/bank/state' + (asAt ? '?asAt=' + asAt : ''));
      draw();
    } catch (e) {
      $('bkStatement').textContent = 'Could not load: ' + e.message;
    }
  }

  function draw() {
    $('bkAsAt').value = state.asAt;
    $('bkStart').value = state.settings.start_date || '';
    $('bkOpening').value = state.settings.start_date ? Number(state.settings.opening_balance).toFixed(2) : '';
    drawMonths();
    $('bkStatement').innerHTML = state.statementHtml;       /* built and escaped by the API */
    $('bkLines').innerHTML = state.lines.length ? state.lines.map(lineRow).join('')
      : '<tr><td colspan="5" style="text-align:center;color:var(--text3);padding:24px;">No bank lines yet. Import a statement above.</td></tr>';
    var open = state.open.map(function (e) {
      return '<tr><td>' + dmy(e.date) + '</td><td>' + h(e.label) + '</td><td style="text-align:right;">' + (e.moneyIn ? '' : '-') + gbp(e.amount) + '</td>' +
        '<td><button class="btn btn-ghost btn-sm" data-do="off" data-kind="' + e.kind + '" data-ref="' + h(e.id) + '">Paid outside this account</button></td></tr>';
    }).concat(state.offbank.map(function (e) {
      return '<tr style="opacity:.65;"><td>' + dmy(e.date) + '</td><td>' + h(e.label) + ' <span class="pill pill-gold">Outside this account</span></td><td style="text-align:right;">' + gbp(e.amount) + '</td>' +
        '<td><button class="btn btn-ghost btn-sm" data-do="on" data-kind="' + e.kind + '" data-ref="' + h(e.id) + '">Undo</button></td></tr>';
    }));
    $('bkOpen').innerHTML = open.join('') || '<tr><td colspan="4" style="text-align:center;color:var(--text3);padding:24px;">Everything recorded has been matched.</td></tr>';
  }

  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var TONE = { done: 'green', todo: 'gold', nofile: 'gold', check: 'red', missing: 'red', current: 'blue' };

  function drawMonths() {
    var box = $('bkMonths'), m = state.months;
    if (!m || !m.started) { box.textContent = 'Import your first statement and the months will be listed here.'; return; }
    var sum = m.summary, note = state.statementsReady === false
      ? '<div style="color:var(--red);margin-bottom:8px;">Statement copies are not being saved yet. Run docs/bank-months.sql in the Supabase SQL editor.</div>' : '';
    box.innerHTML = note + '<div style="margin-bottom:10px;"><b>' + sum.done + ' of ' + sum.total + ' finished month(s) reconciled.</b> ' +
      (sum.allDone ? 'Your bank and your books agree for every month so far.' : 'Profit and tax figures are only fully reliable for months marked Reconciled.') + '</div>' +
      '<table class="tbl"><thead><tr><th>Month</th><th>Status</th><th>Bank lines</th><th>Not matched</th><th>Statement</th></tr></thead><tbody>' +
      m.months.slice().reverse().map(function (x) {
        var files = x.statements.map(function (f) { return '<button class="btn btn-ghost btn-sm" data-do="file" data-id="' + f.id + '">' + h((f.filename || 'statement').slice(0, 28)) + '</button>'; }).join(' ');
        return '<tr><td><b>' + MONTHS[x.month - 1] + ' ' + x.year + '</b></td><td><span class="pill pill-' + TONE[x.status] + '">' + h(x.text) + '</span>' +
          (x.status === 'check' ? '<div class="bk-note">Difference ' + gbp(x.difference) + '</div>' : '') + '</td><td>' + x.lines + '</td>' +
          '<td>' + (x.unmatched ? gbp(x.unmatchedAmount) + ' (' + x.unmatched + ')' : '–') + '</td><td>' + (files || '<span style="color:var(--text3);">none saved</span>') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  function btn(label, action, id, extra, gold) {
    return '<button class="btn ' + (gold ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-do="' + action + '" data-line="' + id + '"' + (extra || '') + '>' + label + '</button>';
  }

  function lineRow(l) {
    var matched = l.matches.map(function (m) { return h(m.label) + ' (' + gbp(m.amount) + ')'; }).join('<br>');
    var actions = '';
    if (l.category) { matched = '<span class="pill pill-blue">' + h(state.categories[l.category] || l.category) + '</span>'; actions = btn('Clear', 'clear', l.id); }
    else {
      if (l.left > 0) {
        var s = l.suggestions[0];
        if (s) actions += btn('Match ' + h(s.label.slice(0, 34)), 'suggest', l.id, '', true);
        actions += btn(openLine === l.id ? 'Close' : 'Sort out', 'open', l.id);
        matched += (matched ? '<br>' : '') + '<span class="pill pill-gold">' + gbp(l.left) + ' not matched</span>';
      }
      if (l.matches.length) actions += btn('Unmatch', 'unmatch', l.id);
    }
    if (!l.matches.length) actions += btn('Delete', 'delete', l.id);
    var row = '<tr><td style="white-space:nowrap;">' + dmy(l.date) + '</td><td>' + h(l.description) + '</td>' +
      '<td style="text-align:right;font-weight:700;white-space:nowrap;color:var(--' + (l.amount > 0 ? 'green' : 'red') + ');">' + gbp(l.amount) + '</td>' +
      '<td>' + matched + '</td><td><div class="bk-act">' + actions + '</div></td></tr>';
    return openLine === l.id && l.left > 0 && !l.category ? row + panel(l) : row;
  }

  function options(sel, selected) {
    var el = $(sel);
    return el ? Array.prototype.map.call(el.options, function (o) { return '<option value="' + h(o.value) + '"' + (o.value === selected ? ' selected' : '') + '>' + h(o.text) + '</option>'; }).join('') : '';
  }

  function panel(l) {
    var moneyIn = l.amount > 0;
    var records = state.open.filter(function (e) { return e.moneyIn === moneyIn; }).map(function (e) {
      return '<option value="' + e.kind + '|' + h(e.id) + '">' + dmy(e.date) + ' ' + h(e.label.slice(0, 60)) + ' · ' + gbp(e.amount) + '</option>';
    }).join('');
    var g = l.guess || {};
    var types = Object.keys(state.categories).map(function (k) { return '<option value="' + k + '"' + (g.action === 'classify' && g.type === k ? ' selected' : '') + '>' + h(state.categories[k]) + '</option>'; }).join('');
    return '<tr class="bk-sub"><td colspan="5">' +
      (records ? '<div class="bk-bar"><div><label class="field-label" for="bkRec">Match to a record</label><select id="bkRec">' + records + '</select></div>' + btn('Match', 'manual', l.id, '', true) + '</div>' : '') +
      (l.matches.length ? '' :
        '<div class="bk-bar"><div><label class="field-label" for="bkCat">Not recorded yet? Add it as ' + (moneyIn ? 'income' : 'an expense') + (g.action === 'record' ? ' <span style="font-weight:400;text-transform:none;">(suggested: ' + h(g.category) + ')</span>' : '') + '</label><select id="bkCat">' + options(moneyIn ? 'inc-cat' : 'exp-cat', g.action === 'record' ? g.category : '') + '</select></div>' +
        '<div><label class="field-label" for="bkDesc">Description</label><input id="bkDesc" value="' + h(l.description) + '"/></div>' + btn('Add and match', 'record', l.id) + '</div>' +
        '<div class="bk-bar"><div><label class="field-label" for="bkType">Not income or an expense</label><select id="bkType">' + types + '</select></div>' + btn('Mark it', 'classify', l.id) + '</div>') +
      '</td></tr>';
  }

  async function act(path, body, done, button, method) {
    if (button) button.disabled = true;
    try {
      await request(path, method || 'POST', body);
      if (done) say('success', done);
      openLine = null;
      await load();
      return true;
    } catch (e) { say('error', e.message); return false; }
    finally { if (button) button.disabled = false; }
  }

  /* a bank line turned into an expense or income changes the rest of the page too */
  async function refreshBooks() {
    await Promise.all([loadExpenses(), loadBankCharges(), loadIncome()]);
    [renderStats, renderRecent, renderCashbook, renderIncome, renderExpenses, renderBankCharges].forEach(function (f) { f(); });
  }

  async function onClick(ev) {
    var b = ev.target.closest('button[data-do]'); if (!b) return;
    var what = b.getAttribute('data-do'), id = Number(b.getAttribute('data-line'));
    var line = state.lines.filter(function (l) { return l.id === id; })[0];
    if (what === 'file') { request('/api/bank/statements/' + b.getAttribute('data-id') + '/file').then(function (r) { window.open(r.url, '_blank', 'noopener'); }).catch(function (e) { say('error', e.message); }); return; }
    if (what === 'off' || what === 'on') act('/api/bank/offbank', { kind: b.getAttribute('data-kind'), refId: b.getAttribute('data-ref'), off: what === 'off' }, 'Saved', b);
    else if (what === 'open') { openLine = openLine === id ? null : id; draw(); }
    else if (what === 'suggest') { var s = line.suggestions[0]; act('/api/bank/match', { lineId: id, items: [{ kind: s.kind, refId: s.id }] }, 'Matched', b); }
    else if (what === 'manual') { var v = $('bkRec').value.split('|'); act('/api/bank/match', { lineId: id, items: [{ kind: v[0], refId: v.slice(1).join('|') }] }, 'Matched', b); }
    else if (what === 'unmatch') act('/api/bank/unmatch', { lineId: id }, 'Unmatched', b);
    else if (what === 'clear') act('/api/bank/classify', { lineId: id, category: null }, 'Cleared', b);
    else if (what === 'classify') act('/api/bank/classify', { lineId: id, category: $('bkType').value }, 'Saved', b);
    else if (what === 'record') { if (await act('/api/bank/record', { lineId: id, category: $('bkCat').value, description: $('bkDesc').value }, 'Added and matched', b)) refreshBooks(); }
    else if (what === 'delete') { if (confirm('Delete this bank line? You can import it again.')) act('/api/bank/lines/' + id, null, 'Deleted', b, 'DELETE'); }
  }

  async function autoMatch() {
    var b = $('bkAuto'); b.disabled = true;
    try { var r = await request('/api/bank/auto-match', 'POST', {}); say('success', r.matched ? r.matched + ' line(s) matched' : 'Nothing certain enough to match'); await load(); }
    catch (e) { say('error', e.message); }
    finally { b.disabled = false; }
  }

  /* ── review and record: every unrecorded line gets a suggestion, nothing is saved until you press Record ── */
  function todoLines() {
    return state.lines.filter(function (l) { return !l.category && l.left > 0 && !l.matches.length; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
  }
  function openReview() {
    var rows = todoLines(), wrap = $('bkReviewWrap');
    if (!rows.length) { say('success', 'Every bank line is already matched or marked.'); return; }
    var exp = options('exp-cat', ''), inc = options('inc-cat', '');
    var types = Object.keys(state.categories).map(function (k) { return '<option value="cls|' + k + '">' + h(state.categories[k]) + '</option>'; }).join('');
    function withValue(html) { return html.replace(/value="([^"]*)"/g, 'value="rec|$1"'); }
    $('bkReview').innerHTML =
      '<div class="bk-note" style="margin:0 0 10px;">Each line below becomes an expense or income in your books, so Profit &amp; Loss, the Cash Book and tax figures all update. Check the suggestions, change any that are wrong, and choose <b>Leave for now</b> for anything you are unsure about. Lines marked <span class="pill pill-gold">check</span> are guesses.</div>' +
      '<table class="tbl"><thead><tr><th>Date</th><th>Bank says</th><th style="text-align:right;">Amount</th><th>What is it?</th></tr></thead><tbody>' +
      rows.map(function (l) {
        var g = l.guess || {}, want = g.action === 'classify' ? 'cls|' + g.type : g.action === 'record' ? 'rec|' + g.category : 'skip';
        var list = (l.amount > 0 ? inc : exp);
        var sel = '<select data-rv="' + l.id + '"><optgroup label="' + (l.amount > 0 ? 'Add as income' : 'Add as an expense') + '">' + withValue(list) + '</optgroup>' +
          '<optgroup label="Not income or an expense">' + types + '</optgroup><option value="skip">Leave for now</option></select>';
        sel = sel.replace('value="' + h(want) + '"', 'value="' + h(want) + '" selected');
        return '<tr><td style="white-space:nowrap;">' + dmy(l.date) + '</td><td>' + h(l.description) + '</td>' +
          '<td style="text-align:right;font-weight:700;white-space:nowrap;color:var(--' + (l.amount > 0 ? 'green' : 'red') + ');">' + gbp(l.left * (l.amount > 0 ? 1 : -1)) + '</td>' +
          '<td>' + sel + (g.sure === false ? ' <span class="pill pill-gold">check</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<div class="bk-bar" style="margin-top:12px;"><button class="btn btn-gold" data-rv-do="go" id="bkRvGo">Record</button><button class="btn btn-ghost" data-rv-do="cancel">Cancel</button><span class="bk-note" id="bkRvCount" style="margin:0;"></span></div>';
    wrap.style.display = ''; reviewCount(); wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function reviewItems() {
    return Array.prototype.map.call($('bkReview').querySelectorAll('select[data-rv]'), function (el) {
      var v = el.value.split('|'), id = Number(el.getAttribute('data-rv'));
      return v[0] === 'rec' ? { lineId: id, action: 'record', category: v.slice(1).join('|') } : v[0] === 'cls' ? { lineId: id, action: 'classify', type: v[1] } : { lineId: id, action: 'skip' };
    });
  }
  function reviewCount() {
    var items = reviewItems(), n = items.filter(function (i) { return i.action !== 'skip'; }).length, go = $('bkRvGo');
    if (!go) return;
    go.textContent = 'Record ' + n + ' line' + (n === 1 ? '' : 's'); go.disabled = !n;
    $('bkRvCount').textContent = items.length - n ? (items.length - n) + ' left for now.' : '';
  }
  async function reviewClick(ev) {
    var b = ev.target.closest('button[data-rv-do]'); if (!b) return;
    if (b.getAttribute('data-rv-do') === 'cancel') { $('bkReviewWrap').style.display = 'none'; return; }
    b.disabled = true;
    try {
      var r = await request('/api/bank/record-all', 'POST', { items: reviewItems() });
      var msg = r.recorded + ' recorded in your books' + (r.classified ? ', ' + r.classified + ' marked as not income or expense' : '') + (r.failed.length ? '. ' + r.failed.length + ' could not be saved: ' + r.failed[0].error : '.');
      say(r.failed.length ? 'error' : 'success', msg);
      $('bkReviewWrap').style.display = 'none'; openLine = null;
      await load(); if (r.recorded) refreshBooks();
    } catch (e) { say('error', e.message); b.disabled = false; }
  }

  function toBase64(buf) {
    var bytes = new Uint8Array(buf), bin = '', step = 0x8000;
    for (var i = 0; i < bytes.length; i += step) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    return btoa(bin);
  }

  /* what each chosen file will send, with the result of the server's check */
  async function chooseFile() {
    var files = Array.prototype.slice.call(this.files || []), note = $('bkPreview');
    queue = []; $('bkImport').disabled = true;
    if (!files.length) return;
    note.textContent = 'Checking ' + (files.length > 1 ? files.length + ' files' : 'the file') + '…';
    var out = [];
    for (var k = 0; k < files.length; k++) {
      var f = files[k], isPdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf';
      var head = '<b>' + h(f.name) + '</b>: ';
      if (f.size > (isPdf ? 2000000 : 900000)) { out.push(head + 'too big. Export a shorter date range.'); continue; }
      try {
        var body = isPdf ? { pdf: toBase64(await f.arrayBuffer()), filename: f.name } : { csv: await f.text(), filename: f.name };
        var p = await request('/api/bank/import', 'POST', Object.assign({ preview: true }, body));
        var bad = p.problems && p.problems.length;
        if (!bad && p.added) queue.push({ name: f.name, body: body, from: p.from });
        out.push(head + (bad ? '<span style="color:var(--red);">cannot be imported. ' + p.problems.map(h).join(' ') + '</span>'
          : '<b>' + p.added + ' new line(s)</b> from ' + dmy(p.from) + ' to ' + dmy(p.to) + (p.duplicates ? ', ' + p.duplicates + ' already imported' : '') +
            (p.skipped.length ? ', ' + p.skipped.length + ' row(s) skipped' : '') + '.' + (isPdf ? ' Totals agree with the statement.' : '') +
            (p.warnings.length ? '<br>' + p.warnings.map(h).join('<br>') : '') +
            (files.length === 1 && p.sample.length ? '<br><br>Check money in shows as + and money out as -:<br>' + p.sample.map(function (l) { return dmy(l.date) + ' &nbsp;' + h(l.description.slice(0, 60)) + ' &nbsp;<b>' + (l.amount > 0 ? '+' : '') + gbp(l.amount) + '</b>'; }).join('<br>') : '')));
      } catch (e) { out.push(head + h(e.message)); }
    }
    note.innerHTML = out.join('<br><br>');
    $('bkImport').disabled = !queue.length;
  }

  /* oldest month first, so the opening balance is taken from the earliest statement */
  async function importFile() {
    var b = $('bkImport'); b.disabled = true;
    var todo = queue.slice().sort(function (x, y) { return x.from.localeCompare(y.from); }), done = 0, notes = [];
    try {
      for (var i = 0; i < todo.length; i++) {
        var r = await request('/api/bank/import', 'POST', todo[i].body);
        done += r.added; (r.warnings || []).forEach(function (w) { notes.push(w); });
      }
      $('bkFile').value = ''; queue = []; asAt = '';
      $('bkPreview').textContent = done + ' line(s) imported.' + (notes.length ? ' ' + notes.join(' ') : '');
      say('success', done + ' line(s) imported');
      await load();
    } catch (e) { say('error', e.message); $('bkPreview').textContent = e.message; b.disabled = false; }
  }

  async function downloadPdf() {
    var b = $('bkPdf'); b.disabled = true; b.textContent = 'Working…';
    try {
      var blob = await request('/api/bank/pdf?asAt=' + state.asAt);
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Bank-reconciliation-' + state.asAt + '.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    } catch (e) { say('error', e.message); }
    finally { b.disabled = false; b.textContent = 'Download PDF'; }
  }

  /* used by the Profit & Loss page: is this month reconciled? Never throws. */
  var noteCache = {};
  window.igBankMonth = async function (year, month) {
    var k = year + '-' + month, hit = noteCache[k];
    if (hit && Date.now() - hit.t < 20000) return hit.v;
    var v = null;
    try { v = (await request('/api/bank/months?year=' + year + '&month=' + month)).note; } catch (e) {}
    noteCache[k] = { t: Date.now(), v: v };
    return v;
  };

  function init() {
    css();
    if (!mount()) return;
    var loaded = false;
    /* load the first time the Bank page is opened */
    document.querySelectorAll('.sb-item').forEach(function (el) {
      if ((el.getAttribute('onclick') || '').indexOf("'bank'") > -1) el.addEventListener('click', function () { if (!loaded || !openLine) { loaded = true; load(); } });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
