import { describe, expect, it } from 'vitest';
import {
  buildBeeParts,
  buildCerebellum,
  buildCortexZones,
  buildInternals,
  buildNetworkLayout,
  buildOctopusParts,
  zoneForDirection,
} from '../three/geometry.js';
import { TOPOLOGY_ZONES } from '../data/species.js';

describe('procedural geometry', () => {
  it('partitions the cortex into every cortical zone', () => {
    const zones = buildCortexZones({ widthSegments: 32, heightSegments: 24 });
    const cortical = TOPOLOGY_ZONES.vertebrate.filter(
      (z) => !['cerebellum', 'brainstem', 'tectum', 'olfactory'].includes(z),
    );
    expect(Object.keys(zones).sort()).toEqual([...cortical].sort());
  });

  it('gives each zone geometry a usable gyrification morph target', () => {
    const zones = buildCortexZones({ widthSegments: 32, heightSegments: 24 });
    for (const [zone, { geometry, centroid }] of Object.entries(zones)) {
      expect(geometry.attributes.position.count, zone).toBeGreaterThan(30);
      expect(geometry.morphAttributes.position).toHaveLength(1);
      expect(geometry.morphAttributes.normal).toHaveLength(1);
      expect(geometry.morphAttributes.position[0].count).toBe(geometry.attributes.position.count);
      expect(geometry.morphTargetsRelative).toBe(false);
      expect(Number.isFinite(centroid.x)).toBe(true);
      expect(centroid.length()).toBeGreaterThan(0.1);
    }
  });

  it('displaces the morph target without collapsing the mesh', () => {
    const { frontal } = buildCortexZones({ widthSegments: 32, heightSegments: 24 });
    const base = frontal.geometry.attributes.position;
    const folded = frontal.geometry.morphAttributes.position[0];
    let maxDelta = 0;
    for (let i = 0; i < base.count; i += 1) {
      maxDelta = Math.max(maxDelta, Math.abs(base.getX(i) - folded.getX(i)));
    }
    expect(maxDelta).toBeGreaterThan(0.001);
    expect(maxDelta).toBeLessThan(0.2);
  });

  it('classifies directions into exactly one zone each', () => {
    const samples = [
      [0, 0, 1],
      [0, 0, -1],
      [0, 1, 0],
      [0, -1, 0],
      [1, 0.3, 0],
    ];
    for (const [x, y, z] of samples) {
      const zone = zoneForDirection({ x, y, z });
      expect(TOPOLOGY_ZONES.vertebrate).toContain(zone);
    }
  });

  it('builds the alternate topologies and internal structures', () => {
    expect(buildCerebellum().attributes.position.count).toBeGreaterThan(100);
    expect(Object.keys(buildInternals()).sort()).toEqual([
      'callosum',
      'hippocampus',
      'thalamus',
      'ventricle',
    ]);

    const octopus = buildOctopusParts();
    expect(octopus.arms).toHaveLength(8);
    expect(octopus.beadPositions.length).toBeGreaterThan(20);

    const bee = buildBeeParts();
    expect(bee.antenna).toHaveLength(2);

    const network = buildNetworkLayout();
    expect(new Set(network.layers.map((l) => l.zone))).toEqual(
      new Set(TOPOLOGY_ZONES.network),
    );
    expect(network.edgeGeometry.attributes.position.count % 2).toBe(0);
  });
});
