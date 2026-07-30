import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { SelectedIngredient, IngredientCategory } from '../features/ingredients/types/ingredient';
import type { Recipe, RecipeDetail } from '../features/recipes/types/recipe';
import { getRecipesByIngredients } from '../features/recipes/api/spoonacular';
import { MOCK_RECIPES } from '../features/recipes/api/mockRecipes';

export const useRecipeStore = defineStore('recipe', () => {
  const selectedIngredients = ref<SelectedIngredient[]>([]);
  const recipes = ref<Recipe[]>([]);
  const currentRecipe = ref<RecipeDetail | null>(null);
  const bookmarkedRecipes = ref<Recipe[]>([]);
  const isLoading = ref<boolean>(false);
  const error = ref<string | null>(null);
  const isMockDataMode = ref<boolean>(false);

  // Load saved bookmarks from localStorage
  const initializeStore = () => {
    try {
      const savedBookmarks = localStorage.getItem('cozy_recipe_bookmarks');
      if (savedBookmarks) {
        bookmarkedRecipes.value = JSON.parse(savedBookmarks);
      }
    } catch {
      console.warn('Failed to parse bookmarks from localStorage');
    }
  };

  const ingredientNames = computed(() => selectedIngredients.value.map((i) => i.name));

  const addIngredient = (name: string, category: IngredientCategory = 'Other') => {
    const trimmed = name.trim().toLowerCase();
    if (!trimmed) return;

    const exists = selectedIngredients.value.some((i) => i.name.toLowerCase() === trimmed);
    if (!exists) {
      selectedIngredients.value.push({
        id: `ing-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: trimmed,
        category,
        addedAt: Date.now(),
      });
    }
  };

  const removeIngredient = (id: string) => {
    const index = selectedIngredients.value.findIndex((i) => i.id === id);
    if (index !== -1) {
      selectedIngredients.value.splice(index, 1);
    }
  };

  const clearIngredients = () => {
    selectedIngredients.value.splice(0, selectedIngredients.value.length);
    recipes.value = [];
  };

  const fetchRecipes = async () => {
    if (selectedIngredients.value.length === 0) {
      recipes.value = [];
      return;
    }

    isLoading.value = true;
    error.value = null;
    isMockDataMode.value = false;

    try {
      const data = await getRecipesByIngredients(ingredientNames.value);
      recipes.value = data;
    } catch (err: any) {
      console.warn('API error encountered, activating mock recipe fallback:', err.message);
      isMockDataMode.value = true;
      recipes.value = MOCK_RECIPES;
      error.value = 'Using curated offline recipe suggestions.';
    } finally {
      isLoading.value = false;
    }
  };

  const toggleBookmark = (recipe: Recipe) => {
    const index = bookmarkedRecipes.value.findIndex((r) => r.id === recipe.id);
    if (index >= 0) {
      bookmarkedRecipes.value.splice(index, 1);
    } else {
      bookmarkedRecipes.value.push(recipe);
    }
    try {
      localStorage.setItem('cozy_recipe_bookmarks', JSON.stringify(bookmarkedRecipes.value));
    } catch {
      console.warn('Failed to save bookmarks to localStorage');
    }
  };

  const isBookmarked = (recipeId: number) => {
    return bookmarkedRecipes.value.some((r) => r.id === recipeId);
  };

  return {
    selectedIngredients,
    recipes,
    currentRecipe,
    bookmarkedRecipes,
    isLoading,
    error,
    isMockDataMode,
    ingredientNames,
    initializeStore,
    addIngredient,
    removeIngredient,
    clearIngredients,
    fetchRecipes,
    toggleBookmark,
    isBookmarked,
  };
});