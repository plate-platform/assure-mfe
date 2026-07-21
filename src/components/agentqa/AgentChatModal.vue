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
              <div class="bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-4 flex items-center gap-3">
                <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                  <ChatBubbleLeftRightIcon class="h-5 w-5 text-white" />
                </div>
                <div class="min-w-0 flex-1">
                  <DialogTitle as="h3" class="text-base font-semibold text-white truncate">{{ testCase.name }}</DialogTitle>
                  <p class="text-xs text-purple-200">Chat with the agent — Assure grades the conversation when you finish</p>
                </div>
                <button class="text-purple-200 hover:text-white" @click="close">
                  <XMarkIcon class="h-5 w-5" />
                </button>
              </div>

              <!-- Assessed verdict -->
              <div v-if="assessedRun" class="max-h-[70vh] overflow-y-auto p-4">
                <AgentRunDetail :run="assessedRun" :test-case="testCase" />
              </div>

              <!-- Live chat -->
              <template v-else>
                <div ref="scrollEl" class="max-h-[55vh] min-h-[16rem] overflow-y-auto p-4 bg-slate-50/50 dark:bg-slate-900/30">
                  <div v-if="!liveTrace.turns.length && !starting" class="text-center text-sm text-slate-400 py-12">
                    Type a message to start the conversation.
                  </div>
                  <div v-if="starting" class="text-center text-sm text-slate-400 py-12">
                    <ArrowPathIcon class="h-5 w-5 mx-auto animate-spin mb-2" /> Connecting to the agent…
                  </div>
                  <AgentConversation v-if="liveTrace.turns.length" :trace="liveTrace" :evals="[]" />
                  <div v-if="sending" class="flex gap-2.5 mt-3">
                    <div class="h-7 w-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
                      <CpuChipIcon class="h-4 w-4 text-slate-500 dark:text-slate-300" />
                    </div>
                    <div class="rounded-2xl rounded-tl-md bg-slate-100 dark:bg-slate-800 px-4 py-2.5">
                      <span class="inline-flex gap-1">
                        <span class="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce" style="animation-delay:0ms"></span>
                        <span class="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce" style="animation-delay:120ms"></span>
                        <span class="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce" style="animation-delay:240ms"></span>
                      </span>
                    </div>
                  </div>
                  <p v-if="chatError" class="mt-3 text-xs text-red-600 dark:text-red-400">{{ chatError }}</p>
                </div>

                <!-- Composer -->
                <div class="border-t border-slate-200 dark:border-slate-700 p-3">
                  <div class="flex items-end gap-2">
                    <textarea
                      v-model="draft"
                      rows="1"
                      :disabled="sending || starting || assessing"
                      placeholder="Type your message to the agent…"
                      class="flex-1 resize-none rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 disabled:opacity-60"
                      @keydown.enter.exact.prevent="sendMessage"
                    ></textarea>
                    <Button variant="purple" size="sm" :loading="sending" :disabled="!draft.trim() || starting || assessing" @click="sendMessage">
                      <PaperAirplaneIcon class="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </template>

              <!-- Footer -->
              <div class="px-6 py-3 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span class="text-xs text-slate-400">
                  <template v-if="assessedRun">Graded — this run is saved under Recent runs.</template>
                  <template v-else>{{ liveTrace.turns.length }} message{{ liveTrace.turns.length === 1 ? '' : 's' }} · state captured at start</template>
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
import { nextTick, ref, watch } from 'vue'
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

watch(
  () => props.show,
  (open) => {
    if (open) startSession()
  }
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
  if (!message || !runId.value || sending.value) return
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
