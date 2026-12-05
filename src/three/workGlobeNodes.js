import * as THREE from 'three';
import { workGlobe } from '../lib/workGlobe';

/**
 * Selected Work globe overlay, added to the particle globe in ParticleField.
 * An InfiniteMenu-style constellation: the 12 corners of an icosahedron joined by faint gold
 * geodesic lines, the featured projects on three well-separated corners and the other repos on
 * the rest. Discs scale and fade with depth; the locked project gets a halo and a turning reticle.
 * The globe is turned with quaternions so each project swings into place along its own 3D arc.
 */

const R = 2.6; // particle globe radius in object space (see shapes.js)
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
const EDGES = [];
for (let i = 0; i < ICO.length; i++) for (let j = i + 1; j < ICO.length; j++) if (ICO[i].distanceTo(ICO[j]) < 1.15) EDGES.push([i, j]);

const FEATURED_VERTS = [5, 9, 2];
const REPO_VERTS = [0, 1, 3, 4, 6, 7, 8, 10, 11];
const GLYPHS = ['layers', 'gate', 'sheets'];
// Where the locked project sits on the globe's face: upper left, leaving room for the preview card.
const FRONT = new THREE.Vector3(-0.38, 0.34, 0.86).normalize();

const GOLD = '#fcb700';
const INK = '#efede8';
const INK2 = '#a6a49e';
const MONO = '"JetBrains Mono", ui-monospace, monospace';

/** Rotation that brings featured project i to FRONT. */
export const goalFor = (i) => new THREE.Quaternion().setFromUnitVectors(ICO[FEATURED_VERTS[i]], FRONT);
export const FEATURED_COUNT = FEATURED_VERTS.length;

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function glyph(g, kind, s, color) {
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = s * 0.07;
  g.lineJoin = 'round';
  if (kind === 'layers') {
    // three stacked plates: the AI pipeline
    for (let k = -1; k <= 1; k++) {
      const y = k * s * 0.3;
      g.beginPath();
      g.moveTo(0, y - s * 0.26);
      g.lineTo(s * 0.56, y);
      g.lineTo(0, y + s * 0.26);
      g.lineTo(-s * 0.56, y);
      g.closePath();
      g.stroke();
    }
    g.beginPath();
    g.arc(0, -s * 0.3, s * 0.06, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 'gate') {
    // a gate with a token passing through: the JWT filter
    g.strokeRect(-s * 0.5, -s * 0.34, s * 0.2, s * 0.74);
    g.strokeRect(s * 0.3, -s * 0.34, s * 0.2, s * 0.74);
    g.strokeRect(-s * 0.56, -s * 0.5, s * 1.12, s * 0.18);
    g.beginPath();
    g.arc(0, s * 0.12, s * 0.12, 0, Math.PI * 2);
    g.fill();
  } else {
    // stacked sheets: the form model
    for (let k = 1; k >= -1; k--) g.strokeRect(-s * 0.42 + k * s * 0.08, -s * 0.34 + k * s * 0.08, s * 0.8, s * 0.6);
    g.fillRect(-s * 0.28, -s * 0.18, s * 0.14, s * 0.14);
  }
}

function discTexture({ locked = false, glyphKind = null, num = '', tag = '' }) {
  return canvasTexture(256, 256, (g, w) => {
    const r = w * 0.46;
    g.translate(w / 2, w / 2);
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fillStyle = locked ? '#17150f' : glyphKind ? '#111114' : '#0d0d10';
    g.fill();
    g.lineWidth = locked ? 6 : glyphKind ? 3.5 : 2.5;
    g.strokeStyle = locked ? GOLD : glyphKind ? 'rgba(252, 183, 0, 0.6)' : 'rgba(239, 237, 232, 0.28)';
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (glyphKind) {
      g.save();
      g.translate(0, -r * 0.14);
      glyph(g, glyphKind, r * 0.95, locked ? GOLD : INK);
      g.restore();
      g.font = `500 ${Math.round(r * 0.24)}px ${MONO}`;
      g.fillStyle = locked ? GOLD : INK2;
      g.fillText(num, 0, r * 0.58);
    } else {
      g.font = `500 ${Math.round(r * 0.3)}px ${MONO}`;
      g.fillStyle = INK2;
      g.fillText(tag, 0, 0);
    }
  });
}

function labelTexture(text) {
  return canvasTexture(512, 72, (g, w, h) => {
    g.font = `500 30px ${MONO}`;
    g.fillStyle = GOLD;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text.toUpperCase(), w / 2, h / 2);
  });
}

function haloTexture() {
  return canvasTexture(256, 256, (g, w) => {
    const grad = g.createRadialGradient(w / 2, w / 2, w * 0.12, w / 2, w / 2, w / 2);
    grad.addColorStop(0, 'rgba(252, 183, 0, 0.42)');
    grad.addColorStop(0.55, 'rgba(252, 183, 0, 0.1)');
    grad.addColorStop(1, 'rgba(252, 183, 0, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, w);
  });
}

function reticleTexture() {
  return canvasTexture(256, 256, (g, w) => {
    g.translate(w / 2, w / 2);
    g.strokeStyle = GOLD;
    g.lineWidth = 5;
    for (let q = 0; q < 4; q++) {
      const a0 = q * (Math.PI / 2) + 0.25;
      g.beginPath();
      g.arc(0, 0, w * 0.44, a0, a0 + 0.55);
      g.stroke();
    }
  });
}

function auraTexture() {
  return canvasTexture(512, 512, (g, w) => {
    const grad = g.createRadialGradient(w / 2, w / 2, w * 0.03, w / 2, w / 2, w / 2);
    grad.addColorStop(0, 'rgba(252, 183, 0, 0.16)');
    grad.addColorStop(0.5, 'rgba(239, 237, 232, 0.04)');
    grad.addColorStop(1, 'rgba(10, 10, 11, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(239, 237, 232, 0.12)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(w / 2, w / 2, w * 0.345, 0, Math.PI * 2); // ring just outside the globe
    g.stroke();
  });
}

const sprite = (map, { additive = false } = {}) =>
  new THREE.Sprite(
    new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })
  );

export function createWorkGlobe() {
  const group = new THREE.Group();
  group.visible = false;
  let built = false;
  const disposables = [];

  // Faint geodesic constellation, brighter on the near side.
  const edgeGeo = new THREE.BufferGeometry().setFromPoints(EDGES.flatMap(([i, j]) => [ICO[i].clone().multiplyScalar(R), ICO[j].clone().multiplyScalar(R)]));
  const edgeMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: /* glsl */ `
      varying float vDepth;
      void main() {
        vec3 v = (modelViewMatrix * vec4(position, 1.0)).xyz;
        vec3 o = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vDepth = normalize(v - o).z;
        gl_Position = projectionMatrix * vec4(v, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vDepth;
      void main() {
        gl_FragColor = vec4(0.988, 0.718, 0.0, max(0.04, (vDepth + 1.0) * 0.16) * uOpacity);
      }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  edges.renderOrder = 0;
  group.add(edges);
  disposables.push(edgeGeo, edgeMat);

  let aura, halo, reticle;
  const nodes = []; // { sprite, dir, featured, idx, label?, texNormal?, texLocked? }

  const build = () => {
    if (built || workGlobe.items.length < FEATURED_COUNT) return;
    built = true;
    aura = sprite(auraTexture(), { additive: true });
    aura.scale.setScalar(R * 2 * 1.55);
    aura.renderOrder = -1;
    group.add(aura);
    halo = sprite(haloTexture(), { additive: true });
    reticle = sprite(reticleTexture());
    halo.renderOrder = 2;
    reticle.renderOrder = 3;
    group.add(halo, reticle);

    workGlobe.items.slice(0, FEATURED_COUNT).forEach((it, i) => {
      const num = String(i + 1).padStart(2, '0');
      const texNormal = discTexture({ glyphKind: GLYPHS[i], num });
      const texLocked = discTexture({ glyphKind: GLYPHS[i], num, locked: true });
      const s = sprite(texNormal);
      const label = sprite(labelTexture(it.name));
      group.add(s, label);
      nodes.push({ sprite: s, label, dir: ICO[FEATURED_VERTS[i]], featured: true, idx: i, texNormal, texLocked });
    });
    (workGlobe.repos || []).slice(0, REPO_VERTS.length).forEach((tag, k) => {
      const s = sprite(discTexture({ tag }));
      group.add(s);
      nodes.push({ sprite: s, dir: ICO[REPO_VERTS[k]], featured: false });
    });
  };

  const world = new THREE.Vector3();
  const view = new THREE.Vector3();
  const center = new THREE.Vector3();
  let lock = 0;

  /**
   * @param weight  0..1 visibility (globe formed and in the projects scene)
   * @param still   true when the globe has settled on a project (shows the lock and tether)
   */
  const update = ({ camera, parent, weight, still, time, dt, reduced }) => {
    build();
    group.visible = built && weight > 0.01;
    if (!group.visible) {
      workGlobe.anchor = null;
      return;
    }
    edgeMat.uniforms.uOpacity.value = weight;
    aura.material.opacity = weight;
    lock += ((still ? 1 : 0) - lock) * (1 - Math.exp(-8 * dt));

    parent.updateMatrixWorld();
    parent.getWorldPosition(center).applyMatrix4(camera.matrixWorldInverse);
    const pxPerUnit = window.innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    let anchor = null;

    nodes.forEach((n) => {
      world.copy(n.dir).multiplyScalar(R);
      n.sprite.position.copy(world);
      parent.localToWorld(world);
      view.copy(world).applyMatrix4(camera.matrixWorldInverse);
      const depth = view.clone().sub(center).normalize().z; // -1 back .. 1 front
      const d01 = Math.min(1, Math.max(0, (depth + 1) / 2));
      const isLocked = n.featured && n.idx === workGlobe.active;
      const base = n.featured ? 1.0 : 0.52;
      const size = base * (0.48 + d01 * 0.62) * (isLocked ? 1 + 0.18 * lock : 1);
      n.sprite.scale.setScalar(size);
      n.sprite.material.opacity = weight * (n.featured ? 0.14 + Math.pow(d01, 1.55) * 0.86 : 0.07 + Math.pow(d01, 1.8) * 0.68);
      n.sprite.renderOrder = depth < 0 ? 0 : 2;
      if (n.featured) {
        n.sprite.material.map = isLocked && lock > 0.5 ? n.texLocked : n.texNormal;
        n.label.position.copy(n.sprite.position);
        n.label.scale.set(1.6, 1.6 * (72 / 512), 1);
        n.label.center.set(0.5, 1 + (size * 0.62) / (1.6 * (72 / 512)));
        n.label.material.opacity = weight * Math.min(1, Math.max(0, (d01 - 0.62) * 3.1)) * (isLocked ? 1 : 0.55);
        n.label.renderOrder = 3;
      }
      if (isLocked) {
        halo.position.copy(n.sprite.position);
        reticle.position.copy(n.sprite.position);
        halo.scale.setScalar(size * 2.2);
        reticle.scale.setScalar(size * 1.32);
        const show = weight * lock * (d01 > 0.6 ? 1 : 0);
        halo.material.opacity = show;
        reticle.material.opacity = show * 0.8;
        reticle.material.rotation = reduced ? 0.4 : time * 0.45;
        // Screen position for the tether to the preview card.
        const ndc = world.clone().project(camera);
        const dist = -view.z;
        anchor = {
          x: ((ndc.x + 1) / 2) * window.innerWidth,
          y: ((1 - ndc.y) / 2) * window.innerHeight,
          r: ((size * parent.scale.x) / 2) * (pxPerUnit / dist),
          alpha: show,
        };
      }
    });
    workGlobe.anchor = anchor;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    group.traverse((o) => {
      if (o.isSprite) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    nodes.forEach((n) => {
      n.texNormal?.dispose();
      n.texLocked?.dispose();
    });
  };

  return { group, update, dispose };
}
