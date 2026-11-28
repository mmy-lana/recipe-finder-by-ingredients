import { describe, expect, it } from 'vitest';
import { computeMatchPercentage } from '../src/features/recipes/utils/match';

describe('computeMatchPercentage', () => {
  it('returns the used share of the total ingredient count', () => {
    expect(computeMatchPercentage(2, 1)).toBe(67);
    expect(computeMatchPercentage(3, 1)).toBe(75);
    expect(computeMatchPercentage(1, 0)).toBe(100);
    expect(computeMatchPercentage(0, 3)).toBe(0);
  });

  it('rounds to the nearest whole percentage', () => {
    expect(computeMatchPercentage(1, 2)).toBe(33);
    expect(computeMatchPercentage(2, 2)).toBe(50);
    expect(computeMatchPercentage(5, 7)).toBe(42);
  });

  it('returns null when both counts are zero (no ratio to report)', () => {
    expect(computeMatchPercentage(0, 0)).toBeNull();
  });

  it('returns null for missing or non-numeric counts instead of inventing a number', () => {
    expect(computeMatchPercentage(undefined, 3)).toBeNull();
    expect(computeMatchPercentage(3, undefined)).toBeNull();
    expect(computeMatchPercentage(null, null)).toBeNull();
    expect(computeMatchPercentage('2', '1')).toBeNull();
    expect(computeMatchPercentage(Number.NaN, 2)).toBeNull();
    expect(computeMatchPercentage(Number.POSITIVE_INFINITY, 2)).toBeNull();
  });

  it('never returns a percentage outside 0-100 for negative input', () => {
    expect(computeMatchPercentage(-2, 4)).toBe(0);
    expect(computeMatchPercentage(4, -2)).toBe(100);
  });
});
