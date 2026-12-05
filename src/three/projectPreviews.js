/**
 * "How it works" loops for the Selected Work previews, drawn on a 2D canvas.
 * Every label is taken from the project's code (class names, routes, annotations).
 * Sample values are marked as samples.
 *
 * Compact draw functions work in a 400 x 300 logical space, wide ones (`wide.draw`) in 640 x 280;
 * the caller scales the context.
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

// ================================================================== wide layouts (640 x 280)
// Used when the preview has room (desktop panel): bigger labels, labelled request packets with
// trails, and a slower pace so each request can be followed.
const WW = 640;
const WH = 280;
function backdropWide(ctx) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, WW, WH);
  ctx.fillStyle = 'rgba(239, 237, 232, 0.05)';
  for (let x = 10; x < WW; x += 20) for (let y = 10; y < WH; y += 20) ctx.fillRect(x, y, 1, 1);
}
function statusWide(ctx, str) {
  text(ctx, str, 20, 262, { size: 12, color: C.ink2 });
}
function packetW(ctx, pts, u, { color = C.gold, label = null, below = false } = {}) {
  if (u <= 0 || u >= 1) return;
  const e = easeOut(u);
  ctx.save();
  ctx.fillStyle = color;
  for (let k = 5; k >= 1; k--) {
    const [tx, ty] = pointAt(pts, Math.max(0, e - k * 0.022));
    ctx.globalAlpha = 0.08 * (6 - k);
    ctx.beginPath();
    ctx.arc(tx, ty, 5 - k * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const [x, y] = pointAt(pts, e);
  ctx.globalAlpha = 1;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(x, y, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (label) {
    ctx.save();
    ctx.font = `500 10.5px ${MONO}`;
    const w = ctx.measureText(label).width + 14;
    const ly = below ? y + 12 : y - 30;
    roundRect(ctx, x - w / 2, ly, w, 18, 9);
    ctx.fillStyle = 'rgba(14, 14, 16, 0.92)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.7;
    ctx.stroke();
    ctx.restore();
    text(ctx, label, x, ly + 9, { size: 10.5, color, align: 'center', weight: 500 });
  }
}

// HireIQ, wide
const HIREIQ_WIDE_LOOP = 9.6;
function drawHireIQWide(ctx, time) {
  const t = time % HIREIQ_WIDE_LOOP;
  const fade = 1 - seg(t, 9.0, 9.6);
  backdropWide(ctx);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.5), fade);
  text(ctx, 'POST /api/analysis/match', 20, 20, { size: 12, color: C.gold, weight: 500 });

  [['resume', 52], ['job description', 150]].forEach(([label, y], k) => {
    const a = seg(t, 0.1 + k * 0.2, 0.7 + k * 0.2);
    node(ctx, 20, y, 110, 68, { alpha: a });
    text(ctx, label, 32, y + 18, { size: 11.5, alpha: a });
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = C.line;
      ctx.fillRect(32, y + 36 + i * 9, 80 - i * 16, 3);
      ctx.restore();
    }
  });
  const inA = [[130, 86], [148, 86], [148, 124], [165, 124]];
  const inB = [[130, 184], [148, 184], [148, 144], [165, 144]];
  const toAi = [[301, 134], [337, 134]];
  const back = [[441, 134], [476, 134]];
  path(ctx, inA, seg(t, 0.6, 1.2));
  path(ctx, inB, seg(t, 0.7, 1.3));

  const asGlow = pulse(t, 1.9, 3.3);
  node(ctx, 165, 98, 136, 72, { glow: asGlow });
  text(ctx, 'AnalysisService', 233, 122, { size: 12, align: 'center', weight: 500 });
  text(ctx, 'RECRUITER_PROMPT', 233, 146, { size: 10.5, color: C.gold, align: 'center', alpha: 0.55 + asGlow * 0.45 });

  path(ctx, toAi, seg(t, 2.8, 3.1));
  text(ctx, 'AiService.chat()', 319, 84, { size: 10.5, color: C.dim, align: 'center', alpha: seg(t, 2.8, 3.1) });
  const aiGlow = pulse(t, 3.6, 5.2);
  node(ctx, 337, 98, 104, 72, { glow: aiGlow });
  text(ctx, 'NVIDIA', 389, 121, { size: 19, font: SERIF, align: 'center' });
  text(ctx, 'Nemotron', 389, 145, { size: 11, color: C.ink2, align: 'center' });
  if (aiGlow > 0.05) {
    for (let i = 0; i < 3; i++) {
      const on = Math.floor(t * 6) % 3 === i;
      ctx.save();
      ctx.globalAlpha *= aiGlow * (on ? 1 : 0.35);
      ctx.fillStyle = C.gold;
      ctx.beginPath();
      ctx.arc(377 + i * 12, 160, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  path(ctx, back, seg(t, 5.0, 5.3));
  const pa = seg(t, 5.5, 5.9);
  node(ctx, 476, 40, 148, 204, { alpha: pa, glow: pulse(t, 5.5, 6.4) * 0.6 });
  text(ctx, 'MatchResponse', 488, 58, { size: 11.5, color: C.gold, alpha: pa, weight: 500 });
  text(ctx, 'sample output', 488, 234, { size: 9.5, color: C.dim, alpha: pa });

  const sp = easeOut(seg(t, 5.8, 7.0));
  const fa = seg(t, 5.7, 6.0);
  text(ctx, 'matchScore', 488, 88, { size: 10.5, color: C.ink2, alpha: fa });
  text(ctx, String(Math.round(72 * sp)), 612, 88, { size: 26, font: SERIF, align: 'right', alpha: fa });
  ctx.save();
  ctx.globalAlpha *= fa;
  ctx.fillStyle = C.line;
  ctx.fillRect(488, 106, 124, 3);
  ctx.fillStyle = C.gold;
  ctx.fillRect(488, 106, 124 * 0.72 * sp, 3);
  ctx.restore();

  const rec = 'Submit with Tailoring';
  text(ctx, 'recommendation', 488, 130, { size: 10.5, color: C.ink2, alpha: seg(t, 6.6, 6.9) });
  text(ctx, rec.slice(0, Math.round(rec.length * seg(t, 6.8, 7.7))), 488, 148, { size: 9.5, alpha: seg(t, 6.6, 6.9) });

  text(ctx, 'missingSkills', 488, 168, { size: 10.5, color: C.ink2, alpha: seg(t, 7.5, 7.8) });
  [['A/B Testing', 190], ['Statistics', 213]].forEach(([chip, y], k) => {
    const a = easeOut(seg(t, 7.7 + k * 0.3, 8.1 + k * 0.3));
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.font = `400 10px ${MONO}`;
    const w = ctx.measureText(chip).width + 18;
    roundRect(ctx, 488 + (1 - a) * 8, y - 9, w, 19, 9.5);
    ctx.strokeStyle = C.gold;
    ctx.stroke();
    ctx.restore();
    text(ctx, chip, 497 + (1 - a) * 8, y + 0.5, { size: 10, color: C.gold, alpha: a });
  });

  packetW(ctx, inA, seg(t, 0.8, 1.9), { label: 'resumeText' });
  packetW(ctx, inB, seg(t, 1.0, 2.1), { label: 'jobDescription', below: true });
  packetW(ctx, toAi, seg(t, 2.9, 3.7), { label: 'prompt' });
  packetW(ctx, back, seg(t, 5.0, 5.8), { label: 'JSON' });

  statusWide(ctx, t < 2.8 ? 'Resume and job description go in' : t < 5.0 ? 'AnalysisService prompts NVIDIA Nemotron' : 'Structured JSON comes back as a MatchResponse');
  ctx.restore();
}

// Student Portal, wide
const PORTAL_WIDE_LOOP = 9.2;
function drawPortalWide(ctx, time) {
  const t = time % PORTAL_WIDE_LOOP;
  const fade = 1 - seg(t, 8.7, 9.2);
  backdropWide(ctx);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.5), fade);
  text(ctx, 'SessionCreationPolicy.STATELESS', 20, 20, { size: 12, color: C.gold, weight: 500 });

  node(ctx, 20, 112, 96, 64);
  text(ctx, 'client', 68, 144, { size: 12, align: 'center', weight: 500 });

  const gateOk = pulse(t, 4.1, 4.7);
  const gateNo = pulse(t, 6.9, 7.5);
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = gateNo > 0.05 ? C.red : gateOk > 0.05 ? C.gold : 'rgba(252, 183, 0, 0.5)';
  ctx.lineWidth = 1.2 + Math.max(gateOk, gateNo) * 2;
  ctx.beginPath();
  ctx.moveTo(300, 74);
  ctx.lineTo(300, 250);
  ctx.stroke();
  ctx.restore();
  text(ctx, 'JwtAuthFilter', 300, 62, { size: 12, color: C.gold, align: 'center', weight: 500 });

  const am = pulse(t, 1.4, 2.2);
  node(ctx, 440, 14, 184, 54, { glow: am });
  text(ctx, 'AuthenticationManager', 532, 33, { size: 11, align: 'center', weight: 500 });
  text(ctx, 'BCrypt(12) check', 532, 53, { size: 10, color: C.ink2, align: 'center' });

  const ok = pulse(t, 4.8, 6.0);
  node(ctx, 440, 118, 184, 54, { glow: ok });
  text(ctx, 'SecurityContextHolder', 532, 137, { size: 11, align: 'center', weight: 500 });
  text(ctx, ok > 0.3 ? 'GET /students: 200' : 'authenticated', 532, 157, { size: 10, color: ok > 0.3 ? C.gold : C.ink2, align: 'center' });

  const no = pulse(t, 7.4, 8.6);
  node(ctx, 440, 210, 184, 44, { glow: no, tone: C.red });
  text(ctx, '401 Unauthorized', 532, 232, { size: 11, color: no > 0.1 ? C.red : C.ink2, align: 'center', weight: 500 });

  const login = [[116, 128], [200, 128], [200, 40], [440, 40]];
  const token = [[440, 50], [214, 50], [214, 136], [116, 136]];
  const authed = [[116, 146], [440, 146]];
  const rejected = [[116, 160], [220, 232], [440, 232]];
  [login, authed, rejected].forEach((p) => path(ctx, p, 1));
  text(ctx, 'permitAll', 192, 84, { size: 10, color: C.dim, align: 'right' });

  packetW(ctx, login, seg(t, 0.3, 1.6), { label: 'POST /auth/login' });
  packetW(ctx, token, seg(t, 2.1, 3.2), { label: 'JWT' });
  packetW(ctx, authed, seg(t, 3.4, 5.2), { label: 'Bearer token' });
  const rej = seg(t, 6.0, 7.8);
  packetW(ctx, rejected, rej, { color: rej > 0.55 ? C.red : C.dim, label: 'no token' });

  statusWide(
    ctx,
    t < 3.3
      ? 'POST /auth/login: password checked, token issued (HS256, 30 min)'
      : t < 5.9
        ? 'GET /students with a Bearer token: signature and expiry valid'
        : 'No valid token: not authenticated, 401'
  );
  ctx.restore();
}

// Forms Clone, wide
const FORMS_WIDE_LOOP = 9.6;
function drawFormsWide(ctx, time) {
  const t = time % FORMS_WIDE_LOOP;
  const fade = 1 - seg(t, 9.0, 9.6);
  backdropWide(ctx);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.5), fade);
  text(ctx, 'Spring Data JPA', 20, 18, { size: 12, color: C.gold, weight: 500 });
  text(ctx, 'API in progress', 620, 18, { size: 10, color: C.dim, align: 'right' });

  const E = {
    Form: [20, 44, ['String title', 'List<Question> questions']],
    Question: [240, 44, ['String questionText', '@ManyToOne form']],
    Response: [20, 166, ['@ManyToOne form', 'List<Answer> answers']],
    Answer: [240, 166, ['@ManyToOne response', '@ManyToOne question']],
  };
  const flash = { Form: Math.max(pulse(t, 3.0, 3.7), pulse(t, 5.2, 5.9)), Question: Math.max(pulse(t, 3.6, 4.3), pulse(t, 4.4, 5.1)) };
  Object.entries(E).forEach(([name, [x, y, fields]], k) => {
    const a = easeOut(seg(t, 0.2 + k * 0.22, 0.7 + k * 0.22));
    const dy = (1 - a) * 8;
    node(ctx, x, y + dy, 160, 76, { alpha: a, glow: flash[name] || 0 });
    text(ctx, name, x + 14, y + 20 + dy, { size: 18, font: SERIF, alpha: a });
    fields.forEach((f, i) => text(ctx, f, x + 14, y + 44 + i * 16 + dy, { size: 10, color: f.startsWith('@') ? C.gold : C.ink2, alpha: a }));
  });

  const rels = [
    [[[180, 82], [240, 82]], '1:N', [210, 70]],
    [[[100, 120], [100, 166]], '1:N', [118, 143]],
    [[[180, 204], [240, 204]], '1:N', [210, 192]],
    [[[320, 120], [320, 166]], '1:N', [338, 143]],
  ];
  rels.forEach(([pts, label, [lx, ly]], k) => {
    path(ctx, pts, seg(t, 1.3 + k * 0.25, 1.9 + k * 0.25), { color: 'rgba(252, 183, 0, 0.65)', width: 1.2 });
    text(ctx, label, lx, ly, { size: 10, color: C.gold, align: 'center', alpha: seg(t, 1.6 + k * 0.25, 2.0 + k * 0.25) });
  });

  text(ctx, 'cascade', 210, 96, { size: 10, color: C.gold, align: 'center', alpha: seg(t, 1.6, 2.0) });
  packetW(ctx, rels[0][0], seg(t, 3.1, 3.9));
  packetW(ctx, rels[0][0], seg(t, 3.9, 4.7));

  const da = seg(t, 5.0, 5.4);
  node(ctx, 452, 70, 168, 128, { alpha: da, glow: pulse(t, 6.2, 7.2) * 0.7 });
  text(ctx, 'MySQL', 466, 90, { size: 12, color: C.gold, alpha: da, weight: 500 });
  const rowsForm = t > 6.3 ? 1 : 0;
  const rowsQ = t > 6.9 ? 2 : t > 6.6 ? 1 : 0;
  text(ctx, 'form', 466, 122, { size: 10.5, color: C.ink2, alpha: da });
  text(ctx, `${rowsForm} row`, 606, 122, { size: 10.5, align: 'right', alpha: da });
  text(ctx, 'question', 466, 146, { size: 10.5, color: C.ink2, alpha: da });
  text(ctx, `${rowsQ} row${rowsQ === 1 ? '' : 's'}`, 606, 146, { size: 10.5, align: 'right', alpha: da });
  text(ctx, 'cascade = ALL', 466, 178, { size: 10, color: C.dim, alpha: da });

  packetW(ctx, [[100, 44], [100, 32], [430, 32], [430, 122], [452, 122]], seg(t, 5.4, 6.4), { label: 'save(form)' });
  packetW(ctx, [[400, 82], [430, 82], [430, 146], [452, 146]], seg(t, 5.9, 6.9), { label: 'questions' });

  statusWide(ctx, t < 3.0 ? 'Four JPA entities and their relationships' : t < 5.2 ? 'form.addQuestion(q) keeps both sides in sync' : 'FormRepository.save(form) cascades to its questions');
  ctx.restore();
}

export const PREVIEWS = {
  hireiq: { draw: drawHireIQ, loop: HIREIQ_LOOP, still: 6.2, wide: { draw: drawHireIQWide, still: 8.6 }, label: 'HireIQ pipeline: a resume and job description go to AnalysisService, which prompts NVIDIA Nemotron and returns a MatchResponse' },
  'student-portal': { draw: drawPortal, loop: PORTAL_LOOP, still: 3.7, wide: { draw: drawPortalWide, still: 4.9 }, label: 'Student Portal security: login issues a JWT, JwtAuthFilter validates Bearer tokens, requests without a valid token get 401' },
  'google-forms-clone': { draw: drawForms, loop: FORMS_LOOP, still: 5.8, wide: { draw: drawFormsWide, still: 8.0 }, label: 'Forms Clone data model: Form, Question, Response and Answer entities, with save(form) cascading to questions' },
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
