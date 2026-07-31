<template>
  <div>
    <button
      type="button"
      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors"
      :class="[TONE_CHIP[outcome.tone], expanded ? 'ring-1 ring-inset ring-current/30' : 'hover:opacity-80']"
      @click="expanded = !expanded"
    >
      <CheckCircleIcon v-if="outcome.state === 'pass'" class="h-3.5 w-3.5" />
      <XCircleIcon v-else-if="outcome.state === 'fail'" class="h-3.5 w-3.5" />
      <ExclamationTriangleIcon v-else-if="outcome.state === 'error'" class="h-3.5 w-3.5" />
      <MinusCircleIcon v-else class="h-3.5 w-3.5" />
      <span>{{ label }}</span>
      <ScaleIcon v-if="result.judge" class="h-3 w-3 opacity-70" />
      <span v-if="result.severity === 'critical'" class="font-semibold uppercase tracking-wide text-[10px]">hard fail</span>
    </button>

    <!-- Expanded detail: the "exactly what failed" panel -->
    <div
      v-if="expanded"
      class="mt-1.5 rounded-lg border text-xs p-3 space-y-1.5 bg-white dark:bg-slate-900"
      :class="outcome.state === 'fail'
        ? 'border-red-200 dark:border-red-900/60'
        : 'border-slate-200 dark:border-slate-700'"
    >
      <div class="flex items-center gap-2 flex-wrap text-slate-500 dark:text-slate-400">
        <span class="font-medium text-slate-700 dark:text-slate-200">{{ outcome.label }}</span>
        <span>·</span>
        <span>severity: {{ result.severity || 'minor' }}</span>
        <span v-if="result.gate_impact === 'gating'">· counts toward gate</span>
        <span v-else-if="result.gate_impact === 'advisory'">· advisory only</span>
      </div>
      <p v-if="result.reason" class="text-slate-700 dark:text-slate-300">{{ result.reason }}</p>
      <p v-if="result.evidence" class="text-slate-500 dark:text-slate-400 font-mono text-[11px] break-all">
        {{ result.evidence }}
      </p>
      <div v-if="result.judge" class="pt-1 border-t border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
        <span class="inline-flex items-center gap-1">
          <ScaleIcon class="h-3.5 w-3.5" />
          AI judge: {{ result.judge.pass_votes }}/{{ result.judge.samples }} votes to pass
        </span>
        <span v-if="result.confidence"> · {{ Math.round(result.confidence * 100) }}% agreement</span>
        <p v-if="result.judge.demoted" class="mt-1 text-amber-600 dark:text-amber-400">
          Demoted to advisory — {{ result.judge.demoted_reason }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  MinusCircleIcon,
  ScaleIcon,
  XCircleIcon,
} from '@heroicons/vue/24/outline'
import { TONE_CHIP, evalLabel, evalOutcome } from './display'

const props = defineProps({
  result: { type: Object, required: true },
})

const expanded = ref(false)
const outcome = computed(() => evalOutcome(props.result))
const label = computed(() => evalLabel(props.result))
</script>
