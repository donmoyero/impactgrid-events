/* Impact Grid - Accounts "Cash Book" page: the monthly Cash Book (receipts left, payments right, bank ticks, balance
   carried down) followed by the Bank Reconciliation Statement, plus a Statement of Account for each client.
   Nothing is calculated here. Everything comes from the API (/api/bank/cashbook, /api/bank/soa), which rebuilds it from
   your invoices, income, expenses and bank matches every time, so it is always up to date. */
(function () {
  'use strict';
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  function $(id) { return document.getElementById(id); }
  function h(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function api() { return (typeof API_BASE !== 'undefined' && API_BASE) || 'https://impactgrid-events-api.onrender.com'; }
  function say(type, msg) { if (typeof toast === 'function') toast(type, msg); else alert(msg); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  async function token() {
    try { var r = await _sb.auth.getSession(); if (r.data && r.data.session) return r.data.session.access_token; } catch (e) {}
    return typeof _accessToken !== 'undefined' ? _accessToken : '';
  }
  async function call(path) {
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 120000);
    try {
      var res = await fetch(api() + path, { signal: ctl.signal, headers: { Authorization: 'Bearer ' + (await token()) } });
      if (!res.ok) {
        var err = await res.json().catch(function () { return {}; });
        throw new Error(res.status === 401 || res.status === 403 ? 'Not authorised: please log in again.' : (err.error || 'Request failed (' + res.status + ')'));
      }
      return (res.headers.get('content-type') || '').indexOf('pdf') > -1 ? res.blob() : res.json();
    } catch (e) { throw e.name === 'AbortError' ? new Error('Timed out. The server may have been asleep, so try again.') : e; }
    finally { clearTimeout(timer); }
  }
  function save(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  }

  function css() {
    var s = document.createElement('style');
    s.textContent = '.cb-bar{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:14px}.cb-bar label{display:block;font-family:var(--fm);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);margin-bottom:4px}' +
      '.cb-bar select,.cb-bar input{width:auto;min-width:130px}.cb-note{font-size:12px;color:var(--text3);line-height:1.55;margin:0 0 14px}.cb-doc{max-width:900px;margin-bottom:26px;overflow:auto}.cb-empty{color:var(--text3);padding:20px}';
    document.head.appendChild(s);
  }

  function mountPage() {
    var main = document.querySelector('.main');
    if (!main || $('page-cashpack')) return;
    var now = new Date(), y = now.getFullYear(), m = now.getMonth() + 1;
    var mOpts = MONTHS.map(function (n, i) { return '<option value="' + (i + 1) + '"' + (i + 1 === m ? ' selected' : '') + '>' + n + '</option>'; }).join('');
    var yOpts = ''; for (var k = y; k >= y - 4; k--) yOpts += '<option value="' + k + '"' + (k === y ? ' selected' : '') + '>' + k + '</option>';
    var from = new Date(y, m - 3, 1);
    var p = document.createElement('div'); p.className = 'page'; p.id = 'page-cashpack';
    p.innerHTML =
      '<h2 style="font-size:18px;margin-bottom:6px;">Cash Book</h2>' +
      '<p class="cb-note">Your cash book for the month, followed by the bank reconciliation statement. It is rebuilt from your invoices, income, expenses and bank matches every time you open it, so anything you record or match on the Bank page appears here straight away.</p>' +
      '<div class="cb-bar"><div><label for="cbMonth">Month</label><select id="cbMonth">' + mOpts + '</select></div><div><label for="cbYear">Year</label><select id="cbYear">' + yOpts + '</select></div>' +
      '<button class="btn btn-gold" id="cbPdf">Download PDF (cash book and reconciliation)</button></div>' +
      '<div class="cb-doc" id="cbDoc"><div class="cb-empty">Loading…</div></div>' +
      '<h2 style="font-size:18px;margin:10px 0 6px;">Statement of Account</h2>' +
      '<p class="cb-note">What a client has been invoiced, what they have paid and what is still owed. Payments are the bank lines matched to their invoices.</p>' +
      '<div class="cb-bar"><div><label for="soClient">Client</label><select id="soClient"><option value="">Loading…</option></select></div>' +
      '<div><label for="soFrom">From</label><input type="date" id="soFrom" value="' + iso(from) + '"/></div><div><label for="soTo">To</label><input type="date" id="soTo" value="' + iso(now) + '"/></div>' +
      '<button class="btn btn-ghost" id="soShow">Show</button><button class="btn btn-gold" id="soPdf">Download PDF</button></div>' +
      '<div class="cb-doc" id="soDoc"></div>';
    main.appendChild(p);
    ['cbMonth', 'cbYear'].forEach(function (id) { $(id).addEventListener('change', loadBook); });
    $('cbPdf').addEventListener('click', function () { pdf('cbPdf', '/api/bank/cashbook/pdf?year=' + $('cbYear').value + '&month=' + $('cbMonth').value, 'Cashbook-' + $('cbYear').value + '-' + String($('cbMonth').value).padStart(2, '0') + '.pdf'); });
    $('soShow').addEventListener('click', loadStatement);
    $('soPdf').addEventListener('click', function () { pdf('soPdf', soaQuery('/api/bank/soa/pdf'), 'Statement-' + $('soClient').value.replace(/[^\w-]+/g, '_') + '.pdf'); });
  }

  function mountNav() {
    if ($('sbCashpack')) return;
    var bank = null;
    document.querySelectorAll('.sb-item').forEach(function (el) { if ((el.getAttribute('onclick') || '').indexOf("'bank'") > -1) bank = el; });
    if (!bank) return;
    var it = document.createElement('div'); it.className = 'sb-item'; it.id = 'sbCashpack';
    it.innerHTML = '<span class="sb-ico"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H5.5A1.5 1.5 0 0 1 4 18.5v-14Z"/><path d="M12 3v17"/></svg></span>Cash Book';
    it.addEventListener('click', function () { showPage('cashpack', it); loadBook(); loadClients(); });
    bank.parentNode.insertBefore(it, bank.nextSibling);
  }

  var seq = 0;
  async function loadBook() {
    var box = $('cbDoc'), n = ++seq;
    box.innerHTML = '<div class="cb-empty">Building the cash book…</div>';
    try { var d = await call('/api/bank/cashbook?year=' + $('cbYear').value + '&month=' + $('cbMonth').value); if (n === seq) box.innerHTML = d.html; }   /* built and escaped by the API */
    catch (e) { if (n === seq) box.innerHTML = '<div class="cb-empty">' + h(e.message) + '</div>'; }
  }

  async function loadClients() {
    var sel = $('soClient'), keep = sel.value;
    try {
      var d = await call('/api/bank/soa/clients');
      sel.innerHTML = d.clients.length ? d.clients.map(function (c) { return '<option value="' + h(c) + '"' + (c === keep ? ' selected' : '') + '>' + h(c) + '</option>'; }).join('') : '<option value="">No invoices yet</option>';
    } catch (e) { sel.innerHTML = '<option value="">Could not load clients</option>'; }
  }

  function soaQuery(path) { return path + '?client=' + encodeURIComponent($('soClient').value) + '&from=' + $('soFrom').value + '&to=' + $('soTo').value; }
  async function loadStatement() {
    var box = $('soDoc');
    if (!$('soClient').value) { box.innerHTML = '<div class="cb-empty">Choose a client first.</div>'; return; }
    box.innerHTML = '<div class="cb-empty">Building the statement…</div>';
    try { box.innerHTML = (await call(soaQuery('/api/bank/soa'))).html; }
    catch (e) { box.innerHTML = '<div class="cb-empty">' + h(e.message) + '</div>'; }
  }

  async function pdf(btnId, path, name) {
    var b = $(btnId), old = b.textContent; b.disabled = true; b.textContent = 'Working…';
    try { save(await call(path), name); } catch (e) { say('error', e.message); }
    finally { b.disabled = false; b.textContent = old; }
  }

  function init() { css(); mountPage(); mountNav(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
