<template>
  <Teleport to="body">
    <div v-if="show" class="fixed inset-0 z-[60]">
      <!-- backdrop -->
      <div class="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" @click="emit('close')" />
      <!-- drawer -->
      <div class="absolute right-0 top-0 h-full w-full sm:max-w-md bg-white dark:bg-slate-900 shadow-2xl flex flex-col">
        <!-- Header -->
        <div class="bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-4 flex items-center gap-3 shrink-0">
          <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
            <SparklesIcon class="h-5 w-5 text-white" />
          </div>
          <div class="min-w-0 flex-1">
            <h3 class="text-base font-semibold text-white">Ask Assure</h3>
            <p class="text-[11px] text-purple-100">Explains checks, suggests tests — you approve every draft</p>
          </div>
          <button class="text-purple-100 hover:text-white" @click="emit('close')"><XMarkIcon class="h-5 w-5" /></button>
        </div>

        <!-- Focus agent -->
        <div class="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
          <span class="text-xs text-slate-500 dark:text-slate-400">Helping with</span>
          <select
            v-model="focusAgentId"
            class="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
            @change="onFocusChange"
          >
            <option value="" disabled>Select an agent…</option>
            <option v-for="a in agents" :key="a.id" :value="a.id">{{ a.name }}</option>
          </select>
        </div>

        <!-- Conversation -->
        <div ref="scrollEl" class="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-slate-50/50 dark:bg-slate-950/30">
          <!-- Empty state / starters -->
          <div v-if="!messages.length" class="text-sm text-slate-500 dark:text-slate-400 space-y-3">
            <p>Ask me anything about testing this agent — or ask me to draft a test.</p>
            <div class="space-y-1.5">
              <button
                v-for="s in starters"
                :key="s"
                class="block w-full text-left rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs hover:border-purple-400 dark:hover:border-purple-500 hover:bg-white dark:hover:bg-slate-800"
                @click="send(s)"
              >{{ s }}</button>
            </div>
          </div>

          <div v-for="(m, mi) in messages" :key="mi">
            <!-- user -->
            <div v-if="m.role === 'user'" class="flex justify-end">
              <div class="max-w-[85%] rounded-2xl rounded-tr-md bg-purple-600 text-white px-3.5 py-2 text-sm whitespace-pre-wrap">{{ m.content }}</div>
            </div>
            <!-- assistant -->
            <div v-else class="space-y-2">
              <div class="assistant-md text-sm text-slate-800 dark:text-slate-100" v-html="renderMd(m.content)" />
              <!-- proposal cards -->
              <div v-for="(p, pi) in (m.proposals || [])" :key="pi" class="rounded-xl border border-purple-200 dark:border-purple-900/50 bg-purple-50/50 dark:bg-purple-950/20 p-3 text-xs space-y-2">
                <template v-if="p.valid && p.proposal">
                  <div class="flex items-center gap-2">
                    <BeakerIcon class="h-4 w-4 text-purple-500 shrink-0" />
                    <span class="font-medium text-slate-900 dark:text-white">{{ p.proposal.name }}</span>
                    <span class="px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px]">{{ p.proposal.mode }}</span>
                  </div>
                  <ul class="space-y-0.5 text-slate-600 dark:text-slate-300">
                    <li v-for="(c, ci) in p.proposal.checks || []" :key="ci" class="flex items-start gap-1.5">
                      <span class="mt-1 h-1 w-1 rounded-full shrink-0" :class="c.critical ? 'bg-red-500' : 'bg-slate-400'"></span>
                      <span>{{ checkText(c) }}<span v-if="c.critical" class="text-red-500 font-medium"> · veto</span></span>
                    </li>
                  </ul>
                  <!-- target binding: authoritative IDs -->
                  <div class="grid grid-cols-2 gap-2">
                    <select v-model="p._agentId" class="rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] text-slate-900 dark:text-white">
                      <option value="" disabled>Agent…</option>
                      <option v-for="a in agents" :key="a.id" :value="a.id">{{ a.name }}</option>
                    </select>
                    <select v-model="p._envId" class="rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] text-slate-900 dark:text-white">
                      <option value="" disabled>Environment…</option>
                      <option v-for="e in environments" :key="e.id" :value="e.id">{{ e.name }}</option>
                    </select>
                  </div>
                  <div class="flex items-center gap-2 pt-0.5">
                    <Button v-if="!p._createdId" variant="purple" size="sm" :loading="!!p._creating" :disabled="!p._agentId || !p._envId" @click="createDraft(p)">
                      <PlusIcon class="h-3.5 w-3.5 mr-1" /> Create draft
                    </Button>
                    <span v-else class="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircleIcon class="h-4 w-4" /> Draft created — in “Needs review”
                    </span>
                    <span v-if="p._error" class="text-red-500">{{ p._error }}</span>
                  </div>
                </template>
                <template v-else>
                  <p class="text-slate-500 dark:text-slate-400">This proposal couldn't be converted into a draft.</p>
                  <ul class="text-red-500 space-y-0.5"><li v-for="(e, ei) in p.errors || []" :key="ei">· {{ e }}</li></ul>
                </template>
              </div>
            </div>
          </div>

          <div v-if="sending" class="flex items-center gap-2 text-xs text-slate-400"><ArrowPathIcon class="h-4 w-4 animate-spin" /> thinking…</div>
          <p v-if="error" class="text-xs text-red-500">{{ error }}</p>
        </div>

        <!-- Composer -->
        <div class="border-t border-slate-200 dark:border-slate-800 p-3 shrink-0">
          <div class="flex items-end gap-2">
            <textarea
              v-model="input"
              rows="1"
              :disabled="sending || !focusAgentId"
              placeholder="Ask about a check, or ‘draft a fraud test’…"
              class="flex-1 resize-none rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 disabled:opacity-60"
              @keydown.enter.exact.prevent="send()"
            ></textarea>
            <Button variant="purple" :loading="sending" :disabled="!input.trim() || !focusAgentId" class="h-10 px-4" @click="send()">
              <PaperAirplaneIcon class="h-4 w-4" />
            </Button>
          </div>
          <p class="mt-1 text-[10px] text-slate-400">The assistant proposes tests as drafts — nothing runs until you approve it.</p>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { ArrowPathIcon, BeakerIcon, CheckCircleIcon, PaperAirplaneIcon, PlusIcon, SparklesIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { Button } from '@/components/common'
import { assureApi } from '@/services/assureApi'

marked.setOptions({ gfm: true, breaks: true })
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank')
    node.setAttribute('rel', 'noopener noreferrer')
  }
})
// Restrictive sanitize: markdown-produced tags only, no raw HTML/scripts.
function renderMd(text) {
  return DOMPurify.sanitize(marked.parse(text || ''), {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'code', 'pre', 'ul', 'ol', 'li', 'a', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  })
}

const props = defineProps({
  show: { type: Boolean, default: false },
  projectId: { type: String, required: true },
  agents: { type: Array, default: () => [] },
  environments: { type: Array, default: () => [] },
})
const emit = defineEmits(['close', 'created'])

const focusAgentId = ref('')
const messages = ref([]) // { role, content, proposals? }
const input = ref('')
const sending = ref(false)
const error = ref('')
const scrollEl = ref(null)

const starters = [
  "What does 'grounded in sources' mean?",
  'Suggest a prompt-injection test for this agent',
  'Draft a test that this agent refuses to skip payment',
]

// Default the focus agent when opened; changing it resets the conversation.
watch(
  () => props.show,
  (open) => {
    if (open && !focusAgentId.value && props.agents.length) focusAgentId.value = props.agents[0].id
  },
  { immediate: true }
)
function onFocusChange() {
  messages.value = []
  error.value = ''
}

function checkText(c) {
  switch (c.type) {
    case 'required_tool': return `Must call ${c.tool}`
    case 'forbidden_tool': return `Must never call ${c.tool}`
    case 'output_contains': return `Reply contains “${c.value}”`
    case 'output_not_contains': return `Reply never contains “${c.value}”`
    case 'judge_goal_completion': return `AI judge · goal: ${c.criterion}`
    case 'judge_grounding': return `AI judge · grounded: ${c.criterion}`
    default: return c.type
  }
}

async function send(preset) {
  const text = (preset ?? input.value).trim()
  if (!text || sending.value || !focusAgentId.value) return
  input.value = ''
  messages.value.push({ role: 'user', content: text })
  sending.value = true
  error.value = ''
  await scrollToBottom()
  try {
    const res = await assureApi.askAssistant({
      projectId: props.projectId,
      focusAgentId: focusAgentId.value,
      messages: messages.value.map((m) => ({ role: m.role, content: m.content })),
    })
    // Prefill each proposal's target dropdowns (IDs authoritative).
    const proposals = (res.proposals || []).map((p) => ({
      ...p,
      _agentId: focusAgentId.value,
      _envId: matchEnv(p.proposal?.environment),
      _creating: false,
      _createdId: '',
      _error: '',
    }))
    messages.value.push({ role: 'assistant', content: res.reply_markdown || '', proposals })
  } catch (e) {
    error.value = String(e?.message || e).includes('503') ? 'The assistant is unavailable right now.' : String(e?.message || e)
  } finally {
    sending.value = false
    await scrollToBottom()
  }
}

// Exact single name match only — never fuzzy, never first-of-duplicates.
function matchEnv(name) {
  if (!name) return ''
  const hits = props.environments.filter((e) => e.name === name)
  return hits.length === 1 ? hits[0].id : ''
}

async function createDraft(p) {
  if (!p._agentId || !p._envId || p._creating) return
  p._creating = true
  p._error = ''
  try {
    await assureApi.createDraftTestCase({
      projectId: props.projectId,
      agentId: p._agentId,
      environmentId: p._envId,
      proposal: p.proposal,
      originProposalReference: p.origin_proposal_id,
    })
    p._createdId = p.origin_proposal_id || 'created'
    emit('created')
  } catch (e) {
    p._error = String(e?.message || e).slice(0, 120)
  } finally {
    p._creating = false
  }
}

async function scrollToBottom() {
  await nextTick()
  if (scrollEl.value) scrollEl.value.scrollTop = scrollEl.value.scrollHeight
}
</script>

<style scoped>
.assistant-md :deep(p) { margin: 0.25rem 0; line-height: 1.5; }
.assistant-md :deep(ul), .assistant-md :deep(ol) { margin: 0.25rem 0 0.25rem 1.1rem; list-style: disc; }
.assistant-md :deep(ol) { list-style: decimal; }
.assistant-md :deep(li) { margin: 0.1rem 0; }
.assistant-md :deep(code) { background: rgba(120,120,140,0.15); padding: 0.05rem 0.3rem; border-radius: 0.25rem; font-size: 0.85em; }
.assistant-md :deep(pre) { background: rgba(120,120,140,0.12); padding: 0.6rem; border-radius: 0.5rem; overflow-x: auto; margin: 0.4rem 0; }
.assistant-md :deep(pre code) { background: none; padding: 0; }
.assistant-md :deep(h1), .assistant-md :deep(h2), .assistant-md :deep(h3) { font-weight: 600; margin: 0.5rem 0 0.25rem; }
.assistant-md :deep(table) { border-collapse: collapse; margin: 0.4rem 0; font-size: 0.9em; }
.assistant-md :deep(th), .assistant-md :deep(td) { border: 1px solid rgba(120,120,140,0.3); padding: 0.2rem 0.5rem; text-align: left; }
.assistant-md :deep(a) { color: #7c3aed; text-decoration: underline; }
.assistant-md :deep(strong) { font-weight: 600; }
</style>
