import { ArrowUp } from 'lucide-react';
import NRMark from '../NRMark';
import { PERSONAL_INFO } from '../../data/portfolioData';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__row">
        <span className="footer__brand">
          <NRMark size={14} /> © {new Date().getFullYear()} Neerad S Ramesh
        </span>
        <span className="meta meta--dim">Designed &amp; built from scratch · React + Three.js</span>
        <nav className="footer__links" aria-label="Contact links">
          <a href={PERSONAL_INFO.github} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href={`tel:${PERSONAL_INFO.phone.replace(/\s/g, '')}`}>{PERSONAL_INFO.phone}</a>
          <a href={PERSONAL_INFO.resumeUrl} target="_blank" rel="noopener noreferrer">Resume</a>
          <a className="link" href="#hero">
            Back to top <ArrowUp size={12} />
          </a>
        </nav>
      </div>
    </footer>
  );
}
