import * as THREE from 'three';
import { NR_OUTLINE } from '../components/NRMark';

/**
 * The Contact section: particles that spell words. They scatter from the cursor, swirl together while
 * you press and hold, and burst into the next word when you let go. Works in px, origin top left.
 */
const WORDS = ['say hi', 'hire me', 'NR', 'build it'];
const STEP_MS = 1000 / 60;
const WORD_MS = 5200;
const TOUCH_HOLD_MS = 180; // shorter touches are taps or the start of a scroll
const FAR = -9999;

/** `box()` returns the free space for the words: { top, bottom } in canvas px. Throws without WebGL. */
export function createDustWords({ canvas, box, reducedMotion }) {
  const small = window.innerWidth < 760;
  const count = small ? 7000 : 17000;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(pixelRatio);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, 1, -10, 10);

  let width = canvas.clientWidth;
  let height = canvas.clientHeight;
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 2);
  const goal = new Float32Array(count * 2);
  const col = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    seed[i] = Math.random();
    col.set(Math.random() < 0.16 ? [0.99, 0.5, 0] : [0.84, 0.81, 0.76], i * 3);
    pos[i * 3] = Math.random() * width;
    pos[i * 3 + 1] = Math.random() * height;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uSize: { value: pixelRatio * (small ? 1.9 : 2.5) } },
    vertexShader: /* glsl */ `
      attribute vec3 color;
      attribute float aSeed;
      uniform float uSize;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        vAlpha = 0.4 + 0.6 * aSeed;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * (0.7 + aSeed * 0.9);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.15, d));
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  let word = 0;
  const scratch = document.createElement('canvas');
  /** Gives every particle a random spot inside the current word. */
  const aim = () => {
    if (!width || !height) return;
    const q = 0.5;
    const { top, bottom } = box();
    const room = bottom - top;
    const cy = (top + bottom) / 2;
    scratch.width = Math.ceil(width * q);
    scratch.height = Math.ceil(height * q);
    const x = scratch.getContext('2d', { willReadFrequently: true });
    x.setTransform(q, 0, 0, q, 0, 0);
    x.fillStyle = '#fff';
    if (WORDS[word] === 'NR') {
      const h = Math.min(room * 0.8, width * 0.55);
      x.translate(width / 2 - h * 0.66, cy - h / 2);
      x.scale(h / 50, h / 50);
      x.fill(new Path2D(NR_OUTLINE), 'evenodd');
    } else {
      x.font = 'italic 100px "Instrument Serif", serif';
      const size = Math.min(((width * 0.84) / x.measureText(WORDS[word]).width) * 100, room * 0.95);
      x.font = `italic ${size}px "Instrument Serif", serif`;
      x.textAlign = 'center';
      x.fillText(WORDS[word], width / 2, cy + size * 0.24);
    }
    const data = x.getImageData(0, 0, scratch.width, scratch.height).data;
    const on = [];
    for (let i = 3, j = 0; i < data.length; i += 4, j++) if (data[i] > 120) on.push(j);
    if (!on.length) return;
    for (let i = 0; i < count; i++) {
      const j = on[(Math.random() * on.length) | 0];
      goal[i * 2] = ((j % scratch.width) + Math.random()) / q;
      goal[i * 2 + 1] = (((j / scratch.width) | 0) + Math.random()) / q;
    }
  };

  const pointer = { x: FAR, y: FAR, down: false, since: 0 };
  let touched = 0;
  let turned = performance.now();
  let holdTimer = 0;

  const step = (t) => {
    const radius = small ? 80 : 135;
    for (let i = 0; i < count; i++) {
      const a = i * 3;
      const b = i * 2;
      const s = seed[i];
      const x = pos[a];
      const y = pos[a + 1];
      let vx = vel[b];
      let vy = vel[b + 1];
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      if (pointer.down) {
        const d = Math.sqrt(dx * dx + dy * dy) + 1;
        const k = 0.9 + s * 0.7;
        const pull = (d - 26 - s * s * 120) * 0.0231 * k;
        vx = (vx - (dx / d) * pull - (dy / d) * 1.5 * k) * 0.9;
        vy = (vy - (dy / d) * pull + (dx / d) * 1.5 * k) * 0.9;
      } else {
        const k = 0.012 + s * 0.02;
        vx += (goal[b] + Math.sin(t * 1.1 + s * 60) * 1.3 - x) * k;
        vy += (goal[b + 1] + Math.cos(t * 0.9 + s * 44) * 1.3 - y) * k;
        const d2 = dx * dx + dy * dy;
        if (d2 < radius * radius) {
          const d = Math.sqrt(d2) + 0.01;
          const push = (1 - d / radius) ** 2 * 7;
          vx += (dx / d) * push;
          vy += (dy / d) * push;
        }
        vx *= 0.865;
        vy *= 0.865;
      }
      pos[a] = x + vx;
      pos[a + 1] = y + vy;
      vel[b] = vx;
      vel[b + 1] = vy;
    }
    geometry.attributes.position.needsUpdate = true;
  };
  const settle = () => {
    for (let i = 0; i < 260; i++) step(0);
  };

  const nextWord = (burst) => {
    word = (word + 1) % WORDS.length;
    turned = performance.now();
    aim();
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = burst * (0.2 + Math.random());
      vel[i * 2] += Math.cos(a) * s;
      vel[i * 2 + 1] += Math.sin(a) * s;
    }
  };

  // Not offsetX/offsetY: those can come back scaled when the screen or page is zoomed.
  const place = (x, y) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = x - r.left;
    pointer.y = y - r.top;
  };
  const press = () => {
    pointer.down = true;
    pointer.since = performance.now();
  };
  const move = (e) => {
    if (e.pointerType !== 'mouse' && !pointer.down) return;
    place(e.clientX, e.clientY);
    touched = performance.now();
  };
  const down = (e) => {
    if (e.button !== 0) return;
    const { clientX, clientY, pointerId } = e;
    const start = () => {
      try {
        canvas.setPointerCapture(pointerId);
      } catch {
        /* the pointer is already gone */
      }
      place(clientX, clientY);
      press();
    };
    if (e.pointerType === 'mouse') start();
    else holdTimer = window.setTimeout(start, TOUCH_HOLD_MS);
  };
  const release = (e) => {
    window.clearTimeout(holdTimer);
    if (pointer.down) {
      pointer.down = false;
      touched = performance.now();
      const power = Math.min(1, (performance.now() - pointer.since) / 900);
      if (e.type === 'pointerup') nextWord((0.35 + power) * 34);
    }
    if (e.pointerType !== 'mouse') pointer.x = pointer.y = FAR;
  };
  const leave = () => {
    if (!pointer.down) pointer.x = pointer.y = FAR;
  };
  const noMenu = (e) => pointer.down && e.preventDefault();
  const listeners = { pointermove: move, pointerdown: down, pointerup: release, pointercancel: release, pointerleave: leave, contextmenu: noMenu };
  Object.entries(listeners).forEach(([type, fn]) => canvas.addEventListener(type, fn));

  let disposed = false;
  const resize = () => {
    if (disposed) return; // the font can finish loading after unmount
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.right = width;
    camera.bottom = height;
    camera.updateProjectionMatrix();
    aim();
    if (reducedMotion) settle();
    renderer.render(scene, camera);
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.fonts?.load('italic 100px "Instrument Serif"', 'say hi').then(resize, () => {});

  let raf = 0;
  let last = 0;
  let owed = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    owed += Math.min(50, now - last);
    last = now;
    const idle = !pointer.down && now - touched > 5000;
    // With reduced motion the words only move while someone is touching them.
    const moving = !reducedMotion || pointer.down || (touched && now - touched < 3000);
    while (owed >= STEP_MS) {
      if (moving) step(now / 1000);
      owed -= STEP_MS;
    }
    if (!reducedMotion && idle && now - turned > WORD_MS) nextWord(16);
    renderer.render(scene, camera);
  };

  return {
    /** Draws only while the section is on screen. */
    run(on) {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!on) return;
      last = performance.now();
      turned = last;
      raf = requestAnimationFrame(frame);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(holdTimer);
      observer.disconnect();
      Object.entries(listeners).forEach(([type, fn]) => canvas.removeEventListener(type, fn));
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
