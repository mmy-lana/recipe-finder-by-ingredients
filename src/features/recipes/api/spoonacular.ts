import { fetchFromApi } from '../../../services/apiClient';
import type { Recipe, RecipeDetail } from '../types/recipe';

export const getRecipesByIngredients = async (ingredients: string[]): Promise<Recipe[]> => {
  return fetchFromApi<Recipe[]>('recipes/findByIngredients', {
    ingredients: ingredients.join(','),
    number: 12,
    ranking: 1,
  });
};

export const getRecipeInformation = async (id: number): Promise<RecipeDetail> => {
  return fetchFromApi<RecipeDetail>(`recipes/${id}/information`, {
    includeInstructions: true,
  });
};