import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useRecipeStore } from '../../../stores/useRecipeStore';
import type { IngredientCategory } from '../types/ingredient';
import { INGREDIENT_CATEGORIES } from '../../../utils/constants';

export const useIngredients = () => {
  const store = useRecipeStore();
  const { selectedIngredients } = storeToRefs(store);
  const inputQuery = ref('');
  const selectedCategory = ref<IngredientCategory>('Other');

  const detectCategory = (name: string): IngredientCategory => {
    const lower = name.toLowerCase();
    if (['tomato', 'onion', 'garlic', 'potato', 'carrot', 'spinach', 'basil', 'apple', 'lemon', 'mushroom'].some((k) => lower.includes(k))) {
      return 'Produce';
    }
    if (['chicken', 'beef', 'pork', 'salmon', 'shrimp', 'bacon', 'fish'].some((k) => lower.includes(k))) {
      return 'Meat & Seafood';
    }
    if (['egg', 'milk', 'cheese', 'butter', 'cream', 'yogurt'].some((k) => lower.includes(k))) {
      return 'Dairy & Eggs';
    }
    if (['salt', 'pepper', 'oregano', 'thyme', 'cinnamon', 'paprika', 'cumin'].some((k) => lower.includes(k))) {
      return 'Spices & Seasonings';
    }
    if (['flour', 'sugar', 'rice', 'pasta', 'olive oil', 'vinegar', 'honey'].some((k) => lower.includes(k))) {
      return 'Pantry';
    }
    return 'Other';
  };

  const submitIngredient = () => {
    if (!inputQuery.value.trim()) return;

    const category = selectedCategory.value === 'Other' 
      ? detectCategory(inputQuery.value) 
      : selectedCategory.value;

    store.addIngredient(inputQuery.value, category);
    inputQuery.value = '';
    selectedCategory.value = 'Other';
  };

  return {
    inputQuery,
    selectedCategory,
    categories: INGREDIENT_CATEGORIES,
    selectedIngredients,
    submitIngredient,
    removeIngredient: (id: string) => store.removeIngredient(id),
    clearIngredients: () => store.clearIngredients(),
  };
};