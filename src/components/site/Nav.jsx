import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import NRMark from '../NRMark';
import { LocalTime } from './common';
import { PERSONAL_INFO } from '../../data/portfolioData';
import { setScrollLock } from '../../lib/scroll';

const LINKS = [
  { label: 'Work', href: '#projects' },
  { label: 'Experience', href: '#experience' },
  { label: 'About', href: '#about' },
  { label: 'Stack', href: '#toolkit' },
  { label: 'Contact', href: '#contact' },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);

  // Full meta row only over the hero; a compact dock everywhere else.
  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > window.innerHeight * 0.55);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    setScrollLock('menu', open);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <header className={`nav ${compact || open ? 'is-compact' : ''}`}>
        <a className="nav__brand" href="#hero" aria-label="Neerad S Ramesh, back to top">
          <NRMark size={18} />
        </a>
        <div className="nav__meta">
          <span className="meta meta--dim">Currently</span>
          <span>B.Tech CSE, NIT Srinagar</span>
        </div>
        <div className="nav__meta">
          <span className="meta meta--dim">Based in</span>
          <span>
            Srinagar, India <LocalTime />
          </span>
        </div>
        <nav className="nav__meta" aria-label="Primary">
          <span className="meta meta--dim">Navigation</span>
          <span>
            {LINKS.map((l, i) => (
              <span key={l.href}>
                <a className="link" href={l.href}>{l.label}</a>
                {i < LINKS.length - 1 ? ', ' : ''}
              </span>
            ))}
          </span>
        </nav>
        <a className="pill nav__resume" href={PERSONAL_INFO.resumeUrl} target="_blank" rel="noopener noreferrer">
          Resume <ArrowUpRight size={14} />
        </a>
        <nav className="nav__dock" aria-label="Sections">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>{l.label}</a>
          ))}
          <a className="nav__dock-cta" href={PERSONAL_INFO.resumeUrl} target="_blank" rel="noopener noreferrer">
            Resume <ArrowUpRight size={13} />
          </a>
        </nav>
        <button
          className="nav__menu-btn"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </header>

      <div id="mobile-menu" className={`mobile-menu ${open ? 'is-open' : ''}`} hidden={!open}>
        <nav aria-label="Mobile">
          {LINKS.map((l, i) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              <span className="meta meta--dim">0{i + 1}</span>
              {l.label}
            </a>
          ))}
        </nav>
        <a className="pill" href={PERSONAL_INFO.resumeUrl} target="_blank" rel="noopener noreferrer">
          Resume <ArrowUpRight size={14} />
        </a>
      </div>
    </>
  );
}
