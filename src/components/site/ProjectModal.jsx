import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { GithubIcon } from '../Icons';
import { setScrollLock } from '../../lib/scroll';

const humanize = (key) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
const pad = (n) => String(n).padStart(2, '0');

export default function ProjectModal({ project, onClose, variant = 'modal', index, total, onStep }) {
  const closeRef = useRef(null);
  const sheetRef = useRef(null);
  const prevFocusRef = useRef(null);

  useEffect(() => {
    if (!project) return undefined;
    prevFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setScrollLock('modal', true);
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (onStep && e.key === 'ArrowLeft') onStep(-1);
      else if (onStep && e.key === 'ArrowRight') onStep(1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      setScrollLock('modal', false);
      window.removeEventListener('keydown', onKey);
      prevFocusRef.current?.focus?.();
    };
  }, [Boolean(project), onClose, onStep]);

  useEffect(() => {
    if (sheetRef.current) sheetRef.current.scrollTop = 0;
  }, [project?.id]);

  if (!project) return null;
  const [name, ...rest] = project.title.split(' — ');
  const isDrawer = variant === 'drawer';

  return createPortal(
    <div
      className={`modal ${isDrawer ? 'modal--drawer' : ''}`}
      data-lenis-prevent
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div ref={sheetRef} className="modal__sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal__bar">
          <span className="meta meta--dim">
            {index !== undefined && total ? (
              <>
                <span className="modal__counter">
                  {pad(index + 1)} / {pad(total)}
                </span>{' '}
                ·{' '}
              </>
            ) : (
              'Case study · '
            )}
            {project.date}
          </span>
          <div className="modal__bar-actions">
            {onStep && (
              <>
                <button
                  type="button"
                  className="work__icon-btn"
                  onClick={() => onStep(-1)}
                  aria-label="Previous case study"
                  title="Previous (←)"
                >
                  <ArrowLeft size={14} />
                </button>
                <button
                  type="button"
                  className="work__icon-btn"
                  onClick={() => onStep(1)}
                  aria-label="Next case study"
                  title="Next (→)"
                >
                  <ArrowRight size={14} />
                </button>
              </>
            )}
            <button ref={closeRef} className="pill" onClick={onClose} aria-label="Close case study">
              Close <X size={14} />
            </button>
          </div>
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
