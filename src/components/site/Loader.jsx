import { useEffect, useState } from 'react';
import { NR_PATHS } from '../NRMark';
import { setScrollLock, scrollToTop } from '../../lib/scroll';

/**
 * Intro loader, timed to the reference:
 *   0.35s–1.65s  NR draws itself stroke by stroke on black
 *   1.65s–2.25s  hold
 *   2.25s–2.8s   mark greys out, overlay clears, page text fades in
 *   2.5s–3.9s    loose dust converges into the particle NR (ParticleField)
 */
export const LOADER_MS = {
  leave: 2250,
  done: 2850,
  converge: 2500,
  convergeDuration: 1400,
};

// Stroke order and wipe direction for each piece of the mark.
const STROKES = {
  'n-left': { dir: 'down', delay: 350, dur: 380 },
  'n-diag': { dir: 'down', delay: 700, dur: 360 },
  spine: { dir: 'up', delay: 1020, dur: 320 },
  bowl: { dir: 'right', delay: 1280, dur: 300 },
  leg: { dir: 'down', delay: 1460, dur: 260 },
};

let decided = null;
/** Decided once per page load so Loader and ParticleField agree. */
export function shouldPlayLoader() {
  if (decided !== null) return decided;
  if (typeof window === 'undefined') return (decided = false);
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const skip = new URLSearchParams(window.location.search).has('nointro');
  decided = !reduced && !skip;
  return decided;
}

export default function Loader() {
  const [phase, setPhase] = useState(() => (shouldPlayLoader() ? 'draw' : 'done'));

  useEffect(() => {
    const root = document.documentElement;
    if (phase === 'done') {
      root.classList.remove('intro', 'intro-reveal');
      setScrollLock('intro', false);
      return undefined;
    }
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    scrollToTop();
    setScrollLock('intro', true);
    root.classList.add('intro');
    const t1 = setTimeout(() => {
      setPhase('leave');
      root.classList.add('intro-reveal');
    }, LOADER_MS.leave);
    const t2 = setTimeout(() => setPhase('done'), LOADER_MS.done);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase === 'done']);

  if (phase === 'done') return null;

  return (
    <div className={`loader ${phase === 'leave' ? 'is-leaving' : ''}`} aria-hidden="true">
      <svg className="loader__mark" width={44 * (66 / 50)} height={44} viewBox="0 0 66 50">
        {NR_PATHS.map((p) => {
          const s = STROKES[p.id];
          return (
            <path
              key={p.id}
              d={p.d}
              fillRule={p.evenOdd ? 'evenodd' : undefined}
              fill="currentColor"
              className={`loader__stroke loader__stroke--${s.dir}`}
              style={{ animationDelay: `${s.delay}ms`, animationDuration: `${s.dur}ms` }}
            />
          );
        })}
      </svg>
    </div>
  );
}
