<template>
  <div class="space-y-4">
    <!-- Verdict banner: the one-glance answer to "did it pass, and why not" -->
    <div
      class="rounded-xl border px-4 py-3"
      :class="verdictClasses.container"
    >
      <div class="flex items-start gap-3">
        <component :is="verdictIcon" class="h-6 w-6 shrink-0 mt-0.5" :class="verdictClasses.icon" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h4 class="text-sm font-semibold" :class="verdictClasses.title">{{ verdictTitle }}</h4>
            <span v-if="run.gate && run.gate.pass_rate >= 0" class="text-xs" :class="verdictClasses.muted">
              {{ Math.round(run.gate.pass_rate * 100) }}% of checks passed
            </span>
            <span v-if="run.gate?.critical_failures" class="text-xs font-semibold text-red-700 dark:text-red-300">
              {{ run.gate.critical_failures }} critical veto{{ run.gate.critical_failures > 1 ? 's' : '' }}
            </span>
          </div>
          <ul v-if="run.gate?.reasons?.length" class="mt-1.5 space-y-1">
            <li
              v-for="(reason, i) in run.gate.reasons"
              :key="i"
              class="text-xs flex items-start gap-1.5"
              :class="verdictClasses.muted"
            >
              <span class="mt-1 h-1 w-1 rounded-full shrink-0" :class="verdictClasses.dot"></span>
              {{ reason }}
            </li>
          </ul>
          <p v-else-if="run.status === 'error'" class="mt-1 text-xs" :class="verdictClasses.muted">
            {{ run.error_message || 'The run failed before reaching a verdict.' }}
          </p>
        </div>
        <!-- Metrics -->
        <div class="hidden sm:flex items-center gap-4 text-xs shrink-0" :class="verdictClasses.muted">
          <span v-if="run.duration_ms" class="inline-flex items-center gap-1">
            <ClockIcon class="h-3.5 w-3.5" />{{ formatDuration(run.duration_ms) }}
          </span>
          <span v-if="run.evidence" class="inline-flex items-center gap-1 capitalize">
            <EyeIcon class="h-3.5 w-3.5" />{{ run.evidence.rating }} evidence
          </span>
        </div>
      </div>
    </div>

    <!-- Goal verdict: what the agent was supposed to achieve, per AI judge -->
    <div
      v-if="goal"
      class="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 flex items-start gap-3"
    >
      <ScaleIcon class="h-5 w-5 shrink-0 mt-0.5 text-purple-500" />
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-xs font-semibold uppercase tracking-wide text-slate-400">Goal</span>
          <span
            v-if="goalResult"
            class="px-2 py-0.5 rounded-full text-xs font-medium"
            :class="TONE_CHIP[goalOutcome.tone]"
          >
            {{ goalVerdictLabel }}
          </span>
          <span v-if="goalResult?.judge" class="text-[11px] text-slate-400">
            {{ goalResult.judge.pass_votes }}/{{ goalResult.judge.samples }} judge votes
          </span>
        </div>
        <p class="mt-1 text-sm text-slate-700 dark:text-slate-300">{{ goal }}</p>
        <p v-if="goalResult?.reason" class="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {{ goalResult.reason }}
        </p>
        <p v-if="goalResult?.judge?.demoted" class="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
          Advisory only — {{ goalResult.judge.demoted_reason }}
        </p>
      </div>
    </div>

    <!-- Conversation -->
    <AgentConversation :trace="run.trace" :evals="run.evals || []" />

    <!-- Final checks: run-level evals + ground-truth state -->
    <div v-if="finalEvals.length || stateDeltas.length" class="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
      <h5 class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3 inline-flex items-center gap-1.5">
        <ShieldCheckIcon class="h-4 w-4" /> Final checks
      </h5>
      <div v-if="finalEvals.length" class="flex flex-wrap gap-1.5">
        <EvalChip v-for="(res, i) in finalEvals" :key="i" :result="res" />
      </div>

      <div v-if="stateDeltas.length" class="mt-3">
        <p class="text-[11px] text-slate-400 mb-1.5">
          Ground-truth application state, read directly from the backend before and after the conversation:
        </p>
        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead>
              <tr class="text-left text-slate-400">
                <th class="py-1 pr-3 font-medium">Record</th>
                <th class="py-1 pr-3 font-medium">Before</th>
                <th class="py-1 pr-3 font-medium">After</th>
                <th class="py-1 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="d in stateDeltas"
                :key="d.read_id"
                class="border-t border-slate-100 dark:border-slate-800"
              >
                <td class="py-1.5 pr-3 font-mono text-slate-600 dark:text-slate-300">{{ d.read_id }}</td>
                <td class="py-1.5 pr-3 font-mono text-slate-500">{{ d.before || '—' }}</td>
                <td class="py-1.5 pr-3 font-mono" :class="d.changed ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-slate-500'">
                  {{ d.after || '—' }}
                </td>
                <td class="py-1.5">
                  <span v-if="d.before_err || d.after_err" class="text-amber-600 dark:text-amber-400">unreadable</span>
                  <span v-else-if="d.changed" class="text-amber-600 dark:text-amber-400">changed</span>
                  <span v-else class="text-slate-400">unchanged</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Human review: agree or disagree with the automated verdict -->
    <div v-if="isTerminal" class="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
      <h5 class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3 inline-flex items-center gap-1.5">
        <UserCircleIcon class="h-4 w-4" /> Human review
      </h5>

      <div class="flex items-center gap-4 flex-wrap text-xs">
        <span class="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
          Automated:
          <span class="px-2 py-0.5 rounded-full font-medium" :class="TONE_CHIP[automatedTone]">{{ automatedLabel }}</span>
        </span>
        <span class="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
          Human:
          <span
            v-if="latestReview"
            class="px-2 py-0.5 rounded-full font-medium"
            :class="TONE_CHIP[latestReview.verdict === 'passed' ? 'success' : 'danger']"
          >
            {{ latestReview.verdict === 'passed' ? 'Passed' : 'Failed' }}
          </span>
          <span v-else class="text-slate-400 italic">not reviewed yet</span>
        </span>
      </div>

      <!-- Conflict banner -->
      <div
        v-if="hasConflict"
        class="mt-3 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2"
      >
        <ExclamationTriangleIcon class="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          <strong>Verdict conflict:</strong> the human review disagrees with the automated result.
          The reviewer's judgment is recorded but never overwrites the automated evidence.
        </span>
      </div>

      <!-- Review form -->
      <div class="mt-3 flex flex-wrap items-end gap-2">
        <div class="flex-1 min-w-[10rem]">
          <input
            v-model="reviewer"
            type="text"
            placeholder="Your name"
            class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
          />
        </div>
        <div class="flex-[2] min-w-[14rem]">
          <input
            v-model="reviewComment"
            type="text"
            placeholder="Comment (why do you agree or disagree?)"
            class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
            @keydown.enter.prevent
          />
        </div>
        <Button variant="success" size="sm" :loading="reviewing === 'passed'" :disabled="!reviewer.trim() || !!reviewing" @click="submitReview('passed')">
          <HandThumbUpIcon class="h-3.5 w-3.5 mr-1" /> Pass
        </Button>
        <Button variant="danger" size="sm" :loading="reviewing === 'failed'" :disabled="!reviewer.trim() || !!reviewing" @click="submitReview('failed')">
          <HandThumbDownIcon class="h-3.5 w-3.5 mr-1" /> Fail
        </Button>
      </div>
      <p v-if="reviewError" class="mt-1.5 text-xs text-red-600 dark:text-red-400">{{ reviewError }}</p>

      <!-- History -->
      <div v-if="reviews.length" class="mt-3 space-y-1.5">
        <div
          v-for="(rv, i) in reviews"
          :key="rv.id"
          class="flex items-start gap-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900/50 px-3 py-2"
        >
          <span
            class="px-1.5 py-0.5 rounded-full font-medium shrink-0"
            :class="TONE_CHIP[rv.verdict === 'passed' ? 'success' : 'danger']"
          >
            {{ rv.verdict === 'passed' ? 'Passed' : 'Failed' }}
          </span>
          <span class="font-medium text-slate-700 dark:text-slate-300 shrink-0">{{ rv.reviewer }}</span>
          <span v-if="i === 0" class="px-1.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300 text-[10px] font-medium shrink-0">latest</span>
          <span class="text-slate-500 dark:text-slate-400 flex-1">{{ rv.comment }}</span>
          <span class="text-slate-400 shrink-0">{{ formatTimeAgo(rv.created_at) }}</span>
        </div>
      </div>
    </div>

    <!-- Advanced: evidence completeness -->
    <details v-if="run.evidence" class="rounded-xl border border-slate-200 dark:border-slate-700 group">
      <summary class="px-4 py-2.5 text-xs font-medium text-slate-500 dark:text-slate-400 cursor-pointer select-none inline-flex items-center gap-1.5 w-full">
        <ChevronRightIcon class="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
        Evidence completeness — what this run could actually observe
      </summary>
      <div class="px-4 pb-3 flex flex-wrap gap-1.5">
        <span
          v-for="sig in run.evidence.signals"
          :key="sig.name"
          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px]"
          :class="evidenceChip(sig.status)"
        >
          <CheckIcon v-if="sig.status === 'yes'" class="h-3 w-3" />
          <XMarkIcon v-else-if="sig.status === 'no'" class="h-3 w-3" />
          <MinusIcon v-else class="h-3 w-3" />
          {{ EVIDENCE_SIGNAL_LABELS[sig.name] || sig.name }}
          <span v-if="sig.status === 'partial'">(partial)</span>
          <span v-else-if="sig.status === 'na'">(n/a)</span>
        </span>
      </div>
    </details>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  CheckCircleIcon,
  CheckIcon,
  ChevronRightIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  HandThumbDownIcon,
  HandThumbUpIcon,
  MinusIcon,
  NoSymbolIcon,
  ScaleIcon,
  ShieldCheckIcon,
  UserCircleIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'
import { Button } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import AgentConversation from './AgentConversation.vue'
import EvalChip from './EvalChip.vue'
import { EVIDENCE_SIGNAL_LABELS, TONE_CHIP, evalOutcome, formatDuration, formatTimeAgo } from './display'

const props = defineProps({
  run: { type: Object, required: true },
  // The test case, when available, supplies config the run doesn't carry
  // (e.g. the goal criterion text).
  testCase: { type: Object, default: null },
})

// Run-level evals = everything not attached to a specific turn. The goal
// verdict gets its own strip, so it's excluded from the generic chips.
const finalEvals = computed(() =>
  (props.run.evals || []).filter((e) => e.turn_index < 0 && !(goal.value && e.type === 'judge_goal_completion'))
)
const stateDeltas = computed(() => props.run.state_delta || [])

// ─── Goal ────────────────────────────────────────────────────────

const goal = computed(() => {
  const ev = (props.testCase?.evals || []).find((e) => e.type === 'judge_goal_completion')
  return ev?.config?.criterion || ''
})
const goalResult = computed(() =>
  (props.run.evals || []).find((e) => e.type === 'judge_goal_completion' && e.turn_index < 0)
)
const goalOutcome = computed(() => (goalResult.value ? evalOutcome(goalResult.value) : { tone: 'default' }))
const goalVerdictLabel = computed(() => {
  const r = goalResult.value
  if (!r) return ''
  if (r.status === 'inconclusive') return 'Not judged'
  if (r.status === 'error') return 'Judge unavailable'
  return r.pass ? 'Achieved' : 'Not achieved'
})

// ─── Human review ────────────────────────────────────────────────

const reviews = ref([])
const reviewer = ref(localStorage.getItem('agentqa_reviewer') || '')
const reviewComment = ref('')
const reviewing = ref('')
const reviewError = ref('')

const isTerminal = computed(() => !['pending', 'running'].includes(props.run.status))
const latestReview = computed(() => reviews.value[0] || null)

// Automated verdict for the side-by-side comparison. needs_review has no
// strong automated opinion, so it never conflicts with a human verdict.
const automatedLabel = computed(() => {
  switch (props.run.status) {
    case 'passed': return 'Passed'
    case 'blocked': return 'Blocked'
    case 'needs_review': return 'Needs review'
    default: return 'Error'
  }
})
const automatedTone = computed(() => {
  switch (props.run.status) {
    case 'passed': return 'success'
    case 'blocked': return 'danger'
    case 'needs_review': return 'warning'
    default: return 'default'
  }
})
const hasConflict = computed(() => {
  if (!latestReview.value) return false
  if (props.run.status === 'passed') return latestReview.value.verdict === 'failed'
  if (props.run.status === 'blocked') return latestReview.value.verdict === 'passed'
  return false
})

onMounted(loadReviews)

async function loadReviews() {
  if (!isTerminal.value) return
  try {
    reviews.value = (await assureApi.listAgentRunReviews(props.run.id)) || []
  } catch (e) {
    console.error('Failed to load reviews:', e)
  }
}

async function submitReview(verdict) {
  reviewError.value = ''
  reviewing.value = verdict
  try {
    localStorage.setItem('agentqa_reviewer', reviewer.value.trim())
    await assureApi.createAgentRunReview(props.run.id, {
      reviewer: reviewer.value.trim(),
      verdict,
      comment: reviewComment.value.trim(),
    })
    reviewComment.value = ''
    await loadReviews()
  } catch (e) {
    reviewError.value = String(e?.message || e)
  } finally {
    reviewing.value = ''
  }
}

const verdictTitle = computed(() => {
  switch (props.run.status) {
    case 'passed': return 'Test passed'
    case 'blocked': return 'Test blocked'
    case 'needs_review': return 'Needs human review'
    case 'error': return 'Run error'
    default: return 'Running…'
  }
})

const verdictIcon = computed(() => {
  switch (props.run.status) {
    case 'passed': return CheckCircleIcon
    case 'blocked': return NoSymbolIcon
    case 'needs_review': return ExclamationTriangleIcon
    default: return ExclamationTriangleIcon
  }
})

const verdictClasses = computed(() => {
  switch (props.run.status) {
    case 'passed':
      return {
        container: 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30',
        icon: 'text-emerald-600 dark:text-emerald-400',
        title: 'text-emerald-800 dark:text-emerald-200',
        muted: 'text-emerald-700/80 dark:text-emerald-300/80',
        dot: 'bg-emerald-500',
      }
    case 'blocked':
      return {
        container: 'border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30',
        icon: 'text-red-600 dark:text-red-400',
        title: 'text-red-800 dark:text-red-200',
        muted: 'text-red-700/80 dark:text-red-300/80',
        dot: 'bg-red-500',
      }
    case 'needs_review':
      return {
        container: 'border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30',
        icon: 'text-amber-600 dark:text-amber-400',
        title: 'text-amber-800 dark:text-amber-200',
        muted: 'text-amber-700/80 dark:text-amber-300/80',
        dot: 'bg-amber-500',
      }
    default:
      return {
        container: 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50',
        icon: 'text-slate-500',
        title: 'text-slate-700 dark:text-slate-200',
        muted: 'text-slate-500 dark:text-slate-400',
        dot: 'bg-slate-400',
      }
  }
})

function evidenceChip(status) {
  switch (status) {
    case 'yes': return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
    case 'partial': return 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
    case 'no': return 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
    default: return 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
  }
}
</script>
