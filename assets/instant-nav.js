/**
 * Grevix Lightweight Navigation & Motion Engine
 * - Subtle top hairline loading progress indicator on entry & navigation
 * - Hover/touch prefetching without background CPU/memory overhead
 * - GPU-composited scroll reveals (respecting prefers-reduced-motion)
 */
(function() {
  const prefetched = new Set();
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function triggerTopLoader() {
    if (reducedMotion || !document.body) return;
    let bar = document.getElementById('gxTopLoader');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'gxTopLoader';
      bar.className = 'gx-top-loader';
      document.body.appendChild(bar);
    }
    bar.classList.remove('is-running');
    void bar.offsetWidth;
    bar.classList.add('is-running');
  }

  function prefetchUrl(href) {
    if (!href || prefetched.has(href)) return;
    prefetched.add(href);
    try {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = href;
      link.as = 'document';
      document.head.appendChild(link);
    } catch (e) {}
  }

  function onInteraction(e) {
    if (!e || !e.target || typeof e.target.closest !== 'function') return;
    const anchor = e.target.closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('javascript:')) return;
    prefetchUrl(href);
  }

  document.addEventListener('pointerenter', onInteraction, { passive: true, capture: true });
  document.addEventListener('touchstart', onInteraction, { passive: true, capture: true });

  document.addEventListener('click', (e) => {
    if (!e || !e.target || typeof e.target.closest !== 'function') return;
    const anchor = e.target.closest('a');
    if (!anchor || anchor.target === '_blank') return;
    const href = anchor.getAttribute('href');
    if (href && !href.startsWith('http') && !href.startsWith('#') && !href.startsWith('mailto:') && !href.startsWith('javascript:')) {
      triggerTopLoader();
    }
  }, { passive: true });

  let revealObserver = null;

  function observeReveals(scope) {
    const root = scope || document;
    const targets = root.querySelectorAll(
      '.why-card, .explore-item, .philosophy-item, .flagship-card, .list-row, .member-card, .bottom-cta, .blog-newsletter, .blog-card, .guideline-card'
    );
    if (!targets.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach(el => el.classList.add('is-visible'));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.04, rootMargin: '0px 0px -12px 0px' });
    }

    targets.forEach((el, idx) => {
      if (el.classList.contains('is-visible') || el.dataset.gxBound) return;
      el.dataset.gxBound = '1';
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        el.classList.add('gx-reveal');
        requestAnimationFrame(() => {
          el.style.transitionDelay = `${Math.min((idx % 4) * 55, 165)}ms`;
          el.classList.add('is-visible');
        });
      } else {
        el.classList.add('gx-reveal');
        el.style.transitionDelay = `${Math.min((idx % 4) * 55, 165)}ms`;
        revealObserver.observe(el);
      }
    });
  }

  window.__gxObserveReveals = observeReveals;

  function initMotion() {
    triggerTopLoader();
    observeReveals(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMotion);
  } else {
    initMotion();
  }
})();
