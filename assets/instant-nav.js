/**
 * Grevix Lightweight Navigation & Motion Engine
 * - Subtle top hairline loading progress indicator on entry & navigation
 * - Monospace telemetry breadcrumb decode on paint
 * - Hover/touch prefetching without background CPU/memory overhead
 * - GPU-composited scroll reveals (respecting prefers-reduced-motion)
 */
(function() {
  const prefetched = new Set();
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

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

  function scrambleTelemetry() {
    if (reducedMotion) return;
    const nodes = document.querySelectorAll('.breadcrumb span:first-child, .home-breadcrumb span, .blog-tag');
    nodes.forEach((el) => {
      if (el.dataset.gxDecoded) return;
      el.dataset.gxDecoded = '1';
      const target = el.textContent;
      if (!target || target.length > 48) return;
      const start = performance.now();
      const duration = 420;
      const chars = target.split('');

      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const settledCount = Math.floor(progress * chars.length);
        let out = '';
        for (let i = 0; i < chars.length; i++) {
          const ch = chars[i];
          if (i < settledCount || /[\s/.\-\[\]:]/.test(ch)) {
            out += ch;
          } else {
            out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          }
        }
        el.textContent = out;
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          el.textContent = target;
        }
      }
      requestAnimationFrame(tick);
    });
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

  function revealVisibleNow() {
    const pending = document.querySelectorAll('.gx-reveal:not(.is-visible)');
    pending.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.97) {
        el.classList.add('is-visible');
        if (revealObserver) revealObserver.unobserve(el);
      }
    });
  }

  function observeReveals(scope) {
    const root = scope || document;
    const targets = root.querySelectorAll(
      '.why-card, .explore-item, .philosophy-item, .flagship-card, .list-row, .member-card, .bottom-cta, .blog-newsletter, .blog-card, .guideline-card, .section-header, .legal-section'
    );
    if (!targets.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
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
      el.classList.add('gx-reveal');
      el.style.transitionDelay = `${Math.min((idx % 4) * 65, 195)}ms`;
      if (rect.top < window.innerHeight * 0.96) {
        requestAnimationFrame(() => el.classList.add('is-visible'));
      } else {
        revealObserver.observe(el);
      }
    });
  }

  let scrollScheduled = false;
  window.addEventListener('scroll', () => {
    if (scrollScheduled) return;
    scrollScheduled = true;
    requestAnimationFrame(() => {
      scrollScheduled = false;
      revealVisibleNow();
    });
  }, { passive: true });

  window.__gxObserveReveals = observeReveals;

  function initMotion() {
    triggerTopLoader();
    scrambleTelemetry();
    observeReveals(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMotion);
  } else {
    initMotion();
  }
})();
