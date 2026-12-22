import { ArrowRight } from 'lucide-react';
import { SectionLabel } from './common';
import { EXPERIENCE } from '../../data/portfolioData';

/** The short version of each job. The project itself is explained in Selected Work. */
export default function Experience() {
  return (
    <section id="experience" className="section" data-scene="experience">
      <div className="container">
        <SectionLabel num="02" title="Experience" aside="Where I've shipped" />

        {EXPERIENCE.map((job) => (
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
              <div data-reveal>
                <h3 className="meta meta--dim job__stack-title">Built with</h3>
                <ul className="job__stack">
                  {job.stack.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="job__summary" data-reveal>{job.summary}</p>
                <ul className="job__list">
                  {job.highlights.map((h, i) => (
                    <li key={h} data-reveal data-reveal-delay={i}>
                      {h}
                    </li>
                  ))}
                </ul>
                <button
                  className="pill job__more"
                  data-reveal
                  onClick={() => window.dispatchEvent(new CustomEvent('show-project', { detail: job.projectId }))}
                >
                  See how it works in projects <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
