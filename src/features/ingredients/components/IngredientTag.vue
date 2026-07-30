<script setup lang="ts">
import { computed } from 'vue';
import type { IngredientCategory } from '../types/ingredient';

interface Props {
  name: string;
  category?: IngredientCategory;
  removable?: boolean;
  interactive?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  category: 'Other',
  removable: true,
  interactive: false,
});

const emit = defineEmits<{
  (e: 'remove'): void;
  (e: 'click'): void;
}>();

const categoryStyles = computed(() => {
  switch (props.category) {
    case 'Produce':
      return 'bg-emerald-100 text-emerald-900 border-emerald-300 hover:bg-emerald-200';
    case 'Meat & Seafood':
      return 'bg-rose-100 text-rose-900 border-rose-300 hover:bg-rose-200';
    case 'Dairy & Eggs':
      return 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200';
    case 'Spices & Seasonings':
      return 'bg-orange-100 text-orange-900 border-orange-300 hover:bg-orange-200';
    case 'Pantry':
      return 'bg-stone-200 text-stone-800 border-stone-300 hover:bg-stone-300';
    case 'Other':
    default:
      return 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100';
  }
});

const handleRemove = (e: Event) => {
  e.preventDefault();
  e.stopPropagation();
  emit('remove');
};
</script>

<template>
  <div
    :class="[
      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all duration-200 select-none shadow-xs',
      categoryStyles,
      interactive ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default',
    ]"
    @click="interactive && emit('click')"
  >
    <span class="capitalize">{{ name }}</span>

    <button
      v-if="removable"
      type="button"
      :aria-label="`Remove ${name}`"
      class="p-0.5 -mr-1 rounded-full text-current opacity-70 hover:opacity-100 hover:bg-black/10 transition-all cursor-pointer focus:outline-none"
      @click="handleRemove"
    >
      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  </div>
</template>