export const COZY_THEME = {
  colors: {
    amberPrimary: '#b45309', // amber-700
    amberHover: '#92400e',   // amber-800
    woodGreen: '#065f46',    // emerald-800
    woodGreenHover: '#064e3b',// emerald-900
    creamBg: '#fef3c7',      // amber-100
    warmStone: '#f5f5f4',    // stone-100
  },
  animationDuration: 200,
} as const;

export const DEFAULT_SEARCH_LIMIT = 12;

export const INGREDIENT_CATEGORIES = [
  'Produce',
  'Pantry',
  'Meat & Seafood',
  'Dairy & Eggs',
  'Spices & Seasonings',
  'Other',
] as const;