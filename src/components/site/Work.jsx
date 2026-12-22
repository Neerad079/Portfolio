import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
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

// Spherical coordinates of icosahedron corners 5, 9 and 2 (matching workGlobeNodes.js).
const COORDS = ['+31.7°N 000.0°E', '+00.0°N 058.3°E', '-58.3°S 090.0°W'];

// Secondary GitHub repos shown as minor clickable nodes on the globe.
const REPO_TAGS = {
  'spring-boot-redis-cache': 'redis',
  OAuth2: 'oauth2',
  'springboot-docker-mysql': 'docker',
  'Inspect-iq': 'inspect',
  'neetcode-submissions': 'dsa',
};

const GLOBE_REPOS = [
  ...GITHUB_REPOS.filter((r) => REPO_TAGS[r.name]).map((r) => ({
    id: `r-${r.name}`,
    tag: REPO_TAGS[r.name],
    label: r.label,
    lang: r.lang,
    url: r.url,
  })),
  {
    id: 'r-portfolio',
    tag: 'site',
    label: 'Portfolio',
    lang: 'React · Vite',
    url: 'https://github.com/Neerad079/Portfolio',
  },
];

const smoothstep = (t) => t * t * (3 - 2 * t);
// Hold on each project for part of the scroll, then turn smoothly to the next one.
function dwell(v) {
  const i = Math.floor(v);
  if (i >= N - 1) return N - 1;
  const f = v - i;
  return i + smoothstep(Math.min(1, Math.max(0, (f - 0.2) / 0.6)));
}

/** A project's "how it works" loop drawn on a crisp 2D canvas. Plays only while active & visible. */
function WorkPreview({ project, isActive, running }) {
  const canvasRef = useRef(null);
  const preview = PREVIEWS[project.id];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !preview) return undefined;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alive = true;
    // Phones give the preview a portrait box; use the stacked layout there so text stays readable.
    const landscape = { draw: preview.draw, still: preview.still, w: preview.w ?? 400, h: preview.h ?? 300 };
    let layout = landscape;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      const tall = preview.portrait && canvas.clientHeight > canvas.clientWidth;
      layout = tall ? preview.portrait : landscape;
    };
    const draw = (time) => {
      if (!canvas.width || !canvas.height) return;
      // One scale for both axes, centred, so a loop with other proportions isn't stretched.
      const k = Math.min(canvas.width / layout.w, canvas.height / layout.h);
      ctx.setTransform(k, 0, 0, k, (canvas.width - layout.w * k) / 2, (canvas.height - layout.h * k) / 2);
      layout.draw(ctx, time);
    };
    fit();
    let raf = 0;
    let start = 0;
    const loop = (now) => {
      if (!alive) return;
      if (!start) start = now;
      draw((now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    const play = isActive && running && !reduced;
    document.fonts.ready.then(() => {
      if (!alive) return;
      if (play) raf = requestAnimationFrame(loop);
      else draw(layout.still);
    });
    const ro = new ResizeObserver(() => {
      fit();
      if (!play) draw(layout.still);
    });
    ro.observe(canvas);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [isActive, running, preview]);

  return <canvas ref={canvasRef} className="work__preview-canvas" role="img" aria-label={preview?.label} />;
}

export default function Work() {
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [showRepos, setShowRepos] = useState(true);
  const [focusedRepo, setFocusedRepo] = useState(null);
  const [openIdx, setOpenIdx] = useState(null);

  const pinRef = useRef(null);
  const globeRef = useRef(null);
  const tetherRef = useRef(null);
  const previewRef = useRef(null);
  const dragStateRef = useRef({ active: false, downX: 0, downY: 0, lastX: 0, lastY: 0, moved: false });
  const pinnedRef = useRef(false);
  const activeRef = useRef(0);
  activeRef.current = active;

  const current = FEATURED_PROJECTS[active] ?? FEATURED_PROJECTS[0];
  const [, ...subParts] = current.title.split(' — ');

  // Navigate to project i: while pinned scroll to its stop; otherwise spin directly.
  const goTo = useCallback((i) => {
    const idx = ((i % N) + N) % N;
    workGlobe.freeSpin = false;
    workGlobe.focusRepoIdx = -1;
    workGlobe.velX = 0;
    workGlobe.velY = 0;
    setFocusedRepo(null);

    const el = pinRef.current;
    if (pinnedRef.current && el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const total = Math.max(el.offsetHeight - window.innerHeight, 1);
      scrollToY(top + (idx / (N - 1)) * total + (idx === 0 ? 0 : 1));
    } else {
      workGlobe.position = idx;
      setActive(idx);
      setProgress(idx / (N - 1));
    }
  }, []);

  // "See the project" links elsewhere on the page land on that project, not just on the section.
  useEffect(() => {
    const onShow = (e) => {
      const idx = FEATURED_PROJECTS.findIndex((p) => p.id === e.detail);
      if (idx < 0) return;
      goTo(idx);
      if (!pinnedRef.current && pinRef.current) scrollToY(pinRef.current.getBoundingClientRect().top + window.scrollY - 72);
    };
    window.addEventListener('show-project', onShow);
    return () => window.removeEventListener('show-project', onShow);
  }, [goTo]);

  // Register featured items, repo discs, and drag-snap callbacks on the shared globe bridge.
  useEffect(() => {
    workGlobe.items = FEATURED_PROJECTS.map((p) => ({ name: p.name }));
    workGlobe.repos = GLOBE_REPOS;
    workGlobe.onSnapFeatured = (idx) => {
      setFocusedRepo(null);
      if (idx !== activeRef.current) goTo(idx);
    };
    workGlobe.onSnapRepo = (repo) => {
      setFocusedRepo(repo);
    };
    return () => {
      workGlobe.onSnapFeatured = null;
      workGlobe.onSnapRepo = null;
    };
  }, [goTo]);

  useEffect(() => {
    workGlobe.active = active;
  }, [active]);

  useEffect(() => {
    workGlobe.showRepos = showRepos;
    if (!showRepos) {
      workGlobe.focusRepoIdx = -1;
      if (workGlobe.freeSpin && !workGlobe.dragging) workGlobe.freeSpin = false;
      setFocusedRepo(null);
    }
  }, [showRepos]);

  // Animated glowing SVG tether connecting the locked 3D globe node to the floating live preview card.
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
      const targetA = a && card && !workGlobe.dragging && workGlobe.focusRepoIdx < 0 ? a.alpha : 0;
      alpha += (targetA - alpha) * 0.16;
      svg.style.opacity = alpha.toFixed(3);
      if (!a || !card || alpha < 0.01) return;

      const bx = card.left + 2;
      const by = card.top + card.height * 0.24;
      const ang = Math.atan2(by - a.y, bx - a.x);
      const ax = a.x + Math.cos(ang) * (a.r + 10);
      const ay = a.y + Math.sin(ang) * (a.r + 10);
      const c1x = ax + (bx - ax) * 0.16;
      const c1y = ay + (by - ay) * 0.64;
      const c2x = bx - (bx - ax) * 0.42;
      const c2y = by;
      const d = `M ${ax.toFixed(1)} ${ay.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${bx.toFixed(1)} ${by.toFixed(1)}`;
      glow.setAttribute('d', d);
      line.setAttribute('d', d);
      end.setAttribute('cx', bx.toFixed(1));
      end.setAttribute('cy', by.toFixed(1));

      if (!reduced) {
        const elapsed = (now - start) / 1000;
        line.style.strokeDashoffset = `${(-elapsed * 26).toFixed(1)}`;
        const t = (elapsed * 0.62) % 1;
        const mt = 1 - t;
        const px = mt * mt * mt * ax + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t * t * t * bx;
        const py = mt * mt * mt * ay + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t * t * t * by;
        dot.setAttribute('cx', px.toFixed(1));
        dot.setAttribute('cy', py.toFixed(1));
        dot.setAttribute('opacity', Math.sin(t * Math.PI).toFixed(2));
      } else {
        dot.setAttribute('opacity', '0');
      }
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

  // Desktop: pin the stage and map vertical scroll progress directly to the globe.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 901px)');
    const update = () => {
      pinnedRef.current = mq.matches;
      setPinned(mq.matches);
    };
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!pinned) return undefined;
    let lastY = window.scrollY;
    const onScroll = () => {
      const el = pinRef.current;
      if (!el) return;
      const movedY = Math.abs(window.scrollY - lastY);
      lastY = window.scrollY;
      // Scrolling seamlessly releases any paused repo-disc inspection back to scroll-fetch.
      if (movedY > 3 && !workGlobe.dragging && workGlobe.freeSpin) {
        workGlobe.freeSpin = false;
        workGlobe.focusRepoIdx = -1;
        setFocusedRepo(null);
      }
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(total, 1)));
      setProgress(p);
      const position = dwell(p * (N - 1));
      workGlobe.position = position;
      setActive(Math.round(position));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pinned]);

  // Keyboard ← / → steps projects while section is visible and modal is closed.
  useEffect(() => {
    if (!running || openIdx !== null) return undefined;
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'ArrowRight') goTo(activeRef.current + 1);
      else if (e.key === 'ArrowLeft') goTo(activeRef.current - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, openIdx, goTo]);

  // Free 360° quaternion arcball drag & click-any-disc hit-testing on the globe zone.
  const onGlobePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target.closest('.work__preview, .work__repo-toast, .work__hud-controls')) return;
    const el = globeRef.current;
    if (!el) return;
    el.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      active: true,
      downX: e.clientX,
      downY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
    workGlobe.dragging = true;
    workGlobe.freeSpin = true;
    workGlobe.focusRepoIdx = -1;
    workGlobe.velX = 0;
    workGlobe.velY = 0;
    setDragging(true);
    setFocusedRepo(null);
  };

  const onGlobePointerMove = (e) => {
    const ds = dragStateRef.current;
    if (!ds.active) return;
    const dx = e.clientX - ds.lastX;
    const dy = e.clientY - ds.lastY;
    ds.lastX = e.clientX;
    ds.lastY = e.clientY;
    if (Math.hypot(e.clientX - ds.downX, e.clientY - ds.downY) > 6) ds.moved = true;
    const sens = 0.0062;
    const ax = dx * sens;
    const ay = dy * sens;
    workGlobe.dragDeltaX += ax;
    workGlobe.dragDeltaY += ay;
    workGlobe.velX = ax * 0.86;
    workGlobe.velY = ay * 0.86;
  };

  const endGlobeDrag = (e) => {
    const ds = dragStateRef.current;
    if (!ds.active) return;
    ds.active = false;
    workGlobe.dragging = false;
    setDragging(false);

    if (!ds.moved && e) {
      const mx = e.clientX;
      const my = e.clientY;
      for (const hit of workGlobe.hitNodes) {
        if (Math.hypot(mx - hit.x, my - hit.y) <= hit.r + 8) {
          if (hit.type === 'featured') {
            goTo(hit.idx);
            return;
          }
          workGlobe.freeSpin = true;
          workGlobe.focusRepoIdx = hit.idx;
          workGlobe.velX = 0;
          workGlobe.velY = 0;
          setFocusedRepo(hit.repo);
          return;
        }
      }
      // Clicked empty space on globe: return smoothly to current scroll project.
      workGlobe.freeSpin = false;
      workGlobe.focusRepoIdx = -1;
    }
  };

  const onScrub = (e) => {
    const frac = Number(e.target.value) / 200;
    workGlobe.freeSpin = false;
    workGlobe.focusRepoIdx = -1;
    setFocusedRepo(null);
    const el = pinRef.current;
    if (pinned && el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const total = Math.max(el.offsetHeight - window.innerHeight, 1);
      window.scrollTo({ top: top + frac * total, behavior: 'auto' });
    } else {
      const idx = Math.round(frac * (N - 1));
      workGlobe.position = idx;
      setActive(idx);
      setProgress(frac);
    }
  };

  const dismissRepo = () => {
    setFocusedRepo(null);
    workGlobe.focusRepoIdx = -1;
    workGlobe.freeSpin = false;
  };

  const hudStatus = dragging
    ? 'Spinning globe…'
    : focusedRepo
      ? `Repo // ${focusedRepo.label}`
      : `Fetched · ${pad(active + 1)} / ${pad(N)}`;

  const openProject = openIdx !== null ? FEATURED_PROJECTS[openIdx] : null;
  const closeModal = useCallback(() => setOpenIdx(null), []);
  const stepModal = useCallback((delta) => setOpenIdx((i) => (i === null ? null : (i + delta + N) % N)), []);

  return (
    <section id="projects" className="section work" data-scene="projects">
      <div className="container">
        <SectionLabel num="04" title="Selected work" aside={`${N} case studies`} />
        <div className="work__head">
          <h2 className="h2" data-reveal>
            Built, tested, <em>shipped.</em>
          </h2>
          <p className="lede" data-reveal data-reveal-delay="1">
            Backends with real security, real schemas and real tests, plus the interfaces on top. Scroll to fetch from
            the globe, or drag it 360° to inspect orbiting repositories.
          </p>
        </div>
      </div>

      <div
        className={`work__pin ${pinned ? 'is-pinned' : ''}`}
        ref={pinRef}
        style={pinned ? { height: `calc(100vh + ${(N - 1) * VH_PER_PROJECT}vh)` } : undefined}
      >
        <div className="work__sticky">
          <div className="container work__frame">
            {/* Subtle Split Orbital Fetch telemetry bar */}
            <div className="work__hud">
              <div className="work__hud-left">
                <span className="work__hud-dot" aria-hidden="true" />
                <span className="meta">{hudStatus}</span>
                <span className="meta meta--dim work__hud-coords">LOCK // {COORDS[active]}</span>
              </div>
              <div className="work__hud-controls">
                <button
                  type="button"
                  className={`work__chip meta ${showRepos ? 'is-on' : ''}`}
                  aria-pressed={showRepos}
                  onClick={() => setShowRepos((s) => !s)}
                >
                  <i aria-hidden="true" />
                  Repo discs
                </button>
                <button
                  type="button"
                  className="work__icon-btn"
                  onClick={() => goTo(active - 1)}
                  aria-label="Previous project"
                  title="Previous (←)"
                >
                  <ArrowLeft size={14} />
                </button>
                <button
                  type="button"
                  className="work__icon-btn"
                  onClick={() => goTo(active + 1)}
                  aria-label="Next project"
                  title="Next (→)"
                >
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>

            <div className="work__stage">
              {/* LEFT: Verified .work__detail card */}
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
                    <span style={{ transform: `scaleX(${pinned ? Math.max(0.06, progress) : (active + 1) / N})` }} />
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
                    <button className="pill pill--solid" onClick={() => setOpenIdx(active)}>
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

              {/* RIGHT: Interactive 360° draggable Three.js particle globe + tethered live canvas loop */}
              <div
                ref={globeRef}
                className={`work__globe ${dragging ? 'is-dragging' : ''}`}
                data-globe-anchor
                onPointerDown={onGlobePointerDown}
                onPointerMove={onGlobePointerMove}
                onPointerUp={endGlobeDrag}
                onPointerCancel={endGlobeDrag}
              >
                {/* Phones and portrait tablets: the slot the particle globe sits in (see ParticleField orbTarget) */}
                <div className="work__orb" data-globe-orb aria-hidden="true" />
                <svg ref={tetherRef} className="work__tether" aria-hidden="true">
                  <path className="work__tether-glow" />
                  <path className="work__tether-line" />
                  <circle className="work__tether-dot" r="4" />
                  <circle className="work__tether-end" r="3.5" />
                </svg>

                <p className="meta meta--dim work__hint">
                  {pinned ? 'Scroll to turn · drag 360° · click a node' : 'Tap a project or drag the globe'}
                </p>

                {focusedRepo && (
                  <div className="work__repo-toast" role="status">
                    <span className="work__hud-dot" aria-hidden="true" />
                    <span className="work__repo-label">{focusedRepo.label}</span>
                    <span className="meta meta--dim">{focusedRepo.lang}</span>
                    <a
                      className="link meta work__repo-link"
                      href={focusedRepo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub <ArrowUpRight size={12} />
                    </a>
                    <button
                      type="button"
                      className="work__repo-close"
                      onClick={dismissRepo}
                      aria-label="Return to featured project"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}

                <button
                  ref={previewRef}
                  type="button"
                  className="work__preview"
                  data-spinning={dragging || Boolean(focusedRepo)}
                  onClick={() => setOpenIdx(active)}
                  aria-label={`Open the ${current.name} case study`}
                >
                  {FEATURED_PROJECTS.map((p, i) => (
                    <span
                      key={p.id}
                      className={`work__preview-card ${i === active ? 'is-active' : ''}`}
                      aria-hidden={i !== active}
                    >
                      <WorkPreview project={p} isActive={i === active} running={running} />
                    </span>
                  ))}
                </button>
              </div>
            </div>

            {/* Bottom Split Orbital Fetch dock bar (desktop pinned scrub + quick picks) */}
            <div className="work__dock">
              <div className="work__dock-picks" role="tablist" aria-label="Featured projects">
                {FEATURED_PROJECTS.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={i === active && !focusedRepo}
                    className={`work__dock-pill meta ${i === active && !focusedRepo ? 'is-on' : ''}`}
                    onClick={() => goTo(i)}
                  >
                    {pad(i + 1)} · {p.name}
                  </button>
                ))}
              </div>
              <label className="work__scrub meta meta--dim">
                <span>Scroll</span>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={Math.round((pinned ? progress : active / (N - 1)) * 200)}
                  onChange={onScrub}
                  aria-label="Scrub through selected work projects"
                />
                <span className="tabular work__scrub-pct">
                  {Math.round((pinned ? progress : active / (N - 1)) * 100)}%
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <RepoMarquee />

      <ProjectModal
        project={openProject}
        onClose={closeModal}
        variant="drawer"
        index={openIdx !== null ? openIdx : undefined}
        total={N}
        onStep={stepModal}
      />
    </section>
  );
}
