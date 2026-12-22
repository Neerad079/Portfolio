import * as THREE from 'three';
import { workGlobe } from '../lib/workGlobe';

/**
 * Selected Work globe overlay, attached directly to the particle sphere in ParticleField
 * (single WebGL context).
 *
 * InfiniteMenu-style geodesic constellation: the 12 corners of a regular icosahedron joined by
 * faint signal-gold lines. The 3 featured projects occupy well-separated corners; supporting
 * GitHub repos occupy the remaining corners. Textures are re-baked once web fonts load so every
 * disc & label renders in JetBrains Mono matching the rest of the portfolio.
 */

const R = 2.6; // particle globe radius in object space (see shapes.js)
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());

const EDGES = [];
for (let i = 0; i < ICO.length; i++) {
  for (let j = i + 1; j < ICO.length; j++) {
    if (ICO[i].distanceTo(ICO[j]) < 1.15) EDGES.push([i, j]);
  }
}

const FEATURED_VERTS = [5, 9, 2];
const REPO_VERTS = [0, 1, 3, 4, 6, 7, 8, 10, 11];
const GLYPHS = ['layers', 'cycle', 'pipeline'];

// Upper-left of the globe's front face on desktop, leaving breathing room for the bottom-right preview card.
const FRONT = new THREE.Vector3(-0.36, 0.31, 0.88).normalize();
const FRONT_REPO = new THREE.Vector3(-0.18, 0.14, 0.97).normalize();

const GOLD = '#fcb700';
const INK = '#efede8';
const INK2 = '#a6a49e';
const MONO = '"JetBrains Mono", ui-monospace, "SFMono-Regular", monospace';

export const FEATURED_COUNT = FEATURED_VERTS.length;
export const goalFor = (i) => new THREE.Quaternion().setFromUnitVectors(ICO[FEATURED_VERTS[i]], FRONT);
export const goalForRepo = (k) => new THREE.Quaternion().setFromUnitVectors(ICO[REPO_VERTS[k]], FRONT_REPO);
export const featuredDir = (i) => ICO[FEATURED_VERTS[i]];
export const repoDir = (k) => ICO[REPO_VERTS[k]];
export const REPO_SLOT_COUNT = REPO_VERTS.length;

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
  g.lineWidth = s * 0.068;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (kind === 'layers') {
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
    g.arc(0, -s * 0.3, s * 0.062, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 'cycle') {
    // An orbit with its four lifecycle states
    g.beginPath();
    g.arc(0, 0, s * 0.42, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 4; k++) {
      const a = (k + 0.5) * (Math.PI / 2);
      g.beginPath();
      g.arc(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42, s * 0.12, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // Pipeline: commit, build, deploy
    g.beginPath();
    g.arc(-s * 0.46, 0, s * 0.13, 0, Math.PI * 2);
    g.fill();
    g.strokeRect(-s * 0.17, -s * 0.17, s * 0.34, s * 0.34);
    g.beginPath();
    g.moveTo(-s * 0.33, 0);
    g.lineTo(-s * 0.17, 0);
    g.moveTo(s * 0.17, 0);
    g.lineTo(s * 0.58, 0);
    g.moveTo(s * 0.4, -s * 0.18);
    g.lineTo(s * 0.58, 0);
    g.lineTo(s * 0.4, s * 0.18);
    g.stroke();
  }
}

function discTexture({ locked = false, glyphKind = null, num = '', tag = '' }) {
  return canvasTexture(384, 384, (g, w) => {
    const r = w * 0.455;
    g.translate(w / 2, w / 2);
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fillStyle = locked ? '#17150f' : glyphKind ? '#111114' : '#0d0d10';
    g.fill();
    g.lineWidth = locked ? 8 : glyphKind ? 4.5 : 3.2;
    g.strokeStyle = locked ? GOLD : glyphKind ? 'rgba(252, 183, 0, 0.58)' : 'rgba(239, 237, 232, 0.28)';
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (glyphKind) {
      g.save();
      g.translate(0, -r * 0.14);
      glyph(g, glyphKind, r * 0.94, locked ? GOLD : INK);
      g.restore();
      g.font = `500 ${Math.round(r * 0.235)}px ${MONO}`;
      g.fillStyle = locked ? GOLD : INK2;
      g.fillText(num, 0, r * 0.57);
    } else {
      g.font = `500 ${Math.round(r * 0.27)}px ${MONO}`;
      g.fillStyle = locked ? GOLD : INK2;
      g.fillText(tag.toUpperCase(), 0, 1);
    }
  });
}

function labelTexture(text, locked = false) {
  return canvasTexture(512, 76, (g, w, h) => {
    g.font = `500 28px ${MONO}`;
    g.fillStyle = locked ? GOLD : INK;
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
  return canvasTexture(384, 384, (g, w) => {
    g.translate(w / 2, w / 2);
    g.strokeStyle = GOLD;
    g.lineWidth = 6.5;
    g.lineCap = 'round';
    for (let q = 0; q < 4; q++) {
      const a0 = q * (Math.PI / 2) + 0.26;
      g.beginPath();
      g.arc(0, 0, w * 0.445, a0, a0 + 0.56);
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
    g.strokeStyle = 'rgba(239, 237, 232, 0.11)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(w / 2, w / 2, w * 0.345, 0, Math.PI * 2);
    g.stroke();
  });
}

const makeSprite = (map, { additive = false } = {}) =>
  new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
  );

export function createWorkGlobe() {
  const group = new THREE.Group();
  group.visible = false;
  let built = false;
  let disposed = false;
  const disposables = [];

  // Faint geodesic constellation, brighter on the near hemisphere.
  const edgeGeo = new THREE.BufferGeometry().setFromPoints(
    EDGES.flatMap(([i, j]) => [ICO[i].clone().multiplyScalar(R), ICO[j].clone().multiplyScalar(R)])
  );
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
        gl_FragColor = vec4(0.988, 0.718, 0.0, max(0.04, (vDepth + 1.0) * 0.165) * uOpacity);
      }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  edges.renderOrder = 0;
  group.add(edges);
  disposables.push(edgeGeo, edgeMat);

  let aura;
  let halo;
  let reticle;
  const nodes = [];

  const bakeNodeTextures = () => {
    nodes.forEach((n) => {
      const oldNormal = n.texNormal;
      const oldLocked = n.texLocked;
      const oldLblNormal = n.lblNormal;
      const oldLblLocked = n.lblLocked;
      if (n.featured) {
        const num = String(n.idx + 1).padStart(2, '0');
        n.texNormal = discTexture({ glyphKind: GLYPHS[n.idx], num });
        n.texLocked = discTexture({ glyphKind: GLYPHS[n.idx], num, locked: true });
        n.lblNormal = labelTexture(n.name, false);
        n.lblLocked = labelTexture(n.name, true);
        n.sprite.material.map = n.sprite.material.map === oldLocked ? n.texLocked : n.texNormal;
        n.label.material.map = n.label.material.map === oldLblLocked ? n.lblLocked : n.lblNormal;
        n.label.material.needsUpdate = true;
      } else {
        n.texNormal = discTexture({ tag: n.repo.tag });
        n.texLocked = discTexture({ tag: n.repo.tag, locked: true });
        n.sprite.material.map = n.sprite.material.map === oldLocked ? n.texLocked : n.texNormal;
      }
      n.sprite.material.needsUpdate = true;
      oldNormal?.dispose();
      oldLocked?.dispose();
      oldLblNormal?.dispose();
      oldLblLocked?.dispose();
    });
  };

  const build = () => {
    if (built || workGlobe.items.length < FEATURED_COUNT) return;
    built = true;
    aura = makeSprite(auraTexture(), { additive: true });
    aura.scale.setScalar(R * 2 * 1.55);
    aura.renderOrder = -1;
    group.add(aura);

    halo = makeSprite(haloTexture(), { additive: true });
    reticle = makeSprite(reticleTexture());
    halo.renderOrder = 2;
    reticle.renderOrder = 3;
    group.add(halo, reticle);

    workGlobe.items.slice(0, FEATURED_COUNT).forEach((it, i) => {
      const num = String(i + 1).padStart(2, '0');
      const texNormal = discTexture({ glyphKind: GLYPHS[i], num });
      const texLocked = discTexture({ glyphKind: GLYPHS[i], num, locked: true });
      const lblNormal = labelTexture(it.name, false);
      const lblLocked = labelTexture(it.name, true);
      const s = makeSprite(texNormal);
      const label = makeSprite(lblNormal);
      group.add(s, label);
      nodes.push({
        sprite: s,
        label,
        dir: ICO[FEATURED_VERTS[i]],
        featured: true,
        idx: i,
        name: it.name,
        texNormal,
        texLocked,
        lblNormal,
        lblLocked,
      });
    });

    (workGlobe.repos || []).slice(0, REPO_VERTS.length).forEach((repo, k) => {
      const texNormal = discTexture({ tag: repo.tag });
      const texLocked = discTexture({ tag: repo.tag, locked: true });
      const s = makeSprite(texNormal);
      group.add(s);
      nodes.push({
        sprite: s,
        dir: ICO[REPO_VERTS[k]],
        featured: false,
        idx: k,
        repo,
        texNormal,
        texLocked,
      });
    });

    // Re-bake sprites once JetBrains Mono finishes loading so labels never fall back to system mono.
    document.fonts?.ready.then(() => {
      if (!disposed && built) bakeNodeTextures();
    });
  };

  const world = new THREE.Vector3();
  const view = new THREE.Vector3();
  const center = new THREE.Vector3();
  const ndc = new THREE.Vector3();
  const relView = new THREE.Vector3();
  let lock = 0;

  const update = ({ camera, parent, weight, still, time, dt, reduced }) => {
    build();
    group.visible = built && weight > 0.01;
    if (!group.visible) {
      workGlobe.anchor = null;
      workGlobe.hitNodes = [];
      return;
    }

    edgeMat.uniforms.uOpacity.value = weight;
    aura.material.opacity = weight;
    const hasRepoFocus = workGlobe.focusRepoIdx >= 0 && workGlobe.showRepos;
    lock += ((still && !hasRepoFocus ? 1 : 0) - lock) * (1 - Math.exp(-8 * dt));

    parent.updateMatrixWorld();
    parent.getWorldPosition(center).applyMatrix4(camera.matrixWorldInverse);
    const pxPerUnit = window.innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));

    let anchor = null;
    const hits = [];

    nodes.forEach((n) => {
      if (!n.featured && !workGlobe.showRepos) {
        n.sprite.visible = false;
        return;
      }
      n.sprite.visible = true;

      world.copy(n.dir).multiplyScalar(R);
      n.sprite.position.copy(world);
      parent.localToWorld(world);
      view.copy(world).applyMatrix4(camera.matrixWorldInverse);
      const depth = relView.copy(view).sub(center).normalize().z; // -1 back .. +1 front
      const d01 = Math.min(1, Math.max(0, (depth + 1) / 2));

      const isLockedFeat = n.featured && n.idx === workGlobe.active && !hasRepoFocus;
      const isFocusedRepo = !n.featured && hasRepoFocus && n.idx === workGlobe.focusRepoIdx;
      const base = n.featured ? 1.02 : 0.54;
      const size = base * (0.48 + d01 * 0.62) * (isLockedFeat ? 1 + 0.18 * lock : isFocusedRepo ? 1.24 : 1);

      n.sprite.scale.setScalar(size);
      n.sprite.material.opacity =
        weight *
        (n.featured
          ? 0.14 + Math.pow(d01, 1.55) * 0.86
          : isFocusedRepo
            ? 0.96
            : 0.08 + Math.pow(d01, 1.75) * 0.72);
      n.sprite.renderOrder = depth < 0 ? 0 : 2;

      // Project screen position for click hit-testing & tether.
      ndc.copy(world).project(camera);
      const sx = ((ndc.x + 1) / 2) * window.innerWidth;
      const sy = ((1 - ndc.y) / 2) * window.innerHeight;
      const sr = ((size * parent.scale.x) / 2) * (pxPerUnit / Math.max(-view.z, 0.1));

      if (depth > -0.05) {
        hits.push({
          type: n.featured ? 'featured' : 'repo',
          idx: n.idx,
          x: sx,
          y: sy,
          r: Math.max(sr, n.featured ? 28 : 18),
          depth,
          repo: n.repo || null,
        });
      }

      if (n.featured) {
        const useGold = isLockedFeat && lock > 0.4;
        n.sprite.material.map = useGold ? n.texLocked : n.texNormal;
        n.label.position.copy(n.sprite.position);
        n.label.scale.set(1.65, 1.65 * (76 / 512), 1);
        n.label.center.set(0.5, 1 + (size * 0.64) / (1.65 * (76 / 512)));
        n.label.material.map = useGold ? n.lblLocked : n.lblNormal;
        n.label.material.opacity = weight * Math.min(1, Math.max(0, (d01 - 0.6) * 3.0)) * (isLockedFeat ? 1 : 0.62);
        n.label.renderOrder = 3;
      } else {
        n.sprite.material.map = isFocusedRepo ? n.texLocked : n.texNormal;
      }

      if (isLockedFeat) {
        halo.position.copy(n.sprite.position);
        reticle.position.copy(n.sprite.position);
        halo.scale.setScalar(size * 2.25);
        reticle.scale.setScalar(size * 1.32);
        const show = weight * lock * (d01 > 0.58 ? 1 : 0);
        halo.material.opacity = show;
        reticle.material.opacity = show * 0.85;
        reticle.material.rotation = reduced ? 0.4 : time * 0.45;
        anchor = { x: sx, y: sy, r: sr, alpha: show };
      } else if (isFocusedRepo) {
        halo.position.copy(n.sprite.position);
        reticle.position.copy(n.sprite.position);
        halo.scale.setScalar(size * 2.1);
        reticle.scale.setScalar(size * 1.36);
        halo.material.opacity = weight * 0.7;
        reticle.material.opacity = weight * 0.75;
        reticle.material.rotation = reduced ? 0.4 : time * 0.6;
      }
    });

    if (!anchor && !hasRepoFocus) {
      halo.material.opacity = 0;
      reticle.material.opacity = 0;
    }

    hits.sort((a, b) => b.depth - a.depth);
    workGlobe.anchor = anchor;
    workGlobe.hitNodes = hits;
  };

  const dispose = () => {
    disposed = true;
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
      n.lblNormal?.dispose();
      n.lblLocked?.dispose();
    });
  };

  return { group, update, dispose };
}
