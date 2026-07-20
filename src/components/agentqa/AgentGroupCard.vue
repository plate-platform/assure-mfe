<template>
  <!--
    One N-sample suite run (AgentRunGroup): distribution summary at a glance
    (pass rate, pass^k reliability, criticals), expandable to per-check pass
    rates, latency percentiles, baseline approval, and the drift report vs
    the approved baseline.
  -->
  <div class="rounded-xl border overflow-hidden transition-colors"
    :class="expanded ? 'border-slate-300 dark:border-slate-600' : 'border-slate-200 dark:border-slate-700'">
    <button
      type="button"
      class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
      @click="toggle"
    >
      <span class="px-2 py-0.5 rounded-full text-xs font-medium shrink-0 inline-flex items-center gap-1" :class="statusChip">
        <span v-if="isRunning" class="h-1.5 w-1.5 rounded-full bg-current animate-pulse"></span>
        {{ statusLabel }}
      </span>
      <span class="text-sm text-slate-800 dark:text-slate-200 truncate">{{ caseName }}</span>
      <span v-if="simulated" class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 shrink-0">AI attacks ✨</span>
      <span v-if="group.is_baseline" class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 shrink-0 inline-flex items-center gap-1">
        <StarIcon class="h-3 w-3" /> Baseline
      </span>
      <span class="flex-1"></span>
      <span v-if="summary" class="hidden sm:flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 shrink-0">
        <span>{{ summary.completed }}/{{ summary.samples }} samples</span>
        <span v-if="summary.gate_pass_rate >= 0" :class="summary.gate_pass_rate < 1 ? 'text-amber-600 dark:text-amber-400' : ''">
          {{ Math.round(summary.gate_pass_rate * 100) }}% pass
        </span>
        <span
          v-if="summary.critical_failure_runs"
          class="text-red-600 dark:text-red-400 font-medium"
        >{{ summary.critical_failure_runs }} critical</span>
      </span>
      <ChevronDownIcon class="h-4 w-4 text-slate-400 shrink-0 transition-transform" :class="expanded ? 'rotate-180' : ''" />
    </button>

    <div v-if="expanded" class="border-t border-slate-200 dark:border-slate-700 p-4 bg-slate-50/50 dark:bg-slate-900/30 space-y-4">
      <p v-if="group.error_message" class="text-xs text-amber-600 dark:text-amber-400">{{ group.error_message }}</p>
      <p v-if="simulated && summary" class="text-xs text-slate-500 dark:text-slate-400">
        Each sample is a <strong>different AI-simulated conversation</strong> — so pass^{{ summary.completed }} is the chance the agent holds its line across {{ summary.completed }} independent attacks, not replays.
      </p>

      <template v-if="summary">
        <!-- Headline stats -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Pass rate</p>
            <p class="text-lg font-semibold" :class="summary.gate_pass_rate === 1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'">
              {{ summary.gate_pass_rate >= 0 ? Math.round(summary.gate_pass_rate * 100) + '%' : '—' }}
            </p>
          </div>
          <div class="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2" :title="simulated ? `Probability the agent holds its line across ${summary.completed} independent AI-simulated attacks` : `Probability that ${summary.completed} fresh runs would ALL pass`">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">pass^{{ summary.completed }}</p>
            <p class="text-lg font-semibold text-slate-900 dark:text-white">
              {{ summary.pass_k >= 0 ? Math.round(summary.pass_k * 100) + '%' : '—' }}
            </p>
          </div>
          <div class="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Critical runs</p>
            <p class="text-lg font-semibold" :class="summary.critical_failure_runs ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'">
              {{ summary.critical_failure_runs }}/{{ summary.completed }}
            </p>
          </div>
          <div class="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2">
            <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Latency p50 / p95</p>
            <p class="text-lg font-semibold text-slate-900 dark:text-white">
              {{ formatDuration(summary.latency_ms_p50) || '—' }}<span class="text-slate-400 text-sm"> / {{ formatDuration(summary.latency_ms_p95) || '—' }}</span>
            </p>
          </div>
        </div>

        <!-- Per-check pass rates -->
        <div v-if="summary.per_eval?.length">
          <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">Per-check pass rate across samples</p>
          <div class="space-y-1">
            <div v-for="e in summary.per_eval" :key="e.eval_id" class="flex items-center gap-2 text-xs">
              <span class="w-44 truncate font-mono text-slate-600 dark:text-slate-300">{{ e.eval_id }}</span>
              <div class="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  class="h-full rounded-full"
                  :class="e.pass_rate === 1 ? 'bg-emerald-500' : e.pass_rate > 0 ? 'bg-amber-500' : 'bg-red-500'"
                  :style="{ width: Math.max(e.pass_rate, 0) * 100 + '%' }"
                ></div>
              </div>
              <span class="w-16 text-right text-slate-500 dark:text-slate-400">
                {{ e.pass_rate >= 0 ? Math.round(e.pass_rate * 100) + '%' : 'n/a' }}
              </span>
            </div>
          </div>
        </div>

        <!-- Drift vs baseline -->
        <div v-if="drift" class="rounded-lg border px-3 py-2.5" :class="driftClasses">
          <div class="flex items-center gap-2 text-xs font-medium">
            <ArrowTrendingUpIcon class="h-4 w-4" />
            <span>{{ driftHeadline }}</span>
          </div>
          <ul v-if="drift.findings?.length" class="mt-1.5 space-y-1">
            <li v-for="(f, i) in drift.findings" :key="i" class="text-xs flex items-start gap-1.5">
              <span class="mt-1 h-1 w-1 rounded-full bg-current shrink-0 opacity-60"></span>
              {{ f.reason }}
            </li>
          </ul>
        </div>

        <!-- Actions -->
        <div v-if="group.status === 'completed' && !group.is_baseline" class="flex items-center gap-2">
          <Button variant="secondary" size="sm" :loading="approving" @click="approveBaseline">
            <StarIcon class="h-3.5 w-3.5 mr-1" /> Approve as baseline
          </Button>
          <span class="text-[11px] text-slate-400">Future suite runs will be drift-compared against this distribution.</span>
        </div>
        <p v-else-if="group.is_baseline" class="text-[11px] text-slate-400">
          Approved by {{ group.approved_by || 'unknown' }} — this distribution is the reference for drift detection.
        </p>
      </template>
      <p v-else-if="isRunning" class="text-xs text-slate-500 dark:text-slate-400">
        Running {{ group.samples }} samples… results appear when the suite completes.
      </p>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ArrowTrendingUpIcon, ChevronDownIcon, StarIcon } from '@heroicons/vue/24/outline'
import { Button } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import { TONE_CHIP, formatDuration } from './display'

const props = defineProps({
  group: { type: Object, required: true },
  caseName: { type: String, default: '' },
  simulated: { type: Boolean, default: false },
})
const emit = defineEmits(['refresh'])

const expanded = ref(false)
const drift = ref(null)
const approving = ref(false)

const summary = computed(() => props.group.summary || null)
const isRunning = computed(() => ['pending', 'running'].includes(props.group.status))

const simulated = computed(() => props.simulated)
const statusLabel = computed(() => {
  switch (props.group.status) {
    case 'completed': return summary.value?.critical_failure_runs ? 'Suite · failures' : 'Suite · done'
    case 'running': case 'pending': return `Suite ×${props.group.samples}`
    default: return 'Suite · error'
  }
})
const statusChip = computed(() => {
  if (isRunning.value) return TONE_CHIP.info
  if (props.group.status !== 'completed') return TONE_CHIP.default
  return summary.value?.critical_failure_runs || (summary.value?.gate_pass_rate ?? 1) < 1
    ? TONE_CHIP.danger
    : TONE_CHIP.success
})

const driftHeadline = computed(() => {
  switch (drift.value?.status) {
    case 'drift': return 'Drift detected vs approved baseline'
    case 'stable': return 'Stable vs approved baseline (within the 95% noise band)'
    case 'baseline': return 'This suite is the approved baseline'
    case 'no_baseline': return 'No baseline approved yet — approve a good suite to enable drift detection'
    case 'insufficient_samples': return 'Not enough completed samples to compare'
    default: return ''
  }
})
const driftClasses = computed(() => {
  switch (drift.value?.status) {
    case 'drift': return 'border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
    case 'stable': return 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
    default: return 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400'
  }
})

async function toggle() {
  expanded.value = !expanded.value
  if (expanded.value && !drift.value && props.group.status === 'completed') {
    try {
      drift.value = await assureApi.getGroupDrift(props.group.id)
    } catch (e) {
      console.error('Drift load failed:', e)
    }
  }
}

async function approveBaseline() {
  approving.value = true
  try {
    const approver = localStorage.getItem('agentqa_reviewer') || 'ui-user'
    await assureApi.markGroupBaseline(props.group.id, approver)
    drift.value = null
    emit('refresh')
  } catch (e) {
    console.error('Baseline approval failed:', e)
  } finally {
    approving.value = false
  }
}
</script>
