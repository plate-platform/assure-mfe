<template>
  <TransitionRoot as="template" :show="show">
    <Dialog as="div" class="relative z-50" @close="close">
      <TransitionChild
        as="template"
        enter="ease-out duration-300" enter-from="opacity-0" enter-to="opacity-100"
        leave="ease-in duration-200" leave-from="opacity-100" leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
      </TransitionChild>

      <div class="fixed inset-0 z-10 overflow-y-auto">
        <div class="flex min-h-full items-end justify-center p-4 sm:items-center sm:p-0">
          <TransitionChild
            as="template"
            enter="ease-out duration-300" enter-from="opacity-0 translate-y-4 sm:scale-95"
            enter-to="opacity-100 translate-y-0 sm:scale-100"
            leave="ease-in duration-200" leave-from="opacity-100 sm:scale-100"
            leave-to="opacity-0 translate-y-4 sm:scale-95"
          >
            <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-2xl">
              <!-- Header -->
              <div class="bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-5 flex items-center gap-4">
                <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 shrink-0">
                  <ChatBubbleLeftRightIcon class="h-6 w-6 text-white" />
                </div>
                <div class="min-w-0 flex-1">
                  <DialogTitle as="h3" class="text-xl font-semibold text-white truncate">{{ testCase.name }}</DialogTitle>
                  <p class="text-sm text-purple-100">Chat with the agent — Assure grades the whole conversation when you finish</p>
                </div>
                <button class="text-purple-200 hover:text-white shrink-0" @click="close">
                  <XMarkIcon class="h-6 w-6" />
                </button>
              </div>

              <!-- Assessed verdict -->
              <div v-if="assessedRun" class="max-h-[70vh] overflow-y-auto p-4">
                <AgentRunDetail :run="assessedRun" :test-case="testCase" />
              </div>

              <!-- Live chat -->
              <template v-else>
                <div ref="scrollEl" class="h-[55vh] overflow-y-auto p-5 bg-slate-50/50 dark:bg-slate-900/30 flex flex-col">
                  <!-- Empty state — centered, purposeful -->
                  <div v-if="!liveTrace.turns.length && !starting && !chatError" class="m-auto max-w-sm text-center px-4">
                    <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 dark:bg-purple-900/30">
                      <ChatBubbleLeftRightIcon class="h-8 w-8 text-purple-500 dark:text-purple-300" />
                    </div>
                    <h4 class="text-lg font-semibold text-slate-800 dark:text-slate-100">Start the conversation</h4>
                    <p class="mt-2 text-base text-slate-500 dark:text-slate-400 leading-relaxed">
                      Send a message as the customer. When you're done, hit
                      <span class="font-medium text-emerald-600 dark:text-emerald-400">End &amp; assess</span>
                      and Assure grades the whole conversation against this test's checks.
                    </p>
                  </div>
                  <!-- Connecting -->
                  <div v-else-if="starting" class="m-auto text-center text-base text-slate-400">
                    <ArrowPathIcon class="h-6 w-6 mx-auto animate-spin mb-2" /> Connecting to the agent…
                  </div>
                  <!-- Start failed -->
                  <div v-else-if="chatError && !liveTrace.turns.length" class="m-auto max-w-sm text-center px-4">
                    <p class="text-base text-red-600 dark:text-red-400">{{ chatError }}</p>
                    <Button variant="secondary" size="sm" class="mt-3" @click="startSession">Retry</Button>
                  </div>
                  <!-- Conversation -->
                  <template v-else>
                    <AgentConversation :trace="liveTrace" :evals="[]" />
                    <div v-if="sending" class="flex gap-2.5 mt-3">
                      <div class="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
                        <CpuChipIcon class="h-4 w-4 text-slate-500 dark:text-slate-300" />
                      </div>
                      <div class="rounded-2xl rounded-tl-md bg-slate-100 dark:bg-slate-800 px-4 py-3">
                        <span class="inline-flex gap-1">
                          <span class="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style="animation-delay:0ms"></span>
                          <span class="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style="animation-delay:120ms"></span>
                          <span class="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style="animation-delay:240ms"></span>
                        </span>
                      </div>
                    </div>
                    <p v-if="chatError" class="mt-3 text-sm text-red-600 dark:text-red-400">{{ chatError }}</p>
                  </template>
                </div>

                <!-- Composer -->
                <div class="border-t border-slate-200 dark:border-slate-700 p-4">
                  <!-- Budget reached: composer locks, nudge to assess -->
                  <div v-if="atLimit" class="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
                    <template v-if="turnLimit === 1">This is a single-message test — you've sent your message.</template>
                    <template v-else>You've used all {{ turnLimit }} messages for this test.</template>
                    Click <strong>End &amp; assess</strong> to grade the conversation.
                  </div>
                  <div v-else class="flex items-end gap-3">
                    <textarea
                      v-model="draft"
                      rows="2"
                      :disabled="sending || starting || assessing"
                      :placeholder="turnLimit === 1 ? 'Type your one message to the agent…' : 'Type your message to the agent…'"
                      class="flex-1 resize-none rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-3 text-base text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 disabled:opacity-60"
                      @keydown.enter.exact.prevent="sendMessage"
                    ></textarea>
                    <Button variant="purple" :loading="sending" :disabled="!draft.trim() || starting || assessing" class="h-12 px-5" @click="sendMessage">
                      <PaperAirplaneIcon class="h-5 w-5" />
                    </Button>
                  </div>
                  <p v-if="!atLimit" class="mt-1.5 text-xs text-slate-400">
                    Press Enter to send · Shift+Enter for a new line<template v-if="turnLimit > 1"> · {{ turnLimit - sentCount }} of {{ turnLimit }} messages left</template>
                  </p>
                </div>
              </template>

              <!-- Footer -->
              <div class="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span class="text-sm text-slate-500 dark:text-slate-400">
                  <template v-if="assessedRun">Graded — this run is saved under Recent runs.</template>
                  <template v-else>{{ sentCount }}<template v-if="turnLimit > 0"> / {{ turnLimit }}</template> message{{ sentCount === 1 ? '' : 's' }} · state captured at start</template>
                </span>
                <div class="flex items-center gap-2">
                  <Button v-if="assessedRun" variant="purple" size="sm" @click="close">Done</Button>
                  <template v-else>
                    <Button variant="secondary" size="sm" @click="close">Cancel</Button>
                    <Button variant="success" size="sm" :loading="assessing" :disabled="!liveTrace.turns.length || sending" @click="assess">
                      <CheckCircleIcon class="h-4 w-4 mr-1" /> End &amp; assess
                    </Button>
                  </template>
                </div>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import {
  ArrowPathIcon,
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  CpuChipIcon,
  PaperAirplaneIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'
import { Button } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import AgentConversation from './AgentConversation.vue'
import AgentRunDetail from './AgentRunDetail.vue'

const props = defineProps({
  show: { type: Boolean, default: false },
  testCase: { type: Object, required: true },
})
const emit = defineEmits(['close', 'assessed'])

const runId = ref('')
const starting = ref(false)
const sending = ref(false)
const assessing = ref(false)
const draft = ref('')
const chatError = ref('')
const liveTrace = ref({ turns: [] })
const assessedRun = ref(null)
const scrollEl = ref(null)

// Message budget: 1 = single-turn, N = multi-turn, 0 = unlimited (legacy).
const turnLimit = computed(() => props.testCase?.max_turns || 0)
const sentCount = computed(() => liveTrace.value.turns.length)
const atLimit = computed(() => turnLimit.value > 0 && sentCount.value >= turnLimit.value)

// immediate: the modal is mounted with show already true (v-if + :show in the
// parent), so a non-immediate watcher would never fire and the session would
// never start — leaving sendMessage's `!runId` guard to silently swallow sends.
watch(
  () => props.show,
  (open) => {
    if (open) startSession()
  },
  { immediate: true }
)

async function startSession() {
  runId.value = ''
  starting.value = true
  chatError.value = ''
  draft.value = ''
  liveTrace.value = { turns: [] }
  assessedRun.value = null
  try {
    const res = await assureApi.startAgentChat(props.testCase.id)
    runId.value = res.run_id
  } catch (e) {
    chatError.value = String(e?.message || e)
  } finally {
    starting.value = false
  }
}

async function sendMessage() {
  const message = draft.value.trim()
  if (!message || !runId.value || sending.value || atLimit.value) return
  draft.value = ''
  sending.value = true
  chatError.value = ''
  try {
    const turn = await assureApi.agentChatTurn(runId.value, message)
    turn.index = liveTrace.value.turns.length
    liveTrace.value.turns.push(turn)
    await scrollToBottom()
  } catch (e) {
    chatError.value = String(e?.message || e)
    draft.value = message // let them retry
  } finally {
    sending.value = false
  }
}

async function assess() {
  if (!runId.value) return
  assessing.value = true
  chatError.value = ''
  try {
    assessedRun.value = await assureApi.assessAgentChat(runId.value)
    emit('assessed')
  } catch (e) {
    chatError.value = String(e?.message || e)
  } finally {
    assessing.value = false
  }
}

async function scrollToBottom() {
  await nextTick()
  if (scrollEl.value) scrollEl.value.scrollTop = scrollEl.value.scrollHeight
}

function close() {
  emit('close')
}
</script>
