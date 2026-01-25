<template>
  <div class="relative">
    <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
      <MagnifyingGlassIcon class="h-4 w-4 text-slate-400" />
    </div>
    <input
      :value="modelValue"
      @input="$emit('update:modelValue', $event.target.value)"
      type="text"
      :placeholder="placeholder"
      :class="[
        'block w-full rounded-lg border-0 py-2 pl-10 pr-3 text-sm',
        'bg-white dark:bg-slate-800',
        'text-slate-900 dark:text-white',
        'ring-1 ring-inset ring-slate-200 dark:ring-slate-700',
        'placeholder:text-slate-400',
        'focus:ring-2 focus:ring-inset focus:ring-blue-500',
        'transition-all duration-200',
      ]"
    />
  </div>
</template>

<script setup>
import { MagnifyingGlassIcon } from '@heroicons/vue/24/outline'

defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: 'Search...',
  },
})

defineEmits(['update:modelValue'])
</script>
