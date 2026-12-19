import { describe, expect, it } from 'vitest';
import { ReliabilityCalculator } from './reliability.calculator.js';

describe('ReliabilityCalculator', () => {
  it('starts at the default reliability of 0.5', () => {
    expect(ReliabilityCalculator.calculate(0)).toBe(0.5);
  });

  it('reduces reliability as active reports accumulate', () => {
    expect(ReliabilityCalculator.calculate(1)).toBe(0.45);
    expect(ReliabilityCalculator.calculate(3)).toBe(0.35);
  });

  it('never falls below 0.25', () => {
    expect(ReliabilityCalculator.calculate(100)).toBe(0.25);
  });

  it('exposes the report count and needs-check decision for the ranker', () => {
    expect(ReliabilityCalculator.getReliabilityInput(2)).toBe(2);
    expect(ReliabilityCalculator.needsCheck(0)).toBe(false);
    expect(ReliabilityCalculator.needsCheck(1)).toBe(true);
  });
});
