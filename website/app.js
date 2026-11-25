(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  $('#year').textContent = new Date().getFullYear();

  // Accessible light/dark theme with a saved preference.
  const themeButton = $('#theme-toggle');
  const themeKey = 'shakiru_portfolio_theme';
  let savedTheme = null;
  try { savedTheme = localStorage.getItem(themeKey); } catch (_) {}
  const preferredLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  function applyTheme(theme) {
    const light = theme === 'light';
    document.body.classList.toggle('light-theme', light);
    if (themeButton) {
      themeButton.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
      themeButton.title = light ? 'Switch to dark mode' : 'Switch to light mode';
      themeButton.querySelector('.theme-icon').textContent = light ? '☾' : '☼';
      
    }
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = light ? '#f4f7f2' : '#090d0b';
  }
  applyTheme(savedTheme || (preferredLight ? 'light' : 'dark'));
  themeButton?.addEventListener('click', () => {
    const next = document.body.classList.contains('light-theme') ? 'dark' : 'light';
    applyTheme(next);
    try { localStorage.setItem(themeKey, next); } catch (_) {}
  });

  // Reveal content as it enters view; all content remains visible without IntersectionObserver.
  const revealTargets = document.querySelectorAll('.section-kicker, .about-grid, .stats-row, .expertise-card, .stack-showcase, .project-card, .timeline-item, .credential-card, .media-card, .principle-list article');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    revealTargets.forEach(el => el.classList.add('js-reveal'));
    const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); revealObserver.unobserve(entry.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealTargets.forEach(el => revealObserver.observe(el));
  }
  // Navigation: below 900px the links collapse into a left slide-in drawer (menu icon morphs into a close icon).
  const nav = $('.desktop-nav'), menu = $('.menu-toggle'), header = $('.site-header'), overlay = $('.nav-overlay');
  const navQuery = window.matchMedia('(max-width: 900px)');
  function setNav(open) {
    nav.classList.toggle('open', open);
    document.body.classList.toggle('nav-open', open);
    document.documentElement.classList.toggle('nav-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  overlay?.addEventListener('click', () => setNav(false));
  $$('.desktop-nav a').forEach(a => a.addEventListener('click', () => setNav(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); menu.focus(); } });
  const onNavBreakpoint = e => { if (!e.matches) setNav(false); };
  navQuery.addEventListener ? navQuery.addEventListener('change', onNavBreakpoint) : navQuery.addListener(onNavBreakpoint);

  // Header gains a soft shadow once the page scrolls.
  let scrollTick = false;
  const syncHeader = () => { scrollTick = false; header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', () => { if (!scrollTick) { scrollTick = true; requestAnimationFrame(syncHeader); } }, { passive: true });
  syncHeader();

  // Highlight the navigation link of the section currently in view.
  const navLinks = $$('.desktop-nav a[href^="#"]');
  const spyTargets = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && spyTargets.length) {
    const spy = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(a => {
        const on = a.getAttribute('href') === '#' + entry.target.id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    }), { rootMargin: '-45% 0px -50% 0px' });
    spyTargets.forEach(t => spy.observe(t));
  }

  // Mobile only (<=680px): tapping a skill slides to a detail view with that skill's subskills; a back button
  // slides back to the list of skills. Desktop keeps the original tabs + pane behaviour untouched.
  const skillsBlock = $('.skills-block');
  const skillsTabList = $('.skills-tabs');
  const skillsMobile = window.matchMedia('(max-width: 680px)');
  let skillsHead = null, skillsTitle = null;
  if (skillsBlock && skillsTabList) {
    skillsHead = document.createElement('div');
    skillsHead.className = 'skills-detail-head';
    skillsHead.innerHTML = '<button class="skills-back" type="button" aria-label="Back to all skills"><span aria-hidden="true">←</span> All skills</button><div class="skills-detail-title"></div>';
    skillsTitle = skillsHead.querySelector('.skills-detail-title');
    skillsTabList.after(skillsHead);
    skillsHead.querySelector('.skills-back').addEventListener('click', () => {
      const current = $('.skills-tab.active');
      skillsBlock.classList.remove('is-detail');
      skillsBlock.classList.add('skills-nav-back');
      if (current) { current.focus({ preventScroll: true }); current.scrollIntoView({ block: 'center' }); }
    });
    const leaveDetail = e => { if (!e.matches) skillsBlock.classList.remove('is-detail', 'skills-nav-back', 'skills-nav-forward'); };
    if (skillsMobile.addEventListener) skillsMobile.addEventListener('change', leaveDetail); else if (skillsMobile.addListener) skillsMobile.addListener(leaveDetail);
  }

  $$('.skills-tab').forEach(tab => tab.addEventListener('click', () => {
    $$('.skills-tab').forEach(item => { const active=item===tab; item.classList.toggle('active',active); item.setAttribute('aria-selected',String(active)); });
    $$('.skills-pane').forEach(pane => { const active=pane.id===tab.dataset.skillTab; pane.classList.toggle('active',active); pane.hidden=!active; });
    if (skillsBlock && skillsMobile.matches) {
      skillsTitle.innerHTML = '';
      Array.from(tab.childNodes).forEach(node => skillsTitle.appendChild(node.cloneNode(true)));
      skillsBlock.classList.remove('skills-nav-back');
      skillsBlock.classList.add('skills-nav-forward', 'is-detail');
      skillsBlock.scrollIntoView({ block: 'start' });
      skillsHead.querySelector('.skills-back').focus({ preventScroll: true });
    }
  }));

  // Typing animation for the "stack in code" illustration (laptop + two floating windows).
  // The snippets are never changed: the original markup is kept as the source and revealed character by
  // character, window by window (detect.py -> agent.py -> Dockerfile), then held, cleared and repeated.
  // One timer at a time, paused when off-screen / tab hidden, stopped on pagehide, and the full code is
  // shown statically under prefers-reduced-motion.
  (() => {
    const visual = $('.stack-visual');
    if (!visual) return;
    const reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const order = ['.float-vision pre', '.laptop .code-body', '.float-docker pre'];
    const TYPE_MS = 24, LINE_MS = 110, GAP_MS = 380, HOLD_MS = 2800, CLEAR_MS = 600;

    let wins = null, timer = null, inView = true;
    let idx = 0, count = 0, phase = 'typing';

    function setup() {
      const list = order.map(sel => {
        const pre = $(sel, visual), code = pre && $('code', pre);
        if (!code) return null;
        const holder = document.createElement('span');
        holder.innerHTML = code.innerHTML;
        $$('.caret', holder).forEach(n => n.remove());
        // Typed characters in order (line-number spans are not typed; they appear with their line).
        const flat = (function text(node) {
          let t = '';
          node.childNodes.forEach(c => { if (c.nodeType === 3) t += c.nodeValue; else if (c.nodeType === 1 && !c.classList.contains('ln')) t += text(c); });
          return t;
        })(holder);
        // Invisible full-size copy keeps the window height/width stable while the live copy is typed.
        const ghost = code.cloneNode(false);
        ghost.className = 'code-ghost'; ghost.setAttribute('aria-hidden', 'true'); ghost.innerHTML = holder.innerHTML;
        pre.classList.add('typewriter');
        pre.append(ghost);
        return { pre, code, ghost, holder, flat, total: flat.length, original: code.innerHTML };
      });
      return list.every(Boolean) ? list : null;
    }
    function teardown() {
      if (!wins) return;
      wins.forEach(w => { w.code.innerHTML = w.original; w.ghost.remove(); w.pre.classList.remove('typewriter'); });
      wins = null;
    }
    function build(src, out, st) {
      for (const node of src.childNodes) {
        if (st.left <= 0) return;
        if (node.nodeType === 3) {
          const take = node.nodeValue.slice(0, st.left);
          out.appendChild(document.createTextNode(take)); st.left -= take.length;
        } else if (node.nodeType === 1) {
          if (node.classList.contains('ln')) { out.appendChild(node.cloneNode(true)); continue; }
          const copy = node.cloneNode(false); out.appendChild(copy); build(node, copy, st);
        }
      }
    }
    const caret = document.createElement('span'); caret.className = 'caret';
    function render(w, n) {
      w.code.replaceChildren(); build(w.holder, w.code, { left: n }); w.code.appendChild(caret);
    }
    function schedule(fn, ms) { clearTimeout(timer); timer = setTimeout(fn, ms); }
    function stop() { clearTimeout(timer); timer = null; }

    function step() {
      timer = null;
      if (!wins) return;
      if (phase === 'typing') {
        const w = wins[idx];
        count++; render(w, count);
        if (count >= w.total) {
          if (idx < wins.length - 1) { idx++; count = 0; schedule(step, GAP_MS); }
          else { phase = 'hold'; schedule(step, HOLD_MS); }
          return;
        }
        schedule(step, w.flat[count - 1] === '\n' ? LINE_MS : TYPE_MS);   // short beat at each line end
      } else {
        wins.forEach(x => x.code.replaceChildren());
        wins[0].code.appendChild(caret);
        phase = 'typing'; idx = 0; count = 0;
        schedule(step, CLEAR_MS);
      }
    }

    function sync() {
      const reduced = !!(reduceQuery && reduceQuery.matches);
      const active = !reduced && inView && !document.hidden;
      if (reduced) { stop(); teardown(); return; }       // static, fully written code
      if (!wins) { wins = setup(); if (!wins) return; wins.forEach(w => w.code.replaceChildren()); wins[0].code.appendChild(caret); idx = 0; count = 0; phase = 'typing'; }
      if (active) { if (!timer) schedule(step, TYPE_MS); } else stop();
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => { inView = entries[entries.length - 1].isIntersecting; sync(); }, { threshold: 0.15 }).observe(visual);
    }
    document.addEventListener('visibilitychange', sync);
    if (reduceQuery) (reduceQuery.addEventListener ? reduceQuery.addEventListener('change', sync) : reduceQuery.addListener(sync));
    window.addEventListener('pagehide', () => { stop(); });
    sync();
  })();

  const panel = $('#chat-panel'), launcher = $('#chat-launcher'), close = $('#chat-close'), restart = $('#chat-restart');
  const intro = $('#chat-intro'), messages = $('#chat-messages'), status = $('#chat-status'), form = $('#chat-form'), input = $('#chat-input'), send = $('#chat-send');
  let sessionId = null, busy = false, activeController = null;
  try { sessionId = sessionStorage.getItem('shakiru_twin_session'); } catch (_) {}
  function openChat() {
    panel.classList.add('open');
    panel.setAttribute('aria-hidden','false');
    launcher.setAttribute('aria-expanded','true');
    setTimeout(()=>input.focus(),180);
    if (TURNSTILE_KEY && apiBase()) {
      ensurePass().catch(error => {
        if (panel.classList.contains('open') && !busy) showToast(error.message);
      });
    }
  }
  function closeChat() { panel.classList.remove('open'); panel.setAttribute('aria-hidden','true'); launcher.setAttribute('aria-expanded','false'); }
  launcher.addEventListener('click', () => panel.classList.contains('open') ? closeChat() : openChat());
  close.addEventListener('click', closeChat);
  restart.addEventListener('click', restartChat);
  $$('.open-chat').forEach(b => b.addEventListener('click', openChat));
  document.addEventListener('keydown', e => { if(e.key==='Escape') closeChat(); });

  // Inline icons for the action row under a user message (stroke icons that inherit the text colour).
  const ICON = {
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/></svg>',
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 20h4L19.2 8.8a2.1 2.1 0 0 0 0-3l-1-1a2.1 2.1 0 0 0-3 0L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
  };
  // Every user turn gets an id so an edit can tell the server exactly which turns to replace.
  function newTurnId() {
    try { if (window.crypto && crypto.randomUUID) return 't' + crypto.randomUUID().replace(/-/g, ''); } catch (_) {}
    return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
  function actionButton(kind, label) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'message-action'; b.title = label; b.setAttribute('aria-label', label);
    b.innerHTML = ICON[kind];
    return b;
  }

  // Copies plain text to the clipboard. Primary: async Clipboard API (needs HTTPS / a secure context and
  // permission). Fallback: a hidden textarea + document.execCommand('copy'), which still works in
  // insecure contexts, older browsers and iframes where the async API is blocked. Resolves true/false.
  async function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext !== false) {
      try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* blocked: fall through */ }
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    const previous = document.activeElement;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.setAttribute('aria-hidden', 'true');
    ta.tabIndex = -1;
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;outline:0;opacity:0;pointer-events:none;font-size:16px';
    document.body.appendChild(ta);
    let ok = false;
    try {
      ta.focus({ preventScroll: true });
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (_) { ok = false; }
    ta.remove();
    if (previous && typeof previous.focus === 'function') { try { previous.focus({ preventScroll: true }); } catch (_) {} }
    return ok;
  }

  function addMessage(text, role) {
    const el=document.createElement('div');
    el.className=`chat-message ${role}`;
    if (role === 'assistant') renderMarkdown(el, text);
    else if (role === 'user') {
      // A user turn is the bubble plus an action row that sits beneath it, aligned to its right edge.
      const turn=document.createElement('div'); turn.className='chat-turn';
      turn.append(el); messages.appendChild(turn);
      renderUserMessage(el, text);
      messages.scrollTop=messages.scrollHeight;
      return el;
    } else el.textContent=text;
    messages.appendChild(el);
    messages.scrollTop=messages.scrollHeight;
    return el;
  }

  function editUserMessage(el) {
    if (el.classList.contains('is-editing')) return;
    const original=el.dataset.messageText || '';
    el.classList.add('is-editing'); el.parentElement?.classList.add('is-editing'); el.replaceChildren();
    const editor=document.createElement('textarea'); editor.className='message-editor'; editor.value=original; editor.rows=2;
    const controls=document.createElement('div'); controls.className='edit-controls';
    const rerun=document.createElement('button'); rerun.type='button'; rerun.className='edit-rerun'; rerun.textContent='↑'; rerun.title='Run edited message'; rerun.setAttribute('aria-label','Run edited message');
    const cancel=document.createElement('button'); cancel.type='button'; cancel.className='edit-cancel'; cancel.textContent='Cancel';
    cancel.addEventListener('click',()=>restoreUserMessage(el,original));
    rerun.addEventListener('click',()=>{const next=editor.value.trim();if(!next)return;el.dataset.messageText=next;el.classList.remove('is-editing');renderUserMessage(el,next);sendMessage(next,{force:true,existing:el});});
    controls.append(cancel,rerun); el.append(editor,controls); editor.focus(); editor.setSelectionRange(editor.value.length,editor.value.length);
  }
  function renderUserMessage(el,text) {
    const turn=el.parentElement;
    el.classList.remove('is-editing'); turn?.classList.remove('is-editing');
    el.dataset.messageText=text; el.replaceChildren();
    const body=document.createElement('span');body.className='user-message-text';body.textContent=text;el.append(body);
    turn?.querySelector('.message-actions')?.remove();
    const actions=document.createElement('div');actions.className='message-actions';
    const copy=actionButton('copy','Copy message'), edit=actionButton('edit','Edit message');
    let copyTimer=null;
    copy.addEventListener('click',async()=>{
      const ok=await copyTextToClipboard(el.dataset.messageText||'');
      if(!ok){showToast('Could not copy the message. Please select the text and copy it manually.');return;}
      showToast('Message copied.');
      copy.innerHTML=ICON.check;copy.classList.add('is-done');
      clearTimeout(copyTimer);
      copyTimer=setTimeout(()=>{copy.innerHTML=ICON.copy;copy.classList.remove('is-done');},2000);
    });
    edit.addEventListener('click',()=>editUserMessage(el));
    actions.append(copy,edit); turn?.append(actions);
  }
  function restoreUserMessage(el,text) { el.classList.remove('is-editing');el.dataset.messageText=text;renderUserMessage(el,text); }
  async function deleteOldSession(id) {
    if (!id || !apiBase()) return;
    for (let attempt = 0; attempt < 5; attempt++) {
      const response = await fetch(`${apiBase()}/v1/sessions/${encodeURIComponent(id)}`, {method: 'DELETE'});
      if (response.status !== 409 || attempt === 4) return;
      await new Promise(resolve => setTimeout(resolve, 250 * 2 ** attempt));
    }
  }

  function restartChat() {
    const old = sessionId;
    stopMessage();
    interruptedSession = null;
    restart.classList.remove('is-spinning'); void restart.offsetWidth; restart.classList.add('is-spinning');
    setTimeout(()=>restart.classList.remove('is-spinning'),700);
    sessionId=null; try{sessionStorage.removeItem('shakiru_twin_session');}catch(_){}
    void deleteOldSession(old).catch(()=>{});
    messages.replaceChildren(); intro.hidden=false; status.textContent=''; input.value=''; input.style.height='auto'; input.focus();
  }

  // Small, dependency-free Markdown renderer. It creates DOM nodes (never injects raw HTML).
  function renderMarkdown(target, markdown, streaming = false) {
    target.replaceChildren();
    const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');
    let list = null, listType = null, paragraph = [];
    // While a response is still streaming, a URL touching the end of the text may be cut off mid-way
    // (e.g. "https://github.com/Shak"). It stays plain text until more text arrives or the response ends,
    // so a half-received URL is never turned into a link with the wrong destination.
    const tail = streaming ? ((String(markdown || '').match(/(?:https?:\/\/|www\.)\S*$/) || [''])[0]) : '';
    // Security check (unchanged in effect): only http(s) destinations ever become links.
    const safeHref = raw => {
      const href = /^www\./i.test(raw) ? 'https://' + raw : raw;
      try { const u = new URL(href); return (u.protocol === 'http:' || u.protocol === 'https:') ? href : null; } catch (_) { return null; }
    };
    const makeLink = (text, href) => {
      const a = document.createElement('a'); a.textContent = text; a.href = href;
      a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
    };
    const inline = (parent, source) => {
      // Order matters: Markdown link, then bare URL, then emphasis. Underscore emphasis must sit on word
      // boundaries so "Digital_Twin" inside a URL or name is never mistaken for italics.
      const pattern = /(\[[^\]]+\]\(https?:\/\/(?:[^()\s]|\([^()\s]*\))+\)|(?:https?:\/\/|www\.)[^\s<>"'`]+|\*\*[^*]+\*\*|(?<!\w)__[^_]+__(?!\w)|`[^`]+`|\*[^*]+\*|(?<!\w)_[^_]+_(?!\w))/g;
      let last = 0, match;
      while ((match = pattern.exec(source))) {
        parent.append(document.createTextNode(source.slice(last, match.index)));
        const token = match[0];
        let node;
        if (token.startsWith('**') || token.startsWith('__')) {
          node = document.createElement('strong'); inline(node, token.slice(2, -2));
        } else if (token.startsWith('`')) {
          node = document.createElement('code'); node.textContent = token.slice(1, -1);
        } else if (token.startsWith('[')) {
          const parts = token.match(/^\[([^\]]+)\]\((.+)\)$/);
          const href = safeHref(parts[2]);
          node = href ? makeLink(parts[1], href) : document.createTextNode(token);
        } else if (/^(?:https?:\/\/|www\.)/i.test(token)) {
          const unfinished = source.slice(0, match.index).endsWith('](')               // "[text](https://..." still arriving
            || (tail && match.index + token.length === source.length && source.endsWith(tail));
          let url = token;
          if (!unfinished) {
            // Sentence punctuation and unbalanced closing brackets belong to the text, not the URL.
            for (;;) {
              const punct = url.match(/[.,;:!?'"*]+$/);
              if (punct) { url = url.slice(0, -punct[0].length); continue; }
              const close = url.slice(-1), open = { ')': '(', ']': '[' }[close];
              if (open && url.split(close).length > url.split(open).length) { url = url.slice(0, -1); continue; }
              break;
            }
          }
          const href = !unfinished && url ? safeHref(url) : null;
          if (href) { node = makeLink(url, href); pattern.lastIndex = match.index + url.length; }
          else node = document.createTextNode(token);
        } else {
          node = document.createElement('em'); inline(node, token.slice(1, -1));
        }
        parent.append(node); last = pattern.lastIndex;
      }
      parent.append(document.createTextNode(source.slice(last)));
    };
    const flushParagraph = () => {
      if (!paragraph.length) return;
      const p = document.createElement('p'); inline(p, paragraph.join(' ')); target.append(p); paragraph = [];
    };
    const closeList = () => { list = null; listType = null; };
    for (const line of lines) {
      const heading = line.match(/^(#{1,3})\s+(.+)$/);
      const bullet = line.match(/^\s*[-*]\s+(.+)$/);
      const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);
      if (heading) {
        flushParagraph(); closeList();
        const h = document.createElement(`h${heading[1].length}`); inline(h, heading[2]); target.append(h);
      } else if (bullet || numbered) {
        flushParagraph();
        const type = bullet ? 'ul' : 'ol';
        if (!list || listType !== type) { closeList(); list = document.createElement(type); listType = type; target.append(list); }
        const li = document.createElement('li'); inline(li, (bullet || numbered)[1]); list.append(li);
      } else if (!line.trim()) {
        flushParagraph(); closeList();
      } else {
        closeList(); paragraph.push(line.trim());
      }
    }
    flushParagraph();
  }

  function setRunning(running) {
    busy = running;
    send.disabled = false;
    send.classList.toggle('is-stop', running);
    send.setAttribute('aria-label', running ? 'Stop response' : 'Send message');
    send.title = running ? 'Stop response' : 'Send message';
    send.innerHTML = running ? '<span aria-hidden="true">■</span>' : '<span aria-hidden="true">↑</span>';
  }
  let interruptedSession = null;
  function stopMessage() {
    const controller = activeController;
    if (controller) interruptedSession = sessionId;
    activeController = null;
    setRunning(false);
    status.textContent = '';
    controller?.abort();
  }
  function showToast(text) { const t=$('#toast');t.textContent=text;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3200); }
  function apiBase() { return (window.TWIN_API_BASE || '').trim().replace(/\/$/,''); }

  // Cloudflare Turnstile: exchange one challenge token for a reusable, short-lived chat pass.
  const TURNSTILE_KEY = (window.TWIN_TURNSTILE_SITE_KEY || '').trim();
  const verification = $('#chat-verification');
  const verificationStatus = $('#chat-verification-status');
  const verificationWidget = $('#twin-turnstile');
  let twinPass = '', twinPassExp = 0, twinNoPass = false, turnstileLoading = null, passPromise = null;
  // True while this page's verification still stands. twinNoPass covers a backend that answers /v1/verify
  // with verification_required:false (no pass issued, nothing to expire); otherwise the signed pass must be unexpired.
  function passValid() { return twinNoPass || (!!twinPass && Date.now() < twinPassExp); }
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    if (turnstileLoading) return turnstileLoading;
    turnstileLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        turnstileLoading = null;
        reject(new Error('Could not load the verification check. Please disable content blockers and try again.'));
      };
      document.head.appendChild(script);
    });
    return turnstileLoading;
  }
  async function getTurnstileToken() {
    await loadTurnstile();
    let widgetId;
    try {
      return await new Promise((resolve, reject) => {
        widgetId = window.turnstile.render(verificationWidget, {
          sitekey: TURNSTILE_KEY,
          appearance: 'always',
          execution: 'render',
          size: 'flexible',
          theme: document.body.classList.contains('light-theme') ? 'light' : 'dark',
          retry: 'never',
          callback: resolve,
          'error-callback': () => {
            reject(new Error('Verification failed. Please try again.'));
            return true;
          },
          'timeout-callback': () => reject(new Error('Verification timed out. Please try again.'))
        });
      });
    } finally {
      if (widgetId != null) window.turnstile.remove(widgetId);
    }
  }
  // The ONLY function that may show the Cloudflare widget; it is called from openChat() and nowhere else.
  // Verification state lives in the page-scoped variables twinPass / twinPassExp (never in storage), so it
  // survives repeated opens/closes and chat submissions, and is cleared only by a reload or by expiry.
  // The window is the server's pass_ttl_s (PASS_TTL_S, default 1800 s), delivered as `expires_in` by /v1/verify.
  async function ensurePass() {
    if (!TURNSTILE_KEY) return '';
    if (passValid()) return twinPass;
    if (passPromise) return passPromise;
    verification.hidden = false;
    verificationStatus.textContent = 'Starting security check…';
    passPromise = (async () => {
      try {
        const token = await getTurnstileToken();
        verificationStatus.textContent = 'Confirming verification…';
        const response = await fetch(`${apiBase()}/v1/verify`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({token})
        });
        if (!response.ok) {
          let detail = 'Verification failed. Please try again.';
          try { detail = (await response.json()).detail || detail; } catch (_) {}
          throw new Error(detail);
        }
        const result = await response.json();
        twinPass = result.pass || '';
        twinPassExp = Date.now() + (result.expires_in || 0) * 1000;
        twinNoPass = result.verification_required === false;
        return twinPass;
      } finally {
        verification.hidden = true;
        verificationStatus.textContent = '';
        passPromise = null;
      }
    })();
    return passPromise;
  }
  // Used by chat submissions: reads the existing pass and NEVER starts, resets or displays the widget.
  async function currentPass() {
    if (!TURNSTILE_KEY) return '';
    if (passPromise) return passPromise;               // first-open verification still running: just wait for it
    if (passValid()) return twinPass;
    twinPass = ''; twinPassExp = 0; twinNoPass = false;
    throw new Error('Your verification has expired. Please close the chat and open it again to verify.');
  }
  function parseSSEBlock(block, handlers) {
    let event='message', data='';
    for (const line of block.split(/\r?\n/)) { if(line.startsWith('event:')) event=line.slice(6).trim(); else if(line.startsWith('data:')) data += line.slice(5).trim(); }
    if (!data) return;
    try { handlers(event, JSON.parse(data)); } catch (_) {}
  }
  async function sendMessage(raw, options={}) {
    if (busy && !options.force) { stopMessage(); return; }
    if (busy && options.force) stopMessage();
    const message=raw.trim(); if(!message) return;
    if(!apiBase()) { showToast('Digital Twin API is not configured yet.'); return; }
    intro.hidden=true;
    const turnId=newTurnId();
    let replaceIds=[];
    if (!options.existing) {
      const bubble=addMessage(message,'user');
      if (bubble.parentElement) bubble.parentElement.dataset.turnId=turnId;
    } else {
      // Edit & resend: drop the old assistant output (and any later turns, which depended on it) and
      // regenerate in the same place, like Claude / ChatGPT, instead of appending below the old answer.
      const turn=options.existing.parentElement;
      for (let node=turn; node; node=node.nextElementSibling) { if (node.dataset && node.dataset.turnId) replaceIds.push(node.dataset.turnId); }
      while (turn.nextElementSibling) turn.nextElementSibling.remove();
      turn.dataset.turnId=turnId;
      options.existing.dataset.messageText=message; renderUserMessage(options.existing,message);
    }
    input.value=''; input.style.height='auto';
    activeController = new AbortController();
    const controller = activeController;
    setRunning(true);
    let outputFinished = false;
    function finishOutput() {
      if (outputFinished || activeController !== controller) return;
      outputFinished = true;
      // The server may still hold the session while it saves this answer.
      interruptedSession = sessionId;
      activeController = null;
      setRunning(false);
      status.textContent = '';
      input.focus();
    }
    let answerEl=null, answerText='', gotError=false, stopped=false;
    try {
      const payload=JSON.stringify({message,session_id:sessionId,turn_id:turnId,replace_turn_ids:replaceIds});
      const post = async () => {
        controller.signal.throwIfAborted();
        const pass = await currentPass();
        controller.signal.throwIfAborted();
        status.innerHTML='<span class="typing-indicator" aria-label="Assistant is thinking"><i></i><i></i><i></i></span>';
        const headers = {'Content-Type': 'application/json', 'Accept': 'text/event-stream'};
        if (pass) headers['X-Twin-Pass'] = pass;
        return fetch(`${apiBase()}/v1/chat`, {method:'POST', headers, body:payload, signal:controller.signal});
      };
      let response=await post();
      controller.signal.throwIfAborted();
      // The pass expired (or the server restarted its key): never re-verify from a submit. Clear the stale
      // pass so the next click on the chat trigger shows the widget again, and tell the visitor.
      if (response.status===401 && TURNSTILE_KEY) {
        twinPass = ''; twinPassExp = 0; twinNoPass = false;
        throw new Error('Your verification has expired. Please close the chat and open it again to verify.');
      }
      // After an edit interrupts a running answer, the server may need a moment to release the session.
      for (let attempt=0; (options.force || sessionId === interruptedSession && sessionId !== null) && response.status===409 && attempt<8; attempt++) { await new Promise(r=>setTimeout(r,350)); response=await post(); }
      if(!response.ok){let detail=`The assistant returned an error (${response.status}).`;try{const body=await response.json();detail=body.detail||body.message||detail;}catch(_){}throw new Error(detail);}
      controller.signal.throwIfAborted();
      interruptedSession = null;
      if(!response.body) throw new Error('Streaming is not supported by this connection.');
      const reader=response.body.getReader(), decoder=new TextDecoder();let buffer='';
      while(true){const {value,done}=await reader.read();controller.signal.throwIfAborted();if(done)break;buffer+=decoder.decode(value,{stream:true});let splitAt;
        while((splitAt=buffer.search(/\r?\n\r?\n/))!==-1){const block=buffer.slice(0,splitAt);const sep=buffer.slice(splitAt).match(/^\r?\n\r?\n/)[0];buffer=buffer.slice(splitAt+sep.length);
          parseSSEBlock(block,(event,data)=>{
            if (outputFinished || activeController !== controller) return;
            if(event==='session'&&data.session_id){sessionId=data.session_id;try{sessionStorage.setItem('shakiru_twin_session',sessionId);}catch(_){}}
            else if(event==='tool'){status.innerHTML='<span class="typing-indicator" aria-label="Assistant is thinking"><i></i><i></i><i></i></span>';}
            else if(event==='reset'){answerText='';if(answerEl)answerEl.remove();answerEl=null;}
            else if(event==='token'){if(!answerEl)answerEl=addMessage('','assistant');answerText+=data.text||'';renderMarkdown(answerEl,answerText,true);messages.scrollTop=messages.scrollHeight;status.textContent='';}
            else if(event==='error'){gotError=true;status.textContent='';addMessage(data.message||'Something went wrong. Please try again.','error');finishOutput();}
            else if(event==='answer_end' || event==='done'){
              if (answerEl) renderMarkdown(answerEl, answerText);   // final pass: any URL held back while streaming becomes a link
              if (!answerText && !gotError) addMessage('I could not produce a response. Please try again.','error');
              finishOutput();
            }
          });
        }
      }
      if (outputFinished || activeController !== controller) return;
      if(buffer.trim()) parseSSEBlock(buffer,(event,data)=>{if(event==='token'){if(!answerEl)answerEl=addMessage('','assistant');answerText+=data.text||'';renderMarkdown(answerEl,answerText,true);}if(event==='error'){gotError=true;addMessage(data.message||'Something went wrong.','error');}});
      if(!answerText&&!gotError) addMessage('I could not produce a response. Please try again.','error');
    } catch(err) {
      if (activeController !== controller) return;
      if (err.name === 'AbortError') { stopped = true; status.textContent=''; }
      else { status.textContent=''; addMessage(err.message||'Unable to reach the assistant. Please try again later.','error'); }
    } finally {
      if (answerEl && answerText) renderMarkdown(answerEl, answerText);   // covers stop, error and early-exit paths too
      if (activeController === controller) {
        activeController = null;
        setRunning(false);
        if (!stopped && !gotError) status.textContent='';
        input.focus(); messages.scrollTop=messages.scrollHeight;
      }
    }
  }

  // The send/stop control is a plain button (not a submit button) so that pressing Stop while the
  // textarea is empty can never trigger the browser's "Please fill out this field." validation.
  send.addEventListener('click',()=>{ if (busy) stopMessage(); else form.requestSubmit(); });
  form.addEventListener('submit',e=>{e.preventDefault(); if (busy) return; sendMessage(input.value);});
  input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,100)+'px';});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!busy)form.requestSubmit();}});
  $$('.starter-questions button').forEach(b=>b.addEventListener('click',()=>sendMessage(b.textContent)));
  if(!apiBase()) launcher.title='Digital Twin API will be available after deployment configuration';
  // Media: looping muted demo preview in the card; click opens a modal that plays the full video with sound.
  (() => {
    const trigger = $('#demo-video-trigger'), modal = $('#video-modal'), player = $('#video-modal-player'), closeBtn = $('#video-modal-close');
    if (!trigger || !modal || !player || !closeBtn) return;
    const preview = $('.media-preview-video', trigger);
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = true, isOpen = false, closeTimer = null;

    // Preview: only plays while on screen and while the modal is closed, to save bandwidth and CPU.
    const syncPreview = () => {
      if (!preview) return;
      if (visible && !isOpen && !reduceMotion) preview.play().catch(() => {}); else preview.pause();
    };
    if (preview && reduceMotion) { preview.removeAttribute('autoplay'); preview.pause(); }
    if (preview && 'IntersectionObserver' in window) {
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; syncPreview(); }, { threshold: 0.2 }).observe(trigger);
    }

    const focusables = () => [closeBtn, player];
    function openModal() {
      if (isOpen) return;
      isOpen = true; clearTimeout(closeTimer);
      if (!player.getAttribute('src')) { player.src = player.dataset.src; }   // the full file is requested only now
      modal.hidden = false;
      document.body.classList.add('video-modal-open');
      requestAnimationFrame(() => modal.classList.add('is-open'));
      syncPreview();
      try { player.currentTime = 0; } catch (_) {}
      player.muted = false; player.volume = 1;
      const started = player.play();                                           // user-initiated, so audio is allowed
      if (started && started.catch) started.catch(() => {});                   // if blocked, the visible controls still work
      closeBtn.focus();
    }
    function closeModal() {
      if (!isOpen) return;
      isOpen = false;
      player.pause();                                                          // stops audio immediately
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      modal.classList.remove('is-open');
      document.body.classList.remove('video-modal-open');
      closeTimer = setTimeout(() => { modal.hidden = true; }, reduceMotion ? 0 : 260);
      syncPreview();
      trigger.focus();
    }

    trigger.addEventListener('click', openModal);
    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });   // backdrop only; the dialog/video never closes it
    document.addEventListener('keydown', e => {
      if (!isOpen) return;
      if (e.key === 'Escape') { if (document.fullscreenElement) return; e.preventDefault(); closeModal(); return; }   // Esc first leaves fullscreen
      if (e.key !== 'Tab') return;
      const items = focusables(), first = items[0], last = items[items.length - 1];
      if (!modal.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  })();
})();

// Independent System snapshots carousel; no other site behavior is changed.
(() => {
  const card = document.getElementById('system-snapshots');
  if (!card) return;
  const stage = card.querySelector('.snapshot-stage');
  const slides = [...card.querySelectorAll('.snapshot-slide')];
  const counter = card.querySelector('.snapshot-count');
  const delay = 5000;
  let index = 0, timer = null, startedAt = 0, remaining = delay;
  let hovered = false, focused = false;
  const paused = () => hovered || focused || document.hidden;
  function stop() {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
    remaining = Math.max(0, remaining - (performance.now() - startedAt));
  }
  function schedule() {
    if (timer !== null || paused() || slides.length < 2) return;
    startedAt = performance.now();
    timer = setTimeout(() => { timer = null; show(index + 1); }, remaining);
  }
  function show(next) {
    stop();
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === index);
      slide.setAttribute('aria-hidden', String(i !== index));
    });
    counter.textContent = `${String(index + 1).padStart(2, '0')} / ${slides.length}`;
    remaining = delay;
    schedule();
  }
  // Pause over the image frame, including its contained-image letterboxing.
  stage.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hovered = true; stop();
  });
  stage.addEventListener('pointerleave', () => { hovered = false; schedule(); });
  card.addEventListener('focusin', event => {
    focused = event.target.matches(':focus-visible');
    if (focused) stop(); else schedule();
  });
  card.addEventListener('focusout', event => {
    if (!card.contains(event.relatedTarget)) { focused = false; schedule(); }
  });
  card.querySelector('.snapshot-prev').addEventListener('click', () => show(index - 1));
  card.querySelector('.snapshot-next').addEventListener('click', () => show(index + 1));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else schedule(); });
  schedule();
})();
