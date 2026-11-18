/* Skeleton loaders for content that loads after first paint (lazy images, the preview video), plus a graceful
   fallback for the chat-header portrait. Purely additive: no existing markup or logic is changed. */
(() => {
  'use strict';
  const SAFETY_MS = 12000; // never leave a shimmer running forever

  const withSkeleton = (el, loadedEvent) => {
    el.classList.add('is-skeleton');
    let done = false;
    const clear = ok => {
      if (done) return; done = true;
      el.classList.remove('is-skeleton');
      if (ok) el.classList.add('skeleton-loaded');
    };
    el.addEventListener(loadedEvent, () => clear(true), { once: true });
    el.addEventListener('error', () => clear(false), { once: true });
    setTimeout(() => clear(false), SAFETY_MS);
  };

  // Lazy images: shimmer until decoded, then fade in. Already-loaded images are left alone.
  document.querySelectorAll('img[loading="lazy"]').forEach(img => {
    if (img.complete && img.naturalWidth > 0) return;
    withSkeleton(img, 'load');
  });

  // Hero demo preview video: hidden until the first frame is available, then fades in over its placeholder.
  document.querySelectorAll('video.media-preview-video').forEach(v => {
    if (v.readyState >= 2) return;
    withSkeleton(v, 'loadeddata');
  });

  // Chat header portrait: if the image cannot load, remove it so the "S." monogram underneath shows.
  document.querySelectorAll('.chat-avatar-photo img').forEach(img => {
    const drop = () => img.remove();
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) drop();
    else img.addEventListener('error', drop, { once: true });
  });
})();
