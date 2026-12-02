import { SectionLabel } from './common';
import { EDUCATION, ACHIEVEMENTS } from '../../data/portfolioData';

export default function Education() {
  const edu = EDUCATION[0];
  const cgpa = edu.score.match(/[\d.]+/)?.[0] ?? '';
  const gradYear = edu.period.match(/(\d{4})\s*\(Expected\)/)?.[1] ?? '';

  return (
    <section id="education" className="section paper paper--tail" data-scene="paper">
      <div className="container">
        <SectionLabel num="06" title="Education & recognition" aside={edu.shortName} />

        <div className="edu">
          <div data-reveal>
            <h2 className="edu__school">
              <em>{edu.shortName}</em>
            </h2>
            <p className="edu__degree">{edu.degree}</p>
            <p className="meta meta--dim">{edu.period}</p>
          </div>

          <dl className="figures">
            <div className="figure" data-reveal>
              <dt className="meta meta--dim">CGPA</dt>
              <dd>
                {cgpa}
                <span className="figure__unit">/10</span>
              </dd>
            </div>
            <div className="figure" data-reveal data-reveal-delay="1">
              <dt className="meta meta--dim">Graduating</dt>
              <dd>{gradYear}</dd>
            </div>
            <div className="figure" data-reveal data-reveal-delay="2">
              <dt className="meta meta--dim">HackerRank Java</dt>
              <dd>
                5<span className="figure__unit">★</span>
              </dd>
            </div>
          </dl>
        </div>

        <ul className="edu__notes">
          {edu.highlights.map((h, i) => (
            <li key={h} data-reveal data-reveal-delay={i}>
              {h}
            </li>
          ))}
        </ul>

        <ol className="awards">
          {ACHIEVEMENTS.map((a) => (
            <li className="award" key={a.title} data-reveal>
              <span className="meta meta--dim">{a.year}</span>
              <div>
                <h3 className="award__title">{a.title}</h3>
                <p className="award__desc">{a.description}</p>
              </div>
              <span className="meta meta--dim award__cat">{a.category}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
