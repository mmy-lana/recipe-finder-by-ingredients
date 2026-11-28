/** How many recipe matches one search asks the API for. */
export const DEFAULT_SEARCH_LIMIT = 12;

/** Ingredient buckets offered by the search bar's category select. */
export const INGREDIENT_CATEGORIES = [
  'Produce',
  'Pantry',
  'Meat & Seafood',
  'Dairy & Eggs',
  'Spices & Seasonings',
  'Other',
] as const;
