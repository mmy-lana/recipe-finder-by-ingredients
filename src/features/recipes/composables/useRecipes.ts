import { useRecipeStore } from '../../../stores/useRecipeStore';

export const useRecipes = () => {
  const store = useRecipeStore();

  return {
    recipes: store.recipes,
    isLoading: store.isLoading,
    error: store.error,
    isMockDataMode: store.isMockDataMode,
    bookmarkedRecipes: store.bookmarkedRecipes,
    fetchRecipes: store.fetchRecipes,
    toggleBookmark: store.toggleBookmark,
    isBookmarked: store.isBookmarked,
  };
};