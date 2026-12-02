import { ArrowUp } from 'lucide-react';
import NRMark from '../NRMark';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__row">
        <span className="footer__brand">
          <NRMark size={14} /> © {new Date().getFullYear()} Neerad S Ramesh
        </span>
        <span className="meta meta--dim">Designed &amp; built from scratch · React + Three.js</span>
        <a className="link meta" href="#hero">
          Back to top <ArrowUp size={12} />
        </a>
      </div>
    </footer>
  );
}
