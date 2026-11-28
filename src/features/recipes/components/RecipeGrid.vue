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
        class="bg-sunken/70 rounded-2xl h-80 animate-pulse border border-line" data-testid="skeleton-card"
      />
    </div>

    <!-- Empty State -->
    <div
      v-else-if="store.selectedIngredients.length === 0"
      class="bg-card rounded-3xl p-10 text-center border-2 border-dashed border-line-strong max-w-lg mx-auto my-8"
    >
      <div class="w-16 h-16 mx-auto mb-4 text-accent flex items-center justify-center bg-accent-soft rounded-full">
        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      </div>
      <h2 class="font-serif text-xl font-bold text-ink">Your Pantry is Empty</h2>
      <p class="text-sm text-ink-muted mt-2">
        Add a few ingredients above to start finding cozy homemade recipes.
      </p>
    </div>

    <!-- Error / Unavailable State (honest: no substitute results shown) -->
    <div
      v-else-if="store.error"
      class="bg-alert-soft rounded-3xl p-10 text-center border border-alert max-w-lg mx-auto my-8"
    >
      <div class="w-16 h-16 mx-auto mb-4 text-alert-strong flex items-center justify-center bg-card rounded-full">
        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h2 class="font-serif text-xl font-bold text-alert-deep">Recipe Matching Unavailable</h2>
      <p class="text-sm text-alert-deep mt-2">
        {{ store.error }}
      </p>
      <button
        type="button"
        class="mt-6 inline-flex min-h-[44px] items-center px-5 py-2.5 rounded-xl bg-alert text-card text-sm font-semibold hover:bg-alert-strong transition-colors cursor-pointer"
        @click="store.fetchRecipes()"
      >
        Try Again
      </button>
    </div>

    <!-- No Results State -->
    <div
      v-else-if="store.recipes.length === 0"
      class="bg-card rounded-3xl p-10 text-center border-2 border-dashed border-line-strong max-w-lg mx-auto my-8"
    >
      <h2 class="font-serif text-xl font-bold text-ink">No Recipes Match</h2>
      <p class="text-sm text-ink-muted mt-2">
        Try adding more common ingredients like garlic, olive oil, or tomatoes.
      </p>
    </div>

    <!-- Recipe Results Grid -->
    <div
      v-else
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
    >
      <h2 class="sr-only">Matching Recipes</h2>
      <RecipeCard
        v-for="recipe in store.recipes"
        :key="recipe.id"
        :recipe="recipe"
      />
    </div>
  </div>
</template>