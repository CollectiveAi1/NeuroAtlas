import { describe, expect, it } from 'vitest';
import {
  formatLatency,
  formatMass,
  formatNeurons,
  formatRatio,
  formatYears,
  logScale,
} from '../lib/format.js';

describe('formatters', () => {
  it('scales neuron counts across nine orders of magnitude', () => {
    expect(formatNeurons(86)).toBe('86 B');
    expect(formatNeurons(0.76)).toBe('760 M');
    expect(formatNeurons(0.00096)).toBe('960 K');
    expect(formatNeurons(null)).toBe('n/a');
  });

  it('formats mass from milligrams to kilograms', () => {
    expect(formatMass(4800)).toBe('4.8 kg');
    expect(formatMass(28)).toBe('28 g');
    expect(formatMass(0.001)).toBe('1 mg');
    expect(formatMass(null)).toBe('n/a');
  });

  it('formats ratios, years and latency safely', () => {
    expect(formatRatio(1500)).toBe('1:1,500');
    expect(formatRatio(null)).toBe('n/a');
    expect(formatYears(80)).toBe('80 yrs');
    expect(formatYears(0.12)).toBe('6 wks');
    expect(formatYears(null)).toBe('n/a');
    expect(formatLatency(25)).toBe('25 ms');
    expect(formatLatency(null)).toBe('—');
  });

  it('keeps log-scaled bars inside bounds', () => {
    expect(logScale(257, 257)).toBe(100);
    expect(logScale(0.00096, 257)).toBeGreaterThanOrEqual(2);
    expect(logScale(0.00096, 257)).toBeLessThan(10);
    expect(logScale(0, 257)).toBe(0);
    expect(logScale(5, 0)).toBe(0);
  });
});
