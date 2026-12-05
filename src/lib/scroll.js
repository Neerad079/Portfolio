import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Smooth scrolling (Lenis) plus a shared lock used by the loader, modal and mobile menu.
 * Lenis drives the native scroll position, so `position: sticky`, IntersectionObserver
 * and scroll listeners all keep working.
 */
let lenis = null;
const locks = new Set();

export function initSmoothScroll() {
  if (lenis || typeof window === 'undefined') return lenis;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  lenis = new Lenis({
    autoRaf: true,
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    anchors: { offset: -72 },
    prevent: (node) => node.closest?.('[data-lenis-prevent]') != null,
  });
  if (locks.size) lenis.stop();
  return lenis;
}

export function destroySmoothScroll() {
  lenis?.destroy();
  lenis = null;
}

/** Lock or unlock page scroll for a named reason (e.g. 'intro', 'modal'). */
export function setScrollLock(reason, locked) {
  if (locked) locks.add(reason);
  else locks.delete(reason);
  if (!lenis) return;
  if (locks.size) lenis.stop();
  else lenis.start();
}

/** Scroll the page to a y position, through Lenis when it is running. */
export function scrollToY(y) {
  if (lenis) lenis.scrollTo(y, { duration: 1.1 });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true });
  else window.scrollTo(0, 0);
}
