import { describe, expect, it } from 'vitest';
import { answerQuestion, detectRegion, detectSpecies, suggestedPrompts } from '../lib/guide.js';
import { SPECIES_DATA, SPECIES_LIST } from '../data/species.js';

const ctx = { species: SPECIES_DATA.human };

describe('NeuroGuide answer engine', () => {
  it('detects species by common name, latin name and alias', () => {
    expect(detectSpecies('tell me about the chimp').map((s) => s.id)).toContain('primate');
    expect(detectSpecies('Corvus corax facts').map((s) => s.id)).toContain('bird');
    expect(detectSpecies('what about cephalopods').map((s) => s.id)).toContain('octopus');
    expect(detectSpecies('')).toEqual([]);
  });

  it('returns detected species in the order they appear', () => {
    const ids = detectSpecies('compare octopus with human').map((s) => s.id);
    expect(ids[0]).toBe('octopus');
    expect(ids[1]).toBe('human');
  });

  it('builds a two-sided comparison with an action payload', () => {
    const answer = answerQuestion('compare human and octopus', ctx);
    expect(answer.action).toEqual({ type: 'compare', aId: 'human', bId: 'octopus' });
    expect(answer.text).toContain('Human vs Common Octopus');
    expect(answer.text).toContain('Neurons');
    expect(answer.text).toContain('Lifespan');
  });

  it('never compares a species against itself', () => {
    const answer = answerQuestion('compare human', ctx);
    expect(answer.action.aId).not.toBe(answer.action.bId);
  });

  it('answers neuron, mass and lifespan questions from the matrix', () => {
    expect(answerQuestion('how many neurons does a bee have', ctx).text).toContain('960 Thousand');
    expect(answerQuestion('how much does an elephant brain weigh', ctx).text).toContain('4.8 kg');
    expect(answerQuestion('how long do ravens live', ctx).text).toContain('15 – 20 yrs');
  });

  it('explains the lab controls', () => {
    expect(answerQuestion('how do i slice the brain open', ctx).text).toMatch(/Cross-Section/);
    expect(answerQuestion('how do i rotate the model', ctx).text).toMatch(/Drag to rotate/);
    expect(answerQuestion('what is the threat reflex latency', ctx).text).toMatch(/Threat/);
  });

  it('resolves a region of the active species and returns a region action', () => {
    const answer = answerQuestion('tell me about the cerebellum', ctx);
    expect(answer.action).toEqual({ type: 'region', speciesId: 'human', regionId: 'cerebellum' });
    expect(answer.text).toContain('Cerebellum in Human');
  });

  it('routes evolution questions to the timeline', () => {
    const answer = answerQuestion('how did birds evolve', ctx);
    expect(answer.action).toEqual({ type: 'timeline', id: 'bird' });
    expect(answer.text).toContain('MYA');
  });

  it('hedges on intelligence rather than ranking species as fact', () => {
    const answer = answerQuestion('which animal is smartest', ctx);
    expect(answer.text).toMatch(/no single intelligence axis/i);
    expect(answer.text).toMatch(/heuristic/i);
  });

  it('always returns usable text, for any species and empty input', () => {
    expect(answerQuestion('', ctx).text.length).toBeGreaterThan(20);
    expect(answerQuestion('   ', {}).text.length).toBeGreaterThan(20);
    for (const species of SPECIES_LIST) {
      const answer = answerQuestion('tell me about this brain', { species });
      expect(answer.text, species.id).toContain(species.commonName);
      expect(suggestedPrompts(species)).toHaveLength(4);
    }
  });

  it('detects regions only for the species in question', () => {
    expect(detectRegion('optic lobes', SPECIES_DATA.octopus)?.id).toBe('optic');
    expect(detectRegion('prefrontal cortex', SPECIES_DATA.snake)).toBeNull();
    expect(detectRegion('', SPECIES_DATA.human)).toBeNull();
  });
});
