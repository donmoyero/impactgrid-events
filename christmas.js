/* ImpactGrid Christmas decoration
 * - Realistic snowfall that settles and piles up on cards, images, buttons and the footer
 * - Santa cap on the logo
 * - ❄ button (bottom-left) switches the snow off
 * Active 1 Dec - 31 Dec only; on 1 Jan the whole site is back to normal. Preview any time with ?xmas=1 in the URL.
 */
(function () {
  'use strict';

  // ---- CONFIG -------------------------------------------------------------
  // Optional real images in the bottom corners (Cloudinary URLs, transparent PNG best).
  var IMAGES = [
    // { src: 'https://res.cloudinary.com/YOUR_CLOUD/image/upload/holly-left.png',  side: 'left',  width: 220 },
    // { src: 'https://res.cloudinary.com/YOUR_CLOUD/image/upload/holly-right.png', side: 'right', width: 220 }
  ];
  var SHOW_CAP   = false;    // old floating cap (replaced by the capped logo image below)
  var SHOW_PILES = true;     // snow settles on cards / images / buttons
  var MAX_FLAKES = 130;
  var MAX_PILE   = 15;       // tallest drift, px
  // -------------------------------------------------------------------------

  var now = new Date();
  var m = now.getMonth(), d = now.getDate();
  var inSeason = (m === 11);   // December only: 1 Dec - 31 Dec
  var force = /[?&]xmas=1/.test(location.search);
  if (!inSeason && !force) return;

  var capTargets = [];      // logo <img>s that get the floating Santa cap
  var capTick = null;       // set further down; repositions the caps
  /* ---------- Santa-cap logo EVERYWHERE ----------
     Every <img> that uses logo.png (nav, mobile menu, admin / dashboard / owner bars, event pages,
     chat avatar, popups) and the browser tab icon switch to logo-christmas-sq.png (same size and shape,
     cap included). Works for images added later by nav.js / popups too. Outside 1 Dec - 31 Dec this
     whole script exits above, so the normal logo comes back by itself. */
  (function () {
    var XL = 'logo-christmas-sq.png?v=20261212';
    var re = /(^|\/)logo\.png(\?.*)?$/;
    function swapImg(img) {
      if (!img || img.nodeType !== 1 || img.tagName !== 'IMG' || img.getAttribute('data-ig-xmas')) return;
      var src = img.getAttribute('src') || '';
      if (!re.test(src)) return;
      img.setAttribute('data-ig-xmas', '1');
      if (img.closest && img.closest('.igd-backdrop,.igd-card,#ig-chat-avatar')) {
        // small / popup logos: use the image that already has the cap in it
        img.addEventListener('error', function () { img.src = src; }, { once: true });
        img.src = src.replace(/logo\.png(\?.*)?$/, XL);
      } else {
        capTargets.push(img);   // everywhere else: floating cap, same look as the homepage
        if (capTick) capTick();
      }
    }
    function swapIcons() {
      var links = document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]');
      for (var i = 0; i < links.length; i++) {
        if (links[i].getAttribute('data-ig-xmas')) continue;
        links[i].setAttribute('data-ig-xmas', '1');
        links[i].type = 'image/png';
        links[i].href = XL;
      }
      if (!links.length) {
        var l = document.createElement('link');
        l.rel = 'icon'; l.type = 'image/png'; l.href = XL; l.setAttribute('data-ig-xmas', '1');
        document.head.appendChild(l);
      }
    }
    function sweep(root) {
      var imgs = (root || document).querySelectorAll('img');
      for (var i = 0; i < imgs.length; i++) swapImg(imgs[i]);
    }
    sweep(); swapIcons();
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'attributes') { swapImg(m.target); continue; }
        for (var j = 0; j < m.addedNodes.length; j++) {
          var n = m.addedNodes[j];
          if (n.nodeType !== 1) continue;
          if (n.tagName === 'IMG') swapImg(n); else if (n.querySelectorAll) sweep(n);
        }
      }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    document.addEventListener('DOMContentLoaded', function () { sweep(); swapIcons(); });
    window.addEventListener('load', function () { sweep(); swapIcons(); });
  })();

  var off = false;
  try { off = localStorage.getItem('ig_xmas_off') === '1'; } catch (e) {}
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- styles ---------- */
  var style = document.createElement('style');
  style.textContent =
    '#ig-xmas-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9990}' +
    '.ig-xmas-img{position:fixed;bottom:0;pointer-events:none;z-index:9989;height:auto;opacity:.95}' +
    '.ig-xmas-img.left{left:0}.ig-xmas-img.right{right:0}' +
    '@media(max-width:768px){.ig-xmas-img{display:none}}' +
    '#ig-xmas-toggle{position:fixed;left:14px;bottom:14px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(120,150,190,.5);' +
    'background:rgba(255,255,255,.9);color:#4a6fa5;font-size:18px;line-height:1;cursor:pointer;z-index:9992;box-shadow:0 2px 8px rgba(0,0,0,.15);padding:0}' +
    '#ig-xmas-toggle.is-off{opacity:.55}' +
    '.ig-xmas-cap{position:fixed;pointer-events:none;z-index:1101;display:none;transform:rotate(-10deg);transform-origin:35% 79%;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}' +
    '';
  document.head.appendChild(style);

  var wrap = document.createElement('div');
  wrap.id = 'ig-xmas-root';
  document.body.appendChild(wrap);

  /* ---------- corner images (optional) ---------- */
  IMAGES.forEach(function (o) {
    var img = document.createElement('img');
    img.className = 'ig-xmas-img ' + (o.side === 'right' ? 'right' : 'left');
    img.src = o.src;
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.style.width = (o.width || 200) + 'px';
    wrap.appendChild(img);
  });

  /* ---------- Santa cap on the logo ---------- */
  var capEl = null;
  if (SHOW_CAP) {
    capEl = document.createElement('div');
    capEl.className = 'ig-xmas-cap';
    capEl.setAttribute('aria-hidden', 'true');
    capEl.innerHTML = '<svg viewBox="0 0 42 36" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M4 26 Q5 8 23 5 Q36 3 39 21 Q29 12 25 27 Z" fill="#d32f2f"/>' +
      '<path d="M4 26 Q10 12 23 5 Q14 12 12 27Z" fill="#b71c1c" opacity=".55"/>' +
      '<rect x="1" y="24" width="27" height="9" rx="4.5" fill="#fff"/>' +
      '<circle cx="38" cy="21" r="4.8" fill="#fff"/></svg>';
    wrap.appendChild(capEl);
  }
  var CAP_SVG = '<svg viewBox="0 0 42 36" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M4 26 Q5 8 23 5 Q36 3 39 21 Q29 12 25 27 Z" fill="#d32f2f"/>' +
    '<path d="M4 26 Q10 12 23 5 Q14 12 12 27Z" fill="#b71c1c" opacity=".55"/>' +
    '<rect x="1" y="24" width="27" height="9" rx="4.5" fill="#fff"/>' +
    '<circle cx="38" cy="21" r="4.8" fill="#fff"/></svg>';
  var capMap = [];  // { img, el }
  function isFixedLogo(img) {
    for (var n = img; n && n.nodeType === 1; n = n.parentElement) {
      var pos = getComputedStyle(n).position;
      if (pos === 'fixed' || pos === 'sticky') return true;
    }
    return false;
  }
  function positionCaps() {
    var sx = window.pageXOffset || 0, sy = window.pageYOffset || 0;
    for (var i = capTargets.length - 1; i >= 0; i--) {
      var img = capTargets[i], rec = null;
      for (var k = 0; k < capMap.length; k++) if (capMap[k].img === img) { rec = capMap[k]; break; }
      if (!document.documentElement.contains(img)) {
        capTargets.splice(i, 1);
        if (rec) { rec.el.remove(); capMap.splice(capMap.indexOf(rec), 1); }
        continue;
      }
      if (!rec) {
        var el = document.createElement('div');
        el.className = 'ig-xmas-cap';
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = CAP_SVG;
        wrap.appendChild(el);
        rec = { img: img, el: el };
        capMap.push(rec);
      }
      var el2 = rec.el, r = img.getBoundingClientRect();
      if (getComputedStyle(img).visibility === 'hidden') { el2.style.display = 'none'; continue; }
      var fixed = isFixedLogo(img);
      if (r.width < 8 || r.height < 8 || !img.offsetParent && getComputedStyle(img).position !== 'fixed' ||
          (fixed && (r.right < 0 || r.left > window.innerWidth || r.bottom < 0 || r.top > window.innerHeight))) {
        el2.style.display = 'none'; continue;
      }
      var w = Math.max(20, r.width), h = w * 36 / 42;
      var left = r.left + r.width * 0.5 - w * 0.345, top = r.top + r.height * 0.14 - h * 0.79;   // brim sits on the logo
      if (fixed) top = Math.max(0, top);
      el2.style.width = w + 'px';
      el2.style.height = h + 'px';
      el2.style.position = fixed ? 'fixed' : 'absolute';
      el2.style.left = (fixed ? left : left + sx) + 'px';
      el2.style.top = (fixed ? top : top + sy) + 'px';
      el2.style.display = 'block';
      if (!fixed) {   // correct for any positioned <body> offset
        var b = el2.getBoundingClientRect();
        var dx = b.left - left, dy = b.top - top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          el2.style.left = (left + sx - dx) + 'px';
          el2.style.top = (top + sy - dy) + 'px';
        }
      }
    }
  }
  capTick = positionCaps;
  setInterval(positionCaps, 800);
  window.addEventListener('resize', positionCaps);
  window.addEventListener('load', positionCaps);
  positionCaps();

  /* ---------- snow ---------- */
  var canvas = document.createElement('canvas');
  canvas.id = 'ig-xmas-snow';
  canvas.setAttribute('aria-hidden', 'true');
  wrap.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, flakes = [], running = false, raf = null, lastT = 0, tClock = 0;

  var sprite = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 32;
    var g = c.getContext('2d');
    var r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(.5, 'rgba(255,255,255,.95)');
    r.addColorStop(.68, 'rgba(255,255,255,.7)');
    r.addColorStop(.8, 'rgba(140,165,205,.35)');
    r.addColorStop(1, 'rgba(140,165,205,0)');
    g.fillStyle = r; g.beginPath(); g.arc(16, 16, 16, 0, Math.PI * 2); g.fill();
    return c;
  })();

  /* Surfaces snow can settle on.
     Drifts are small canvases placed in PAGE coordinates, so the browser scrolls them
     natively with the content (no per-frame repositioning = no scroll lag). */
  var BIN = 5, PILE_H = MAX_PILE + 8, MAX_PILES = 60;
  var SEL = 'img,button,.btn,h1,h2,h3,footer,section,[class*="card"],[class*="tile"],[class*="btn"],[class*="box"],[class*="panel"],' +
    '[class*="h-step"],[class*="h-stat"],[class*="h-svc"],[class*="h-quote"],[class*="h-trust"],[class*="h-work"],[class*="h-event"],[class*="h-title"],[class*="h-newsletter"]';
  var cand = [], lastScan = 0;
  var pileObjs = (typeof Map !== 'undefined') ? new Map() : null;
  var pileCount = 0, layer = null;

  function ensureLayer() {
    if (layer) return layer;
    layer = document.createElement('div');
    layer.id = 'ig-xmas-piles';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:60;';
    document.documentElement.appendChild(layer);
    return layer;
  }

  /* Drifts sit in PAGE coordinates, so they only stay on their element when the whole page
     scrolls. Elements inside an inner scroll container (admin / dashboard panels, tables, popups)
     or inside a fixed / sticky bar scroll independently, so a drift there would drift out of
     place. Those elements get no drifts (the falling snow still shows everywhere). */
  function movesWithPage(el, cache) {
    var chain = [], n = el, ok = true;
    while (n && n !== document.body && n !== document.documentElement) {
      if (cache.has(n)) { ok = cache.get(n); break; }
      var cs = window.getComputedStyle(n);
      chain.push(n);
      if (cs.position === 'fixed' || cs.position === 'sticky' ||
          /(auto|scroll)/.test(cs.overflowY) || /(auto|scroll)/.test(cs.overflowX)) { ok = false; break; }
      n = n.parentElement;
    }
    for (var i = 0; i < chain.length; i++) cache.set(chain[i], ok);
    return ok;
  }

  function scan() {
    lastScan = Date.now();
    var list = document.querySelectorAll(SEL), out = [], cache = new Map(), keep = new Set();
    for (var i = 0; i < list.length && out.length < 250; i++) {
      var el = list[i];
      if (el.closest('#ig-xmas-root,#ig-xmas-piles,#mainNav,#ig-mob-topbar,[role="dialog"],[class*="modal"]')) continue;
      var cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0 || cs.position === 'fixed') continue;
      if (!movesWithPage(el, cache)) continue;
      out.push(el); keep.add(el);
    }
    cand = out;
    // Remove drifts that belong to elements that no longer qualify.
    if (pileObjs) {
      var drop = [];
      pileObjs.forEach(function (p, el) { if (!keep.has(el)) drop.push(el); });
      for (var d = 0; d < drop.length; d++) destroyPile(drop[d]);
    }
    repositionPiles();
  }

  function destroyPile(el) {
    var p = pileObjs.get(el);
    if (p && p.canvas) { if (p.canvas.parentNode) p.canvas.parentNode.removeChild(p.canvas); pileCount--; }
    pileObjs.delete(el);
  }

  function getPile(el, w) {
    var n = Math.min(220, Math.ceil(w / BIN));
    var p = pileObjs.get(el);
    if (p && Math.abs(p.w - w) > 6) { destroyPile(el); p = null; }
    if (!p) {
      p = { el: el, n: n, w: w, bins: new Float32Array(n), canvas: null, ctx: null, dirty: false, dpr: 1, seed: el.offsetWidth % 11 };
      pileObjs.set(el, p);
    }
    return p;
  }

  function placePile(p) {
    if (!p.canvas) return;
    if (!document.documentElement.contains(p.el)) { destroyPile(p.el); return; }
    var r = p.el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) { p.canvas.style.display = 'none'; return; }
    p.canvas.style.display = '';
    p.canvas.style.left = (r.left + (window.pageXOffset || 0)) + 'px';
    p.canvas.style.top = (r.top + (window.pageYOffset || 0) - (PILE_H - 3)) + 'px';
  }
  function repositionPiles() {
    if (!pileObjs) return;
    var arr = [];
    pileObjs.forEach(function (p) { arr.push(p); });
    for (var i = 0; i < arr.length; i++) placePile(arr[i]);
  }

  function ensureCanvas(p) {
    if (p.canvas) return true;
    if (pileCount >= MAX_PILES) return false;
    ensureLayer();
    var c = document.createElement('canvas');
    p.dpr = window.devicePixelRatio || 1;
    c.width = Math.round(p.w * p.dpr);
    c.height = Math.round(PILE_H * p.dpr);
    c.style.cssText = 'position:absolute;pointer-events:none;width:' + p.w + 'px;height:' + PILE_H + 'px;';
    layer.appendChild(c);
    p.canvas = c; p.ctx = c.getContext('2d'); pileCount++;
    placePile(p);
    return true;
  }

  function paintPile(p) {
    var c = p.ctx; if (!c) return;
    var w = p.w, h = PILE_H, bw = w / p.n, y0 = h - 3, i;
    c.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.beginPath();
    c.moveTo(0, y0 + 2);
    c.lineTo(0, y0);
    var px = 0, py = y0;
    for (i = 0; i < p.n; i++) {
      var x = (i + 0.5) * bw, y = y0 - p.bins[i] * (0.82 + 0.3 * Math.sin(i * 0.9 + p.seed));
      c.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      px = x; py = y;
    }
    c.lineTo(w, y0);
    c.lineTo(w, y0 + 2);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,0.97)';
    c.shadowColor = 'rgba(110,140,185,0.6)';
    c.shadowBlur = 3;
    c.fill();
    c.strokeStyle = 'rgba(165,190,228,0.55)';
    c.lineWidth = 1;
    c.stroke();
    p.dirty = false;
  }

  /* only the elements currently on screen are tested for landing (viewport coords, read-only) */
  function frameLedges() {
    var out = [], seen = {};
    for (var i = 0; i < cand.length && out.length < 28; i++) {
      var el = cand[i], r = el.getBoundingClientRect();
      if (r.width < 90 || r.width > 1100 || r.height < 36) continue;
      if (r.top < 86 || r.top > H - 14 || r.right < 0 || r.left > W) continue;
      var key = Math.round(r.top / 10) + '_' + Math.round(r.left / 60);
      if (seen[key]) continue;
      seen[key] = 1;
      var p = getPile(el, r.width);
      out.push({ top: r.top, left: r.left, right: r.right, bins: p.bins, n: p.n, bw: r.width / p.n, p: p });
    }
    return out;
  }

  function addSnow(L, b) {
    if (!ensureCanvas(L.p)) return;
    var wts = [0.12, 0.4, 1, 0.4, 0.12];
    for (var k = -2; k <= 2; k++) {
      var i = b + k;
      if (i < 0 || i >= L.n) continue;
      var edge = Math.min(1, (Math.min(i, L.n - 1 - i) + 1) / 6);
      L.bins[i] = Math.min(MAX_PILE * edge, L.bins[i] + 1.4 * wts[k + 2]);
    }
    /* slump: steep spikes spill sideways so drifts look natural */
    for (var j = Math.max(0, b - 2); j <= Math.min(L.n - 1, b + 2); j++) {
      [-1, 1].forEach(function (s) {
        var nb = j + s;
        if (nb < 0 || nb >= L.n) return;
        if (L.bins[j] - L.bins[nb] > 2.2) { L.bins[j] -= 0.3; L.bins[nb] += 0.3; }
      });
    }
    L.p.dirty = true;
  }

  function make(anywhere) {
    var z = 0.15 + Math.random() * 0.85;
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : -10 - Math.random() * 40,
      z: z, r: 1.2 + z * 2.6,
      vy: 0.35 + z * 1.25,
      ph: Math.random() * Math.PI * 2,
      sw: 0.25 + Math.random() * 0.5,
      a: 0.5 + z * 0.45
    };
  }
  function resize() {
    var dpr = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.min(MAX_FLAKES, Math.round(W / 11));
    flakes = [];
    for (var i = 0; i < n; i++) flakes.push(make(true));
    scan();
  }

  function frame(ts) {
    if (!running) return;
    var dt = lastT ? Math.min(3, (ts - lastT) / 16.67) : 1;
    lastT = ts; tClock += dt;
    if (Date.now() - lastScan > 1000) scan();

    var wind = Math.sin(tClock * 0.004) * 0.35 + Math.sin(tClock * 0.0011) * 0.25;
    var ledges = SHOW_PILES && pileObjs ? frameLedges() : [];

    ctx.clearRect(0, 0, W, H);

    /* flakes */
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i], py = f.y, respawn = false;
      f.ph += 0.015 * dt;
      f.y += f.vy * dt;
      f.x += (Math.sin(f.ph) * f.sw + wind * f.z) * dt;

      for (var j = 0; j < ledges.length; j++) {
        var L = ledges[j];
        if (f.x < L.left + 2 || f.x > L.right - 2) continue;
        var b = Math.min(L.n - 1, Math.floor((f.x - L.left) / L.bw));
        var hy = L.top - L.bins[b];
        if (py <= hy && f.y >= hy) {
          if (f.z > 0.3 && Math.random() < 0.85) addSnow(L, b);
          respawn = true;
          break;
        }
      }
      if (respawn || f.y > H + 10 || f.x < -20 || f.x > W + 20) {
        flakes[i] = make(false);
        if (!respawn && f.x < -20) flakes[i].x = W + 10 * Math.random();
        continue;
      }
      var s = f.r * 3.2;
      ctx.globalAlpha = f.a;
      ctx.drawImage(sprite, f.x - s / 2, f.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    for (var d2 = 0; d2 < ledges.length; d2++) { if (ledges[d2].p.dirty) paintPile(ledges[d2].p); }
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!running && !reduceMotion) { running = true; lastT = 0; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); }


  /* ---------- snow piling up along the bottom of the screen ----------
     One fixed strip (no effect on page height or scrolling). It starts as a thin layer and
     slowly builds up to GROUND_MAX px over about 2 minutes; the progress is remembered while the
     visitor moves between pages. Sits below menus, popups and the chat bubble. */
  var GROUND_MAX = (window.innerWidth < 700) ? 18 : 28;
  var GROUND_MIN = 4, GROUND_SECS = 120;
  var ground = document.createElement('canvas');
  ground.id = 'ig-xmas-ground';
  ground.setAttribute('aria-hidden', 'true');
  ground.style.cssText = 'position:fixed;left:0;bottom:0;width:100%;pointer-events:none;z-index:60';
  wrap.appendChild(ground);
  var gctx = ground.getContext('2d');
  var gElapsed = 0, gDrawn = -1;
  try { gElapsed = parseFloat(sessionStorage.getItem('ig_xmas_ground_t')) || 0; } catch (e) {}
  function groundH() { return GROUND_MIN + Math.min(1, gElapsed / GROUND_SECS) * (GROUND_MAX - GROUND_MIN); }
  function drawGround() {
    var dpr = window.devicePixelRatio || 1, w = window.innerWidth, h = groundH();
    var boxH = GROUND_MAX + 6;
    ground.width = Math.round(w * dpr); ground.height = Math.round(boxH * dpr);
    ground.style.height = boxH + 'px';
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gctx.clearRect(0, 0, w, boxH);
    function top(x) {   // soft, uneven drifts
      return boxH - h * (0.78 + 0.14 * Math.sin(x * 0.011 + 1.3) + 0.08 * Math.sin(x * 0.034 + 4.1) + 0.04 * Math.sin(x * 0.09 + 2.2));
    }
    gctx.beginPath(); gctx.moveTo(0, boxH);
    for (var x = 0; x <= w; x += 4) gctx.lineTo(x, top(x));
    gctx.lineTo(w, boxH); gctx.closePath();
    var g = gctx.createLinearGradient(0, boxH - h, 0, boxH);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dde8f4');
    gctx.shadowColor = 'rgba(120,150,190,.35)'; gctx.shadowBlur = 4; gctx.shadowOffsetY = -1;
    gctx.fillStyle = g; gctx.fill();
    gDrawn = h;
  }
  drawGround();
  window.addEventListener('resize', drawGround);
  var gTimer = setInterval(function () {
    if (document.hidden || off) return;
    gElapsed += 2;
    try { sessionStorage.setItem('ig_xmas_ground_t', String(gElapsed)); } catch (e) {}
    if (Math.abs(groundH() - gDrawn) >= 0.4) drawGround();
    if (gElapsed >= GROUND_SECS + 4) clearInterval(gTimer);
  }, 2000);

  /* ---------- toggle ---------- */
  var btn = document.createElement('button');
  btn.id = 'ig-xmas-toggle';
  btn.type = 'button';
  btn.textContent = '\u2744';
  btn.setAttribute('aria-label', 'Toggle Christmas snow');
  btn.title = 'Toggle snow';
  wrap.appendChild(btn);

  function setOff(v) {
    off = v;
    btn.classList.toggle('is-off', off);
    var imgs = wrap.querySelectorAll('.ig-xmas-img');
    for (var i = 0; i < imgs.length; i++) imgs[i].style.display = off ? 'none' : '';
    canvas.style.display = off ? 'none' : '';
    if (layer) layer.style.display = off ? 'none' : '';
    ground.style.display = off ? 'none' : '';
    if (off) stop(); else start();
    try { localStorage.setItem('ig_xmas_off', off ? '1' : '0'); } catch (e) {}
  }
  btn.addEventListener('click', function () { setOff(!off); });

  window.addEventListener('resize', function () { if (!off) resize(); });
  window.addEventListener('load', function () { if (!off) scan(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else if (!off) start();
  });

  resize();
  setOff(off);
})();
