import { useEffect, useRef, useState } from 'react';
import { INTRO, heroMarkRect, introTime, shouldPlayIntro } from '../../lib/intro';
import { setScrollLock, scrollToTop } from '../../lib/scroll';

// The mark is one closed outline, so a single line can enter, draw it and leave. Grid is 66 x 50.
const OUTLINE = [
  [0, 50], [0, 0], [20, 0], [30, 50], [30, 0], [62, 0], [62, 28], [54, 28], [66, 50],
  [56, 50], [44, 28], [40, 28], [40, 50], [20, 50], [10, 0], [10, 50], [0, 50],
];
const HOLE = [[40, 9], [52, 9], [52, 19], [40, 19], [40, 9]];

const easeIn = (t) => t ** 3;
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
/** Progress of t between a and b, eased. */
const seg = (t, a, b, ease = easeInOut) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));

/** Intro: one line draws the NR, drops to the name, and the page rises out of it. Timing: lib/intro.js. */
export default function Loader() {
  const [playing, setPlaying] = useState(shouldPlayIntro);
  const fill = useRef(null);
  const trace = useRef(null);
  const hole = useRef(null);
  const rule = useRef(null);
  const head = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!playing) return undefined;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    scrollToTop();
    setScrollLock('intro', true);
    root.classList.add('intro');

    const name = document.querySelector('.hero__name');
    let traceLen = 0;
    let holeLen = 0;
    let lead = 0; // the stretch from the screen edge to the mark
    let baseY = 0;
    let nameY = 0;

    const layout = () => {
      const r = heroMarkRect();
      const at = ([x, y]) => `${(r.cx + (x / 66 - 0.5) * r.w).toFixed(1)} ${(r.cy + (y / 50 - 0.5) * r.h).toFixed(1)}`;
      const outline = OUTLINE.map(at).join(' L');
      const inner = HOLE.map(at).join(' L');
      lead = r.cx - r.w / 2;
      baseY = r.cy + r.h / 2;
      trace.current.setAttribute('d', `M0 ${baseY} L${outline}`);
      hole.current.setAttribute('d', `M${inner}`);
      fill.current.setAttribute('d', `M${outline}Z M${inner}Z`);
      traceLen = trace.current.getTotalLength();
      holeLen = hole.current.getTotalLength();
      trace.current.style.strokeDasharray = `${traceLen} ${traceLen}`;
      hole.current.style.strokeDasharray = `${holeLen} ${holeLen}`;
    };
    layout();
    window.addEventListener('resize', layout);

    let raf = 0;
    const frame = (now) => {
      const t = introTime(now);
      if (t >= INTRO.done) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(frame);

      const drawn = seg(t, 150, 480, easeIn) * lead + seg(t, 480, 1750) * (traceLen - lead);
      const lineOpacity = 1 - seg(t, 1850, 2100);
      trace.current.style.strokeDashoffset = traceLen - drawn;
      trace.current.style.opacity = lineOpacity;
      hole.current.style.strokeDashoffset = holeLen * (1 - seg(t, 1350, 1750));
      hole.current.style.opacity = lineOpacity;
      fill.current.style.opacity = seg(t, 1750, 1950, easeOut) * (1 - seg(t, 2150, 2500));

      // The line leaves the mark, drops to the name and sweeps across under it.
      if (t < INTRO.name && name) nameY = name.getBoundingClientRect().bottom + 2;
      const y = baseY + (nameY - baseY) * seg(t, 1800, 2250);
      const x = lead + (window.innerWidth - lead) * seg(t, 1750, 2150);
      rule.current.setAttribute('x2', x);
      rule.current.setAttribute('y1', y);
      rule.current.setAttribute('y2', y);
      rule.current.style.opacity = t > 1750 ? 1 - seg(t, 2900, 3400) : 0;

      const tip = t < 1750 ? trace.current.getPointAtLength(drawn) : { x, y };
      head.current.setAttribute('cx', tip.x);
      head.current.setAttribute('cy', tip.y);
      head.current.style.opacity = t < 150 ? 0 : 1 - seg(t, 2100, 2350);

      root.classList.toggle('intro-name', t >= INTRO.name);
      root.classList.toggle('intro-reveal', t >= INTRO.reveal);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', layout);
      root.classList.remove('intro', 'intro-name', 'intro-reveal');
      setScrollLock('intro', false);
    };
  }, [playing]);

  if (!playing) return null;

  return (
    <div className="loader" aria-hidden="true">
      <svg>
        <path ref={fill} className="loader__fill" fillRule="evenodd" />
        <path ref={trace} className="loader__line" />
        <path ref={hole} className="loader__line" />
        <line ref={rule} className="loader__line" x1="0" />
        <circle ref={head} className="loader__head" r="5" />
      </svg>
    </div>
  );
}
