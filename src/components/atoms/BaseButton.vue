<script setup lang="ts">
import { computed } from 'vue';
import type { ButtonVariant, ComponentSize } from '../../types';

interface Props {
  variant?: ButtonVariant;
  size?: ComponentSize;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  loading?: boolean;
  block?: boolean;
  ariaLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
  disabled: false,
  loading: false,
  block: false,
  ariaLabel: undefined,
});

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void;
}>();

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'bg-amber-700 hover:bg-amber-800 text-amber-50 shadow-sm focus-visible:ring-amber-500 active:bg-amber-900 border border-amber-800';
    case 'secondary':
      return 'bg-emerald-800 hover:bg-emerald-900 text-emerald-50 shadow-sm focus-visible:ring-emerald-600 active:bg-emerald-950 border border-emerald-900';
    case 'outline':
      return 'border-2 border-stone-300 hover:border-amber-700 text-stone-800 hover:text-amber-800 bg-stone-50/50 hover:bg-amber-50/50 focus-visible:ring-amber-500';
    case 'ghost':
      return 'text-stone-700 hover:bg-amber-100/60 hover:text-amber-900 focus-visible:ring-amber-500';
    case 'danger':
      return 'bg-rose-700 hover:bg-rose-800 text-rose-50 shadow-sm focus-visible:ring-rose-500 border border-rose-800';
    default:
      return '';
  }
});

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'px-3 py-1.5 text-xs rounded-lg gap-1.5 min-h-[32px]';
    case 'lg':
      return 'px-6 py-3 text-base rounded-2xl gap-2.5 min-h-[48px]';
    case 'md':
    default:
      return 'px-4 py-2 text-sm rounded-xl gap-2 min-h-[40px]';
  }
});

const handleClick = (event: MouseEvent) => {
  if (!props.disabled && !props.loading) {
    emit('click', event);
  }
};
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :aria-label="ariaLabel"
    :aria-busy="loading"
    :class="[
      'inline-flex items-center justify-center font-medium transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer',
      variantClasses,
      sizeClasses,
      block ? 'w-full' : '',
    ]"
    @click="handleClick"
  >
    <svg
      v-if="loading"
      class="animate-spin -ml-1 h-4 w-4 shrink-0 current-color"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        class="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        stroke-width="4"
      />
      <path
        class="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>

    <slot name="prefix" />

    <span :class="{ 'opacity-90': loading }">
      <slot />
    </span>

    <slot name="suffix" />
  </button>
</template>