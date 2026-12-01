import * as THREE from 'three';

/**
 * Procedural geometry builders for NeuroAtlas.
 *
 * The cortex is generated once as a high-resolution sphere, then partitioned
 * triangle-by-triangle into anatomical zones. Each zone becomes its own
 * BufferGeometry so it can be raycast, highlighted and clipped independently,
 * while the shared source sphere keeps the gyral pattern continuous across seams.
 *
 * Gyrification is shipped as a morph target rather than a vertex shader so that
 * normals (and therefore lighting) stay correct at every fold depth.
 */

const FOLD_AMPLITUDE = 0.085;

/** Classify a unit direction on the cortical sphere into an anatomical zone. */
export function zoneForDirection(d) {
  if (d.z < -0.55) return 'occipital';
  if (d.y < -0.25) return 'temporal';
  if (d.z > 0.5) return 'frontal';
  if (d.y > 0.5 && d.z > -0.2) return 'motor';
  return 'parietal';
}

/** Deterministic gyral field — continuous, seam-free, and cheap. */
function gyralField(x, y, z) {
  const a = Math.sin(x * 11.5) * Math.cos(y * 10.9) * Math.sin(z * 11.9);
  const b = Math.sin(y * 19.3 + z * 5.7) * 0.42;
  const c = Math.cos(x * 7.1 + y * 8.6) * 0.28;
  return THREE.MathUtils.clamp((a + b + c) / 1.6, -1, 1);
}

/**
 * Build one BufferGeometry per cortical zone.
 *
 * Normals are taken from the *indexed* sphere (analytic for the smooth state,
 * averaged for the folded state) before expanding to non-indexed triangles —
 * computing them after expansion would give flat per-face shading and the
 * cortex would read as a low-poly shell.
 *
 * @returns {Record<string, {geometry: THREE.BufferGeometry, centroid: THREE.Vector3}>}
 */
export function buildCortexZones({ widthSegments = 96, heightSegments = 72 } = {}) {
  const base = new THREE.SphereGeometry(1, widthSegments, heightSegments);

  const foldedIndexed = base.clone();
  const foldedPos = foldedIndexed.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < foldedPos.count; i += 1) {
    v.fromBufferAttribute(foldedPos, i);
    const amp = 1 + gyralField(v.x, v.y, v.z) * FOLD_AMPLITUDE;
    foldedPos.setXYZ(i, v.x * amp, v.y * amp, v.z * amp);
  }
  foldedPos.needsUpdate = true;
  foldedIndexed.computeVertexNormals();

  const smooth = base.toNonIndexed();
  const folded = foldedIndexed.toNonIndexed();
  base.dispose();
  foldedIndexed.dispose();

  const sPos = smooth.attributes.position.array;
  const sNor = smooth.attributes.normal.array;
  const sUv = smooth.attributes.uv.array;
  const fPos = folded.attributes.position.array;
  const fNor = folded.attributes.normal.array;
  const vertexCount = smooth.attributes.position.count;

  // Bucket triangles by zone using the triangle centroid.
  const buckets = new Map();
  const centroid = new THREE.Vector3();
  for (let t = 0; t < vertexCount; t += 3) {
    centroid.set(
      (sPos[t * 3] + sPos[(t + 1) * 3] + sPos[(t + 2) * 3]) / 3,
      (sPos[t * 3 + 1] + sPos[(t + 1) * 3 + 1] + sPos[(t + 2) * 3 + 1]) / 3,
      (sPos[t * 3 + 2] + sPos[(t + 1) * 3 + 2] + sPos[(t + 2) * 3 + 2]) / 3,
    );
    const zone = zoneForDirection(centroid.clone().normalize());
    if (!buckets.has(zone)) buckets.set(zone, []);
    buckets.get(zone).push(t);
  }

  const out = {};
  for (const [zone, triangleStarts] of buckets) {
    const count = triangleStarts.length * 3;
    const pos = new Float32Array(count * 3);
    const nor = new Float32Array(count * 3);
    const mPos = new Float32Array(count * 3);
    const mNor = new Float32Array(count * 3);
    const uv = new Float32Array(count * 2);
    const zoneCentroid = new THREE.Vector3();

    let w = 0;
    for (const start of triangleStarts) {
      for (let k = 0; k < 3; k += 1) {
        const src = (start + k) * 3;
        const dst = w * 3;
        pos[dst] = sPos[src];
        pos[dst + 1] = sPos[src + 1];
        pos[dst + 2] = sPos[src + 2];
        nor[dst] = sNor[src];
        nor[dst + 1] = sNor[src + 1];
        nor[dst + 2] = sNor[src + 2];
        mPos[dst] = fPos[src];
        mPos[dst + 1] = fPos[src + 1];
        mPos[dst + 2] = fPos[src + 2];
        mNor[dst] = fNor[src];
        mNor[dst + 1] = fNor[src + 1];
        mNor[dst + 2] = fNor[src + 2];
        uv[w * 2] = sUv[(start + k) * 2];
        uv[w * 2 + 1] = sUv[(start + k) * 2 + 1];
        zoneCentroid.x += sPos[src];
        zoneCentroid.y += sPos[src + 1];
        zoneCentroid.z += sPos[src + 2];
        w += 1;
      }
    }
    zoneCentroid.divideScalar(count);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.morphAttributes.position = [new THREE.BufferAttribute(mPos, 3)];
    geometry.morphAttributes.normal = [new THREE.BufferAttribute(mNor, 3)];
    geometry.morphTargetsRelative = false;
    geometry.computeBoundingSphere();

    out[zone] = { geometry, centroid: zoneCentroid };
  }

  smooth.dispose();
  folded.dispose();
  return out;
}

/** Striated cerebellum — fine parallel folia pressed into a squashed sphere. */
export function buildCerebellum() {
  const geo = new THREE.SphereGeometry(0.62, 48, 36);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const ridge = Math.sin(v.y * 46) * 0.016 + Math.sin(v.x * 18) * 0.006;
    v.multiplyScalar(1 + ridge / 0.62);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  geo.scale(1.25, 0.72, 0.88);
  return geo;
}

/** Tapered brainstem with a slight pontine bulge. */
export function buildBrainstem() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.45, 0.12),
    new THREE.Vector3(0, 0.1, 0.02),
    new THREE.Vector3(0, -0.3, -0.08),
    new THREE.Vector3(0, -0.72, -0.2),
  ]);
  return new THREE.TubeGeometry(curve, 36, 0.2, 20, false);
}

/** Paired optic tectum / superior colliculus bumps. */
export function buildTectumPair() {
  const geo = new THREE.SphereGeometry(0.3, 28, 20);
  geo.scale(1, 0.85, 1.05);
  return geo;
}

/** Olfactory bulb, mirrored left and right at the rostral pole. */
export function buildOlfactoryBulb() {
  const geo = new THREE.SphereGeometry(0.22, 24, 18);
  geo.scale(0.85, 0.8, 1.5);
  return geo;
}

/** Internal structures revealed by the cross-section clipping plane. */
export function buildInternals() {
  const callosum = new THREE.TorusGeometry(0.62, 0.075, 14, 48, Math.PI * 1.15);
  callosum.rotateY(Math.PI / 2);
  callosum.rotateZ(-Math.PI * 0.42);

  const hippoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, -0.18, 0.46),
    new THREE.Vector3(0.3, -0.34, 0.1),
    new THREE.Vector3(0.34, -0.26, -0.3),
    new THREE.Vector3(0.2, -0.05, -0.55),
  ]);
  const hippocampus = new THREE.TubeGeometry(hippoCurve, 40, 0.072, 14, false);

  const ventricle = new THREE.SphereGeometry(0.2, 22, 16);
  ventricle.scale(0.6, 0.85, 1.7);

  const thalamus = new THREE.SphereGeometry(0.2, 24, 18);
  thalamus.scale(1, 0.85, 1.15);

  return { callosum, hippocampus, ventricle, thalamus };
}

/** Octopus: central ring brain, huge optic lobes, eight ganglionated arms. */
export function buildOctopusParts() {
  const central = new THREE.TorusGeometry(0.42, 0.2, 20, 40);
  central.rotateX(Math.PI / 2);

  const optic = new THREE.SphereGeometry(0.42, 32, 24);
  optic.scale(1, 1.05, 0.78);

  const arms = [];
  const beads = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const points = [];
    for (let s = 0; s <= 6; s += 1) {
      const t = s / 6;
      const radius = 0.45 + t * 1.5;
      const twist = angle + t * 1.1;
      points.push(
        new THREE.Vector3(
          Math.cos(twist) * radius,
          -0.25 - t * 0.85 + Math.sin(t * Math.PI) * 0.35,
          Math.sin(twist) * radius,
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(points);
    arms.push(new THREE.TubeGeometry(curve, 44, 0.075, 10, false));
    for (let b = 1; b <= 5; b += 1) {
      beads.push(curve.getPoint(b / 5.5));
    }
  }
  const bead = new THREE.SphereGeometry(0.058, 12, 10);
  return { central, optic, arms, bead, beadPositions: beads };
}

/** Honey bee: paired mushroom bodies, dominant optic lobes, antennal lobes. */
export function buildBeeParts() {
  const calyx = new THREE.CylinderGeometry(0.3, 0.12, 0.46, 24, 1, false);
  const peduncle = new THREE.CylinderGeometry(0.075, 0.075, 0.5, 14);
  const optic = new THREE.SphereGeometry(0.4, 30, 22);
  optic.scale(0.78, 1.18, 0.78);
  const antennal = new THREE.SphereGeometry(0.19, 22, 16);
  const antennaCurve = (side) =>
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.22, -0.42, 0.3),
      new THREE.Vector3(side * 0.5, -0.5, 0.85),
      new THREE.Vector3(side * 0.95, -0.3, 1.25),
    ]);
  const antenna = [-1, 1].map((s) => new THREE.TubeGeometry(antennaCurve(s), 28, 0.035, 8, false));
  return { calyx, peduncle, optic, antennal, antenna };
}

/**
 * Artificial network: instanced node layers plus edge line segments.
 * Returns layer descriptors with positions so the scene can instance them.
 */
export function buildNetworkLayout() {
  const layers = [
    { zone: 'input', count: 16, z: 1.35, cols: 4, spread: 0.68 },
    { zone: 'hidden', count: 25, z: 0.45, cols: 5, spread: 0.92 },
    { zone: 'hidden', count: 25, z: -0.45, cols: 5, spread: 0.92 },
    { zone: 'output', count: 9, z: -1.35, cols: 3, spread: 0.52 },
  ];

  const built = layers.map((layer) => {
    const positions = [];
    const rows = Math.ceil(layer.count / layer.cols);
    for (let i = 0; i < layer.count; i += 1) {
      const col = i % layer.cols;
      const row = Math.floor(i / layer.cols);
      positions.push(
        new THREE.Vector3(
          (col / Math.max(1, layer.cols - 1) - 0.5) * layer.spread * 2,
          (row / Math.max(1, rows - 1) - 0.5) * layer.spread * 2,
          layer.z,
        ),
      );
    }
    return { ...layer, positions };
  });

  const edges = [];
  for (let l = 0; l < built.length - 1; l += 1) {
    const from = built[l].positions;
    const to = built[l + 1].positions;
    for (let i = 0; i < from.length; i += 1) {
      // Sparse deterministic wiring keeps the edge count readable.
      for (let k = 0; k < 3; k += 1) {
        const target = to[(i * 3 + k * 7) % to.length];
        edges.push(from[i].x, from[i].y, from[i].z, target.x, target.y, target.z);
      }
    }
  }

  const edgeGeometry = new THREE.BufferGeometry();
  edgeGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(edges), 3));

  return { layers: built, edgeGeometry, nodeGeometry: new THREE.IcosahedronGeometry(0.075, 1) };
}

/** Holographic containment shell. */
export function buildHoloCage() {
  return new THREE.IcosahedronGeometry(1.78, 2);
}
