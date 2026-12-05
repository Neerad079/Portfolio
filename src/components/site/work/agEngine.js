/* eslint-disable */
// Antigravity's "Globe x InfiniteMenu" section engine, ported into the portfolio.
// Sections 2 to 4 (geometry, quaternion physics, canvas renderer, tether) and the pointer
// handlers are the original code, unchanged except for site fonts on the canvas labels and
// three featured projects instead of four. Replaced: project data (from portfolioData.js),
// the simulators (our canvas previews), wheel capture (the page scroll drives it instead),
// and listener/timer cleanup so React can mount and unmount it.

export function mountAgWork(opts) {
  const FEATURED = opts.featured;
  const SECONDARY_REPOS = opts.repos;
  const TOTAL = String(FEATURED.length).padStart(2, '0');
  const ac = new AbortController();
  const signal = ac.signal;
  let rafId = 0;
  let fetchTimer = 0;
  let visible = true;
  let previewRaf = 0;

    // =========================================================================
    // 2. UNIT QUATERNION & ICOSAHEDRON GEOMETRY (React Bits InfiniteMenu math)
    // =========================================================================
    const vNorm = ([x, y, z]) => {
      const l = Math.hypot(x, y, z) || 1;
      return [x / l, y / l, z / l];
    };
    const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const vCross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];

    const qNorm = ([x, y, z, w]) => {
      const l = Math.hypot(x, y, z, w) || 1;
      return [x / l, y / l, z / l, w / l];
    };
    const qMul = (a, b) => [
      a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
    ];
    const qAxisAngle = (axis, angle) => {
      const [ax, ay, az] = vNorm(axis);
      const h = angle * 0.5;
      const s = Math.sin(h);
      return [ax * s, ay * s, az * s, Math.cos(h)];
    };
    const qFromTo = (from, to) => {
      const f = vNorm(from), t = vNorm(to);
      const d = vDot(f, t);
      if (d > 0.99999) return [0, 0, 0, 1];
      if (d < -0.99999) {
        const ortho = Math.abs(f[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
        return qAxisAngle(vCross(f, ortho), Math.PI);
      }
      const c = vCross(f, t);
      return qNorm([c[0], c[1], c[2], 1 + d]);
    };
    const qSlerp = (a, b, t) => {
      let [ax, ay, az, aw] = a;
      let [bx, by, bz, bw] = b;
      let dot = ax * bx + ay * by + az * bz + aw * bw;
      if (dot < 0) { dot = -dot; bx = -bx; by = -by; bz = -bz; bw = -bw; }
      if (dot > 0.9995) {
        return qNorm([ax + t * (bx - ax), ay + t * (by - ay), az + t * (bz - az), aw + t * (bw - aw)]);
      }
      const th0 = Math.acos(Math.min(1, Math.max(-1, dot)));
      const th = th0 * t;
      const sin0 = Math.sin(th0) || 1e-6;
      const s0 = Math.cos(th) - dot * Math.sin(th) / sin0;
      const s1 = Math.sin(th) / sin0;
      return qNorm([s0 * ax + s1 * bx, s0 * ay + s1 * by, s0 * az + s1 * bz, s0 * aw + s1 * bw]);
    };
    const qToMat3 = ([x, y, z, w]) => [
      1 - 2 * (y * y + z * z), 2 * (x * y - z * w),     2 * (x * z + y * w),
      2 * (x * y + z * w),     1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
      2 * (x * z - y * w),     2 * (y * z + x * w),     1 - 2 * (x * x + y * y)
    ];

    // Regular icosahedron (12 uniformly spaced vertices + 30 geodesic edges)
    const PHI = (1 + Math.sqrt(5)) / 2;
    const RAW_ICO = [
      [-1,  PHI, 0], [ 1,  PHI, 0], [-1, -PHI, 0], [ 1, -PHI, 0],
      [ 0, -1,  PHI], [ 0,  1,  PHI], [ 0, -1, -PHI], [ 0,  1, -PHI],
      [ PHI, 0, -1], [ PHI, 0,  1], [-PHI, 0, -1], [-PHI, 0,  1]
    ].map(vNorm);

    const ICO_EDGES = [];
    for (let i = 0; i < RAW_ICO.length; i++) {
      for (let j = i + 1; j < RAW_ICO.length; j++) {
        const d = Math.hypot(
          RAW_ICO[i][0] - RAW_ICO[j][0],
          RAW_ICO[i][1] - RAW_ICO[j][1],
          RAW_ICO[i][2] - RAW_ICO[j][2]
        );
        if (d < 1.15) ICO_EDGES.push([i, j]);
      }
    }

    // Place 4 featured builds on well-separated vertices (dramatic 3D swings on scroll!)
    const FEATURED_VERTEX_MAP = [5, 9, 2];
    const SECONDARY_VERTICES = [0, 1, 3, 4, 6, 8, 10, 11];

    const SPHERE_NODES = [];
    FEATURED_VERTEX_MAP.forEach((vIdx, fIdx) => {
      SPHERE_NODES.push({
        type: 'featured',
        fIdx,
        vIdx,
        dir: RAW_ICO[vIdx],
        data: FEATURED[fIdx]
      });
    });
    SECONDARY_VERTICES.forEach((vIdx, rIdx) => {
      SPHERE_NODES.push({
        type: 'repo',
        rIdx,
        vIdx,
        dir: RAW_ICO[vIdx],
        data: SECONDARY_REPOS[rIdx]
      });
    });

    // Fibonacci particle globe matching src/three/shapes.js (r=2.6 + 5% satellites, 6% gold)
    const PARTICLE_COUNT = 1350;
    const PARTICLES = new Float32Array(PARTICLE_COUNT * 5); // x, y, z, seed, isGold
    const GOLDEN_ANGLE = Math.PI * (1 + Math.sqrt(5));
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const k = i + 0.5;
      const phi = Math.acos(1 - (2 * k) / PARTICLE_COUNT);
      const th = GOLDEN_ANGLE * k;
      const isSat = Math.random() < 0.055;
      const r = 1.0 + (isSat ? Math.random() * 0.42 : (Math.random() - 0.5) * 0.025);
      PARTICLES[i * 5 + 0] = r * Math.sin(phi) * Math.cos(th);
      PARTICLES[i * 5 + 1] = r * Math.cos(phi);
      PARTICLES[i * 5 + 2] = r * Math.sin(phi) * Math.sin(th);
      PARTICLES[i * 5 + 3] = Math.random();
      PARTICLES[i * 5 + 4] = Math.random() < 0.085 ? 1 : 0;
    }

    // Target quaternion that brings a given unit direction cleanly toward camera (+Z, slightly angled in split mode)
    const frontGoalFor = (dir, layoutMode) => {
      const target = layoutMode === 'split' ? vNorm([-0.14, 0.03, 0.99]) : [0, 0.02, 1];
      return qFromTo(dir, target);
    };

    // =========================================================================
    // 3. APP STATE
    // =========================================================================
    const state = {
      layout: 'split',      // 'split' | 'centered'
      showRepos: true,
      autoTour: false,
      activeIdx: 0,         // featured project index 0..3
      hoverRepo: null,
      fetching: false,
      scrollVal: 0,         // 0..300
      // Live simulator sub-states
      hireiqPreset: 0,
      hireiqJson: false,
      hireiqStep: 0,
      spScenario: 'admin',  // 'admin' | 'student' | 'expired'
      spStep: 0,
      fcFail: false,        // false = commit, true = rollback
      fcStep: 0,
      orbitState: 0,        // 0 ONBOARDING, 1 ACTIVE, 2 NOTICE, 3 EXITED
      orbitSessions: 2,
      orbitLog: 'Flyway V7 validated · Employee #1042 created'
    };

    // Quaternion physics state
    const phys = {
      q: frontGoalFor(SPHERE_NODES[0].dir, 'split'),
      qTarget: frontGoalFor(SPHERE_NODES[0].dir, 'split'),
      snapping: true,
      dragging: false,
      lastX: 0,
      lastY: 0,
      velX: 0,
      velY: 0,
      angSpeed: 0,
      camZoom: 0,          // 0 = close locked, 1 = zoomed out while spinning
      tetherAlpha: 1,
      pulseT: 0,
      projectedActive: { x: 0, y: 0, r: 44 },
      projectedNodes: [],
      idlePhase: 0,
      wheelCooldown: 0
    };

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    // =========================================================================
    // 4. GLOBE CANVAS RENDERER (Fibonacci Particles + Geodesic InfiniteMenu)
    // =========================================================================
    const canvas = document.getElementById('globe-canvas');
    const ctx = canvas.getContext('2d');
    const shell = document.getElementById('stage-shell');
    let cw = 1, ch = 1, dpr = 1;

    function resizeCanvas() {
      const rect = shell.getBoundingClientRect();
      cw = Math.max(1, rect.width);
      ch = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(shell);
    resizeCanvas();

    function drawNodeGlyph(c, glyph, x, y, r, color, alpha) {
      c.save();
      c.translate(x, y);
      c.strokeStyle = color;
      c.fillStyle = color;
      c.globalAlpha = alpha;
      c.lineWidth = Math.max(1, r * 0.045);
      const s = r * 0.42;
      if (glyph === 'layers') {
        for (let k = -1; k <= 1; k++) {
          const yy = k * s * 0.42;
          c.beginPath();
          c.moveTo(0, yy - s * 0.36);
          c.lineTo(s * 0.78, yy);
          c.lineTo(0, yy + s * 0.36);
          c.lineTo(-s * 0.78, yy);
          c.closePath();
          c.stroke();
        }
        c.beginPath();
        c.arc(0, -s * 0.42, Math.max(1.8, r * 0.065), 0, Math.PI * 2);
        c.fill();
      } else if (glyph === 'gate') {
        c.strokeRect(-s * 0.62, -s * 0.48, s * 0.28, s * 0.96);
        c.strokeRect(s * 0.34, -s * 0.48, s * 0.28, s * 0.96);
        c.strokeRect(-s * 0.68, -s * 0.56, s * 1.36, s * 0.26);
        c.beginPath();
        c.arc(0, s * 0.14, s * 0.17, 0, Math.PI * 2);
        c.fill();
      } else if (glyph === 'sheets') {
        for (let k = 1; k >= -1; k--) {
          c.strokeRect(-s * 0.55 + k * 3, -s * 0.45 + k * 3, s * 1.05, s * 0.78);
        }
        c.fillRect(-s * 0.36, -s * 0.22, s * 0.2, s * 0.2);
      } else {
        c.beginPath();
        c.arc(0, 0, s * 0.62, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.arc(0, 0, s * 0.18, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(s * 0.62, 0, s * 0.12, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    function updateTether() {
      const svgGlow = document.getElementById('tether-glow');
      const svgLine = document.getElementById('tether-line');
      const svgPulse = document.getElementById('tether-pulse');
      const svgLeft = document.getElementById('tether-anchor-left');

      const isWide = cw >= 1024;
      if (phys.tetherAlpha < 0.04) {
        svgGlow.setAttribute('opacity', '0');
        svgLine.setAttribute('opacity', '0');
        svgPulse.setAttribute('opacity', '0');
        svgLeft.setAttribute('opacity', '0');
        return;
      }

      const panel = document.getElementById('active-panel');
      const pr = panel.getBoundingClientRect();
      const sr = shell.getBoundingClientRect();
      let ax, ay, bx, by, c1x, c1y, c2x, c2y;
      if (state.layout === 'split' && isWide) {
        ax = pr.right - sr.left;
        ay = pr.top - sr.top + pr.height * 0.42;
        bx = phys.projectedActive.x - phys.projectedActive.r * 0.85;
        by = phys.projectedActive.y;
        const midX = (ax + bx) * 0.5;
        c1x = midX + 26; c1y = by;
        c2x = midX - 26; c2y = ay;
      } else {
        // Vertical extraction beam when globe sits above the live simulator (side-pane, mobile, or Centered mode)
        ax = pr.left - sr.left + pr.width * 0.5;
        ay = pr.top - sr.top;
        bx = phys.projectedActive.x;
        by = phys.projectedActive.y + phys.projectedActive.r * 0.88;
        const midY = (ay + by) * 0.5;
        c1x = bx; c1y = midY;
        c2x = ax; c2y = midY;
      }

      const d = `M ${bx.toFixed(1)} ${by.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ax.toFixed(1)} ${ay.toFixed(1)}`;
      svgGlow.setAttribute('d', d);
      svgLine.setAttribute('d', d);
      svgGlow.setAttribute('opacity', (phys.tetherAlpha * 0.72).toFixed(2));
      svgLine.setAttribute('opacity', (phys.tetherAlpha * 0.92).toFixed(2));
      svgLeft.setAttribute('cx', ax.toFixed(1));
      svgLeft.setAttribute('cy', ay.toFixed(1));
      svgLeft.setAttribute('opacity', phys.tetherAlpha.toFixed(2));

      // Moving energy packet along cubic bezier from globe (b) -> panel (a)
      const t = phys.pulseT;
      const mt = 1 - t;
      const px = mt*mt*mt*bx + 3*mt*mt*t*c1x + 3*mt*t*t*c2x + t*t*t*ax;
      const py = mt*mt*mt*by + 3*mt*mt*t*c1y + 3*mt*t*t*c2y + t*t*t*ay;
      svgPulse.setAttribute('cx', px.toFixed(1));
      svgPulse.setAttribute('cy', py.toFixed(1));
      svgPulse.setAttribute('opacity', (phys.tetherAlpha * Math.sin(t * Math.PI)).toFixed(2));
    }

    function selectFeatured(idx, animate = true, source = 'ui') {
      const clamped = ((idx % FEATURED.length) + FEATURED.length) % FEATURED.length;
      const changed = clamped !== state.activeIdx;
      state.activeIdx = clamped;
      state.hoverRepo = null;
      document.getElementById('repo-toast').classList.add('hidden');

      const node = SPHERE_NODES.find(n => n.type === 'featured' && n.fIdx === clamped);
      phys.qTarget = frontGoalFor(node.dir, state.layout);
      phys.snapping = true;
      phys.velX = 0;
      phys.velY = 0;
      if (animate) {
        phys.camZoom = Math.max(phys.camZoom, 0.72);
        phys.angSpeed = Math.max(phys.angSpeed, 0.08);
      }

      // Sync scroll scrubber
      state.scrollVal = clamped * 100;
      if (source !== 'scroll') opts.onSelect?.(clamped);
      document.getElementById('scroll-scrub').value = state.scrollVal;
      document.getElementById('scroll-pct').textContent = `${Math.round((state.scrollVal / 200) * 100)}%`;

      // Update HUD
      const proj = FEATURED[clamped];
      document.getElementById('hud-coords').textContent = `LOCK // ${proj.coords}`;
      document.getElementById('hud-status').textContent = `FETCHING NODE · ${proj.num} / ${TOTAL}`;
      updateRailButtons();

      if (changed || !document.getElementById('active-panel').innerHTML) {
        state.fetching = true;
        document.getElementById('active-panel').setAttribute('data-fetching', 'true');
        clearTimeout(fetchTimer);
        fetchTimer = setTimeout(() => {
          renderActivePanel();
          state.fetching = false;
          document.getElementById('active-panel').setAttribute('data-fetching', 'false');
          document.getElementById('hud-status').textContent = `FETCHED FROM GLOBE · ${proj.num} / ${TOTAL}`;
          restartProjectSim();
        }, animate && !reducedMotion ? 190 : 0);
      }
    }

    function snapNearestNode() {
      const m = qToMat3(phys.q);
      let bestFeat = 0, bestFeatZ = -9;
      let bestAny = null, bestAnyZ = -9;
      SPHERE_NODES.forEach(n => {
        const [x, y, z] = n.dir;
        const rz = m[6] * x + m[7] * y + m[8] * z;
        if (rz > bestAnyZ && (n.type === 'featured' || state.showRepos)) {
          bestAnyZ = rz;
          bestAny = n;
        }
        if (n.type === 'featured' && rz > bestFeatZ) {
          bestFeatZ = rz;
          bestFeat = n.fIdx;
        }
      });

      if (bestAny && bestAny.type === 'repo' && bestAnyZ > 0.88) {
        state.hoverRepo = bestAny.data;
        const toast = document.getElementById('repo-toast');
        document.getElementById('rt-label').textContent = bestAny.data.label;
        document.getElementById('rt-lang').textContent = bestAny.data.lang;
        document.getElementById('rt-link').href = bestAny.data.url;
        toast.classList.remove('hidden');
        phys.qTarget = frontGoalFor(bestAny.dir, state.layout);
        phys.snapping = true;
        return;
      }

      selectFeatured(bestFeat, true);
    }

    let lastNow = performance.now();
    function tick(now) {
      rafId = requestAnimationFrame(tick);
      if (!visible) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      phys.idlePhase += dt;
      phys.pulseT = (phys.pulseT + dt * 0.72) % 1;

      // Update quaternion physics
      if (!phys.dragging) {
        if (phys.snapping) {
          const factor = 1 - Math.exp(-dt * 6.8);
          const prev = phys.q;
          phys.q = qSlerp(phys.q, phys.qTarget, factor);
          const qDot = Math.min(1, Math.abs(prev[0]*phys.q[0] + prev[1]*phys.q[1] + prev[2]*phys.q[2] + prev[3]*phys.q[3]));
          const diff = Math.max(0, 1 - qDot);
          phys.angSpeed += (Math.sqrt(diff * 80) - phys.angSpeed) * Math.min(1, dt * 10);
        } else {
          // Inertia glide after fling
          const speed = Math.hypot(phys.velX, phys.velY);
          if (speed > 0.0012) {
            const qdx = qAxisAngle([0, 1, 0], phys.velX);
            const qdy = qAxisAngle([1, 0, 0], phys.velY);
            phys.q = qNorm(qMul(qMul(qdx, qdy), phys.q));
            const damp = Math.exp(-dt * 4.2);
            phys.velX *= damp;
            phys.velY *= damp;
            phys.angSpeed = speed * 2.2;
          } else {
            snapNearestNode();
          }
        }
      }

      // Dynamic camera pull-back during spin (React Bits InfiniteMenu signature!)
      const targetZoom = Math.min(1, phys.angSpeed * 7.5 + (phys.dragging ? 0.35 : 0));
      phys.camZoom += (targetZoom - phys.camZoom) * Math.min(1, dt * 7);

      const targetTether = (!phys.dragging && phys.angSpeed < 0.025 && !state.hoverRepo) ? 1 : 0;
      phys.tetherAlpha += (targetTether - phys.tetherAlpha) * Math.min(1, dt * 8);

      // Subtle living micro-sway when idle
      const swayX = reducedMotion ? 0 : Math.sin(phys.idlePhase * 0.55) * 0.022;
      const swayY = reducedMotion ? 0 : Math.cos(phys.idlePhase * 0.42) * 0.018;
      const qRender = qNorm(qMul(qAxisAngle([0, 1, 0], swayX), qMul(qAxisAngle([1, 0, 0], swayY), phys.q)));
      const mat = qToMat3(qRender);

      // Clear + anchor globe dead-center inside #globe-overlay at every screen width!
      ctx.clearRect(0, 0, cw, ch);
      const ovEl = document.getElementById('globe-overlay');
      const ovR = ovEl.getBoundingClientRect();
      const shR = shell.getBoundingClientRect();
      const hasOv = ovR.width > 40 && ovR.height > 40;
      const isWide = cw >= 1024;
      const cx = hasOv
        ? (ovR.left - shR.left + ovR.width * 0.5)
        : (state.layout === 'centered' ? cw * 0.5 : (isWide ? cw * 0.745 : cw * 0.5));
      const cy = hasOv
        ? (ovR.top - shR.top + ovR.height * 0.52)
        : (state.layout === 'centered' ? ch * 0.34 : (isWide ? ch * 0.52 : 240));

      const baseR = hasOv
        ? Math.max(88, Math.min(ovR.width * 0.37, ovR.height * 0.41, 215))
        : Math.max(95, Math.min(cw * 0.22, ch * 0.32, 200));
      const radius = baseR * (1 - phys.camZoom * 0.14);
      const fov = radius * 3.2;
      const camZ = radius * (3.1 + phys.camZoom * 0.55);

      // Soft warm radial aura behind sphere
      const aura = ctx.createRadialGradient(cx, cy, radius * 0.08, cx, cy, radius * 1.55);
      aura.addColorStop(0, 'rgba(252, 183, 0, 0.12)');
      aura.addColorStop(0.5, 'rgba(239, 237, 232, 0.035)');
      aura.addColorStop(1, 'rgba(8, 8, 10, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.55, 0, Math.PI * 2);
      ctx.fill();

      // Subtle latitude/equator orbit ring
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 237, 232, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.07, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Project geodesic icosahedron edges (very faint structural constellation)
      const projV = RAW_ICO.map(([vx, vy, vz]) => {
        const rx = mat[0]*vx + mat[1]*vy + mat[2]*vz;
        const ry = mat[3]*vx + mat[4]*vy + mat[5]*vz;
        const rz = mat[6]*vx + mat[7]*vy + mat[8]*vz;
        const s = fov / (camZ - rz * radius);
        return { sx: cx + rx * radius * s, sy: cy - ry * radius * s, rz, s };
      });

      ctx.lineWidth = 0.85;
      for (let i = 0; i < ICO_EDGES.length; i++) {
        const a = projV[ICO_EDGES[i][0]];
        const b = projV[ICO_EDGES[i][1]];
        const depth = (a.rz + b.rz) * 0.5;
        const alpha = Math.max(0.03, (depth + 1) * 0.11);
        ctx.strokeStyle = `rgba(252, 183, 0, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }

      // Draw BACK-hemisphere nodes first, then particles, then FRONT-hemisphere nodes
      const nodeList = [];
      for (let i = 0; i < SPHERE_NODES.length; i++) {
        const n = SPHERE_NODES[i];
        if (n.type === 'repo' && !state.showRepos) continue;
        const p = projV[n.vIdx];
        nodeList.push({ node: n, ...p });
      }
      nodeList.sort((a, b) => a.rz - b.rz);
      phys.projectedNodes = nodeList;

      const drawDisc = (item) => {
        const { node, sx, sy, rz, s } = item;
        const isFeat = node.type === 'featured';
        const isLocked = isFeat && node.fIdx === state.activeIdx && !state.hoverRepo;
        const isHoverRepo = !isFeat && state.hoverRepo && state.hoverRepo.id === node.data.id;
        const depth01 = Math.max(0, Math.min(1, (rz + 1) * 0.5));
        const baseSize = isFeat
          ? (state.layout === 'centered' ? 37 : 31)
          : (state.layout === 'centered' ? 19 : 16);
        const r = baseSize * (0.48 + depth01 * 0.62) * (isLocked ? 1.18 : 1) * Math.min(1.15, s * 0.88);
        const alpha = isFeat ? (0.14 + Math.pow(depth01, 1.55) * 0.86) : (0.07 + Math.pow(depth01, 1.8) * 0.68);

        // Motion stretch (InfiniteMenu velocity-linked stretch!)
        const stretch = 1 + Math.min(0.28, phys.angSpeed * 2.2) * depth01;

        ctx.save();
        ctx.translate(sx, sy);
        if (stretch > 1.015) {
          const ang = Math.atan2(phys.velY || 0.001, phys.velX || 0.01);
          ctx.rotate(ang);
          ctx.scale(stretch, 1 / Math.sqrt(stretch));
          ctx.rotate(-ang);
        }

        // Glow halo on locked featured node
        if (isLocked && depth01 > 0.6) {
          const hg = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2.1);
          hg.addColorStop(0, 'rgba(252, 183, 0, 0.34)');
          hg.addColorStop(0.55, 'rgba(252, 183, 0, 0.08)');
          hg.addColorStop(1, 'rgba(252, 183, 0, 0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
          ctx.fill();

          // Rotating golden lock reticle brackets
          ctx.save();
          ctx.rotate(phys.idlePhase * 0.45);
          ctx.strokeStyle = `rgba(252, 183, 0, ${(0.72 * phys.tetherAlpha).toFixed(2)})`;
          ctx.lineWidth = 1.4;
          for (let q = 0; q < 4; q++) {
            const a0 = q * (Math.PI / 2) + 0.25;
            ctx.beginPath();
            ctx.arc(0, 0, r + 9, a0, a0 + 0.55);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Circular dark glass InfiniteMenu tile
        ctx.globalAlpha = alpha;
        ctx.fillStyle = isLocked ? '#17150f' : (isFeat ? '#111114' : '#0c0c0f');
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.lineWidth = isLocked || isHoverRepo ? 2 : (isFeat ? 1.2 : 0.9);
        ctx.strokeStyle = isLocked || isHoverRepo
          ? '#fcb700'
          : (isFeat ? 'rgba(252, 183, 0, 0.55)' : 'rgba(239, 237, 232, 0.24)');
        ctx.stroke();

        if (isFeat) {
          drawNodeGlyph(ctx, node.data.glyph, 0, -r * 0.12, r * 0.9, isLocked ? '#fcb700' : '#efede8', isLocked ? 0.96 : 0.72);
          if (r > 18) {
            ctx.font = `600 ${Math.max(10, Math.round(r * 0.25))}px "JetBrains Mono", ui-monospace, monospace`;
            ctx.fillStyle = isLocked ? '#fcb700' : '#a6a49e';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(node.data.num, 0, r * 0.56);
          }
          // Crisp floating pill label beside front featured tiles
          if (depth01 > 0.62 && state.layout === 'split') {
            ctx.globalAlpha = Math.min(1, (depth01 - 0.62) * 3.1);
            ctx.font = `500 12px "JetBrains Mono", ui-monospace, monospace`;
            ctx.fillStyle = isLocked ? '#fcb700' : '#efede8';
            ctx.textAlign = 'center';
            ctx.fillText(node.data.short.toUpperCase(), 0, r + (isLocked ? 24 : 16));
          }
        } else if (r > 13 && depth01 > 0.55) {
          ctx.font = `500 10px "JetBrains Mono", ui-monospace, monospace`;
          ctx.fillStyle = isHoverRepo ? '#fcb700' : '#a6a49e';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(node.data.tag, 0, 0);
        }

        ctx.restore();

        if (isLocked) {
          phys.projectedActive = { x: sx, y: sy, r: r + 8 };
        }
      };

      // Back nodes
      for (const item of nodeList) {
        if (item.rz < 0) drawDisc(item);
      }

      // Fibonacci particles (matches Neerad's shapes.js particle mist!)
      const streak = Math.min(14, phys.angSpeed * 120);
      const tShimmer = phys.idlePhase * 0.9;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const bi = i * 5;
        const px = PARTICLES[bi];
        const py = PARTICLES[bi + 1];
        const pz = PARTICLES[bi + 2];
        const seed = PARTICLES[bi + 3];
        const isGold = PARTICLES[bi + 4] > 0.5;

        const rx = mat[0]*px + mat[1]*py + mat[2]*pz;
        const ry = mat[3]*px + mat[4]*py + mat[5]*pz;
        const rz = mat[6]*px + mat[7]*py + mat[8]*pz;

        const s = fov / (camZ - rz * radius);
        const sx = cx + rx * radius * s;
        const sy = cy - ry * radius * s;
        const depth = (rz + 1.2) * 0.5;
        const alpha = Math.max(0.08, Math.min(0.95, depth * (0.45 + seed * 0.55) * (0.85 + 0.15 * Math.sin(tShimmer + seed * 30))));
        const sz = Math.max(1.1, (0.95 + seed * 1.55) * s * 0.85);

        if (isGold) {
          ctx.fillStyle = `rgba(252, 183, 0, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(236, 233, 227, ${(alpha * 0.86).toFixed(3)})`;
        }

        if (streak > 1.4 && rz > 0) {
          ctx.fillRect(sx - streak * 0.5, sy, sz + streak * depth, sz);
        } else {
          ctx.fillRect(sx, sy, sz, sz);
        }
      }

      // Front nodes
      for (const item of nodeList) {
        if (item.rz >= 0) drawDisc(item);
      }

      // Update centered mode floating InfiniteMenu title opacity on spin
      if (state.layout === 'centered') {
        const ct = document.getElementById('centered-title');
        const vis = !phys.dragging && phys.angSpeed < 0.045;
        ct.style.opacity = vis ? '1' : '0.12';
        ct.style.transform = vis ? 'scale(1)' : 'scale(0.94)';
      }

      updateTether();
    }
    rafId = requestAnimationFrame(tick);

    // =========================================================================
    // 5. "HOW IT WORKS" PREVIEWS (canvas loops from src/three/projectPreviews.js)
    // =========================================================================
    let simRo = null;
    function clearSim() {
      cancelAnimationFrame(previewRaf);
      previewRaf = 0;
      simRo?.disconnect();
      simRo = null;
    }
    function restartProjectSim() {
      clearSim();
      const canvasEl = document.getElementById('sim-canvas');
      const sim = opts.previews[FEATURED[state.activeIdx].id];
      if (!canvasEl || !sim) return;
      const c = canvasEl.getContext('2d');
      // Wide layout when the panel has room, compact 4:3 layout on narrow screens.
      let layout = sim;
      const fit = () => {
        const wide = Boolean(sim.wide) && canvasEl.parentElement.clientWidth >= 520;
        layout = wide ? { draw: sim.wide.draw, still: sim.wide.still, w: 640, h: 280 } : { draw: sim.draw, still: sim.still, w: 400, h: 300 };
        canvasEl.style.aspectRatio = `${layout.w} / ${layout.h}`;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvasEl.width = Math.round(canvasEl.clientWidth * ratio);
        canvasEl.height = Math.round(canvasEl.clientWidth * (layout.h / layout.w) * ratio);
      };
      const draw = (time) => {
        c.setTransform(canvasEl.width / layout.w, 0, 0, canvasEl.height / layout.h, 0, 0);
        layout.draw(c, time);
      };
      fit();
      simRo = new ResizeObserver(() => { fit(); if (reducedMotion) draw(layout.still); });
      simRo.observe(canvasEl.parentElement);
      if (reducedMotion) { draw(layout.still); return; }
      let start = 0;
      const loop = (now) => {
        previewRaf = requestAnimationFrame(loop);
        if (!visible) return;
        if (!start) start = now;
        draw((now - start) / 1000);
      };
      previewRaf = requestAnimationFrame(loop);
    }

    function renderActivePanel() {
      const p = FEATURED[state.activeIdx];
      const panel = document.getElementById('active-panel');
      const isCentered = state.layout === 'centered';

      // Update centered mode floating InfiniteMenu display title
      document.getElementById('ct-badge').textContent = `${p.num} // ${p.badge}`;
      document.getElementById('ct-name').innerHTML = `${p.name} <em class="n-serif text-[#fcb700] text-[0.72em]">${p.subtitle}</em>`;

      const sim = opts.previews[p.id];
      const simHtml = `<div class="sim-grid rounded-xl border border-white/10 overflow-hidden"><canvas id="sim-canvas" class="block w-full" style="aspect-ratio:64/28" role="img" aria-label="${sim ? sim.label : ''}"></canvas></div>`;

      panel.innerHTML = `
        <div class="${isCentered ? 'fetch-up' : 'fetch-in'} space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="inline-flex items-center gap-2 n-mono text-[#fcb700] uppercase">
              ${p.live ? '<span class="gold-dot"></span>' : ''}
              <span>${p.num} // ${p.badge}</span>
            </div>
            <span class="n-mono text-[#75726b]">${p.date}</span>
          </div>

          <div class="${isCentered ? 'grid grid-cols-1 md:grid-cols-[0.88fr_1.12fr] gap-4 items-start' : 'space-y-4'}">
            <div class="space-y-3">
              <div>
                <h3 class="font-light tracking-[-0.04em] leading-[1.02]" style="font-size:clamp(28px,2.8vw,42px);">
                  ${p.name}
                  <em class="n-serif text-[#a6a49e] ${isCentered ? 'ml-1.5 text-[0.7em]' : 'block text-[0.62em] mt-0.5'}">${p.subtitle}</em>
                </h3>
                <p class="mt-2.5 text-[14px] leading-[1.58] text-[#a6a49e]">${p.overview}</p>
              </div>

              <dl class="grid grid-cols-4 gap-px bg-white/10 border border-white/10 rounded-xl overflow-hidden">
                ${p.metrics.map(m => `
                  <div class="bg-[#0b0b0e] px-2.5 py-2 flex flex-col-reverse gap-0.5">
                    <dd class="text-[14px] sm:text-[15px] font-medium text-[#efede8] tracking-[-0.02em] truncate">${m.value}</dd>
                    <dt class="text-xs font-mono text-[#75726b] truncate">${m.label}</dt>
                  </div>
                `).join('')}
              </dl>

              ${!isCentered ? '' : `
                <div class="flex flex-wrap gap-2 pt-1">
                  <button type="button" data-open-drawer="${p.id}" class="n-pill n-pill-gold">Case study ↗</button>
                  ${p.liveUrl ? `<a href="${p.liveUrl}" target="_blank" rel="noopener noreferrer" class="n-pill">Live ↗</a>` : ''}
                  <a href="${p.github}" target="_blank" rel="noopener noreferrer" class="n-pill">Source ↗</a>
                </div>
              `}
            </div>

            <!-- Live Animated "How It Works" Simulator -->
            <div>
              <div class="flex items-center justify-between mb-1.5">
                <span class="n-mono text-xs text-[#75726b] uppercase">How it works</span>
                <span class="n-mono text-xs text-[#fcb700]">${p.id === 'hireiq' ? 'LIVE PIPELINE' : 'REQUEST FLOW'}</span>
              </div>
              <div id="sim-mount">${simHtml}</div>
            </div>
          </div>

          ${isCentered ? '' : `
            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <ul class="flex flex-wrap gap-1.5">
                ${p.stack.slice(0, 5).map(s => `<li class="font-mono text-xs px-2.5 py-0.5 rounded-full border border-white/12 text-[#a6a49e]">${s}</li>`).join('')}
              </ul>
              <div class="flex flex-wrap gap-2">
                <button type="button" data-open-drawer="${p.id}" class="n-pill n-pill-gold">Full case study ↗</button>
                ${p.liveUrl ? `<a href="${p.liveUrl}" target="_blank" rel="noopener noreferrer" class="n-pill">Live ↗</a>` : ''}
                <a href="${p.github}" target="_blank" rel="noopener noreferrer" class="n-pill">Source</a>
              </div>
            </div>
          `}
        </div>
      `;
    }

    function updateRailButtons() {
      document.querySelectorAll('.rail-btn').forEach((btn, i) => {
        const p = FEATURED[i];
        const on = i === state.activeIdx;
        btn.textContent = `${p.num} · ${p.short}`;
        btn.className = on
          ? 'rail-btn px-3 py-1.5 rounded-full n-mono text-xs transition-all cursor-pointer bg-[#fcb700] text-[#08080a] font-semibold'
          : 'rail-btn px-3 py-1.5 rounded-full n-mono text-xs transition-all cursor-pointer border border-white/12 text-[#a6a49e] hover:border-white/35 hover:text-[#efede8]';
      });
    }

    function applyLayoutMode(mode) {
      state.layout = mode;
      const grid = document.getElementById('stage-grid');
      const overlay = document.getElementById('globe-overlay');
      const ct = document.getElementById('centered-title');
      const panel = document.getElementById('active-panel');

      if (mode === 'centered') {
        grid.className = 'relative z-20 px-5 sm:px-9 pb-5 flex flex-col-reverse justify-between gap-4 pointer-events-none';
        grid.style.minHeight = '640px';
        overlay.className = 'relative h-[340px] sm:h-[380px] flex flex-col justify-between items-center pointer-events-none select-none';
        ct.classList.remove('hidden');
        panel.className = 'stage-panel n-glass rounded-2xl p-4 sm:p-5 pointer-events-auto max-w-[1060px] w-full mx-auto shadow-[0_32px_90px_-30px_rgba(0,0,0,0.95)]';
      } else {
        grid.className = 'relative z-20 px-5 sm:px-9 pb-5 grid grid-cols-1 lg:grid-cols-[minmax(360px,1.06fr)_minmax(300px,0.94fr)] gap-5 items-center pointer-events-none';
        grid.style.minHeight = '550px';
        overlay.className = 'order-1 lg:order-2 relative h-[320px] sm:h-[370px] lg:h-[530px] flex flex-col justify-between items-center pointer-events-none select-none';
        ct.classList.add('hidden');
        panel.className = 'order-2 lg:order-1 stage-panel n-glass rounded-2xl p-5 sm:p-6 pointer-events-auto shadow-[0_32px_90px_-30px_rgba(0,0,0,0.95)]';
      }

      document.querySelectorAll('.layout-btn').forEach(b => {
        const on = b.dataset.layout === mode;
        b.setAttribute('aria-selected', String(on));
        b.className = on
          ? 'layout-btn px-2.5 py-1 rounded-md font-medium bg-[var(--primary)] text-[var(--primary-foreground)] cursor-pointer'
          : 'layout-btn px-2.5 py-1 rounded-md text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer';
      });

      const node = SPHERE_NODES.find(n => n.type === 'featured' && n.fIdx === state.activeIdx);
      phys.qTarget = frontGoalFor(node.dir, mode);
      phys.snapping = true;
      renderActivePanel();
    }

    // =========================================================================
    // 6. POINTER DRAG (ARCBALL QUATERNION) AND CLICK NODE (original)
    // =========================================================================
    // =========================================================================
    // 6. POINTER DRAG (ARCBALL QUATERNION), CLICK NODE & WHEEL SCROLL FETCH
    // =========================================================================
    let downX = 0, downY = 0, moved = false;

    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId);
      phys.dragging = true;
      phys.snapping = false;
      downX = phys.lastX = e.clientX;
      downY = phys.lastY = e.clientY;
      phys.velX = 0;
      phys.velY = 0;
      moved = false;
      stopTour();
      document.getElementById('hud-status').textContent = 'SPINNING GLOBE…';
    }, { signal });

    canvas.addEventListener('pointermove', e => {
      if (!phys.dragging) return;
      const dx = e.clientX - phys.lastX;
      const dy = e.clientY - phys.lastY;
      phys.lastX = e.clientX;
      phys.lastY = e.clientY;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true;

      const sens = 0.0065;
      const ax = dx * sens;
      const ay = dy * sens;
      const qdx = qAxisAngle([0, 1, 0], ax);
      const qdy = qAxisAngle([1, 0, 0], ay);
      phys.q = qNorm(qMul(qMul(qdx, qdy), phys.q));
      phys.velX = ax * 0.85;
      phys.velY = ay * 0.85;
      phys.angSpeed = Math.hypot(ax, ay) * 2.5;
    }, { signal });

    const endDrag = (e) => {
      if (!phys.dragging) return;
      phys.dragging = false;
      if (!moved && e) {
        // Check if user clicked a visible front disc on the globe!
        const r = canvas.getBoundingClientRect();
        const mx = e.clientX - r.left;
        const my = e.clientY - r.top;
        for (let i = phys.projectedNodes.length - 1; i >= 0; i--) {
          const item = phys.projectedNodes[i];
          if (item.rz < -0.1) continue;
          const hitR = item.node.type === 'featured' ? 42 : 24;
          if (Math.hypot(mx - item.sx, my - item.sy) <= hitR) {
            if (item.node.type === 'featured') {
              selectFeatured(item.node.fIdx, true);
              return;
            } else {
              state.hoverRepo = item.node.data;
              phys.qTarget = frontGoalFor(item.node.dir, state.layout);
              phys.snapping = true;
              document.getElementById('rt-label').textContent = item.node.data.label;
              document.getElementById('rt-lang').textContent = item.node.data.lang;
              document.getElementById('rt-link').href = item.node.data.url;
              document.getElementById('repo-toast').classList.remove('hidden');
              return;
            }
          }
        }
      }
      if (Math.hypot(phys.velX, phys.velY) < 0.004) snapNearestNode();
    };
    canvas.addEventListener('pointerup', endDrag, { signal });
    canvas.addEventListener('pointercancel', endDrag, { signal });

    // Scroll scrubber: moves the page (the page scroll then turns the globe).
    document.getElementById('scroll-scrub').addEventListener('input', e => {
      opts.onScrub?.(Number(e.target.value) / 200);
    }, { signal });

    function stopTour() {}

    // Click delegation (layout buttons, rail picks, arrows, case-study drawer)
    document.getElementById('stage-shell').addEventListener('click', e => {
      const pk = e.target.closest('[data-pick]');
      if (pk) { selectFeatured(Number(pk.dataset.pick), true); return; }
      if (e.target.closest('#btn-prev-node')) { selectFeatured(state.activeIdx - 1, true); return; }
      if (e.target.closest('#btn-next-node')) { selectFeatured(state.activeIdx + 1, true); return; }
      const dr = e.target.closest('[data-open-drawer]');
      if (dr) { openDrawer(dr.dataset.openDrawer); return; }
    }, { signal });

    // Slide-over drawer
    function openDrawer(id) {
      const p = FEATURED.find(x => x.id === id) || FEATURED[0];
      document.getElementById('dr-meta').textContent = `${p.num} · ${p.badge} · ${p.date}`;
      document.getElementById('dr-body').innerHTML = `
        <header>
          <p class="font-mono text-xs text-[#a6a49e] uppercase">${p.role}</p>
          <h3 id="dr-title" class="text-[38px] font-light tracking-[-0.04em] leading-none mt-1.5">
            ${p.name} <em class="n-serif text-[#a6a49e] text-[0.68em] ml-1">${p.subtitle}</em>
          </h3>
          <p class="mt-3 text-[14.5px] leading-relaxed text-[#a6a49e]">${p.overview}</p>
        </header>
        <dl class="grid grid-cols-2 sm:grid-cols-4 gap-px bg-white/10 border border-white/10 rounded-xl overflow-hidden">
          ${p.metrics.map(m => `
            <div class="bg-[#0a0a0d] p-3 flex flex-col-reverse gap-0.5">
              <dd class="text-base text-[#efede8]">${m.value}</dd>
              <dt class="text-xs text-[#75726b]">${m.label}</dt>
            </div>
          `).join('')}
        </dl>
        <section>
          <h4 class="font-mono text-xs uppercase text-[#fcb700] mb-2.5">What I built</h4>
          <ul class="divide-y divide-white/10 border-t border-white/10">
            ${p.highlights.map(h => `<li class="py-2.5 text-sm text-[#d4d1c9] flex gap-2.5"><span class="w-1.5 h-1.5 bg-[#fcb700] mt-2 shrink-0"></span><span>${h}</span></li>`).join('')}
          </ul>
        </section>
        <section>
          <h4 class="font-mono text-xs uppercase text-[#fcb700] mb-2.5">Architecture layers</h4>
          <dl class="divide-y divide-white/10 border-t border-white/10">
            ${p.architecture.map(([k, v], i) => `
              <div class="py-2.5 grid grid-cols-[110px_1fr] gap-3 text-sm">
                <dt class="font-mono text-xs text-[#75726b] uppercase pt-0.5">L${i + 1} · ${k}</dt>
                <dd class="text-[#d4d1c9]">${v}</dd>
              </div>
            `).join('')}
          </dl>
        </section>
        <footer class="pt-4 border-t border-white/10 space-y-4">
          <ul class="flex flex-wrap gap-1.5">
            ${p.stack.map(s => `<li class="font-mono text-xs px-2.5 py-1 rounded-full border border-white/12 text-[#a6a49e]">${s}</li>`).join('')}
          </ul>
          <div class="flex flex-wrap gap-2">
            ${p.liveUrl ? `<a href="${p.liveUrl}" target="_blank" rel="noopener noreferrer" class="n-pill n-pill-gold">Open live site ↗</a>` : ''}
            <a href="${p.github}" target="_blank" rel="noopener noreferrer" class="n-pill">View on GitHub ↗</a>
          </div>
        </footer>
      `;
      document.getElementById('drawer').setAttribute('data-open', 'true');
      document.getElementById('dr-close').focus();
    }
    const closeDrawer = () => document.getElementById('drawer').setAttribute('data-open', 'false');
    document.getElementById('dr-close').addEventListener('click', closeDrawer, { signal });
    document.getElementById('drawer').addEventListener('click', e => { if (e.target.id === 'drawer') closeDrawer(); }, { signal });

    // Arrow keys move between projects only while the section is on screen.
    window.addEventListener('keydown', e => {
      if (document.getElementById('drawer').getAttribute('data-open') === 'true') {
        if (e.key === 'Escape') closeDrawer();
        return;
      }
      const r = shell.getBoundingClientRect();
      if (r.bottom < window.innerHeight * 0.4 || r.top > window.innerHeight * 0.6) return;
      if (e.target.closest && e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') { selectFeatured(state.activeIdx + 1, true); }
      else if (e.key === 'ArrowLeft') { selectFeatured(state.activeIdx - 1, true); }
    }, { signal });

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    io.observe(shell);

    // Boot
    updateRailButtons();
    renderActivePanel();
    restartProjectSim();

  return {
    select(idx) { if (idx !== state.activeIdx) selectFeatured(idx, true, 'scroll'); },
    setScroll(fraction) {
      const el = document.getElementById('scroll-scrub');
      el.value = String(Math.round(fraction * 200));
      document.getElementById('scroll-pct').textContent = `${Math.round(fraction * 100)}%`;
    },
    destroy() {
      ac.abort();
      cancelAnimationFrame(rafId);
      clearSim();
      clearTimeout(fetchTimer);
      ro.disconnect();
      io.disconnect();
    },
  };
}
