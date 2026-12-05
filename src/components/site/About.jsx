import { SectionLabel } from './common';
import Terminal from './Terminal';

const PILLARS = [
  {
    title: 'Strict layering',
    desc: 'Controller, Service, Repository and DTO stay separate, so business logic never leaks and every layer is testable alone.',
  },
  {
    title: 'Stateless security',
    desc: 'Spring Security filter chains with signed JWTs, OAuth 2.0, BCrypt hashing and role-based guardrails.',
  },
  {
    title: 'Tests before trust',
    desc: 'JUnit 5 and Mockito across service and controller layers, with rollback-safe transactions around the database.',
  },
  {
    title: 'Ship it whole',
    desc: 'Multi-stage Docker builds, Docker Compose stacks, and GitHub Actions pipelines that test before they deploy.',
  },
];

export default function About() {
  return (
    <section id="about" className="section" data-scene="about">
      <div className="container">
        <SectionLabel num="01" title="About" aside="Who's building this" />

        <p className="statement" data-reveal>
          I build the parts of software you don't see: the <em>APIs</em>, the <em>auth layers</em> and the{' '}
          <em>data models</em> that keep everything else standing.
        </p>

        <div className="about__grid">
          <div className="about__copy">
            <p data-reveal>
              I'm a Computer Science undergraduate at the National Institute of Technology, Srinagar. My foundation is Java and the
              Spring ecosystem: REST APIs with rigorous layer separation, defensive services covered by tests, and containers that
              deploy the same way every time.
            </p>
            <p data-reveal data-reveal-delay="1">
              Most recently I built <strong>HireIQ</strong> for the Razorpay AI BuildAthon 2026, wiring an NVIDIA Nemotron
              pipeline into a Spring Boot backend that scores a resume against a job description. During my internship at
              Khichad Technologies I built Orbit, an employee lifecycle portal with enforced state machines, Flyway-owned
              schema and 30+ test classes.
            </p>
          </div>

          <div data-reveal data-reveal-delay="2">
            <Terminal />
          </div>
        </div>

        <ol className="pillars">
          {PILLARS.map((p, i) => (
            <li className="pillar" key={p.title} data-reveal data-reveal-delay={i}>
              <span className="meta meta--dim">0{i + 1}</span>
              <h3 className="pillar__title">{p.title}</h3>
              <p className="pillar__desc">{p.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
