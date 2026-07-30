<script setup lang="ts">
import DefaultLayout from '../layouts/DefaultLayout.vue';
import SearchBar from '../components/molecules/SearchBar.vue';
import IngredientTag from '../features/ingredients/components/IngredientTag.vue';
import RecipeGrid from '../features/recipes/components/RecipeGrid.vue';
import BaseButton from '../components/atoms/BaseButton.vue';
import { useIngredients } from '../features/ingredients/composables/useIngredients';
import { useRecipeStore } from '../stores/useRecipeStore';

const { selectedIngredients, removeIngredient, clearIngredients } = useIngredients();
const store = useRecipeStore();

const handleSearch = () => {
  store.fetchRecipes();
};
</script>

<template>
  <DefaultLayout>
    <!-- Hero Header -->
    <section class="text-center py-6 sm:py-10 max-w-2xl mx-auto">
      <h1 class="font-serif text-3xl sm:text-5xl font-extrabold text-stone-900 tracking-tight">
        Cook delicious meals with what’s in your pantry.
      </h1>
      <p class="mt-3 text-sm sm:text-base text-stone-600 leading-relaxed">
        Type in the ingredients you have at home, and we’ll match you with simple, cozy recipes.
      </p>
    </section>

    <!-- Search Section -->
    <section class="max-w-3xl mx-auto space-y-4">
      <SearchBar />

      <!-- Active Ingredients Chips -->
      <div
        v-if="selectedIngredients.length > 0"
        class="bg-stone-50/80 border border-stone-200 p-4 rounded-2xl shadow-2xs"
      >
        <div class="flex items-center justify-between mb-3">
          <span class="text-xs font-bold uppercase tracking-wider text-stone-600">
            Selected Ingredients ({{ selectedIngredients.length }})
          </span>
          <button
            type="button"
            class="text-xs text-rose-700 hover:text-rose-900 font-semibold cursor-pointer transition-colors"
            @click="clearIngredients"
          >
            Clear All
          </button>
        </div>

        <div class="flex flex-wrap gap-2">
          <IngredientTag
            v-for="ing in selectedIngredients"
            :key="ing.id"
            :name="ing.name"
            :category="ing.category"
            removable
            @remove="removeIngredient(ing.id)"
          />
        </div>

        <!-- Search Action Button -->
        <div class="mt-4 pt-3 border-t border-stone-200/60 flex justify-end">
          <BaseButton
            variant="secondary"
            size="md"
            :loading="store.isLoading"
            @click="handleSearch"
          >
            Find Matching Recipes
          </BaseButton>
        </div>
      </div>
    </section>

    <!-- Offline Mock Data Banner Notification -->
    <div
      v-if="store.isMockDataMode"
      class="max-w-3xl mx-auto my-4 bg-amber-100 border border-amber-300 text-amber-900 text-xs px-4 py-3 rounded-xl flex items-center justify-between"
    >
      <span class="font-medium">
        Notice: Spoonacular API limit reached. Showing offline curated recipe suggestions.
      </span>
    </div>

    <!-- Recipe Grid Section -->
    <section class="mt-8">
      <RecipeGrid />
    </section>
  </DefaultLayout>
</template>