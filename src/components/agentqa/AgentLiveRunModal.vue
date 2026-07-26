<template>
  <TransitionRoot as="template" :show="show">
    <Dialog as="div" class="relative z-50" @close="emit('close')">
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
              <div class="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-5 flex items-center gap-4">
                <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 shrink-0">
                  <BoltIcon class="h-6 w-6 text-white" />
                </div>
                <div class="min-w-0 flex-1">
                  <DialogTitle as="h3" class="text-xl font-semibold text-white truncate">{{ testCase?.name || 'Test run' }}</DialogTitle>
                  <p class="text-sm text-blue-100">
                    <template v-if="running">Watching the conversation live…</template>
                    <template v-else>Run complete — graded below</template>
                  </p>
                </div>
                <button class="text-blue-100 hover:text-white shrink-0" @click="emit('close')">
                  <XMarkIcon class="h-6 w-6" />
                </button>
              </div>

              <!-- Body -->
              <div class="max-h-[62vh] overflow-y-auto">
                <!-- Finished: full verdict + evals + conversation -->
                <div v-if="!running && run" class="p-4">
                  <AgentRunDetail :run="run" :test-case="testCase" />
                </div>
                <!-- Running: stream the turns as they arrive -->
                <div v-else class="p-5 bg-slate-50/50 dark:bg-slate-900/30">
                  <div v-if="!turns.length" class="text-center text-base text-slate-400 py-12">
                    <ArrowPathIcon class="h-6 w-6 mx-auto animate-spin mb-2" />
                    Starting the conversation…
                  </div>
                  <template v-else>
                    <AgentConversation :trace="run.trace" :evals="[]" />
                    <div class="flex items-center gap-2 text-sm text-slate-400 mt-3">
                      <ArrowPathIcon class="h-4 w-4 animate-spin" /> agent is responding…
                    </div>
                  </template>
                </div>
              </div>

              <!-- Footer -->
              <div class="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span class="text-sm text-slate-500 dark:text-slate-400">
                  <template v-if="running">{{ turns.length }} turn{{ turns.length === 1 ? '' : 's' }} so far</template>
                  <template v-else-if="run">Saved under Recent runs</template>
                </span>
                <div class="flex items-center gap-2">
                  <template v-if="running">
                    <Button variant="secondary" size="sm" @click="emit('close')">Run in background</Button>
                    <Button variant="danger" size="sm" :loading="stopping" @click="stop">
                      <StopIcon class="h-4 w-4 mr-1" /> Stop run
                    </Button>
                  </template>
                  <Button v-else variant="purple" size="sm" @click="emit('close')">Close</Button>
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
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import { ArrowPathIcon, BoltIcon, StopIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { Button } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import AgentConversation from './AgentConversation.vue'
import AgentRunDetail from './AgentRunDetail.vue'

const props = defineProps({
  show: { type: Boolean, default: false },
  runId: { type: String, default: '' },
  testCase: { type: Object, default: null },
})
const emit = defineEmits(['close', 'done'])

const run = ref(null)
const stopping = ref(false)
let timer = null

const running = computed(() => !run.value || ['pending', 'running'].includes(run.value.status))
const turns = computed(() => run.value?.trace?.turns || [])

// immediate: the modal mounts with show already true (parent v-if), so a
// non-immediate watcher would never start polling.
watch(
  () => props.show,
  (open) => {
    if (open && props.runId) start()
    else stop_()
  },
  { immediate: true }
)

function start() {
  run.value = null
  poll()
  timer = setInterval(poll, 1500)
}
async function poll() {
  try {
    const r = await assureApi.getAgentRun(props.runId)
    run.value = r
    if (!['pending', 'running'].includes(r.status)) {
      stop_()
      emit('done', r)
    }
  } catch {
    /* transient — keep polling */
  }
}
function stop_() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}
async function stop() {
  stopping.value = true
  try {
    await assureApi.stopAgentRun(props.runId)
  } catch {
    /* the poll will surface the terminal state either way */
  } finally {
    stopping.value = false
  }
}
onBeforeUnmount(stop_)
</script>
