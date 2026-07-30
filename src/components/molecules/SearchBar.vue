<script setup lang="ts">
import BaseInput from '../atoms/BaseInput.vue';
import BaseButton from '../atoms/BaseButton.vue';
import { useIngredients } from '../../features/ingredients/composables/useIngredients';
import type { IngredientCategory } from '../../features/ingredients/types/ingredient';

const {
  inputQuery,
  selectedCategory,
  categories,
  submitIngredient,
} = useIngredients();

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    submitIngredient();
  }
};
</script>

<template>
  <div class="w-full bg-stone-100/80 p-3 sm:p-4 rounded-2xl border border-amber-200/60 shadow-xs backdrop-blur-xs">
    <div class="flex flex-col sm:flex-row gap-3 items-center">
      <div class="w-full flex-1">
        <BaseInput
          v-model="inputQuery"
          placeholder="e.g. Tomatoes, Eggs, Garlic..."
          clearable
          @keydown="handleKeydown"
        >
          <template #prepend>
            <svg class="w-5 h-5 text-amber-800/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </template>
        </BaseInput>
      </div>

      <div class="flex items-center gap-2 w-full sm:w-auto">
        <select
          v-model="selectedCategory"
          class="bg-stone-50 border border-stone-300 text-stone-800 text-xs rounded-xl px-3 py-2.5 h-[42px] focus:outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 cursor-pointer font-medium"
        >
          <option
            v-for="cat in categories"
            :key="cat"
            :value="cat"
          >
            {{ cat }}
          </option>
        </select>

        <BaseButton
          variant="primary"
          size="md"
          class="shrink-0"
          @click="submitIngredient"
        >
          <template #prefix>
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
          </template>
          Add
        </BaseButton>
      </div>
    </div>
  </div>
</template>