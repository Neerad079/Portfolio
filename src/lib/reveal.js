/**
 * Scroll reveals. Any element with `data-reveal` fades/rises in once when it enters
 * the viewport. Optional `data-reveal-delay="n"` staggers siblings (n * 70ms).
 * Content is only hidden once this has run (html.js-reveal), so nothing is lost without JS.
 */
export function initReveal() {
  if (typeof window === 'undefined') return () => {};
  const root = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  root.classList.add('js-reveal');

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
  );

  const observe = (scope) =>
    scope.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => {
      const d = el.getAttribute('data-reveal-delay');
      if (d) el.style.setProperty('--reveal-delay', `${Number(d) * 70}ms`);
      io.observe(el);
    });
  observe(document);

  // Pick up elements rendered later (e.g. switching architecture tabs).
  const mo = new MutationObserver(() => observe(document));
  mo.observe(document.body, { childList: true, subtree: true });

  return () => {
    io.disconnect();
    mo.disconnect();
  };
}
