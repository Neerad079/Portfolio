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
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * A request travelling one wire: a dot with a short fading trail. Wires end at box edges,
 * so the dot only exists between boxes (it grows out of one and sinks into the next);
 * the box it reaches lights up instead. Dots carry no text: labels sit in fixed slots (tag).
 */
function comet(ctx, pts, u, { color = C.gold, r = 3.5 } = {}) {
  if (u <= 0 || u >= 1) return;
  const L = lengths(pts);
  const total = L[L.length - 1];
  const head = easeInOut(u);
  const d = head * total;
  const ends = clamp01(Math.min(d, total - d) / 5);
  const tail = Math.min(head, 28 / total);
  const base = ctx.globalAlpha;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const N = 10;
  for (let i = 0; i < N; i++) {
    const [x0, y0] = pointAt(pts, head - tail * (1 - i / N));
    const [x1, y1] = pointAt(pts, head - tail * (1 - (i + 1) / N));
    ctx.globalAlpha = base * ((i + 1) / N) * 0.5;
    ctx.lineWidth = r * (0.4 + (0.9 * (i + 1)) / N);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  const [x, y] = pointAt(pts, head);
  ctx.globalAlpha = base;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(x, y, r * (0.45 + 0.55 * ends), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A fixed label on a wire or in a box: dim at rest, gold while its request is live. */
function tag(ctx, str, x, y, on = 0, { size = 7.5, align = 'center', rest = C.dim, lit = C.gold, weight = 400 } = {}) {
  if (on < 0.98) text(ctx, str, x, y, { size, align, color: rest, weight, alpha: 1 - on });
  if (on > 0.02) text(ctx, str, x, y, { size, align, color: lit, weight, alpha: on });
}

/** 0 to 1 while a request is in flight on [a, b], easing off after it lands. */
const live = (t, a, b) => Math.min(seg(t, a - 0.15, a + 0.05), 1 - seg(t, b + 0.1, b + 0.5));

/** Draws children at a reduced opacity. */
function faded(ctx, alpha, fn) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  fn();
  ctx.restore();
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
  comet(ctx, inA, seg(t, 0.7, 1.4));
  comet(ctx, inB, seg(t, 0.8, 1.5));

  // AnalysisService builds the prompt
  const asGlow = pulse(t, 1.35, 2.4);
  node(ctx, 150, 78, 106, 54, { glow: asGlow });
  text(ctx, 'AnalysisService', 203, 95, { size: 9, align: 'center' });
  text(ctx, 'RECRUITER_PROMPT', 203, 112, { size: 8, color: C.gold, align: 'center', alpha: 0.5 + asGlow * 0.5 });

  // AiService.chat() -> Nemotron
  path(ctx, toAi, seg(t, 2.0, 2.35));
  faded(ctx, seg(t, 2.0, 2.3), () => tag(ctx, 'AiService.chat()', 273, 68, live(t, 2.1, 2.6)));
  comet(ctx, toAi, seg(t, 2.1, 2.6));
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
  comet(ctx, back, seg(t, 3.65, 4.05));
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

// ------------------------------------------------------------------ CI/CD: push, build job, deploy job, then the EC2 server
// Every label is from the repo: deploy.yaml (two jobs, setup-java 21, ssh-action, the script), compose.yaml (app, 8080).
const CICD_LOOP = 10.4;
const CICD_CMDS = ['$ git pull', '$ docker compose up -d --build'];
function cicdTimes(t) {
  return {
    push: pulse(t, 0.6, 1.6),
    toBuild: seg(t, 1.2, 1.8),
    build: Math.min(seg(t, 1.7, 2.0), 1 - seg(t, 4.0, 4.5)),
    steps: [seg(t, 2.1, 2.4), seg(t, 2.8, 3.1), seg(t, 3.7, 4.0)],
    toDeploy: seg(t, 4.1, 4.7),
    deploy: Math.min(seg(t, 4.6, 4.9), 1 - seg(t, 5.6, 6.1)),
    key: seg(t, 4.9, 5.2),
    ssh: seg(t, 5.3, 6.0),
    typed: [seg(t, 6.0, 6.5), seg(t, 6.8, 7.7)],
    app: seg(t, 7.8, 8.1),
    appGlow: seg(t, 7.8, 8.1) * (1 - 0.5 * seg(t, 8.6, 9.4)),
  };
}
const cicdStatus = (t) =>
  t < 1.8 ? 'A push to main starts the workflow' : t < 4.4 ? 'The build job compiles the app with Maven' : t < 6.0 ? 'If it builds, the deploy job connects over SSH' : t < 7.8 ? 'The server pulls the code and rebuilds the app' : 'The new version is running on EC2';

/** A workflow step: a ring that fills with a tick when the step passes. */
function cicdStep(ctx, label, x, y, p, size) {
  const r = size * 0.5;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = p > 0 ? C.gold : C.dim;
  ctx.beginPath();
  ctx.arc(x + r, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha *= p;
  ctx.fillStyle = C.gold;
  ctx.fill();
  ctx.strokeStyle = C.bg;
  ctx.lineWidth = r * 0.34;
  ctx.beginPath();
  ctx.moveTo(x + r * 0.55, y + r * 0.05);
  ctx.lineTo(x + r * 0.9, y + r * 0.4);
  ctx.lineTo(x + r * 1.5, y - r * 0.35);
  ctx.stroke();
  ctx.restore();
  text(ctx, label, x + r * 2 + 6, y, { size, color: p > 0.5 ? C.ink : C.ink2 });
}

function drawCicd(ctx, time) {
  const t = time % CICD_LOOP;
  const k = cicdTimes(t);
  backdrop(ctx);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.4), 1 - seg(t, 9.8, 10.4));
  text(ctx, 'GitHub Actions', 16, 18, { size: 9, color: C.gold });
  text(ctx, 'deploy.yaml', 384, 18, { size: 7.5, color: C.dim, align: 'right' });

  const toBuild = [[96, 80], [120, 80]];
  const toDeploy = [[240, 80], [264, 80]];
  const ssh = [[324, 126], [324, 166]];
  [toBuild, toDeploy, ssh].forEach((w) => path(ctx, w, 1));

  node(ctx, 16, 56, 80, 48, { glow: k.push });
  text(ctx, 'git push', 56, 73, { size: 9, align: 'center' });
  text(ctx, 'main', 56, 89, { size: 8, color: C.gold, align: 'center' });

  node(ctx, 120, 34, 120, 92, { glow: k.build });
  text(ctx, 'Build', 132, 50, { size: 14, font: SERIF });
  ['Checkout', 'JDK 21', 'Maven build'].forEach((s, i) => cicdStep(ctx, s, 132, 72 + i * 18, k.steps[i], 8.5));

  node(ctx, 264, 34, 120, 92, { glow: k.deploy });
  text(ctx, 'Deploy', 276, 50, { size: 14, font: SERIF });
  text(ctx, 'needs: build', 276, 72, { size: 8, color: C.gold });
  cicdStep(ctx, 'Key from secrets', 276, 96, k.key, 8);

  tag(ctx, 'SSH', 338, 146, live(t, 5.3, 6.0), { size: 8, align: 'left' });

  node(ctx, 16, 166, 368, 98, { glow: Math.max(k.typed[0] > 0 ? (1 - k.app) * 0.6 : 0, 0) });
  text(ctx, 'AWS EC2', 28, 184, { size: 9, color: C.gold });
  CICD_CMDS.forEach((cmd, i) => text(ctx, cmd.slice(0, Math.round(cmd.length * k.typed[i])), 28, 210 + i * 20, { size: 8.5, color: C.ink2 }));
  node(ctx, 270, 188, 100, 54, { glow: k.appGlow, alpha: 0.45 + 0.55 * k.app });
  text(ctx, 'Spring Boot', 320, 207, { size: 9, align: 'center', alpha: 0.5 + 0.5 * k.app });
  tag(ctx, 'port 8080', 320, 224, k.app, { size: 8 });

  comet(ctx, toBuild, k.toBuild);
  comet(ctx, toDeploy, k.toDeploy);
  comet(ctx, ssh, k.ssh);
  status(ctx, cicdStatus(t), 1);
  ctx.restore();
}

// ------------------------------------------------------------------ Orbit: session login, then the lifecycle state machine
// 440 x 320 logical space (a little wider than the 4:3 preview card). Every label is from Orbit's code:
// SecurityConfig (formLogin, BCrypt, sessionFixation, maximumSessions(1)), OnboardingService.verifyTask(),
// SeparationService.acceptSeparation() / completeSeparation(), AuditService.record(...), EmployeeStatus.
const ORBIT_W = 440;
const ORBIT_H = 320;
const ORBIT_LOOP = 14;
// One timeline drives both Orbit layouts. Each call: HR -> filter chain (req), then through the
// @PreAuthorize gate into the service (toSvc), then writes to AuditService and MySQL.
const ORBIT_T = {
  login: [0.55, 0.95],
  session: [1.4, 2.1],
  calls: [
    [2.75, 3.05, 3.55, 4.0],
    [6.65, 6.95, 7.45, 7.9],
    [9.85, 10.15, 10.65, 11.1],
  ],
  writes: [4.6, 8.2, 11.4],
  expire: [11.3, 11.9],
};
const ORBIT_STEPS = [
  'POST /login: BCrypt check, one live session per user',
  'HR verifies the last onboarding task: promoted to ACTIVE',
  'HR accepts the resignation: NOTICE_PERIOD',
  'Offboarding complete: EXITED, account disabled, sessions expired',
];
const orbitPhase = (t) => (t < 2.6 ? 0 : t < 6.4 ? 1 : t < 9.6 ? 2 : 3);
const orbitService = (phase) =>
  phase <= 1 ? ['OnboardingService', 'verifyTask()'] : ['SeparationService', phase === 2 ? 'acceptSeparation()' : 'completeSeparation()'];
const orbitAudit = (t) => (t < 6.4 ? 'ONBOARDING_COMPLETED' : t < 9.6 ? 'SEPARATION_ACCEPTED' : 'SEPARATION_COMPLETED');
/** Glow levels for every box, timed to when a request reaches it. */
function orbitTimes(t) {
  const expired = t > ORBIT_T.expire[1];
  return {
    chain: Math.max(pulse(t, 0.9, 1.7), ...ORBIT_T.calls.map(([, b]) => pulse(t, b - 0.05, b + 0.55))),
    gate: Math.max(...ORBIT_T.calls.map(([, , c, d]) => pulse(t, c + 0.1, d + 0.15))),
    svc: Math.max(...ORBIT_T.calls.map(([, , , d]) => pulse(t, d - 0.05, d + 1.1))),
    audit: Math.max(...ORBIT_T.writes.map((w) => pulse(t, w + 0.55, w + 1.4))),
    db: Math.max(...ORBIT_T.writes.map((w) => pulse(t, w + 0.45, w + 1.3))),
    sesA: Math.max(0.35, seg(t, 1.9, 2.2)),
    sesGlow: expired ? pulse(t, ORBIT_T.expire[1], ORBIT_T.expire[1] + 1) : pulse(t, 2.0, 2.8),
    expired,
  };
}
/** EmployeeStatus boxes; rect(i) gives [x, y, w, h]. */
function orbitStates(ctx, t, rect, size, wires) {
  const states = ['ONBOARDING', 'ACTIVE', 'NOTICE_PERIOD', 'EXITED'];
  const cur = t < 5.4 ? 0 : t < 8.9 ? 1 : t < 12.2 ? 2 : 3;
  const flash = Math.max(pulse(t, 5.4, 6.2), pulse(t, 8.9, 9.7), pulse(t, 12.2, 13.0));
  states.forEach((s, i) => {
    const [x, y, w, h] = rect(i);
    const on = i === cur;
    const exited = s === 'EXITED' && on;
    node(ctx, x, y, w, h, { glow: on ? 0.5 + flash * 0.5 : 0, tone: exited ? C.red : C.gold });
    text(ctx, wires ? s : `${i + 1}  ${s}`, x + w / 2, y + h / 2, { size, align: 'center', color: on ? (exited ? C.red : C.gold) : C.ink2, weight: on ? 500 : 400 });
    if (wires && i < states.length - 1) {
      const [nx] = rect(i + 1);
      path(ctx, [[x + w, y + h / 2], [nx, y + h / 2]], 1, { color: 'rgba(252, 183, 0, 0.5)' });
    }
  });
}
/** Requests on the wires W (req, toSvc, session?, audit, db, expire). */
function orbitComets(ctx, t, W, r) {
  comet(ctx, W.req, seg(t, ...ORBIT_T.login), { r });
  if (W.session) comet(ctx, W.session, seg(t, ...ORBIT_T.session), { r });
  ORBIT_T.calls.forEach(([a, b, c, d]) => {
    comet(ctx, W.req, seg(t, a, b), { r });
    comet(ctx, W.toSvc, seg(t, c, d), { r });
  });
  ORBIT_T.writes.forEach((w) => {
    comet(ctx, W.audit, seg(t, w, w + 0.7), { r });
    comet(ctx, W.db, seg(t, w, w + 0.6), { r });
  });
  comet(ctx, W.expire, seg(t, ...ORBIT_T.expire), { r, color: C.red });
}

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
  const phase = orbitPhase(t);
  const k = orbitTimes(t);

  // Row A: HR -> SecurityFilterChain -> @PreAuthorize gate -> service
  node(ctx, 14, 44, 58, 48);
  text(ctx, 'HR', 43, 68, { size: 12, align: 'center', weight: 500 });

  node(ctx, 96, 44, 118, 48, { glow: k.chain });
  text(ctx, 'SecurityFilterChain', 155, 61, { size: 9.5, align: 'center', weight: 500 });
  tag(ctx, phase === 0 ? 'BCrypt check' : 'session valid', 155, 78, k.chain, { size: 9, rest: C.ink2 });

  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = k.gate > 0.05 ? C.gold : 'rgba(252, 183, 0, 0.45)';
  ctx.lineWidth = 1 + k.gate * 1.6;
  ctx.beginPath();
  ctx.moveTo(234, 40);
  ctx.lineTo(234, 96);
  ctx.stroke();
  ctx.restore();
  text(ctx, "@PreAuthorize('HR')", 234, 30, { size: 8.5, color: C.gold, align: 'center', alpha: 0.6 + k.gate * 0.4 });

  node(ctx, 254, 44, 172, 48, { glow: k.svc });
  const svc = orbitService(phase);
  faded(ctx, phase === 0 ? 0.45 : 1, () => {
    text(ctx, svc[0], 340, 61, { size: 10, align: 'center', weight: 500 });
    tag(ctx, svc[1], 340, 78, k.svc, { size: 9, rest: C.ink2 });
    text(ctx, '@Transactional', 426, 30, { size: 8.5, color: C.dim, align: 'right' });
  });

  // Row B: SessionRegistry, AuditService, MySQL
  node(ctx, 14, 132, 166, 44, { alpha: k.sesA, glow: k.sesGlow, tone: k.expired ? C.red : C.gold });
  faded(ctx, k.sesA, () => {
    text(ctx, 'SessionRegistry', 26, 147, { size: 9.5, weight: 500 });
    text(ctx, k.expired ? "employee's sessions expired" : 'max 1 live session per user', 26, 163, { size: 8.5, color: k.expired ? C.red : C.ink2 });
  });

  node(ctx, 196, 132, 112, 44, { glow: k.audit });
  text(ctx, 'AuditService', 252, 147, { size: 9.5, align: 'center', weight: 500 });
  tag(ctx, orbitAudit(t), 252, 163, k.audit);

  node(ctx, 322, 132, 104, 44, { glow: k.db });
  text(ctx, 'MySQL 8', 374, 147, { size: 9.5, align: 'center', weight: 500 });
  text(ctx, 'Flyway V1-V7', 374, 163, { size: 8.5, color: C.ink2, align: 'center' });

  // Wires. Every request travels them between boxes; boxes light up as it arrives.
  const W = {
    req: [[72, 68], [96, 68]],
    toSvc: [[214, 68], [254, 68]],
    session: [[155, 92], [155, 112], [89, 112], [89, 132]],
    audit: [[300, 92], [300, 112], [252, 112], [252, 132]],
    db: [[374, 92], [374, 132]],
    expire: [[270, 92], [270, 104], [170, 104], [170, 132]],
  };
  [W.req, W.toSvc, W.session, W.audit, W.db].forEach((p) => path(ctx, p, 1));
  path(ctx, W.expire, seg(t, ...ORBIT_T.expire), { color: 'rgba(255, 107, 90, 0.5)' });

  // Row C: EmployeeStatus state machine
  orbitStates(ctx, t, (i) => [14 + i * 106, 218, 94, 34], 8.5, true);
  text(ctx, 'EmployeeStatus', 14, 206, { size: 9, color: C.dim });

  orbitComets(ctx, t, W, 3.5);
  text(ctx, ORBIT_STEPS[phase], 14, 290, { size: 9.5, color: C.ink2 });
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
/** Status line within the frame: one line if it fits, else two lines of balanced length. */
function statusP(ctx, str, y) {
  ctx.save();
  ctx.font = `400 10px ${MONO}`;
  const max = PW - 28;
  const words = str.split(' ');
  let lines = [str];
  if (ctx.measureText(str).width > max) {
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      const wa = ctx.measureText(a).width;
      const wb = ctx.measureText(b).width;
      if (wa <= max && wb <= max && (!best || Math.max(wa, wb) < best[0])) best = [Math.max(wa, wb), a, b];
    }
    lines = best ? [best[1], best[2]] : [str];
  }
  ctx.restore();
  lines.forEach((l, i) => text(ctx, l, 14, y + i * 15, { size: 10, color: C.ink2 }));
}

const HIREIQ_P_LOOP = 9.6;
function drawHireIQPortrait(ctx, time) {
  const t = time % HIREIQ_P_LOOP;
  const fade = 1 - seg(t, 9.0, 9.6);
  backdropP(ctx, 400);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.5), fade);
  text(ctx, 'POST /api/analysis/match', 14, 18, { size: 11, color: C.gold, weight: 500 });
  [['resume', 14, 'resumeText', 0.8, 1.9], ['job description', 166, 'jobDescription', 1.0, 2.1]].forEach(([label, x, field, a0, a1], k) => {
    const a = seg(t, 0.1 + k * 0.2, 0.6 + k * 0.2);
    node(ctx, x, 34, 140, 50, { alpha: a });
    faded(ctx, a, () => {
      text(ctx, label, x + 10, 50, { size: 10.5 });
      tag(ctx, field, x + 10, 69, live(t, a0, a1), { size: 9, align: 'left' });
    });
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
  faded(ctx, seg(t, 2.8, 3.1), () => tag(ctx, 'AiService.chat()', 172, 176, live(t, 2.9, 3.7), { size: 9.5, align: 'left' }));
  const aiGlow = pulse(t, 3.6, 5.2);
  node(ctx, 90, 192, 140, 48, { glow: aiGlow });
  text(ctx, 'NVIDIA', 160, 208, { size: 16, font: SERIF, align: 'center' });
  text(ctx, 'Nemotron', 160, 228, { size: 9.5, color: C.ink2, align: 'center' });
  const back = [[160, 240], [160, 262]];
  path(ctx, back, seg(t, 5.0, 5.3));
  faded(ctx, seg(t, 5.0, 5.3), () => tag(ctx, 'JSON', 172, 251, live(t, 5.0, 5.8), { size: 9, align: 'left' }));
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
  comet(ctx, inA, seg(t, 0.8, 1.9), { r: 4.5 });
  comet(ctx, inB, seg(t, 1.0, 2.1), { r: 4.5 });
  comet(ctx, toAi, seg(t, 2.9, 3.7), { r: 4.5 });
  comet(ctx, back, seg(t, 5.0, 5.8), { r: 4.5 });
  statusP(ctx, t < 2.8 ? 'Resume and job description go in' : t < 5.0 ? 'AnalysisService prompts NVIDIA Nemotron' : 'Structured JSON comes back as a MatchResponse', 376);
  ctx.restore();
}

function drawCicdPortrait(ctx, time) {
  const t = time % CICD_LOOP;
  const k = cicdTimes(t);
  backdropP(ctx, 400);
  ctx.save();
  ctx.globalAlpha = Math.min(seg(t, 0, 0.5), 1 - seg(t, 9.8, 10.4));
  text(ctx, 'GitHub Actions', 14, 18, { size: 11, color: C.gold, weight: 500 });
  text(ctx, 'deploy.yaml', 306, 18, { size: 9, color: C.dim, align: 'right' });

  const toBuild = [[160, 72], [160, 92]];
  const toDeploy = [[160, 156], [160, 176]];
  const ssh = [[160, 222], [160, 248]];
  [toBuild, toDeploy, ssh].forEach((w) => path(ctx, w, 1));

  node(ctx, 14, 34, 292, 38, { glow: k.push });
  text(ctx, 'git push', 26, 53, { size: 10.5, weight: 500 });
  text(ctx, 'main', 294, 53, { size: 10, color: C.gold, align: 'right' });

  node(ctx, 14, 92, 292, 64, { glow: k.build });
  text(ctx, 'Build', 26, 110, { size: 16, font: SERIF });
  ['Checkout', 'JDK 21', 'Maven build'].forEach((s, i) => cicdStep(ctx, s, [26, 118, 196][i], 137, k.steps[i], 10));

  node(ctx, 14, 176, 292, 46, { glow: k.deploy });
  text(ctx, 'Deploy', 26, 199, { size: 16, font: SERIF });
  cicdStep(ctx, 'SSH key from secrets', 150, 199, k.key, 10);

  tag(ctx, 'SSH', 172, 235, live(t, 5.3, 6.0), { size: 9.5, align: 'left' });

  node(ctx, 14, 248, 292, 84, { glow: k.typed[0] > 0 ? (1 - k.app) * 0.6 : 0 });
  text(ctx, 'AWS EC2', 26, 266, { size: 10.5, color: C.gold, weight: 500 });
  tag(ctx, k.app > 0 ? 'app running on 8080' : 'app on 8080', 294, 266, k.app, { size: 9.5, align: 'right' });
  CICD_CMDS.forEach((cmd, i) => text(ctx, cmd.slice(0, Math.round(cmd.length * k.typed[i])), 26, 291 + i * 20, { size: 10.5, color: C.ink2 }));

  comet(ctx, toBuild, k.toBuild, { r: 4.5 });
  comet(ctx, toDeploy, k.toDeploy, { r: 4.5 });
  comet(ctx, ssh, k.ssh, { r: 4.5 });
  statusP(ctx, cicdStatus(t), 356);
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
  const phase = orbitPhase(t);
  const k = orbitTimes(t);

  node(ctx, 14, 36, 70, 44);
  text(ctx, 'HR', 49, 58, { size: 11, align: 'center', weight: 500 });
  node(ctx, 100, 36, 206, 44, { glow: k.chain });
  text(ctx, 'SecurityFilterChain', 203, 52, { size: 10, align: 'center', weight: 500 });
  tag(ctx, phase === 0 ? 'BCrypt check' : 'session valid', 203, 68, k.chain, { size: 9, rest: C.ink2 });

  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = k.gate > 0.05 ? C.gold : 'rgba(252, 183, 0, 0.45)';
  ctx.lineWidth = 1 + k.gate * 1.6;
  ctx.beginPath();
  ctx.moveTo(14, 104);
  ctx.lineTo(306, 104);
  ctx.stroke();
  ctx.restore();
  text(ctx, "@PreAuthorize('HR')", 306, 94, { size: 9, color: C.gold, align: 'right', alpha: 0.6 + k.gate * 0.4 });

  node(ctx, 14, 120, 292, 48, { glow: k.svc });
  const svc = orbitService(phase);
  faded(ctx, phase === 0 ? 0.45 : 1, () => {
    text(ctx, svc[0], 160, 137, { size: 11, align: 'center', weight: 500 });
    tag(ctx, `${svc[1]} @Transactional`, 160, 155, k.svc, { size: 9, rest: C.ink2 });
  });

  node(ctx, 14, 192, 136, 46, { glow: k.audit });
  text(ctx, 'AuditService', 82, 208, { size: 10, align: 'center', weight: 500 });
  tag(ctx, orbitAudit(t), 82, 226, k.audit);
  node(ctx, 170, 192, 136, 46, { glow: k.db });
  text(ctx, 'MySQL 8', 238, 208, { size: 10, align: 'center', weight: 500 });
  text(ctx, 'Flyway V1-V7', 238, 226, { size: 9, color: C.ink2, align: 'center' });

  node(ctx, 14, 262, 292, 40, { alpha: k.sesA, glow: k.sesGlow, tone: k.expired ? C.red : C.gold });
  faded(ctx, k.sesA, () => {
    text(ctx, 'SessionRegistry', 26, 276, { size: 10, weight: 500 });
    text(ctx, k.expired ? "employee's sessions expired" : 'max 1 live session per user', 26, 292, { size: 9, color: k.expired ? C.red : C.ink2 });
  });

  const W = {
    req: [[84, 58], [100, 58]],
    toSvc: [[160, 80], [160, 120]],
    audit: [[82, 168], [82, 192]],
    db: [[238, 168], [238, 192]],
    expire: [[160, 168], [160, 262]],
  };
  [W.req, W.toSvc, W.audit, W.db].forEach((p) => path(ctx, p, 1));
  path(ctx, W.expire, seg(t, ...ORBIT_T.expire), { color: 'rgba(255, 107, 90, 0.5)' });

  text(ctx, 'EmployeeStatus', 14, 320, { size: 9, color: C.dim });
  orbitStates(ctx, t, (i) => [14 + (i % 2) * 152, 332 + Math.floor(i / 2) * 38, 140, 30], 9.5, false);

  orbitComets(ctx, t, W, 4.5);
  statusP(ctx, ORBIT_STEPS[phase], 414);
  ctx.restore();
}

/** Orbit's loop has its own 440 x 320 space (the others are 400 x 300). */
const ORBIT_PREVIEW = {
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
  orbit: ORBIT_PREVIEW,
  'cicd-pipeline': { draw: drawCicd, loop: CICD_LOOP, still: 8.6, portrait: { draw: drawCicdPortrait, still: 8.6, w: PW, h: 400 }, label: 'CI/CD pipeline: a push to main runs the build job, then the deploy job connects to an EC2 server over SSH, where git pull and docker compose up rebuild and restart the app' },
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
