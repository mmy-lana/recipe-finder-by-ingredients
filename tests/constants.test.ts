import { describe, expect, it } from 'vitest';
import { DEFAULT_SEARCH_LIMIT, INGREDIENT_CATEGORIES } from '../src/utils/constants';

describe('constants', () => {
  it('asks the API for a bounded number of matches', () => {
    expect(DEFAULT_SEARCH_LIMIT).toBeGreaterThan(0);
    expect(Number.isInteger(DEFAULT_SEARCH_LIMIT)).toBe(true);
    // Spoonacular accepts up to 100 per findByIngredients call; stay well under it.
    expect(DEFAULT_SEARCH_LIMIT).toBeLessThanOrEqual(100);
  });

  it('offers a usable, duplicate-free category list', () => {
    expect(INGREDIENT_CATEGORIES.length).toBeGreaterThan(1);
    expect(new Set(INGREDIENT_CATEGORIES).size).toBe(INGREDIENT_CATEGORIES.length);
    expect(INGREDIENT_CATEGORIES).toContain('Produce');
    expect(INGREDIENT_CATEGORIES).toContain('Other');
    expect(INGREDIENT_CATEGORIES.every((c) => c.trim() === c && c.length > 0)).toBe(true);
  });
});
