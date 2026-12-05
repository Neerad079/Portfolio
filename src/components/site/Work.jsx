import { useEffect, useRef, useState } from 'react';
import RepoMarquee from './RepoMarquee';
import { FEATURED_PROJECTS, GITHUB_REPOS } from '../../data/portfolioData';
import { PREVIEWS } from '../../three/projectPreviews';
import { AG_MARKUP } from './work/agMarkup';
import { mountAgWork } from './work/agEngine';
import { scrollToY } from '../../lib/scroll';
import '../../styles/ag-work.css';

/**
 * Selected work: Antigravity's "Globe x InfiniteMenu" section (globe, tether, rail, drawer) with
 * this portfolio's verified project data and "how it works" previews. On desktop the section pins
 * and the page scroll turns the globe from one project to the next.
 */

const N = FEATURED_PROJECTS.length;
const VH_PER_PROJECT = 90;
const NAV_CLEARANCE = 76; // keep the stage below the fixed nav when it fits
const pad = (n) => String(n).padStart(2, '0');

const SUBTITLE = { hireiq: 'AI-Powered Job Assistant', 'student-portal': 'Stateless JWT Security', 'google-forms-clone': 'Relational Data Model' };
const GLYPH = { hireiq: 'layers', 'student-portal': 'gate', 'google-forms-clone': 'sheets' };
// Each project's node position on the globe (icosahedron corners 5, 9 and 2), shown by the HUD.
const COORDS = ['+31.7°N 000.0°E', '+00.0°N 058.3°E', '-58.3°S 090.0°W'];

const humanize = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

const FEATURED = FEATURED_PROJECTS.map((p, i) => ({
  id: p.id,
  num: pad(i + 1),
  short: p.name,
  name: p.name,
  subtitle: SUBTITLE[p.id] || '',
  badge: p.badge,
  date: p.date,
  role: p.role,
  coords: COORDS[i] || '',
  live: Boolean(p.liveUrl),
  liveUrl: p.liveUrl || null,
  github: p.github,
  overview: p.overview,
  metrics: p.metrics,
  stack: p.stack,
  highlights: p.highlights,
  architecture: Object.entries(p.architecture || {}).map(([k, v]) => [humanize(k), v]),
  glyph: GLYPH[p.id] || 'layers',
}));

// The other repos, as the small nodes on the globe (eight slots).
const REPO_TAGS = {
  orbit: 'ORBIT',
  'spring-boot-redis-cache': 'CACHE',
  GithubActions: 'CI/CD',
  OAuth2: 'AUTH',
  'springboot-docker-mysql': 'DOCKER',
  'Inspect-iq': 'INSPECT',
  'neetcode-submissions': 'DSA',
};
const REPOS = [
  ...GITHUB_REPOS.filter((r) => REPO_TAGS[r.name]).map((r) => ({ id: `r-${r.name}`, label: r.label, tag: REPO_TAGS[r.name], lang: r.lang, url: r.url })),
  { id: 'r-portfolio', label: 'Portfolio', tag: 'SITE', lang: 'React · Vite', url: 'https://github.com/Neerad079/Portfolio' },
].slice(0, 8);

export default function Work() {
  const pinRef = useRef(null);
  const stickyRef = useRef(null);
  const engineRef = useRef(null);
  const pinnedRef = useRef(false);
  const [pinned, setPinned] = useState(false);
  // Stage height and sticky offset: the stage pins fully when it fits the viewport, otherwise it
  // sticks with its bottom (globe, preview and rail) in view.
  const [stage, setStage] = useState({ height: 0, top: NAV_CLEARANCE });

  // Desktop: pin the section and let the page scroll drive the globe.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => {
      pinnedRef.current = mq.matches;
      setPinned(mq.matches);
    };
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = stickyRef.current;
    if (!el) return undefined;
    let tallest = 0; // panels differ a little per project; size for the tallest so the scroll map stays put
    const measure = () => {
      tallest = Math.max(tallest, el.offsetHeight);
      setStage({ height: tallest, top: Math.min(NAV_CLEARANCE, window.innerHeight - tallest - 12) });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const onResize = () => {
      tallest = 0;
      measure();
    };
    window.addEventListener('resize', onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, []);
  const stageRef = useRef(stage);
  stageRef.current = stage;

  // Scroll positions while pinned: the stage sticks at `top`; progress runs over the extra height.
  const pinGeometry = () => {
    const el = pinRef.current;
    const { height, top } = stageRef.current;
    const start = el.getBoundingClientRect().top + window.scrollY - top;
    return { top: start, total: Math.max(el.offsetHeight - height, 1) };
  };

  useEffect(() => {
    const engine = mountAgWork({
      featured: FEATURED,
      repos: REPOS,
      previews: PREVIEWS,
      // A pick on the globe, rail or arrows moves the page to that project's stop.
      onSelect: (i) => {
        if (!pinnedRef.current || !pinRef.current) return;
        const { top, total } = pinGeometry();
        scrollToY(top + (i / (N - 1)) * total + 1);
      },
      onScrub: (fraction) => {
        if (!pinnedRef.current || !pinRef.current) return;
        const { top, total } = pinGeometry();
        scrollToY(top + fraction * total);
      },
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!pinned) return undefined;
    const onScroll = () => {
      const el = pinRef.current;
      const engine = engineRef.current;
      if (!el || !engine) return;
      const { height, top } = stageRef.current;
      const rect = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (top - rect.top) / Math.max(el.offsetHeight - height, 1)));
      engine.setScroll(p);
      engine.select(Math.round(p * (N - 1)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pinned, stage]);

  return (
    <section id="projects" className="section work" data-scene="projects">
      <div
        className={`work__pin ${pinned ? 'is-pinned' : ''}`}
        ref={pinRef}
        style={pinned ? { height: `calc(${stage.height}px + ${(N - 1) * VH_PER_PROJECT}vh)` } : undefined}
      >
        <div className="work__sticky" ref={stickyRef} style={pinned ? { top: `${stage.top}px` } : undefined}>
          <div className="container ag-work" dangerouslySetInnerHTML={{ __html: AG_MARKUP }} />
        </div>
      </div>

      <RepoMarquee />
    </section>
  );
}
