/**
 * Grevix Lightweight Navigation & Motion Engine
 * - On-hover/touch prefetching without background CPU/memory overhead
 * - GPU-composited scroll reveals (respecting prefers-reduced-motion)
 */
(function() {
  const prefetched = new Set();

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

  function initScrollReveals() {
    const targets = document.querySelectorAll(
      '.why-card, .explore-item, .philosophy-item, .flagship-card, .list-row, .member-card, .bottom-cta, .blog-newsletter, .guideline-card'
    );
    if (!targets.length) return;

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach(el => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.04, rootMargin: '0px 0px -16px 0px' });

    targets.forEach((el, idx) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add('is-visible');
      } else {
        el.classList.add('gx-reveal');
        el.style.transitionDelay = `${Math.min((idx % 4) * 45, 135)}ms`;
        observer.observe(el);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScrollReveals);
  } else {
    initScrollReveals();
  }
})();
