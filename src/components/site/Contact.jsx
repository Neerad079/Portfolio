import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Loader2 } from 'lucide-react';
import { StatusDot, LocalTime } from './common';
import { PERSONAL_INFO } from '../../data/portfolioData';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact() {
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '', botcheck: false });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [statusMessage, setStatusMessage] = useState('');
  const web3FormsKey = import.meta.env.VITE_WEB3FORMS_KEY;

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
    <section id="contact" className="section contact" data-scene="contact">
      <div className="container">
        <div className="contact__top" data-reveal>
          <StatusDot>Open to internships &amp; SDE roles</StatusDot>
          <span className="meta meta--dim">
            Srinagar, India <LocalTime />
          </span>
        </div>

        <h2 className="contact__title" data-reveal>
          Got something
          <span className="contact__title-2">
            <em>worth building?</em>
          </span>
        </h2>

        <div className="contact__email" data-reveal>
          <a href={`mailto:${PERSONAL_INFO.email}`} className="contact__email-link">
            {PERSONAL_INFO.email}
          </a>
          <button className="pill" onClick={copyEmail} aria-live="polite">
            {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="contact__grid">
          <form className="form" data-reveal onSubmit={onSubmit} noValidate>
            <p className="meta meta--dim form__label">Or leave a message</p>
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

          <div className="contact__links" data-reveal data-reveal-delay="1">
            <div>
              <p className="meta meta--dim">Explore</p>
              <a className="link" href="#hero">Home</a>
              <a className="link" href="#projects">Work</a>
              <a className="link" href="#experience">Experience</a>
              <a className="link" href="#about">About</a>
              <a className="link" href="#toolkit">Stack</a>
            </div>
            <div>
              <p className="meta meta--dim">Connect</p>
              <a className="link" href={PERSONAL_INFO.github} target="_blank" rel="noopener noreferrer">GitHub</a>
              <a className="link" href={`mailto:${PERSONAL_INFO.email}`}>Email</a>
              <a className="link" href={`tel:${PERSONAL_INFO.phone.replace(/\s/g, '')}`}>{PERSONAL_INFO.phone}</a>
              <a className="link" href={PERSONAL_INFO.resumeUrl} target="_blank" rel="noopener noreferrer">Resume (PDF)</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
