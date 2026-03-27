<template>
  <span
    :class="[
      'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
      statusClasses[status] || statusClasses.default,
    ]"
  >
    <span v-if="showDot" :class="['w-1.5 h-1.5 rounded-full mr-1.5', dotClasses[status] || dotClasses.default]" />
    <slot>{{ status }}</slot>
  </span>
</template>

<script setup>
defineProps({
  status: {
    type: String,
    default: 'default',
  },
  showDot: {
    type: Boolean,
    default: true,
  },
})

const statusClasses = {
  active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  inactive: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  passed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  healed: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  failed: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  running: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  draft: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  default: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
}

const dotClasses = {
  active: 'bg-emerald-500',
  inactive: 'bg-slate-400',
  pending: 'bg-amber-500',
  passed: 'bg-emerald-500',
  healed: 'bg-amber-500',
  failed: 'bg-red-500',
  running: 'bg-blue-500 animate-pulse',
  draft: 'bg-slate-400',
  default: 'bg-slate-400',
}
</script>
