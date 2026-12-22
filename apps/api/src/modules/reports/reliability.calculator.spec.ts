import { describe, expect, it } from 'vitest';
import { ReliabilityCalculator } from './reliability.calculator.js';

describe('ReliabilityCalculator', () => {
  it('starts at 0.5, drops with each active report and never goes below 0.25', () => {
    expect([0, 1, 3, 100].map((n) => ReliabilityCalculator.getReliabilityInput(n))).toEqual([0.5, 0.45, 0.35, 0.25]);
  });

  it('asks for a check from the first active report', () => {
    expect([0, 1].map((n) => ReliabilityCalculator.needsCheck(n))).toEqual([false, true]);
  });
});
