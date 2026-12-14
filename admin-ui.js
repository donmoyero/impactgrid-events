/* admin-ui.js — visual refresh for admin.html, plus the Gallery Templates link.
   UI only. Colours come from the existing theme variables, so light and dark keep working.
   To undo: remove the <script src=admin-ui.js> tag from admin.html. */
(function(){
  'use strict';

  var css = `
  .main .page{padding:32px clamp(16px,3vw,40px) 56px;max-width:1360px;margin:0 auto}
  body .page-header{margin-bottom:26px}
  body .page-title{font-size:27px;font-weight:700;letter-spacing:-.03em;padding-bottom:0}
  body .page-title::after{display:none}
  body .page-sub{font-size:13.5px;margin-top:6px}

  body .sidebar{background:var(--card)}
  body .sb-section{padding:12px 12px 2px}
  body .sb-section-label{color:var(--text3);opacity:.75;padding:0 10px}
  body .sb-nav a{gap:11px;padding:9px 11px;border-radius:10px;border:0;margin-bottom:1px}
  body .sb-nav a:hover{background:var(--bg2)}
  body .sb-nav a.active{background:var(--text);color:var(--card);box-shadow:none;border:0}
  body .sb-ico{width:17px;height:17px;display:inline-flex}
  body .sb-ico svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}

  body .card,body .stat-card{border-radius:16px;border:1px solid var(--border);box-shadow:0 1px 2px rgba(0,0,0,.05)}
  body .card:hover{border-color:var(--border2);box-shadow:0 8px 24px -18px rgba(0,0,0,.35)}
  body .card-head{padding:16px 22px}
  body .card-body{padding:22px}
  body .stats-row{gap:14px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}
  body .stat-card{padding:20px}
  body .stat-card:hover{border-color:var(--border2);box-shadow:0 12px 28px -20px rgba(0,0,0,.4)}
  body .stat-val{font-size:30px;font-weight:700}

  body .btn{border-radius:10px;font-weight:600;transition:transform .15s,background .15s,border-color .15s}
  body .btn:active{transform:scale(.98)}
  body .main input:not([type=checkbox]):not([type=radio]):not([type=color]):not([type=range]),
  body .main select,body .main textarea{border-radius:10px;min-height:40px}
  body .field-label{font-family:var(--fb);font-size:12px;letter-spacing:0;text-transform:none;color:var(--text2);font-weight:600}

  body .main th{color:var(--text3);background:var(--bg2);padding:12px 16px}
  body .main td{padding:14px 16px}
  body .main tr:last-child td{border-bottom:0}
  body .main tr:hover td{background:var(--bg2)}
  body .ws-tabs{padding:4px;border-radius:12px}

  @media(max-width:700px){body .page-title{font-size:22px}body .card-body{padding:16px}}
  `;
  var style = document.createElement('style');
  style.id = 'ig-admin-ui';
  style.textContent = css;
  document.head.appendChild(style);

  /* Templates link, placed after "All Events" */
  var all = document.querySelector('.sb-nav a[onclick*="\'events\'"]');
  if(all && !document.querySelector('.sb-nav a[href="templates.html"]')){
    var link = document.createElement('a');
    link.href = 'templates.html';
    link.innerHTML = '<span class="sb-ico"></span>Gallery Templates';
    all.after(link);
  }

  /* sidebar icons */
  var grid   = 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z';
  var image  = 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01';
  var file   = 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6';
  var people = 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6';
  var ICONS = {
    overview: grid,
    eventactivity: 'M3 12h4l3-8 4 16 3-8h4',
    events: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    createevent: 'M12 5v14M5 12h14',
    uploadphotos: 'M12 16V4M7 9l5-5 5 5M4 20h16',
    reviews: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
    bookings: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
    mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
    receptionist: 'M4 5h16v11H9l-5 4z',
    staff: people, brandpartners: people,
    hero: image, portfolio: image, social: grid, rawproofing: image,
    homepage: file, services: file, about: file, blog: file, vouchers: file,
    bizsettings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
    cloudinarycleanup: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
    templates: 'M4 4h16v5H4zM4 12h7v8H4zM14 12h6v8h-6z'
  };
  document.querySelectorAll('.sb-nav a').forEach(function(a){
    var m = (a.getAttribute('onclick') || '').match(/nav\('(\w+)'/);
    var key = m ? m[1] : (a.getAttribute('href') === 'templates.html' ? 'templates' : '');
    var ico = a.querySelector('.sb-ico');
    if(ico) ico.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (ICONS[key] || grid) + '"/></svg>';
  });
})();

/* Design tab and "Edit Design" open the Templates page; the other tabs work as before. */
(function(){
  var original = window.mgSwitchTab;
  if(!original) return;
  window.mgSwitchTab = function(tab){
    if(tab === 'design' && window._mgEventId){
      location.href = 'templates.html?event=' + encodeURIComponent(window._mgEventId);
      return;
    }
    return original.apply(this, arguments);
  };

  /* manage-gallery tabs as one tidy bar */
  var first = document.getElementById('mg-tab-overview');
  if(first) first.parentNode.classList.add('ig-tabs');
  var s = document.createElement('style');
  s.textContent = 'body .ig-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:5px;background:var(--bg2);border:1px solid var(--border);border-radius:14px}'
    + 'body .ig-tabs .mg-tab{flex:1 0 auto;justify-content:center;border:0;background:none;padding:10px 16px;font-size:13px;color:var(--text2)}'
    + 'body .ig-tabs .mg-tab:hover{background:var(--card);color:var(--text)}'
    + 'body .ig-tabs .mg-tab.active{background:var(--text);color:var(--card)}';
  document.head.appendChild(s);
})();

/* admin.html?manage=<eventId>&tab=<name> opens that event on that tab (used by Templates). */
(function(){
  var q = new URLSearchParams(location.search), id = q.get('manage'), tab = q.get('tab') || 'overview';
  if(!id) return;
  var tries = 0, opened = false;
  var timer = setInterval(function(){
    if(++tries > 100) return clearInterval(timer);                  /* give up after 20s */
    if(document.documentElement.classList.contains('ig-gate') || !window.openManageGallery) return;
    if(!opened){ opened = true; window.openManageGallery(id); return; }
    if(window._mgEventData && window._mgEventData.id === id){
      clearInterval(timer);
      history.replaceState(null, '', location.pathname);
      window.mgSwitchTab(tab);
    }
  }, 200);
})();
