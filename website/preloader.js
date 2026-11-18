/* Preloader / splash screen.
   Runs synchronously right after the #site-preloader markup so the overlay is on screen from the first paint.
   Shows real progress (DOM parsed -> fonts ready -> window load), keeps a minimum display time so it never
   flashes, fades out smoothly, then removes itself. A hard time limit guarantees it can never trap the visitor. */
(() => {
  'use strict';
  const el = document.getElementById('site-preloader');
  if (!el) return;
  const root = document.documentElement;
  const fill = el.querySelector('.pl-fill');
  const pct = el.querySelector('.pl-pct');

  // Match the visitor's saved theme before first paint (app.js applies it to <body> later).
  try {
    let t = null;
    try { t = localStorage.getItem('shakiru_portfolio_theme'); } catch (_) {}
    const light = t ? t === 'light' : !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
    el.dataset.theme = light ? 'light' : 'dark';
  } catch (_) {}

  let seen = false;
  try { seen = sessionStorage.getItem('pl_seen') === '1'; } catch (_) {}
  const MIN_MS = seen ? 350 : 1000;   // shorter on repeat loads within the same tab session
  const MAX_MS = 7000;                // never block the page longer than this
  const start = performance.now();

  root.classList.add('is-preloading');
  const flags = { dom: false, fonts: false, load: false };
  let shown = 0, finished = false, timer = 0;

  const render = () => {
    const v = Math.max(0, Math.min(100, shown));
    if (fill) fill.style.setProperty('--pl', (v / 100).toFixed(3));
    if (pct) pct.textContent = Math.round(v) + '%';
  };

  const finish = () => {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    shown = 100; render();
    try { sessionStorage.setItem('pl_seen', '1'); } catch (_) {}
    el.classList.add('is-done');
    el.setAttribute('aria-hidden', 'true');
    root.classList.remove('is-preloading');
    const remove = () => { el.remove(); document.dispatchEvent(new Event('preloader:done')); };
    let removed = false;
    const once = () => { if (!removed) { removed = true; remove(); } };
    el.addEventListener('transitionend', e => { if (e.target === el && e.propertyName === 'opacity') once(); });
    setTimeout(once, 1000);
  };

  const tick = () => {
    const elapsed = performance.now() - start;
    const ready = flags.dom && flags.fonts && flags.load;
    const target = 8 + (flags.dom ? 27 : 0) + (flags.fonts ? 25 : 0) + (flags.load ? 40 : 0);
    // ease toward the milestone target; creep slowly while waiting so it never looks stuck below 94%
    const cap = ready ? 100 : 94;
    shown = Math.min(cap, shown + Math.max((target - shown) * 0.12, ready ? 2 : 0.15));
    render();
    if (ready && elapsed >= MIN_MS && shown >= 99.5) finish();
    else if (elapsed >= MAX_MS) finish();
  };

  const markFonts = () => {
    try {
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { flags.fonts = true; }, () => { flags.fonts = true; });
      else flags.fonts = true;
    } catch (_) { flags.fonts = true; }
  };
  const onDom = () => { flags.dom = true; markFonts(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onDom, { once: true });
  else onDom();
  if (document.readyState === 'complete') flags.load = true;
  else window.addEventListener('load', () => { flags.load = true; }, { once: true });

  timer = setInterval(tick, 40);
  setTimeout(finish, MAX_MS + 500);   // belt and braces if the interval is throttled
  render();
})();
