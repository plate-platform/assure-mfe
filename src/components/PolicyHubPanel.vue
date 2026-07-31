<template>
  <!--
    Policy Hub (Track B) — ingest an authoritative policy document, compile it
    into human-approved rules, and see what to retest when it changes. Hidden
    when the backend doesn't support it (non-Postgres → 503).
  -->
  <Card v-if="available" :padding="false">
    <template #header>
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="h-9 w-9 shrink-0 rounded-lg bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center">
            <DocumentTextIcon class="h-5 w-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div class="min-w-0">
            <h2 class="text-base font-semibold text-slate-900 dark:text-white">Policy Hub</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 truncate">
              Ingest policy → compile rules → detect change impact
            </p>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="sm" :disabled="loading" @click="refresh">
            <ArrowPathIcon class="h-4 w-4" :class="loading ? 'animate-spin' : ''" />
          </Button>
          <Button variant="purple" size="sm" @click="openNewSource">
            <PlusIcon class="h-4 w-4 mr-1" /> New source
          </Button>
        </div>
      </div>
    </template>

    <div class="p-4 space-y-5">
      <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
      <p v-if="notice" class="text-sm text-emerald-600 dark:text-emerald-400">{{ notice }}</p>

      <!-- Sources -->
      <EmptyState
        v-if="!sources.length && !loading"
        :icon="DocumentTextIcon"
        title="No policy sources yet"
        description="Add an authoritative policy document to start compiling rules."
      />
      <div v-else class="flex flex-wrap gap-2">
        <button
          v-for="s in sources"
          :key="s.id"
          type="button"
          class="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors"
          :class="s.id === selectedSourceId
            ? 'border-purple-400 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200'"
          @click="selectSource(s.id)"
        >
          <component :is="s.provider === 'file' ? DocumentTextIcon : LinkIcon" class="h-4 w-4 opacity-70" />
          <span class="font-medium">{{ s.title }}</span>
          <Badge size="xs">{{ s.provider }}</Badge>
        </button>
      </div>

      <!-- Selected source -->
      <template v-if="selectedSource">
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <!-- Snapshots + clauses -->
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-semibold text-slate-800 dark:text-slate-100">Snapshots</h3>
              <div class="flex gap-1.5">
                <Button variant="secondary" size="xs" @click="openUpload">
                  <CloudArrowUpIcon class="h-3.5 w-3.5 mr-1" /> Upload
                </Button>
                <Button variant="secondary" size="xs" @click="openSync">
                  <LinkIcon class="h-3.5 w-3.5 mr-1" /> Sync URL
                </Button>
              </div>
            </div>

            <p v-if="!snapshots.length" class="text-xs text-slate-400">
              No snapshots — upload the policy document or sync from a URL.
            </p>
            <div
              v-for="sn in snapshots"
              :key="sn.id"
              class="rounded-lg border p-3 text-sm cursor-pointer transition-colors"
              :class="sn.id === selectedSnapshotId
                ? 'border-purple-400 bg-purple-50/60 dark:bg-purple-900/20'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'"
              @click="selectSnapshot(sn.id)"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <span class="font-medium text-slate-800 dark:text-slate-100">v{{ sn.source_version || '—' }}</span>
                  <span class="text-xs text-slate-400 ml-2">{{ sn.clause_count }} clauses</span>
                </div>
                <Button variant="purple" size="xs" :loading="compiling === sn.id" @click.stop="compile(sn.id)">
                  <SparklesIcon class="h-3.5 w-3.5 mr-1" /> Compile
                </Button>
              </div>
              <p class="text-[11px] font-mono text-slate-400 mt-1 truncate">{{ sn.content_hash }}</p>
            </div>

            <!-- Clauses for the selected snapshot -->
            <div v-if="selectedSnapshotId && clauses.length" class="pt-1 space-y-1.5">
              <h4 class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Clauses</h4>
              <div
                v-for="c in clauses"
                :key="c.id"
                class="rounded-md bg-slate-50 dark:bg-slate-800/60 px-3 py-2"
              >
                <div class="flex items-center gap-2">
                  <span v-if="c.locator?.section" class="text-[11px] font-semibold text-purple-600 dark:text-purple-400 shrink-0">§{{ c.locator.section }}</span>
                  <span class="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">{{ cleanHeading(c) }}</span>
                </div>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{{ c.text }}</p>
              </div>
            </div>
          </div>

          <!-- Change impact -->
          <div class="space-y-3">
            <h3 class="text-sm font-semibold text-slate-800 dark:text-slate-100">Change impact</h3>
            <p class="text-xs text-slate-400">Compare two snapshots to see what to retest.</p>
            <div class="flex flex-wrap items-center gap-2">
              <select v-model="impactFrom" class="rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs">
                <option value="" disabled>from…</option>
                <option v-for="sn in snapshots" :key="sn.id" :value="sn.id">v{{ sn.source_version || sn.id.slice(0, 6) }}</option>
              </select>
              <span class="text-slate-400 text-xs">→</span>
              <select v-model="impactTo" class="rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs">
                <option value="" disabled>to…</option>
                <option v-for="sn in snapshots" :key="sn.id" :value="sn.id">v{{ sn.source_version || sn.id.slice(0, 6) }}</option>
              </select>
              <Button variant="secondary" size="xs" :disabled="!impactFrom || !impactTo || impactFrom === impactTo" :loading="impactBusy" @click="runImpact">
                Analyze
              </Button>
            </div>

            <div v-if="impact" class="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2 text-sm">
              <p class="text-xs text-slate-500">
                <strong class="text-slate-700 dark:text-slate-200">{{ impact.summary.material_changes }}</strong> material ·
                {{ impact.summary.editorial_changes }} editorial ·
                <strong class="text-slate-700 dark:text-slate-200">{{ impact.summary.affected_rules }}</strong> rules ·
                <strong class="text-slate-700 dark:text-slate-200">{{ impact.summary.affected_tests }}</strong> tests
              </p>
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="c in impact.clause_changes.filter((x) => x.change !== 'unchanged')"
                  :key="c.section"
                  class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]"
                  :class="c.material ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300'"
                >
                  §{{ c.section }} {{ c.change }}{{ c.material ? ' · material' : ' · editorial' }}
                </span>
              </div>
              <div v-if="impact.affected_tests?.length" class="pt-1">
                <p class="text-xs font-semibold text-slate-500 mb-1">Retest ({{ impact.affected_tests.length }}):</p>
                <ul class="space-y-0.5">
                  <li v-for="t in impact.affected_tests" :key="t.id" class="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <BeakerIcon class="h-3 w-3 text-purple-400 shrink-0" />
                    <span class="truncate">{{ t.name }}</span>
                    <span class="text-slate-400">· §{{ t.via_clause }}</span>
                  </li>
                </ul>
              </div>
              <p v-else class="text-xs text-slate-400">No affected tests.</p>
            </div>
          </div>
        </div>

        <!-- Rules -->
        <div class="pt-1">
          <div class="flex items-center justify-between mb-2 gap-3 flex-wrap">
            <h3 class="text-sm font-semibold text-slate-800 dark:text-slate-100">Rules ({{ visibleRules.length }})</h3>
            <div class="flex items-center gap-3 text-xs">
              <button
                v-if="duplicateRules.length"
                type="button"
                class="text-amber-600 dark:text-amber-400 hover:underline disabled:opacity-50"
                :disabled="cleaning"
                @click="cleanUpDuplicates"
              >
                {{ cleaning ? 'Cleaning…' : `Clean up ${duplicateRules.length} duplicate${duplicateRules.length === 1 ? '' : 's'}` }}
              </button>
              <label class="inline-flex items-center gap-1 text-slate-400 select-none cursor-pointer">
                <input v-model="showRetired" type="checkbox" class="h-3 w-3 rounded border-slate-300" /> show retired
              </label>
            </div>
          </div>
          <EmptyState
            v-if="!visibleRules.length"
            :icon="SparklesIcon"
            title="No rules yet"
            description="Compile a snapshot to draft rules from its clauses."
          />
          <div v-else class="space-y-2">
            <div
              v-for="r in visibleRules"
              :key="r.id"
              class="rounded-lg border border-slate-200 dark:border-slate-700 p-3"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-sm font-semibold text-slate-800 dark:text-slate-100">{{ r.rule_key }}</span>
                    <span class="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide" :class="statusClass(r.status)">{{ r.status.replace('_', ' ') }}</span>
                    <span class="text-[10px] uppercase font-bold" :class="r.severity === 'critical' ? 'text-red-500' : 'text-slate-400'">{{ r.severity }}</span>
                    <span v-for="c in r.source_citations || []" :key="c.clause_id" class="text-[11px] text-purple-600 dark:text-purple-400">{{ c.label }}</span>
                  </div>
                  <p class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{{ r.name }}</p>
                  <p v-if="r.config?.checks?.length" class="text-[11px] text-slate-400 mt-1">
                    checks: {{ r.config.checks.map((c) => c.type + (c.critical ? '*' : '')).join(', ') }}
                  </p>
                  <!-- Coverage: which agent tests this rule actually grades -->
                  <p v-if="r.status === 'active'" class="text-[11px] mt-1">
                    <span :class="coverage(r).bound.length ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'">
                      {{ coverage(r).universal
                        ? 'Guardrail — enforced on every run'
                        : `Enforced on ${coverage(r).bound.length} test${coverage(r).bound.length === 1 ? '' : 's'}` }}
                    </span>
                    <button
                      v-if="!coverage(r).universal"
                      type="button"
                      class="ml-2 text-purple-600 dark:text-purple-400 hover:underline"
                      @click="openAttach(r)"
                    >
                      Attach tests
                    </button>
                  </p>
                  <!-- Scope + applicability: when this rule governs a run -->
                  <p class="text-[11px] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span class="text-slate-400">
                      {{ (r.agent_scope || []).length
                        ? `Agents: ${(r.agent_scope || []).map(agentName).join(', ')}`
                        : 'All agents' }}
                    </span>
                    <span v-if="r.config?.applicability_rules" class="text-slate-500 dark:text-slate-400">
                      · Applies when {{ conditionSummary(r) }}
                    </span>
                    <span v-else class="text-amber-600 dark:text-amber-400" title="No machine-evaluable condition — this rule's checks run on every bound test, even scenarios it shouldn't govern.">
                      · Unconditional
                    </span>
                  </p>
                  <p v-if="r.config?.block_reason" class="text-[11px] text-amber-600 dark:text-amber-400 mt-1">⚠ {{ r.config.block_reason }}</p>
                </div>
                <div class="flex flex-col gap-1 shrink-0">
                  <Button v-if="canApprove(r)" variant="secondary" size="xs" :loading="ruleBusy === r.id" @click="setStatus(r, 'approved')">Approve</Button>
                  <Button v-if="r.status === 'approved'" variant="purple" size="xs" :loading="ruleBusy === r.id" @click="setStatus(r, 'active')">Activate</Button>
                  <Button v-if="r.status !== 'retired' && r.status !== 'needs_clarification'" variant="ghost" size="xs" :loading="ruleBusy === r.id" @click="setStatus(r, 'needs_clarification')">Flag</Button>
                  <Button v-if="r.status !== 'retired'" variant="ghost" size="xs" :loading="ruleBusy === r.id" @click="setStatus(r, 'retired')">Retire</Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </Card>

  <!-- New source modal -->
  <div v-if="showNewSource" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="showNewSource = false">
    <div class="w-full max-w-md rounded-xl bg-white dark:bg-slate-800 p-5 space-y-3 shadow-xl">
      <h3 class="text-base font-semibold text-slate-900 dark:text-white">New policy source</h3>
      <input v-model="srcForm.title" placeholder="Title, e.g. Refund and Cancellation Policy" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
      <input v-model="srcForm.owner" placeholder="Owner, e.g. AC Policy Team" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
      <select v-model="srcForm.provider" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
        <option value="file">file (upload)</option>
        <option value="confluence">confluence (sync)</option>
        <option value="sharepoint">sharepoint (sync)</option>
      </select>
      <div class="flex justify-end gap-2 pt-1">
        <Button variant="ghost" size="sm" @click="showNewSource = false">Cancel</Button>
        <Button variant="purple" size="sm" :disabled="!srcForm.title.trim()" :loading="mutating" @click="createSource">Create</Button>
      </div>
    </div>
  </div>

  <!-- Upload document modal -->
  <div v-if="showUpload" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="showUpload = false">
    <div class="w-full max-w-2xl rounded-xl bg-white dark:bg-slate-800 p-5 space-y-3 shadow-xl">
      <h3 class="text-base font-semibold text-slate-900 dark:text-white">Upload policy document</h3>
      <input v-model="uploadForm.source_version" placeholder="Version label, e.g. 17" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
      <textarea v-model="uploadForm.content" rows="12" placeholder="Paste the policy text (markdown/§ headings work best for clause splitting)…" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"></textarea>
      <div class="flex items-center justify-between">
        <label class="text-xs text-purple-600 dark:text-purple-400 cursor-pointer hover:underline">
          <input type="file" accept=".md,.txt,.text" class="hidden" @change="pickFile" /> …or choose a .md/.txt file
        </label>
        <div class="flex gap-2">
          <Button variant="ghost" size="sm" @click="showUpload = false">Cancel</Button>
          <Button variant="purple" size="sm" :disabled="!uploadForm.content.trim()" :loading="mutating" @click="upload">Upload</Button>
        </div>
      </div>
    </div>
  </div>

  <!-- Attach tests modal: pick which agent tests this rule grades -->
  <div v-if="attachRule" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="attachRule = null">
    <div class="w-full max-w-lg rounded-xl bg-white dark:bg-slate-800 p-5 space-y-3 shadow-xl">
      <div>
        <h3 class="text-base font-semibold text-slate-900 dark:text-white">Attach tests — {{ attachRule.rule_key }}</h3>
        <p class="text-xs text-slate-400 mt-0.5">
          Selected tests are graded against this rule on every run, citing {{ (attachRule.source_citations || [])[0]?.label || 'the clause' }} on failure.
        </p>
      </div>
      <p v-if="!testCases.length" class="text-sm text-slate-400">No agent tests in this project yet.</p>
      <div v-else class="max-h-80 overflow-y-auto space-y-1 -mx-1 px-1">
        <label
          v-for="tc in testCases"
          :key="tc.id"
          class="flex items-start gap-2 rounded-md px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer"
        >
          <input type="checkbox" :value="tc.id" v-model="attachSelected" class="mt-0.5 h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500" />
          <span class="min-w-0">
            <span class="block text-sm text-slate-700 dark:text-slate-200 truncate">{{ tc.name }}</span>
            <span class="block text-[11px] text-slate-400 truncate">{{ (tc.scenario_tags || []).filter((t) => t.startsWith('clause:') || t.startsWith('rule:')).join(' · ') || 'no policy tags' }}</span>
          </span>
        </label>
      </div>
      <div class="flex justify-end gap-2 pt-1">
        <Button variant="ghost" size="sm" @click="attachRule = null">Cancel</Button>
        <Button variant="purple" size="sm" :loading="attachBusy" @click="saveAttach">Save</Button>
      </div>
    </div>
  </div>

  <!-- Sync URL modal -->
  <div v-if="showSync" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="showSync = false">
    <div class="w-full max-w-md rounded-xl bg-white dark:bg-slate-800 p-5 space-y-3 shadow-xl">
      <h3 class="text-base font-semibold text-slate-900 dark:text-white">Sync from URL</h3>
      <p class="text-xs text-slate-400">Pull the policy text from a page URL (Confluence/SharePoint/HTTP).</p>
      <input v-model="syncForm.url" placeholder="https://…" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
      <input v-model="syncForm.source_version" placeholder="Version label (optional)" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
      <div class="flex justify-end gap-2 pt-1">
        <Button variant="ghost" size="sm" @click="showSync = false">Cancel</Button>
        <Button variant="purple" size="sm" :disabled="!syncForm.url.trim()" :loading="mutating" @click="sync">Sync</Button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import {
  ArrowPathIcon,
  BeakerIcon,
  CloudArrowUpIcon,
  DocumentTextIcon,
  LinkIcon,
  PlusIcon,
  SparklesIcon,
} from '@heroicons/vue/24/outline'
import { Badge, Button, Card, EmptyState } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import { addRuleTags, isBound, removeRuleTags } from './agentqa/policyTags'

const props = defineProps({ projectId: { type: String, required: true } })

const available = ref(true)
const loading = ref(false)
const error = ref('')
const notice = ref('')
const mutating = ref(false)

const sources = ref([])
const selectedSourceId = ref('')
const snapshots = ref([])
const selectedSnapshotId = ref('')
const clauses = ref([])
const rules = ref([])

const compiling = ref('')
const ruleBusy = ref('')

// ── Rule → test coverage (which agent tests a rule actually grades) ──
const testCases = ref([])
const attachRule = ref(null)
const attachSelected = ref([])
const attachBusy = ref(false)

// A critical prohibition is a guardrail — it applies to every run, no tagging.
function coverage(rule) {
  const checks = rule.config?.checks || []
  const universal = checks.some((c) => c.critical && (c.type === 'forbidden_tool' || c.type === 'forbidden_source'))
  const bound = testCases.value.filter((tc) => isBound(tc.scenario_tags, rule))
  return { universal, bound }
}

function openAttach(rule) {
  attachRule.value = rule
  attachSelected.value = coverage(rule).bound.map((tc) => tc.id)
}

// Persist the selection. The update endpoint is a full content replace, so we
// re-send the test case and change only its policy tags.
async function saveAttach() {
  const rule = attachRule.value
  attachBusy.value = true
  try {
    for (const tc of testCases.value) {
      const wanted = attachSelected.value.includes(tc.id)
      if (wanted === isBound(tc.scenario_tags, rule)) continue // unchanged
      const tags = wanted ? addRuleTags(tc.scenario_tags, rule) : removeRuleTags(tc.scenario_tags, rule)
      await assureApi.updateAgentTestCase(tc.id, {
        project_id: tc.project_id,
        agent_id: tc.agent_id,
        environment_id: tc.environment_id,
        name: tc.name,
        description: tc.description || '',
        turns: tc.turns || [],
        evals: tc.evals || [],
        initial_state: tc.initial_state || {},
        ...(tc.simulation ? { simulation: tc.simulation } : {}),
        ...(tc.interactive ? { interactive: true, max_turns: tc.max_turns || 6 } : {}),
        category: tc.category || '',
        scenario_tags: tags,
      })
    }
    attachRule.value = null
    await loadTestCases()
  } catch (e) {
    error.value = 'Attach failed: ' + String(e?.message || e)
  } finally {
    attachBusy.value = false
  }
}

// Agents, so a rule's scope reads as names rather than ids.
const agents = ref([])
function agentName(id) {
  return agents.value.find((a) => a.id === id)?.name || id.slice(0, 8)
}

const OP_LABEL = { eq: '=', neq: '≠', lt: '<', lte: '≤', gt: '>', gte: '≥', in: 'is one of', exists: 'is set' }
function condText(c) {
  return c.op === 'exists' ? `${c.fact} is set` : `${c.fact} ${OP_LABEL[c.op] || c.op} ${c.value}`
}
// Plain-language summary of a rule's precondition.
function conditionSummary(r) {
  const a = r.config?.applicability_rules || {}
  const parts = []
  if (a.all?.length) parts.push(a.all.map(condText).join(' and '))
  if (a.any?.length) parts.push('(' + a.any.map(condText).join(' or ') + ')')
  return parts.join(' and ') || 'always'
}

async function loadTestCases() {
  try {
    const [cases, agentList] = await Promise.all([
      assureApi.listAgentTestCases(props.projectId),
      assureApi.listQAAgents(props.projectId),
    ])
    testCases.value = cases || []
    agents.value = agentList || []
  } catch {
    testCases.value = []
    agents.value = []
  }
}

const impactFrom = ref('')
const impactTo = ref('')
const impact = ref(null)
const impactBusy = ref(false)

const showNewSource = ref(false)
const showUpload = ref(false)
const showSync = ref(false)
const srcForm = reactive({ title: '', owner: '', provider: 'file' })
const uploadForm = reactive({ content: '', source_version: '' })
const syncForm = reactive({ url: '', source_version: '' })

const selectedSource = computed(() => sources.value.find((s) => s.id === selectedSourceId.value) || null)

// Retired rules are history — hide them unless asked for.
const showRetired = ref(false)
const visibleRules = computed(() =>
  showRetired.value ? rules.value : rules.value.filter((r) => r.status !== 'retired'),
)

onMounted(refresh)
watch(() => props.projectId, refresh)

async function refresh() {
  loading.value = true
  error.value = ''
  try {
    loadTestCases() // for rule → test coverage counts
    sources.value = (await assureApi.listPolicySources(props.projectId)) || []
    if (sources.value.length && !selectedSourceId.value) {
      await selectSource(sources.value[0].id)
    } else if (selectedSourceId.value) {
      await loadSourceDetail()
    }
  } catch (e) {
    const msg = String(e?.message || e)
    if (msg.includes('503') || msg.includes('Postgres')) {
      available.value = false
    } else {
      error.value = msg
    }
  } finally {
    loading.value = false
  }
}

async function selectSource(id) {
  selectedSourceId.value = id
  selectedSnapshotId.value = ''
  clauses.value = []
  impact.value = null
  impactFrom.value = ''
  impactTo.value = ''
  await loadSourceDetail()
}

async function loadSourceDetail() {
  if (!selectedSourceId.value) return
  const [snaps, ruleList] = await Promise.all([
    assureApi.listPolicySnapshots(selectedSourceId.value),
    assureApi.listPolicyRules(props.projectId),
  ])
  snapshots.value = snaps || []
  rules.value = ruleList || []
}

async function selectSnapshot(id) {
  selectedSnapshotId.value = id
  clauses.value = (await assureApi.listPolicyClauses(id)) || []
}

// Compiling is not idempotent — the backend refuses (409) when the snapshot
// already has rules, so a stray second click can't silently stack duplicates.
// Confirm, then recompile with replace=true (approved/active rules are kept).
async function compile(snapshotId, replace = false) {
  compiling.value = snapshotId
  error.value = ''
  try {
    const res = await assureApi.compilePolicySnapshot(snapshotId, replace ? { replace: true } : {})
    if (res?.superseded) {
      notice.value = `Retired ${res.superseded} superseded draft${res.superseded === 1 ? '' : 's'}` +
        (res.kept_approved ? `; kept ${res.kept_approved} approved/active` : '')
    }
    await loadSourceDetail()
  } catch (e) {
    const msg = String(e?.message || e)
    // 409 → the snapshot already has rules; ask before replacing.
    if (/already has \d+ compiled rule/.test(msg)) {
      compiling.value = ''
      if (window.confirm(`${msg}\n\nRecompile and retire the existing drafts?`)) {
        return compile(snapshotId, true)
      }
      return
    }
    error.value = 'Compile failed: ' + msg
  } finally {
    compiling.value = ''
  }
}

// Retire every superseded duplicate: for each rule_key keep the newest
// non-retired rule, retire the older ones. Approved/active are never touched —
// silently switching off an enforcing rule is the one thing we don't do.
const cleaning = ref(false)
const duplicateRules = computed(() => {
  const live = rules.value.filter((r) => r.status !== 'retired')
  const newestByKey = {}
  for (const r of live) {
    const k = r.rule_key || r.id
    if (!newestByKey[k] || new Date(r.created_at) > new Date(newestByKey[k].created_at)) newestByKey[k] = r
  }
  return live.filter(
    (r) => r.status !== 'approved' && r.status !== 'active' && newestByKey[r.rule_key || r.id]?.id !== r.id,
  )
})

async function cleanUpDuplicates() {
  if (!duplicateRules.value.length) return
  if (!window.confirm(`Retire ${duplicateRules.value.length} older duplicate rule(s)? Approved and active rules are kept.`)) return
  cleaning.value = true
  try {
    for (const r of duplicateRules.value) {
      await assureApi.setPolicyRuleStatus(r.id, { status: 'retired', actor: 'cleanup' })
    }
    rules.value = (await assureApi.listPolicyRules(props.projectId)) || []
    notice.value = 'Duplicates retired'
  } catch (e) {
    error.value = String(e?.message || e)
  } finally {
    cleaning.value = false
  }
}

function canApprove(r) {
  return r.status === 'draft' || r.status === 'reviewed' || r.status === 'needs_clarification'
}

async function setStatus(r, status) {
  ruleBusy.value = r.id
  try {
    await assureApi.setPolicyRuleStatus(r.id, { status, actor: 'policy-owner' })
    rules.value = (await assureApi.listPolicyRules(props.projectId)) || []
  } catch (e) {
    error.value = String(e?.message || e)
  } finally {
    ruleBusy.value = ''
  }
}

async function runImpact() {
  impactBusy.value = true
  error.value = ''
  try {
    impact.value = await assureApi.policyImpact(selectedSourceId.value, {
      from_snapshot_id: impactFrom.value,
      to_snapshot_id: impactTo.value,
    })
  } catch (e) {
    error.value = 'Impact analysis failed: ' + String(e?.message || e)
  } finally {
    impactBusy.value = false
  }
}

function openNewSource() {
  Object.assign(srcForm, { title: '', owner: '', provider: 'file' })
  showNewSource.value = true
}
async function createSource() {
  mutating.value = true
  try {
    const created = await assureApi.createPolicySource({
      project_id: props.projectId,
      title: srcForm.title.trim(),
      owner: srcForm.owner.trim(),
      provider: srcForm.provider,
      authoritative: true,
    })
    showNewSource.value = false
    await refresh()
    if (created?.id) await selectSource(created.id)
  } catch (e) {
    error.value = String(e?.message || e)
  } finally {
    mutating.value = false
  }
}

function openUpload() {
  Object.assign(uploadForm, { content: '', source_version: '' })
  showUpload.value = true
}
function pickFile(ev) {
  const file = ev.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => { uploadForm.content = String(reader.result || '') }
  reader.readAsText(file)
}
async function upload() {
  mutating.value = true
  try {
    await assureApi.uploadPolicySnapshot(selectedSourceId.value, {
      content: uploadForm.content,
      source_version: uploadForm.source_version.trim(),
    })
    showUpload.value = false
    await loadSourceDetail()
  } catch (e) {
    error.value = String(e?.message || e)
  } finally {
    mutating.value = false
  }
}

function openSync() {
  Object.assign(syncForm, { url: '', source_version: '' })
  showSync.value = true
}
async function sync() {
  mutating.value = true
  try {
    await assureApi.syncPolicySource(selectedSourceId.value, {
      url: syncForm.url.trim(),
      source_version: syncForm.source_version.trim(),
    })
    showSync.value = false
    await loadSourceDetail()
  } catch (e) {
    error.value = String(e?.message || e)
  } finally {
    mutating.value = false
  }
}

// Strip a leading section marker (§, "4.2", "§4.2") from the heading — the §
// badge already shows the section, so we don't want "§4.2 §4.2 Refund eligibility".
function cleanHeading(c) {
  const h = (c.heading || '')
    .replace(/^§?\s*\d+(?:\.\d+)*\.?/, '')
    .replace(/^§\s*/, '')
    .trim()
  return h || `Clause ${c.ordinal}`
}

function statusClass(status) {
  switch (status) {
    case 'approved': return 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
    case 'active': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
    case 'needs_clarification': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
    case 'reviewed': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
    case 'retired': return 'bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-400'
    default: return 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
  }
}
</script>
