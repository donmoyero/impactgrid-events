/* manage-workspace.js — gives the client gallery page the Gallery Templates layout:
   header, one tab bar, then events | settings | live preview.
   To undo: remove its <script> tag from admin.html and restore the Design redirect in admin-ui.js. */
(function(){
  'use strict';
  var page = document.getElementById('page-managegallery');
  var layout = page && page.querySelector('.mg-layout');
  var bar = document.getElementById('mgTabBar');
  if(!layout || !bar || !window.mgSwitchTab) return;

  var css = `
  body.ig-ws .topbar,body.ig-ws .sidebar,body.ig-ws .sidebar-overlay{display:none}
  body.ig-ws .main{overflow:hidden;display:flex;flex-direction:column}
  body.ig-ws .main #page-managegallery{display:flex;flex-direction:column;flex:1;min-height:0;max-width:none;margin:0;padding:0;animation:none}
  body.ig-ws #page-managegallery>.page-header{margin:0;padding:10px 18px;border-bottom:1px solid var(--border);align-items:center!important}
  body.ig-ws #page-managegallery>.page-header>div>a,body.ig-ws #mgEventSub{display:none}
  body.ig-ws #mgEventName{font-size:17px;margin:0}
  .ig-ws-actions{display:flex;gap:10px;align-items:center}
  #page-managegallery #mgTabBar{margin:10px 18px!important;padding:5px!important;border:1px solid var(--border)!important}
  body.ig-ws .mg-layout{flex:1;min-height:0;display:grid;grid-template-columns:270px 400px minmax(0,1fr);gap:0;align-items:stretch}
  body.ig-ws .mg-layout>*{overflow:auto;min-height:0;padding:14px;border-right:1px solid var(--border)}
  body.ig-ws .mg-preview{position:static;height:auto;border:0}
  body.ig-ws .mg-main{width:auto}
  .ig-events input{width:100%;margin-bottom:10px}
  .ig-events button{display:block;width:100%;text-align:left;padding:10px;border:0;border-radius:10px;background:none;color:var(--text);font:600 13px var(--fb);cursor:pointer}
  .ig-events button.on{background:var(--card);box-shadow:0 0 0 1px var(--text)}
  #igDesignFrame{display:none;flex:1;width:100%;min-height:0;border:0}
  body.ig-design .mg-layout{display:none!important}
  body.ig-design #igDesignFrame{display:block}
  @media(max-width:1000px){
    body.ig-ws .main{overflow:auto;display:block}
    body.ig-ws .main #page-managegallery{display:block}
    body.ig-ws .mg-layout{display:flex;flex-direction:column}
    body.ig-ws .mg-layout>*{border:0;width:100%}
    body.ig-ws .ig-events{max-height:240px}
    body.ig-ws .mg-preview{height:80vh}
    #igDesignFrame{height:85vh}
  }`;
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  layout.before(bar);
  var events = document.createElement('aside');
  events.className = 'ig-events';
  events.innerHTML = '<input type="search" placeholder="Search events" aria-label="Search events"><div></div>';
  layout.prepend(events);
  var search = events.firstChild, list = events.lastChild, all = [];

  var frame = document.createElement('iframe');
  frame.id = 'igDesignFrame';
  frame.title = 'Design templates';
  layout.after(frame);

  var actions = document.createElement('div');
  actions.className = 'ig-ws-actions';
  var preview = document.getElementById('mgPreviewLink');
  preview.before(actions);
  actions.appendChild(preview);
  var back = document.createElement('button');
  back.className = 'btn btn-ghost btn-sm';
  back.textContent = 'Back to admin';
  back.onclick = function(){ window.nav('events', null); };
  actions.appendChild(back);

  function render(){
    var q = search.value.toLowerCase();
    list.textContent = '';
    all.filter(function(e){ return String(e.name || '').toLowerCase().includes(q); }).forEach(function(e){
      var b = document.createElement('button');
      b.textContent = e.name || 'Untitled';
      if(e.id === window._mgEventId) b.className = 'on';
      b.onclick = function(){ window.igOpenEvent(e.id); };
      list.appendChild(b);
    });
  }
  search.oninput = render;

  async function load(){
    try{
      var res = await window.igAdminDb.collection('events').get();
      all = res.docs.map(function(d){ return Object.assign({}, d.data(), {id:d.id}); })
        .sort(function(a,b){ return String(a.name || '').localeCompare(String(b.name || '')); });
      render();
    }catch(e){ list.textContent = 'Could not load events: ' + e.message; }
  }

  /* switch event and stay on the same tab */
  var wait;
  window.igOpenEvent = function(id){
    var tab = window._mgActiveTab, tries = 0;
    clearInterval(wait);
    window.openManageGallery(id);
    render();
    wait = setInterval(function(){
      var ready = window._mgEventData && window._mgEventData.id === id;
      if(ready || ++tries > 100) clearInterval(wait);
      if(ready) window.mgSwitchTab(tab);
    }, 100);
  };

  var original = window.mgSwitchTab;
  window.mgSwitchTab = function(tab){
    var wasDesign = document.body.classList.contains('ig-design');
    var design = tab === 'design' && !!window._mgEventId;
    document.body.classList.toggle('ig-design', design);
    if(design){
      document.querySelectorAll('.mg-tab').forEach(function(b){ b.classList.toggle('active', b.id === 'mg-tab-design'); });
      window._mgActiveTab = 'design';
      frame.src = 'templates.html?embed=1&event=' + encodeURIComponent(window._mgEventId);
      return;
    }
    var result = original.apply(this, arguments);
    if(wasDesign) window.mgRefreshPreview();
    return result;
  };

  /* full-screen layout only while a gallery is open */
  var open = false;
  function sync(){
    var now = page.classList.contains('active');
    document.body.classList.toggle('ig-ws', now);
    if(now && !open) load();
    if(!now) document.body.classList.remove('ig-design');
    open = now;
  }
  new MutationObserver(sync).observe(page, {attributes:true, attributeFilter:['class']});
  sync();
})();
