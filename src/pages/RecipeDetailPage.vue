<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import DefaultLayout from '../layouts/DefaultLayout.vue';
import BaseButton from '../components/atoms/BaseButton.vue';
import type { RecipeDetail } from '../features/recipes/types/recipe';
import { getRecipeInformation } from '../features/recipes/api/spoonacular';
import { useRecipeStore } from '../stores/useRecipeStore';

const route = useRoute();
const router = useRouter();
const store = useRecipeStore();

const recipe = ref<RecipeDetail | null>(null);
const isLoading = ref<boolean>(true);
const loadError = ref<string | null>(null);
const checkedIngredients = ref<Record<number, boolean>>({});

const toggleCheck = (id: number) => {
  checkedIngredients.value[id] = !checkedIngredients.value[id];
};

const displayIngredients = computed(() => {
  if (!recipe.value) return [];
  if (recipe.value.extendedIngredients && recipe.value.extendedIngredients.length > 0) {
    return recipe.value.extendedIngredients;
  }
  return [
    ...(recipe.value.usedIngredients || []),
    ...(recipe.value.missedIngredients || []),
  ];
});

const loadRecipe = async () => {
  const recipeId = Number(route.params.id);
  if (!recipeId) {
    isLoading.value = false;
    router.push('/');
    return;
  }

  isLoading.value = true;
  loadError.value = null;

  try {
    const data = await getRecipeInformation(recipeId);
    recipe.value = data;
  } catch (err: unknown) {
    // Honest unavailable state: never fabricate recipe details (BUG-002).
    console.warn('Recipe detail fetch failed:', err instanceof Error ? err.message : err);
    recipe.value = null;
    loadError.value =
      'We could not reach the Spoonacular API, so this recipe\u2019s real ingredients, ratings, and instructions cannot be shown right now. Nothing here is estimated or substituted.';
  } finally {
    isLoading.value = false;
  }
};

onMounted(loadRecipe);
</script>

<template>
  <DefaultLayout>
    <div class="max-w-4xl mx-auto py-4">
      <!-- Back Button -->
      <BaseButton
        variant="ghost"
        size="sm"
        class="mb-6"
        @click="router.push('/')"
      >
        <template #prefix>
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </template>
        Back to Pantry
      </BaseButton>

      <!-- Loading State -->
      <div v-if="isLoading" class="bg-sunken/70 rounded-3xl h-96 animate-pulse" />

      <!-- Recipe Content -->
      <article v-else-if="recipe" class="bg-card rounded-3xl border border-line shadow-sm overflow-hidden p-6 sm:p-8">
        <!-- Hero Section -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <img
            :src="recipe.image"
            :alt="recipe.title"
            class="w-full h-72 object-cover rounded-2xl shadow-xs"
          />

          <div>
            <h1 class="font-serif text-2xl sm:text-4xl font-extrabold text-ink leading-tight">
              {{ recipe.title }}
            </h1>

            <div class="mt-4 flex flex-wrap gap-2">
              <span
                v-for="diet in recipe.diets"
                :key="diet"
                class="bg-accent-soft text-accent-deep text-xs font-semibold px-2.5 py-1 rounded-full capitalize"
              >
                {{ diet }}
              </span>
            </div>

            <div class="mt-6 flex items-center gap-6 text-sm text-ink-muted font-medium">
              <div v-if="recipe.readyInMinutes">
                <span class="block text-xs text-ink-subtle uppercase">Prep Time</span>
                <span class="font-bold text-accent-strong">{{ recipe.readyInMinutes }} mins</span>
              </div>
              <div v-if="recipe.servings">
                <span class="block text-xs text-ink-subtle uppercase">Servings</span>
                <span class="font-bold text-ink">{{ recipe.servings }} people</span>
              </div>
              <div>
                <span class="block text-xs text-ink-subtle uppercase">Likes</span>
                <span class="font-bold text-alert-strong">♥ {{ recipe.aggregateLikes }}</span>
              </div>
            </div>

            <div class="mt-6">
              <BaseButton
                :variant="store.isBookmarked(recipe.id) ? 'primary' : 'outline'"
                size="md"
                @click="store.toggleBookmark(recipe)"
              >
                {{ store.isBookmarked(recipe.id) ? 'Saved to Bookmarks' : 'Bookmark Recipe' }}
              </BaseButton>
            </div>
          </div>
        </div>

        <!-- Ingredients Checklist -->
        <section class="mt-10 pt-8 border-t border-line">
          <h2 class="font-serif text-xl font-bold text-ink mb-4">Ingredients Needed</h2>
          <div v-if="displayIngredients.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              v-for="(ing, idx) in displayIngredients"
              :key="ing.id || idx"
              class="flex items-center gap-3 p-3 rounded-xl bg-sunken/40 border border-line cursor-pointer select-none hover:bg-sunken/80 transition-colors"
              @click="toggleCheck(ing.id || idx)"
            >
              <input
                type="checkbox"
                :checked="checkedIngredients[ing.id || idx]"
                :aria-label="ing.original || `${ing.amount || ''} ${ing.unit || ''} ${ing.name}`"
                class="w-4 h-4 rounded accent-accent focus-visible:outline-accent border-line-strong pointer-events-none"
              />
              <span
                :class="[
                  'text-sm font-medium',
                  checkedIngredients[ing.id || idx] ? 'line-through text-ink-subtle' : 'text-ink',
                ]"
              >
                {{ ing.original || `${ing.amount || ''} ${ing.unit || ''} ${ing.name}` }}
              </span>
            </div>
          </div>
          <p v-else class="text-sm text-ink-subtle italic">No ingredient breakdown provided for this recipe.</p>
        </section>

        <!-- Instructions -->
        <section class="mt-10 pt-8 border-t border-line">
          <h2 class="font-serif text-xl font-bold text-ink mb-4">Step-by-Step Instructions</h2>
          
          <ol v-if="recipe.analyzedInstructions?.length" class="space-y-4">
            <li
              v-for="step in recipe.analyzedInstructions[0].steps"
              :key="step.number"
              class="flex gap-4 p-4 rounded-2xl bg-sunken/40 border border-line"
            >
              <span class="w-7 h-7 shrink-0 rounded-full bg-accent-strong text-card flex items-center justify-center font-bold text-xs">
                {{ step.number }}
              </span>
              <p class="text-sm text-ink leading-relaxed mt-0.5">
                {{ step.step }}
              </p>
            </li>
          </ol>

          <p v-else class="text-sm text-ink-muted leading-relaxed">
            {{ recipe.instructions || 'No detailed instructions available for this recipe.' }}
          </p>
        </section>
      </article>

      <!-- Error / Unavailable State (no fabricated content) -->
      <div
        v-else
        class="bg-card rounded-3xl border border-line shadow-sm p-10 text-center"
      >
        <div class="w-16 h-16 mx-auto mb-4 text-alert-strong flex items-center justify-center bg-alert-soft rounded-full">
          <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 class="font-serif text-xl font-bold text-ink">Recipe Details Unavailable</h1>
        <p class="text-sm text-ink-muted mt-2 max-w-md mx-auto">
          {{ loadError || 'This recipe could not be loaded.' }}
        </p>
        <div class="mt-6 flex justify-center gap-3">
          <BaseButton variant="primary" size="md" @click="loadRecipe">
            Try Again
          </BaseButton>
          <BaseButton variant="outline" size="md" @click="router.push('/')">
            Back to Pantry
          </BaseButton>
        </div>
      </div>
    </div>
  </DefaultLayout>
</template>
