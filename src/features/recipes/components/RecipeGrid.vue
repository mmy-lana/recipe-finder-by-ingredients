<script setup lang="ts">
import RecipeCard from './RecipeCard.vue';
import { useRecipeStore } from '../../../stores/useRecipeStore';

const store = useRecipeStore();
</script>

<template>
  <div class="w-full my-6">
    <!-- Loading Skeleton Grid -->
    <div
      v-if="store.isLoading"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
    >
      <div
        v-for="n in 8"
        :key="`skeleton-${n}`"
        class="bg-stone-200/60 rounded-2xl h-80 animate-pulse border border-stone-300/40"
      />
    </div>

    <!-- Empty State -->
    <div
      v-else-if="store.selectedIngredients.length === 0"
      class="bg-stone-100/60 rounded-3xl p-10 text-center border-2 border-dashed border-stone-300 max-w-lg mx-auto my-8"
    >
      <div class="w-16 h-16 mx-auto mb-4 text-amber-700/60 flex items-center justify-center bg-amber-100 rounded-full">
        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      </div>
      <h3 class="font-serif text-xl font-bold text-stone-800">Your Pantry is Empty</h3>
      <p class="text-sm text-stone-600 mt-2">
        Add a few ingredients above to start finding cozy homemade recipes.
      </p>
    </div>

    <!-- No Results State -->
    <div
      v-else-if="store.recipes.length === 0"
      class="bg-amber-50/50 rounded-3xl p-10 text-center border border-amber-200 max-w-lg mx-auto my-8"
    >
      <h3 class="font-serif text-xl font-bold text-amber-900">No Recipes Match</h3>
      <p class="text-sm text-amber-800/80 mt-2">
        Try adding more common ingredients like garlic, olive oil, or tomatoes.
      </p>
    </div>

    <!-- Recipe Results Grid -->
    <div
      v-else
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
    >
      <RecipeCard
        v-for="recipe in store.recipes"
        :key="recipe.id"
        :recipe="recipe"
      />
    </div>
  </div>
</template>