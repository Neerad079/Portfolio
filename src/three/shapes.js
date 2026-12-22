import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * NR monogram drawn on a 66 x 50 grid (same coordinates as the SVG mark).
 * N's right stem doubles as R's spine.
 */
export const NR_PIECES = {
  nLeft: [[0, 0], [10, 0], [10, 50], [0, 50]],
  nDiag: [[10, 0], [20, 0], [30, 50], [20, 50]],
  spine: [[30, 0], [40, 0], [40, 50], [30, 50]],
  bowl: [[40, 0], [62, 0], [62, 28], [40, 28]],
  bowlHole: [[40, 9], [52, 9], [52, 19], [40, 19]],
  leg: [[44, 28], [54, 28], [66, 50], [56, 50]],
};

// Grid units -> world units. 50 grid units tall == 5 world units tall, centred on origin.
const toWorld = ([x, y]) => [x / 10 - 3.3, (50 - y) / 10 - 2.5];

function shapeFrom(points) {
  const s = new THREE.Shape();
  points.map(toWorld).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

function extrude(shape, depth) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  g.deleteAttribute('uv');
  return g.toNonIndexed();
}

export function buildNRGeometry(depth = 1.2) {
  const bowl = shapeFrom(NR_PIECES.bowl);
  const hole = new THREE.Path();
  NR_PIECES.bowlHole.map(toWorld).forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y)));
  hole.closePath();
  bowl.holes.push(hole);
  const shapes = [
    shapeFrom(NR_PIECES.nLeft),
    shapeFrom(NR_PIECES.nDiag),
    shapeFrom(NR_PIECES.spine),
    bowl,
    shapeFrom(NR_PIECES.leg),
  ];
  return mergeGeometries(shapes.map((s) => extrude(s, depth)));
}

function sampleSurface(geometry, count, jitter = 0) {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geometry)).build();
  const out = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    sampler.sample(v);
    out[i * 3] = v.x + (Math.random() - 0.5) * jitter;
    out[i * 3 + 1] = v.y + (Math.random() - 0.5) * jitter;
    out[i * 3 + 2] = v.z + (Math.random() - 0.5) * jitter;
  }
  return out;
}

/** Four stacked slabs: Controller / Service / Repository / Database. ~5 units tall. */
function stackTargets(count) {
  const slabs = [];
  for (let i = 0; i < 4; i++) {
    const w = 5.2 - i * 0.25;
    const g = new THREE.BoxGeometry(w, 0.22, w * 0.62).toNonIndexed();
    g.deleteAttribute('uv');
    g.translate(0, 2.25 - i * 1.5, 0);
    slabs.push(g);
  }
  return sampleSurface(mergeGeometries(slabs), count, 0.04);
}

/** Fibonacci sphere with a few satellites flung outward, reads as a network. */
function globeTargets(count) {
  const out = new Float32Array(count * 3);
  const golden = Math.PI * (1 + Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const k = i + 0.5;
    const phi = Math.acos(1 - (2 * k) / count);
    const th = golden * k;
    const r = 2.6 + (Math.random() < 0.05 ? Math.random() * 1.2 : (Math.random() - 0.5) * 0.04);
    out[i * 3] = r * Math.sin(phi) * Math.cos(th);
    out[i * 3 + 1] = r * Math.cos(phi);
    out[i * 3 + 2] = r * Math.sin(phi) * Math.sin(th);
  }
  return out;
}

/** Loose tilted dust ring. Used for the About section. */
function ringTargets(count) {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spread = Math.pow(Math.random(), 2) * 0.9;
    const r = 2.4 + (Math.random() - 0.5) * spread * 2;
    out[i * 3] = Math.cos(a) * r;
    out[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.6;
    out[i * 3 + 2] = Math.sin(a) * r;
  }
  return out;
}

/** A ring with a dense core: an orbit. Used for Experience (Orbit was built there). */
function orbitTargets(count) {
  const out = new Float32Array(count * 3);
  const coreCount = Math.floor(count * 0.28);
  for (let i = 0; i < count; i++) {
    if (i < coreCount) {
      // Fuzzy sphere core
      const u = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = 0.75 * Math.cbrt(Math.random());
      const s = Math.sqrt(1 - u * u);
      out[i * 3] = r * s * Math.cos(a);
      out[i * 3 + 1] = r * u;
      out[i * 3 + 2] = r * s * Math.sin(a);
    } else {
      const a = Math.random() * Math.PI * 2;
      const r = 2.1 + (Math.random() - 0.5) * 0.18;
      out[i * 3] = Math.cos(a) * r;
      out[i * 3 + 1] = (Math.random() - 0.5) * 0.06;
      out[i * 3 + 2] = Math.sin(a) * r;
    }
  }
  return out;
}

/** Soft gaussian nebula. Used for About. */
function cloudTargets(count) {
  const out = new Float32Array(count * 3);
  const gauss = () => {
    let u = 0;
    let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  for (let i = 0; i < count; i++) {
    out[i * 3] = gauss() * 1.6;
    out[i * 3 + 1] = gauss() * 0.9;
    out[i * 3 + 2] = gauss() * 1.2;
  }
  return out;
}

const inside = (poly, x, y) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};

/** Random points on the flat mark in grid units, centred on 0,0 (x, y pairs). Where the intro's particles start. */
export function flatMarkPoints(count) {
  const { bowlHole, ...solid } = NR_PIECES;
  const pieces = Object.values(solid);
  const out = new Float32Array(count * 2);
  for (let i = 0; i < count; ) {
    const x = Math.random() * 66;
    const y = Math.random() * 50;
    if (inside(bowlHole, x, y) || !pieces.some((p) => inside(p, x, y))) continue;
    out[i * 2] = x - 33;
    out[i * 2 + 1] = y - 25;
    i++;
  }
  return out;
}

export function buildTargets(count) {
  return {
    nr: sampleSurface(buildNRGeometry(1.2), count, 0.015),
    ring: ringTargets(count),
    orbit: orbitTargets(count),
    cloud: cloudTargets(count),
    stack: stackTargets(count),
    globe: globeTargets(count),
  };
}
