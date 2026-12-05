import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SectionLabel } from './common';
import ProjectModal from './ProjectModal';
import RepoMarquee from './RepoMarquee';
import { FEATURED_PROJECTS, GITHUB_REPOS } from '../../data/portfolioData';
import { GithubIcon } from '../Icons';
import { scrollToY } from '../../lib/scroll';
import { workGlobe } from '../../lib/workGlobe';
import { PREVIEWS } from '../../three/projectPreviews';

const pad = (n) => String(n).padStart(2, '0');
const N = FEATURED_PROJECTS.length;
// Scroll distance spent on each project while the stage is pinned.
const VH_PER_PROJECT = 90;
// Short tags for the other repos, shown as small nodes on the globe.
const REPO_TAGS = {
  orbit: 'orbit',
  'spring-boot-redis-cache': 'redis',
  GithubActions: 'ci/cd',
  OAuth2: 'oauth2',
  'springboot-docker-mysql': 'docker',
  'Inspect-iq': 'inspect',
  'neetcode-submissions': 'dsa',
};

const smoothstep = (t) => t * t * (3 - 2 * t);
// Hold on each project for part of the scroll, then turn to the next one.
function dwell(v) {
  const i = Math.floor(v);
  if (i >= N - 1) return N - 1;
  const f = v - i;
  return i + smoothstep(Math.min(1, Math.max(0, (f - 0.2) / 0.6)));
}

/** A project's "how it works" loop on a canvas. Plays only while it is the active, visible preview. */
function WorkPreview({ project, isActive, running }) {
  const canvasRef = useRef(null);
  const preview = PREVIEWS[project.id];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !preview) return undefined;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    };
    const draw = (time) => {
      ctx.setTransform(canvas.width / 400, 0, 0, canvas.height / 300, 0, 0);
      preview.draw(ctx, time);
    };
    fit();
    let raf = 0;
    let start = 0;
    const loop = (now) => {
      if (!start) start = now;
      draw((now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    const play = isActive && running && !reduced;
    document.fonts.ready.then(() => {
      if (play) raf = requestAnimationFrame(loop);
      else draw(preview.still); // a complete, readable frame
    });
    const ro = new ResizeObserver(() => {
      fit();
      if (!play) draw(preview.still);
    });
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [isActive, running, preview]);

  return <canvas ref={canvasRef} className="work__preview-canvas" role="img" aria-label={preview?.label} />;
}

export default function Work() {
  const [active, setActive] = useState(0); // the project whose preview has been pulled out of the globe
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false); // section on screen: previews may animate
  const [pinned, setPinned] = useState(false);
  const [openProject, setOpenProject] = useState(null);
  const pinRef = useRef(null);
  const current = FEATURED_PROJECTS[active] ?? FEATURED_PROJECTS[0];
  const [, ...subParts] = current.title.split(' — ');

  // Tell the globe which projects it carries.
  useEffect(() => {
    workGlobe.items = FEATURED_PROJECTS.map((p) => ({ name: p.name }));
    workGlobe.repos = GITHUB_REPOS.map((r) => REPO_TAGS[r.name]).filter(Boolean);
  }, []);

  useEffect(() => {
    workGlobe.active = active;
  }, [active]);

  // Tether: a glowing curve from the locked project on the globe to its preview card, with a
  // pulse travelling along it (the preview is "fetched" from the globe).
  const tetherRef = useRef(null);
  const previewRef = useRef(null);
  useEffect(() => {
    const svg = tetherRef.current;
    if (!svg || !running || !pinned) return undefined;
    const [glow, line, dot, end] = svg.children;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let alpha = 0;
    const start = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const a = workGlobe.anchor;
      const card = previewRef.current?.getBoundingClientRect();
      alpha += ((a && card ? a.alpha : 0) - alpha) * 0.15;
      svg.style.opacity = alpha.toFixed(3);
      if (!a || !card || alpha < 0.01) return;
      // From the edge of the node toward the card's top-left corner.
      const bx = card.left + 2;
      const by = card.top + card.height * 0.22;
      const ang = Math.atan2(by - a.y, bx - a.x);
      const ax = a.x + Math.cos(ang) * (a.r + 10);
      const ay = a.y + Math.sin(ang) * (a.r + 10);
      const c1x = ax + (bx - ax) * 0.15;
      const c1y = by;
      const c2x = ax;
      const c2y = ay + (by - ay) * 0.6;
      const d = `M ${ax.toFixed(1)} ${ay.toFixed(1)} C ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${bx.toFixed(1)} ${by.toFixed(1)}`;
      glow.setAttribute('d', d);
      line.setAttribute('d', d);
      end.setAttribute('cx', bx.toFixed(1));
      end.setAttribute('cy', by.toFixed(1));
      const t = reduced ? 0.6 : (((now - start) / 1000) * 0.6) % 1;
      const mt = 1 - t;
      const px = mt * mt * mt * ax + 3 * mt * mt * t * c2x + 3 * mt * t * t * c1x + t * t * t * bx;
      const py = mt * mt * mt * ay + 3 * mt * mt * t * c2y + 3 * mt * t * t * c1y + t * t * t * by;
      dot.setAttribute('cx', px.toFixed(1));
      dot.setAttribute('cy', py.toFixed(1));
      dot.setAttribute('opacity', reduced ? '0' : Math.sin(t * Math.PI).toFixed(2));
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      svg.style.opacity = '0';
    };
  }, [running, pinned]);

  useEffect(() => {
    const el = pinRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([entry]) => setRunning(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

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
      const position = dwell(p * (N - 1));
      workGlobe.position = position; // the globe turns continuously with the scroll
      setActive(Math.round(position)); // the preview swaps at the halfway point of each turn
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pinned]);

  // Rail buttons: while pinned, scroll to that project's stop; otherwise turn the globe directly.
  const goTo = (i) => {
    const el = pinRef.current;
    if (pinned && el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const total = el.offsetHeight - window.innerHeight;
      scrollToY(top + (i / (N - 1)) * total + 1);
    } else {
      workGlobe.position = i;
      setActive(i);
    }
  };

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
              <div className="work__rail">
                {FEATURED_PROJECTS.map((p, i) => (
                  <button
                    type="button"
                    key={p.id}
                    className={`work__rail-item ${i === active ? 'is-on' : ''}`}
                    aria-current={i === active ? 'true' : undefined}
                    onClick={() => goTo(i)}
                  >
                    <span className="meta">{pad(i + 1)}</span>
                    <span className="work__rail-name">{p.name}</span>
                  </button>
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

            <div className="work__globe" data-globe-anchor>
              <svg ref={tetherRef} className="work__tether" aria-hidden="true">
                <path className="work__tether-glow" />
                <path className="work__tether-line" />
                <circle className="work__tether-dot" r="4" />
                <circle className="work__tether-end" r="3.5" />
              </svg>
              <button
                ref={previewRef}
                type="button"
                className="work__preview"
                onClick={() => setOpenProject(current)}
                aria-label={`Open the ${current.name} case study`}
              >
                {FEATURED_PROJECTS.map((p, i) => (
                  <span key={p.id} className={`work__preview-card ${i === active ? 'is-active' : ''}`} aria-hidden={i !== active}>
                    <WorkPreview project={p} isActive={i === active} running={running} />
                  </span>
                ))}
              </button>
              <p className="meta meta--dim work__hint">
                {pinned ? 'Scroll to turn the globe' : 'Tap a project name to turn the globe'}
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
