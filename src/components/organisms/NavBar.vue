<script setup lang="ts">
import { useRecipeStore } from '../../stores/useRecipeStore';

const store = useRecipeStore();
</script>

<template>
  <header class="sticky top-0 z-40 w-full bg-stone-100/90 backdrop-blur-md border-b border-stone-200/80">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
      <!-- Brand Logo -->
      <router-link to="/" class="flex items-center gap-2.5 group">
        <div class="w-9 h-9 rounded-xl bg-amber-700 text-amber-50 flex items-center justify-center font-bold shadow-xs group-hover:bg-amber-800 transition-colors">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>
        <span class="font-serif text-lg font-bold text-stone-900 tracking-tight">
          CozyPantry
        </span>
      </router-link>

      <!-- Actions & Badges -->
      <div class="flex items-center gap-4">
        <div class="text-xs text-stone-600 font-medium hidden sm:block">
          Ingredients:
          <span class="ml-1 px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-900 font-bold">
            {{ store.selectedIngredients.length }}
          </span>
        </div>

        <div class="flex items-center gap-1 bg-stone-200/60 px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-800">
          <svg class="w-4 h-4 text-amber-700 fill-current" viewBox="0 0 24 24">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
          Saved: {{ store.bookmarkedRecipes.length }}
        </div>
      </div>
    </div>
  </header>
</template>