/* Impact Grid — Accounts: the company's accounting period (financial year).
   A limited company's Corporation Tax is worked out over its OWN accounting period, normally the company's
   financial year, not the 6 April personal tax year. This file is the single place that knows the year-end,
   so the stat cards, the dashboard and the tax estimate always use the same dates.
   The year-end is stored in business_settings.fy_end_month / fy_end_day (see api docs/fy-end.sql).
   Until it is set, 31 March is assumed and a notice is shown. */
(function () {
  'use strict';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DIM = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var leap = function (y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; };
  var fmt = function (d) { return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };

  function cfg() {
    var s = (typeof _bizSettings !== 'undefined' && _bizSettings) || {};
    var m = parseInt(s.fy_end_month, 10), d = parseInt(s.fy_end_day, 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= DIM[m - 1]) return { month: m, day: d, set: true };
    return { month: 3, day: 31, set: false };
  }
  function endIn(y, c) { var d = c.day; if (c.month === 2 && d === 29 && !leap(y)) d = 28; return new Date(y, c.month - 1, d); }

  /* The accounting period that contains `now` (default: today). */
  function current(now) {
    var c = cfg(), t = now || new Date();
    t = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    var end = endIn(t.getFullYear(), c);
    if (t > end) end = endIn(t.getFullYear() + 1, c);
    var prev = endIn(end.getFullYear() - 1, c);
    var start = new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + 1);
    return { start: start, end: end, startIso: iso(start), endIso: iso(end), configured: c.set,
             label: 'Year ending ' + fmt(end), range: fmt(start) + ' – ' + fmt(end) };
  }
  /* Is a YYYY-MM-DD date inside the current period? (string compare, so no time-zone surprises) */
  function inPeriod(dateStr, p) {
    p = p || current(); var s = String(dateStr || '').slice(0, 10);
    return s.length === 10 && s >= p.startIso && s <= p.endIso;
  }
  /* 0..11: which month column of the period a date falls in (-1 if outside). A part-month at both ends is merged. */
  function monthIndex(dateStr, p) {
    p = p || current(); if (!inPeriod(dateStr, p)) return -1;
    var y = +String(dateStr).slice(0, 4), m = +String(dateStr).slice(5, 7) - 1;
    var i = (y - p.start.getFullYear()) * 12 + (m - p.start.getMonth());
    return i > 11 ? i - 12 : i;
  }
  function monthLabels(p) { p = p || current(); var a = []; for (var i = 0; i < 12; i++) a.push(MON[(p.start.getMonth() + i) % 12]); return a; }

  function refreshLabel() {
    var p = current(), el = document.getElementById('taxYearLabel'); if (!el) return;
    var c = cfg();
    el.innerHTML = p.label + '<br><span id="fyNote">' +
      (c.set ? 'Year-end ' + c.day + ' ' + MON[c.month - 1] : '<b>Year-end not set (assuming 31 Mar)</b>') +
      ' · <a href="#" id="fyChange" style="color:inherit;text-decoration:underline">change</a></span>' +
      '<div id="fyEdit" style="display:none;margin-top:6px"><select id="fyM">' +
      MON.map(function (n, i) { return '<option value="' + (i + 1) + '"' + (i + 1 === c.month ? ' selected' : '') + '>' + n + '</option>'; }).join('') +
      '</select> <input id="fyD" type="number" min="1" max="31" value="' + c.day + '" style="width:52px"> ' +
      '<button type="button" id="fySave">Save</button></div>';
    document.getElementById('fyChange').onclick = function (e) { e.preventDefault(); var x = document.getElementById('fyEdit'); x.style.display = x.style.display === 'none' ? '' : 'none'; };
    document.getElementById('fySave').onclick = save;
  }

  async function save() {
    var m = parseInt(document.getElementById('fyM').value, 10), d = parseInt(document.getElementById('fyD').value, 10);
    if (!(d >= 1 && d <= DIM[m - 1])) { toast('error', 'That is not a valid date for that month.'); return; }
    if (!confirm('Set the company year-end to ' + d + ' ' + MON[m - 1] + '? Use the date registered with Companies House.')) return;
    var r = await _sb.from('business_settings').update({ fy_end_month: m, fy_end_day: d }).eq('id', 'main');
    if (r.error) { toast('error', 'Could not save year-end: ' + r.error.message + ' (has docs/fy-end.sql been run?)'); return; }
    _bizSettings.fy_end_month = m; _bizSettings.fy_end_day = d;
    refreshLabel(); if (typeof renderStats === 'function') renderStats();
    toast('success', 'Year-end saved.');
  }

  window.IGPeriod = { current: current, inPeriod: inPeriod, monthIndex: monthIndex, monthLabels: monthLabels, refreshLabel: refreshLabel, isConfigured: function () { return cfg().set; } };
})();
