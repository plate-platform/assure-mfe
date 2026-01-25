<template>
  <div :class="['rounded-xl border transition-all duration-200', cardClasses]">
    <div v-if="$slots.header" :class="['px-5 py-4 border-b', headerClasses]">
      <slot name="header" />
    </div>
    <div :class="[padding ? 'p-5' : '']">
      <slot />
    </div>
    <div v-if="$slots.footer" :class="['px-5 py-4 border-t', footerClasses]">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  variant: {
    type: String,
    default: 'default',
  },
  padding: {
    type: Boolean,
    default: true,
  },
})

const cardClasses = computed(() => {
  const variants = {
    default: 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700',
    elevated: 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-lg',
    gradient: 'bg-gradient-to-br from-purple-50 via-purple-50/50 to-transparent dark:from-purple-900/20 dark:via-purple-900/10 dark:to-transparent border-purple-200 dark:border-purple-800',
  }
  return variants[props.variant] || variants.default
})

const headerClasses = computed(() => 'border-slate-200 dark:border-slate-700')
const footerClasses = computed(() => 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50')
</script>
