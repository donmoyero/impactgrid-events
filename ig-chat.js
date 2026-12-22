/* ═══════════════════════════════════════════════════
   ImpactGrid — AI Receptionist Chat Bubble
   ig-chat.js  v1.0

   HOW TO ADD TO ANY PAGE:
     <script src="ig-chat.js" defer></script>

   Features:
   - Cute codename assigned on first visit (persisted in localStorage)
   - Receptionist persona — short, punchy, lead-generating
   - Tracks page + scroll behaviour and passes context to AI
   - Saves conversation + lead data to Supabase (chat_sessions table)
   - Bottom-LEFT corner — opposite the nav
   - Respects light/dark theme from data-theme attribute
═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── Config ── */
  const API_URL   = 'https://impactgrid-events-api.onrender.com/api/chat';
  const STORAGE_KEY = 'ig_chat_codename';
  const HISTORY_KEY = 'ig_chat_history';
  const COLLECTED_KEY = 'ig_chat_collected';

  /* ── Cute codename generator ── */
  const ADJECTIVES = [
    'Sunny','Cosmic','Velvet','Golden','Breezy','Lucky','Silky','Neon',
    'Misty','Jazzy','Sparky','Dreamy','Breezy','Cozy','Glowy','Swift'
  ];
  const NOUNS = [
    'Petal','Spark','Wave','Cloud','Gem','Drift','Bloom','Flare',
    'Mist','Glow','Echo','Dusk','Haze','Frost','Zest','Breeze'
  ];

  function generateCodename() {
    const adj  = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    return adj + noun;
  }

  function getOrCreateCodename() {
    try {
      let name = localStorage.getItem(STORAGE_KEY);
      if (!name) {
        name = generateCodename();
        localStorage.setItem(STORAGE_KEY, name);
      }
      return name;
    } catch (e) {
      return generateCodename();
    }
  }

  /* ── Behaviour tracker ── */
  const behaviour = {
    page      : window.location.pathname.split('/').pop() || 'index.html',
    timeOnPage: 0,
    scrollDepth: 0,
    sectionsViewed: [],
    started   : Date.now()
  };

  /* Track scroll depth */
  window.addEventListener('scroll', function () {
    const pct = Math.round(
      (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100
    );
    if (pct > behaviour.scrollDepth) behaviour.scrollDepth = pct;

    /* Track which sections were viewed */
    document.querySelectorAll('section[id]').forEach(function (sec) {
      const rect = sec.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.75 && !behaviour.sectionsViewed.includes(sec.id)) {
        behaviour.sectionsViewed.push(sec.id);
      }
    });
  }, { passive: true });

  setInterval(function () {
    behaviour.timeOnPage = Math.round((Date.now() - behaviour.started) / 1000);
  }, 5000);

  /* ── Chat state ── */
  const codename  = getOrCreateCodename();
  let history     = [];
  let collected   = {}; /* booking details gathered so far this session */
  let isOpen      = false;
  let isTyping    = false;
  let hasGreeted  = false;
  let isReturning = false; /* true if visitor has chat history from a previous session */

  /* ── Live services list — always reflects what's in admin, no hardcoded list ── */
  let serviceOptions = [];
  async function loadServiceOptions() {
    try {
      const sb = (typeof window.getSupabase === 'function') ? window.getSupabase() : null;
      if (!sb) return;
      const res = await sb
        .from('services')
        .select('id,title,icon')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (!res.error && res.data) serviceOptions = res.data;
    } catch (e) { /* quick-reply chips are a nice-to-have — fail silently */ }
  }
  loadServiceOptions();

  try {
    const saved = localStorage.getItem(HISTORY_KEY);
    if (saved) {
      history = JSON.parse(saved);
      isReturning = history.length > 0; /* returning if they have prior history */
    }
  } catch (e) {}

  try {
    const savedCollected = localStorage.getItem(COLLECTED_KEY);
    if (savedCollected) collected = JSON.parse(savedCollected) || {};
  } catch (e) {}

  function saveHistory() {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-20))); } catch (e) {}
  }

  /* ── Build UI ── */
  const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

  const styles = `
    #ig-chat-wrap * { box-sizing: border-box; margin: 0; padding: 0; }

    #ig-chat-bubble {
      position: fixed;
      bottom: 28px;
      left: 28px;
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: linear-gradient(135deg, #111827 0%, #1f2937 100%);
      box-shadow: 0 4px 20px rgba(17,24,39,0.45), 0 0 0 0 rgba(17,24,39,0.4);
      border: none;
      cursor: grab;
      touch-action: none;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9998;
      transition: transform 0.2s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.2s;
      animation: ig-pulse 3s ease-in-out infinite;
    }
    #ig-chat-bubble:active { cursor: grabbing; }
    #ig-chat-bubble.dragging { transition: none !important; animation: none !important; }
    #ig-chat-bubble:hover {
      transform: scale(1.1);
      box-shadow: 0 6px 28px rgba(17,24,39,0.6), 0 0 0 6px rgba(17,24,39,0.15);
    }
    #ig-chat-bubble svg { transition: transform 0.25s; }
    #ig-chat-bubble.open svg.icon-chat { display: none; }
    #ig-chat-bubble.open svg.icon-close { display: block !important; }

    #ig-chat-unread {
      position: absolute;
      top: -2px; right: -2px;
      width: 16px; height: 16px;
      background: #ef4444;
      border-radius: 50%;
      font-size: 9px; font-weight: 800;
      color: #fff;
      display: flex; align-items: center; justify-content: center;
      font-family: 'DM Sans', sans-serif;
      border: 2px solid var(--bg, #fafafa);
      display: none;
    }

    #ig-chat-window {
      position: fixed;
      bottom: 92px;
      left: 28px;
      width: 340px;
      max-height: 520px;
      border-radius: 20px;
      background: var(--card, #ffffff);
      border: 1px solid var(--border2, rgba(0,0,0,0.13));
      box-shadow: 0 24px 64px rgba(0,0,0,0.15), 0 4px 16px rgba(0,0,0,0.08);
      z-index: 9999;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transform: scale(0.88) translateY(16px);
      opacity: 0;
      pointer-events: none;
      transform-origin: bottom left;
      transition: transform 0.28s cubic-bezier(0.34,1.3,0.64,1), opacity 0.22s ease;
    }
    #ig-chat-window.open {
      transform: scale(1) translateY(0);
      opacity: 1;
      pointer-events: all;
    }

    /* Header */
    #ig-chat-header {
      background: linear-gradient(135deg, #111827 0%, #1f2937 100%);
      padding: 14px 16px;
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }
    #ig-chat-avatar {
      width: 34px; height: 34px;
      border-radius: 50%;
      background: rgba(255,255,255,0.1);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      position: relative;
    }
    #ig-chat-avatar::after {
      content: '';
      position: absolute;
      bottom: 0; right: 0;
      width: 9px; height: 9px;
      background: #22c55e;
      border-radius: 50%;
      border: 2px solid #111827;
    }
    #ig-chat-header-info { flex: 1; }
    #ig-chat-header-name {
      font-size: 13px; font-weight: 700;
      color: #fff;
      font-family: 'Syne', 'DM Sans', sans-serif;
      letter-spacing: -0.01em;
    }
    #ig-chat-header-status {
      font-size: 10px; color: rgba(255,255,255,0.5);
      margin-top: 1px;
      font-family: 'DM Sans', sans-serif;
    }
    .ig-hbtn {
      width: 28px; height: 28px; flex-shrink: 0;
      border: none; border-radius: 8px; cursor: pointer;
      background: rgba(255,255,255,0.12); color: #ffffff;
      display: flex; align-items: center; justify-content: center;
      transition: background 0.15s;
    }
    .ig-hbtn:hover { background: rgba(255,255,255,0.25); }
    #ig-chat-teaser {
      position: fixed; z-index: 2147483000;
      max-width: 250px; box-sizing: border-box;
      background: #ffffff; color: #000000;
      border: 1px solid #e5e5e5; border-radius: 14px;
      padding: 12px 34px 12px 14px;
      font-family: 'DM Sans', sans-serif; font-size: 13px; line-height: 1.45;
      box-shadow: 0 8px 28px rgba(0,0,0,0.18);
      cursor: pointer;
      opacity: 0; transform: translateY(8px);
      transition: opacity .25s, transform .25s;
      pointer-events: none;
    }
    #ig-chat-teaser.show { opacity: 1; transform: translateY(0); pointer-events: auto; }
    #ig-chat-teaser b { font-weight: 700; }
    #ig-teaser-x {
      position: absolute; top: 6px; right: 6px;
      width: 22px; height: 22px; border: none; border-radius: 50%;
      background: transparent; color: #000000; font-size: 16px; line-height: 1;
      cursor: pointer;
    }
    #ig-teaser-x:hover { background: #f0f0f0; }
    #ig-chat-codename-badge {
      font-size: 9px;
      font-weight: 700;
      font-family: 'DM Mono', monospace;
      color: #ffffff;
      background: rgba(255,255,255,0.12);
      padding: 3px 8px;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.2);
      letter-spacing: 0.05em;
    }

    /* Messages */
    #ig-chat-messages {
      flex: 1;
      overflow-y: auto;
      padding: 14px 14px 8px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      scroll-behavior: smooth;
    }
    #ig-chat-messages::-webkit-scrollbar { width: 6px; }
    #ig-chat-messages::-webkit-scrollbar-track { background: transparent; }
    #ig-chat-messages::-webkit-scrollbar-thumb { background: rgba(128,128,128,.7); border-radius: 999px; }

    .ig-msg {
      display: flex;
      flex-direction: column;
      max-width: 82%;
      animation: ig-msg-in 0.22s cubic-bezier(0.34,1.3,0.64,1) both;
    }
    .ig-msg.bot { align-self: flex-start; }
    .ig-msg.user { align-self: flex-end; }

    .ig-msg-bubble {
      padding: 9px 13px;
      border-radius: 14px;
      font-size: 13px;
      line-height: 1.55;
      font-family: 'DM Sans', sans-serif;
    }
    .ig-msg.bot .ig-msg-bubble {
      background: var(--bg2, #f2f2f2);
      color: var(--text, #0d1017);
      border-bottom-left-radius: 4px;
    }
    .ig-msg.user .ig-msg-bubble {
      background: linear-gradient(135deg, #ffffff, #ffffff);
      color: #07090f;
      font-weight: 500;
      border-bottom-right-radius: 4px;
    }
    [data-theme="dark"] .ig-msg.bot .ig-msg-bubble {
      background: var(--bg2, #141008);
      color: var(--text, #eef0f6);
    }

    /* Typing indicator */
    .ig-typing {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 10px 13px;
      background: var(--bg2, #f2f2f2);
      border-radius: 14px;
      border-bottom-left-radius: 4px;
      align-self: flex-start;
      animation: ig-msg-in 0.22s ease both;
    }
    [data-theme="dark"] .ig-typing { background: var(--bg2, #141008); }
    .ig-typing span {
      width: 6px; height: 6px;
      border-radius: 50%;
      background: var(--text3, #9099b8);
      animation: ig-dot 1.2s ease-in-out infinite;
    }
    .ig-typing span:nth-child(2) { animation-delay: 0.2s; }
    .ig-typing span:nth-child(3) { animation-delay: 0.4s; }

    /* Service quick-reply chips */
    .ig-chip-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-self: flex-start;
      max-width: 92%;
      margin: 2px 0 4px;
      animation: ig-msg-in 0.22s cubic-bezier(0.34,1.3,0.64,1) both;
    }
    .ig-chip {
      font-family: 'DM Sans', sans-serif;
      font-size: 12px;
      font-weight: 600;
      padding: 7px 13px;
      border-radius: 100px;
      border: 1px solid #ffffff;
      background: transparent;
      color: var(--text, #0d1017);
      cursor: pointer;
      transition: background 0.15s, transform 0.15s;
      white-space: nowrap;
    }
    .ig-chip:hover { background: rgba(255,255,255,0.16); transform: translateY(-1px); }
    [data-theme="dark"] .ig-chip { color: var(--text, #eef0f6); }

    /* Input area */
    #ig-chat-input-row {
      display: flex;
      gap: 8px;
      padding: 10px 12px 12px;
      border-top: 1px solid var(--border, rgba(0,0,0,0.07));
      flex-shrink: 0;
      background: var(--card, #fff);
    }
    [data-theme="dark"] #ig-chat-input-row { background: var(--card, #1a1510); }
    #ig-chat-input {
      flex: 1;
      border: 1px solid var(--border2, rgba(0,0,0,0.13));
      border-radius: 10px;
      padding: 9px 12px;
      font-size: 13px;
      font-family: 'DM Sans', sans-serif;
      background: var(--bg, #fafafa);
      color: var(--text, #0d1017);
      outline: none;
      resize: none;
      height: 38px;
      max-height: 90px;
      overflow-y: auto;
      transition: border-color 0.15s;
      line-height: 1.4;
    }
    [data-theme="dark"] #ig-chat-input {
      background: var(--bg2, #141008);
      color: var(--text, #eef0f6);
      border-color: var(--border2, rgba(255,255,255,0.13));
    }
    #ig-chat-input:focus { border-color: #ffffff; }
    #ig-chat-input::placeholder { color: var(--text3, #9099b8); }

    #ig-chat-send {
      width: 38px; height: 38px;
      border-radius: 10px;
      background: linear-gradient(135deg, #ffffff, #ffffff);
      border: none;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      transition: transform 0.15s, box-shadow 0.15s;
      box-shadow: 0 2px 8px rgba(255,255,255,0.3);
    }
    #ig-chat-send:hover { transform: scale(1.08); box-shadow: 0 4px 14px rgba(255,255,255,0.45); }
    #ig-chat-send:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

    /* Footer note */
    #ig-chat-footer-note {
      text-align: center;
      font-size: 9.5px;
      color: var(--text3, #9099b8);
      font-family: 'DM Mono', monospace;
      padding: 0 12px 8px;
      flex-shrink: 0;
    }

    /* Mobile */
    @media (max-width: 480px) {
      #ig-chat-window {
        left: 12px; right: 12px;
        width: auto;
        bottom: 82px;
        border-radius: 16px;
      }
      #ig-chat-bubble { left: 16px; bottom: 20px; }
    }

    /* Keyframes */
    @keyframes ig-pulse {
      0%, 100% { box-shadow: 0 4px 20px rgba(17,24,39,0.45), 0 0 0 0 rgba(17,24,39,0.4); }
      50%       { box-shadow: 0 4px 20px rgba(17,24,39,0.45), 0 0 0 10px rgba(17,24,39,0); }
    }
    @keyframes ig-msg-in {
      from { opacity: 0; transform: translateY(6px) scale(0.97); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes ig-dot {
      0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
      30%           { transform: translateY(-4px); opacity: 1; }
    }
  `;

  /* ── Inject styles ── */
  const styleEl = document.createElement('style');
  styleEl.textContent = styles + '#ig-chat-window{border-radius:8px!important}#ig-chat-wrap .ig-msg-bubble,#ig-chat-wrap .ig-chip,#ig-chat-wrap #ig-chat-input,#ig-chat-wrap #ig-chat-send,#ig-chat-wrap .ig-hbtn,#ig-chat-teaser{border-radius:4px!important}#ig-chat-wrap .ig-chip{min-height:34px}#ig-chat-wrap #ig-chat-input,#ig-chat-wrap #ig-chat-send{min-height:40px}';
  document.head.appendChild(styleEl);

  /* ── Build DOM ── */
  const wrap = document.createElement('div');
  wrap.id = 'ig-chat-wrap';
  wrap.innerHTML = `
    <!-- Bubble button -->
    <button id="ig-chat-bubble" aria-label="Chat with us">
      <svg class="icon-chat" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
      <svg class="icon-close" style="display:none" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round">
        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
      <div id="ig-chat-unread">1</div>
    </button>

    <!-- Chat window -->
    <div id="ig-chat-window" role="dialog" aria-label="Chat with ImpactGrid">
      <div id="ig-chat-header">
        <div id="ig-chat-avatar"><img src="logo.png" alt="ImpactGrid" style="width:22px;height:22px;object-fit:contain;border-radius:3px;" onerror="this.style.display='none'"/></div>
        <div id="ig-chat-header-info">
          <div id="ig-chat-header-name" style="display:none;"></div>
          <div id="ig-chat-header-status">Online</div>
        </div>
        <div id="ig-chat-codename-badge">${codename}</div>
        <button class="ig-hbtn" id="ig-chat-min" type="button" aria-label="Minimise chat" title="Minimise">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
        <button class="ig-hbtn" id="ig-chat-close" type="button" aria-label="Close chat" title="Close chat">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      <div id="ig-chat-messages"></div>

      <div id="ig-chat-input-row">
        <textarea
          id="ig-chat-input"
          placeholder="Type a message…"
          rows="1"
          aria-label="Chat message"
        ></textarea>
        <button id="ig-chat-send" aria-label="Send message" disabled>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#07090f" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>
      <div id="ig-chat-footer-note">Powered by ImpactGrid AI · You are ${codename}</div>
    </div>
  `;
  document.body.appendChild(wrap);

  /* ── Elements ── */
  const bubbleBtn  = document.getElementById('ig-chat-bubble');
  const chatWindow = document.getElementById('ig-chat-window');
  const messagesEl = document.getElementById('ig-chat-messages');
  const inputEl    = document.getElementById('ig-chat-input');
  const sendBtn    = document.getElementById('ig-chat-send');
  const unreadDot  = document.getElementById('ig-chat-unread');

  /* ── Service quick-reply chips — shown once, when Dijo asks which
     service the visitor wants, sourced live from the services table.
     They can tap a chip OR just type their own answer — both work. ── */
  function removeServiceChips() {
    const old = document.getElementById('ig-service-chips');
    if (old) old.remove();
  }

  function renderServiceChips() {
    if (!serviceOptions.length) return;
    removeServiceChips();

    const wrap = document.createElement('div');
    wrap.className = 'ig-chip-row';
    wrap.id = 'ig-service-chips';

    serviceOptions.forEach(function (s) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ig-chip';
      btn.textContent = s.title;
      btn.addEventListener('click', function () {
        removeServiceChips();
        sendMessage(s.title);
      });
      wrap.appendChild(btn);
    });

    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  /* ── Render a message ── */
  function addMessage(text, role) {
    const msg = document.createElement('div');
    msg.className = `ig-msg ${role}`;

    const bubble = document.createElement('div');
    bubble.className = 'ig-msg-bubble';
    bubble.textContent = text;
    msg.appendChild(bubble);

    messagesEl.appendChild(msg);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    if (role === 'bot') {
      history.push({ role: 'assistant', content: text });
    } else {
      history.push({ role: 'user', content: text });
    }
    saveHistory();
  }

  /* ── Typing indicator ── */
  function showTyping() {
    const el = document.createElement('div');
    el.className = 'ig-typing';
    el.id = 'ig-chat-typing';
    el.innerHTML = '<span></span><span></span><span></span>';
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function hideTyping() {
    const el = document.getElementById('ig-chat-typing');
    if (el) el.remove();
  }

  /* ── Send message ── */
  async function sendMessage(text) {
    text = (text || '').trim();
    if (!text || isTyping) return;

    removeServiceChips();
    addMessage(text, 'user');
    inputEl.value = '';
    inputEl.style.height = '38px';
    sendBtn.disabled = true;
    isTyping = true;
    showTyping();

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message    : text,
          codename   : codename,
          isReturning: isReturning,
          history    : history.slice(-10), /* last 5 turns */
          collected  : collected,
          behaviour  : {
            page          : behaviour.page,
            timeOnPage    : behaviour.timeOnPage,
            scrollDepth   : behaviour.scrollDepth,
            sectionsViewed: behaviour.sectionsViewed
          }
        })
      });

      const data = await res.json();
      hideTyping();

      if (data.collected) {
        collected = data.collected;
        try { localStorage.setItem(COLLECTED_KEY, JSON.stringify(collected)); } catch (e) {}
      }

      if (data.reply) {
        addMessage(data.reply, 'bot');
      } else {
        addMessage("Sorry, something went wrong. Try again in a sec!", 'bot');
      }

      /* Offer real service options as tappable chips — visitor can still
         just type their own answer instead, both are handled server-side. */
      if (data.stage === 'GATHER_EVENT' && !(collected && collected.event_type)) {
        renderServiceChips();
      }
    } catch (e) {
      hideTyping();
      addMessage("Hmm, can't reach me right now — drop us an email at events@impactgridgroup.com", 'bot');
    }

    isTyping = false;
    sendBtn.disabled = false;
    inputEl.focus();
  }

  /* ── Greet on open ── */
  function greet() {
    if (hasGreeted || history.length > 0) {
      /* Re-render existing history */
      history.forEach(function (m) {
        const div = document.createElement('div');
        div.className = `ig-msg ${m.role === 'assistant' ? 'bot' : 'user'}`;
        const bubble = document.createElement('div');
        bubble.className = 'ig-msg-bubble';
        bubble.textContent = m.content;
        div.appendChild(bubble);
        messagesEl.appendChild(div);
      });
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return;
    }

    hasGreeted = true;

    if (isReturning) {
      /* Returning visitor */
      setTimeout(function () {
        addMessage(
          'Welcome back, ' + codename + '! Good to see you again — ready to pick up where we left off?',
          'bot'
        );
      }, 400);
    } else {
      /* First-time visitor */
      setTimeout(function () {
        addMessage(
          'Hey ' + codename + '! I’m Dijo — ImpactGrid’s AI. Looking to book something or just browsing?',
          'bot'
        );
      }, 400);
    }
  }

  /* ── Toggle chat ── */
  function toggleChat() {
    isOpen = !isOpen;
    if (isOpen) positionChatWindow();
    chatWindow.classList.toggle('open', isOpen);
    bubbleBtn.classList.toggle('open', isOpen);
    unreadDot.style.display = 'none';

    if (isOpen) {
      greet();
      setTimeout(function () { inputEl.focus(); }, 300);
    }
  }

  /* ── Show unread dot — sooner for returning visitors ── */
  setTimeout(function () {
    if (!isOpen && history.length === 0) {
      unreadDot.style.display = 'flex';
    }
  }, isReturning ? 5000 : 9000);

  /* ── Minimise / close buttons ──
     Minimise: tuck the window away, the bubble stays so they can reopen.
     Close: also hides the bubble for the rest of this browser session,
     so it never sits on top of what they're trying to read. ── */
  /* Closing the chat hides the bubble only until the page is refreshed or navigated.
     Nothing is saved, so Dijo always comes back on the next load. */
  let chatClosed = false;
  try { localStorage.removeItem('ig_chat_hidden'); } catch (e) {}   /* clear the old saved "hidden" flag */
  const SS = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
               set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  document.getElementById('ig-chat-min').addEventListener('click', function () { if (isOpen) toggleChat(); });
  document.getElementById('ig-chat-close').addEventListener('click', function () {
    if (isOpen) toggleChat();
    bubbleBtn.style.display = 'none';
    hideTeaser();
    chatClosed = true;
  });

  /* ── Friendly pop-up a few seconds after landing ──
     Once per browser session, never if the chat is open/hidden, auto-fades,
     and has its own × so it's never in the way. ── */
  const teaser = document.createElement('div');
  teaser.id = 'ig-chat-teaser';
  teaser.innerHTML = '<button id="ig-teaser-x" type="button" aria-label="Dismiss">&times;</button><div id="ig-teaser-text"></div>';
  document.body.appendChild(teaser);
  let teaserTimer = null;
  function hideTeaser() { teaser.classList.remove('show'); clearTimeout(teaserTimer); }
  function placeTeaser() {
    const r = bubbleBtn.getBoundingClientRect();
    const onRight = r.left > window.innerWidth / 2;
    teaser.style.bottom = (window.innerHeight - r.top + 12) + 'px';
    if (onRight) { teaser.style.right = Math.max(8, window.innerWidth - r.right) + 'px'; teaser.style.left = 'auto'; }
    else         { teaser.style.left  = Math.max(8, r.left) + 'px';                      teaser.style.right = 'auto'; }
    teaser.style.top = 'auto';
  }
  function showTeaser() {
    if (isOpen || SS.get('ig_teaser_done') === '1' || chatClosed) return;
    document.getElementById('ig-teaser-text').innerHTML = isReturning
      ? '<b>Welcome back!</b> Want to pick up where we left off?'
      : '<b>Hi, I&rsquo;m Dijo</b> Planning an event? Ask me anything or check a date.';
    placeTeaser();
    teaser.classList.add('show');
    SS.set('ig_teaser_done', '1');
    teaserTimer = setTimeout(hideTeaser, 14000);
  }
  teaser.addEventListener('click', function (e) {
    if (e.target.id === 'ig-teaser-x') { hideTeaser(); return; }
    hideTeaser();
    if (!isOpen) toggleChat();
  });
  bubbleBtn.addEventListener('click', hideTeaser);
  setTimeout(showTeaser, 6000);

  /* ── Draggable bubble ──
     The launcher can be dragged anywhere on screen (mouse or touch). A small
     movement threshold tells a genuine drag apart from a tap/click, and the
     chosen spot is remembered (as a fraction of the viewport, so it still
     makes sense after a resize or on a different device). The chat window
     always re-anchors itself to wherever the bubble currently is, flipping
     above/below and left/right so it never runs off-screen. ── */
  const BUBBLE_POS_KEY = 'ig_chat_bubble_pos';
  const DRAG_THRESHOLD = 6;
  let dragging = false, dragMoved = false, dragOffsetX = 0, dragOffsetY = 0;

  function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }

  function placeBubble(left, top) {
    const size = bubbleBtn.offsetWidth || 52;
    const margin = 8;
    left = clamp(left, margin, Math.max(margin, window.innerWidth - size - margin));
    top  = clamp(top,  margin, Math.max(margin, window.innerHeight - size - margin));
    bubbleBtn.style.left   = left + 'px';
    bubbleBtn.style.top    = top + 'px';
    bubbleBtn.style.right  = 'auto';
    bubbleBtn.style.bottom = 'auto';
    return { left: left, top: top };
  }

  function saveBubblePos(left, top) {
    try {
      localStorage.setItem(BUBBLE_POS_KEY, JSON.stringify({
        leftPct: left / window.innerWidth,
        topPct:  top  / window.innerHeight
      }));
    } catch (e) {}
  }

  function restoreBubblePos() {
    try {
      const raw = localStorage.getItem(BUBBLE_POS_KEY);
      if (!raw) return;
      const pos = JSON.parse(raw);
      if (typeof pos.leftPct !== 'number' || typeof pos.topPct !== 'number') return;
      placeBubble(pos.leftPct * window.innerWidth, pos.topPct * window.innerHeight);
    } catch (e) {}
  }
  restoreBubblePos();

  /* Anchor the chat window to wherever the bubble is right now */
  function positionChatWindow() {
    const rect = bubbleBtn.getBoundingClientRect();
    const gap = 12, margin = 12;
    const winW = window.innerWidth, winH = window.innerHeight;
    const cw = chatWindow.offsetWidth  || 340;
    const ch = chatWindow.offsetHeight || 480;

    let top, origin;
    if (rect.top - gap - ch >= margin) {
      top = rect.top - gap - ch;
      origin = 'bottom';
    } else {
      top = Math.min(rect.bottom + gap, winH - ch - margin);
      origin = 'top';
    }
    top = clamp(top, margin, Math.max(margin, winH - ch - margin));

    let left = rect.left, hOrigin = 'left';
    if (left + cw > winW - margin) {
      left = rect.right - cw;
      hOrigin = 'right';
    }
    left = clamp(left, margin, Math.max(margin, winW - cw - margin));

    chatWindow.style.top    = top + 'px';
    chatWindow.style.left   = left + 'px';
    chatWindow.style.right  = 'auto';
    chatWindow.style.bottom = 'auto';
    chatWindow.style.transformOrigin = origin + ' ' + hOrigin;
  }

  bubbleBtn.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    dragging  = true;
    dragMoved = false;
    const rect = bubbleBtn.getBoundingClientRect();
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;
    bubbleBtn.classList.add('dragging');
    try { bubbleBtn.setPointerCapture(e.pointerId); } catch (err) {}
  });

  bubbleBtn.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    const newLeft = e.clientX - dragOffsetX;
    const newTop  = e.clientY - dragOffsetY;
    const rect = bubbleBtn.getBoundingClientRect();
    if (!dragMoved && (Math.abs(newLeft - rect.left) > DRAG_THRESHOLD || Math.abs(newTop - rect.top) > DRAG_THRESHOLD)) {
      dragMoved = true;
    }
    if (dragMoved) {
      placeBubble(newLeft, newTop);
      if (isOpen) positionChatWindow();
    }
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    bubbleBtn.classList.remove('dragging');
    if (dragMoved) {
      const rect = bubbleBtn.getBoundingClientRect();
      saveBubblePos(rect.left, rect.top);
    }
  }
  bubbleBtn.addEventListener('pointerup', endDrag);
  bubbleBtn.addEventListener('pointercancel', endDrag);

  /* Keep the bubble on-screen (and the open window anchored) after a resize/rotate */
  window.addEventListener('resize', function () {
    if (bubbleBtn.style.left) {
      const rect = bubbleBtn.getBoundingClientRect();
      const pos = placeBubble(rect.left, rect.top);
      saveBubblePos(pos.left, pos.top);
    }
    if (isOpen) positionChatWindow();
  });

  /* ── Events ── */
  bubbleBtn.addEventListener('click', function (e) {
    if (dragMoved) {
      dragMoved = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    toggleChat();
  });

  sendBtn.addEventListener('click', function () {
    sendMessage(inputEl.value);
  });

  inputEl.addEventListener('input', function () {
    sendBtn.disabled = !this.value.trim();
    /* Auto-grow textarea */
    this.style.height = '38px';
    this.style.height = Math.min(this.scrollHeight, 90) + 'px';
  });

  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(this.value);
    }
  });

  /* Close on Escape */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) toggleChat();
  });

})();
