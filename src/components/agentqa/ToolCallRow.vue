<template>
  <div class="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 overflow-hidden">
    <button
      type="button"
      class="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      @click="expanded = !expanded"
    >
      <WrenchScrewdriverIcon class="h-3.5 w-3.5 shrink-0 text-purple-500 dark:text-purple-400" />
      <code class="text-xs text-slate-700 dark:text-slate-300 truncate">
        {{ call.name }}<span v-if="argsPreview" class="text-slate-400 dark:text-slate-500">({{ argsPreview }})</span>
      </code>
      <span v-if="call.error" class="text-[10px] font-medium text-red-600 dark:text-red-400 uppercase">error</span>
      <ChevronDownIcon
        class="h-3.5 w-3.5 ml-auto shrink-0 text-slate-400 transition-transform"
        :class="expanded ? 'rotate-180' : ''"
      />
    </button>

    <div v-if="expanded" class="px-3 pb-3 pt-1 space-y-2 text-xs border-t border-slate-200 dark:border-slate-700">
      <div v-if="hasArgs">
        <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1">Input</p>
        <pre class="rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 overflow-x-auto text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">{{ prettyJSON(call.arguments) }}</pre>
      </div>
      <div v-if="call.response">
        <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1">Output</p>
        <pre class="rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 overflow-x-auto text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">{{ prettyJSON(call.response) }}</pre>
      </div>
      <p v-if="call.error" class="text-red-600 dark:text-red-400">{{ call.error }}</p>
      <p v-if="!hasArgs && !call.response && !call.error" class="text-slate-400">No recorded input or output.</p>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ChevronDownIcon, WrenchScrewdriverIcon } from '@heroicons/vue/24/outline'
import { formatArgs, prettyJSON } from './display'

const props = defineProps({
  call: { type: Object, required: true },
})

const expanded = ref(false)
const hasArgs = computed(() => props.call.arguments && Object.keys(props.call.arguments).length > 0)
const argsPreview = computed(() => {
  const s = formatArgs(props.call.arguments)
  return s.length > 60 ? s.slice(0, 57) + '…' : s
})
</script>
