import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildTargets } from '../three/shapes';
import { shouldPlayLoader, LOADER_MS } from './site/Loader';

/**
 * One fixed full-screen particle canvas behind the page.
 * Each <section data-scene="..."> names the shape the particles form and where it sits
 * (x/y = fraction of the view, h = shape height as a fraction of view height).
 *
 * Motion:
 *  - intro: loose dust converges into the hero NR
 *  - section change: particles dissolve and re-form into the next shape (staggered morph)
 *  - always: slow idle drift, scroll-linked rotation, subtle mouse parallax
 */
export const SCENES = {
  hero:         { shape: 'nr',    x: 0.0,   y: 0.1,   h: 0.4,  rot: [-0.1, 0.42, 0],   opacity: 1 },
  about:        { shape: 'cloud', x: 0.3,   y: -0.02, h: 0.7,  rot: [0.3, 0, 0.25],    opacity: 0.32 },
  // Halo ring around the Orbit cover card on the left.
  experience:   { shape: 'orbit', x: -0.3,  y: -0.02, h: 0.62, rot: [0.26, 0.3, 0.1],  opacity: 0.7 },
  architecture: { shape: 'stack', x: -0.26, y: 0.1,   h: 0.4,  rot: [0.42, -0.62, 0],  opacity: 0.95 },
  // Selected Work draws its own globe (components/site/work), so the field fades out there.
  projects:     { shape: 'globe', x: 0.0,   y: -0.04, h: 0.8,  rot: [0.2, 0.4, 0],     opacity: 0 },
  paper:        { shape: 'globe', x: 0.0,   y: -0.04, h: 0.8,  rot: [0.2, 0.4, 0],     opacity: 0 },
  contact:      { shape: 'nr',    x: 0.32,  y: 0.15,  h: 0.26, rot: [-0.08, -0.38, 0], opacity: 0.9 },
  // Loader start: wide loose dust at world scale.
  loader:       { shape: 'dust',  x: 0,     y: 0,     h: 0,    rot: [0, 0, 0],         opacity: 0.6 },
};

const MOBILE_OVERRIDES = {
  hero:         { x: 0, y: 0.14, h: 0.24 },
  about:        { x: 0.18, h: 0.4, opacity: 0.25 },
  experience:   { x: 0, y: -0.1, h: 0.5, opacity: 0.22 },
  architecture: { x: 0, y: 0.18, h: 0.26, opacity: 0.4 },
  projects:     { x: 0.1, h: 0.4, opacity: 0 },
  contact:      { x: 0.2, y: 0.3, h: 0.14, opacity: 0 },
};

// Native height of each shape in world units, used to scale it to `h`.
const SHAPE_HEIGHT = { nr: 5, stack: 5, globe: 5.4, ring: 2.6, orbit: 4.2, cloud: 4.5, dust: 1 };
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

    const viewSize = () => {
      const h = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      return { w: h * camera.aspect, h };
    };

    /** Scene name -> concrete transform for the current viewport. */
    const resolve = (name) => {
      const sceneCfg = SCENES[name] || SCENES.hero;
      const cfg = isSmall() ? { ...sceneCfg, ...(MOBILE_OVERRIDES[name] || {}) } : sceneCfg;
      const view = viewSize();
      return {
        shape: cfg.shape,
        scale: cfg.shape === 'dust' ? 1 : (cfg.h * view.h) / SHAPE_HEIGHT[cfg.shape],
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

    const morphTo = (name, duration = MORPH_MS) => {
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
      };
    };

    const stepMorph = (now) => {
      const { from, to, start, duration } = morph;
      const p = clamp01((now - start) / duration);
      const B = targets[to.shape];
      // Staggered per particle: the shape dissolves and gathers instead of sliding as one block.
      for (let i = 0; i < count; i++) {
        const local = easeInOutQuart(clamp01((p - seeds[i] * 0.3) / 0.7));
        const j = i * 3;
        positions[j] = lerp(fromPositions[j], B[j], local);
        positions[j + 1] = lerp(fromPositions[j + 1], B[j + 1], local);
        positions[j + 2] = lerp(fromPositions[j + 2], B[j + 2], local);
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

    let introRunning = shouldPlayLoader();
    let introTimer = 0;
    snapTo(introRunning ? 'loader' : 'hero');

    const resize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      if (!morph && !introRunning) base = resolve(activeScene);
    };
    resize();
    window.addEventListener('resize', resize);

    if (introRunning) {
      introTimer = window.setTimeout(() => {
        morphTo('hero', LOADER_MS.convergeDuration);
        introTimer = window.setTimeout(() => {
          introRunning = false;
          if (activeScene !== 'hero') morphTo(activeScene);
        }, LOADER_MS.convergeDuration);
      }, LOADER_MS.converge);
    }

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
    const t0 = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      if (morph) stepMorph(now);

      const t = (now - t0) / 1000;
      const live = reducedMotion ? 0 : 1;
      pointer.sx += (pointer.x - pointer.sx) * 0.04;
      pointer.sy += (pointer.y - pointer.sy) * 0.04;
      const scrollSpin = window.scrollY * 0.00022;

      points.scale.setScalar(base.scale);
      points.position.set(base.pos[0] + pointer.sx * 0.25 * live, base.pos[1] - pointer.sy * 0.18 * live, 0);
      points.rotation.set(
        base.rot[0] + (Math.sin(t * 0.21) * 0.035 + pointer.sy * 0.06) * live,
        base.rot[1] + (Math.sin(t * 0.17) * 0.08 + pointer.sx * 0.1 + scrollSpin) * live,
        base.rot[2]
      );
      material.uniforms.uOpacity.value = base.opacity;
      material.uniforms.uTime.value = t * live;
      if (base.opacity > 0.001) renderer.render(scene, camera);
      else renderer.clear();
    };
    raf = requestAnimationFrame(frame);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      window.clearTimeout(introTimer);
      cancelAnimationFrame(raf);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="particle-field" aria-hidden="true" />;
}
