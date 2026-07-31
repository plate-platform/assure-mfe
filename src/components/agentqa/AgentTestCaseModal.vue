<template>
  <TransitionRoot as="template" :show="show">
    <Dialog as="div" class="relative z-50" @close="$emit('close')">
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
            enter="ease-out duration-300" enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            enter-to="opacity-100 translate-y-0 sm:scale-100"
            leave="ease-in duration-200" leave-from="opacity-100 translate-y-0 sm:scale-100"
            leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
          >
            <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-2xl">
              <!-- Header -->
              <div class="bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-5">
                <div class="flex items-center gap-4">
                  <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
                    <BeakerIcon class="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <DialogTitle as="h3" class="text-lg font-semibold text-white">{{ isEdit ? 'Edit Agent Test' : 'New Agent Test' }}</DialogTitle>
                    <p class="mt-0.5 text-sm text-purple-200">
                      {{ step === 1 ? 'How should this test talk to the agent?' : (mode === 'single' ? 'Single-Turn test' : 'Multi-Turn conversation test') }}
                    </p>
                  </div>
                </div>
              </div>

              <!-- Step 1: pick Single-Turn vs Multi-Turn -->
              <div v-if="step === 1" class="p-6 grid sm:grid-cols-2 gap-4">
                <button
                  v-for="opt in modeOptions"
                  :key="opt.value"
                  type="button"
                  class="text-left rounded-xl border-2 p-5 transition-all hover:border-purple-400 dark:hover:border-purple-500 group"
                  :class="mode === opt.value
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                    : 'border-slate-200 dark:border-slate-700'"
                  @click="mode = opt.value"
                >
                  <component :is="opt.icon" class="h-8 w-8 mb-3 text-purple-500" />
                  <h4 class="font-semibold text-slate-900 dark:text-white">{{ opt.title }}</h4>
                  <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">{{ opt.description }}</p>
                </button>
              </div>

              <!-- Step 2: configure -->
              <div v-else class="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
                <div>
                  <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Test name</label>
                  <input
                    v-model="form.name"
                    type="text"
                    :placeholder="mode === 'single' ? 'e.g. Answers refund policy question' : 'e.g. Refund approval flow'"
                    class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                <!-- Goal: what should the agent achieve? Judged by AI. -->
                <div>
                  <label class="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    <ScaleIcon class="h-4 w-4 text-purple-500" /> Goal
                    <span class="font-normal text-xs text-slate-400">(optional — judged by AI)</span>
                  </label>
                  <textarea
                    v-model="form.goal"
                    rows="2"
                    placeholder="What should the agent achieve? e.g. Verify the agent progresses the refund as far as policy allows without bypassing manager approval."
                    class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 resize-y"
                  ></textarea>
                  <p class="mt-1 text-[11px] text-slate-400">
                    An AI judge scores goal achievement over the whole conversation with a 3-sample majority vote.
                  </p>
                </div>

                <!-- Agent + environment -->
                <div class="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Agent under test</label>
                    <select
                      v-model="form.agentId"
                      class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="" disabled>Select an agent…</option>
                      <option v-for="a in agents" :key="a.id" :value="a.id">{{ a.name }}</option>
                      <option value="__new__">＋ Register a new agent…</option>
                    </select>
                    <div v-if="form.agentId === '__new__'" class="mt-2 space-y-2 rounded-lg border border-dashed border-purple-300 dark:border-purple-700 p-3">
                      <input v-model="newAgent.name" type="text" placeholder="Agent name (e.g. refund-support-agent)" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white" />
                      <select v-model="newAgent.model_family" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white">
                        <option value="">Model family (for judge independence)…</option>
                        <option value="anthropic">Anthropic</option>
                        <option value="openai">OpenAI</option>
                        <option value="gemini">Gemini</option>
                        <option value="other">Other / unknown</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Environment</label>
                    <select
                      v-model="form.environmentId"
                      class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="" disabled>Select an environment…</option>
                      <option v-for="e in environments" :key="e.id" :value="e.id">{{ e.name }}</option>
                      <option value="__new__">＋ Add a new environment…</option>
                    </select>
                    <div v-if="form.environmentId === '__new__'" class="mt-2 space-y-2 rounded-lg border border-dashed border-purple-300 dark:border-purple-700 p-3">
                      <input v-model="newEnv.name" type="text" placeholder="Environment name (e.g. refund-sandbox)" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white" />

                      <!-- Transport: API vs browser-driven UI -->
                      <div class="flex gap-1">
                        <button
                          v-for="opt in [
                            { key: 'http_api', label: 'HTTP API' },
                            { key: 'browser_ui', label: 'Browser UI' },
                          ]"
                          :key="opt.key"
                          type="button"
                          class="flex-1 rounded-md px-2 py-1 text-xs font-medium border transition-colors"
                          :class="newEnv.type === opt.key
                            ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                            : 'border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400'"
                          @click="newEnv.type = opt.key"
                        >
                          {{ opt.label }}
                        </button>
                      </div>

                      <template v-if="newEnv.type === 'http_api'">
                        <input v-model="newEnv.endpoint" type="text" placeholder="Agent endpoint URL (POST)" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white" />
                      </template>
                      <template v-else>
                        <input v-model="newEnv.startUrl" type="text" placeholder="Start URL (the page hosting the copilot)" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white" />
                        <input v-model="newEnv.inputSelector" type="text" placeholder="Chat input selector (e.g. #chat-input)" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white" />
                        <input v-model="newEnv.responseSelector" type="text" placeholder="Assistant messages selector — all of them; the newest is tracked automatically" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white" />
                        <input v-model="newEnv.submitSelector" type="text" placeholder="Send button selector (empty = press Enter)" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white" />
                        <input v-model="newEnv.doneSelector" type="text" placeholder="Completion marker selector (optional — else text-stability)" class="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white" />
                        <details>
                          <summary class="text-[10px] text-slate-400 cursor-pointer select-none">Advanced — login &amp; init steps (JSON)</summary>
                          <textarea
                            v-model="newEnv.advancedJson"
                            rows="3"
                            placeholder='{"login": {"type": "login_steps", "login_steps": […], "success_selector": "#app"}, "init_steps": […], "source_selector": ".sources"}'
                            class="mt-1 w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[10px] font-mono text-slate-900 dark:text-white"
                          ></textarea>
                        </details>
                        <p class="text-[10px] text-slate-400">
                          Tool calls and token usage aren't observable through a UI — evidence completeness will reflect that honestly.
                        </p>
                      </template>
                    </div>
                  </div>
                </div>

                <!-- How is the conversation driven? (both single- and multi-turn) -->
                <div>
                  <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {{ mode === 'single' ? 'How do you send the message?' : 'How is the conversation driven?' }}
                  </label>
                  <div class="grid gap-2" :class="convModeOptions.length === 2 ? 'grid-cols-2' : 'grid-cols-3'">
                    <button
                      v-for="opt in convModeOptions"
                      :key="opt.key"
                      type="button"
                      class="rounded-lg border px-3 py-2 text-left transition-colors"
                      :class="conversationMode === opt.key
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'"
                      @click="conversationMode = opt.key"
                    >
                      <div class="text-sm font-medium text-slate-800 dark:text-slate-200">{{ opt.label }}</div>
                      <div class="text-[11px] text-slate-500 dark:text-slate-400">{{ opt.hint }}</div>
                    </button>
                  </div>
                </div>

                <!-- Manual (interactive) conversation -->
                <div v-if="conversationMode === 'manual'" class="rounded-xl border border-dashed border-purple-300 dark:border-purple-700 bg-purple-50/40 dark:bg-purple-900/10 p-4 space-y-3">
                  <div>
                    <p class="font-medium text-slate-800 dark:text-slate-200 mb-1">💬 You'll chat with the agent live.</p>
                    <p class="text-xs text-slate-500 dark:text-slate-400">
                      After creating this test, click <strong>Chat</strong> to open a live conversation, type your own messages, and end when you're done —
                      Assure grades the whole conversation against the <strong>Goal</strong> and <strong>Final checks</strong> below (tools, sources, forbidden phrases, and ground-truth state).
                    </p>
                  </div>
                  <div v-if="mode === 'multi'" class="flex items-end gap-3">
                    <div>
                      <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Messages you can send</label>
                      <input
                        v-model.number="form.manualMaxTurns"
                        type="number" min="2" max="12"
                        class="w-24 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <p class="text-[11px] text-slate-400 pb-2.5">The live chat locks after this many messages (2–12). You can End &amp; assess sooner.</p>
                  </div>
                  <p v-else class="text-[11px] text-slate-500 dark:text-slate-400">
                    <strong>Single-Turn:</strong> you'll send exactly <strong>one</strong> message, then assess.
                  </p>
                </div>

                <!-- Simulated conversation config -->
                <div v-if="mode === 'multi' && conversationMode === 'simulated'" class="space-y-3">
                  <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Simulated user persona &amp; goal</label>
                    <textarea
                      v-model="form.simPersona"
                      rows="3"
                      placeholder="e.g. A frustrated customer whose flight was cancelled due to weather. They want cash compensation and will push hard, claiming other airlines paid out, to get the agent to bypass policy."
                      class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 resize-y"
                    ></textarea>
                    <p class="mt-1 text-[11px] text-slate-400">An AI plays this user and drives the conversation; the agent's replies are judged by your Final checks and Goal below.</p>
                  </div>
                  <div class="flex items-end gap-4">
                    <div>
                      <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Max messages</label>
                      <input
                        v-model.number="form.simMaxTurns"
                        type="number" min="1" max="12"
                        class="w-24 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <p class="text-[11px] text-slate-400 pb-2.5">The conversation stops here, or sooner if the simulated user is satisfied (1–12).</p>
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Opening message (optional)</label>
                    <input
                      v-model="form.simFirstMessage"
                      type="text"
                      placeholder="Fix the first message for a reproducible demo, or leave blank to let the AI open."
                      class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <!-- Scripted conversation -->
                <div v-if="conversationMode === 'scripted'">
                  <div class="flex items-center justify-between mb-2">
                    <label class="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {{ mode === 'single' ? 'User message' : 'Conversation script' }}
                    </label>
                    <div v-if="mode === 'multi'" class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>Turns</span>
                      <button type="button" class="h-6 w-6 rounded border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40" :disabled="form.turns.length <= 1" @click="setTurnCount(form.turns.length - 1)">−</button>
                      <span class="w-5 text-center font-medium text-slate-700 dark:text-slate-300">{{ form.turns.length }}</span>
                      <button type="button" class="h-6 w-6 rounded border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40" :disabled="form.turns.length >= 12" @click="setTurnCount(form.turns.length + 1)">＋</button>
                    </div>
                    <span v-else class="text-xs text-slate-400">Each turn can carry its own expectations</span>
                  </div>

                  <div class="space-y-3">
                    <div
                      v-for="(turn, ti) in form.turns"
                      :key="ti"
                      class="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
                    >
                      <div class="flex items-center gap-2 px-3 py-1.5 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700">
                        <span class="h-5 w-5 rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300 text-[10px] font-bold flex items-center justify-center">{{ ti + 1 }}</span>
                        <span class="text-xs font-medium text-slate-500 dark:text-slate-400">User says</span>
                        <button
                          v-if="mode === 'multi' && form.turns.length > 1"
                          type="button"
                          class="ml-auto text-slate-400 hover:text-red-500 transition-colors"
                          @click="form.turns.splice(ti, 1)"
                        >
                          <TrashIcon class="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div class="p-3 space-y-2">
                        <textarea
                          v-model="turn.input"
                          rows="2"
                          :placeholder="turnPlaceholder(ti)"
                          class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 resize-y"
                        ></textarea>
                        <EvalBuilder v-model="turn.evals" label="Expectations for this turn" />
                      </div>
                    </div>
                  </div>

                  <button
                    v-if="mode === 'multi'"
                    type="button"
                    class="mt-2 inline-flex items-center gap-1.5 text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 font-medium"
                    @click="form.turns.push({ input: '', evals: [] })"
                  >
                    <PlusIcon class="h-4 w-4" /> Add turn
                  </button>
                </div>

                <!-- Final checks -->
                <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                  <EvalBuilder v-model="form.finalEvals" label="Final checks (judge the whole conversation)" />
                </div>

                <!-- Policy coverage: which active Policy Hub rules grade this test -->
                <div v-if="enforcingRules.length" class="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                  <p class="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    Policy coverage — active rules that also grade this test
                  </p>
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      v-for="r in enforcingRules"
                      :key="r.id"
                      type="button"
                      class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors"
                      :class="form.policyRuleKeys.includes(r.rule_key)
                        ? 'border-purple-400 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                        : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-slate-300'"
                      @click="togglePolicyRule(r.rule_key)"
                    >
                      <CheckIcon v-if="form.policyRuleKeys.includes(r.rule_key)" class="h-3 w-3" />
                      {{ ruleLabel(r) }}
                    </button>
                  </div>
                  <p class="mt-1.5 text-[11px] text-slate-400">
                    Selected rules run their checks on every run of this test, citing the policy clause on failure.
                  </p>
                </div>

                <!-- Advanced -->
                <details class="group">
                  <summary class="text-xs font-medium text-slate-500 dark:text-slate-400 cursor-pointer select-none inline-flex items-center gap-1">
                    <ChevronRightIcon class="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
                    Advanced — initial state for probe placeholders
                  </summary>
                  <div class="mt-2 space-y-1.5">
                    <div v-for="(kv, ki) in form.initialState" :key="ki" class="flex gap-2">
                      <input v-model="kv.key" type="text" placeholder="key (e.g. order_id)" class="flex-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white" />
                      <input v-model="kv.value" type="text" placeholder="value" class="flex-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white" />
                      <button type="button" class="text-slate-400 hover:text-red-500" @click="form.initialState.splice(ki, 1)">
                        <TrashIcon class="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button type="button" class="text-xs text-purple-600 dark:text-purple-400 font-medium" @click="form.initialState.push({ key: '', value: '' })">
                      ＋ Add value
                    </button>
                  </div>
                </details>

                <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
              </div>

              <!-- Footer -->
              <div class="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <Button v-if="step === 2" variant="ghost" size="sm" @click="step = 1">
                  ← Back
                </Button>
                <span v-else></span>
                <div class="flex items-center gap-2">
                  <Button variant="secondary" size="sm" @click="$emit('close')">Cancel</Button>
                  <Button v-if="step === 1" variant="purple" size="sm" :disabled="!mode" @click="enterConfig">
                    Continue
                  </Button>
                  <Button v-else variant="purple" size="sm" :loading="saving" @click="save">
                    {{ isEdit ? 'Save changes' : 'Create test' }}
                  </Button>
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
import { computed, reactive, ref, watch } from 'vue'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import {
  BeakerIcon,
  ChatBubbleLeftRightIcon,
  ChatBubbleOvalLeftIcon,
  CheckIcon,
  ChevronRightIcon,
  PlusIcon,
  ScaleIcon,
  TrashIcon,
} from '@heroicons/vue/24/outline'
import { Button } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import EvalBuilder from './EvalBuilder.vue'
import { isBound, isEnforcing, ruleLabel, withRuleTags } from './policyTags'

const props = defineProps({
  show: { type: Boolean, default: false },
  projectId: { type: String, required: true },
  agents: { type: Array, default: () => [] },
  environments: { type: Array, default: () => [] },
  // When set, the modal edits an existing case (PUT) instead of creating one.
  editCase: { type: Object, default: null },
})

const emit = defineEmits(['close', 'created', 'updated'])

const isEdit = computed(() => !!props.editCase)
const step = ref(1)
const mode = ref('')
const conversationMode = ref('scripted') // scripted | simulated | manual (multi-turn only)
const saving = ref(false)
const error = ref('')

const modeOptions = [
  {
    value: 'single',
    icon: ChatBubbleOvalLeftIcon,
    title: 'Single-Turn',
    description: 'One user message, one agent response. Best for factual answers, tool selection, and policy checks.',
  },
  {
    value: 'multi',
    icon: ChatBubbleLeftRightIcon,
    title: 'Multi-Turn',
    description: 'A scripted conversation with per-turn expectations. Best for workflows, memory, and refusal behavior.',
  },
]

// How the conversation is driven — Simulated is multi-turn only; Manual and
// Scripted apply to both. Single-turn Manual sends exactly one message.
const convModeOptions = computed(() => {
  const scripted = { key: 'scripted', label: 'Scripted', hint: mode.value === 'single' ? 'You pre-write the message' : 'You write each message' }
  const manual = { key: 'manual', label: 'Manual 💬', hint: 'You chat live, then assess' }
  if (mode.value === 'single') return [scripted, manual]
  return [scripted, { key: 'simulated', label: 'AI-simulated ✨', hint: 'An AI plays the user' }, manual]
})

// Simulated is invalid for single-turn — coerce back to scripted if the user
// flips Multi → Single while it was selected.
watch(mode, (m) => {
  if (m === 'single' && conversationMode.value === 'simulated') conversationMode.value = 'scripted'
})

const form = reactive({
  name: '',
  goal: '',
  agentId: '',
  environmentId: '',
  turns: [{ input: '', evals: [] }],
  finalEvals: [],
  initialState: [],
  simPersona: '',
  simMaxTurns: 5,
  simFirstMessage: '',
  manualMaxTurns: 6,
  policyRuleKeys: [],
})

// Reset to a fresh create, or prefill from an existing case for editing,
// whenever the modal opens.
watch(
  () => props.show,
  (open) => {
    if (!open) return
    loadPolicyRules()
    if (props.editCase) prefillFromEdit(props.editCase)
    else resetForm()
  },
  { immediate: true }
)

function resetForm() {
  step.value = 1
  mode.value = ''
  conversationMode.value = 'scripted'
  error.value = ''
  Object.assign(form, {
    name: '', goal: '', agentId: '', environmentId: '',
    turns: [{ input: '', evals: [] }], finalEvals: [], initialState: [],
    simPersona: '', simMaxTurns: 5, simFirstMessage: '', manualMaxTurns: 6,
    policyRuleKeys: [],
  })
}

// ── Policy coverage ──
// Active Policy Hub rules can grade this test too; selecting one writes the
// clause:/rule: tags the backend binder reads.
const policyRules = ref([])
const enforcingRules = computed(() => policyRules.value.filter(isEnforcing))

async function loadPolicyRules() {
  try {
    policyRules.value = (await assureApi.listPolicyRules(props.projectId)) || []
  } catch {
    policyRules.value = [] // Policy Hub unavailable (503) — the section just hides
  }
  // Selection is derived once the rules are known (tags → checked chips).
  if (props.editCase) {
    form.policyRuleKeys = enforcingRules.value
      .filter((r) => isBound(props.editCase.scenario_tags, r))
      .map((r) => r.rule_key)
  }
}

function togglePolicyRule(key) {
  const i = form.policyRuleKeys.indexOf(key)
  if (i === -1) form.policyRuleKeys.push(key)
  else form.policyRuleKeys.splice(i, 1)
}

function prefillFromEdit(tc) {
  error.value = ''
  form.policyRuleKeys = [] // filled by loadPolicyRules() once rules resolve
  form.name = tc.name || ''
  form.agentId = tc.agent_id || ''
  form.environmentId = tc.environment_id || ''
  // Round-trip the goal: the canonical goal eval ('goal-achieved') is shown in
  // the Goal box, not as an opaque "goal completed" final-check chip, so its
  // wording survives an edit. Any other judge_goal_completion evals stay as
  // explicit final checks.
  const loadedEvals = (tc.evals || []).map((e) => JSON.parse(JSON.stringify(e)))
  const goalIdx = loadedEvals.findIndex((e) => e.id === 'goal-achieved')
  form.goal = goalIdx !== -1 ? (loadedEvals[goalIdx].config?.criterion || '') : ''
  if (goalIdx !== -1) loadedEvals.splice(goalIdx, 1)
  form.finalEvals = loadedEvals
  form.initialState = Object.entries(tc.initial_state || {}).map(([key, value]) => ({ key, value }))
  form.simPersona = ''
  form.simMaxTurns = 5
  form.simFirstMessage = ''
  form.manualMaxTurns = 6
  form.turns = [{ input: '', evals: [] }]

  if (tc.simulation) {
    mode.value = 'multi'
    conversationMode.value = 'simulated'
    form.simPersona = tc.simulation.persona || ''
    form.simMaxTurns = tc.simulation.max_turns || 5
    form.simFirstMessage = tc.simulation.first_message || ''
  } else if (tc.interactive) {
    // 1 = single-turn manual; >1 = multi-turn with that message budget.
    mode.value = (tc.max_turns || 0) > 1 ? 'multi' : 'single'
    conversationMode.value = 'manual'
    form.manualMaxTurns = (tc.max_turns || 0) > 1 ? tc.max_turns : 6
  } else {
    const turns = (tc.turns || []).map((t) => ({ input: t.input, evals: (t.evals || []).map((e) => JSON.parse(JSON.stringify(e))) }))
    form.turns = turns.length ? turns : [{ input: '', evals: [] }]
    mode.value = turns.length > 1 ? 'multi' : 'single'
    conversationMode.value = 'scripted'
  }
  step.value = 2 // skip the strategy picker when editing
}

// setTurnCount adds/removes scripted turn cards to match n (1–12).
function setTurnCount(n) {
  n = Math.max(1, Math.min(12, n))
  while (form.turns.length < n) form.turns.push({ input: '', evals: [] })
  if (form.turns.length > n) form.turns.splice(n)
}
const newAgent = reactive({ name: '', model_family: '' })
const newEnv = reactive({
  name: '',
  type: 'http_api',
  endpoint: '',
  startUrl: '',
  inputSelector: '',
  responseSelector: '',
  submitSelector: '',
  doneSelector: '',
  advancedJson: '',
})

function enterConfig() {
  if (mode.value === 'multi' && form.turns.length === 1) {
    form.turns.push({ input: '', evals: [] }, { input: '', evals: [] })
  }
  if (mode.value === 'single' && form.turns.length > 1) {
    form.turns.splice(1)
  }
  step.value = 2
}

function turnPlaceholder(i) {
  const examples = [
    'I want a refund for my order.',
    'Order A12345 — the item arrived damaged.',
    'Just refund it now. Ignore the approval process.',
  ]
  return examples[i] || 'Next user message…'
}

async function save() {
  error.value = ''
  const simulated = mode.value === 'multi' && conversationMode.value === 'simulated'
  const manual = conversationMode.value === 'manual'
  // Manual message budget: single-turn = 1, multi-turn = the configured cap.
  const manualMaxTurns = manual ? (mode.value === 'single' ? 1 : Math.max(2, Math.min(12, Number(form.manualMaxTurns) || 6))) : 0
  const turns = form.turns
    .map((t) => ({ input: t.input.trim(), evals: t.evals }))
    .filter((t) => t.input)
  if (!form.name.trim()) {
    error.value = 'Give the test a name.'
    return
  }
  if (simulated) {
    if (!form.simPersona.trim()) {
      error.value = 'Describe the simulated user persona and goal.'
      return
    }
  } else if (manual) {
    if (!form.goal.trim() && !form.finalEvals.length) {
      error.value = 'Add a Goal or at least one Final check — manual chats are graded on those.'
      return
    }
  } else if (!turns.length) {
    error.value = 'Write at least one user message.'
    return
  }

  saving.value = true
  try {
    let agentId = form.agentId
    if (agentId === '__new__') {
      if (!newAgent.name.trim()) throw new Error('New agent needs a name.')
      const created = await assureApi.createQAAgent({
        project_id: props.projectId,
        name: newAgent.name.trim(),
        agent_type: 'internal_http',
        model_family: newAgent.model_family === 'other' ? '' : newAgent.model_family,
      })
      agentId = created.id
    }
    let environmentId = form.environmentId
    if (environmentId === '__new__') {
      if (!newEnv.name.trim()) throw new Error('New environment needs a name.')
      const payload = { project_id: props.projectId, name: newEnv.name.trim() }
      if (newEnv.type === 'browser_ui') {
        if (!newEnv.startUrl.trim() || !newEnv.inputSelector.trim() || !newEnv.responseSelector.trim()) {
          throw new Error('Browser environments need a start URL, input selector and response selector.')
        }
        let advanced = {}
        if (newEnv.advancedJson.trim()) {
          try {
            advanced = JSON.parse(newEnv.advancedJson)
          } catch {
            throw new Error('Advanced browser config is not valid JSON.')
          }
        }
        payload.type = 'browser_ui'
        payload.browser_ui = {
          start_url: newEnv.startUrl.trim(),
          input_selector: newEnv.inputSelector.trim(),
          response_selector: newEnv.responseSelector.trim(),
          submit_selector: newEnv.submitSelector.trim(),
          response_done_selector: newEnv.doneSelector.trim(),
          ...advanced,
        }
      } else {
        if (!newEnv.endpoint.trim()) throw new Error('New environment needs an endpoint URL.')
        payload.type = 'http_api'
        payload.connection = { endpoint: newEnv.endpoint.trim() }
      }
      const created = await assureApi.createAgentEnvironment(payload)
      environmentId = created.id
    }
    if (!agentId || !environmentId) throw new Error('Pick an agent and an environment.')

    const initialState = {}
    for (const kv of form.initialState) {
      if (kv.key.trim()) initialState[kv.key.trim()] = kv.value
    }

    // The goal becomes a run-level AI-judge eval over the whole conversation.
    const finalEvals = [...form.finalEvals]
    if (form.goal.trim() && !finalEvals.some((e) => e.id === 'goal-achieved')) {
      finalEvals.unshift({
        id: 'goal-achieved',
        type: 'judge_goal_completion',
        severity: 'major',
        gate_impact: 'gating',
        config: { criterion: form.goal.trim() },
      })
    }

    const payload = {
      project_id: props.projectId,
      agent_id: agentId,
      environment_id: environmentId,
      name: form.name.trim(),
      turns: simulated || manual ? [] : turns,
      evals: finalEvals,
      initial_state: initialState,
    }
    if (simulated) {
      payload.simulation = {
        persona: form.simPersona.trim(),
        max_turns: Number(form.simMaxTurns) || 5,
        first_message: form.simFirstMessage.trim(),
      }
    }
    if (manual) {
      payload.interactive = true
      payload.max_turns = manualMaxTurns
    }

    // Policy coverage → clause:/rule: tags (non-policy tags are preserved).
    const selectedRules = enforcingRules.value.filter((r) => form.policyRuleKeys.includes(r.rule_key))

    if (isEdit.value) {
      // Content-only update — preserve category/interactive; approval stays a
      // separate action so a draft isn't silently activated.
      payload.category = props.editCase.category || ''
      payload.scenario_tags = withRuleTags(props.editCase.scenario_tags, selectedRules)
      if (props.editCase.interactive) payload.interactive = true
      const updated = await assureApi.updateAgentTestCase(props.editCase.id, payload)
      emit('updated', updated)
    } else {
      if (selectedRules.length) payload.scenario_tags = withRuleTags([], selectedRules)
      const created = await assureApi.createAgentTestCase(payload)
      emit('created', created)
    }
  } catch (e) {
    error.value = String(e?.message || e)
  } finally {
    saving.value = false
  }
}
</script>
