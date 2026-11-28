<script setup lang="ts">
import { computed } from 'vue';

/**
 * Ingredient chip.
 *
 * Colour never carries the meaning on its own: the pantry chips are all the same
 * neutral treatment (the app cannot know a category for an API ingredient — the
 * old build hard-coded "Produce" for used and "Meat & Seafood" for missing
 * ingredients, which was simply wrong), while the recipe-card chips that do carry
 * state pair their hue with the explicit "available"/"missing" legend.
 */
type Tone = 'neutral' | 'have' | 'missing';

interface Props {
  name: string;
  tone?: Tone;
  removable?: boolean;
  interactive?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  tone: 'neutral',
  removable: true,
  interactive: false,
});

const emit = defineEmits<{
  (e: 'remove'): void;
  (e: 'click'): void;
}>();

const toneStyles = computed(() => {
  switch (props.tone) {
    case 'have':
      return 'bg-glaze-soft text-glaze-deep border-glaze-soft';
    case 'missing':
      return 'bg-alert-soft text-alert-deep border-alert-soft';
    case 'neutral':
    default:
      return 'bg-card text-ink border-line-strong';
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
      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all duration-200 select-none',
      toneStyles,
      interactive ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default',
    ]"
    @click="interactive && emit('click')"
  >
    <span class="capitalize" data-testid="ingredient-chip">{{ name }}</span>

    <button
      v-if="removable"
      type="button"
      :aria-label="`Remove ${name}`"
      class="-mr-1 rounded-full p-1 text-current opacity-80 transition-all hover:bg-scrim/10 hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
      @click="handleRemove"
    >
      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  </div>
</template>
