/**
 * "How it works" loops for the Selected Work previews, drawn on a 2D canvas.
 * Every label is taken from the project's code (class names, routes, annotations).
 * Sample values are marked as samples.
 *
 * Each draw function works in a 400 x 300 logical space; the caller scales the context.
 */

const C = {
  bg: '#0e0e10',
  panel: '#151517',
  ink: '#efede8',
  ink2: '#a6a49e',
  dim: '#77746f',
  line: 'rgba(239, 237, 232, 0.14)',
  gold: '#fcb700',
  goldSoft: 'rgba(252, 183, 0, 0.16)',
  red: '#ff6b5a',
  redSoft: 'rgba(255, 107, 90, 0.16)',
};
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const SERIF = '"Instrument Serif", Georgia, serif';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const pulse = (t, a, b) => Math.sin(seg(t, a, b) * Math.PI);

function roundRect(ctx, x, y, w, h, r = 6) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function node(ctx, x, y, w, h, { glow = 0, tone = C.gold, alpha = 1, fill = C.panel } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  roundRect(ctx, x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fill();
  if (glow > 0) {
    ctx.fillStyle = tone === C.red ? C.redSoft : C.goldSoft;
    ctx.globalAlpha *= glow;
    ctx.fill();
    ctx.globalAlpha /= glow;
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = glow > 0.05 ? tone : C.line;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, { size = 10, color = C.ink, font = MONO, weight = 400, align = 'left', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

// Polyline helpers: draw part of a path, and find a point along it.
function lengths(pts) {
  const out = [0];
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return out;
}
function pointAt(pts, u) {
  const L = lengths(pts);
  const d = clamp01(u) * L[L.length - 1];
  for (let i = 1; i < pts.length; i++) {
    if (d <= L[i]) {
      const k = (d - L[i - 1]) / (L[i] - L[i - 1] || 1);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
    }
  }
  return pts[pts.length - 1];
}
function path(ctx, pts, progress = 1, { color = C.line, width = 1, dash = null } = {}) {
  if (progress <= 0) return;
  const L = lengths(pts);
  const stop = clamp01(progress) * L[L.length - 1];
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    if (L[i] <= stop) ctx.lineTo(pts[i][0], pts[i][1]);
    else {
      const [x, y] = pointAt(pts, stop / L[L.length - 1]);
      ctx.lineTo(x, y);
      break;
    }
  }
  ctx.stroke();
  ctx.restore();
}
function packet(ctx, pts, u, { color = C.gold, r = 3.5, label = null } = {}) {
  if (u <= 0 || u >= 1) return;
  const [x, y] = pointAt(pts, easeOut(u));
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (label) text(ctx, label, x, y - 11, { size: 8, color, align: 'center' });
}
function backdrop(ctx) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, 400, 300);
  ctx.fillStyle = 'rgba(239, 237, 232, 0.05)';
  for (let x = 10; x < 400; x += 20) for (let y = 10; y < 300; y += 20) ctx.fillRect(x, y, 1, 1);
}
function status(ctx, str, alpha) {
  text(ctx, str, 16, 284, { size: 9, color: C.ink2, alpha });
}

// ------------------------------------------------------------------ HireIQ: resume + JD -> prompt -> Nemotron -> MatchResponse
const HIREIQ_LOOP = 7.2;
function drawHireIQ(ctx, time) {
  const t = time % HIREIQ_LOOP;
  const fade = 1 - seg(t, 6.7, 7.2);
  backdrop(ctx);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.4), fade);

  text(ctx, 'POST /api/analysis/match', 16, 18, { size: 9, color: C.gold });

  // Inputs
  [['resume', 44], ['job description', 126]].forEach(([label, y], k) => {
    const a = seg(t, 0.1 + k * 0.15, 0.5 + k * 0.15);
    node(ctx, 16, y, 96, 58, { alpha: a });
    text(ctx, label, 26, y + 13, { size: 9, alpha: a });
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = C.line;
      ctx.fillRect(26, y + 26 + i * 9, 70 - i * 14, 3);
      ctx.restore();
    }
  });

  const inA = [[112, 73], [132, 73], [132, 98], [150, 98]];
  const inB = [[112, 155], [132, 155], [132, 112], [150, 112]];
  const toAi = [[256, 105], [290, 105]];
  const back = [[336, 132], [336, 162]];
  path(ctx, inA, seg(t, 0.5, 1.1));
  path(ctx, inB, seg(t, 0.6, 1.2));
  packet(ctx, inA, seg(t, 0.7, 1.4));
  packet(ctx, inB, seg(t, 0.8, 1.5));

  // AnalysisService builds the prompt
  const asGlow = pulse(t, 1.35, 2.4);
  node(ctx, 150, 78, 106, 54, { glow: asGlow });
  text(ctx, 'AnalysisService', 203, 95, { size: 9, align: 'center' });
  text(ctx, 'RECRUITER_PROMPT', 203, 112, { size: 8, color: C.gold, align: 'center', alpha: 0.5 + asGlow * 0.5 });

  // AiService.chat() -> Nemotron
  path(ctx, toAi, seg(t, 2.0, 2.35));
  text(ctx, 'AiService.chat()', 273, 68, { size: 7.5, color: C.dim, align: 'center', alpha: seg(t, 2.0, 2.3) });
  packet(ctx, toAi, seg(t, 2.1, 2.6));
  const aiGlow = pulse(t, 2.5, 3.8);
  node(ctx, 290, 78, 94, 54, { glow: aiGlow });
  text(ctx, 'NVIDIA', 337, 94, { size: 13, font: SERIF, align: 'center' });
  text(ctx, 'Nemotron', 337, 112, { size: 8, color: C.ink2, align: 'center' });
  if (aiGlow > 0.05) {
    for (let i = 0; i < 3; i++) {
      const on = (Math.floor(t * 6) % 3) === i;
      ctx.save();
      ctx.globalAlpha *= aiGlow * (on ? 1 : 0.35);
      ctx.fillStyle = C.gold;
      ctx.beginPath();
      ctx.arc(328 + i * 9, 124, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // JSON comes back as a MatchResponse
  path(ctx, back, seg(t, 3.6, 3.9));
  packet(ctx, back, seg(t, 3.65, 4.05));
  const panelA = seg(t, 3.9, 4.2);
  node(ctx, 150, 162, 234, 112, { alpha: panelA, glow: pulse(t, 3.9, 4.6) * 0.6 });
  text(ctx, 'MatchResponse', 162, 176, { size: 9, color: C.gold, alpha: panelA });
  text(ctx, 'sample output', 372, 176, { size: 7.5, color: C.dim, align: 'right', alpha: panelA });

  const scoreP = easeOut(seg(t, 4.1, 5.0));
  text(ctx, 'matchScore', 162, 198, { size: 8.5, color: C.ink2, alpha: seg(t, 4.0, 4.3) });
  text(ctx, String(Math.round(72 * scoreP)), 372, 198, { size: 16, font: SERIF, align: 'right', alpha: seg(t, 4.0, 4.3) });
  ctx.save();
  ctx.globalAlpha *= seg(t, 4.0, 4.3);
  ctx.fillStyle = C.line;
  ctx.fillRect(162, 208, 210, 2);
  ctx.fillStyle = C.gold;
  ctx.fillRect(162, 208, 210 * 0.72 * scoreP, 2);
  ctx.restore();

  const rec = 'Submit with Tailoring';
  const typed = Math.round(rec.length * seg(t, 4.9, 5.6));
  text(ctx, 'recommendation', 162, 226, { size: 8.5, color: C.ink2, alpha: seg(t, 4.8, 5.0) });
  text(ctx, rec.slice(0, typed), 372, 226, { size: 8.5, align: 'right', alpha: seg(t, 4.8, 5.0) });

  text(ctx, 'missingSkills', 162, 252, { size: 8.5, color: C.ink2, alpha: seg(t, 5.4, 5.6) });
  [['A/B Testing', 268], ['Statistics', 330]].forEach(([chip, x], k) => {
    const a = easeOut(seg(t, 5.6 + k * 0.2, 5.9 + k * 0.2));
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= a;
    roundRect(ctx, x - 26 + (1 - a) * 6, 244, 56, 16, 8);
    ctx.strokeStyle = C.gold;
    ctx.stroke();
    ctx.restore();
    text(ctx, chip, x + 2 + (1 - a) * 6, 252, { size: 7.5, color: C.gold, align: 'center', alpha: a });
  });

  const step =
    t < 2.0 ? 'Resume and job description go in' : t < 3.6 ? 'Prompt sent to NVIDIA Nemotron' : 'Structured JSON comes back as a MatchResponse';
  status(ctx, step, 1);
  ctx.restore();
}

// ------------------------------------------------------------------ Student Portal: login, an authenticated request, a rejected one
const PORTAL_LOOP = 6.8;
function drawPortal(ctx, time) {
  const t = time % PORTAL_LOOP;
  const fade = 1 - seg(t, 6.3, 6.8);
  backdrop(ctx);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.4), fade);

  text(ctx, 'SessionCreationPolicy.STATELESS', 16, 18, { size: 9, color: C.gold });

  node(ctx, 16, 124, 70, 44);
  text(ctx, 'client', 51, 146, { size: 9, align: 'center' });

  // The filter: every request passes it; it only acts on a Bearer header.
  const gateGlow = pulse(t, 3.0, 3.5);
  const gateRed = pulse(t, 5.0, 5.5);
  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = gateRed > 0.05 ? C.red : gateGlow > 0.05 ? C.gold : 'rgba(252, 183, 0, 0.45)';
  ctx.lineWidth = 1 + Math.max(gateGlow, gateRed) * 1.5;
  ctx.beginPath();
  ctx.moveTo(190, 96);
  ctx.lineTo(190, 246);
  ctx.stroke();
  ctx.restore();
  text(ctx, 'JwtAuthFilter', 190, 86, { size: 8.5, color: C.gold, align: 'center' });

  // Right-hand destinations
  const amGlow = pulse(t, 1.0, 1.6);
  node(ctx, 246, 30, 138, 44, { glow: amGlow });
  text(ctx, 'AuthenticationManager', 315, 46, { size: 8, align: 'center' });
  text(ctx, 'BCrypt(12) check', 315, 61, { size: 7.5, color: C.ink2, align: 'center' });

  const okGlow = pulse(t, 3.4, 4.3);
  node(ctx, 246, 124, 138, 44, { glow: okGlow });
  text(ctx, 'SecurityContextHolder', 315, 140, { size: 8, align: 'center' });
  text(ctx, okGlow > 0.3 ? 'GET /students: 200' : 'authenticated', 315, 155, { size: 7.5, color: okGlow > 0.3 ? C.gold : C.ink2, align: 'center' });

  const noGlow = pulse(t, 5.3, 6.1);
  node(ctx, 246, 214, 138, 36, { glow: noGlow, tone: C.red });
  text(ctx, '401 Unauthorized', 315, 232, { size: 8.5, color: noGlow > 0.1 ? C.red : C.ink2, align: 'center' });

  // Lanes
  const login = [[86, 134], [120, 134], [120, 52], [246, 52]];
  const token = [[246, 62], [132, 62], [132, 140], [86, 140]];
  const authed = [[86, 146], [246, 146]];
  const rejected = [[86, 158], [150, 232], [246, 232]];
  path(ctx, login, 1, { color: C.line });
  path(ctx, authed, 1, { color: C.line });
  path(ctx, rejected, 1, { color: C.line });
  text(ctx, 'permitAll', 183, 64, { size: 7.5, color: C.dim, align: 'center' });

  packet(ctx, login, seg(t, 0.3, 1.1), { label: 'POST /auth/login' });
  packet(ctx, token, seg(t, 1.6, 2.4), { r: 4, label: 'JWT' });
  packet(ctx, authed, seg(t, 2.6, 3.9), { label: 'Bearer' });
  packet(ctx, rejected, seg(t, 4.5, 5.6), { color: C.dim, label: 'no token' });

  const step =
    t < 2.5
      ? 'POST /auth/login: password checked, token issued (HS256, 30 min)'
      : t < 4.4
        ? 'GET /students with Bearer: signature and expiry valid'
        : 'No valid token: not authenticated, 401';
  status(ctx, step, 1);
  ctx.restore();
}

// ------------------------------------------------------------------ Forms Clone: the model, then save(form) cascading questions
const FORMS_LOOP = 7.2;
function drawForms(ctx, time) {
  const t = time % FORMS_LOOP;
  const fade = 1 - seg(t, 6.7, 7.2);
  backdrop(ctx);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.4), fade);

  text(ctx, 'Spring Data JPA', 16, 18, { size: 9, color: C.gold });
  text(ctx, 'API in progress', 384, 18, { size: 7.5, color: C.dim, align: 'right' });

  const E = {
    Form: [16, 34, ['String title', 'List<Question> questions']],
    Question: [236, 34, ['String questionText', '@ManyToOne form']],
    Response: [16, 142, ['@ManyToOne form', 'List<Answer> answers']],
    Answer: [236, 142, ['@ManyToOne response', '@ManyToOne question']],
  };
  const flash = { Form: pulse(t, 2.5, 3.1), Question: Math.max(pulse(t, 3.0, 3.6), pulse(t, 3.6, 4.2)) };
  Object.entries(E).forEach(([name, [x, y, fields]], k) => {
    const a = easeOut(seg(t, 0.15 + k * 0.18, 0.55 + k * 0.18));
    node(ctx, x, y + (1 - a) * 8, 148, 64, { alpha: a, glow: flash[name] || 0 });
    text(ctx, name, x + 12, y + 16 + (1 - a) * 8, { size: 14, font: SERIF, alpha: a });
    fields.forEach((f, i) => text(ctx, f, x + 12, y + 35 + i * 13 + (1 - a) * 8, { size: 7.5, color: f.startsWith('@') ? C.gold : C.ink2, alpha: a }));
  });

  // Relationships draw themselves in
  const rels = [
    [[[164, 66], [236, 66]], '1:N cascade', [200, 58]],
    [[[90, 98], [90, 142]], '1:N', [104, 120]],
    [[[164, 174], [236, 174]], '1:N', [200, 166]],
    [[[310, 98], [310, 142]], '1:N', [324, 120]],
  ];
  rels.forEach(([pts, label, [lx, ly]], k) => {
    const p = seg(t, 1.0 + k * 0.2, 1.5 + k * 0.2);
    path(ctx, pts, p, { color: 'rgba(252, 183, 0, 0.6)' });
    text(ctx, label, lx, ly, { size: 7.5, color: C.gold, align: 'center', alpha: seg(t, 1.3 + k * 0.2, 1.6 + k * 0.2) });
  });

  // form.addQuestion(q) twice, then FormRepository.save(form) cascades into MySQL
  packet(ctx, rels[0][0], seg(t, 2.6, 3.1));
  packet(ctx, rels[0][0], seg(t, 3.2, 3.7));

  const db = [100, 226, 200, 44];
  node(ctx, ...db, { alpha: seg(t, 4.2, 4.5) });
  text(ctx, 'MySQL', 112, 238, { size: 8, color: C.gold, alpha: seg(t, 4.2, 4.5) });
  const rowsForm = t > 5.0 ? 1 : 0;
  const rowsQ = t > 5.4 ? 2 : t > 5.2 ? 1 : 0;
  text(ctx, `form: ${rowsForm} row`, 112, 256, { size: 7.5, color: C.ink2, alpha: seg(t, 4.3, 4.6) });
  text(ctx, `question: ${rowsQ} row${rowsQ === 1 ? '' : 's'}`, 212, 256, { size: 7.5, color: C.ink2, alpha: seg(t, 4.3, 4.6) });
  packet(ctx, [[164, 80], [194, 80], [194, 222], [180, 232]], seg(t, 4.5, 5.0));
  packet(ctx, [[236, 90], [206, 90], [206, 222], [220, 232]], seg(t, 4.7, 5.4));

  const step =
    t < 2.5 ? 'Four JPA entities and their relationships' : t < 4.3 ? 'form.addQuestion(q) keeps both sides in sync' : 'FormRepository.save(form) cascades to its questions';
  status(ctx, step, 1);
  ctx.restore();
}

// ------------------------------------------------------------------ Orbit: session login, then the lifecycle state machine
// 440 x 320 logical space (the Experience card's proportions). Every label is from Orbit's code:
// SecurityConfig (formLogin, BCrypt, sessionFixation, maximumSessions(1)), OnboardingService.verifyTask(),
// SeparationService.acceptSeparation() / completeSeparation(), AuditService.record(...), EmployeeStatus.
const ORBIT_W = 440;
const ORBIT_H = 320;
const ORBIT_LOOP = 14;
function drawOrbit(ctx, time) {
  const t = time % ORBIT_LOOP;
  const fade = 1 - seg(t, 13.4, 14);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, ORBIT_W, ORBIT_H);
  ctx.fillStyle = 'rgba(239, 237, 232, 0.05)';
  for (let x = 10; x < ORBIT_W; x += 20) for (let y = 10; y < ORBIT_H; y += 20) ctx.fillRect(x, y, 1, 1);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.5), fade);

  text(ctx, 'Spring Boot 4 + Spring Security', 14, 18, { size: 10.5, color: C.gold, weight: 500 });

  // Which call is in flight
  const phase = t < 2.6 ? 0 : t < 6.4 ? 1 : t < 9.6 ? 2 : 3;
  const call = ['POST /login', 'verifyTask()', 'acceptSeparation()', 'completeSeparation()'][phase];

  // Row A: HR -> filter chain -> @PreAuthorize gate -> service
  node(ctx, 14, 44, 58, 48);
  text(ctx, 'HR', 43, 68, { size: 12, align: 'center', weight: 500 });

  const chainGlow = Math.max(pulse(t, 1.0, 1.8), pulse(t, 3.0, 3.6), pulse(t, 7.0, 7.5), pulse(t, 10.2, 10.7));
  node(ctx, 96, 44, 118, 48, { glow: chainGlow });
  text(ctx, 'SecurityFilterChain', 155, 61, { size: 9.5, align: 'center', weight: 500 });
  text(ctx, phase === 0 ? 'BCrypt check' : 'session valid', 155, 78, { size: 9, color: C.ink2, align: 'center' });

  const gate = Math.max(pulse(t, 3.6, 4.2), pulse(t, 7.5, 8.0), pulse(t, 10.7, 11.2));
  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = gate > 0.05 ? C.gold : 'rgba(252, 183, 0, 0.45)';
  ctx.lineWidth = 1 + gate * 1.6;
  ctx.beginPath();
  ctx.moveTo(234, 40);
  ctx.lineTo(234, 100);
  ctx.stroke();
  ctx.restore();
  text(ctx, "@PreAuthorize('HR')", 234, 30, { size: 8.5, color: C.gold, align: 'center', alpha: 0.6 + gate * 0.4 });

  const svcGlow = Math.max(pulse(t, 4.0, 5.2), pulse(t, 7.9, 8.8), pulse(t, 11.1, 12.1));
  node(ctx, 254, 44, 172, 48, { glow: svcGlow });
  const svc = phase <= 1 ? ['OnboardingService', 'verifyTask()'] : ['SeparationService', phase === 2 ? 'acceptSeparation()' : 'completeSeparation()'];
  text(ctx, svc[0], 340, 61, { size: 10, align: 'center', weight: 500, alpha: phase === 0 ? 0.45 : 1 });
  text(ctx, svc[1], 340, 78, { size: 9, color: C.ink2, align: 'center', alpha: phase === 0 ? 0.45 : 1 });
  text(ctx, '@Transactional', 426, 30, { size: 8.5, color: C.dim, align: 'right', alpha: phase === 0 ? 0.45 : 1 });

  // Row B: employee session, AuditService, MySQL
  const expired = t > 11.6;
  const sesA = seg(t, 1.6, 2.0);
  node(ctx, 14, 132, 166, 44, { alpha: Math.max(0.35, sesA), glow: expired ? pulse(t, 11.6, 12.6) : 0, tone: C.red });
  text(ctx, 'SessionRegistry', 26, 147, { size: 9.5, weight: 500, alpha: Math.max(0.35, sesA) });
  text(ctx, expired ? "employee's sessions expired" : 'max 1 live session per user', 26, 163, { size: 8.5, color: expired ? C.red : C.ink2, alpha: Math.max(0.35, sesA) });

  const auditGlow = Math.max(pulse(t, 5.0, 5.9), pulse(t, 8.6, 9.4), pulse(t, 11.9, 12.8));
  node(ctx, 196, 132, 112, 44, { glow: auditGlow });
  text(ctx, 'AuditService', 252, 147, { size: 9.5, align: 'center', weight: 500 });
  const auditMsg = t < 6.4 ? 'ONBOARDING_COMPLETED' : t < 9.6 ? 'SEPARATION_ACCEPTED' : 'SEPARATION_COMPLETED';
  text(ctx, auditMsg, 252, 163, { size: 7.5, color: auditGlow > 0.1 ? C.gold : C.dim, align: 'center' });

  const dbGlow = Math.max(pulse(t, 4.9, 5.8), pulse(t, 8.5, 9.3), pulse(t, 11.8, 12.7));
  node(ctx, 322, 132, 104, 44, { glow: dbGlow });
  text(ctx, 'MySQL 8', 374, 147, { size: 9.5, align: 'center', weight: 500 });
  text(ctx, 'Flyway V1-V7', 374, 163, { size: 8.5, color: C.ink2, align: 'center' });

  // Wires
  const req = [[72, 68], [96, 68]];
  const toGate = [[214, 68], [254, 68]];
  const toAudit = [[300, 92], [300, 112], [252, 112], [252, 132]];
  const toDb = [[374, 92], [374, 132]];
  [req, toGate, toAudit, toDb].forEach((p) => path(ctx, p, 1));

  // Row C: EmployeeStatus state machine
  const states = ['ONBOARDING', 'ACTIVE', 'NOTICE_PERIOD', 'EXITED'];
  const cur = t < 5.4 ? 0 : t < 8.9 ? 1 : t < 12.2 ? 2 : 3;
  const flash = Math.max(pulse(t, 5.4, 6.2), pulse(t, 8.9, 9.7), pulse(t, 12.2, 13.0));
  text(ctx, 'EmployeeStatus', 14, 206, { size: 9, color: C.dim });
  states.forEach((s, i) => {
    const x = 14 + i * 106;
    const on = i === cur;
    node(ctx, x, 218, 94, 34, { glow: on ? 0.5 + flash * 0.5 : 0, tone: s === 'EXITED' && on ? C.red : C.gold });
    text(ctx, s, x + 47, 235, { size: 8.5, align: 'center', color: on ? (s === 'EXITED' ? C.red : C.gold) : C.ink2, weight: on ? 500 : 400 });
    if (i < states.length - 1) path(ctx, [[x + 94, 235], [x + 106, 235]], 1, { color: 'rgba(252, 183, 0, 0.5)' });
  });

  // Packets: each call travels HR -> chain -> gate -> service, then writes to audit + database
  const flow = [[72, 68], [214, 68], [254, 68], [300, 68]];
  const spans = [[0.3, 1.3], [2.8, 4.4], [6.6, 8.0], [9.8, 11.3]];
  spans.forEach(([a, b], k) => {
    const u = seg(t, a, b);
    if (k === 0) packet(ctx, [[72, 68], [160, 68]], u, { label: call === 'POST /login' ? 'POST /login' : null });
    else packet(ctx, flow, u, { label: k === phase ? call : null });
  });
  if (phase >= 1) {
    const w0 = [4.6, 8.2, 11.4][phase - 1];
    packet(ctx, toAudit, seg(t, w0, w0 + 0.7));
    packet(ctx, toDb, seg(t, w0, w0 + 0.6));
  }
  if (phase === 0) {
    // session handed back to the browser
    packet(ctx, [[155, 92], [155, 112], [89, 112], [89, 132]], seg(t, 1.4, 2.1), { label: 'session' });
  }

  const step = [
    'POST /login: BCrypt check, one live session per user',
    'HR verifies the last onboarding task: promoted to ACTIVE',
    'HR accepts the resignation: NOTICE_PERIOD',
    'Offboarding complete: EXITED, account disabled, sessions expired',
  ][phase];
  text(ctx, step, 14, 290, { size: 9.5, color: C.ink2 });
  ctx.restore();
}

// ================================================================== portrait layouts for phones
// 320 x 400 (Orbit 320 x 440): stacked top to bottom so text renders near full size on a phone.
const PW = 320;
function backdropP(ctx, h) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, PW, h);
  ctx.fillStyle = 'rgba(239, 237, 232, 0.05)';
  for (let x = 10; x < PW; x += 20) for (let y = 10; y < h; y += 20) ctx.fillRect(x, y, 1, 1);
}
/** Status line wrapped to two lines within the frame. */
function statusP(ctx, str, y) {
  ctx.save();
  ctx.font = `400 10px ${MONO}`;
  const words = str.split(' ');
  const lines = [''];
  words.forEach((w) => {
    const cur = lines[lines.length - 1];
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > PW - 28 && cur) lines.push(w);
    else lines[lines.length - 1] = next;
  });
  ctx.restore();
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, 14, y + i * 15, { size: 10, color: C.ink2 }));
}
/** Packet with its label to the right (vertical flows). */
function packetP(ctx, pts, u, { color = C.gold, label = null, left = false, above = false } = {}) {
  if (u <= 0 || u >= 1) return;
  const [x, y] = pointAt(pts, easeOut(u));
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (label) {
    ctx.save();
    ctx.font = `500 9.5px ${MONO}`;
    const w = ctx.measureText(label).width + 12;
    const lx = above ? x - w / 2 : left ? x - 10 - w : x + 10;
    const ly = above ? y - 26 : y - 8;
    roundRect(ctx, lx, ly, w, 16, 8);
    ctx.fillStyle = 'rgba(14, 14, 16, 0.92)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.7;
    ctx.stroke();
    ctx.restore();
    text(ctx, label, lx + w / 2, ly + 8.5, { size: 9.5, color, align: 'center', weight: 500 });
  }
}

const HIREIQ_P_LOOP = 9.6;
function drawHireIQPortrait(ctx, time) {
  const t = time % HIREIQ_P_LOOP;
  const fade = 1 - seg(t, 9.0, 9.6);
  backdropP(ctx, 400);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.5), fade);
  text(ctx, 'POST /api/analysis/match', 14, 18, { size: 11, color: C.gold, weight: 500 });
  [['resume', 14], ['job description', 166]].forEach(([label, x], k) => {
    const a = seg(t, 0.1 + k * 0.2, 0.6 + k * 0.2);
    node(ctx, x, 34, 140, 50, { alpha: a });
    text(ctx, label, x + 10, 50, { size: 10.5, alpha: a });
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = C.line;
    ctx.fillRect(x + 10, 64, 90, 3);
    ctx.fillRect(x + 10, 72, 64, 3);
    ctx.restore();
  });
  const inA = [[84, 84], [84, 98], [140, 98], [140, 112]];
  const inB = [[236, 84], [236, 98], [180, 98], [180, 112]];
  path(ctx, inA, seg(t, 0.6, 1.1));
  path(ctx, inB, seg(t, 0.7, 1.2));
  const asGlow = pulse(t, 1.9, 3.3);
  node(ctx, 60, 112, 200, 48, { glow: asGlow });
  text(ctx, 'AnalysisService', 160, 129, { size: 11, align: 'center', weight: 500 });
  text(ctx, 'RECRUITER_PROMPT', 160, 146, { size: 9.5, color: C.gold, align: 'center', alpha: 0.55 + asGlow * 0.45 });
  const toAi = [[160, 160], [160, 192]];
  path(ctx, toAi, seg(t, 2.8, 3.1));
  text(ctx, 'AiService.chat()', 172, 176, { size: 9.5, color: C.dim, alpha: seg(t, 2.8, 3.1) });
  const aiGlow = pulse(t, 3.6, 5.2);
  node(ctx, 90, 192, 140, 48, { glow: aiGlow });
  text(ctx, 'NVIDIA', 160, 208, { size: 16, font: SERIF, align: 'center' });
  text(ctx, 'Nemotron', 160, 228, { size: 9.5, color: C.ink2, align: 'center' });
  const back = [[160, 240], [160, 262]];
  path(ctx, back, seg(t, 5.0, 5.3));
  const pa = seg(t, 5.5, 5.9);
  node(ctx, 14, 262, 292, 100, { alpha: pa, glow: pulse(t, 5.5, 6.4) * 0.6 });
  text(ctx, 'MatchResponse', 26, 278, { size: 10.5, color: C.gold, alpha: pa, weight: 500 });
  text(ctx, 'sample output', 294, 278, { size: 9, color: C.dim, align: 'right', alpha: pa });
  const sp = easeOut(seg(t, 5.8, 7.0));
  const fa = seg(t, 5.7, 6.0);
  text(ctx, 'matchScore', 26, 300, { size: 10, color: C.ink2, alpha: fa });
  text(ctx, String(Math.round(72 * sp)), 294, 300, { size: 20, font: SERIF, align: 'right', alpha: fa });
  ctx.save();
  ctx.globalAlpha *= fa;
  ctx.fillStyle = C.line;
  ctx.fillRect(26, 314, 268, 2);
  ctx.fillStyle = C.gold;
  ctx.fillRect(26, 314, 268 * 0.72 * sp, 2);
  ctx.restore();
  const rec = 'Submit with Tailoring';
  text(ctx, 'recommendation', 26, 330, { size: 10, color: C.ink2, alpha: seg(t, 6.6, 6.9) });
  text(ctx, rec.slice(0, Math.round(rec.length * seg(t, 6.8, 7.7))), 294, 330, { size: 9.5, align: 'right', alpha: seg(t, 6.6, 6.9) });
  [['A/B Testing', 26], ['Statistics', 122]].forEach(([chip, x], k) => {
    const a = easeOut(seg(t, 7.7 + k * 0.3, 8.1 + k * 0.3));
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.font = `400 9.5px ${MONO}`;
    const w = ctx.measureText(chip).width + 16;
    roundRect(ctx, x, 341, w, 16, 8);
    ctx.strokeStyle = C.gold;
    ctx.stroke();
    ctx.restore();
    text(ctx, chip, x + 8, 349.5, { size: 9.5, color: C.gold, alpha: a });
  });
  packetP(ctx, inA, seg(t, 0.8, 1.9), { label: 'resumeText', left: true });
  packetP(ctx, inB, seg(t, 1.0, 2.1), { label: 'jobDescription' });
  packetP(ctx, toAi, seg(t, 2.9, 3.7), { label: 'prompt', left: true });
  packetP(ctx, back, seg(t, 5.0, 5.8), { label: 'JSON', left: true });
  statusP(ctx, t < 2.8 ? 'Resume and job description go in' : t < 5.0 ? 'AnalysisService prompts NVIDIA Nemotron' : 'Structured JSON comes back as a MatchResponse', 376);
  ctx.restore();
}

const PORTAL_P_LOOP = 9.2;
function drawPortalPortrait(ctx, time) {
  const t = time % PORTAL_P_LOOP;
  const fade = 1 - seg(t, 8.7, 9.2);
  backdropP(ctx, 400);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.5), fade);
  text(ctx, 'SessionCreationPolicy.STATELESS', 14, 18, { size: 10.5, color: C.gold, weight: 500 });
  node(ctx, 14, 36, 110, 48);
  text(ctx, 'client', 69, 60, { size: 11, align: 'center', weight: 500 });
  const am = pulse(t, 1.4, 2.2);
  node(ctx, 170, 36, 136, 48, { glow: am });
  text(ctx, 'AuthenticationManager', 238, 53, { size: 8.5, align: 'center', weight: 500 });
  text(ctx, 'BCrypt(12) check', 238, 70, { size: 9, color: C.ink2, align: 'center' });

  const gateOk = pulse(t, 4.1, 4.7);
  const gateNo = pulse(t, 6.9, 7.5);
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = gateNo > 0.05 ? C.red : gateOk > 0.05 ? C.gold : 'rgba(252, 183, 0, 0.5)';
  ctx.lineWidth = 1.2 + Math.max(gateOk, gateNo) * 2;
  ctx.beginPath();
  ctx.moveTo(14, 170);
  ctx.lineTo(306, 170);
  ctx.stroke();
  ctx.restore();
  text(ctx, 'JwtAuthFilter', 306, 158, { size: 10.5, color: C.gold, align: 'right', weight: 500 });

  const ok = pulse(t, 4.8, 6.0);
  node(ctx, 14, 236, 140, 52, { glow: ok });
  text(ctx, 'SecurityContextHolder', 84, 254, { size: 8.5, align: 'center', weight: 500 });
  text(ctx, ok > 0.3 ? 'GET /students: 200' : 'authenticated', 84, 272, { size: 9, color: ok > 0.3 ? C.gold : C.ink2, align: 'center' });
  const no = pulse(t, 7.4, 8.6);
  node(ctx, 166, 236, 140, 52, { glow: no, tone: C.red });
  text(ctx, '401 Unauthorized', 236, 262, { size: 10, color: no > 0.1 ? C.red : C.ink2, align: 'center', weight: 500 });

  const login = [[124, 52], [170, 52]];
  const token = [[170, 70], [124, 70]];
  const authed = [[60, 84], [60, 236]];
  const rejected = [[100, 84], [236, 170], [236, 236]];
  [login, authed, rejected].forEach((p) => path(ctx, p, 1));
  text(ctx, 'permitAll', 147, 100, { size: 9, color: C.dim, align: 'center' });

  packetP(ctx, login, seg(t, 0.3, 1.6), { label: 'POST /auth/login', above: true });
  packetP(ctx, token, seg(t, 2.1, 3.2), { label: 'JWT', above: true });
  packetP(ctx, authed, seg(t, 3.4, 5.2), { label: 'Bearer token' });
  const rej = seg(t, 6.0, 7.8);
  packetP(ctx, rejected, rej, { color: rej > 0.55 ? C.red : C.dim, label: 'no token', left: true });
  statusP(
    ctx,
    t < 3.3 ? 'POST /auth/login: password checked, token issued (HS256, 30 min)' : t < 5.9 ? 'GET /students with a Bearer token: signature and expiry valid' : 'No valid token: not authenticated, 401',
    330
  );
  ctx.restore();
}

const FORMS_P_LOOP = 9.6;
function drawFormsPortrait(ctx, time) {
  const t = time % FORMS_P_LOOP;
  const fade = 1 - seg(t, 9.0, 9.6);
  backdropP(ctx, 400);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.5), fade);
  text(ctx, 'Spring Data JPA', 14, 18, { size: 11, color: C.gold, weight: 500 });
  text(ctx, 'API in progress', 306, 18, { size: 9, color: C.dim, align: 'right' });
  const E = {
    Form: [14, 34, ['String title', 'List<Question>']],
    Question: [170, 34, ['questionText', '@ManyToOne form']],
    Response: [14, 148, ['@ManyToOne form', 'List<Answer>']],
    Answer: [170, 148, ['@ManyToOne response', '@ManyToOne question']],
  };
  const flash = { Form: Math.max(pulse(t, 3.0, 3.7), pulse(t, 5.2, 5.9)), Question: Math.max(pulse(t, 3.6, 4.3), pulse(t, 4.4, 5.1)) };
  Object.entries(E).forEach(([name, [x, y, fields]], k) => {
    const a = easeOut(seg(t, 0.2 + k * 0.22, 0.7 + k * 0.22));
    node(ctx, x, y, 136, 70, { alpha: a, glow: flash[name] || 0 });
    text(ctx, name, x + 10, y + 17, { size: 15, font: SERIF, alpha: a });
    fields.forEach((f, i) => text(ctx, f, x + 10, y + 39 + i * 15, { size: 9, color: f.startsWith('@') ? C.gold : C.ink2, alpha: a }));
  });
  const rels = [
    [[[150, 70], [170, 70]], '', [160, 60]],
    [[[82, 104], [82, 148]], '1:N', [96, 126]],
    [[[150, 184], [170, 184]], '', [160, 174]],
    [[[238, 104], [238, 148]], '1:N', [252, 126]],
  ];
  rels.forEach(([pts, label, [lx, ly]], k) => {
    path(ctx, pts, seg(t, 1.3 + k * 0.25, 1.9 + k * 0.25), { color: 'rgba(252, 183, 0, 0.65)', width: 1.2 });
    text(ctx, label, lx, ly, { size: 9, color: C.gold, align: 'center', alpha: seg(t, 1.6 + k * 0.25, 2.0 + k * 0.25) });
  });
  text(ctx, 'cascade = ALL', 160, 30, { size: 8.5, color: C.gold, align: 'center', alpha: seg(t, 1.6, 2.0) });
  packetP(ctx, rels[0][0], seg(t, 3.1, 3.9));
  packetP(ctx, rels[0][0], seg(t, 3.9, 4.7));
  const da = seg(t, 5.0, 5.4);
  node(ctx, 14, 244, 292, 70, { alpha: da, glow: pulse(t, 6.2, 7.2) * 0.7 });
  text(ctx, 'MySQL', 26, 262, { size: 11, color: C.gold, alpha: da, weight: 500 });
  const rowsForm = t > 6.3 ? 1 : 0;
  const rowsQ = t > 6.9 ? 2 : t > 6.6 ? 1 : 0;
  text(ctx, `form: ${rowsForm} row`, 26, 284, { size: 10, color: C.ink2, alpha: da });
  text(ctx, `question: ${rowsQ} row${rowsQ === 1 ? '' : 's'}`, 166, 284, { size: 10, color: C.ink2, alpha: da });
  text(ctx, 'cascade = ALL', 26, 302, { size: 9, color: C.dim, alpha: da });
  packetP(ctx, [[160, 104], [160, 244]], seg(t, 5.4, 6.4), { label: 'save(form)' });
  packetP(ctx, [[166, 100], [166, 244]], seg(t, 5.9, 6.9), { label: 'questions', left: true });
  statusP(ctx, t < 3.0 ? 'Four JPA entities and their relationships' : t < 5.2 ? 'form.addQuestion(q) keeps both sides in sync' : 'FormRepository.save(form) cascades to its questions', 340);
  ctx.restore();
}

const ORBIT_P_H = 440;
function drawOrbitPortrait(ctx, time) {
  const t = time % ORBIT_LOOP;
  const fade = 1 - seg(t, 13.4, 14);
  backdropP(ctx, ORBIT_P_H);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.5), fade);
  text(ctx, 'Spring Boot 4 + Spring Security', 14, 18, { size: 10.5, color: C.gold, weight: 500 });
  const phase = t < 2.6 ? 0 : t < 6.4 ? 1 : t < 9.6 ? 2 : 3;
  const call = ['POST /login', 'verifyTask()', 'acceptSeparation()', 'completeSeparation()'][phase];

  node(ctx, 14, 36, 70, 44);
  text(ctx, 'HR', 49, 58, { size: 11, align: 'center', weight: 500 });
  const chainGlow = Math.max(pulse(t, 1.0, 1.8), pulse(t, 3.0, 3.6), pulse(t, 7.0, 7.5), pulse(t, 10.2, 10.7));
  node(ctx, 100, 36, 206, 44, { glow: chainGlow });
  text(ctx, 'SecurityFilterChain', 203, 52, { size: 10, align: 'center', weight: 500 });
  text(ctx, phase === 0 ? 'BCrypt check' : 'session valid', 203, 68, { size: 9, color: C.ink2, align: 'center' });

  const gate = Math.max(pulse(t, 3.6, 4.2), pulse(t, 7.5, 8.0), pulse(t, 10.7, 11.2));
  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = gate > 0.05 ? C.gold : 'rgba(252, 183, 0, 0.45)';
  ctx.lineWidth = 1 + gate * 1.6;
  ctx.beginPath();
  ctx.moveTo(14, 104);
  ctx.lineTo(306, 104);
  ctx.stroke();
  ctx.restore();
  text(ctx, "@PreAuthorize('HR')", 306, 94, { size: 9, color: C.gold, align: 'right', alpha: 0.6 + gate * 0.4 });

  const svcGlow = Math.max(pulse(t, 4.0, 5.2), pulse(t, 7.9, 8.8), pulse(t, 11.1, 12.1));
  node(ctx, 14, 120, 292, 48, { glow: svcGlow });
  const svc = phase <= 1 ? ['OnboardingService', 'verifyTask()'] : ['SeparationService', phase === 2 ? 'acceptSeparation()' : 'completeSeparation()'];
  text(ctx, svc[0], 160, 137, { size: 11, align: 'center', weight: 500, alpha: phase === 0 ? 0.45 : 1 });
  text(ctx, `${svc[1]} @Transactional`, 160, 155, { size: 9, color: C.ink2, align: 'center', alpha: phase === 0 ? 0.45 : 1 });

  const auditGlow = Math.max(pulse(t, 5.0, 5.9), pulse(t, 8.6, 9.4), pulse(t, 11.9, 12.8));
  node(ctx, 14, 192, 140, 46, { glow: auditGlow });
  text(ctx, 'AuditService', 84, 208, { size: 10, align: 'center', weight: 500 });
  const auditMsg = t < 6.4 ? 'ONBOARDING_COMPLETED' : t < 9.6 ? 'SEPARATION_ACCEPTED' : 'SEPARATION_COMPLETED';
  text(ctx, auditMsg, 84, 226, { size: 7.5, color: auditGlow > 0.1 ? C.gold : C.dim, align: 'center' });
  const dbGlow = Math.max(pulse(t, 4.9, 5.8), pulse(t, 8.5, 9.3), pulse(t, 11.8, 12.7));
  node(ctx, 166, 192, 140, 46, { glow: dbGlow });
  text(ctx, 'MySQL 8', 236, 208, { size: 10, align: 'center', weight: 500 });
  text(ctx, 'Flyway V1-V7', 236, 226, { size: 9, color: C.ink2, align: 'center' });

  const expired = t > 11.6;
  node(ctx, 14, 250, 292, 40, { alpha: Math.max(0.35, seg(t, 1.6, 2.0)), glow: expired ? pulse(t, 11.6, 12.6) : 0, tone: C.red });
  text(ctx, 'SessionRegistry', 26, 264, { size: 10, weight: 500 });
  text(ctx, expired ? "employee's sessions expired" : 'max 1 live session per user', 26, 280, { size: 9, color: expired ? C.red : C.ink2 });

  const states = ['ONBOARDING', 'ACTIVE', 'NOTICE_PERIOD', 'EXITED'];
  const cur = t < 5.4 ? 0 : t < 8.9 ? 1 : t < 12.2 ? 2 : 3;
  const flash = Math.max(pulse(t, 5.4, 6.2), pulse(t, 8.9, 9.7), pulse(t, 12.2, 13.0));
  text(ctx, 'EmployeeStatus', 14, 310, { size: 9, color: C.dim });
  states.forEach((s, i) => {
    const x = 14 + (i % 2) * 152;
    const y = 322 + Math.floor(i / 2) * 40;
    const on = i === cur;
    node(ctx, x, y, 140, 30, { glow: on ? 0.5 + flash * 0.5 : 0, tone: s === 'EXITED' && on ? C.red : C.gold });
    text(ctx, `${i + 1}  ${s}`, x + 70, y + 15, { size: 9.5, align: 'center', color: on ? (s === 'EXITED' ? C.red : C.gold) : C.ink2, weight: on ? 500 : 400 });
  });

  const flow = [[49, 80], [49, 120]];
  const spans = [[0.3, 1.3], [2.8, 4.4], [6.6, 8.0], [9.8, 11.3]];
  spans.forEach(([a, b], k) => {
    if (k === 0) packetP(ctx, [[84, 58], [100, 58]], seg(t, a, b));
    else packetP(ctx, flow, seg(t, a, b), { label: k === phase ? call : null });
  });
  if (phase >= 1) {
    const w0 = [4.6, 8.2, 11.4][phase - 1];
    packetP(ctx, [[84, 168], [84, 192]], seg(t, w0, w0 + 0.7));
    packetP(ctx, [[236, 168], [236, 192]], seg(t, w0, w0 + 0.6));
  }
  statusP(
    ctx,
    ['POST /login: BCrypt check, one live session per user', 'HR verifies the last onboarding task: promoted to ACTIVE', 'HR accepts the resignation: NOTICE_PERIOD', 'Offboarding complete: EXITED, account disabled, sessions expired'][phase],
    410
  );
  ctx.restore();
}

/** Orbit's loop for the Experience card (its own 440 x 320 space). */
export const ORBIT_PREVIEW = {
  draw: drawOrbit,
  loop: ORBIT_LOOP,
  still: 5.9,
  w: ORBIT_W,
  h: ORBIT_H,
  portrait: { draw: drawOrbitPortrait, still: 5.9, w: PW, h: ORBIT_P_H },
  label:
    "Orbit: HR signs in with a session, OnboardingService.verifyTask promotes an employee to ACTIVE, SeparationService moves them to NOTICE_PERIOD and EXITED, with every step written to AuditService and MySQL",
};

export const PREVIEWS = {
  hireiq: { draw: drawHireIQ, loop: HIREIQ_LOOP, still: 6.2, portrait: { draw: drawHireIQPortrait, still: 8.6, w: PW, h: 400 }, label: 'HireIQ pipeline: a resume and job description go to AnalysisService, which prompts NVIDIA Nemotron and returns a MatchResponse' },
  'student-portal': { draw: drawPortal, loop: PORTAL_LOOP, still: 3.7, portrait: { draw: drawPortalPortrait, still: 4.9, w: PW, h: 400 }, label: 'Student Portal security: login issues a JWT, JwtAuthFilter validates Bearer tokens, requests without a valid token get 401' },
  'google-forms-clone': { draw: drawForms, loop: FORMS_LOOP, still: 5.8, portrait: { draw: drawFormsPortrait, still: 8.0, w: PW, h: 400 }, label: 'Forms Clone data model: Form, Question, Response and Answer entities, with save(form) cascading to questions' },
};

/** Small tile face for the globe: the project name and what it is, on an ink panel. */
export function drawTile(ctx, x, y, w, h, name, kind) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#121214';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(252, 183, 0, 0.7)';
  ctx.lineWidth = w * 0.012;
  ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = `400 ${Math.round(h * 0.22)}px ${SERIF}`;
  ctx.fillText(name, w / 2, h * 0.45);
  ctx.fillStyle = C.gold;
  ctx.font = `400 ${Math.round(h * 0.085)}px ${MONO}`;
  ctx.fillText(kind, w / 2, h * 0.68);
  ctx.restore();
}
