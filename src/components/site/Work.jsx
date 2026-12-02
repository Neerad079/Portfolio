import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SectionLabel } from './common';
import ProjectModal from './ProjectModal';
import RepoMarquee from './RepoMarquee';
import FlexCarousel from '../ui/flex/FlexCarousel';
import { FEATURED_PROJECTS } from '../../data/portfolioData';
import { GithubIcon } from '../Icons';

const pad = (n) => String(n).padStart(2, '0');
const N = FEATURED_PROJECTS.length;
// Scroll distance spent on each project while the stage is pinned.
const VH_PER_PROJECT = 85;

function supportsWebGL2() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

export default function Work() {
  const [active, setActive] = useState(0); // what the details panel shows (follows the carousel)
  const [scrollIndex, setScrollIndex] = useState(0); // what scrolling asks the carousel to show
  const [progress, setProgress] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [openProject, setOpenProject] = useState(null);
  const pinRef = useRef(null);
  const webgl2 = useMemo(supportsWebGL2, []);
  const current = FEATURED_PROJECTS[active] ?? FEATURED_PROJECTS[0];
  const [, ...subParts] = current.title.split(' — ');

  const items = useMemo(
    () =>
      FEATURED_PROJECTS.map((p) => ({
        src: p.cover,
        alt: `${p.name}: ${p.tagline}`,
        title: p.name,
        subtitle: p.date,
      })),
    []
  );

  // Desktop: pin the stage and map scroll progress to the active project.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 901px)');
    const update = () => setPinned(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!pinned) return undefined;
    const onScroll = () => {
      const el = pinRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(total, 1)));
      setProgress(p);
      setScrollIndex(Math.min(N - 1, Math.floor(p * N)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pinned]);

  return (
    <section id="projects" className="section work" data-scene="projects">
      <div className="container">
        <SectionLabel num="04" title="Selected work" aside={`${N} case studies`} />
        <div className="work__head">
          <h2 className="h2" data-reveal>
            Built, tested, <em>shipped.</em>
          </h2>
          <p className="lede" data-reveal data-reveal-delay="1">
            Backends with real security, real schemas and real tests, plus the interfaces on top. Keep scrolling to move
            through them, or open one for the full architecture.
          </p>
        </div>
      </div>

      <div
        className={`work__pin ${pinned ? 'is-pinned' : ''}`}
        ref={pinRef}
        style={pinned ? { height: `calc(100vh + ${(N - 1) * VH_PER_PROJECT}vh)` } : undefined}
      >
        <div className="work__sticky">
          <div className="container work__stage">
            <article className="work__detail" aria-live="polite">
              <div className="work__rail" aria-hidden="true">
                {FEATURED_PROJECTS.map((p, i) => (
                  <span key={p.id} className={`work__rail-item ${i === active ? 'is-on' : ''}`}>
                    <span className="meta">{pad(i + 1)}</span>
                    <span className="work__rail-name">{p.name}</span>
                  </span>
                ))}
                <span className="work__rail-bar">
                  <span style={{ transform: `scaleX(${pinned ? progress : (active + 1) / N})` }} />
                </span>
              </div>

              <div className="work__swap" key={current.id}>
                <div className="work__detail-top">
                  <span className="meta work__badge">{current.badge}</span>
                  <span className="meta meta--dim">{current.date}</span>
                </div>
                <h3 className="work__title">
                  {current.name}
                  {subParts.length > 0 && <em> {subParts.join(' — ')}</em>}
                </h3>
                <p className="work__overview">{current.overview}</p>

                <dl className="work__metrics">
                  {current.metrics.map((m) => (
                    <div key={m.label}>
                      <dd>{m.value}</dd>
                      <dt className="meta meta--dim">{m.label}</dt>
                    </div>
                  ))}
                </dl>

                <ul className="tags">
                  {current.stack.slice(0, 7).map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>

                <div className="work__actions">
                  <button className="pill pill--solid" onClick={() => setOpenProject(current)}>
                    Open case study <ArrowUpRight size={14} />
                  </button>
                  {current.github && (
                    <a className="pill" href={current.github} target="_blank" rel="noopener noreferrer">
                      <GithubIcon size={14} /> Source
                    </a>
                  )}
                  {current.liveUrl && (
                    <a className="pill" href={current.liveUrl} target="_blank" rel="noopener noreferrer">
                      Live <ArrowUpRight size={14} />
                    </a>
                  )}
                </div>
              </div>
            </article>

            <div className="work__carousel">
              {webgl2 ? (
                <FlexCarousel
                  items={items}
                  preset="liquid"
                  intro="rise"
                  cardHeight={0.72}
                  gap={18}
                  squeeze={0.2}
                  radius={14}
                  fit="natural"
                  captions
                  focusOnClick={false}
                  captureWheel={false}
                  index={pinned ? scrollIndex : undefined}
                  onChange={(i) => setActive(i)}
                  onSelect={(i) => setOpenProject(FEATURED_PROJECTS[i])}
                />
              ) : (
                <ul className="work__fallback">
                  {FEATURED_PROJECTS.map((p, i) => (
                    <li key={p.id}>
                      <button className={i === active ? 'is-active' : ''} onClick={() => setActive(i)}>
                        <img src={p.cover} alt={p.name} loading="lazy" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="meta meta--dim work__hint">
                {pinned ? 'Scroll to move · drag or ← →' : 'Drag or use ← →'} · click the center card to open
              </p>
            </div>
          </div>
        </div>
      </div>

      <RepoMarquee />

      <ProjectModal project={openProject} onClose={() => setOpenProject(null)} />
    </section>
  );
}
