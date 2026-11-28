import { fetchFromApi } from '../../../services/apiClient';
import type { Recipe, RecipeDetail } from '../types/recipe';
import { DEFAULT_SEARCH_LIMIT } from '../../../utils/constants';

export const getRecipesByIngredients = async (ingredients: string[]): Promise<Recipe[]> => {
  return fetchFromApi<Recipe[]>('recipes/findByIngredients', {
    ingredients: ingredients.join(','),
    number: DEFAULT_SEARCH_LIMIT,
    ranking: 1,
  });
};

export const getRecipeInformation = async (id: number): Promise<RecipeDetail> => {
  return fetchFromApi<RecipeDetail>(`recipes/${id}/information`, {
    includeInstructions: true,
  });
};