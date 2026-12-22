/* ════════════════════════════════════════════════════════════════
   gallery-looks.js — named "Looks" for client galleries (Phase 4c)

   Loaded by BOTH event.html (renders a look) and admin.html (draws the
   look cards in the template editor), so a look is defined exactly once.

   A Look bundles: palette · typography · spacing/shape.
   A template stores only  look_id  (e.g. 'classic').  '' / missing =
   "Original" → the existing per-event-type skin (tpl-wedding, tpl-gala…)
   is left completely untouched, so nothing changes for old templates.

   How a look is applied (event.html → applyGalleryLook):
     · sets   <body data-look="classic">
     · injects one <style id="ig-look-css"> with rules scoped to
       body[data-look="classic"] — that selector is more specific than the
       .tpl-* skin rules, so it wins without touching them.
     · the page BACKGROUND still comes from the template's
       background_type / background_value (picking a look in the admin
       fills those in with the look's own background, and you can still
       change them afterwards).

   All font families used here are already loaded by event.html's
   Google Fonts link: Cormorant Garamond, DM Sans, DM Mono, Italiana,
   Syne, Nunito, Bebas Neue.

   TO ADD / TWEAK A LOOK: edit the GALLERY_LOOKS array below. Nothing
   else needs to change — the admin cards and the gallery both read it.
════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';

  var F_SERIF = "'Cormorant Garamond',serif";
  var F_SANS  = "'DM Sans',sans-serif";
  var F_MONO  = "'DM Mono',monospace";

  /* c  = palette  (bg is the suggested page background)
     f  = fonts    (head = titles/logo/gate title, body, label)
     s  = shape    (gap = px between photos, radius = px on photos,
                    wrap = max content width in px)                   */
  var GALLERY_LOOKS = [
    {
      id:'classic', label:'Classic', tagline:'Warm ivory · serif', mode:'light',
      c:{ bg:'#fbf7ef', bg2:'#f2eadb', card:'#ffffff', border:'#e7dcc6', border2:'#cfc09f',
          text:'#2b2218', text2:'#6a5a44', text3:'#a3927a', accent:'#a88a3d', accent2:'#bfa055', onAccent:'#ffffff' },
      f:{ head:F_SERIF, headWeight:500, headStyle:'normal', headCase:'none', headTrack:'.01em', body:F_SANS, label:F_MONO },
      s:{ gap:8, radius:4, wrap:1300 }
    },
    {
      id:'airy', label:'Airy', tagline:'Light · lots of space', mode:'light',
      c:{ bg:'#fdfdfb', bg2:'#f3f3ef', card:'#ffffff', border:'#ecece6', border2:'#d9d9d0',
          text:'#22232a', text2:'#6a6c78', text3:'#a3a5b0', accent:'#5f8171', accent2:'#6f9382', onAccent:'#ffffff' },
      f:{ head:F_SERIF, headWeight:300, headStyle:'normal', headCase:'none', headTrack:'.02em', body:F_SANS, label:F_MONO },
      s:{ gap:16, radius:2, wrap:1200 }
    },
    {
      id:'editorial', label:'Editorial', tagline:'Paper · fashion-mag caps', mode:'light',
      c:{ bg:'#f3f0ea', bg2:'#e9e5dc', card:'#fffefb', border:'#d9d4c8', border2:'#b9b3a4',
          text:'#111111', text2:'#55524a', text3:'#8f8b80', accent:'#111111', accent2:'#333333', onAccent:'#ffffff' },
      f:{ head:"'Italiana',serif", headWeight:400, headStyle:'normal', headCase:'uppercase', headTrack:'.08em', body:F_SANS, label:F_MONO },
      s:{ gap:2, radius:0, wrap:1400 }
    },
    {
      id:'cinematic', label:'Cinematic', tagline:'Black · gold · poster caps', mode:'dark',
      c:{ bg:'#0a0a0a', bg2:'#141414', card:'#181818', border:'#262626', border2:'#3a3a3a',
          text:'#f2efe8', text2:'#a8a49a', text3:'#6f6b62', accent:'#c8b304', accent2:'#dcc915', onAccent:'#0a0a0a' },
      f:{ head:"'Bebas Neue',sans-serif", headWeight:400, headStyle:'normal', headCase:'uppercase', headTrack:'.05em', body:F_SANS, label:F_MONO, heroSize:'clamp(38px,6vw,76px)' },
      s:{ gap:3, radius:2, wrap:1400 }
    },
    {
      id:'midnight', label:'Midnight', tagline:'Deep navy · bold sans', mode:'dark',
      c:{ bg:'#0d1020', bg2:'#151934', card:'#1a1f3d', border:'#262c52', border2:'#39407a',
          text:'#eef0ff', text2:'#a4abd6', text3:'#6d75a8', accent:'#5a68ff', accent2:'#7480ff', onAccent:'#ffffff' },
      f:{ head:"'Syne',sans-serif", headWeight:800, headStyle:'normal', headCase:'none', headTrack:'-.01em', body:F_SANS, label:F_MONO },
      s:{ gap:4, radius:8, wrap:1300 }
    },
    {
      id:'vibrant', label:'Vibrant', tagline:'Warm · rounded · playful', mode:'light',
      c:{ bg:'#fff7f1', bg2:'#ffe9d9', card:'#ffffff', border:'#f6d9c4', border2:'#eab99a',
          text:'#2a1408', text2:'#8a4a24', text3:'#b98a6a', accent:'#e8552d', accent2:'#f0703f', onAccent:'#ffffff' },
      f:{ head:"'Nunito',sans-serif", headWeight:900, headStyle:'normal', headCase:'none', headTrack:'0', body:"'Nunito',sans-serif", label:F_MONO },
      s:{ gap:8, radius:14, wrap:1300 }
    },
    {
      id:'noir', label:'Noir', tagline:'Pure black · fine serif', mode:'dark',
      c:{ bg:'#000000', bg2:'#0c0c0c', card:'#111111', border:'#222222', border2:'#383838', text:'#ffffff', text2:'#b5b5b5', text3:'#777777', accent:'#ffffff', accent2:'#e2e2e2', onAccent:'#000000' },
      f:{ head:F_SERIF, headWeight:300, headStyle:'normal', headCase:'none', headTrack:'.04em', body:F_SANS, label:F_MONO },
      s:{ gap:6, radius:0, wrap:1500 }
    },
    {
      id:'linen', label:'Linen', tagline:'Soft stone · gallery caps', mode:'light',
      c:{ bg:'#ece7df', bg2:'#e3ddd2', card:'#f8f5ef', border:'#d6cec0', border2:'#bcb2a0', text:'#2c2924', text2:'#5f594f', text3:'#918a7e', accent:'#6b5d4a', accent2:'#80705a', onAccent:'#ffffff' },
      f:{ head:"'Italiana',serif", headWeight:400, headStyle:'normal', headCase:'uppercase', headTrack:'.12em', body:F_SANS, label:F_MONO },
      s:{ gap:14, radius:0, wrap:1200 }
    },
    {
      id:'forest', label:'Forest', tagline:'Deep green · cream serif', mode:'dark',
      c:{ bg:'#0f1a15', bg2:'#16251e', card:'#1b2d24', border:'#27402f', border2:'#3a5a46', text:'#f1ecdd', text2:'#b7c0ae', text3:'#7d8b79', accent:'#cdb98a', accent2:'#dcc99b', onAccent:'#10190f' },
      f:{ head:F_SERIF, headWeight:500, headStyle:'normal', headCase:'none', headTrack:'.01em', body:F_SANS, label:F_MONO },
      s:{ gap:8, radius:6, wrap:1300 }
    },
    {
      id:'blush', label:'Blush', tagline:'Rose · soft and romantic', mode:'light',
      c:{ bg:'#fbf1f0', bg2:'#f6e3e1', card:'#fffafa', border:'#efd6d4', border2:'#e0b9b7', text:'#3a2224', text2:'#7a5457', text3:'#ab888a', accent:'#a9535f', accent2:'#bd6974', onAccent:'#ffffff' },
      f:{ head:F_SERIF, headWeight:500, headStyle:'normal', headCase:'none', headTrack:'.01em', body:F_SANS, label:F_MONO },
      s:{ gap:10, radius:10, wrap:1250 }
    },
    {
      id:'lumen', label:'Lumen', tagline:'Warm black · bold serif', mode:'dark',
      c:{ bg:'#0e0c0b', bg2:'#191614', card:'#191614', border:'#2a2622', border2:'#5f584f', text:'#f2f0ec', text2:'#a8a096', text3:'#7d766c', accent:'#f2f0ec', accent2:'#e3dfd8', onAccent:'#191614' },
      f:{ head:"Georgia,'Times New Roman',serif", headWeight:700, headStyle:'normal', headCase:'none', headTrack:'-.02em', body:"system-ui,-apple-system,'Segoe UI',Roboto,sans-serif", label:F_MONO },
      s:{ gap:16, radius:4, wrap:1160 }
    },
    {
      id:'lumen-studio', page:'lumen', label:'Lumen Studio', tagline:'Lumen page layout', mode:'dark',
      c:{ bg:'#0e0c0b', bg2:'#191614', card:'#191614', border:'#2a2622', border2:'#5f584f', text:'#f2f0ec', text2:'#a8a096', text3:'#7d766c', accent:'#f2f0ec', accent2:'#e3dfd8', onAccent:'#191614' },
      f:{ head:"Georgia,'Times New Roman',serif", headWeight:700, headStyle:'normal', headCase:'none', headTrack:'-.02em', body:"system-ui,-apple-system,'Segoe UI',Roboto,sans-serif", label:F_MONO },
      s:{ gap:16, radius:4, wrap:1160 }
    },
    {
      id:'cimaise', label:'Cimaise', tagline:'White · classic serif', mode:'light',
      c:{ bg:'#ffffff', bg2:'#f5f5f5', card:'#ffffff', border:'#ececec', border2:'#d4d4d4', text:'#111111', text2:'#5f6368', text3:'#9a9da1', accent:'#111111', accent2:'#333333', onAccent:'#ffffff' },
      f:{ head:"'EB Garamond','Cormorant Garamond',serif", headWeight:600, headStyle:'normal', headCase:'none', headTrack:'0', body:F_SANS, label:F_SANS },
      s:{ gap:32, radius:0, wrap:1280 }
    },
    {
      id:'picpeak', label:'PicPeak', tagline:'Off-white · clean grid', mode:'light',
      c:{ bg:'#fafafa', bg2:'#f0f0f0', card:'#ffffff', border:'#e5e5e5', border2:'#d4d4d4', text:'#171717', text2:'#525252', text3:'#8a8a8a', accent:'#5c8762', accent2:'#4c7352', onAccent:'#ffffff' },
      f:{ head:F_SANS, headWeight:600, headStyle:'normal', headCase:'none', headTrack:'-.01em', body:F_SANS, label:F_SANS },
      s:{ gap:12, radius:8, wrap:1280 }
    }
  ];

  /* PicPeak page layouts (adapted from PicPeak, MIT, see PICPEAK-LICENSE.txt).
     Photo cards, selection, saving and the viewer stay the gallery's own. */
  var PP = GALLERY_LOOKS.filter(function(l){ return l.id === 'picpeak'; })[0];
  [['grid','Grid','Even squares'],['masonry','Masonry','Full photos in columns'],
   ['mosaic','Mosaic','Large and small tiles'],['carousel','Carousel','One photo at a time']].forEach(function(x){
    GALLERY_LOOKS.push({ id:'pp-' + x[0], page:'pp-' + x[0], label:'PicPeak ' + x[1], tagline:x[2], mode:PP.mode, c:PP.c, f:PP.f, s:PP.s });
  });

  function ppCSS(look){
    var G = 'body[data-look="' + look.id + '"] #photoGrid.photo-grid';
    var on = G + ':not([style*="display: none"])';
    var card = G + ' .photo-card', img = card + ' img';
    var fit = img + '{width:100%;height:100%;object-fit:cover;display:block;}';
    var base = card + '{box-sizing:border-box;position:relative;margin:0;width:auto;height:auto;min-height:0;flex:none;overflow:hidden;cursor:pointer;transform:none;}';
    var wide = G + ' .empty-state{grid-column:1/-1;column-span:all;flex:0 0 100%;}';
    var css = {
      'pp-grid': [on + '{display:grid !important;grid-template-columns:repeat(4,1fr);gap:12px;}', card + '{aspect-ratio:1;}', fit,
        '@media (max-width:1023px){' + on + '{grid-template-columns:repeat(3,1fr);}}',
        '@media (max-width:639px){' + on + '{grid-template-columns:repeat(2,1fr);gap:8px;}}'],
      'pp-masonry': [on + '{display:block !important;columns:4;column-gap:12px;}',
        card + '{display:block;width:100%;aspect-ratio:auto;margin:0 0 12px;break-inside:avoid;}',
        img + '{width:100%;height:auto;display:block;}',
        '@media (max-width:1023px){' + on + '{columns:3;}}', '@media (max-width:639px){' + on + '{columns:2;column-gap:8px;}}'],
      'pp-mosaic': [on + '{display:grid !important;grid-template-columns:repeat(4,1fr);grid-auto-rows:minmax(0,1fr);grid-auto-flow:dense;gap:8px;}',
        card + '{aspect-ratio:1;grid-column:span 1;grid-row:span 1;}',
        card + ':nth-child(7n+1){grid-column:span 2;grid-row:span 2;}', fit,
        '@media (max-width:639px){' + on + '{grid-template-columns:repeat(2,1fr);}}'],
      'pp-carousel': [on + '{display:flex !important;gap:0;overflow-x:auto;scroll-snap-type:x mandatory;}',
        card + '{flex:0 0 100%;aspect-ratio:auto;height:70vh;scroll-snap-align:center;background:#000;}',
        img + '{width:100%;height:100%;object-fit:contain;display:block;transform:none;}',
        '.ig-pp-nav{display:flex;justify-content:center;gap:12px;margin-top:16px;}',
        '.ig-pp-nav button{font:inherit;padding:12px 28px;border-radius:99px;border:1px solid ' + look.c.border2 + ';background:' + look.c.card + ';color:' + look.c.text + ';cursor:pointer;}']
    }[look.page];
    return [base].concat(css, wide).join('\n');
  }

  function carouselButtons(on){
    var old = document.querySelector('.ig-pp-nav');
    if(old) old.parentNode.removeChild(old);
    var grid = document.getElementById('photoGrid');
    if(!on || !grid) return;
    var nav = document.createElement('div');
    nav.className = 'ig-pp-nav';
    [['Previous',-1],['Next',1]].forEach(function(x){
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = x[0];
      b.onclick = function(){ grid.scrollBy({ left:x[1] * grid.clientWidth, behavior:'smooth' }); };
      nav.appendChild(b);
    });
    grid.parentNode.insertBefore(nav, grid.nextSibling);
  }

  /* Own layouts in the spirit of Cimaise's styles (no Cimaise code). */
  var CM = GALLERY_LOOKS.filter(function(l){ return l.id === 'cimaise'; })[0];
  [['split','Magazine Split','Large and small, alternating','#ffffff'],['wall','Gallery Wall','Framed prints','#e8e5df'],
   ['polaroid','Polaroid','Instant prints','#d9d2c5'],['mono','Mono Grid','Black and white grid','#ffffff']].forEach(function(x){
    var c = Object.assign({}, CM.c, { bg:x[3] });
    GALLERY_LOOKS.push({ id:'cm-' + x[0], page:'cm-' + x[0], label:x[1], tagline:x[2], mode:'light', c:c, f:CM.f, s:CM.s });
  });

  function cmCSS(look){
    var G = 'body[data-look="' + look.id + '"] #photoGrid.photo-grid';
    var on = G + ':not([style*="display: none"])';
    var card = G + ' .photo-card', img = card + ' img';
    var cols = function(n, gap){ return on + '{display:grid !important;grid-template-columns:repeat(' + n + ',1fr);gap:' + gap + 'px;}'; };
    var fit = img + '{width:100%;height:100%;object-fit:cover;display:block;}';
    var base = card + '{box-sizing:border-box;position:relative;margin:0;width:auto;height:auto;min-height:0;flex:none;overflow:hidden;cursor:pointer;transform:none;border-radius:0;}';
    var wide = G + ' .empty-state{grid-column:1/-1;column-span:all;}';
    var phone = function(css){ return '@media (max-width:639px){' + css + '}'; };
    var css = {
      'cm-split': [cols(3, 16), card + '{aspect-ratio:1;grid-column:span 1;grid-row:span 1;}',
        card + ':nth-child(6n+1){grid-column:1 / span 2;grid-row:span 2;}',
        card + ':nth-child(6n+5){grid-column:2 / span 2;grid-row:span 2;}', fit,
        phone(cols(2, 8) + card + ':nth-child(n){grid-column:span 1;grid-row:span 1;}' + card + ':nth-child(3n+1){grid-column:1 / -1;}')],
      'cm-wall': [on + '{display:block !important;columns:3;column-gap:40px;}',
        card + '{display:block;width:100%;aspect-ratio:auto;margin:0 0 40px;break-inside:avoid;padding:18px;background:#fff;border:6px solid #1c1a18;box-shadow:0 10px 24px rgba(0,0,0,.22);}',
        img + '{width:100%;height:auto;display:block;}',
        '@media (max-width:1023px){' + on + '{columns:2;column-gap:20px;}' + card + '{margin-bottom:20px;padding:10px;border-width:4px;}}',
        phone(on + '{columns:1;}')],
      'cm-polaroid': [cols(4, 28), card + '{aspect-ratio:auto;padding:12px 12px 48px;background:#fff;box-shadow:0 6px 18px rgba(0,0,0,.2);transform:rotate(-1.5deg);}',
        card + ':nth-child(even){transform:rotate(1.5deg);}',
        img + '{width:100%;height:auto;aspect-ratio:1;object-fit:cover;display:block;}',
        '@media (max-width:1023px){' + cols(3, 20) + '}', phone(cols(2, 14) + card + '{padding:7px 7px 28px;}')],
      'cm-mono': [cols(4, 4), card + '{aspect-ratio:1;}', fit, img + '{filter:grayscale(1);transition:filter .3s;}',
        '@media (hover:hover){' + card + ':hover img{filter:none;}}', phone(cols(2, 3))]
    }[look.page];
    return [base].concat(css, wide).join('\n');
  }

  /* Story, Folio and Premium: simpler versions of PicPeak's layouts
     (MIT, see PICPEAK-LICENSE.txt), with a cover above the photos. */
  var SERIF = Object.assign({}, PP.f, { head:F_SERIF, headWeight:500 });
  [['story','Story','Cover, then large and paired photos','light','#faf8f5','#211d19'],
   ['folio','Folio','Title page and spacious album','light','#f4f4f1','#1c1c1a'],
   ['premium','Premium','Full-width cover on black','dark','#0b0b0b','#f5f2ec']].forEach(function(x){
    var c = Object.assign({}, PP.c, { bg:x[4], text:x[5] });
    if(x[3] === 'dark') Object.assign(c, { bg2:'#171717', card:'#171717', border:'#262626', border2:'#444444', text2:'#b8b3aa', text3:'#837e76', accent:'#d8c7a3', accent2:'#e5d7b8', onAccent:'#0b0b0b' });
    GALLERY_LOOKS.push({ id:'pc-' + x[0], page:'pc-' + x[0], label:x[1], tagline:x[2], mode:x[3], c:c, f:SERIF, s:PP.s });
  });

  function pcCSS(look){
    var S = 'body[data-look="' + look.id + '"]', c = look.c;
    var G = S + ' #photoGrid.photo-grid', on = G + ':not([style*="display: none"])';
    var card = G + ' .photo-card', img = card + ' img', H = S + ' .ig-cover';
    var base = [S + ' #slideshowWrap{display:none !important;}',
      H + ' h1{font-family:' + look.f.head + ';font-weight:500;font-size:clamp(36px,7vw,84px);line-height:1.1;margin:0;overflow-wrap:anywhere;}',
      H + ' img{display:block;width:100%;object-fit:cover;}',
      card + '{box-sizing:border-box;position:relative;margin:0;width:auto;height:auto;min-height:0;flex:none;overflow:hidden;cursor:pointer;transform:none;border-radius:0;}',
      G + ' .empty-state{grid-column:1/-1;column-span:all;}'];
    var css = {
      'pc-story': [H + '{position:relative;text-align:center;padding-top:72px;}', H + ' img{height:72vh;}', H + ' h1{padding:40px 20px 0;}',
        S + ' #galleryWrap{max-width:980px;}',
        on + '{display:grid !important;grid-template-columns:1fr 1fr;gap:20px;}',
        card + '{aspect-ratio:4/5;}', card + ':nth-child(3n+1){grid-column:1/-1;aspect-ratio:3/2;}',
        img + '{width:100%;height:100%;object-fit:cover;display:block;}',
        '@media (max-width:639px){' + on + '{gap:8px;}' + H + ' img{height:60vh;}}'],
      'pc-folio': [H + '{display:flex;flex-direction:column;align-items:center;text-align:center;padding:140px 20px 24px;gap:40px;}',
        H + ' img{max-width:760px;aspect-ratio:3/2;box-sizing:border-box;padding:14px;background:#fff;border:1px solid ' + c.border2 + ';}',
        on + '{display:block !important;columns:3;column-gap:32px;}',
        card + '{display:block;width:100%;aspect-ratio:auto;margin:0 0 32px;break-inside:avoid;}', img + '{width:100%;height:auto;display:block;}',
        '@media (max-width:1023px){' + on + '{columns:2;column-gap:14px;}' + card + '{margin-bottom:14px;}}'],
      'pc-premium': [H + '{position:relative;height:92vh;}', H + ' img{height:100%;}',
        H + ' h1{position:absolute;left:0;right:0;bottom:0;padding:120px 6vw 48px;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.75));}',
        S + ' #galleryWrap{max-width:none;padding-left:8px;padding-right:8px;}',
        on + '{display:block !important;columns:4;column-gap:6px;}',
        card + '{display:block;width:100%;aspect-ratio:auto;margin:0 0 6px;break-inside:avoid;}', img + '{width:100%;height:auto;display:block;}',
        '@media (max-width:1023px){' + on + '{columns:3;}}', '@media (max-width:639px){' + on + '{columns:2;}' + H + '{height:80vh;}}']
    }[look.page];
    return base.concat(css).join('\n');
  }

  var coverWatch = null;
  function cover(on){
    if(coverWatch){ coverWatch.disconnect(); coverWatch = null; }
    var old = document.querySelector('.ig-cover');
    if(old) old.parentNode.removeChild(old);
    var wrap = document.getElementById('galleryWrap'), grid = document.getElementById('photoGrid'), title = document.getElementById('galleryTitle');
    if(!on || !wrap || !grid || !title) return;
    var el = document.createElement('section');
    el.className = 'ig-cover';
    var pic = document.createElement('img'), name = document.createElement('h1');
    pic.alt = '';
    el.appendChild(pic); el.appendChild(name);
    wrap.parentNode.insertBefore(el, wrap);
    function fill(){
      name.textContent = title.textContent;
      var first = Array.prototype.filter.call(grid.querySelectorAll('.photo-card'), function(card){ return !card.querySelector('.video-play-badge'); })[0];
      var src = first ? first.querySelector('img').getAttribute('src') : '';
      if(src){ if(pic.getAttribute('src') !== src) pic.src = src; pic.style.display = ''; }
      else { pic.removeAttribute('src'); pic.style.display = 'none'; el.style.height = 'auto'; name.style.position = 'static'; name.style.color = 'inherit'; name.style.background = 'none'; return; }
      el.style.height = ''; name.style.position = ''; name.style.color = ''; name.style.background = '';
    }
    fill();
    coverWatch = new MutationObserver(fill);
    coverWatch.observe(grid, { childList:true });
    coverWatch.observe(title, { childList:true, characterData:true, subtree:true });
  }

  /* EB Garamond (Cimaise look) is not in the pages' own font links. */
  var font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=EB+Garamond:wght@500;600&display=swap';
  document.head.appendChild(font);

  /* Retired looks: hidden from the pickers, still defined so galleries already
     using one look the same. */
  var OLD = ['classic','airy','editorial','cinematic','midnight','vibrant','noir','linen','forest','blush','lumen','cimaise','picpeak'];
  GALLERY_LOOKS.forEach(function(l){ l.old = OLD.indexOf(l.id) !== -1; });

  var BY_ID = {};
  GALLERY_LOOKS.forEach(function(l){ BY_ID[l.id] = l; });

  function galleryLookById(id){ return id ? (BY_ID[id] || null) : null; }

  function rgba(hex, a){
    var h = String(hex).replace('#','');
    if(h.length === 3) h = h.replace(/(.)/g,'$1$1');
    var n = parseInt(h, 16);
    return 'rgba(' + ((n>>16)&255) + ',' + ((n>>8)&255) + ',' + (n&255) + ',' + a + ')';
  }

  /* Builds the scoped CSS for one look. Every rule starts with
     body[data-look="id"] so it can never leak onto other pages / skins. */
  function galleryLookCSS(look){
    if(!look) return '';
    var c = look.c, f = look.f, s = look.s;
    var S = 'body[data-look="' + look.id + '"]';
    var navBg = rgba(c.bg, .92);
    var R  = s.radius;
    var r2 = Math.max(R, Math.round(R * 1.6));
    var r3 = Math.max(R, Math.round(R * 2.4));
    var out = [];

    /* palette + shape tokens (the .tpl-* skins read these same variables) */
    out.push(S + '{'
      + '--bg:' + c.bg + ';--bg2:' + c.bg2 + ';--card:' + c.card + ';'
      + '--border:' + c.border + ';--border2:' + c.border2 + ';'
      + '--text:' + c.text + ';--text2:' + c.text2 + ';--text3:' + c.text3 + ';'
      + '--accent:' + c.accent + ';--accent2:' + c.accent2 + ';'
      + '--accent-dim:' + rgba(c.accent, .12) + ';--accent-glo:' + rgba(c.accent, .3) + ';'
      + '--r:' + R + 'px;--r2:' + r2 + 'px;--r3:' + r3 + 'px;'
      + 'color:' + c.text + ';font-family:' + f.body + ';}');

    /* typography */
    out.push(S + ' .nav-logo,' + S + ' .gallery-title,' + S + ' .gate-title,' + S + ' .hero-title{'
      + 'font-family:' + f.head + ';font-weight:' + f.headWeight + ';font-style:' + f.headStyle + ';'
      + 'text-transform:' + f.headCase + ';letter-spacing:' + f.headTrack + ';}');
    out.push(S + ' .hero-title em,' + S + ' .gate-title em{font-style:' + f.headStyle + ';}');
    if(f.heroSize) out.push(S + ' .hero-title{font-size:' + f.heroSize + ';}');
    out.push(S + ' .nav-event-name,' + S + ' .gate-sub{font-family:' + f.body + ';font-style:normal;color:' + c.text2 + ';}');
    out.push(S + ' .hero-label,' + S + ' .nav-code-badge,' + S + ' .gate-input{font-family:' + f.label + ';}');

    /* chrome: nav, download bar, toast, badges, gate */
    out.push(S + ' .ev-nav,' + S + ' .dl-bar{background:' + navBg + ';border-color:' + c.border + ';}');
    out.push(S + ' .nav-event-name{color:' + c.text2 + ';}');
    out.push(S + ' .dl-bar-count{color:' + c.text + ';}' + S + ' .dl-bar-sub{color:' + c.text2 + ';}');
    out.push(S + ' .toast{background:' + c.card + ';border:1px solid ' + c.border + ';color:' + c.text + ';}');
    out.push(S + ' .photo-count-badge{background:' + c.bg2 + ';border:1px solid ' + c.border2 + ';color:' + c.text3 + ';}');
    out.push(S + ' .nav-code-badge,' + S + ' .share-btn{color:' + c.accent + ';background:' + rgba(c.accent, .12) + ';border:1px solid ' + rgba(c.accent, .3) + ';}');
    out.push(S + ' .share-btn:hover{background:' + c.accent + ';color:' + c.onAccent + ';}');
    out.push(S + ' .hero-ornament{color:' + c.accent + ';}' + S + ' .hero-divider{background:' + c.accent + ';}');
    /* gate is transparent so the template background (body) shows through */
    out.push(S + ' .gate{background:transparent;}');
    out.push(S + ' .gate-box{background:' + c.card + ';border:1px solid ' + c.border + ';border-radius:' + r3 + 'px;}');
    out.push(S + ' .gate-input{background:' + c.bg2 + ';border-color:' + c.border2 + ';color:' + c.text + ';border-radius:' + R + 'px;}');
    out.push(S + ' .gate-input:focus{border-color:' + c.accent + ';box-shadow:0 0 0 3px ' + rgba(c.accent, .12) + ';}');
    out.push(S + ' .gallery-header{border-bottom-color:' + c.border + ';}');

    /* buttons */
    out.push(S + ' .btn-primary{background:' + c.accent + ';color:' + c.onAccent + ';border-radius:' + R + 'px;}');
    out.push(S + ' .btn-primary:hover{background:' + c.accent2 + ';box-shadow:0 4px 16px ' + rgba(c.accent, .3) + ';}');
    out.push(S + ' .btn-outline{background:' + c.card + ';border:1px solid ' + c.border2 + ';color:' + c.text2 + ';border-radius:' + R + 'px;}');
    out.push(S + ' .btn-outline:hover{border-color:' + c.accent + ';color:' + c.accent + ';}');

    /* spacing / shape of the photo area. gap works for grid, flex (justified,
       filmstrip), collage and — as column-gap — masonry; masonry's stacked
       cards also need an explicit bottom margin. */
    out.push(S + ' .gallery-wrap{max-width:' + s.wrap + 'px;}');
    out.push(S + ' .photo-grid{gap:' + s.gap + 'px;background:none;border-radius:0;}');
    out.push(S + ' .photo-grid.layout-masonry{column-gap:' + s.gap + 'px;}');
    out.push(S + ' .photo-grid.layout-masonry .photo-card{margin-bottom:' + s.gap + 'px;}');
    out.push(S + ' .photo-grid .photo-card{border-radius:' + R + 'px;background:' + c.bg2 + ';}');

    return out.join('\n');
  }

  /* ── PAGE LAYOUTS ─────────────────────────────────────────────
     A look with `page` changes the structure of the gallery, not only its
     colours. Layout adapted from the Lumen template (MIT licence, see
     LUMEN-LICENSE.txt). Photo cards, selection, downloads and the viewer
     buttons are the gallery's own, only restyled. */
  function lumenCSS(look){
    var S = 'body[data-look="' + look.id + '"]', c = look.c, head = look.f.head;
    var G = S + ' #photoGrid.photo-grid';
    var round = 'width:44px;height:44px;border-radius:50%;border:0;padding:0;background:rgba(255,255,255,.1);color:#fff;';
    return [
      S + ' #slideshowWrap{display:none !important;}',
      S + ' .ig-lumen-hero{max-width:1152px;margin:0 auto;padding:120px 20px 56px;}',
      S + ' .ig-lumen-eyebrow{font-size:12px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:' + c.text3 + ';}',
      S + ' .ig-lumen-hero h1{font-family:' + head + ';font-size:clamp(36px,7vw,72px);line-height:1.06;letter-spacing:-.02em;margin:24px 0 0;max-width:900px;overflow-wrap:anywhere;}',
      S + ' .ig-lumen-row{display:grid;grid-template-columns:1fr 1.15fr;gap:40px;align-items:end;margin-top:48px;}',
      S + ' .ig-lumen-row p{max-width:440px;line-height:1.65;color:' + c.text2 + ';margin:0 0 32px;}',
      S + ' .ig-lumen-cta{display:flex;gap:12px;flex-wrap:wrap;}',
      S + ' .ig-lumen-cta button{font:inherit;font-weight:600;cursor:pointer;border-radius:99px;padding:14px 28px;border:1px solid ' + c.border2 + ';background:none;color:' + c.text + ';}',
      S + ' .ig-lumen-cta button:first-child{background:' + c.text + ';border-color:' + c.text + ';color:' + c.bg + ';}',
      S + ' .ig-lumen-three{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;align-items:start;}',
      S + ' .ig-lumen-three img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:4px;display:block;}',
      S + ' .ig-lumen-three img:nth-child(1){margin-top:40px;}',
      S + ' .ig-lumen-three img:nth-child(3){margin-top:24px;}',

      S + ' #galleryWrap{max-width:1152px;padding:56px 20px 120px;margin:0 auto;}',
      S + ' #galleryWrap .gallery-header{display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:24px;border:0;margin-bottom:40px;padding:0;}',
      S + ' #galleryTitle{font-size:0;}',
      S + ' #galleryTitle::before{content:"YOUR GALLERY";display:block;font:600 12px ' + look.f.body + ';letter-spacing:.18em;color:' + c.text3 + ';margin-bottom:12px;}',
      S + ' #galleryTitle::after{content:"The photos";display:block;font-family:' + head + ';font-size:clamp(30px,5vw,48px);}',
      S + ' .gallery-actions button{border-radius:99px;}',

      G + ':not([style*="display: none"]){display:block !important;columns:3;column-gap:16px;}',
      G + ' .photo-card{display:block;width:100%;height:auto;aspect-ratio:auto;flex:none;margin:0 0 16px;break-inside:avoid;cursor:zoom-in;}',
      G + ' .photo-card img{width:100%;height:auto;display:block;transition:opacity .3s;}',
      G + ' .photo-card:hover img{opacity:.85;}',

      S + ' #lightbox:not(.hidden){background:rgba(0,0,0,.92);backdrop-filter:blur(4px);}',
      S + ' #lightbox .lightbox-nav{' + round + 'font-size:24px;}',
      S + ' #lightbox .lightbox-close,' + S + ' #lightbox .lb-fullscreen-btn,' + S + ' #lightbox .lb-btn{border-radius:99px;}',
      S + ' #lightbox .lb-counter{letter-spacing:.16em;}',
      S + ' #lightbox .lb-fullscreen-btn{right:110px;}',
      S + ' #lightbox .lb-btn-dl{background:#f2f0ec;color:#191614;}',

      '@media (max-width:1023px){' + S + ' .ig-lumen-row{grid-template-columns:1fr;}' + G + ':not([style*="display: none"]){columns:2;}}',
      '@media (max-width:639px){' + S + ' .ig-lumen-hero{padding-top:96px;}' + G + ':not([style*="display: none"]){columns:1;}}'
    ].join('\n');
  }

  var lumenWatch = null;

  function removeLumenPage(){
    if(lumenWatch){ lumenWatch.disconnect(); lumenWatch = null; }
    var hero = document.querySelector('.ig-lumen-hero');
    if(hero) hero.parentNode.removeChild(hero);
  }

  /* Adds the headline block above the photos and keeps it up to date as the
     gallery page fills in the event name and photos. */
  function buildLumenPage(){
    var wrap = document.getElementById('galleryWrap');
    var grid = document.getElementById('photoGrid');
    var title = document.getElementById('galleryTitle');
    if(!wrap || !grid || !title) return;
    var hero = document.querySelector('.ig-lumen-hero');
    if(!hero){
      hero = document.createElement('section');
      hero.className = 'ig-lumen-hero';
      hero.innerHTML = '<span class="ig-lumen-eyebrow">ImpactGrid · Your gallery</span><h1></h1>'
        + '<div class="ig-lumen-row"><div><p>Browse your photos, choose your favourites and save them to your device.</p>'
        + '<div class="ig-lumen-cta"><button type="button">See the photos</button><button type="button">Download all</button></div></div>'
        + '<div class="ig-lumen-three"></div></div>';
      var buttons = hero.querySelectorAll('button');
      buttons[0].onclick = function(){ wrap.scrollIntoView({ behavior:'smooth' }); };
      /* uses the gallery's own button, so its rules still apply */
      buttons[1].onclick = function(){ var b = document.getElementById('downloadAllBtn'); if(b) b.click(); };
      wrap.parentNode.insertBefore(hero, wrap);
    }
    function fill(){
      hero.querySelector('h1').textContent = title.textContent;
      var all = document.getElementById('downloadAllBtn');
      hero.querySelectorAll('button')[1].style.display = (all && all.style.display === 'none') ? 'none' : '';
      var srcs = Array.prototype.filter.call(grid.querySelectorAll('.photo-card'), function(card){
        return !card.querySelector('.video-play-badge');
      }).slice(0,3).map(function(card){ return card.querySelector('img').getAttribute('src'); });
      var three = hero.querySelector('.ig-lumen-three');
      if(three.getAttribute('data-srcs') === srcs.join('|')) return;
      three.setAttribute('data-srcs', srcs.join('|'));
      three.textContent = '';
      srcs.forEach(function(src){ var img = document.createElement('img'); img.src = src; img.alt = ''; three.appendChild(img); });
    }
    fill();
    if(!lumenWatch){
      lumenWatch = new MutationObserver(fill);
      lumenWatch.observe(grid, { childList:true });
      lumenWatch.observe(title, { childList:true, characterData:true, subtree:true });
      var all = document.getElementById('downloadAllBtn');
      if(all) lumenWatch.observe(all, { attributes:true, attributeFilter:['style'] });
    }
  }

  /* Applies (or clears) a look on the current page. Safe to call repeatedly. */
  function applyGalleryLook(id){
    var look = galleryLookById(id);
    var tag  = document.getElementById('ig-look-css');
    if(!look || look.page !== 'lumen') removeLumenPage();
    carouselButtons(!!look && look.page === 'pp-carousel');
    if(!look){
      cover(false);
      if(tag) tag.parentNode.removeChild(tag);
      document.body.removeAttribute('data-look');
      return null;
    }
    if(!tag){
      tag = document.createElement('style');
      tag.id = 'ig-look-css';
      document.head.appendChild(tag);
    }
    tag.textContent = galleryLookCSS(look) + (look.page === 'lumen' ? '\n' + lumenCSS(look) : '')
      + (/^pp-/.test(look.page || '') ? '\n' + ppCSS(look) : '')
      + (/^cm-/.test(look.page || '') ? '\n' + cmCSS(look) : '')
      + (/^pc-/.test(look.page || '') ? '\n' + pcCSS(look) : '');
    document.body.setAttribute('data-look', look.id);
    cover(/^pc-/.test(look.page || ''));
    if(look.page === 'lumen') buildLumenPage();
    return look;
  }

  window.GALLERY_LOOKS     = GALLERY_LOOKS;
  window.galleryLookById   = galleryLookById;
  window.galleryLookCSS    = galleryLookCSS;
  window.applyGalleryLook  = applyGalleryLook;
})();
