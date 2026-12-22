import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Loader2, PenLine } from 'lucide-react';
import { StatusDot, LocalTime } from './common';
import { PERSONAL_INFO } from '../../data/portfolioData';
import { createDustWords } from '../../three/dustWords';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact() {
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '', botcheck: false });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [statusMessage, setStatusMessage] = useState('');
  const [writing, setWriting] = useState(false);
  const [plain, setPlain] = useState(false); // no WebGL: set the words in type
  const canvas = useRef(null);
  const topRow = useRef(null);
  const emailRow = useRef(null);
  const web3FormsKey = import.meta.env.VITE_WEB3FORMS_KEY;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return undefined;
    const box = () => {
      const origin = el.getBoundingClientRect().top;
      return {
        top: topRow.current.getBoundingClientRect().bottom - origin + 12,
        bottom: emailRow.current.getBoundingClientRect().top - origin - 12,
      };
    };
    let dust;
    try {
      dust = createDustWords({ canvas: el, box, reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches });
    } catch {
      setPlain(true);
      return undefined;
    }
    const io = new IntersectionObserver((entries) => dust.run(entries.at(-1).isIntersecting));
    io.observe(el);
    return () => {
      io.disconnect();
      dust.dispose();
    };
  }, []);

  useEffect(() => {
    if (writing) document.getElementById('f-name')?.focus();
  }, [writing]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PERSONAL_INFO.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard unavailable */
    }
  };

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Please enter your name.';
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'Please enter a valid email address.';
    if (form.message.trim().length < 10) e.message = 'A few more words, please (10+ characters).';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    if (!web3FormsKey) {
      setStatus('error');
      setStatusMessage('The form is not configured right now. Please email me directly.');
      return;
    }
    if (form.botcheck) {
      setStatus('success');
      setForm({ name: '', email: '', message: '', botcheck: false });
      return;
    }
    setStatus('submitting');
    setStatusMessage('');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: web3FormsKey,
          name: form.name.trim(),
          email: form.email.trim(),
          message: form.message.trim(),
          subject: `Portfolio Message from ${form.name.trim()}`,
          from_name: 'Portfolio Contact Form',
        }),
      });
      const data = await res.json();
      if (res.status === 200 && data.success) {
        setStatus('success');
        setForm({ name: '', email: '', message: '', botcheck: false });
        setErrors({});
      } else {
        setStatus('error');
        setStatusMessage(data.message || 'Could not send right now. Please email me directly.');
      }
    } catch {
      setStatus('error');
      setStatusMessage(`Network error. Please email me directly at ${PERSONAL_INFO.email}.`);
    }
  };

  const field = (name) => ({
    id: `f-${name}`,
    name,
    value: form[name],
    onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `f-${name}-err` : undefined,
  });

  return (
    <section id="contact" className="contact" data-scene="quiet">
      <div className="contact__stage">
        {!plain && <canvas ref={canvas} className="contact__dust" aria-hidden="true" />}
        <div className="container contact__top" ref={topRow}>
          <StatusDot>Open to internships &amp; SDE roles</StatusDot>
          <span className="meta meta--dim">
            Srinagar, India <LocalTime />
          </span>
        </div>

        <h2 className={plain ? 'contact__title--plain' : 'visually-hidden'}>Say hi</h2>

        <div className="container contact__email" ref={emailRow}>
          <a href={`mailto:${PERSONAL_INFO.email}`} className="contact__email-link">
            {PERSONAL_INFO.email}
          </a>
          <button className="pill" onClick={copyEmail} aria-live="polite">
            {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
          </button>
          <button className="pill" onClick={() => setWriting((w) => !w)} aria-expanded={writing} aria-controls="contact-form">
            <PenLine size={14} /> {writing ? 'Close message' : 'Write a message'}
          </button>
          {!plain && <span className="contact__hint">Press and hold, then let go</span>}
        </div>
      </div>

      <div id="contact-form" className="contact__form" hidden={!writing}>
        <div className="container">
        <form className="form" onSubmit={onSubmit} noValidate>
          <p className="meta meta--dim form__label">Leave a message</p>
          <input
            type="checkbox"
            name="botcheck"
            className="visually-hidden"
            tabIndex={-1}
            autoComplete="off"
            checked={form.botcheck}
            onChange={(e) => setForm((f) => ({ ...f, botcheck: e.target.checked }))}
          />
          <div className="form__row">
            <div className="form__field">
              <label htmlFor="f-name">Name</label>
              <input type="text" autoComplete="name" placeholder="Your name" {...field('name')} />
              {errors.name && <span id="f-name-err" className="form__err">{errors.name}</span>}
            </div>
            <div className="form__field">
              <label htmlFor="f-email">Email</label>
              <input type="email" autoComplete="email" placeholder="you@company.com" {...field('email')} />
              {errors.email && <span id="f-email-err" className="form__err">{errors.email}</span>}
            </div>
          </div>
          <div className="form__field">
            <label htmlFor="f-message">Message</label>
            <textarea rows={4} placeholder="A role, a project, or a problem worth solving…" {...field('message')} />
            {errors.message && <span id="f-message-err" className="form__err">{errors.message}</span>}
          </div>
          <div className="form__foot">
            <button type="submit" className="pill pill--solid" disabled={status === 'submitting'}>
              {status === 'submitting' ? <Loader2 size={14} className="spin" /> : null}
              {status === 'submitting' ? 'Sending' : 'Send message'} <ArrowUpRight size={14} />
            </button>
            <p className="form__status" role="status">
              {status === 'success' && 'Thanks! I will get back to you soon.'}
              {status === 'error' && statusMessage}
            </p>
          </div>
        </form>
        </div>
      </div>
    </section>
  );
}
