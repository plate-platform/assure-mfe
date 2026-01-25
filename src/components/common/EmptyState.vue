<template>
  <div class="text-center py-12 px-4">
    <div v-if="icon" class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 mb-4">
      <component :is="icon" class="w-8 h-8 text-slate-400 dark:text-slate-500" />
    </div>
    <h3 class="text-lg font-semibold text-slate-900 dark:text-white mb-2">{{ title }}</h3>
    <p class="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-6">{{ description }}</p>
    <slot name="actions" />
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: '',
  },
  icon: {
    type: Object,
    default: null,
  },
})
</script>
