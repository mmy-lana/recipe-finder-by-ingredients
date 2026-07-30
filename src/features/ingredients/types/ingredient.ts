export type IngredientCategory = 
  | 'Produce'
  | 'Pantry'
  | 'Meat & Seafood'
  | 'Dairy & Eggs'
  | 'Spices & Seasonings'
  | 'Other';

export interface Ingredient {
  id: string;
  name: string;
  category?: IngredientCategory;
  image?: string;
  amount?: number;
  unit?: string;
}

export interface SelectedIngredient extends Ingredient {
  addedAt: number;
}