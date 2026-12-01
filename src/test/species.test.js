import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SPECIES_ID,
  SPECIES_DATA,
  SPECIES_LIST,
  TOPOLOGY_ZONES,
  regionForZone,
  zonesForRegion,
} from '../data/species.js';

const HEX = /^#[0-9a-f]{6}$/i;

describe('species matrix', () => {
  it('ships the full 14-taxon roster with a valid default', () => {
    expect(SPECIES_LIST).toHaveLength(14);
    expect(SPECIES_DATA[DEFAULT_SPECIES_ID]).toBeDefined();
  });

  it('keys match ids and ids are unique', () => {
    for (const [key, species] of Object.entries(SPECIES_DATA)) {
      expect(species.id).toBe(key);
    }
    expect(new Set(SPECIES_LIST.map((s) => s.id)).size).toBe(SPECIES_LIST.length);
  });

  it.each(SPECIES_LIST.map((s) => [s.id, s]))('%s carries every required field', (_id, species) => {
    for (const field of [
      'name',
      'commonName',
      'clade',
      'tagline',
      'topology',
      'weight',
      'neurons',
      'neuronBasis',
      'ratio',
      'lifespan',
      'specialty',
    ]) {
      expect(species[field], `${species.id}.${field}`).toBeTruthy();
    }
    expect(species.color).toMatch(HEX);
    expect(TOPOLOGY_ZONES[species.topology]).toBeDefined();
    expect(species.cogIndex).toBeGreaterThan(0);
    expect(species.cogIndex).toBeLessThanOrEqual(100);
  });

  it.each(SPECIES_LIST.map((s) => [s.id, s]))('%s regions cover exactly its topology zones', (_id, species) => {
    const required = new Set(TOPOLOGY_ZONES[species.topology]);
    const covered = new Set(species.regions.flatMap((r) => r.zones));
    expect([...required].filter((z) => !covered.has(z))).toEqual([]);
    expect([...covered].filter((z) => !required.has(z))).toEqual([]);
  });

  it.each(SPECIES_LIST.map((s) => [s.id, s]))('%s regions are well formed', (_id, species) => {
    expect(species.regions.length).toBeGreaterThanOrEqual(3);
    expect(new Set(species.regions.map((r) => r.id)).size).toBe(species.regions.length);
    for (const region of species.regions) {
      expect(region.name).toBeTruthy();
      expect(region.function.length).toBeGreaterThan(10);
      expect(region.dominance).toBeGreaterThan(0);
      expect(region.dominance).toBeLessThanOrEqual(100);
      expect(region.zones.length).toBeGreaterThan(0);
    }
  });

  it.each(SPECIES_LIST.map((s) => [s.id, s]))('%s capability indices stay in range', (_id, species) => {
    for (const [key, value] of Object.entries(species.indices)) {
      expect(value, `${species.id}.indices.${key}`).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });

  it('never maps one zone to two regions of the same species', () => {
    for (const species of SPECIES_LIST) {
      const seen = new Set();
      for (const region of species.regions) {
        for (const zone of region.zones) {
          expect(seen.has(zone), `${species.id} duplicates zone ${zone}`).toBe(false);
          seen.add(zone);
        }
      }
    }
  });

  it('resolves zones back to regions in both directions', () => {
    for (const species of SPECIES_LIST) {
      for (const zone of TOPOLOGY_ZONES[species.topology]) {
        const region = regionForZone(species, zone);
        expect(region, `${species.id}/${zone}`).not.toBeNull();
        expect(zonesForRegion(species, region.id)).toContain(zone);
      }
    }
  });

  it('returns null for unknown input rather than throwing', () => {
    expect(regionForZone(null, 'frontal')).toBeNull();
    expect(regionForZone(SPECIES_DATA.human, 'nonsense')).toBeNull();
    expect(zonesForRegion(SPECIES_DATA.human, 'nonsense')).toEqual([]);
  });

  it('marks the synthetic control as the only taxon without biological metrics', () => {
    const synthetic = SPECIES_LIST.filter((s) => s.synthetic);
    expect(synthetic.map((s) => s.id)).toEqual(['ai']);
    expect(synthetic[0].neuronCount).toBeNull();
    for (const species of SPECIES_LIST.filter((s) => !s.synthetic)) {
      expect(species.neuronCount, species.id).toBeGreaterThan(0);
      expect(species.brainMassG, species.id).toBeGreaterThan(0);
      expect(species.ratioValue, species.id).toBeGreaterThan(0);
      expect(species.lifespanYears, species.id).toBeGreaterThan(0);
    }
  });
});
