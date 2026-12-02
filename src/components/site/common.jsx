import { useEffect, useState } from 'react';

/** "(01) About ———————— Who's building this" hairline label row. */
export function SectionLabel({ num, title, aside }) {
  return (
    <div className="section-label" data-reveal>
      <span className="meta">
        <span className="section-label__num">({num})</span> {title}
      </span>
      <span className="section-label__rule" aria-hidden="true" />
      {aside && <span className="meta meta--dim">{aside}</span>}
    </div>
  );
}

/** Live local time in Srinagar (IST). */
export function LocalTime() {
  const fmt = () =>
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date());
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setTime(fmt()), 30_000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular">({time} IST)</span>;
}

export function StatusDot({ children }) {
  return (
    <span className="status">
      <span className="status__dot" aria-hidden="true" />
      {children}
    </span>
  );
}
