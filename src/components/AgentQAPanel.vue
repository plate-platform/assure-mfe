<template>
  <!--
    Agent Testing (Agent QA) — QA runs against AI agents.
    Container: test-case list (Single-Turn vs Multi-Turn), creation wizard,
    and run history with chat-style run details. Hidden entirely when the
    backend doesn't support agent QA (non-Postgres → 503).
  -->
  <Card :padding="false">
    <template #header>
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="h-9 w-9 shrink-0 rounded-lg bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center">
            <BeakerIcon class="h-5 w-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div class="min-w-0">
            <h2 class="text-base font-semibold text-slate-900 dark:text-white">Agent Testing</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 truncate">
              Conversation tests with tool, state, and safety checks
            </p>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="sm" :disabled="loading || !available" @click="refresh">
            <ArrowPathIcon class="h-4 w-4" :class="loading ? 'animate-spin' : ''" />
          </Button>
          <Button variant="purple" size="sm" :disabled="!available" @click="showCreate = true">
            <PlusIcon class="h-4 w-4 mr-1" /> New Agent Test
          </Button>
        </div>
      </div>
    </template>

    <div class="p-5">
      <!-- Backend without agent QA support (non-Postgres) -->
      <EmptyState
        v-if="!available"
        title="Agent Testing isn't available on this deployment"
        description="Agent QA requires Assure's Postgres storage backend. Configure database.postgres_dsn and restart the service to enable it."
        :icon="CircleStackIcon"
      />

      <!-- First-load skeleton -->
      <div v-else-if="loading && !loaded" class="space-y-3 animate-pulse">
        <div v-for="i in 3" :key="i" class="h-14 rounded-xl bg-slate-100 dark:bg-slate-700/50"></div>
      </div>

      <!-- Empty state -->
      <EmptyState
        v-else-if="!testCases.length"
        title="Test your first AI agent"
        description="Script a Single-Turn question or a Multi-Turn conversation, add expectations, and verify what the agent says, which tools it calls, and what really changed in your application."
        :icon="ChatBubbleLeftRightIcon"
      >
        <template #actions>
          <Button variant="purple" size="sm" @click="showCreate = true">
            <PlusIcon class="h-4 w-4 mr-1" /> Create a test
          </Button>
        </template>
      </EmptyState>

      <template v-else>
        <!-- Test cases -->
        <div class="space-y-2">
          <div
            v-for="tc in testCases"
            :key="tc.id"
            class="flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors"
            :class="tc.id === highlightCaseId
              ? 'border-purple-300 dark:border-purple-700 bg-purple-50/50 dark:bg-purple-900/10'
              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'"
          >
            <div
              class="h-9 w-9 shrink-0 rounded-lg flex items-center justify-center"
              :class="isMultiTurn(tc)
                ? 'bg-blue-50 dark:bg-blue-900/30'
                : 'bg-emerald-50 dark:bg-emerald-900/30'"
            >
              <ChatBubbleLeftRightIcon v-if="isMultiTurn(tc)" class="h-5 w-5 text-blue-500 dark:text-blue-400" />
              <ChatBubbleOvalLeftIcon v-else class="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-sm font-medium text-slate-900 dark:text-white truncate">{{ tc.name }}</span>
                <Badge :variant="isMultiTurn(tc) ? 'primary' : 'success'">
                  {{ isMultiTurn(tc) ? 'Multi-Turn' : 'Single-Turn' }}
                </Badge>
                <Badge v-if="isSimulated(tc)" variant="purple">AI-simulated ✨</Badge>
                <Badge v-else-if="isInteractive(tc)" variant="purple">Manual 💬</Badge>
              </div>
              <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                <template v-if="isInteractive(tc)">live chat</template>
                <template v-else-if="isSimulated(tc)">up to {{ tc.simulation.max_turns || 5 }} turns</template>
                <template v-else-if="isMultiTurn(tc)">{{ tc.turns.length }} turns</template>
                <template v-else>1 turn</template>
                · {{ checkCount(tc) }} check{{ checkCount(tc) === 1 ? '' : 's' }}
                <template v-if="agentName(tc.agent_id)"> · {{ agentName(tc.agent_id) }}</template>
              </p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <StatusBadge v-if="lastRunFor(tc.id)" :status="statusBadgeFor(lastRunFor(tc.id))" />
              <!-- Manual cases: chat live instead of batch run -->
              <Button
                v-if="isInteractive(tc)"
                variant="purple"
                size="sm"
                @click="openChat(tc)"
              >
                <ChatBubbleLeftRightIcon class="h-3.5 w-3.5 mr-1" /> Chat
              </Button>
              <template v-else>
              <Button
                variant="secondary"
                size="sm"
                :loading="!!executing[tc.id]"
                :disabled="!!executing[tc.id] || !!executingSuite[tc.id]"
                @click="execute(tc)"
              >
                <PlayIcon v-if="!executing[tc.id]" class="h-3.5 w-3.5 mr-1" />
                {{ executing[tc.id] ? 'Running…' : 'Run' }}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                :loading="!!executingSuite[tc.id]"
                :disabled="!!executing[tc.id] || !!executingSuite[tc.id]"
                :title="isSimulated(tc)
                  ? 'Run 3 independent AI-simulated conversations — pass^3 shows whether the agent holds its line across repeated attacks'
                  : 'Run a 3-sample suite — agents are stochastic, so a distribution is more trustworthy than one run'"
                @click="executeSuite(tc)"
              >
                ×3
              </Button>
              </template>
            </div>
          </div>
        </div>

        <!-- Suite runs (distributions) -->
        <div v-if="groups.length" class="mt-6">
          <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
            Suite runs — distributions &amp; baselines
          </h3>
          <div class="space-y-2">
            <AgentGroupCard
              v-for="group in groups"
              :key="group.id"
              :group="group"
              :case-name="caseName(group.test_case_id)"
              :simulated="isSimulated(caseFor(group.test_case_id))"
              @refresh="refresh"
            />
          </div>
        </div>

        <!-- Runs -->
        <div v-if="runs.length" class="mt-6">
          <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Recent runs</h3>
          <div class="space-y-2">
            <div
              v-for="run in runs"
              :key="run.id"
              class="rounded-xl border overflow-hidden transition-colors"
              :class="expanded[run.id]
                ? 'border-slate-300 dark:border-slate-600'
                : 'border-slate-200 dark:border-slate-700'"
            >
              <button
                type="button"
                class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                @click="toggle(run.id)"
              >
                <span
                  class="px-2 py-0.5 rounded-full text-xs font-medium shrink-0 inline-flex items-center gap-1"
                  :class="TONE_CHIP[runMeta(run).tone]"
                >
                  <span
                    v-if="runMeta(run).pulse"
                    class="h-1.5 w-1.5 rounded-full bg-current animate-pulse"
                  ></span>
                  {{ runMeta(run).label }}
                </span>
                <span class="text-sm text-slate-800 dark:text-slate-200 truncate">{{ caseName(run.test_case_id) }}</span>
                <span
                  v-if="failureSnippet(run)"
                  class="hidden md:inline text-xs text-red-600/80 dark:text-red-400/80 truncate flex-1"
                >
                  {{ failureSnippet(run) }}
                </span>
                <span v-else class="flex-1"></span>
                <span class="text-xs text-slate-400 shrink-0 inline-flex items-center gap-2">
                  <span v-if="run.duration_ms">{{ formatDuration(run.duration_ms) }}</span>
                  <span>{{ formatTimeAgo(run.created_at) }}</span>
                  <ChevronDownIcon class="h-4 w-4 transition-transform" :class="expanded[run.id] ? 'rotate-180' : ''" />
                </span>
              </button>
              <div v-if="expanded[run.id]" class="border-t border-slate-200 dark:border-slate-700 p-4 bg-slate-50/50 dark:bg-slate-900/30">
                <AgentRunDetail :run="run" :test-case="caseFor(run.test_case_id)" />
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- Creation wizard -->
    <AgentTestCaseModal
      :show="showCreate"
      :project-id="projectId"
      :agents="agents"
      :environments="environments"
      @close="showCreate = false"
      @created="onCreated"
    />

    <!-- Interactive chat -->
    <AgentChatModal
      v-if="chatCase"
      :show="!!chatCase"
      :test-case="chatCase"
      @close="chatCase = null"
      @assessed="refresh"
    />
  </Card>
</template>

<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  ArrowPathIcon,
  BeakerIcon,
  ChatBubbleLeftRightIcon,
  ChatBubbleOvalLeftIcon,
  ChevronDownIcon,
  CircleStackIcon,
  PlayIcon,
  PlusIcon,
} from '@heroicons/vue/24/outline'
import { Badge, Button, Card, EmptyState, StatusBadge } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import AgentChatModal from './agentqa/AgentChatModal.vue'
import AgentGroupCard from './agentqa/AgentGroupCard.vue'
import AgentRunDetail from './agentqa/AgentRunDetail.vue'
import AgentTestCaseModal from './agentqa/AgentTestCaseModal.vue'
import {
  RUN_STATUS_META,
  TONE_CHIP,
  formatDuration,
  formatTimeAgo,
  isInteractive,
  isMultiTurn,
  isSimulated,
} from './agentqa/display'

const props = defineProps({
  projectId: { type: String, required: true },
})

const available = ref(true)
const loading = ref(false)
const loaded = ref(false)
const showCreate = ref(false)
const chatCase = ref(null)
const highlightCaseId = ref('')

const testCases = ref([])
const runs = ref([])
const groups = ref([])
const agents = ref([])
const environments = ref([])
const caseNames = ref({})
const agentNames = ref({})
const expanded = reactive({})
const executing = reactive({})
const executingSuite = reactive({})
const pollTimers = {}

onMounted(refresh)
onBeforeUnmount(() => Object.values(pollTimers).forEach(clearInterval))

async function refresh() {
  loading.value = true
  try {
    const [cases, runList, groupList, agentList, envList] = await Promise.all([
      assureApi.listAgentTestCases(props.projectId),
      assureApi.listAgentRuns(props.projectId),
      assureApi.listAgentRunGroups(props.projectId),
      assureApi.listQAAgents(props.projectId),
      assureApi.listAgentEnvironments(props.projectId),
    ])
    testCases.value = cases || []
    runs.value = runList || []
    groups.value = groupList || []
    agents.value = agentList || []
    environments.value = envList || []
    caseNames.value = Object.fromEntries(testCases.value.map((tc) => [tc.id, tc.name]))
    agentNames.value = Object.fromEntries(agents.value.map((a) => [a.id, a.name]))
    loaded.value = true
  } catch (e) {
    // Backend without Postgres reports 503 (surfaced as Huma's detail
    // message) — hide the panel quietly in that case.
    const msg = String(e?.message || e)
    if (msg.includes('503') || msg.includes('Service Unavailable') || msg.includes('Postgres storage backend')) {
      available.value = false
    } else {
      console.error('Agent QA load failed:', e)
    }
  } finally {
    loading.value = false
  }
}

async function execute(tc) {
  executing[tc.id] = true
  try {
    const res = await assureApi.executeAgentTestCase(tc.id)
    pollRun(res.run_id, tc.id)
  } catch (e) {
    console.error('Agent QA execute failed:', e)
    executing[tc.id] = false
  }
}

async function executeSuite(tc) {
  executingSuite[tc.id] = true
  try {
    const res = await assureApi.executeAgentSuite(tc.id, 3)
    pollGroup(res.group_id, tc.id)
  } catch (e) {
    console.error('Agent QA suite failed:', e)
    executingSuite[tc.id] = false
  }
}

function pollGroup(groupId, tcId) {
  pollTimers[groupId] = setInterval(async () => {
    try {
      const group = await assureApi.getAgentRunGroup(groupId)
      if (!['pending', 'running'].includes(group.status)) {
        clearInterval(pollTimers[groupId])
        delete pollTimers[groupId]
        executingSuite[tcId] = false
        await refresh()
      }
    } catch {
      clearInterval(pollTimers[groupId])
      delete pollTimers[groupId]
      executingSuite[tcId] = false
    }
  }, 2000)
}

function pollRun(runId, tcId) {
  pollTimers[runId] = setInterval(async () => {
    try {
      const run = await assureApi.getAgentRun(runId)
      if (!['pending', 'running'].includes(run.status)) {
        clearInterval(pollTimers[runId])
        delete pollTimers[runId]
        executing[tcId] = false
        expanded[runId] = true
        await refresh()
      }
    } catch {
      clearInterval(pollTimers[runId])
      delete pollTimers[runId]
      executing[tcId] = false
    }
  }, 1500)
}

function onCreated(tc) {
  showCreate.value = false
  highlightCaseId.value = tc.id
  setTimeout(() => (highlightCaseId.value = ''), 4000)
  refresh()
}

function toggle(id) {
  expanded[id] = !expanded[id]
}

function caseName(id) {
  return caseNames.value[id] || 'Deleted test'
}

function openChat(tc) {
  chatCase.value = tc
}

function caseFor(id) {
  return testCases.value.find((tc) => tc.id === id) || null
}

function agentName(id) {
  return agentNames.value[id] || ''
}

function checkCount(tc) {
  const turnEvals = (tc.turns || []).reduce((n, t) => n + (t.evals?.length || 0), 0)
  return turnEvals + (tc.evals?.length || 0)
}

function lastRunFor(tcId) {
  return runs.value.find((r) => r.test_case_id === tcId) || null
}

// StatusBadge understands passed/failed/running/pending — map ours onto it.
function statusBadgeFor(run) {
  switch (run.status) {
    case 'passed': return 'passed'
    case 'blocked': return 'failed'
    case 'needs_review': return 'pending'
    case 'running': case 'pending': return 'running'
    default: return 'default'
  }
}

function runMeta(run) {
  return RUN_STATUS_META[run.status] || { label: run.status, tone: 'default' }
}

// The first gate reason, so failed runs explain themselves in the list row.
function failureSnippet(run) {
  if (run.status === 'passed' || !run.gate?.reasons?.length) return ''
  return run.gate.reasons[0]
}
</script>
