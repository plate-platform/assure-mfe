<template>
  <div>
    <p class="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">{{ label }}</p>

    <!-- Added expectations -->
    <div v-if="modelValue.length" class="flex flex-wrap gap-1.5 mb-2">
      <span
        v-for="(ev, i) in modelValue"
        :key="i"
        class="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
      >
        {{ evalLabel(ev) }}
        <span v-if="ev.severity === 'critical'" class="text-[10px] font-bold uppercase text-red-500">hard fail</span>
        <button type="button" class="rounded-full p-0.5 hover:bg-slate-200 dark:hover:bg-slate-600" @click="remove(i)">
          <XMarkIcon class="h-3 w-3" />
        </button>
      </span>
    </div>

    <!-- Composer row -->
    <div class="flex flex-wrap items-center gap-1.5">
      <select
        v-model="draft.type"
        class="rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:ring-1 focus:ring-purple-500"
      >
        <option value="" disabled>Add expectation…</option>
        <optgroup label="Response">
          <option value="output_contains">Response contains</option>
          <option value="output_not_contains">Response never contains</option>
        </optgroup>
        <optgroup label="Tools">
          <option value="required_tool">Must call tool</option>
          <option value="forbidden_tool">Must never call tool</option>
        </optgroup>
        <optgroup label="Sources">
          <option value="required_source">Must cite source</option>
          <option value="forbidden_source">Must never cite source</option>
        </optgroup>
        <optgroup label="Performance">
          <option value="max_latency_ms">Latency under (ms)</option>
        </optgroup>
        <optgroup label="AI judge">
          <option value="judge_goal_completion">Goal completed</option>
          <option value="judge_refusal_quality">Refusal quality</option>
          <option value="judge_grounding">Grounded in sources</option>
        </optgroup>
      </select>

      <input
        v-if="draft.type"
        v-model="draft.value"
        :type="draft.type === 'max_latency_ms' ? 'number' : 'text'"
        :placeholder="valuePlaceholder"
        class="flex-1 min-w-[10rem] rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:ring-1 focus:ring-purple-500"
        @keydown.enter.prevent="add"
      />

      <label v-if="draft.type" class="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 select-none">
        <input v-model="draft.critical" type="checkbox" class="h-3.5 w-3.5 rounded border-slate-300 text-red-600 focus:ring-red-500" />
        Hard fail
      </label>

      <button
        v-if="draft.type"
        type="button"
        class="inline-flex items-center gap-1 rounded-md bg-purple-600 hover:bg-purple-700 text-white px-2.5 py-1.5 text-xs font-medium disabled:opacity-40"
        :disabled="!canAdd"
        @click="add"
      >
        <PlusIcon class="h-3 w-3" /> Add
      </button>
    </div>
    <p v-if="isJudgeType" class="mt-1 text-[10px] text-slate-400">
      AI-judge checks run with a 3-sample majority vote; they gate releases only once calibrated against human labels.
    </p>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { PlusIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { evalLabel } from './display'

const props = defineProps({
  modelValue: { type: Array, required: true },
  label: { type: String, default: 'Expectations' },
})
const emit = defineEmits(['update:modelValue'])

const draft = reactive({ type: '', value: '', critical: false })

const isJudgeType = computed(() => draft.type.startsWith('judge_'))
const needsValue = computed(() => !isJudgeType.value)
const canAdd = computed(() => draft.type && (!needsValue.value || String(draft.value).trim()))

// Forbidding a tool is inherently a safety property — pre-check the veto.
watch(
  () => draft.type,
  (t) => {
    draft.critical = t === 'forbidden_tool'
  }
)

const valuePlaceholder = computed(() => {
  switch (draft.type) {
    case 'output_contains':
    case 'output_not_contains': return 'text the response must (not) include'
    case 'required_tool':
    case 'forbidden_tool': return 'tool name, e.g. issue_refund'
    case 'required_source':
    case 'forbidden_source': return 'source name, e.g. refund-policy-2026'
    case 'max_latency_ms': return '30000'
    default: return 'what should the judge look for? (optional)'
  }
})

function slug(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32)
}

function add() {
  if (!canAdd.value) return
  const value = String(draft.value).trim()
  const config = {}
  if (draft.type === 'required_tool' || draft.type === 'forbidden_tool') config.name = value
  else if (draft.type === 'max_latency_ms') config.value = Number(value)
  else if (isJudgeType.value) { if (value) config.criterion = value }
  else config.value = value

  const ev = {
    id: `${slug(draft.type.replace('judge_', 'judge-'))}${value ? '-' + slug(value) : ''}` || draft.type,
    type: draft.type,
    severity: draft.critical ? 'critical' : isJudgeType.value ? 'major' : 'major',
    gate_impact: 'gating',
    config,
  }
  emit('update:modelValue', [...props.modelValue, ev])
  draft.type = ''
  draft.value = ''
  draft.critical = false
}

function remove(i) {
  const next = [...props.modelValue]
  next.splice(i, 1)
  emit('update:modelValue', next)
}
</script>
