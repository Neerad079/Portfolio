import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowUpRight } from 'lucide-react';
import { GithubIcon } from '../Icons';
import { setScrollLock } from '../../lib/scroll';

const humanize = (key) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

export default function ProjectModal({ project, onClose }) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!project) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setScrollLock('modal', true);
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      setScrollLock('modal', false);
      window.removeEventListener('keydown', onKey);
    };
  }, [project, onClose]);

  if (!project) return null;
  const [name, ...rest] = project.title.split(' — ');

  return createPortal(
    <div className="modal" data-lenis-prevent onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal__sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal__bar">
          <span className="meta meta--dim">Case study · {project.date}</span>
          <button ref={closeRef} className="pill" onClick={onClose} aria-label="Close case study">
            Close <X size={14} />
          </button>
        </div>

        <header className="modal__head">
          <span className="meta">{project.badge}</span>
          <h3 id="modal-title" className="modal__title">
            {name}
            {rest.length > 0 && <em> {rest.join(' — ')}</em>}
          </h3>
          <p className="lede">{project.overview}</p>
        </header>

        <dl className="modal__metrics">
          {project.metrics.map((m) => (
            <div key={m.label}>
              <dd>{m.value}</dd>
              <dt className="meta meta--dim">{m.label}</dt>
            </div>
          ))}
        </dl>

        <div className="modal__cols">
          <section>
            <h4 className="meta">What I built</h4>
            <ul className="modal__list">
              {project.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </section>
          {project.architecture && (
            <section>
              <h4 className="meta">Architecture</h4>
              <dl className="modal__arch">
                {Object.entries(project.architecture).map(([k, v]) => (
                  <div key={k}>
                    <dt className="meta meta--dim">{humanize(k)}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        <footer className="modal__foot">
          <ul className="tags">
            {project.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <div className="modal__actions">
            {project.github && (
              <a className="pill" href={project.github} target="_blank" rel="noopener noreferrer">
                <GithubIcon size={14} /> Source
              </a>
            )}
            {project.liveUrl && (
              <a className="pill pill--solid" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                Live site <ArrowUpRight size={14} />
              </a>
            )}
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
