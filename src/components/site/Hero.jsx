import { ArrowDown } from 'lucide-react';
import { StatusDot } from './common';

export default function Hero() {
  return (
    <section id="hero" className="hero" data-scene="hero" aria-label="Introduction">
      <div className="hero__bottom container">
        <div className="hero__row">
          <p className="hero__intro">
            Java &amp; Spring Boot developer building secure REST APIs, full-stack apps and AI-powered tools.
            CS undergrad at NIT Srinagar. <span className="dim">Scroll to fly through the work.</span>
          </p>
          <div className="hero__aside">
            <StatusDot>Open to internships &amp; SDE roles</StatusDot>
            <a className="pill" href="#projects">
              Explore the work <ArrowDown size={14} />
            </a>
          </div>
        </div>
        <h1 className="hero__name">
          Neerad <span className="hero__name-break">S Ramesh</span>
        </h1>
      </div>
    </section>
  );
}
