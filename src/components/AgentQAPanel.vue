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
          <Button variant="ghost" size="sm" :disabled="!available" title="Ask Plate about Agent QA — explains checks, personas, gating, and drift" @click="askAboutAgentQA">
            <ChatBubbleLeftRightIcon class="h-4 w-4 mr-1" /> Ask Plate
          </Button>
          <Button variant="secondary" size="sm" :disabled="!available || !agents.length" title="Generate draft tests with AI" @click="showGenerate = true">
            <SparklesIcon class="h-4 w-4 mr-1" /> Generate
          </Button>
          <Button variant="purple" size="sm" :disabled="!available" @click="openCreate">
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
        <!-- Needs review: AI-generated drafts (not runnable until approved) -->
        <div v-if="draftCases.length" class="mb-6">
          <h3 class="text-xs font-semibold uppercase tracking-wide text-amber-500 mb-2 inline-flex items-center gap-1.5">
            <SparklesIcon class="h-4 w-4" /> Needs review — {{ draftCases.length }} generated draft{{ draftCases.length === 1 ? '' : 's' }}
          </h3>
          <div class="space-y-2">
            <div v-for="tc in draftCases" :key="tc.id" class="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/10 overflow-hidden">
              <div class="flex items-center gap-3 px-4 py-2.5">
                <span v-if="tc.category" class="px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0" :class="TONE_CHIP[(CATEGORY_META[tc.category] || {}).tone || 'default']">{{ categoryLabel(tc.category) }}</span>
                <span class="text-sm font-medium text-slate-900 dark:text-white truncate flex-1">{{ tc.name }}</span>
                <span class="text-[11px] text-slate-500 shrink-0">{{ isSimulated(tc) ? 'simulated' : (tc.turns?.length || 0) + ' turn' + ((tc.turns?.length || 0) === 1 ? '' : 's') }} · {{ checkCount(tc) }} check{{ checkCount(tc) === 1 ? '' : 's' }}</span>
                <button type="button" class="text-slate-400 hover:text-slate-600 shrink-0" @click="toggleDraft(tc.id)">
                  <ChevronDownIcon class="h-4 w-4 transition-transform" :class="expandedDraft[tc.id] ? 'rotate-180' : ''" />
                </button>
              </div>
              <!-- Preview -->
              <div v-if="expandedDraft[tc.id]" class="px-4 pb-3 border-t border-amber-200/60 dark:border-amber-900/40 pt-2 space-y-2 text-xs">
                <div v-if="isSimulated(tc)">
                  <span class="font-medium text-slate-500">Simulated user:</span>
                  <span class="text-slate-700 dark:text-slate-300"> {{ tc.simulation.persona }}</span>
                </div>
                <div v-else v-for="(t, ti) in tc.turns" :key="ti">
                  <span class="font-medium text-slate-500">Turn {{ ti + 1 }}:</span>
                  <span class="text-slate-700 dark:text-slate-300"> {{ t.input }}</span>
                </div>
                <div v-if="(tc.evals || []).length" class="flex flex-wrap gap-1.5 pt-1">
                  <span v-for="(e, ei) in tc.evals" :key="ei" class="px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                    {{ evalLabel(e) }}<span v-if="e.severity === 'critical'" class="text-red-500 font-semibold"> · veto</span>
                  </span>
                </div>
              </div>
              <!-- Actions -->
              <div class="flex items-center gap-2 px-4 py-2 border-t border-amber-200/60 dark:border-amber-900/40 bg-amber-50/60 dark:bg-amber-950/20">
                <Button variant="success" size="sm" :loading="!!draftBusy[tc.id]" @click="approveDraft(tc)">Approve</Button>
                <Button variant="secondary" size="sm" :disabled="!!draftBusy[tc.id]" @click="editCase(tc)">Edit</Button>
                <Button variant="ghost" size="sm" :disabled="!!draftBusy[tc.id]" @click="discardDraft(tc)">Discard</Button>
                <span class="text-[11px] text-slate-400 ml-auto">Generated · not runnable until approved</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Active test cases -->
        <div class="space-y-2">
          <div
            v-for="tc in pagedCases"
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
                <template v-if="isInteractive(tc)">
                  <template v-if="manualTurnLimit(tc) === 1">live chat · 1 message</template>
                  <template v-else-if="manualTurnLimit(tc) > 1">live chat · up to {{ manualTurnLimit(tc) }} messages</template>
                  <template v-else>live chat</template>
                </template>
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
                v-if="executing[tc.id] && runningRunId[tc.id]"
                variant="danger"
                size="sm"
                title="Stop this run"
                @click="stopRun(tc)"
              >
                <StopIcon class="h-3.5 w-3.5" />
              </Button>
              <Button
                v-else
                variant="ghost"
                size="sm"
                :loading="!!executingSuite[tc.id]"
                :disabled="!!executing[tc.id] || !!executingSuite[tc.id]"
                title="Test run × 3 — compares this run's distribution against the approved baseline to catch drift"
                @click="executeSuite(tc)"
              >
                <ArrowTrendingUpIcon v-if="!executingSuite[tc.id]" class="h-3.5 w-3.5 mr-1" /> Drift check
              </Button>
              </template>
              <!-- Overflow: edit / delete -->
              <Menu as="div" class="relative">
                <MenuButton
                  class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                  title="More actions"
                >
                  <EllipsisHorizontalIcon class="h-5 w-5" />
                </MenuButton>
                <MenuItems class="absolute right-0 z-20 mt-1 w-40 origin-top-right rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-1 shadow-lg focus:outline-none">
                  <MenuItem v-slot="{ active }">
                    <button
                      type="button"
                      class="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200"
                      :class="active ? 'bg-slate-100 dark:bg-slate-700' : ''"
                      @click="editCase(tc)"
                    >
                      <PencilSquareIcon class="h-4 w-4" /> Edit
                    </button>
                  </MenuItem>
                  <MenuItem v-slot="{ active }">
                    <button
                      type="button"
                      class="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-red-600 dark:text-red-400"
                      :class="active ? 'bg-red-50 dark:bg-red-900/20' : ''"
                      @click="askDeleteCase(tc)"
                    >
                      <TrashIcon class="h-4 w-4" /> Delete
                    </button>
                  </MenuItem>
                </MenuItems>
              </Menu>
            </div>
          </div>

          <!-- Test-case pagination -->
          <div v-if="casesTotalPages > 1" class="flex items-center justify-end gap-3 pt-1 text-xs text-slate-500 dark:text-slate-400">
            <span>Page {{ casesPage }} of {{ casesTotalPages }}</span>
            <div class="flex items-center gap-1">
              <button
                type="button"
                class="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700"
                :disabled="casesPage === 1"
                @click="casesPage--"
              >
                <ChevronLeftIcon class="h-4 w-4" />
              </button>
              <button
                type="button"
                class="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700"
                :disabled="casesPage === casesTotalPages"
                @click="casesPage++"
              >
                <ChevronRightIcon class="h-4 w-4" />
              </button>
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
              :default-expanded="group.id === justFinishedGroupId"
              @refresh="refresh"
            />
          </div>
        </div>

        <!-- Runs -->
        <div v-if="runs.length" class="mt-6">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-400">Recent runs · {{ runs.length }}</h3>
            <button
              type="button"
              class="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
              @click="confirmClearRuns = true"
            >
              <TrashIcon class="h-3.5 w-3.5" /> Clear runs
            </button>
          </div>
          <div class="space-y-2">
            <div
              v-for="run in pagedRuns"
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

          <!-- Runs pagination -->
          <div v-if="runsTotalPages > 1" class="flex items-center justify-end gap-3 pt-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Page {{ runsPage }} of {{ runsTotalPages }}</span>
            <div class="flex items-center gap-1">
              <button
                type="button"
                class="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700"
                :disabled="runsPage === 1"
                @click="runsPage--"
              >
                <ChevronLeftIcon class="h-4 w-4" />
              </button>
              <button
                type="button"
                class="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700"
                :disabled="runsPage === runsTotalPages"
                @click="runsPage++"
              >
                <ChevronRightIcon class="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- Delete test case confirmation -->
    <ConfirmationModal
      :show="!!confirmDeleteCase"
      type="danger"
      title="Delete test case?"
      :message="confirmDeleteCase ? `“${confirmDeleteCase.name}” and its run history will be permanently deleted. This cannot be undone.` : ''"
      confirm-text="Delete"
      :loading="mutating"
      @close="confirmDeleteCase = null"
      @confirm="doDeleteCase"
    />

    <!-- Clear runs confirmation -->
    <ConfirmationModal
      :show="confirmClearRuns"
      type="danger"
      title="Clear all run history?"
      :message="`All ${runs.length} run${runs.length === 1 ? '' : 's'} and their suite distributions will be deleted for this project. Test cases are kept.`"
      confirm-text="Clear runs"
      :loading="mutating"
      @close="confirmClearRuns = false"
      @confirm="doClearRuns"
    />

    <!-- Creation wizard -->
    <AgentTestCaseModal
      :show="showCreate"
      :project-id="projectId"
      :agents="agents"
      :environments="environments"
      :edit-case="editingCase"
      @close="closeCreate"
      @created="onCreated"
      @updated="onUpdated"
    />

    <!-- Generate with AI -->
    <AgentGenerateTestsModal
      v-if="showGenerate"
      :show="showGenerate"
      :project-id="projectId"
      :agents="agents"
      :environments="environments"
      @close="showGenerate = false"
      @generated="refresh"
    />

    <!-- Interactive chat -->
    <AgentChatModal
      v-if="chatCase"
      :show="!!chatCase"
      :test-case="chatCase"
      @close="chatCase = null"
      @assessed="refresh"
    />

    <!-- Live run view (streams a scripted/simulated run; Stop to cancel) -->
    <AgentLiveRunModal
      v-if="liveRun"
      :show="!!liveRun"
      :run-id="liveRun.runId"
      :test-case="liveRun.tc"
      @done="onLiveDone"
      @close="onLiveClose"
    />

  </Card>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue'
import {
  ArrowPathIcon,
  ArrowTrendingUpIcon,
  BeakerIcon,
  ChatBubbleLeftRightIcon,
  ChatBubbleOvalLeftIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleStackIcon,
  EllipsisHorizontalIcon,
  PencilSquareIcon,
  PlayIcon,
  PlusIcon,
  SparklesIcon,
  StopIcon,
  TrashIcon,
} from '@heroicons/vue/24/outline'
import { Badge, Button, Card, ConfirmationModal, EmptyState, StatusBadge } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import { askPlate, clearAssistantContext, publishAssistantContext } from '@/services/plateAssistant'
import AgentChatModal from './agentqa/AgentChatModal.vue'
import AgentGenerateTestsModal from './agentqa/AgentGenerateTestsModal.vue'
import AgentGroupCard from './agentqa/AgentGroupCard.vue'
import AgentLiveRunModal from './agentqa/AgentLiveRunModal.vue'
import AgentRunDetail from './agentqa/AgentRunDetail.vue'
import AgentTestCaseModal from './agentqa/AgentTestCaseModal.vue'
import {
  CATEGORY_META,
  RUN_STATUS_META,
  TONE_CHIP,
  categoryLabel,
  evalLabel,
  formatDuration,
  formatTimeAgo,
  isDraft,
  isInteractive,
  isMultiTurn,
  isSimulated,
  manualTurnLimit,
} from './agentqa/display'

const props = defineProps({
  projectId: { type: String, required: true },
})

const available = ref(true)
const loading = ref(false)
const loaded = ref(false)
const showCreate = ref(false)
const showGenerate = ref(false)
const editingCase = ref(null)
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
const expandedDraft = reactive({})
const draftBusy = reactive({})
const executing = reactive({})
const executingSuite = reactive({})
const runningRunId = reactive({}) // tc.id -> in-flight run id (for stop / background poll)
const liveRun = ref(null) // { runId, tc } — drives the live run modal
const justFinishedGroupId = ref('') // the Drift check whose report should auto-open
const pollTimers = {}

// Drafts (generated, awaiting review) vs active (runnable) cases.
const draftCases = computed(() => testCases.value.filter(isDraft))
const activeCases = computed(() => testCases.value.filter((tc) => !isDraft(tc)))

// ── Pagination (client-side; cases/runs are already loaded) ──
const casesPerPage = 6
const runsPerPage = 5
const casesPage = ref(1)
const runsPage = ref(1)
const casesTotalPages = computed(() => Math.max(1, Math.ceil(activeCases.value.length / casesPerPage)))
const runsTotalPages = computed(() => Math.max(1, Math.ceil(runs.value.length / runsPerPage)))
const pagedCases = computed(() => activeCases.value.slice((casesPage.value - 1) * casesPerPage, casesPage.value * casesPerPage))
const pagedRuns = computed(() => runs.value.slice((runsPage.value - 1) * runsPerPage, runsPage.value * runsPerPage))
// Clamp the current page when a list shrinks (delete / clear / refresh).
watch(casesTotalPages, (n) => { if (casesPage.value > n) casesPage.value = n })
watch(runsTotalPages, (n) => { if (runsPage.value > n) runsPage.value = n })

// ── Destructive actions ──
const confirmDeleteCase = ref(null) // the test case pending deletion
const confirmClearRuns = ref(false)
const mutating = ref(false)

function askDeleteCase(tc) {
  confirmDeleteCase.value = tc
}
async function doDeleteCase() {
  if (!confirmDeleteCase.value) return
  mutating.value = true
  try {
    await assureApi.deleteAgentTestCase(confirmDeleteCase.value.id)
    confirmDeleteCase.value = null
    await refresh()
  } catch (e) {
    console.error('Delete test case failed:', e)
  } finally {
    mutating.value = false
  }
}
async function doClearRuns() {
  mutating.value = true
  try {
    await assureApi.clearAgentRuns(props.projectId)
    confirmClearRuns.value = false
    await refresh()
  } catch (e) {
    console.error('Clear runs failed:', e)
  } finally {
    mutating.value = false
  }
}

onMounted(() => {
  refresh()
})
onBeforeUnmount(() => {
  Object.values(pollTimers).forEach(clearInterval)
  clearAssistantContext()
})

// ── Ask Plate integration ──
// The Assure MFE runs in a shell iframe. Rather than ship a second assistant,
// we publish what the QA user is looking at to the global "Ask Plate" panel
// (chat-mfe → ai-chat-api), so it can explain checks / suggest personas /
// reason about drift with real context. Re-published on every refresh().
function publishQAContext() {
  if (!available.value) return
  const agentSnap = (agents.value || []).slice(0, 12).map((a) => ({
    name: a.name,
    description: typeof a.description === 'string' ? a.description.slice(0, 240) : undefined,
    tools: Array.isArray(a.tools) ? a.tools.map((t) => t?.name || t).filter(Boolean).slice(0, 20) : undefined,
  }))
  const envSnap = (environments.value || []).slice(0, 12).map((e) => ({ name: e.name, type: e.type }))
  publishAssistantContext({
    scope: 'agent-qa',
    entity: 'Agent QA',
    route: '/assure',
    data: {
      feature: 'Agent QA — QA testing of AI agents (conversation tests with tool, state, and safety checks)',
      project_id: props.projectId,
      agents: agentSnap,
      environments: envSnap,
      counts: {
        agents: agents.value?.length || 0,
        environments: environments.value?.length || 0,
        test_cases: testCases.value?.length || 0,
        drafts: draftCases.value?.length || 0,
        active_cases: activeCases.value?.length || 0,
        runs: runs.value?.length || 0,
        drift_checks: groups.value?.length || 0,
      },
    },
  })
}

// Open the global Ask Plate panel seeded with a QA-oriented prompt. Opens the
// one shared assistant (not a second one) — context is already published.
function askAboutAgentQA() {
  publishQAContext()
  const agentNamesList = (agents.value || []).map((a) => a.name).filter(Boolean).slice(0, 5).join(', ')
  const seed = agentNamesList
    ? `I'm on the Agent QA (Agent Testing) page in Plate Assure. Help me design tests for these agents: ${agentNamesList}. What checks and personas would you suggest, and how is pass/fail decided?`
    : `I'm on the Agent QA (Agent Testing) page in Plate Assure. Explain how agent tests work here — the checks, personas, gating/veto, and drift checks.`
  askPlate(seed, { autoSubmit: false })
}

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
    publishQAContext()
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
    runningRunId[tc.id] = res.run_id
    // Open the live view — it streams the conversation and owns the poll while
    // open. If the user closes it mid-run, we fall back to a background poll.
    liveRun.value = { runId: res.run_id, tc }
  } catch (e) {
    console.error('Agent QA execute failed:', e)
    executing[tc.id] = false
  }
}

// The live run finished — clear the row's running state and refresh the lists
// (the modal stays open showing the verdict until the user closes it).
function onLiveDone() {
  const tc = liveRun.value?.tc
  if (tc) {
    executing[tc.id] = false
    delete runningRunId[tc.id]
  }
  refresh()
}
// Closing the modal: if the run is still going ("run in background"), keep
// tracking it so the row updates when it finishes.
function onLiveClose() {
  const info = liveRun.value
  liveRun.value = null
  if (info?.tc && executing[info.tc.id] && info.runId) pollRun(info.runId, info.tc.id)
}
// Stop an in-flight run from the row (e.g. one left running in the background).
async function stopRun(tc) {
  const id = runningRunId[tc.id]
  if (!id) return
  try {
    await assureApi.stopAgentRun(id)
  } catch (e) {
    console.error('Stop run failed:', e)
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
        justFinishedGroupId.value = groupId // open its drift report on refresh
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
        delete runningRunId[tcId]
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

function openCreate() {
  editingCase.value = null
  showCreate.value = true
}

function closeCreate() {
  showCreate.value = false
  editingCase.value = null
}

function onCreated(tc) {
  closeCreate()
  highlightCaseId.value = tc.id
  setTimeout(() => (highlightCaseId.value = ''), 4000)
  refresh()
}

function onUpdated(tc) {
  closeCreate()
  highlightCaseId.value = tc.id
  setTimeout(() => (highlightCaseId.value = ''), 4000)
  refresh()
}

function toggle(id) {
  expanded[id] = !expanded[id]
}

function toggleDraft(id) {
  expandedDraft[id] = !expandedDraft[id]
}

async function approveDraft(tc) {
  draftBusy[tc.id] = true
  try {
    await assureApi.approveAgentTestCase(tc.id)
    await refresh()
  } catch (e) {
    console.error('Approve failed:', e)
  } finally {
    draftBusy[tc.id] = false
  }
}

async function discardDraft(tc) {
  draftBusy[tc.id] = true
  try {
    await assureApi.archiveAgentTestCase(tc.id)
    await refresh()
  } catch (e) {
    console.error('Discard failed:', e)
  } finally {
    draftBusy[tc.id] = false
  }
}

// Opens the wizard prefilled to edit an existing case — used by both the
// draft review queue and the Edit button on active cases. The PUT is
// content-only, so editing an approved case leaves its status unchanged.
function editCase(tc) {
  editingCase.value = tc
  showCreate.value = true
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
