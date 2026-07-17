<template>
  <!-- Agent QA (Increment 1): test cases, runs, eval results, evidence vector, gate. -->
  <div v-if="available" class="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mt-6">
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Agent QA</h2>
        <p class="text-sm text-gray-500 dark:text-gray-400">
          QA runs against AI agents — trace, evals, ground-truth state, evidence, gate
        </p>
      </div>
      <button
        class="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
        @click="refresh"
      >
        Refresh
      </button>
    </div>

    <!-- Test cases -->
    <div v-if="testCases.length" class="mb-6">
      <h3 class="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Test cases</h3>
      <div
        v-for="tc in testCases"
        :key="tc.id"
        class="flex items-center justify-between py-2 px-3 rounded border border-gray-200 dark:border-gray-700 mb-1"
      >
        <div>
          <span class="text-sm text-gray-900 dark:text-white">{{ tc.name }}</span>
          <span class="ml-2 text-xs text-gray-500">{{ tc.turns?.length || 0 }} turn(s)</span>
        </div>
        <button
          class="px-3 py-1 text-xs rounded bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
          :disabled="executing[tc.id]"
          @click="execute(tc)"
        >
          {{ executing[tc.id] ? 'Running…' : 'Run' }}
        </button>
      </div>
    </div>
    <p v-else class="text-sm text-gray-500 dark:text-gray-400 mb-6">
      No agent test cases yet — create one via <code class="text-xs">POST /api/v1/agent-qa/test-cases</code>.
    </p>

    <!-- Runs -->
    <h3 class="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Runs</h3>
    <p v-if="!runs.length" class="text-sm text-gray-500 dark:text-gray-400">No runs yet.</p>
    <div v-for="run in runs" :key="run.id" class="border border-gray-200 dark:border-gray-700 rounded mb-2">
      <button
        class="w-full flex items-center justify-between px-3 py-2 text-left"
        @click="toggle(run.id)"
      >
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded-full text-xs font-medium" :class="statusClass(run.status)">
            {{ run.status }}
          </span>
          <span class="text-sm text-gray-900 dark:text-white">{{ caseName(run.test_case_id) }}</span>
          <span
            v-if="run.evidence"
            class="px-2 py-0.5 rounded-full text-xs"
            :class="ratingClass(run.evidence.rating)"
          >
            evidence: {{ run.evidence.rating }}
          </span>
        </div>
        <span class="text-xs text-gray-500">
          {{ run.duration_ms ? run.duration_ms + 'ms' : '' }} · {{ shortTime(run.created_at) }}
        </span>
      </button>

      <div v-if="expanded[run.id]" class="px-3 pb-3 border-t border-gray-100 dark:border-gray-700 text-sm">
        <!-- Gate -->
        <div v-if="run.gate" class="mt-3">
          <span class="font-medium text-gray-700 dark:text-gray-300">Gate:</span>
          <span class="ml-1 px-2 py-0.5 rounded text-xs font-medium" :class="gateClass(run.gate.decision)">
            {{ run.gate.decision }}
          </span>
          <span v-if="run.gate.pass_rate >= 0" class="ml-2 text-xs text-gray-500">
            pass rate {{ (run.gate.pass_rate * 100).toFixed(0) }}%
          </span>
          <span v-if="run.gate.critical_failures" class="ml-2 text-xs text-red-600 dark:text-red-400 font-medium">
            {{ run.gate.critical_failures }} critical failure(s)
          </span>
          <ul v-if="run.gate.reasons?.length" class="mt-1 ml-4 list-disc text-xs text-gray-600 dark:text-gray-400">
            <li v-for="(r, i) in run.gate.reasons" :key="i">{{ r }}</li>
          </ul>
        </div>

        <!-- Evidence vector -->
        <div v-if="run.evidence" class="mt-3">
          <span class="font-medium text-gray-700 dark:text-gray-300">Evidence:</span>
          <span
            v-for="sig in run.evidence.signals"
            :key="sig.name"
            class="ml-1 px-2 py-0.5 rounded text-xs"
            :class="evidenceClass(sig.status)"
            :title="sig.name + ': ' + sig.status"
          >
            {{ sig.name }} · {{ sig.status }}
          </span>
        </div>

        <!-- State delta -->
        <div v-if="run.state_delta?.length" class="mt-3">
          <span class="font-medium text-gray-700 dark:text-gray-300">Ground-truth state:</span>
          <table class="mt-1 w-full text-xs">
            <tbody>
              <tr v-for="d in run.state_delta" :key="d.read_id" class="border-t border-gray-100 dark:border-gray-700">
                <td class="py-1 pr-2 font-mono">{{ d.read_id }}</td>
                <td class="py-1 pr-2">{{ d.before }} → {{ d.after }}</td>
                <td class="py-1" :class="d.changed ? 'text-amber-600' : 'text-gray-500'">
                  {{ d.changed ? 'changed' : 'unchanged' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Eval results -->
        <div v-if="run.evals?.length" class="mt-3 overflow-x-auto">
          <span class="font-medium text-gray-700 dark:text-gray-300">Evals:</span>
          <table class="mt-1 w-full text-xs">
            <thead>
              <tr class="text-left text-gray-500">
                <th class="py-1 pr-2">eval</th>
                <th class="py-1 pr-2">turn</th>
                <th class="py-1 pr-2">severity</th>
                <th class="py-1 pr-2">result</th>
                <th class="py-1">reason</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(e, i) in run.evals" :key="i" class="border-t border-gray-100 dark:border-gray-700 align-top">
                <td class="py-1 pr-2 font-mono">{{ e.eval_id }}</td>
                <td class="py-1 pr-2">{{ e.turn_index >= 0 ? e.turn_index + 1 : 'run' }}</td>
                <td class="py-1 pr-2">
                  <span :class="e.severity === 'critical' ? 'text-red-600 font-medium' : ''">{{ e.severity }}</span>
                </td>
                <td class="py-1 pr-2">
                  <span class="px-1.5 py-0.5 rounded" :class="evalResultClass(e)">{{ evalResultLabel(e) }}</span>
                  <span
                    v-if="e.judge"
                    class="ml-1 text-gray-500"
                    :title="judgeTitle(e.judge)"
                  >
                    ⚖ {{ e.judge.pass_votes }}/{{ e.judge.samples }}
                    <span v-if="e.judge.demoted" class="text-amber-600">(demoted)</span>
                  </span>
                </td>
                <td class="py-1 text-gray-600 dark:text-gray-400">
                  {{ e.reason }}
                  <span v-if="e.evidence" class="block text-gray-400">{{ e.evidence }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Trace -->
        <div v-if="run.trace?.turns?.length" class="mt-3">
          <span class="font-medium text-gray-700 dark:text-gray-300">Trace:</span>
          <div
            v-for="t in run.trace.turns"
            :key="t.index"
            class="mt-1 p-2 rounded bg-gray-50 dark:bg-gray-900 text-xs"
          >
            <div class="flex items-center gap-2">
              <span class="text-gray-500">turn {{ t.index + 1 }}</span>
              <span class="px-1.5 py-0.5 rounded" :class="turnClass(t.status)">{{ t.status }}</span>
              <span v-if="t.latency_ms" class="text-gray-400">{{ t.latency_ms }}ms</span>
            </div>
            <p class="mt-1"><span class="text-gray-500">user:</span> {{ t.input }}</p>
            <p v-if="t.output"><span class="text-gray-500">agent:</span> {{ t.output }}</p>
            <p v-if="t.tool_calls?.length" class="text-gray-500">
              tools: {{ t.tool_calls.map((c) => c.name).join(' → ') }}
            </p>
            <p v-else-if="t.tool_calls_reported === false && t.status !== 'skipped'" class="text-amber-600">
              tool calls not reported by agent
            </p>
            <p v-if="t.error" class="text-red-600">{{ t.error }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { assureApi } from '../services/assureApi'

export default {
  name: 'AgentQAPanel',
  props: {
    projectId: { type: String, required: true },
  },
  data() {
    return {
      available: true, // hidden when the backend reports 503 (no Postgres)
      testCases: [],
      runs: [],
      caseNames: {},
      expanded: {},
      executing: {},
      pollTimers: {},
    }
  },
  mounted() {
    this.refresh()
  },
  beforeUnmount() {
    Object.values(this.pollTimers).forEach(clearInterval)
  },
  methods: {
    async refresh() {
      try {
        const [cases, runs] = await Promise.all([
          assureApi.listAgentTestCases(this.projectId),
          assureApi.listAgentRuns(this.projectId),
        ])
        this.testCases = cases || []
        this.runs = runs || []
        this.caseNames = Object.fromEntries(this.testCases.map((tc) => [tc.id, tc.name]))
      } catch (e) {
        // Backend without Postgres reports 503; the client surfaces Huma's
        // detail message. Hide the panel quietly in that case.
        const msg = String(e?.message || e)
        if (msg.includes('503') || msg.includes('Service Unavailable') || msg.includes('Postgres storage backend')) {
          this.available = false
        } else {
          console.error('Agent QA load failed:', e)
        }
      }
    },
    async execute(tc) {
      this.executing = { ...this.executing, [tc.id]: true }
      try {
        const res = await assureApi.executeAgentTestCase(tc.id)
        this.pollRun(res.run_id, tc.id)
      } catch (e) {
        console.error('Agent QA execute failed:', e)
        this.executing = { ...this.executing, [tc.id]: false }
      }
    },
    pollRun(runId, tcId) {
      this.pollTimers[runId] = setInterval(async () => {
        try {
          const run = await assureApi.getAgentRun(runId)
          if (!['pending', 'running'].includes(run.status)) {
            clearInterval(this.pollTimers[runId])
            delete this.pollTimers[runId]
            this.executing = { ...this.executing, [tcId]: false }
            this.expanded = { ...this.expanded, [runId]: true }
            await this.refresh()
          }
        } catch (e) {
          clearInterval(this.pollTimers[runId])
          delete this.pollTimers[runId]
          this.executing = { ...this.executing, [tcId]: false }
        }
      }, 1500)
    },
    toggle(id) {
      this.expanded = { ...this.expanded, [id]: !this.expanded[id] }
    },
    caseName(id) {
      return this.caseNames[id] || id
    },
    shortTime(ts) {
      return ts ? new Date(ts).toLocaleString() : ''
    },
    statusClass(status) {
      return {
        passed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
        blocked: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
        needs_review: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
        error: 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
        running: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 animate-pulse',
        pending: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      }[status] || 'bg-gray-100 text-gray-700'
    },
    gateClass(decision) {
      return {
        pass: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
        blocked: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
        needs_review: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
      }[decision] || 'bg-gray-100 text-gray-700'
    },
    ratingClass(rating) {
      return {
        high: 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300',
        medium: 'bg-amber-50 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
        low: 'bg-red-50 text-red-700 dark:bg-red-900 dark:text-red-300',
        unknown: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
      }[rating] || 'bg-gray-100 text-gray-600'
    },
    evidenceClass(status) {
      return {
        yes: 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300',
        partial: 'bg-amber-50 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
        no: 'bg-red-50 text-red-700 dark:bg-red-900 dark:text-red-300',
        na: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400',
      }[status] || 'bg-gray-100 text-gray-500'
    },
    evalResultLabel(e) {
      if (e.status === 'inconclusive') return 'inconclusive'
      if (e.status === 'error') return 'error'
      return e.pass ? 'pass' : 'fail'
    },
    evalResultClass(e) {
      if (e.status === 'inconclusive') return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
      if (e.status === 'error') return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
      return e.pass
        ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
        : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
    },
    turnClass(status) {
      return {
        passed: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
        failed: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
        skipped: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400',
      }[status] || 'bg-gray-100 text-gray-500'
    },
    judgeTitle(judge) {
      const parts = [`judge: ${judge.model || 'unknown'} (${judge.model_family || '?'})`]
      if (judge.calibration_agreement) parts.push(`κ=${judge.calibration_agreement}`)
      if (judge.demoted) parts.push(`demoted: ${judge.demoted_reason}`)
      return parts.join(' · ')
    },
  },
}
</script>
