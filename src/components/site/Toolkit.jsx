import { SectionLabel } from './common';
import { SKILL_CATEGORIES } from '../../data/portfolioData';

export default function Toolkit() {
  return (
    <section id="toolkit" className="section paper" data-scene="paper">
      <div className="container">
        <SectionLabel num="05" title="Toolkit" aside="What I reach for" />

        <div className="toolkit__head">
          <h2 className="h2" data-reveal>
            Java at the core, <em>everything it takes to ship around it.</em>
          </h2>
          <p className="lede" data-reveal data-reveal-delay="1">
            <span className="status__dot" aria-hidden="true" /> marks what I use every day.
          </p>
        </div>

        <div className="toolkit__grid">
          {SKILL_CATEGORIES.map((cat, i) => (
            <div className="kit" key={cat.id} data-reveal data-reveal-delay={i % 3}>
              <div className="kit__head">
                <span className="meta meta--dim">0{i + 1}</span>
                <h3 className="kit__title">{cat.name}</h3>
              </div>
              <p className="kit__desc">{cat.description}</p>
              <ul className="kit__list">
                {cat.skills.map((s) => (
                  <li key={s.name} className={s.highlight ? 'is-core' : ''}>
                    <span className="kit__skill">
                      {s.highlight && <span className="status__dot" aria-label="Daily driver" />}
                      {s.name}
                    </span>
                    <span className="meta meta--dim">{s.badge}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
