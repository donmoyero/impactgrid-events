/* ImpactGrid Events — physically-inspired seasonal snowfall
 *
 * Features:
 * - Layered flakes with varied size, mass, fall speed, rotation and opacity.
 * - Wind drift, gusts, turbulence and gentle lateral sway.
 * - Snow catches on visible horizontal surfaces and accumulates in uneven drifts.
 * - Drifts settle and avalanche sideways instead of growing as rigid flat lines.
 * - Snow also accumulates along the bottom of the document.
 * - Drifts are page-positioned and only measured about once a second (never per frame or on scroll),
 *   so the browser scrolls them natively with the page: no scroll lag.
 * - One shared toggle; respects prefers-reduced-motion.
 *
 * Preview outside the season with ?xmas=1.
 */
(function () {
  'use strict';

  var CONFIG = {
    maxFlakes: 190,
    maxSurfaces: 36,
    maxPileCanvases: 60,
    maxSurfaceElements: 260,
    binWidth: 4,
    maxDrift: 15,
    scanEvery: 1100,
    showSantaCap: true,
    seasonOnly: true
  };

  var date = new Date();
  var inSeason = date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);
  var force = /(?:\?|&)xmas=1(?:&|$)/.test(location.search);
  if (CONFIG.seasonOnly && !inSeason && !force) return;

  var reduced = !!(window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var disabled = false;
  try { disabled = localStorage.getItem('ig_xmas_off') === '1'; } catch (e) {}

  var style = document.createElement('style');
  style.textContent =
    '#ig-xmas-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9990}' +
    '#ig-xmas-piles{position:absolute;left:0;top:0;width:100%;height:0;overflow:hidden;pointer-events:none;z-index:500}' +
    '#ig-xmas-piles canvas{position:absolute;pointer-events:none;display:block}' +
    '#ig-xmas-toggle{position:fixed;left:14px;bottom:96px;width:38px;height:38px;border-radius:50%;' +
      'border:1px solid rgba(120,150,190,.5);background:rgba(255,255,255,.92);color:#41658f;' +
      'font-size:19px;line-height:1;cursor:pointer;z-index:9993;box-shadow:0 2px 9px rgba(0,0,0,.16);padding:0}' +
    '#ig-xmas-toggle.is-off{opacity:.55}' +
    '.ig-xmas-cap{position:fixed;pointer-events:none;z-index:1101;display:none;transform:rotate(-16deg);' +
      'transform-origin:70% 100%;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}';
  document.head.appendChild(style);

  var root = document.createElement('div');
  root.id = 'ig-xmas-root';
  root.setAttribute('aria-hidden', 'true');
  document.body.appendChild(root);

  var canvas = document.createElement('canvas');
  canvas.id = 'ig-xmas-snow';
  root.appendChild(canvas);
  var ctx = canvas.getContext('2d', { alpha: true });

  var pileLayer = document.createElement('div');
  pileLayer.id = 'ig-xmas-piles';
  pileLayer.setAttribute('aria-hidden', 'true');
  document.documentElement.appendChild(pileLayer);

  var toggle = document.createElement('button');
  toggle.id = 'ig-xmas-toggle';
  toggle.type = 'button';
  toggle.textContent = '\u2744';
  toggle.setAttribute('aria-label', 'Toggle Christmas snow');
  toggle.title = 'Toggle snow';
  root.appendChild(toggle);

  var cap = null;
  if (CONFIG.showSantaCap) {
    cap = document.createElement('div');
    cap.className = 'ig-xmas-cap';
    cap.innerHTML =
      '<svg viewBox="0 0 42 36" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M4 26 Q5 8 23 5 Q36 3 39 21 Q29 12 25 27 Z" fill="#d32f2f"/>' +
      '<path d="M4 26 Q10 12 23 5 Q14 12 12 27Z" fill="#b71c1c" opacity=".55"/>' +
      '<rect x="1" y="24" width="27" height="9" rx="4.5" fill="#fff"/>' +
      '<circle cx="38" cy="21" r="4.8" fill="#fff"/></svg>';
    root.appendChild(cap);
  }

  var width = 0, height = 0, dpr = 1;
  var flakes = [], surfaces = [], pileMap = new Map();
  var raf = 0, running = false, previousTime = 0, elapsed = 0, lastScan = 0;
  var wind = 0, windTarget = 0, gustClock = 0;

  function rand(min, max) { return min + Math.random() * (max - min); }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function makeFlake(initial) {
    var depth = Math.pow(Math.random(), 0.72);
    return {
      x: rand(-10, width + 10),
      y: initial ? rand(-height, height) : rand(-55, -8),
      depth: depth,
      radius: 0.55 + depth * 2.35,
      mass: 0.35 + depth * 1.4,
      vy: 0.35 + depth * 1.65,
      vx: rand(-0.18, 0.18),
      sway: rand(0.18, 0.8) * (Math.random() < 0.5 ? -1 : 1),
      phase: rand(0, Math.PI * 2),
      rotation: rand(0, Math.PI * 2),
      spin: rand(-0.018, 0.018),
      opacity: 0.35 + depth * 0.6,
      crystal: Math.random() < 0.18,
      wobble: rand(0.7, 1.5)
    };
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.min(CONFIG.maxFlakes, Math.max(45, Math.round(width / 8)));
    while (flakes.length < count) flakes.push(makeFlake(true));
    if (flakes.length > count) flakes.length = count;
    scanSurfaces();
    repositionPiles();
  }

  function updateCap() {
    if (!cap) return;
    var logo = document.querySelector('#navLogo .logo-img') ||
      document.querySelector('.mob-topbar-logo img') ||
      document.querySelector('#navLogo');
    if (!logo) { cap.style.display = 'none'; return; }
    var r = logo.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || r.bottom < 0 || r.top > height) {
      cap.style.display = 'none'; return;
    }
    var w = Math.max(22, r.width * 0.8), h = w * 36 / 42;
    cap.style.width = w + 'px';
    cap.style.height = h + 'px';
    cap.style.left = (r.left - w * 0.12) + 'px';
    cap.style.top = (r.top - h * 0.68) + 'px';
    cap.style.display = 'block';
  }

  var SELECTOR =
    'img,button,.btn,[role="button"],h1,h2,h3,footer,section,article,' +
    '[class*="card"],[class*="tile"],[class*="panel"],[class*="box"],' +
    '[class*="step"],[class*="stat"],[class*="service"],[class*="event"],' +
    '[class*="feature"],[class*="testimonial"],[class*="newsletter"]';

  function getPile(el, w, kind) {
    var p = pileMap.get(el);
    var bins = Math.max(1, Math.ceil(w / CONFIG.binWidth));
    if (p && Math.abs(p.width - w) > 8) {
      if (p.canvas && p.canvas.parentNode) p.canvas.parentNode.removeChild(p.canvas);
      pileMap.delete(el);
      p = null;
    }
    if (!p) {
      p = {
        el: el, width: w, bins: new Float32Array(bins), count: bins,
        canvas: null, g: null, dirty: false, dpr: dpr, kind: kind || 'element',
        seed: Math.random() * 100
      };
      pileMap.set(el, p);
    }
    return p;
  }

  // Drifts live in page coordinates, so they only make sense on elements that scroll with the
  // page. Skip anything inside a fixed/sticky bar or an inner scroll container.
  function movesWithPage(el, cache) {
    var chain = [], n = el, verdict = true;
    while (n && n !== document.body && n !== document.documentElement) {
      if (cache.has(n)) { verdict = cache.get(n); break; }
      var cs = getComputedStyle(n);
      if (cs.position === 'fixed' || cs.position === 'sticky' ||
          /(auto|scroll)/.test(cs.overflowY) || /(auto|scroll)/.test(cs.overflowX)) { verdict = false; chain.push(n); break; }
      chain.push(n);
      n = n.parentElement;
    }
    for (var i = 0; i < chain.length; i++) cache.set(chain[i], verdict);
    return verdict;
  }

  function scanSurfaces() {
    lastScan = Date.now();
    var found = [], list = document.querySelectorAll(SELECTOR), cache = new Map();
    for (var i = 0; i < list.length && found.length < CONFIG.maxSurfaceElements; i++) {
      var el = list[i];
      if (el.closest('#ig-xmas-root,#ig-xmas-piles,#mainNav,#ig-mob-topbar,[role="dialog"],[class*="modal"]')) continue;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' ||
          parseFloat(cs.opacity) === 0 || cs.position === 'fixed') continue;
      if (!movesWithPage(el, cache)) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 70 || r.width > width * 1.25 || r.height < 18 ||
          r.bottom < 0 || r.top > height || r.right < 0 || r.left > width) continue;
      // Keep broad, mostly horizontal tops; avoid treating every nested text element as a ledge.
      if (el.children.length > 5 && !/card|tile|panel|box|section|article/i.test(el.className || '')) continue;
      found.push({ el: el, pile: getPile(el, r.width), top: r.top, left: r.left, right: r.right });
    }
    // Prefer the uppermost candidate where nested elements overlap.
    found.sort(function (a, b) { return a.top - b.top; });
    surfaces = found.slice(0, CONFIG.maxSurfaces);
    repositionPiles();
  }

  function createPileCanvas(p) {
    if (p.canvas) return;
    if (pileLayer.childNodes.length >= CONFIG.maxPileCanvases) return;
    var c = document.createElement('canvas');
    var h = CONFIG.maxDrift + 10;
    p.dpr = dpr;
    c.width = Math.ceil(p.width * dpr);
    c.height = Math.ceil(h * dpr);
    c.style.width = p.width + 'px';
    c.style.height = h + 'px';
    pileLayer.appendChild(c);
    p.canvas = c;
    p.g = c.getContext('2d');
    p.dirty = true;
    positionPile(p);
  }

  // Height of the page content itself. Measured from <body>, not from the document, so the
  // snow layer can never make the page taller (the layer is clipped to this height too).
  function pageBottom() {
    var r = document.body.getBoundingClientRect();
    return Math.max(0, Math.round(r.bottom + (window.pageYOffset || 0)));
  }

  function setPos(c, left, top) {
    left = Math.round(left); top = Math.round(top);
    if (c._l !== left) { c.style.left = left + 'px'; c._l = left; }
    if (c._t !== top) { c.style.top = top + 'px'; c._t = top; }
  }

  function positionPile(p) {
    if (!p.canvas) return;
    if (p.kind === 'ground') {
      setPos(p.canvas, 0, pageBottom() - (CONFIG.maxDrift + 10));
      return;
    }
    if (!document.documentElement.contains(p.el)) return;
    var r = p.el.getBoundingClientRect();
    setPos(p.canvas, r.left + (window.pageXOffset || 0),
      r.top + (window.pageYOffset || 0) - CONFIG.maxDrift - 8);
  }

  function repositionPiles() {
    pileLayer.style.height = pageBottom() + 'px';
    pileMap.forEach(function (p) {
      if (p.kind !== 'ground' && !document.documentElement.contains(p.el)) {
        if (p.canvas && p.canvas.parentNode) p.canvas.parentNode.removeChild(p.canvas);
        pileMap.delete(p.el);
        return;
      }
      positionPile(p);
    });
  }

  function addSnow(p, index, amount) {
    var spread = Math.max(1, Math.round(1 + amount * 0.8));
    for (var k = -spread; k <= spread; k++) {
      var j = index + k;
      if (j < 0 || j >= p.count) continue;
      var distance = Math.abs(k) / (spread + 0.5);
      var weight = Math.exp(-distance * distance * 2.2);
      p.bins[j] = Math.min(CONFIG.maxDrift, p.bins[j] + amount * weight);
    }
    // Repeated micro-avalanches make steep heaps relax and spread to their neighbours.
    for (var pass = 0; pass < 2; pass++) {
      for (var n = Math.max(0, index - 3); n <= Math.min(p.count - 1, index + 3); n++) {
        var left = n > 0 ? n - 1 : n;
        var right = n < p.count - 1 ? n + 1 : n;
        if (p.bins[n] - p.bins[left] > 1.15) {
          var spillL = (p.bins[n] - p.bins[left] - 1.15) * 0.18;
          p.bins[n] -= spillL; p.bins[left] += spillL;
        }
        if (p.bins[n] - p.bins[right] > 1.15) {
          var spillR = (p.bins[n] - p.bins[right] - 1.15) * 0.18;
          p.bins[n] -= spillR; p.bins[right] += spillR;
        }
      }
    }
    p.dirty = true;
  }

  function drawPile(p) {
    if (!p.canvas) createPileCanvas(p);
    if (!p.canvas) { p.dirty = false; return; }
    var g = p.g, w = p.width, h = CONFIG.maxDrift + 10;
    var bw = w / p.count, base = h - 2;
    g.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
    g.clearRect(0, 0, w, h);

    // Soft blue-grey contact shadow beneath the snow lip.
    g.beginPath();
    g.moveTo(0, base);
    for (var i = 0; i < p.count; i++) {
      var x = (i + 0.5) * bw;
      var rough = Math.sin(i * 0.63 + p.seed) * 0.45 + Math.sin(i * 1.71 + p.seed) * 0.22;
      var y = base - Math.max(0, p.bins[i] + rough);
      if (i === 0) g.lineTo(x, y);
      else g.lineTo(x, y);
    }
    g.lineTo(w, base);
    g.closePath();
    g.fillStyle = 'rgba(115,145,184,0.24)';
    g.shadowColor = 'rgba(89,116,154,0.28)';
    g.shadowBlur = 4;
    g.fill();
    g.shadowBlur = 0;

    // Main snow body with a softly rounded, irregular upper contour.
    g.beginPath();
    g.moveTo(0, base);
    for (var j = 0; j < p.count; j++) {
      var xx = (j + 0.5) * bw;
      var noise = Math.sin(j * 0.57 + p.seed) * 0.35 + Math.sin(j * 1.33 + p.seed * 2) * 0.2;
      var yy = base - Math.max(0, p.bins[j] + noise);
      g.lineTo(xx, yy);
    }
    g.lineTo(w, base);
    g.closePath();
    var grad = g.createLinearGradient(0, base - CONFIG.maxDrift, 0, base);
    grad.addColorStop(0, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.55, 'rgba(247,250,255,0.97)');
    grad.addColorStop(1, 'rgba(226,235,248,0.98)');
    g.fillStyle = grad;
    g.fill();

    // Tiny crystalline highlights along the surface.
    g.fillStyle = 'rgba(255,255,255,0.8)';
    for (var q = 0; q < p.count; q += 5) {
      if (p.bins[q] > 2 && Math.random() > 0.45) {
        var qx = (q + 0.5) * bw;
        var qy = base - p.bins[q] - 1;
        g.fillRect(qx, qy, 1.2, 1.2);
      }
    }
    p.dirty = false;
  }

  function currentSurfaces() {
    var out = [];
    for (var i = 0; i < surfaces.length; i++) {
      var s = surfaces[i];
      if (!document.documentElement.contains(s.el)) continue;
      var r = s.el.getBoundingClientRect();
      if (r.width < 70 || r.bottom < 0 || r.top > height || r.right < 0 || r.left > width) continue;
      s.top = r.top; s.left = r.left; s.right = r.right;
      out.push(s);
    }
    return out;
  }

  function drawFlake(f) {
    var r = f.radius;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rotation);
    ctx.globalAlpha = f.opacity;
    if (f.crystal && f.depth > 0.55) {
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = Math.max(0.45, r * 0.22);
      ctx.lineCap = 'round';
      for (var a = 0; a < 3; a++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-r * 1.8, 0); ctx.lineTo(r * 1.8, 0);
        ctx.moveTo(-r * 0.8, 0); ctx.lineTo(-r * 1.25, -r * 0.55);
        ctx.moveTo(-r * 0.8, 0); ctx.lineTo(-r * 1.25, r * 0.55);
        ctx.moveTo(r * 0.8, 0); ctx.lineTo(r * 1.25, -r * 0.55);
        ctx.moveTo(r * 0.8, 0); ctx.lineTo(r * 1.25, r * 0.55);
        ctx.stroke();
      }
    } else {
      var glow = ctx.createRadialGradient(-r * 0.25, -r * 0.3, 0, 0, 0, r * 1.8);
      glow.addColorStop(0, 'rgba(255,255,255,1)');
      glow.addColorStop(0.55, 'rgba(255,255,255,0.9)');
      glow.addColorStop(1, 'rgba(215,229,250,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function animate(now) {
    if (!running) return;
    var dt = previousTime ? clamp((now - previousTime) / 16.67, 0.35, 2.5) : 1;
    previousTime = now;
    elapsed += dt;
    if (Date.now() - lastScan > CONFIG.scanEvery) scanSurfaces();

    gustClock += dt;
    if (gustClock > rand(150, 280)) {
      windTarget = rand(-0.95, 0.95);
      gustClock = 0;
    }
    wind += (windTarget - wind) * 0.0035 * dt;
    var breeze = Math.sin(elapsed * 0.003) * 0.18 + Math.sin(elapsed * 0.0011) * 0.12;
    var ledges = currentSurfaces();

    ctx.clearRect(0, 0, width, height);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i], oldY = f.y, oldX = f.x;
      f.phase += (0.012 + f.depth * 0.012) * dt;
      var air = wind + breeze + Math.sin(f.phase * f.wobble) * 0.22;
      f.vx += (air * 0.018 - f.vx * 0.012) * dt;
      f.x += (f.vx + Math.sin(f.phase) * f.sway * 0.18) * dt;
      f.y += f.vy * (0.72 + f.mass * 0.22) * dt;
      f.rotation += f.spin * dt;

      var landed = false;
      for (var j = 0; j < ledges.length; j++) {
        var L = ledges[j];
        if (f.x < L.left || f.x > L.right) continue;
        var bin = clamp(Math.floor((f.x - L.left) / (L.pile.width / L.pile.count)), 0, L.pile.count - 1);
        var surfaceY = L.top - L.pile.bins[bin];
        if (oldY <= surfaceY && f.y >= surfaceY && f.y - oldY < 14) {
          // A small proportion of light flakes are carried onward by turbulence.
          if (f.depth > 0.16 && Math.random() < 0.88) {
            var amount = 0.22 + f.depth * 0.62;
            addSnow(L.pile, bin, amount);
          }
          landed = true;
          break;
        }
      }

      if (!landed && f.y > height + 8) {
        // The document floor is a real accumulation surface, not an endless respawn edge.
        var groundHeight = pageBottom();
        var pageY = f.y + window.pageYOffset;
        if (pageY >= groundHeight - 3) {
          var ground = getPile(document.body, width, 'ground');
          if (ground.count !== Math.ceil(width / CONFIG.binWidth)) {
            ground.count = Math.ceil(width / CONFIG.binWidth);
            ground.bins = new Float32Array(ground.count);
          }
          var groundBin = clamp(Math.floor(f.x / (width / ground.count)), 0, ground.count - 1);
          addSnow(ground, groundBin, 0.18 + f.depth * 0.45);
        }
        landed = true;
      }

      if (landed || f.y > height + 30 || f.x < -35 || f.x > width + 35) {
        flakes[i] = makeFlake(false);
      } else {
        drawFlake(f);
      }
    }

    pileMap.forEach(function (p) {
      if (p.dirty) drawPile(p);
    });
    raf = requestAnimationFrame(animate);
  }

  function start() {
    if (running || reduced || disabled) return;
    running = true;
    previousTime = 0;
    raf = requestAnimationFrame(animate);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    ctx.clearRect(0, 0, width, height);
  }

  function setDisabled(value) {
    disabled = value;
    toggle.classList.toggle('is-off', disabled);
    canvas.style.display = disabled ? 'none' : '';
    pileLayer.style.display = disabled ? 'none' : '';
    if (cap) cap.style.display = disabled ? 'none' : '';
    if (disabled) stop(); else start();
    try { localStorage.setItem('ig_xmas_off', disabled ? '1' : '0'); } catch (e) {}
  }

  toggle.addEventListener('click', function () { setDisabled(!disabled); });
  window.addEventListener('resize', resize, { passive: true });
  var scrollTimer = 0;
  window.addEventListener('scroll', function () {
    updateCap();
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(scanSurfaces, 160);
  }, { passive: true });
  window.addEventListener('load', function () {
    scanSurfaces();
    repositionPiles();
    updateCap();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (!disabled) start();
  });

  resize();
  updateCap();
  setDisabled(disabled);
  // Reposition the logo decoration without polling continuously.
  window.setInterval(updateCap, 900);
})();
