import * as THREE from 'three';

/**
 * The Stack section: Java is a glowing particle core and every skill group is an orbit around it.
 * The active group's orbit turns to face the viewer and its skill labels (real DOM elements) follow the dots.
 */
const INK = [0.84, 0.81, 0.76];
const GOLD = [0.99, 0.5, 0];
const TAU = Math.PI * 2;
const FACED_RADIUS = 2.75;
const LABEL_RADIUS = 1.13; // labels sit just outside the ring
const DISTANCE = 16;
const FOV = 35;
const VIEW_H = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const dots = (opacity, size, pixelRatio) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uOpacity: { value: opacity }, uSize: { value: size * pixelRatio } },
    vertexShader: /* glsl */ `
      attribute vec3 color;
      uniform float uSize;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (${DISTANCE.toFixed(1)} / -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(vColor, uOpacity * smoothstep(0.5, 0.1, d));
      }`,
  });

const cloud = (positions, colors, material) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const p = new THREE.Points(g, material);
  p.frustumCulled = false;
  return p;
};

/**
 * @param canvas  canvas filling the stage
 * @param groups  [{ skills: [{ highlight }] }]
 * @param tags    tags[group][skill] = label element, positioned inside the stage
 * Throws when WebGL is unavailable.
 */
export function createOrbits({ canvas, groups, tags, reducedMotion }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(pixelRatio);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.z = DISTANCE;
  const world = new THREE.Group();
  scene.add(world);

  const corePos = [];
  const coreCol = [];
  const CORE = 5200;
  for (let i = 0; i < CORE; i++) {
    const y = 1 - (2 * (i + 0.5)) / CORE;
    const a = i * 2.39996;
    const q = Math.sqrt(1 - y * y);
    const r = 1.12 * (1 + (Math.random() < 0.12 ? Math.random() * 0.28 : (Math.random() - 0.5) * 0.03));
    corePos.push(q * Math.cos(a) * r, y * r, q * Math.sin(a) * r);
    coreCol.push(...(Math.random() < 0.7 ? GOLD : INK));
  }
  const core = cloud(corePos, coreCol, dots(0.62, 3, pixelRatio));
  world.add(core);

  const rings = groups.map((group, k) => {
    const tilt = new THREE.Group();
    const spin = new THREE.Group();
    const linePos = [];
    const lineCol = [];
    for (let i = 0; i < 620; i++) {
      const a = (i / 620) * TAU;
      const w = 1 + (Math.random() - 0.5) * 0.018;
      linePos.push(Math.cos(a) * w, Math.sin(a) * w, (Math.random() - 0.5) * 0.02);
      lineCol.push(...INK);
    }
    const nodePos = [];
    const nodeCol = [];
    const angles = group.skills.map((_, i) => ((i + 0.5) / group.skills.length) * TAU);
    group.skills.forEach((s, i) => {
      nodePos.push(Math.cos(angles[i]), Math.sin(angles[i]), 0);
      nodeCol.push(...(s.highlight ? GOLD : INK));
    });
    const line = cloud(linePos, lineCol, dots(0.4, 2, pixelRatio));
    const node = cloud(nodePos, nodeCol, dots(1, 15, pixelRatio));
    spin.add(line, node);
    tilt.add(spin);
    world.add(tilt);
    return {
      tilt,
      spin,
      line,
      node,
      angles,
      facing: 0,
      radius: 1.75 + k * 0.33,
      rest: new THREE.Quaternion().setFromEuler(new THREE.Euler(1.18 + Math.sin(k * 2.1) * 0.34, Math.cos(k * 1.7) * 0.5, k * 1.05)),
      speed: 0.16 - k * 0.012,
    };
  });
  const faced = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.32, 0.12, 0));

  let width = 0;
  let height = 0;
  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Pixels per world unit: leaves room for the labels at the sides and the outer orbit top and bottom.
    const unit = Math.min(width / (width > 520 ? 9.4 : 8.2), height / 7.4);
    world.scale.setScalar((unit * VIEW_H) / height);
    core.material.uniforms.uSize.value = 3 * pixelRatio * Math.min(1, unit / 80); // smaller dots on a smaller core, or it burns out
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const pointer = [0, 0];
  const eased = [0, 0];
  const onPointer = (e) => {
    pointer[0] = (e.clientX / window.innerWidth) * 2 - 1;
    pointer[1] = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  let active = 0;
  let raf = 0;
  let last = 0;
  const v = new THREE.Vector3();

  const placeTags = (ring, k) => {
    const shown = clamp(ring.facing * 2.4 - 1.4);
    tags[k].forEach((el, i) => {
      if (!el) return;
      el.style.opacity = shown;
      el.style.visibility = shown > 0 ? 'visible' : 'hidden';
      if (shown <= 0) return;
      v.set(Math.cos(ring.angles[i]) * LABEL_RADIUS, Math.sin(ring.angles[i]) * LABEL_RADIUS, 0).applyMatrix4(ring.spin.matrixWorld);
      const side = clamp(v.x / (FACED_RADIUS * LABEL_RADIUS * world.scale.x), -1, 1);
      v.project(camera);
      const x = ((v.x + 1) / 2) * width;
      const y = ((1 - v.y) / 2) * height;
      const w = el.offsetWidth;
      // Anchored on the side nearest the ring: right-aligned on the left, left-aligned on the right.
      const left = clamp(x - w * (0.5 - 0.5 * side), 0, width - w);
      el.style.transform = `translate(${left}px, ${y}px) translateY(-50%)`;
    });
  };

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!width) return;
    for (const i of [0, 1]) eased[i] += (pointer[i] - eased[i]) * 0.05;
    if (!reducedMotion) {
      world.rotation.set(eased[1] * 0.12, eased[0] * 0.18, 0);
      core.rotation.y += dt * 0.25;
    }
    rings.forEach((ring, k) => {
      const goal = k === active ? 1 : 0;
      ring.facing = reducedMotion ? goal : ring.facing + (goal - ring.facing) * (1 - Math.exp(-4.2 * dt));
      const a = ring.facing;
      if (!reducedMotion) ring.spin.rotation.z += dt * ring.speed * (1 - a * 0.45);
      ring.tilt.quaternion.copy(ring.rest).slerp(faced, a);
      ring.tilt.scale.setScalar(lerp(ring.radius, FACED_RADIUS, a));
      ring.line.material.uniforms.uOpacity.value = lerp(0.3, 0.95, a);
      ring.node.material.uniforms.uOpacity.value = lerp(0.35, 1, a);
      ring.node.material.uniforms.uSize.value = lerp(6, 17, a) * pixelRatio;
      ring.tilt.updateWorldMatrix(true, true);
      placeTags(ring, k);
    });
    renderer.render(scene, camera);
  };

  return {
    show(k) {
      active = k;
    },
    /** Draws only while the section is on screen. */
    run(on) {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!on) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointer);
      [core, ...rings.flatMap((r) => [r.line, r.node])].forEach((p) => {
        p.geometry.dispose();
        p.material.dispose();
      });
      renderer.dispose();
    },
  };
}
