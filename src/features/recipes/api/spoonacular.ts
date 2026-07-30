import { fetchFromApi } from '../../../services/apiClient';
import type { Recipe } from '../types/recipe';

export const getRecipesByIngredients = async (ingredients: string[]): Promise<Recipe[]> => {
  return fetchFromApi<Recipe[]>('recipes/findByIngredients', {
    ingredients: ingredients.join(','),
    number: 10,
    ranking: 1,
  });
};