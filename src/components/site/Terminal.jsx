import { useEffect, useRef, useState } from 'react';
import {
  PERSONAL_INFO,
  FEATURED_PROJECTS,
  EXPERIENCE,
  EDUCATION,
  SKILL_CATEGORIES,
} from '../../data/portfolioData';

const PROMPT_USER = 'neerad';
const PROMPT_HOST = 'nit-srinagar';
const job = EXPERIENCE[0];
const edu = EDUCATION[0];
const cgpa = edu.score.match(/[\d.]+/)?.[0] ?? '';

// Each output line is either a string or { t: text, c: className }.
const STACK = ['java', 'spring-boot', 'spring-security', 'hibernate', 'mysql', 'react', 'docker', 'github-actions', 'junit5'];

const COMMANDS = {
  help: () => [
    { t: 'available commands:', c: 'dim' },
    ...[
      ['whoami', 'who is this'],
      ['about', 'the short version'],
      ['stack', 'what I build with'],
      ['experience', 'where I have shipped'],
      ['projects', 'selected work'],
      ['education', 'school & grades'],
      ['contact', 'how to reach me'],
      ['resume', 'open my resume'],
      ['github', 'open my GitHub'],
      ['clear', 'clear the screen'],
    ].map(([cmd, desc]) => ({ t: `  ${cmd.padEnd(12)}${desc}`, c: 'row' })),
  ],
  whoami: () => [`${PERSONAL_INFO.name.toLowerCase()} · backend engineer (java / spring boot)`],
  about: () => [
    `B.Tech CSE @ ${edu.shortName}, class of 2028.`,
    'I build secure REST APIs, full-stack apps and AI-powered tools.',
  ],
  stack: () => [{ t: STACK.join('  '), c: 'gold' }],
  skills: () =>
    SKILL_CATEGORIES.map((cat) => ({
      t: `${cat.name.toLowerCase().padEnd(24)}${cat.skills
        .filter((s) => s.highlight)
        .map((s) => s.name)
        .join(', ') || cat.skills[0].name}`,
      c: 'row',
    })),
  experience: () => [
    { t: `→ ${job.role} (${job.type.toLowerCase()}) @ ${job.company}`, c: 'gold' },
    `  ${job.period}`,
    `  built ${job.project.title.toLowerCase()}`,
  ],
  projects: () =>
    [...FEATURED_PROJECTS, job.project].map((p, i) => ({
      t: `${String(i + 1).padStart(2, '0')}  ${(p.name || p.title).padEnd(16)}${p.tagline.toLowerCase()}`,
      c: 'row',
    })),
  education: () => [`${edu.degree}`, `${edu.institution} · ${edu.period}`, { t: `cgpa ${cgpa} / 10`, c: 'gold' }],
  contact: () => [
    `email   ${PERSONAL_INFO.email}`,
    `github  ${PERSONAL_INFO.githubHandle}`,
    { t: 'or scroll down to the contact form ↓', c: 'dim' },
  ],
  resume: () => {
    window.open(PERSONAL_INFO.resumeUrl, '_blank', 'noopener');
    return [{ t: 'opening resume in a new tab…', c: 'dim' }];
  },
  github: () => {
    window.open(PERSONAL_INFO.github, '_blank', 'noopener');
    return [{ t: 'opening github in a new tab…', c: 'dim' }];
  },
  ls: () => [{ t: 'about.txt  experience.txt  stack/  projects/  resume.pdf', c: 'gold' }],
  pwd: () => ['/home/neerad/portfolio'],
  date: () => [new Date().toString()],
  sudo: () => [{ t: 'permission denied. but you could hire me instead →', c: 'dim' }, `  ${PERSONAL_INFO.email}`],
  'hire-me': () => [{ t: `● ${PERSONAL_INFO.status.toLowerCase()}`, c: 'gold' }, `  ${PERSONAL_INFO.email}`],
  exit: () => [{ t: 'nice try. there is no escape from a good portfolio.', c: 'dim' }],
};

// Aliases that read naturally in a terminal.
const ALIASES = {
  'cat about.txt': 'about',
  'cat experience.txt': 'experience',
  'cat now.txt': 'experience',
  'ls ./stack': 'stack',
  'ls stack': 'stack',
  'ls projects': 'projects',
  './status': 'hire-me',
  './status --hiring': 'hire-me',
  'open resume.pdf': 'resume',
};

// Typed automatically the first time the terminal scrolls into view.
const SCRIPT = ['whoami', 'cat about.txt', 'ls ./stack', 'cat experience.txt', './status --hiring'];

function run(raw) {
  const input = raw.trim();
  if (!input) return [];
  const key = ALIASES[input] || ALIASES[input.toLowerCase()] || input.toLowerCase().split(/\s+/)[0];
  if (key.startsWith('echo')) return [input.slice(5)];
  const fn = COMMANDS[key];
  return fn ? fn() : [{ t: `command not found: ${input}. try \`help\``, c: 'err' }];
}

const Prompt = () => (
  <span className="term__prompt">
    <span className="term__user">
      {PROMPT_USER}@{PROMPT_HOST}
    </span>
    <span className="term__path">:~$</span>
  </span>
);

export default function Terminal() {
  const [lines, setLines] = useState([]); // { kind: 'cmd' | 'out', t, c }
  const [typing, setTyping] = useState(''); // command currently being auto-typed
  const [autoDone, setAutoDone] = useState(false);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState([]);
  const [hIndex, setHIndex] = useState(-1);
  const rootRef = useRef(null);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);
  const cancelRef = useRef(false);

  const push = (cmd, out) =>
    setLines((l) => [
      ...l,
      { kind: 'cmd', t: cmd },
      ...out.map((o) => (typeof o === 'string' ? { kind: 'out', t: o } : { kind: 'out', ...o })),
    ]);

  // Auto-type the intro script once, when the terminal is visible.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    cancelRef.current = false; // StrictMode re-runs effects; reset after the dev-only cleanup
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    const play = async () => {
      for (const cmd of SCRIPT) {
        if (cancelRef.current) return;
        if (!reduced) {
          for (let i = 1; i <= cmd.length; i++) {
            if (cancelRef.current) return;
            setTyping(cmd.slice(0, i));
            await sleep(38 + Math.random() * 45);
          }
          await sleep(220);
        }
        if (cancelRef.current) return;
        setTyping('');
        push(cmd, run(cmd));
        await sleep(reduced ? 0 : 380);
      }
      setAutoDone(true);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        play();
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => {
      cancelRef.current = true;
      io.disconnect();
    };
  }, []);

  // Keep the newest line in view inside the terminal (not the page).
  useEffect(() => {
    const b = bodyRef.current;
    if (b) b.scrollTop = b.scrollHeight;
  }, [lines, typing]);

  const takeOver = () => {
    if (!autoDone) {
      // Visitor wants to type: finish the script instantly.
      cancelRef.current = true;
      setTyping('');
      setLines((l) => {
        const shown = l.filter((x) => x.kind === 'cmd').map((x) => x.t);
        const rest = SCRIPT.filter((c) => !shown.includes(c));
        const extra = rest.flatMap((cmd) => [
          { kind: 'cmd', t: cmd },
          ...run(cmd).map((o) => (typeof o === 'string' ? { kind: 'out', t: o } : { kind: 'out', ...o })),
        ]);
        return [...l, ...extra];
      });
      setAutoDone(true);
    }
    inputRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      const cmd = input;
      setInput('');
      setHIndex(-1);
      if (cmd.trim().toLowerCase() === 'clear') {
        setLines([]);
        return;
      }
      if (cmd.trim()) setHistory((h) => [cmd, ...h].slice(0, 30));
      push(cmd, run(cmd));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(history.length - 1, hIndex + 1);
      if (history[next] !== undefined) {
        setHIndex(next);
        setInput(history[next]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = hIndex - 1;
      setHIndex(Math.max(-1, next));
      setInput(next >= 0 ? history[next] : '');
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <div className="term" ref={rootRef} onClick={takeOver}>
      <div className="term__bar">
        <span className="term__dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="term__title">
          {PROMPT_USER}@{PROMPT_HOST}: ~ — zsh
        </span>
        <span className="term__hint">click to type</span>
      </div>

      <div className="term__body" ref={bodyRef} data-lenis-prevent aria-live="polite">
        {lines.map((l, i) =>
          l.kind === 'cmd' ? (
            <div key={i} className="term__line">
              <Prompt /> <span className="term__cmd">{l.t}</span>
            </div>
          ) : (
            <div key={i} className={`term__out ${l.c ? `is-${l.c}` : ''}`}>
              {l.t}
            </div>
          )
        )}

        {!autoDone ? (
          <div className="term__line">
            <Prompt /> <span className="term__cmd">{typing}</span>
            <span className="term__caret" aria-hidden="true" />
          </div>
        ) : (
          <label className="term__line term__input-line">
            <Prompt />{' '}
            <span className="term__input-wrap">
              <input
                ref={inputRef}
                className="term__input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                aria-label="Terminal input. Type help for commands."
                placeholder={lines.length ? 'type help' : ''}
              />
            </span>
          </label>
        )}
      </div>
    </div>
  );
}
