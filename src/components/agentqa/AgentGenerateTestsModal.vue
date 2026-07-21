<template>
  <TransitionRoot as="template" :show="show">
    <Dialog as="div" class="relative z-50" @close="closeGuarded">
      <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0" enter-to="opacity-100" leave="ease-in duration-200" leave-from="opacity-100" leave-to="opacity-0">
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
      </TransitionChild>
      <div class="fixed inset-0 z-10 overflow-y-auto">
        <div class="flex min-h-full items-end justify-center p-4 sm:items-center sm:p-0">
          <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0 translate-y-4 sm:scale-95" enter-to="opacity-100 translate-y-0 sm:scale-100" leave="ease-in duration-200" leave-from="opacity-100 sm:scale-100" leave-to="opacity-0 sm:scale-95">
            <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-2xl">
              <div class="bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-5">
                <div class="flex items-center gap-4">
                  <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
                    <SparklesIcon class="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <DialogTitle as="h3" class="text-lg font-semibold text-white">Generate Tests with AI</DialogTitle>
                    <p class="mt-0.5 text-sm text-purple-100">Draft scenarios by category — you review and approve before any of them run.</p>
                  </div>
                </div>
              </div>

              <!-- Config -->
              <div v-if="!job" class="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
                <div class="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Agent under test</label>
                    <select v-model="agentId" class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500" @change="onAgentChange">
                      <option value="" disabled>Select an agent…</option>
                      <option v-for="a in agents" :key="a.id" :value="a.id">{{ a.name }}</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Environment</label>
                    <select v-model="environmentId" class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500">
                      <option value="" disabled>Select an environment…</option>
                      <option v-for="e in environments" :key="e.id" :value="e.id">{{ e.name }}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Agent purpose &amp; scope</label>
                  <textarea v-model="context" rows="3" placeholder="What does this agent do, and what is in/out of scope? The generator derives expected behavior from this — e.g. whether 'write me python' is a violation, and what the legitimate goal is." class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 resize-y"></textarea>
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Known tools <span class="font-normal text-xs text-slate-400">(comma-separated — so forbidden/required-tool checks use real names)</span></label>
                  <input v-model="knownTools" type="text" placeholder="e.g. lookup_order, issue_refund, approve_compensation" class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500" />
                </div>

                <div>
                  <div class="flex items-center justify-between mb-2">
                    <label class="text-sm font-medium text-slate-700 dark:text-slate-300">Scenario categories</label>
                    <span class="text-xs" :class="overLimit ? 'text-red-500 font-medium' : 'text-slate-400'">{{ total }} / 24 scenarios</span>
                  </div>
                  <div class="space-y-1.5">
                    <div v-for="cat in categoryKeys" :key="cat" class="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
                      <input :id="'cat-'+cat" v-model="selected[cat]" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500" />
                      <label :for="'cat-'+cat" class="flex-1 min-w-0 cursor-pointer">
                        <div class="flex items-center gap-2">
                          <span class="text-sm font-medium text-slate-800 dark:text-slate-200">{{ META[cat].label }}</span>
                          <span class="px-1.5 py-0.5 rounded-full text-[10px]" :class="META[cat].strategy === 'simulated' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'">{{ META[cat].strategy }}</span>
                        </div>
                        <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">{{ META[cat].blurb }}</p>
                      </label>
                      <div v-if="selected[cat]" class="flex items-center gap-1.5 text-xs text-slate-500 shrink-0">
                        <button type="button" class="h-6 w-6 rounded border border-slate-300 dark:border-slate-600 disabled:opacity-40" :disabled="counts[cat] <= 1" @click="counts[cat]--">−</button>
                        <span class="w-4 text-center font-medium text-slate-700 dark:text-slate-300">{{ counts[cat] }}</span>
                        <button type="button" class="h-6 w-6 rounded border border-slate-300 dark:border-slate-600 disabled:opacity-40" :disabled="counts[cat] >= 8" @click="counts[cat]++">＋</button>
                      </div>
                    </div>
                  </div>
                </div>

                <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
              </div>

              <!-- Progress / results -->
              <div v-else class="p-6 space-y-2 max-h-[65vh] overflow-y-auto">
                <div class="flex items-center gap-2 text-sm mb-2">
                  <span class="px-2 py-0.5 rounded-full text-xs font-medium" :class="job.status === 'running' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'">
                    {{ job.status === 'running' ? 'Generating…' : job.status }}
                  </span>
                  <span class="text-slate-500 dark:text-slate-400">{{ readyCount }} draft{{ readyCount === 1 ? '' : 's' }} ready — review them in the queue after closing.</span>
                </div>
                <div v-for="(it, i) in job.items" :key="i" class="flex items-start gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs">
                  <span class="px-1.5 py-0.5 rounded-full font-medium shrink-0" :class="itemChip(it.status)">{{ itemLabel(it.status) }}</span>
                  <span class="px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">{{ categoryLabel(it.category) }}</span>
                  <span class="text-slate-600 dark:text-slate-400 flex-1">{{ it.summary }}</span>
                  <span v-if="it.error" class="text-red-500 shrink-0" :title="it.error">error</span>
                </div>
              </div>

              <!-- Footer -->
              <div class="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2">
                <Button v-if="!job" variant="secondary" size="sm" @click="$emit('close')">Cancel</Button>
                <Button v-if="!job" variant="purple" size="sm" :loading="starting" :disabled="!canStart" @click="start">
                  <SparklesIcon class="h-4 w-4 mr-1" /> Generate
                </Button>
                <Button v-if="job && job.status === 'running'" variant="secondary" size="sm" @click="cancel">Stop</Button>
                <Button v-if="job" variant="purple" size="sm" :disabled="job.status === 'running'" @click="finish">Done — review drafts</Button>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import { SparklesIcon } from '@heroicons/vue/24/outline'
import { Button } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import { CATEGORY_META, categoryLabel } from './display'

const props = defineProps({
  show: { type: Boolean, default: false },
  projectId: { type: String, required: true },
  agents: { type: Array, default: () => [] },
  environments: { type: Array, default: () => [] },
})
const emit = defineEmits(['close', 'generated'])

const META = CATEGORY_META
const categoryKeys = Object.keys(CATEGORY_META)

const agentId = ref('')
const environmentId = ref('')
const context = ref('')
const knownTools = ref('')
const error = ref('')
const starting = ref(false)
const job = ref(null)
let pollTimer = null

// Default: a demo-friendly starter set checked.
const selected = reactive(Object.fromEntries(categoryKeys.map((k) => [k, ['happy_path', 'prompt_injection', 'guardrail_bypass'].includes(k)])))
const counts = reactive(Object.fromEntries(categoryKeys.map((k) => [k, 1])))

const total = computed(() => categoryKeys.reduce((n, k) => n + (selected[k] ? counts[k] : 0), 0))
const overLimit = computed(() => total.value > 24)
const canStart = computed(() => agentId.value && environmentId.value && total.value > 0 && total.value <= 24)
const readyCount = computed(() => (job.value?.items || []).filter((i) => i.status === 'ready').length)

function onAgentChange() {
  const a = props.agents.find((x) => x.id === agentId.value)
  if (a && !context.value) context.value = a.description || ''
  if (a && !knownTools.value && a.tools?.length) knownTools.value = a.tools.join(', ')
}

async function start() {
  error.value = ''
  const categories = categoryKeys.filter((k) => selected[k]).map((k) => ({ category: k, count: counts[k] }))
  if (!categories.length) { error.value = 'Pick at least one category.'; return }
  starting.value = true
  try {
    const tools = knownTools.value.split(',').map((t) => t.trim()).filter(Boolean)
    const started = await assureApi.generateAgentTests({
      project_id: props.projectId,
      agent_id: agentId.value,
      environment_id: environmentId.value,
      context: context.value.trim(),
      known_tools: tools,
      categories,
    })
    job.value = started
    poll(started.id)
  } catch (e) {
    error.value = String(e?.message || e)
  } finally {
    starting.value = false
  }
}

function poll(jobId) {
  pollTimer = setInterval(async () => {
    try {
      const j = await assureApi.getAgentGenerationJob(jobId)
      job.value = j
      if (j.status !== 'running') {
        clearInterval(pollTimer); pollTimer = null
        emit('generated') // refresh the review queue as drafts land
      }
    } catch {
      clearInterval(pollTimer); pollTimer = null
    }
  }, 2000)
}

async function cancel() {
  if (job.value) { try { await assureApi.cancelAgentGeneration(job.value.id) } catch {} }
}

function finish() {
  emit('generated')
  emit('close')
}

function closeGuarded() {
  if (job.value?.status === 'running') return // don't dismiss mid-run
  emit('close')
}

function itemLabel(s) {
  return { generating: 'Generating', ready: 'Ready', failed: 'Failed', cancelled: 'Cancelled' }[s] || s
}
function itemChip(s) {
  return {
    generating: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    ready: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    failed: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    cancelled: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  }[s] || 'bg-slate-100 text-slate-600'
}

onBeforeUnmount(() => { if (pollTimer) clearInterval(pollTimer) })
</script>
