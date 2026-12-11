/* ImpactGrid Christmas decoration
 * Snowfall + twinkling top lights + optional corner images.
 * Active 1 Dec - 6 Jan. Preview any time with ?xmas=1 in the URL.
 */
(function () {
  'use strict';

  // ---- CONFIG -------------------------------------------------------------
  // Add real Christmas images here (Cloudinary URLs, transparent PNG best).
  // side: 'left' or 'right'. width: px on desktop.
  var IMAGES = [
    // { src: 'https://res.cloudinary.com/YOUR_CLOUD/image/upload/holly-left.png',  side: 'left',  width: 220 },
    // { src: 'https://res.cloudinary.com/YOUR_CLOUD/image/upload/holly-right.png', side: 'right', width: 220 }
  ];
  var SHOW_LIGHTS = true;
  var MAX_FLAKES = 110;
  // -------------------------------------------------------------------------

  var now = new Date();
  var m = now.getMonth(), d = now.getDate();
  var inSeason = (m === 11) || (m === 0 && d <= 6);
  var force = /[?&]xmas=1/.test(location.search);
  if (!inSeason && !force) return;

  var off = false;
  try { off = localStorage.getItem('ig_xmas_off') === '1'; } catch (e) {}
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var style = document.createElement('style');
  style.textContent =
    '#ig-xmas-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9990}' +
    '#ig-xmas-lights{position:fixed;top:0;left:0;right:0;height:16px;pointer-events:none;z-index:9991;display:flex;justify-content:space-between;overflow:hidden}' +
    '#ig-xmas-lights i{display:block;width:7px;height:7px;border-radius:50%;margin-top:3px;animation:ig-twinkle 2.4s ease-in-out infinite}' +
    '@keyframes ig-twinkle{0%,100%{opacity:.35;transform:scale(.85)}50%{opacity:1;transform:scale(1.1)}}' +
    '.ig-xmas-img{position:fixed;bottom:0;pointer-events:none;z-index:9989;height:auto;opacity:.95}' +
    '.ig-xmas-img.left{left:0}.ig-xmas-img.right{right:0}' +
    '@media(max-width:768px){.ig-xmas-img{display:none}}' +
    '#ig-xmas-toggle{position:fixed;left:14px;bottom:14px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(120,150,190,.5);' +
    'background:rgba(255,255,255,.9);color:#4a6fa5;font-size:18px;line-height:1;cursor:pointer;z-index:9992;box-shadow:0 2px 8px rgba(0,0,0,.15);padding:0}' +
    '#ig-xmas-toggle.is-off{opacity:.55}' +
    '@media(prefers-reduced-motion:reduce){#ig-xmas-lights i{animation:none;opacity:.8}}';
  document.head.appendChild(style);

  var wrap = document.createElement('div');
  wrap.id = 'ig-xmas-root';
  document.body.appendChild(wrap);

  // Lights
  if (SHOW_LIGHTS) {
    var lights = document.createElement('div');
    lights.id = 'ig-xmas-lights';
    var colours = ['#e53935', '#43a047', '#fdd835', '#1e88e5', '#fb8c00'];
    var count = Math.ceil(window.innerWidth / 26);
    for (var i = 0; i < count; i++) {
      var b = document.createElement('i');
      var c = colours[i % colours.length];
      b.style.background = c;
      b.style.boxShadow = '0 0 8px 2px ' + c;
      b.style.animationDelay = ((i % 7) * 0.35) + 's';
      lights.appendChild(b);
    }
    wrap.appendChild(lights);
  }

  // Corner images
  IMAGES.forEach(function (o) {
    var img = document.createElement('img');
    img.className = 'ig-xmas-img ' + (o.side === 'right' ? 'right' : 'left');
    img.src = o.src;
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.style.width = (o.width || 200) + 'px';
    wrap.appendChild(img);
  });

  // Snow
  var canvas = document.createElement('canvas');
  canvas.id = 'ig-xmas-snow';
  canvas.setAttribute('aria-hidden', 'true');
  wrap.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, flakes = [], running = false, raf = null;

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.min(MAX_FLAKES, Math.round(W / 14));
    flakes = [];
    for (var i = 0; i < n; i++) flakes.push(make(true));
  }
  function make(anywhere) {
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : -10,
      r: 1 + Math.random() * 2.6,
      v: 0.5 + Math.random() * 1.2,
      s: Math.random() * Math.PI * 2,
      w: 0.4 + Math.random() * 0.8
    };
  }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.shadowColor = 'rgba(110,140,185,0.65)';
    ctx.shadowBlur = 3;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.s += 0.012;
      f.y += f.v;
      f.x += Math.sin(f.s) * f.w;
      if (f.y > H + 10) flakes[i] = make(false);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!running && !reduceMotion) { running = true; frame(); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); }

  // Toggle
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
    wrap.querySelectorAll('#ig-xmas-lights,.ig-xmas-img').forEach(function (el) {
      el.style.display = off ? 'none' : '';
    });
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
