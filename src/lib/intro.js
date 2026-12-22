/**
 * Shared by the loader (the line that draws the NR) and the particle field (the NR it turns into),
 * so both agree on whether the intro plays, what time it is, and where the mark stands.
 *
 *   0.15s–1.75s  one gold-tipped line enters from the left and draws the whole NR
 *   1.75s–2.25s  the mark fills in while the line drops to the name and sweeps across
 *   2.2s–3.7s    the mark breaks into particles; the name rises out of the line
 *   2.7s–3.4s    navigation and intro text fade in
 */
export const INTRO = {
  name: 2200,
  reveal: 2700,
  converge: 2200,
  convergeDuration: 1500,
  done: 3500,
};

/** Where the hero NR sits: x/y = offset from the centre, h = height, all as fractions of the view. */
export const HERO_MARK = { x: 0, y: 0.1, h: 0.4 };
export const HERO_MARK_SMALL = { x: 0, y: 0.14, h: 0.24 };

/** The hero mark's box on screen, in px. */
export function heroMarkRect() {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const m = W < 760 ? HERO_MARK_SMALL : HERO_MARK;
  const h = m.h * H;
  return { cx: W * (0.5 + m.x), cy: H * (0.5 - m.y), w: (h * 66) / 50, h };
}

let decided = null;
/** Decided once per page load so everything agrees. */
export function shouldPlayIntro() {
  if (decided !== null) return decided;
  if (typeof window === 'undefined') return (decided = false);
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const skip = new URLSearchParams(window.location.search).has('nointro');
  decided = !reduced && !skip;
  return decided;
}

let start = 0;
let warmUp = 0;
let lastFrame = -1;
/**
 * Milliseconds since the intro began, for a requestAnimationFrame timestamp. The clock starts on the
 * third frame, after the slow first ones (shader compile, particle setup), so nothing is skipped.
 */
export function introTime(now) {
  if (start) return now - start;
  if (now !== lastFrame) {
    lastFrame = now;
    if (++warmUp > 2) start = now;
  }
  return 0;
}
