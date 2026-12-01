import { describe, expect, it } from 'vitest';
import { STIMULI, STIMULI_BY_ID, chainForSpecies, latencyFor } from '../data/stimuli.js';
import { SPECIES_LIST, TOPOLOGY_ZONES } from '../data/species.js';

describe('stimulus simulator', () => {
  it('defines five stimuli with unique ids and colours', () => {
    expect(STIMULI).toHaveLength(5);
    expect(new Set(STIMULI.map((s) => s.id)).size).toBe(5);
    for (const stimulus of STIMULI) {
      expect(STIMULI_BY_ID[stimulus.id]).toBe(stimulus);
      expect(stimulus.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(stimulus.origin).toHaveLength(3);
      expect(stimulus.baseLatency).toBeGreaterThan(0);
      expect(stimulus.blurb.length).toBeGreaterThan(20);
    }
  });

  it('produces a chain of real zones for every species and stimulus', () => {
    for (const species of SPECIES_LIST) {
      const valid = new Set(TOPOLOGY_ZONES[species.topology]);
      for (const stimulus of STIMULI) {
        const chain = chainForSpecies(stimulus, species);
        expect(chain.length, `${species.id}/${stimulus.id}`).toBeGreaterThan(0);
        for (const zone of chain) {
          expect(valid.has(zone), `${species.id}/${stimulus.id} -> ${zone}`).toBe(true);
        }
      }
    }
  });

  it('scales latency by the per-species sensory profile', () => {
    const cat = SPECIES_LIST.find((s) => s.id === 'cat');
    const snake = SPECIES_LIST.find((s) => s.id === 'snake');
    const visual = STIMULI_BY_ID.visual;
    expect(latencyFor(visual, cat)).toBeLessThan(visual.baseLatency);
    expect(latencyFor(STIMULI_BY_ID.auditory, snake)).toBeGreaterThan(
      STIMULI_BY_ID.auditory.baseLatency,
    );
  });

  it('reports unusable channels as null instead of a fake number', () => {
    const whale = SPECIES_LIST.find((s) => s.id === 'whale');
    expect(latencyFor(STIMULI_BY_ID.olfactory, whale)).toBeNull();
    expect(latencyFor(null, whale)).toBeNull();
    expect(chainForSpecies(null, whale)).toEqual([]);
  });

  it('makes the threat reflex the fastest arc for every taxon that uses it', () => {
    for (const species of SPECIES_LIST) {
      const threat = latencyFor(STIMULI_BY_ID.threat, species);
      if (threat == null) continue;
      const others = STIMULI.filter((s) => s.id !== 'threat')
        .map((s) => latencyFor(s, species))
        .filter((value) => value != null);
      expect(threat, species.id).toBeLessThanOrEqual(Math.min(...others));
    }
  });
});
