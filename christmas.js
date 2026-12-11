/* ImpactGrid Christmas decoration
 * - Realistic snowfall that settles and piles up on cards, images, buttons and the footer
 * - Nativity scene (glowing, bright-and-dark) with hanging stockings at the bottom of the page
 * - Santa cap on the logo
 * - ❄ button (bottom-left) switches the snow off
 * Active 1 Dec - 6 Jan. Preview any time with ?xmas=1 in the URL.
 */
(function () {
  'use strict';

  // ---- CONFIG -------------------------------------------------------------
  // Optional real images in the bottom corners (Cloudinary URLs, transparent PNG best).
  var IMAGES = [
    // { src: 'https://res.cloudinary.com/YOUR_CLOUD/image/upload/holly-left.png',  side: 'left',  width: 220 },
    // { src: 'https://res.cloudinary.com/YOUR_CLOUD/image/upload/holly-right.png', side: 'right', width: 220 }
  ];
  var SHOW_SCENE = true;     // nativity scene + stockings at the bottom of the page
  var SHOW_CAP   = true;     // Santa cap on the logo
  var SHOW_PILES = true;     // snow settles on cards / images / buttons
  var MAX_FLAKES = 130;
  var MAX_PILE   = 11;       // tallest drift, px
  // -------------------------------------------------------------------------

  var now = new Date();
  var m = now.getMonth(), d = now.getDate();
  var inSeason = (m === 11) || (m === 0 && d <= 6);
  var force = /[?&]xmas=1/.test(location.search);
  if (!inSeason && !force) return;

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
    '.ig-xmas-cap{position:fixed;pointer-events:none;z-index:1101;display:none;transform:rotate(-16deg);transform-origin:70% 100%;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}' +
    '#ig-xmas-scene{position:relative;width:100%;height:clamp(200px,33vw,400px);overflow:hidden;background:#070d22;line-height:0;clear:both}' +
    '#ig-xmas-scene svg{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '#ig-xmas-scene .ig-cap-text{position:absolute;left:0;right:0;bottom:12px;text-align:center;line-height:1.2;pointer-events:none;' +
    'font:600 clamp(11px,1.3vw,14px) "DM Sans",system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.2em;text-transform:uppercase;' +
    'color:rgba(255,240,205,.92);text-shadow:0 1px 8px rgba(0,0,0,.65)}' +
    '@keyframes ig-glow{0%{opacity:.3;transform:scale(.88)}100%{opacity:1;transform:scale(1.1)}}' +
    '@keyframes ig-baby{0%{opacity:.35;transform:scale(.85)}100%{opacity:1;transform:scale(1.12)}}' +
    '@keyframes ig-rays{to{transform:rotate(360deg)}}' +
    '@keyframes ig-sway{from{transform:rotate(-3.5deg)}to{transform:rotate(3.5deg)}}' +
    '@keyframes ig-star{from{opacity:.7}to{opacity:1}}' +
    '.ig-glow{transform-box:fill-box;transform-origin:center;animation:ig-glow 6s ease-in-out infinite alternate}' +
    '.ig-babyglow{transform-box:fill-box;transform-origin:center;animation:ig-baby 6s ease-in-out infinite alternate}' +
    '.ig-rays{transform-box:view-box;transform-origin:450px 165px;animation:ig-rays 160s linear infinite}' +
    '.ig-sock{transform-box:fill-box;transform-origin:50% 0;animation:ig-sway 4.5s ease-in-out infinite alternate}' +
    '.ig-star{animation:ig-star 6s ease-in-out infinite alternate}' +
    '@media(prefers-reduced-motion:reduce){.ig-glow,.ig-babyglow,.ig-rays,.ig-sock,.ig-star{animation:none}.ig-glow,.ig-babyglow{opacity:.85}}';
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

  /* ---------- nativity scene + stockings ---------- */
  function sceneSVG() {
    var rays = '';
    for (var i = 0; i < 14; i++) {
      rays += '<polygon points="450,165 437,-160 463,-160" fill="#ffe9a8" transform="rotate(' + (i * (360 / 14)).toFixed(2) + ' 450 165)"/>';
    }
    var stars = [[70,40,1.4],[150,92,1],[230,30,1.2],[330,70,1],[560,38,1.2],[640,82,1],[730,28,1.4],[820,76,1.1],[860,32,1],[120,150,1],[780,150,1],[40,110,1],[880,120,1.1]]
      .map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="#fff" opacity=".8"/>'; }).join('');
    var berries = '<circle cx="30" cy="22" r="3.5" fill="#d32f2f"/><circle cx="82" cy="30" r="3.5" fill="#d32f2f"/><circle cx="145" cy="33" r="3.5" fill="#d32f2f"/><circle cx="205" cy="22" r="3.5" fill="#d32f2f"/>';
    function garland(extra) {
      return '<g' + (extra || '') + '>' +
        '<path d="M-10 8 Q110 52 240 14" stroke="#1f6b34" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        '<path d="M-10 8 Q110 52 240 14" stroke="#2f8f4a" stroke-width="2" fill="none" stroke-dasharray="3 7" stroke-linecap="round"/>' +
        berries +
        '<g transform="translate(51,25)"><g class="ig-sock"><use href="#igSock"/></g></g>' +
        '<g transform="translate(112,32)"><g class="ig-sock" style="animation-delay:-1.5s"><use href="#igSock"/></g></g>' +
        '<g transform="translate(176,28)"><g class="ig-sock" style="animation-delay:-3s"><use href="#igSock"/></g></g>' +
        '</g>';
    }
    return '<svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Nativity scene: Mary, Joseph and baby Jesus in a manger under a bright star">' +
      '<defs>' +
        '<radialGradient id="igG" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff6c8" stop-opacity="1"/><stop offset="25%" stop-color="#ffd36b" stop-opacity=".95"/><stop offset="60%" stop-color="#ff9f3a" stop-opacity=".35"/><stop offset="100%" stop-color="#ff9f3a" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="igSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d22"/><stop offset="1" stop-color="#22305f"/></linearGradient>' +
        '<linearGradient id="igSnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f8ff"/><stop offset="1" stop-color="#c3d1ea"/></linearGradient>' +
        '<g id="igSock"><rect x="-9" y="-2" width="18" height="30" rx="3" fill="#c62828"/><path d="M-9 22 Q-10 36 -22 40 Q-30 44 -24 52 Q-16 58 -6 50 Q10 42 9 26 Z" fill="#c62828"/><ellipse cx="-21" cy="48" rx="5" ry="4" fill="#fff"/><rect x="-11" y="-6" width="22" height="9" rx="4" fill="#fff"/></g>' +
      '</defs>' +
      '<rect width="900" height="300" fill="url(#igSky)"/>' + stars +
      '<g class="ig-glow"><circle cx="450" cy="165" r="250" fill="url(#igG)"/></g>' +
      '<g class="ig-rays" opacity=".2">' + rays + '</g>' +
      '<g class="ig-star"><circle cx="450" cy="55" r="20" fill="url(#igG)" opacity=".9"/><polygon points="450,20 457,48 485,55 457,62 450,90 443,62 415,55 443,48" fill="#fff7d1"/></g>' +
      '<path d="M0 236 Q150 208 300 230 T600 228 T900 224 V300 H0Z" fill="#26356a"/>' +
      '<path d="M0 252 Q220 228 450 246 T900 242 V300 H0Z" fill="url(#igSnow)"/>' +
      '<rect x="300" y="128" width="8" height="116" fill="#2a1d14"/><rect x="592" y="128" width="8" height="116" fill="#2a1d14"/>' +
      '<polygon points="262,138 450,70 638,138 630,148 450,86 270,148" fill="#1f150e"/>' +
      '<ellipse cx="450" cy="242" rx="200" ry="10" fill="#b8863a" opacity=".7"/>' +
      '<polygon points="408,200 492,200 482,226 418,226" fill="#6b4a2b"/>' +
      '<path d="M418 226 L406 246 M482 226 L494 246" stroke="#4a331d" stroke-width="6" stroke-linecap="round"/>' +
      '<g class="ig-babyglow"><circle cx="450" cy="190" r="46" fill="url(#igG)"/></g>' +
      '<path d="M412 202 Q430 186 450 192 Q470 186 488 202 Z" fill="#e0b04e"/>' +
      '<ellipse cx="452" cy="194" rx="24" ry="9" fill="#f6ead0"/><circle cx="434" cy="190" r="8" fill="#f3cfa6"/>' +
      /* Mary */
      '<path d="M345 242 Q350 192 366 174 Q372 168 380 174 Q394 192 398 242 Z" fill="#1d2d63"/>' +
      '<circle cx="372" cy="160" r="13" fill="#e3b88f"/>' +
      '<path d="M358 164 Q360 142 372 142 Q386 142 387 164 Q382 156 372 156 Q362 156 358 164 Z" fill="#2c4390"/>' +
      '<path d="M388 186 Q404 190 414 198" stroke="#1d2d63" stroke-width="7" stroke-linecap="round" fill="none"/>' +
      /* Joseph */
      '<path d="M508 242 L514 172 Q530 162 546 172 L552 242 Z" fill="#5b3c22"/>' +
      '<circle cx="530" cy="154" r="12" fill="#e3b88f"/>' +
      '<path d="M518 156 Q530 178 542 156 Q540 168 530 172 Q520 168 518 156Z" fill="#3a2615"/>' +
      '<path d="M517 152 Q530 136 543 152 Q535 146 530 146 Q522 146 517 152Z" fill="#3a2615"/>' +
      '<path d="M546 184 Q558 190 562 198" stroke="#5b3c22" stroke-width="7" stroke-linecap="round" fill="none"/>' +
      '<path d="M564 124 L566 244" stroke="#3a2615" stroke-width="4" stroke-linecap="round"/><path d="M564 126 Q564 112 576 114" stroke="#3a2615" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      garland('') + garland(' transform="translate(900,0) scale(-1,1)"') +
      '</svg>';
  }

  var sceneTries = 0;
  function placeScene() {
    if (!SHOW_SCENE || document.getElementById('ig-xmas-scene')) return;
    var foot = document.getElementById('ig-footer');
    /* wait briefly for nav.js to render the footer so the scene lands after it */
    if (foot && !foot.firstElementChild && sceneTries++ < 20) { setTimeout(placeScene, 250); return; }
    var sc = document.createElement('section');
    sc.id = 'ig-xmas-scene';
    sc.innerHTML = sceneSVG() + '<div class="ig-cap-text">Merry Christmas from ImpactGrid</div>';
    if (foot && foot.parentNode) foot.parentNode.insertBefore(sc, foot.nextSibling);
    else document.body.appendChild(sc);
  }
  placeScene();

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
  function positionCap() {
    if (!capEl) return;
    var t = document.querySelector('#navLogo .logo-img') || document.querySelector('.mob-topbar-logo img') || document.querySelector('#navLogo');
    if (!t) { capEl.style.display = 'none'; return; }
    var r = t.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || r.bottom < 0 || r.top > window.innerHeight) { capEl.style.display = 'none'; return; }
    var w = Math.max(22, r.width * 0.8), h = w * 36 / 42;
    capEl.style.width = w + 'px';
    capEl.style.height = h + 'px';
    capEl.style.left = (r.left - w * 0.12) + 'px';
    capEl.style.top = (r.top - h * 0.68) + 'px';
    capEl.style.display = 'block';
  }
  setInterval(positionCap, 800);
  window.addEventListener('resize', positionCap);
  positionCap();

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

  /* surfaces snow can settle on */
  var BIN = 5;
  var SEL = 'img,button,.btn,[class*="card"],[class*="tile"],[class*="btn"],footer,h1,h2,section,#ig-xmas-scene,[class*="box"],[class*="panel"]';
  var cand = [], lastScan = 0, piles = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;

  function scan() {
    lastScan = Date.now();
    var list = document.querySelectorAll(SEL), out = [];
    for (var i = 0; i < list.length && out.length < 250; i++) {
      var el = list[i];
      if (el.closest('#ig-xmas-root,#mainNav,#ig-mob-topbar,[role="dialog"],[class*="modal"]')) continue;
      var cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0 || cs.position === 'fixed') continue;
      out.push(el);
    }
    cand = out;
  }

  function frameLedges() {
    var out = [], seen = {};
    for (var i = 0; i < cand.length && out.length < 28; i++) {
      var el = cand[i], r = el.getBoundingClientRect();
      if (r.width < 90 || r.width > 1100 || r.height < 36) continue;
      if (r.top < 86 || r.top > H - 14 || r.right < 0 || r.left > W) continue;
      var key = Math.round(r.top / 10) + '_' + Math.round(r.left / 60);
      if (seen[key]) continue;
      seen[key] = 1;
      var n = Math.min(220, Math.ceil(r.width / BIN));
      var p = piles.get(el);
      if (!p || p.length !== n) { p = new Float32Array(n); piles.set(el, p); }
      out.push({ top: r.top, left: r.left, right: r.right, bins: p, n: n, bw: r.width / n });
    }
    return out;
  }

  function addSnow(L, b) {
    var wts = [0.12, 0.4, 1, 0.4, 0.12];
    for (var k = -2; k <= 2; k++) {
      var i = b + k;
      if (i < 0 || i >= L.n) continue;
      var edge = Math.min(1, (Math.min(i, L.n - 1 - i) + 1) / 6);
      L.bins[i] = Math.min(MAX_PILE * edge, L.bins[i] + 0.9 * wts[k + 2]);
    }
    /* slump: steep spikes spill sideways so drifts look natural */
    for (var j = Math.max(0, b - 2); j <= Math.min(L.n - 1, b + 2); j++) {
      [-1, 1].forEach(function (s) {
        var nb = j + s;
        if (nb < 0 || nb >= L.n) return;
        if (L.bins[j] - L.bins[nb] > 2.2) { L.bins[j] -= 0.3; L.bins[nb] += 0.3; }
      });
    }
  }

  function drawPile(L) {
    var has = false, i;
    for (i = 0; i < L.n; i++) { if (L.bins[i] > 0.25) { has = true; break; } }
    if (!has) return;
    ctx.beginPath();
    ctx.moveTo(L.left, L.top + 1.5);
    ctx.lineTo(L.left, L.top);
    var px = L.left, py = L.top;
    for (i = 0; i < L.n; i++) {
      var x = L.left + (i + 0.5) * L.bw, y = L.top - L.bins[i];
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      px = x; py = y;
    }
    ctx.lineTo(L.right, L.top);
    ctx.lineTo(L.right, L.top + 1.5);
    ctx.closePath();
    ctx.fill();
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
    if (Date.now() - lastScan > 1500) scan();

    var wind = Math.sin(tClock * 0.004) * 0.35 + Math.sin(tClock * 0.0011) * 0.25;
    var ledges = SHOW_PILES && piles ? frameLedges() : [];

    ctx.clearRect(0, 0, W, H);

    /* settle + draw drifts */
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.97)';
    ctx.shadowColor = 'rgba(110,140,185,0.6)';
    ctx.shadowBlur = 3;
    for (var q = 0; q < ledges.length; q++) drawPile(ledges[q]);
    ctx.restore();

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
          if (f.z > 0.35 && Math.random() < 0.55) addSnow(L, b);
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
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!running && !reduceMotion) { running = true; lastT = 0; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); }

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
    if (off) stop(); else start();
    try { localStorage.setItem('ig_xmas_off', off ? '1' : '0'); } catch (e) {}
  }
  btn.addEventListener('click', function () { setOff(!off); });

  window.addEventListener('resize', function () { if (!off) resize(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else if (!off) start();
  });

  resize();
  setOff(off);
})();
