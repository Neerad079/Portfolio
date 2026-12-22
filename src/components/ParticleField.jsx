import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildTargets, flatMarkPoints } from '../three/shapes';
import { INTRO, HERO_MARK, HERO_MARK_SMALL, introTime, shouldPlayIntro } from '../lib/intro';
import { workGlobe } from '../lib/workGlobe';
import {
  createWorkGlobe,
  goalFor,
  goalForRepo,
  featuredDir,
  repoDir,
  FEATURED_COUNT,
  REPO_SLOT_COUNT,
} from '../three/workGlobeNodes';

/**
 * One fixed full-screen particle canvas behind the page.
 * Each <section data-scene="..."> names the shape the particles form and where it sits
 * (x/y = fraction of the view, h = shape height as a fraction of view height).
 *
 * Motion:
 *  - intro: the flat NR drawn by the loader breaks up and settles as the 3D hero NR
 *  - section change: particles dissolve and re-form into the next shape (staggered morph)
 *  - always: slow idle drift, scroll-linked rotation, subtle mouse parallax
 */
export const SCENES = {
  hero:         { shape: 'nr',    ...HERO_MARK,               rot: [-0.1, 0.42, 0],   opacity: 1 },
  about:        { shape: 'cloud', x: 0.3,   y: -0.02, h: 0.7,  rot: [0.3, 0, 0.25],    opacity: 0.32 },
  // Small orbit in the gap between the technology list and the text.
  experience:   { shape: 'orbit', x: -0.195, y: -0.22, h: 0.3, rot: [0.26, 0.3, 0.1],  opacity: 0.7 },
  architecture: { shape: 'stack', x: -0.26, y: 0.1,   h: 0.4,  rot: [0.42, -0.62, 0],  opacity: 0.95 },
  // Selected Work: the globe carries the project constellation beside the preview (x follows [data-globe-anchor]).
  projects:     { shape: 'globe', x: 0.2,   y: -0.03, h: 0.74, rot: [0.2, 0.4, 0],     opacity: 0.5 },
  // Stack and Contact draw their own particles (three/orbits.js, three/dustWords.js), so the field rests.
  quiet:        { shape: 'globe', x: 0.0,   y: -0.04, h: 0.8,  rot: [0.2, 0.4, 0],     opacity: 0 },
};

const MOBILE_OVERRIDES = {
  hero:         HERO_MARK_SMALL,
  about:        { x: 0.18, h: 0.4, opacity: 0.25 },
  experience:   { x: 0, y: -0.1, h: 0.5, opacity: 0.22 },
  architecture: { x: 0, y: 0.18, h: 0.26, opacity: 0.4 },
  projects:     { x: 0.0, y: 0.12, h: 0.48, opacity: 0.34 },
};

// Native height of each shape in world units, used to scale it to `h`.
const SHAPE_HEIGHT = { nr: 5, stack: 5, globe: 5.4, ring: 2.6, orbit: 4.2, cloud: 4.5 };
const MORPH_MS = 1500;

const SIGNAL = new THREE.Color('#fcb700');
const INK = new THREE.Color('#ece9e3');

const vertexShader = /* glsl */ `
  attribute float aSeed;
  attribute vec3 color;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uTime;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    // Tiny per-particle shimmer so formed shapes feel alive, not frozen.
    p += 0.018 * vec3(sin(uTime * 0.9 + aSeed * 40.0), cos(uTime * 0.7 + aSeed * 31.0), sin(uTime * 0.8 + aSeed * 17.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (0.55 + aSeed * 0.9) * (10.0 / -mv.z);
    vColor = color;
    vAlpha = 0.45 + 0.55 * aSeed;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.05, d) * vAlpha * uOpacity;
    gl_FragColor = vec4(vColor, a);
  }
`;

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const lerp = (a, b, t) => a + (b - a) * t;

export default function ParticleField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return undefined; // No WebGL: the page still works, just without particles.
    }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(pixelRatio);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 16);

    const isSmall = () => window.innerWidth < 760;
    const count = isSmall() ? 7000 : 14000;
    const targets = buildTargets(count);

    const positions = new Float32Array(count * 3);
    const fromPositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const c = Math.random() < 0.06 ? SIGNAL : INK;
      colors.set([c.r, c.g, c.b], i * 3);
      seeds[i] = Math.random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uSize: { value: isSmall() ? 2.4 : 2.8 },
        uPixelRatio: { value: pixelRatio },
        uOpacity: { value: 1 },
        uTime: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // ---- Selected Work: project constellation on the globe (see three/workGlobeNodes.js).
    const workNodes = createWorkGlobe();
    points.add(workNodes.group); // shares the globe's position, scale and rotation
    points.renderOrder = 1;

    const viewSize = () => {
      const h = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      return { w: h * camera.aspect, h };
    };

    // Phones and portrait tablets (Work not pinned): the globe sits in its own slot, [data-globe-orb],
    // and follows it as the page scrolls instead of floating at a fixed spot behind the content.
    const orbTarget = () => {
      if (window.innerWidth > 900) return null;
      const el = document.querySelector('[data-globe-orb]');
      const r = el?.getBoundingClientRect();
      if (!r || !r.height) return null;
      const view = viewSize();
      return {
        pos: [((r.left + r.width / 2) / window.innerWidth - 0.5) * view.w, -((r.top + r.height / 2) / window.innerHeight - 0.5) * view.h, 0],
        scale: ((r.height * 0.86) / window.innerHeight) * view.h / 5.2, // 5.2 = the globe's diameter in shape units
      };
    };

    /** Scene name -> concrete transform for the current viewport. */
    const resolve = (name) => {
      const sceneCfg = SCENES[name] || SCENES.hero;
      const cfg = isSmall() ? { ...sceneCfg, ...(MOBILE_OVERRIDES[name] || {}) } : { ...sceneCfg };
      if (name === 'projects' && !isSmall()) {
        // Centre the globe cleanly in the right Split Orbital Fetch slot, slightly left of the floating preview.
        const anchor = document.querySelector('[data-globe-anchor]');
        const r = anchor?.getBoundingClientRect();
        if (r && r.width) cfg.x = (r.left + r.width * 0.47) / window.innerWidth - 0.5;
      }
      const view = viewSize();
      const orb = name === 'projects' ? orbTarget() : null;
      if (orb) return { shape: cfg.shape, scale: orb.scale, pos: orb.pos, rot: [...cfg.rot], opacity: SCENES.projects.opacity };
      return {
        shape: cfg.shape,
        scale: (cfg.h * view.h) / SHAPE_HEIGHT[cfg.shape],
        pos: [cfg.x * view.w, cfg.y * view.h, 0],
        rot: [...cfg.rot],
        opacity: cfg.opacity,
      };
    };

    // `base` is the scene transform (animated during morphs); drift/parallax are layered on top each frame.
    let base = null;
    let morph = null;
    let activeScene = 'hero';

    const snapTo = (name) => {
      morph = null;
      base = resolve(name);
      positions.set(targets[base.shape]);
      geometry.attributes.position.needsUpdate = true;
    };

    const morphTo = (name, duration = MORPH_MS, swirl = 0) => {
      if (reducedMotion) {
        snapTo(name);
        return;
      }
      fromPositions.set(positions); // start from wherever the particles are right now
      morph = {
        from: { ...base, pos: [...base.pos], rot: [...base.rot] },
        to: resolve(name),
        start: performance.now(),
        duration,
        swirl,
      };
    };

    const stepMorph = (now) => {
      const { from, to, start, duration, swirl } = morph;
      const p = clamp01((now - start) / duration);
      const B = targets[to.shape];
      // Staggered per particle: the shape dissolves and gathers instead of sliding as one block.
      for (let i = 0; i < count; i++) {
        const local = easeInOutQuart(clamp01((p - seeds[i] * 0.3) / 0.7));
        const j = i * 3;
        positions[j] = lerp(fromPositions[j], B[j], local);
        positions[j + 1] = lerp(fromPositions[j + 1], B[j + 1], local);
        positions[j + 2] = lerp(fromPositions[j + 2], B[j + 2], local);
        if (swirl) {
          const s = swirl * Math.sin(Math.PI * local);
          positions[j] += s * Math.sin(seeds[i] * 91);
          positions[j + 1] += s * Math.cos(seeds[i] * 157);
          positions[j + 2] += s * Math.sin(seeds[i] * 223);
        }
      }
      geometry.attributes.position.needsUpdate = true;
      const e = easeInOutCubic(p);
      base = {
        shape: to.shape,
        scale: lerp(from.scale, to.scale, e),
        pos: from.pos.map((v, k) => lerp(v, to.pos[k], e)),
        rot: from.rot.map((v, k) => lerp(v, to.rot[k], e)),
        opacity: lerp(from.opacity, to.opacity, e),
      };
      if (p >= 1) morph = null;
    };

    // Pointer parallax (eased) and scroll-linked spin.
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const onPointer = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    let introRunning = shouldPlayIntro();
    let introLive = introRunning ? 0 : 1; // idle drift and parallax ease in once the mark starts to break up
    snapTo('hero');

    // Put every particle on the flat mark the loader draws, expressed in the hero shape's own space.
    const layOnFlatMark = () => {
      base = resolve('hero');
      const view = viewSize();
      const h = (isSmall() ? HERO_MARK_SMALL : HERO_MARK).h * view.h;
      const inverse = new THREE.Matrix4()
        .compose(new THREE.Vector3(...base.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...base.rot)), new THREE.Vector3().setScalar(base.scale))
        .invert();
      const v = new THREE.Vector3();
      for (let i = 0; i < count; i++) {
        v.set(base.pos[0] + (flat[i * 2] / 50) * h, base.pos[1] - (flat[i * 2 + 1] / 50) * h, 0).applyMatrix4(inverse);
        positions.set([v.x, v.y, v.z], i * 3);
      }
      geometry.attributes.position.needsUpdate = true;
    };
    const flat = introRunning ? flatMarkPoints(count) : null;

    const resize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      if (introRunning && !morph) layOnFlatMark();
      else if (!morph) base = resolve(activeScene);
    };
    resize();
    window.addEventListener('resize', resize);

    let introStarted = false;
    const stepIntro = (now) => {
      const it = introTime(now);
      if (!introStarted && it >= INTRO.converge) {
        introStarted = true;
        morphTo('hero', INTRO.convergeDuration, 0.5);
      }
      introLive = clamp01((it - INTRO.converge) / INTRO.convergeDuration);
      if (it >= INTRO.converge + INTRO.convergeDuration) {
        introRunning = false;
        if (activeScene !== 'hero') morphTo(activeScene);
      }
      return clamp01((it - INTRO.converge + 100) / 250); // fades in over the drawn mark
    };

    // Active section = the one crossing the middle of the viewport.
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const name = entry.target.getAttribute('data-scene');
          if (!name || name === activeScene) return;
          activeScene = name;
          if (!introRunning) morphTo(name);
        });
      },
      { rootMargin: '-50% 0px -50% 0px', threshold: 0 }
    );
    document.querySelectorAll('[data-scene]').forEach((el) => observer.observe(el));

    let raf = 0;
    let blank = false;
    const t0 = performance.now();
    // Globe turn for Selected Work: `turnWeight` hands rotation over to the scroll position,
    // `nodeWeight` fades the constellation in once the globe has formed.
    let turnWeight = 0;
    let nodeWeight = 0;
    let zoom = 0; // InfiniteMenu-style pull-back while the globe is turning
    let last = t0;
    const goals = Array.from({ length: FEATURED_COUNT }, (_, i) => goalFor(i));
    const repoGoals = Array.from({ length: REPO_SLOT_COUNT }, (_, k) => goalForRepo(k));
    const qGlobe = goals[0].clone();
    const qPrev = qGlobe.clone();
    const qWanted = new THREE.Quaternion();
    const qNormal = new THREE.Quaternion();
    const qSway = new THREE.Quaternion();
    const qStepX = new THREE.Quaternion();
    const qStepY = new THREE.Quaternion();
    const axisX = new THREE.Vector3(1, 0, 0);
    const axisY = new THREE.Vector3(0, 1, 0);
    const probe = new THREE.Vector3();
    const eul = new THREE.Euler();

    const snapAfterDrag = () => {
      let bestFeat = 0;
      let bestFeatZ = -Infinity;
      for (let i = 0; i < FEATURED_COUNT; i++) {
        probe.copy(featuredDir(i)).applyQuaternion(qGlobe);
        if (probe.z > bestFeatZ) {
          bestFeatZ = probe.z;
          bestFeat = i;
        }
      }
      if (workGlobe.showRepos && workGlobe.repos.length) {
        let bestRepo = -1;
        let bestRepoZ = -Infinity;
        const limit = Math.min(workGlobe.repos.length, REPO_SLOT_COUNT);
        for (let k = 0; k < limit; k++) {
          probe.copy(repoDir(k)).applyQuaternion(qGlobe);
          if (probe.z > bestRepoZ) {
            bestRepoZ = probe.z;
            bestRepo = k;
          }
        }
        if (bestRepo >= 0 && bestRepoZ > 0.89 && bestRepoZ > bestFeatZ) {
          workGlobe.focusRepoIdx = bestRepo;
          workGlobe.freeSpin = true;
          workGlobe.onSnapRepo?.(workGlobe.repos[bestRepo], bestRepo);
          return;
        }
      }
      workGlobe.focusRepoIdx = -1;
      workGlobe.freeSpin = false;
      workGlobe.onSnapFeatured?.(bestFeat);
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      const introFade = introRunning ? stepIntro(now) : 1;
      if (morph) stepMorph(now);

      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const live = reducedMotion ? 0 : introLive;
      const inProjects = activeScene === 'projects' && !introRunning;
      const ease = (k) => 1 - Math.exp(-k * dt);
      turnWeight += ((inProjects ? 1 : 0) - turnWeight) * ease(2.5);
      const orb = inProjects ? orbTarget() : null;
      if (orb) {
        // Track the slot every frame (it scrolls with the page); during the morph, aim the morph at it.
        if (morph) {
          morph.to.pos = orb.pos;
          morph.to.scale = orb.scale;
        } else {
          base.pos = orb.pos;
          base.scale = orb.scale;
        }
      }
      const targetNodeWeight = inProjects && !morph ? (orb || !isSmall() ? 1 : 0.55) : 0;
      nodeWeight += (targetNodeWeight - nodeWeight) * ease(3);

      // Scroll-driven target quaternion between consecutive featured vertices.
      const pos = Math.min(FEATURED_COUNT - 1, Math.max(0, workGlobe.position));
      const k = Math.min(FEATURED_COUNT - 2, Math.floor(pos));
      qWanted.copy(goals[k]).slerp(goals[k + 1], pos - k);
      qPrev.copy(qGlobe);

      let settled = false;
      if (inProjects && workGlobe.dragging) {
        if (workGlobe.dragDeltaX !== 0 || workGlobe.dragDeltaY !== 0) {
          qStepY.setFromAxisAngle(axisY, workGlobe.dragDeltaX);
          qStepX.setFromAxisAngle(axisX, workGlobe.dragDeltaY);
          qGlobe.premultiply(qStepX).premultiply(qStepY).normalize();
          workGlobe.dragDeltaX = 0;
          workGlobe.dragDeltaY = 0;
        }
      } else if (inProjects && workGlobe.freeSpin) {
        if (workGlobe.focusRepoIdx >= 0 && workGlobe.focusRepoIdx < repoGoals.length) {
          const rg = repoGoals[workGlobe.focusRepoIdx];
          if (reducedMotion) qGlobe.copy(rg);
          else qGlobe.slerp(rg, ease(7.2));
        } else {
          const speed = Math.hypot(workGlobe.velX, workGlobe.velY);
          if (speed > 0.0014) {
            qStepY.setFromAxisAngle(axisY, workGlobe.velX);
            qStepX.setFromAxisAngle(axisX, workGlobe.velY);
            qGlobe.premultiply(qStepX).premultiply(qStepY).normalize();
            const damp = Math.exp(-4.2 * dt);
            workGlobe.velX *= damp;
            workGlobe.velY *= damp;
          } else {
            workGlobe.velX = 0;
            workGlobe.velY = 0;
            snapAfterDrag();
          }
        }
      } else {
        if (reducedMotion) qGlobe.copy(qWanted);
        else qGlobe.slerp(qWanted, ease(6.8));
      }

      const angVel = qPrev.angleTo(qGlobe) / Math.max(dt, 0.001);
      const remaining = workGlobe.freeSpin ? 0 : qGlobe.angleTo(qWanted);
      const dragBoost = workGlobe.dragging ? 0.35 : 0;
      zoom += (Math.min(1, angVel * 0.55 + remaining * 0.75 + dragBoost) - zoom) * ease(7);
      workGlobe.spinning = workGlobe.dragging || angVel > 0.65;

      const onProject = Math.abs(pos - Math.round(pos)) < 0.025;
      settled = !workGlobe.dragging && !workGlobe.freeSpin && remaining < 0.05 && angVel < 0.22 && onProject;
      pointer.sx += (pointer.x - pointer.sx) * 0.04;
      pointer.sy += (pointer.y - pointer.sy) * 0.04;
      const scrollSpin = window.scrollY * 0.00022;

      points.scale.setScalar(base.scale * (1 - 0.14 * zoom * turnWeight));
      const sway = orb ? 0 : live; // no pointer parallax while the globe sits in its slot
      points.position.set(base.pos[0] + pointer.sx * 0.25 * sway, base.pos[1] - pointer.sy * 0.18 * sway, 0);
      eul.set(
        base.rot[0] + (Math.sin(t * 0.21) * 0.035 + pointer.sy * 0.06) * live,
        base.rot[1] + (Math.sin(t * 0.17) * 0.08 + pointer.sx * 0.1 + scrollSpin) * live,
        base.rot[2]
      );
      qNormal.setFromEuler(eul);
      if (turnWeight > 0.001) {
        const swayAmp = workGlobe.dragging ? 0 : 1;
        eul.set(
          (Math.cos(t * 0.42) * 0.018 + pointer.sy * 0.045 * swayAmp) * live,
          (Math.sin(t * 0.55) * 0.022 + pointer.sx * 0.06 * swayAmp) * live,
          0
        );
        qSway.setFromEuler(eul).multiply(qGlobe);
        points.quaternion.copy(qNormal).slerp(qSway, turnWeight);
      } else {
        points.quaternion.copy(qNormal);
      }
      workNodes.update({ camera, parent: points, weight: nodeWeight, still: settled, time: t, dt, reduced: reducedMotion });
      material.uniforms.uOpacity.value = base.opacity * introFade;
      material.uniforms.uTime.value = t * live;
      const drawing = base.opacity > 0.001 || workNodes.group.visible;
      if (drawing) renderer.render(scene, camera);
      else if (!blank) renderer.clear(); // once is enough: an untouched canvas costs nothing to show
      blank = !drawing;
    };
    raf = requestAnimationFrame(frame);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      cancelAnimationFrame(raf);
      geometry.dispose();
      material.dispose();
      workNodes.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="particle-field" aria-hidden="true" />;
}
