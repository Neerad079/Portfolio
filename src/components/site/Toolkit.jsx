import { useEffect, useRef, useState } from 'react';
import { SectionLabel } from './common';
import { SKILL_CATEGORIES } from '../../data/portfolioData';
import { createOrbits } from '../../three/orbits';

const CYCLE_MS = 3600;
const PAUSE_MS = 9000; // after a click, stay on that group for a while

export default function Toolkit() {
  const [active, setActive] = useState(1);
  const [visible, setVisible] = useState(false);
  const [flat, setFlat] = useState(false); // no WebGL: show the plain list
  const canvas = useRef(null);
  const tags = useRef(SKILL_CATEGORIES.map(() => []));
  const orbits = useRef(null);
  const touched = useRef(-Infinity);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      orbits.current = createOrbits({ canvas: el, groups: SKILL_CATEGORIES, tags: tags.current, reducedMotion });
    } catch {
      setFlat(true);
      return undefined;
    }
    const io = new IntersectionObserver((entries) => {
      const on = entries.at(-1).isIntersecting;
      setVisible(on);
      orbits.current?.run(on);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      orbits.current?.dispose();
      orbits.current = null;
    };
  }, []);

  useEffect(() => orbits.current?.show(active), [active]);

  // Tours the groups by itself while on screen.
  useEffect(() => {
    if (!visible || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => {
      if (performance.now() - touched.current > PAUSE_MS) setActive((k) => (k + 1) % SKILL_CATEGORIES.length);
    }, CYCLE_MS);
    return () => clearInterval(id);
  }, [visible]);

  const pick = (k) => {
    touched.current = performance.now();
    setActive(k);
  };

  return (
    <section id="toolkit" className="section toolkit" data-scene="quiet">
      <div className="container">
        <SectionLabel num="05" title="Toolkit" aside="What I reach for" />

        <div className="toolkit__grid">
          <h2 className="h2 toolkit__title" data-reveal>
            Java at the core, <em>everything it takes to ship around it.</em>
          </h2>

          {!flat && (
            <div className="orbits" aria-hidden="true">
              <canvas ref={canvas} />
              <span className="orbits__core">Java</span>
              {SKILL_CATEGORIES.map((cat, k) =>
                cat.skills.map((s, i) => (
                  <span
                    key={s.name}
                    ref={(el) => {
                      tags.current[k][i] = el;
                    }}
                    className={`orbits__tag ${s.highlight ? 'is-core' : ''}`}
                  >
                    {s.short ?? s.name}
                    <small>{s.badge}</small>
                  </span>
                ))
              )}
            </div>
          )}

          <div className="toolkit__groups" data-reveal data-reveal-delay="1">
            <ul>
              {SKILL_CATEGORIES.map((cat, k) => (
                <li key={cat.id}>
                  <button className={`group ${k === active ? 'is-on' : ''}`} aria-pressed={k === active} onClick={() => pick(k)}>
                    <span>{cat.short ?? cat.name}</span>
                    <small>{cat.description}</small>
                  </button>
                </li>
              ))}
            </ul>
            <p className="toolkit__key">
              <span className="status__dot" aria-hidden="true" /> Gold marks what I use every day
            </p>
          </div>

          {/* The full list: for screen readers and search, and on screen when WebGL is missing. */}
          <div className={flat ? 'toolkit__list' : 'visually-hidden'}>
            {SKILL_CATEGORIES.map((cat) => (
              <div key={cat.id}>
                <h3>{cat.name}</h3>
                <p>{cat.skills.map((s) => s.name).join(', ')}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
