/**
 * Match percentage between the user's pantry and a recipe.
 *
 * Derived strictly from the counts Spoonacular returns for that recipe:
 *   usedIngredientCount   — ingredients the user has
 *   missedIngredientCount — ingredients the recipe needs and the user lacks
 *
 * Returns `null` when either count is missing or non-numeric, or when the total
 * is zero. There is deliberately no fallback: an unknown ratio renders as "no
 * badge" rather than an invented number.
 */
export const computeMatchPercentage = (
  usedIngredientCount: unknown,
  missedIngredientCount: unknown,
): number | null => {
  if (typeof usedIngredientCount !== 'number' || typeof missedIngredientCount !== 'number') {
    return null;
  }
  if (!Number.isFinite(usedIngredientCount) || !Number.isFinite(missedIngredientCount)) {
    return null;
  }

  const used = Math.max(0, usedIngredientCount);
  const missed = Math.max(0, missedIngredientCount);
  const total = used + missed;

  if (total <= 0) return null;

  return Math.round((used / total) * 100);
};
