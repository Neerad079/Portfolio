import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { SectionLabel } from './common';
import ProjectModal from './ProjectModal';
import { GithubIcon } from '../Icons';
import { EXPERIENCE } from '../../data/portfolioData';
import { ORBIT_PREVIEW } from '../../three/projectPreviews';

/** Orbit's "how it works" loop: plays while on screen, one complete frame under reduced motion. */
function OrbitPreview() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let P = ORBIT_PREVIEW;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Phones get a portrait box (see .job__preview in site.css) and the stacked layout.
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      P = canvas.clientHeight > canvas.clientWidth ? ORBIT_PREVIEW.portrait : ORBIT_PREVIEW;
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    };
    const draw = (time) => {
      ctx.setTransform(canvas.width / P.w, 0, 0, canvas.height / P.h, 0, 0);
      P.draw(ctx, time);
    };
    let raf = 0;
    let start = 0;
    let visible = false;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      if (!start) start = now;
      draw((now - start) / 1000);
    };
    fit();
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      fit();
      if (reduced) draw(P.still);
    });
    ro.observe(canvas);
    document.fonts.ready.then(() => {
      if (reduced) draw(P.still);
      else raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);
  return <canvas ref={canvasRef} className="job__preview" role="img" aria-label={ORBIT_PREVIEW.label} />;
}

export default function Experience() {
  const [openProject, setOpenProject] = useState(null);

  return (
    <section id="experience" className="section" data-scene="experience">
      <div className="container">
        <SectionLabel num="02" title="Experience" aside="Where I've shipped" />

        {EXPERIENCE.map((job) => {
          const p = job.project;
          return (
            <article className="job" key={job.company}>
              <header className="job__head" data-reveal>
                <div>
                  <p className="meta job__period">
                    {job.period} · {job.type}
                  </p>
                  <h2 className="job__company">
                    <em>{job.company}</em>
                  </h2>
                </div>
                <p className="job__role">{job.role}</p>
              </header>

              <div className="job__grid">
                <figure className="job__cover" data-reveal>
                  <OrbitPreview />
                  <figcaption className="meta meta--dim">Built here: {p.title}</figcaption>
                </figure>

                <div className="job__body">
                  <p className="job__summary" data-reveal>{job.summary}</p>

                  <ol className="lifecycle" data-reveal data-reveal-delay="1" aria-label="Employee lifecycle states in Orbit">
                    {job.lifecycle.map((state, i) => (
                      <li key={state}>
                        <span className={`lifecycle__state ${i === 1 ? 'is-on' : ''}`}>{state}</span>
                        {i < job.lifecycle.length - 1 && <ArrowRight size={14} className="lifecycle__arrow" aria-hidden="true" />}
                      </li>
                    ))}
                  </ol>

                  <ul className="job__list">
                    {job.highlights.map((h, i) => (
                      <li key={h} data-reveal data-reveal-delay={i}>
                        {h}
                      </li>
                    ))}
                  </ul>

                  <dl className="job__metrics" data-reveal>
                    {p.metrics.map((m) => (
                      <div key={m.label}>
                        <dd>{m.value}</dd>
                        <dt className="meta meta--dim">{m.label}</dt>
                      </div>
                    ))}
                  </dl>

                  <div className="job__foot" data-reveal>
                    <ul className="tags">
                      {p.stack.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                    <div className="job__actions">
                      <button className="pill pill--solid" onClick={() => setOpenProject(p)}>
                        Orbit case study <ArrowUpRight size={14} />
                      </button>
                      <a className="pill" href={p.github} target="_blank" rel="noopener noreferrer">
                        <GithubIcon size={14} /> Source
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <ProjectModal project={openProject} onClose={() => setOpenProject(null)} />
    </section>
  );
}
