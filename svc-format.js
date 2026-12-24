/* Turns a plain-text service description into paragraphs, headings and bullet lists.
   No database change: the admin types normal text.
     blank line            -> new paragraph
     line ending with ":"  -> heading; the lines under it become bullets
     line starting - • * ✓ -> bullet
   All text is escaped. Used by services.html and admin.html. */
(function (root) {
  var BULLET = /^\s*(?:[-•*✓✔·]|\d+[.)])\s+/;
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function parse(text) {
    var out = [], para = [], list = null, underHeading = false;
    function flush() {
      if (para.length) { out.push({ type: 'p', text: para.join('\n') }); para = []; }
      if (list) { out.push({ type: 'ul', items: list }); list = null; }
    }
    String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach(function (raw) {
      var line = raw.trim();
      if (!line) {
        /* a blank line straight after a heading does not end its list */
        if (para.length || list) { flush(); underHeading = false; }
        return;
      }
      if (line.length <= 60 && /:$/.test(line) && !BULLET.test(line)) {
        flush(); out.push({ type: 'h', text: line.slice(0, -1) }); underHeading = true; return;
      }
      if (BULLET.test(line) || underHeading) {
        if (para.length) { out.push({ type: 'p', text: para.join('\n') }); para = []; }
        (list = list || []).push(line.replace(BULLET, ''));
        return;
      }
      if (list) flush();
      para.push(line);
    });
    flush();
    return out;
  }
  function html(text) {
    return parse(text).map(function (b) {
      if (b.type === 'h') return '<h3>' + esc(b.text) + '</h3>';
      if (b.type === 'ul') return '<ul>' + b.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>';
      return '<p>' + esc(b.text).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }
  /* short version for the service cards: first paragraph + first few bullets */
  function summary(text, max) {
    var blocks = parse(text), intro = '', items = [];
    blocks.forEach(function (b) {
      if (b.type === 'p' && !intro) intro = b.text.replace(/\n/g, ' ');
      if (b.type === 'ul' && !items.length) items = b.items.slice(0, max || 4);
    });
    return { intro: intro, items: items };
  }
  var api = { parse: parse, html: html, summary: summary };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SvcFormat = api;
})(this);
