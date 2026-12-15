/* Impact Grid - Accounts "Profit & Loss" page (monthly Trading and Profit and Loss Account).
   Replaces the Cashbook item in the Accounts sidebar (Cashbook is only hidden, not deleted).
   Shows the chosen month on screen exactly as the PDF looks, saves it as a PDF, and lists
   every saved month for download. A new month is also created automatically on the 1st.
   Also adds a "Direct Costs" option to the expense form so cost of sales can be recorded.
   Reads nothing itself: all figures come from the API (/api/pnl/*), which builds them
   from the same invoices, income and expenses as the rest of this page. */
(function () {
  'use strict';
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var rows = [];

  function esc(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function gbp(n) {
    n = Number(n) || 0;
    var s = '£' + Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return n < 0 ? '-' + s : s;
  }
  function api() { return (typeof API_BASE !== 'undefined' && API_BASE) || 'https://impactgrid-events-api.onrender.com'; }
  function say(type, msg) { if (typeof toast === 'function') toast(type, msg); else alert(msg); }

  async function token() {
    try { var r = await _sb.auth.getSession(); if (r.data && r.data.session) return r.data.session.access_token; } catch (e) {}
    return typeof _accessToken !== 'undefined' ? _accessToken : '';
  }
  async function call(path, opts) {
    opts = opts || {};
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, 120000);   /* a sleeping server + PDF can take a while */
    try {
      var res = await fetch(api() + path, {
        method: opts.method || 'GET', signal: ctl.signal,
        headers: Object.assign({ Authorization: 'Bearer ' + (await token()) }, opts.body ? { 'Content-Type': 'application/json' } : {}),
        body: opts.body ? JSON.stringify(opts.body) : undefined
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? 'Not authorised: please log in again.' : (data.error || 'Request failed (' + res.status + ')'));
      return data;
    } finally { clearTimeout(timer); }
  }

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '.st-bar{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:16px}' +
      '.st-bar label{display:block;font-family:var(--fm);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);margin-bottom:4px}' +
      '.st-bar select{width:auto;min-width:130px}' +
      '.st-net-pos{color:var(--green);font-weight:700}.st-net-neg{color:var(--red);font-weight:700}' +
      '.st-comm td{background:var(--bg2);font-size:13px;color:var(--text2);line-height:1.6;white-space:normal}' +
      '.st-empty{text-align:center;color:var(--text3);padding:28px}' +
      '.st-note{font-size:12px;color:var(--text3);margin:0 0 14px;line-height:1.55}';
    document.head.appendChild(s);
  }

  function mountPage() {
    var main = document.querySelector('.main');
    if (!main || document.getElementById('page-statements')) return;
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();       /* default: last month */
    var defY = m === 0 ? y - 1 : y, defM = m === 0 ? 12 : m;
    var mOpts = MONTHS.map(function (n, i) { return '<option value="' + (i + 1) + '"' + (i + 1 === defM ? ' selected' : '') + '>' + n + '</option>'; }).join('');
    var yOpts = ''; for (var k = y; k >= y - 4; k--) yOpts += '<option value="' + k + '"' + (k === defY ? ' selected' : '') + '>' + k + '</option>';
    var p = document.createElement('div');
    p.className = 'page'; p.id = 'page-statements';
    p.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;"><h2 style="font-size:18px;">Profit &amp; Loss</h2></div>' +
      '<p class="st-note">Your Trading and Profit and Loss Account for the month, built from your invoices, income and expenses. ' +
      'The last month is saved as a PDF automatically on the 1st. Add late entries, then save that month again.</p>' +
      '<div class="st-bar"><div><label for="stMonth">Month</label><select id="stMonth">' + mOpts + '</select></div>' +
      '<div><label for="stYear">Year</label><select id="stYear">' + yOpts + '</select></div>' +
      '<button class="btn btn-gold" id="stGen">Save &amp; download PDF</button><span id="stMsg" style="font-size:12px;color:var(--text3);"></span></div>' +
      '<div id="plPreview" style="max-width:820px;margin-bottom:22px;"></div>' +
      '<div class="card-head" style="padding:0 0 8px;border:0;"><h2>Saved statements</h2></div>' +
      '<div class="card"><div class="card-body" style="padding:0;overflow:auto;"><table class="tbl"><thead><tr>' +
      '<th>Month</th><th style="text-align:right;">Turnover</th><th style="text-align:right;">Gross profit</th><th style="text-align:right;">Net profit</th><th>Commentary</th><th>Created</th><th></th>' +
      '</tr></thead><tbody id="stBody"><tr><td colspan="7" class="st-empty">Loading…</td></tr></tbody></table></div></div>';
    main.appendChild(p);
    document.getElementById('stGen').addEventListener('click', generate);
    document.getElementById('stMonth').addEventListener('change', preview);
    document.getElementById('stYear').addEventListener('change', preview);
    document.getElementById('stBody').addEventListener('click', onRowClick);
  }

  function mountNav() {
    if (document.getElementById('sbStatements')) return;
    var cash = null;
    document.querySelectorAll('.sb-item').forEach(function (el) { if ((el.getAttribute('onclick') || '').indexOf("'cashbook'") > -1) cash = el; });
    var it = document.createElement('div');
    it.className = 'sb-item'; it.id = 'sbStatements';
    it.innerHTML = '<span class="sb-ico"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4"/><path d="M10 12h6M10 16h6"/></svg></span>Profit &amp; Loss';
    it.addEventListener('click', function () { showPage('statements', it); preview(); load(); });
    if (cash) { cash.parentNode.insertBefore(it, cash); cash.style.display = 'none'; return; }   /* Cashbook stays in the page, just hidden */
    var tax = null;
    document.querySelectorAll('.sb-item').forEach(function (el) { if ((el.getAttribute('onclick') || '').indexOf("'tax'") > -1) tax = el; });
    if (tax) tax.parentNode.insertBefore(it, tax);
  }

  function addDirectCosts() {
    var sel = document.getElementById('exp-cat');
    if (!sel || sel.querySelector('option[value="Direct Costs"]')) return;
    var o = document.createElement('option'); o.value = 'Direct Costs'; o.textContent = 'Direct Costs (second shooter, printing, albums)';
    sel.insertBefore(o, sel.querySelector('option[value="Other"]'));
  }

  function draw() {
    var body = document.getElementById('stBody'); if (!body) return;
    if (!rows.length) { body.innerHTML = '<tr><td colspan="7" class="st-empty">No statements yet. Pick a month above and press Generate.</td></tr>'; return; }
    body.innerHTML = rows.map(function (r, i) {
      var net = Number(r.net_profit) || 0;
      var by = r.commentary_source === 'ai' ? '<span class="pill pill-blue">AI</span>' : '<span class="pill pill-gold">Summary</span>';
      var made = r.generated_at ? new Date(r.generated_at).toLocaleDateString('en-GB') + (r.trigger === 'monthly-cron' ? ' (auto)' : '') : '—';
      return '<tr><td><strong>' + MONTHS[r.month - 1] + ' ' + r.year + '</strong></td>' +
        '<td style="text-align:right;">' + gbp(r.turnover) + '</td><td style="text-align:right;">' + gbp(r.gross_profit) + '</td>' +
        '<td style="text-align:right;" class="' + (net >= 0 ? 'st-net-pos' : 'st-net-neg') + '">' + gbp(net) + '</td>' +
        '<td>' + by + ' <button class="btn btn-ghost btn-sm" data-act="read" data-i="' + i + '">Read</button></td>' +
        '<td style="font-family:var(--fm);font-size:11px;color:var(--text3);">' + esc(made) + '</td>' +
        '<td style="white-space:nowrap;text-align:right;"><button class="btn btn-gold btn-sm" data-act="pdf" data-i="' + i + '">Download PDF</button> ' +
        '<button class="btn btn-ghost btn-sm" data-act="redo" data-i="' + i + '">Rebuild</button></td></tr>' +
        '<tr class="st-comm" id="stc' + i + '" style="display:none;"><td colspan="7">' + esc(r.commentary || 'No commentary.') + '</td></tr>';
    }).join('');
  }

  async function load() {
    try { rows = (await call('/api/pnl/list')).statements || []; draw(); }
    catch (e) {
      var b = document.getElementById('stBody');
      if (b) b.innerHTML = '<tr><td colspan="7" class="st-empty">Could not load statements: ' + esc(e.message) + '</td></tr>';
    }
  }

  async function build(year, month, btn) {
    var msg = document.getElementById('stMsg'), old = btn.textContent;
    btn.disabled = true; btn.textContent = 'Working…';
    if (msg) msg.textContent = 'Building the statement and PDF. This can take up to a minute if the server was asleep.';
    try {
      await call('/api/pnl/generate', { method: 'POST', body: { year: year, month: month } });
      say('success', MONTHS[month - 1] + ' ' + year + ' saved');
      await load();
      if (btn.id === 'stGen') await download(year, month);
    } catch (e) { say('error', e.name === 'AbortError' ? 'Timed out. Try again in a minute.' : e.message); }
    finally { btn.disabled = false; btn.textContent = old; if (msg) msg.textContent = ''; }
  }

  var previewSeq = 0;
  async function preview() {
    var box = document.getElementById('plPreview'); if (!box) return;
    var y = parseInt(document.getElementById('stYear').value, 10), m = parseInt(document.getElementById('stMonth').value, 10), seq = ++previewSeq;
    box.innerHTML = '<div class="st-empty">Building the statement…</div>';
    try {
      var d = await call('/api/pnl/preview?year=' + y + '&month=' + m);
      if (seq === previewSeq) {
        box.innerHTML = d.html;
        /* say whether this month has been checked against the bank (accounts-bank.js provides this) */
        if (typeof window.igBankMonth === 'function') {
          var n = await window.igBankMonth(y, m);
          if (n && seq === previewSeq) {
            var c = n.level === 'ok' ? ['#ecfdf5', '#86efac', '#14532d'] : n.level === 'warn' ? ['#fffbeb', '#fcd34d', '#78350f'] : ['#eff6ff', '#bfdbfe', '#1e3a8a'];
            box.insertAdjacentHTML('afterbegin', '<div style="background:' + c[0] + ';border:1px solid ' + c[1] + ';color:' + c[2] + ';border-radius:8px;padding:9px 12px;margin-bottom:10px;font-size:12.5px;">' + esc(n.text) + '</div>');
          }
        }
      }          /* markup is built and escaped by the API; the statement is shown on white like the PDF */
    } catch (e) { if (seq === previewSeq) box.innerHTML = '<div class="st-empty">' + esc(e.message) + '</div>'; }
  }

  async function download(year, month) {
    var d = await call('/api/pnl/pdf/' + year + '/' + month);
    var a = document.createElement('a'); a.href = d.url; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  }

  function generate() {
    build(parseInt(document.getElementById('stYear').value, 10), parseInt(document.getElementById('stMonth').value, 10), document.getElementById('stGen'));
  }

  async function onRowClick(ev) {
    var b = ev.target.closest('button[data-act]'); if (!b) return;
    var r = rows[parseInt(b.getAttribute('data-i'), 10)]; if (!r) return;
    var act = b.getAttribute('data-act');
    if (act === 'read') { var c = document.getElementById('stc' + b.getAttribute('data-i')); c.style.display = c.style.display === 'none' ? '' : 'none'; }
    else if (act === 'redo') build(r.year, r.month, b);
    else if (act === 'pdf') {
      b.disabled = true;
      try {
        await download(r.year, r.month);
      } catch (e) { say('error', e.message); }
      finally { b.disabled = false; }
    }
  }

  function init() { css(); mountPage(); mountNav(); addDirectCosts(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
