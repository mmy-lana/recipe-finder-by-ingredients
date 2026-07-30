<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import DefaultLayout from '../layouts/DefaultLayout.vue';
import BaseButton from '../components/atoms/BaseButton.vue';
import type { RecipeDetail } from '../features/recipes/types/recipe';
import { getRecipeInformation } from '../features/recipes/api/spoonacular';
import { MOCK_RECIPES } from '../features/recipes/api/mockRecipes';
import { useRecipeStore } from '../stores/useRecipeStore';

const route = useRoute();
const router = useRouter();
const store = useRecipeStore();

const recipe = ref<RecipeDetail | null>(null);
const isLoading = ref<boolean>(true);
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

onMounted(async () => {
  const recipeId = Number(route.params.id);
  if (!recipeId) {
    router.push('/');
    return;
  }

  try {
    const data = await getRecipeInformation(recipeId);
    recipe.value = data;
  } catch {
    // Fallback to local mock data or stored search recipes if API fails/limits
    const fallback = MOCK_RECIPES.find((r) => r.id === recipeId) || store.recipes.find((r) => r.id === recipeId);
    if (fallback) {
      recipe.value = {
        ...fallback,
        extendedIngredients: [
          ...(fallback.usedIngredients || []),
          ...(fallback.missedIngredients || []),
        ],
        summary: 'A cozy homemade recipe prepared with fresh ingredients.',
        cuisines: ['Homestyle'],
        dishTypes: ['Main Course'],
        diets: [],
        occasions: [],
        instructions: 'Follow standard cooking methods for ingredients.',
        analyzedInstructions: [
          {
            name: 'Instructions',
            steps: [
              { number: 1, step: 'Prepare and chop all fresh ingredients.' },
              { number: 2, step: 'Cook in a pan on medium heat until tender and golden.' },
              { number: 3, step: 'Season with salt, pepper, and fresh herbs before serving.' },
            ],
          },
        ],
        healthScore: 85,
        spoonacularScore: 90,
        pricePerServing: 2.5,
        cheap: true,
        veryPopular: true,
        sustainable: true,
        lowFodmap: false,
        weightWatcherSmartPoints: 5,
        gaps: 'no',
        aggregateLikes: fallback.likes,
      };
    }
  } finally {
    isLoading.value = false;
  }
});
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
      <div v-if="isLoading" class="bg-stone-200/60 rounded-3xl h-96 animate-pulse" />

      <!-- Recipe Content -->
      <article v-else-if="recipe" class="bg-stone-50 rounded-3xl border border-stone-200/80 shadow-sm overflow-hidden p-6 sm:p-8">
        <!-- Hero Section -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <img
            :src="recipe.image"
            :alt="recipe.title"
            class="w-full h-72 object-cover rounded-2xl shadow-xs"
          />

          <div>
            <h1 class="font-serif text-2xl sm:text-4xl font-extrabold text-stone-900 leading-tight">
              {{ recipe.title }}
            </h1>

            <div class="mt-4 flex flex-wrap gap-2">
              <span
                v-for="diet in recipe.diets"
                :key="diet"
                class="bg-amber-100 text-amber-900 text-xs font-semibold px-2.5 py-1 rounded-full capitalize"
              >
                {{ diet }}
              </span>
            </div>

            <div class="mt-6 flex items-center gap-6 text-sm text-stone-700 font-medium">
              <div v-if="recipe.readyInMinutes">
                <span class="block text-xs text-stone-500 uppercase">Prep Time</span>
                <span class="font-bold text-amber-800">{{ recipe.readyInMinutes }} mins</span>
              </div>
              <div v-if="recipe.servings">
                <span class="block text-xs text-stone-500 uppercase">Servings</span>
                <span class="font-bold text-stone-900">{{ recipe.servings }} people</span>
              </div>
              <div>
                <span class="block text-xs text-stone-500 uppercase">Likes</span>
                <span class="font-bold text-rose-700">♥ {{ recipe.aggregateLikes }}</span>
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
        <section class="mt-10 pt-8 border-t border-stone-200">
          <h2 class="font-serif text-xl font-bold text-stone-900 mb-4">Ingredients Needed</h2>
          <div v-if="displayIngredients.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              v-for="(ing, idx) in displayIngredients"
              :key="ing.id || idx"
              class="flex items-center gap-3 p-3 rounded-xl bg-stone-100/80 border border-stone-200 cursor-pointer select-none hover:bg-stone-200/60 transition-colors"
              @click="toggleCheck(ing.id || idx)"
            >
              <input
                type="checkbox"
                :checked="checkedIngredients[ing.id || idx]"
                class="w-4 h-4 rounded text-amber-700 focus:ring-amber-500 border-stone-300 pointer-events-none"
              />
              <span
                :class="[
                  'text-sm font-medium',
                  checkedIngredients[ing.id || idx] ? 'line-through text-stone-400' : 'text-stone-800',
                ]"
              >
                {{ ing.original || `${ing.amount || ''} ${ing.unit || ''} ${ing.name}` }}
              </span>
            </div>
          </div>
          <p v-else class="text-sm text-stone-500 italic">No ingredient breakdown provided for this recipe.</p>
        </section>

        <!-- Instructions -->
        <section class="mt-10 pt-8 border-t border-stone-200">
          <h2 class="font-serif text-xl font-bold text-stone-900 mb-4">Step-by-Step Instructions</h2>
          
          <ol v-if="recipe.analyzedInstructions?.length" class="space-y-4">
            <li
              v-for="step in recipe.analyzedInstructions[0].steps"
              :key="step.number"
              class="flex gap-4 p-4 rounded-2xl bg-stone-100/50 border border-stone-200/60"
            >
              <span class="w-7 h-7 shrink-0 rounded-full bg-amber-700 text-amber-50 flex items-center justify-center font-bold text-xs">
                {{ step.number }}
              </span>
              <p class="text-sm text-stone-800 leading-relaxed mt-0.5">
                {{ step.step }}
              </p>
            </li>
          </ol>

          <p v-else class="text-sm text-stone-600 leading-relaxed">
            {{ recipe.instructions || 'No detailed instructions available for this recipe.' }}
          </p>
        </section>
      </article>
    </div>
  </DefaultLayout>
</template>