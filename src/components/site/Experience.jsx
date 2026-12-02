import { useState } from 'react';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { SectionLabel } from './common';
import ProjectModal from './ProjectModal';
import { GithubIcon } from '../Icons';
import { EXPERIENCE } from '../../data/portfolioData';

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
                  <img src={p.cover} alt={`${p.name} project cover`} loading="lazy" width="1200" height="1500" />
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
