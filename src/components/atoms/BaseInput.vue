<script setup lang="ts">
import { useId } from 'vue';

interface Props {
  label?: string;
  placeholder?: string;
  type?: string;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  label: undefined,
  placeholder: '',
  type: 'text',
  error: undefined,
  helperText: undefined,
  disabled: false,
  required: false,
  clearable: false,
});

const model = defineModel<string>({ default: '' });

const emit = defineEmits<{
  (e: 'clear'): void;
  (e: 'focus', event: FocusEvent): void;
  (e: 'blur', event: FocusEvent): void;
}>();

const inputId = useId();

const handleClear = () => {
  model.value = '';
  emit('clear');
};
</script>

<template>
  <div class="flex flex-col gap-1.5 w-full text-left">
    <label
      v-if="label"
      :for="inputId"
      class="text-xs font-semibold uppercase tracking-wider text-stone-700 flex items-center justify-between"
    >
      <span>
        {{ label }}
        <span v-if="required" class="text-rose-600 ml-0.5">*</span>
      </span>
    </label>

    <div class="relative flex items-center w-full">
      <div
        v-if="$slots.prepend"
        class="absolute left-3.5 flex items-center pointer-events-none text-stone-500"
      >
        <slot name="prepend" />
      </div>

      <input
        :id="inputId"
        v-model="model"
        :type="type"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :aria-invalid="!!error"
        :aria-describedby="error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined"
        :class="[
          'w-full bg-stone-50 text-stone-900 text-sm rounded-xl border transition-all duration-200 outline-none placeholder:text-stone-400 disabled:opacity-50 disabled:bg-stone-200 disabled:cursor-not-allowed',
          $slots.prepend ? 'pl-10' : 'pl-4',
          $slots.append || clearable ? 'pr-10' : 'pr-4',
          'py-2.5 min-h-[42px]',
          error
            ? 'border-rose-500 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
            : 'border-stone-300 hover:border-stone-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20',
        ]"
        @focus="emit('focus', $event)"
        @blur="emit('blur', $event)"
      />

      <div
        v-if="clearable && model"
        class="absolute right-3.5 flex items-center"
      >
        <button
          type="button"
          aria-label="Clear input text"
          class="text-stone-400 hover:text-stone-600 p-1 rounded-md hover:bg-stone-200 transition-colors cursor-pointer"
          @click="handleClear"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div
        v-else-if="$slots.append"
        class="absolute right-3.5 flex items-center text-stone-500"
      >
        <slot name="append" />
      </div>
    </div>

    <p
      v-if="error"
      :id="`${inputId}-error`"
      class="text-xs text-rose-600 flex items-center gap-1 font-medium mt-0.5"
    >
      <svg class="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
      </svg>
      {{ error }}
    </p>

    <p
      v-else-if="helperText"
      :id="`${inputId}-helper`"
      class="text-xs text-stone-500 mt-0.5"
    >
      {{ helperText }}
    </p>
  </div>
</template>