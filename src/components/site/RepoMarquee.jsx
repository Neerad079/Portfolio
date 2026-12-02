import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GithubIcon } from '../Icons';
import { GITHUB_REPOS, PERSONAL_INFO } from '../../data/portfolioData';

/**
 * Infinite repo band, after React Bits' ScrollVelocity:
 *  - drifts right → left at a base speed
 *  - scrolling speeds it up; scrolling up reverses it
 *  - hovering (or keyboard focus) eases it to a stop so cards can be read and clicked
 */
const BASE_SPEED = 42; // px per second

export default function RepoMarquee() {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const setRef = useRef(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const set = setRef.current;
    if (!viewport || !track || !set) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let x = 0;
    let setWidth = set.offsetWidth;
    let direction = 1; // 1 = right-to-left
    let speedScale = 1; // eased toward 0 while hovered
    let hovered = false;
    let visible = true;
    let lastScrollY = window.scrollY;
    let scrollVel = 0; // smoothed px/s
    let last = performance.now();
    let raf = 0;

    const onEnter = () => (hovered = true);
    const onLeave = () => (hovered = false);
    viewport.addEventListener('pointerenter', onEnter);
    viewport.addEventListener('pointerleave', onLeave);
    viewport.addEventListener('focusin', onEnter);
    viewport.addEventListener('focusout', onLeave);

    const ro = new ResizeObserver(() => (setWidth = set.offsetWidth));
    ro.observe(set);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(viewport);

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // Scroll velocity, smoothed so the band surges and settles instead of jittering.
      const y = window.scrollY;
      const instant = (y - lastScrollY) / Math.max(dt, 0.001);
      lastScrollY = y;
      scrollVel += (instant - scrollVel) * Math.min(1, dt * 6);
      if (Math.abs(scrollVel) > 40) direction = scrollVel < 0 ? -1 : 1;
      const boost = Math.min(Math.abs(scrollVel) / 1000, 1) * 5;

      speedScale += ((hovered ? 0 : 1) - speedScale) * Math.min(1, dt * 7);
      if (!visible) return;

      x -= direction * BASE_SPEED * (1 + boost) * speedScale * dt;
      if (setWidth > 0) {
        if (x <= -setWidth) x += setWidth;
        if (x > 0) x -= setWidth;
      }
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      viewport.removeEventListener('pointerenter', onEnter);
      viewport.removeEventListener('pointerleave', onLeave);
      viewport.removeEventListener('focusin', onEnter);
      viewport.removeEventListener('focusout', onLeave);
    };
  }, []);

  const cards = (copy) =>
    GITHUB_REPOS.map((r) => (
      <li key={`${copy}-${r.name}`}>
        <a
          className="repo"
          href={r.url}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={copy === 0 ? 0 : -1}
          aria-hidden={copy === 0 ? undefined : true}
        >
          <span className="repo__top">
            <GithubIcon size={15} />
            <span className="repo__name">{r.name}</span>
            <ArrowUpRight className="repo__arrow" size={15} />
          </span>
          <span className="repo__label">{r.label}</span>
          <span className="repo__desc">{r.description}</span>
          <span className="repo__lang">
            <i aria-hidden="true" />
            {r.lang}
          </span>
        </a>
      </li>
    ));

  return (
    <div className="repos">
      <div className="container repos__head">
        <p className="meta meta--dim" data-reveal>
          Also on GitHub · {GITHUB_REPOS.length} repositories
        </p>
        <a className="link meta" href={PERSONAL_INFO.github} target="_blank" rel="noopener noreferrer" data-reveal>
          {PERSONAL_INFO.githubHandle} <ArrowUpRight size={12} />
        </a>
      </div>
      <div className="repos__viewport" ref={viewportRef} aria-label="GitHub repositories" role="region">
        <div className="repos__track" ref={trackRef}>
          <ul className="repos__set" ref={setRef}>
            {cards(0)}
          </ul>
          <ul className="repos__set" aria-hidden="true">
            {cards(1)}
          </ul>
          <ul className="repos__set" aria-hidden="true">
            {cards(2)}
          </ul>
        </div>
      </div>
    </div>
  );
}
