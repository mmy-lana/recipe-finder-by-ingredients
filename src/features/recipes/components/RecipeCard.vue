<script setup lang="ts">
import { computed } from 'vue';
import type { Recipe } from '../types/recipe';
import IngredientTag from '../../ingredients/components/IngredientTag.vue';
import { useRecipeStore } from '../../../stores/useRecipeStore';

interface Props {
  recipe: Recipe;
}

const props = defineProps<Props>();
const store = useRecipeStore();

const isSaved = computed(() => store.isBookmarked(props.recipe.id));

const matchPercentage = computed(() => {
  const total = props.recipe.usedIngredientCount + props.recipe.missedIngredientCount;
  if (total === 0) return 100;
  return Math.round((props.recipe.usedIngredientCount / total) * 100);
});

const toggleSave = (e: Event) => {
  e.preventDefault();
  e.stopPropagation();
  store.toggleBookmark(props.recipe);
};
</script>

<template>
  <router-link
    :to="`/recipe/${recipe.id}`"
    class="group relative bg-stone-50 rounded-2xl border border-stone-200/80 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col justify-between hover:-translate-y-1 cursor-pointer block text-left"
  >
    <!-- Image Header -->
    <div class="relative h-48 w-full overflow-hidden bg-stone-200">
      <img
        :src="recipe.image"
        :alt="recipe.title"
        class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        loading="lazy"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />

      <!-- Bookmark Button -->
      <button
        type="button"
        :aria-label="isSaved ? 'Remove recipe bookmark' : 'Bookmark recipe'"
        class="absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-colors cursor-pointer"
        :class="isSaved ? 'bg-amber-600 text-amber-50' : 'bg-stone-900/40 text-stone-100 hover:bg-stone-900/70'"
        @click="toggleSave"
      >
        <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      </button>

      <!-- Ingredient Match Badge -->
      <div class="absolute bottom-3 left-3 bg-emerald-950/80 backdrop-blur-md text-emerald-300 text-xs font-bold px-2.5 py-1 rounded-lg border border-emerald-500/30">
        {{ matchPercentage }}% Match
      </div>
    </div>

    <!-- Content Section -->
    <div class="p-4 flex-1 flex flex-col justify-between">
      <div>
        <h3 class="font-serif text-lg font-bold text-stone-900 line-clamp-2 group-hover:text-amber-800 transition-colors">
          {{ recipe.title }}
        </h3>

        <!-- Ingredient breakdown -->
        <div class="mt-3 flex flex-wrap gap-1.5 max-h-24 overflow-hidden">
          <IngredientTag
            v-for="ing in recipe.usedIngredients"
            :key="`used-${ing.id}`"
            :name="ing.name"
            category="Produce"
            :removable="false"
          />
          <IngredientTag
            v-for="ing in recipe.missedIngredients"
            :key="`missed-${ing.id}`"
            :name="ing.name"
            category="Meat & Seafood"
            :removable="false"
          />
        </div>
      </div>

     <!-- Footer Info -->
      <div class="mt-4 pt-3 border-t border-stone-200/60 flex items-center justify-between text-xs text-stone-600 font-medium">
        <span class="flex items-center gap-1 text-emerald-800">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
          {{ recipe.usedIngredientCount }} available
        </span>

        <span class="flex items-center gap-1 text-rose-700">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          {{ recipe.missedIngredientCount }} missing
        </span>
      </div>
    </div>
  </router-link>
</template>