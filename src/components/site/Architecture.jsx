import { useState } from 'react';
import { Check, Copy, ArrowUpRight } from 'lucide-react';
import { SectionLabel } from './common';
import { ARCH_TABS } from '../../data/architecture';

const LAYERS = [
  { name: 'Controller', note: 'HTTP in, DTOs validated' },
  { name: 'Service', note: 'Business rules, transactions' },
  { name: 'Repository', note: 'JPA / Hibernate access' },
  { name: 'Database', note: 'MySQL 8, migrations' },
];

export default function Architecture() {
  const [activeId, setActiveId] = useState(ARCH_TABS[0].id);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const current = ARCH_TABS.find((t) => t.id === activeId) ?? ARCH_TABS[0];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <section id="architecture" className="section arch" data-scene="architecture">
      <div className="container">
        <SectionLabel num="03" title="How I build" aside="Request lifecycle" />

        <div className="arch__grid">
          {/* Left column: the particle stack renders behind this space */}
          <div className="arch__stage" aria-hidden="true" />

          <div className="arch__content">
            <h2 className="h2" data-reveal>
              Every request climbs <em>the same four floors.</em>
            </h2>
            <p className="lede" data-reveal data-reveal-delay="1">
              Three real paths through systems I've built: what happens between the HTTP call and the row in the database.
            </p>

            <ol className="arch__layers" data-reveal data-reveal-delay="2" aria-label="The four layers, top to bottom">
              {LAYERS.map((l, i) => (
                <li key={l.name}>
                  <span className="meta arch__layer-num">L{i + 1}</span>
                  <span className="arch__layer-name">{l.name}</span>
                  <span className="arch__layer-note">{l.note}</span>
                </li>
              ))}
            </ol>

            <div className="tabs" data-reveal role="tablist" aria-label="Architecture examples">
              {ARCH_TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={t.id === activeId}
                  className={`tab ${t.id === activeId ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveId(t.id);
                    setShowCode(false);
                  }}
                >
                  {t.shortLabel}
                </button>
              ))}
            </div>

            <div className="arch__panel" data-reveal role="tabpanel">
              <div className="arch__panel-head">
                <div>
                  <p className="arch__summary">{current.summary}</p>
                  <p className="meta meta--dim">{current.system}</p>
                </div>
                {current.liveUrl && (
                  <a className="link meta" href={current.liveUrl} target="_blank" rel="noopener noreferrer">
                    Live <ArrowUpRight size={12} />
                  </a>
                )}
              </div>

              {!showCode ? (
                <ol className="flow">
                  {current.flow.map((f) => {
                    const [num, ...rest] = f.step.split('. ');
                    return (
                      <li key={f.step} className="flow__step">
                        <span className="flow__num">{num.padStart(2, '0')}</span>
                        <div>
                          <p className="flow__title">{rest.join('. ')}</p>
                          <p className="flow__desc">{f.desc}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="code">
                  <div className="code__bar">
                    <span className="meta">{current.codeFile}</span>
                    <button className="link meta" onClick={copy}>
                      {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre data-lenis-prevent>
                    <code>{current.code}</code>
                  </pre>
                </div>
              )}

              <button className="pill pill--ghost" onClick={() => setShowCode((s) => !s)}>
                {showCode ? 'Show the flow' : `Read the code: ${current.codeFile}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
