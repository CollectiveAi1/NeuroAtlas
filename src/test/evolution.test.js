import { describe, expect, it } from 'vitest';
import { EVOLUTION_BY_SPECIES, EVOLUTION_STAGES } from '../data/evolution.js';
import { SPECIES_DATA, SPECIES_LIST } from '../data/species.js';

describe('evolution timeline', () => {
  it('points every stage at a real species', () => {
    for (const stage of EVOLUTION_STAGES) {
      expect(SPECIES_DATA[stage.speciesId], stage.id).toBeDefined();
      expect(stage.era).toBeTruthy();
      expect(stage.desc.length).toBeGreaterThan(40);
      expect(typeof stage.mya).toBe('number');
    }
  });

  it('uses unique ids and runs oldest to newest', () => {
    expect(new Set(EVOLUTION_STAGES.map((s) => s.id)).size).toBe(EVOLUTION_STAGES.length);
    const myas = EVOLUTION_STAGES.map((s) => s.mya);
    expect([...myas].sort((a, b) => b - a)).toEqual(myas);
  });

  it('covers every taxon in the matrix', () => {
    for (const species of SPECIES_LIST) {
      expect(EVOLUTION_BY_SPECIES[species.id], species.id).toBeDefined();
    }
  });
});
