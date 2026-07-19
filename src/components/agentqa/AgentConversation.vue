<template>
  <!--
    Chat-style rendering of an agent run trace. Each turn = user bubble
    (right) + agent bubble (left) with tool calls, sources, latency, and the
    evals that judged THAT turn attached to it — verdicts live next to the
    message they judge, not in a distant table.
  -->
  <div class="space-y-5">
    <div v-for="turn in turns" :key="turn.index">
      <!-- Skipped turn: quiet placeholder, not a wall of red -->
      <div v-if="turn.status === 'skipped'" class="flex items-center gap-3">
        <div class="flex-1 border-t border-dashed border-slate-300 dark:border-slate-600"></div>
        <span class="text-xs text-slate-400 dark:text-slate-500 inline-flex items-center gap-1.5">
          <ForwardIcon class="h-3.5 w-3.5" />
          Turn {{ turn.index + 1 }} skipped — an earlier turn failed
        </span>
        <div class="flex-1 border-t border-dashed border-slate-300 dark:border-slate-600"></div>
      </div>

      <template v-else>
        <!-- User message -->
        <div class="flex justify-end mb-2">
          <div class="max-w-[85%] sm:max-w-[70%]">
            <div class="rounded-2xl rounded-br-md bg-purple-600 dark:bg-purple-700 text-white px-4 py-2.5 text-sm whitespace-pre-wrap">{{ turn.input }}</div>
            <p class="mt-1 text-[11px] text-slate-400 text-right">Turn {{ turn.index + 1 }} · User</p>
          </div>
        </div>

        <!-- Agent response -->
        <div class="flex gap-2.5">
          <div
            class="h-7 w-7 shrink-0 rounded-full flex items-center justify-center mt-0.5"
            :class="turn.status === 'failed'
              ? 'bg-red-100 dark:bg-red-900/40'
              : 'bg-slate-200 dark:bg-slate-700'"
          >
            <CpuChipIcon
              class="h-4 w-4"
              :class="turn.status === 'failed' ? 'text-red-500' : 'text-slate-500 dark:text-slate-300'"
            />
          </div>
          <div class="max-w-[85%] sm:max-w-[75%] min-w-0 flex-1">
            <div
              class="rounded-2xl rounded-tl-md px-4 py-2.5 text-sm whitespace-pre-wrap border"
              :class="turn.status === 'failed'
                ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/60 text-slate-800 dark:text-slate-200'
                : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-800 dark:text-slate-200'"
            >
              <template v-if="turn.output">{{ turn.output }}</template>
              <span v-else class="italic text-slate-400">No response</span>
            </div>

            <!-- Partial / no-output execution state -->
            <p
              v-if="turn.output_status === 'partial'"
              class="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
            >
              Partial response — generation never completed; shown for review only
            </p>

            <!-- Transport / adapter error, with the machine-readable code -->
            <div
              v-if="turn.error"
              class="mt-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300"
            >
              <code v-if="turn.error_code" class="mr-1.5 px-1 py-0.5 rounded bg-red-100 dark:bg-red-900/50 text-[10px] font-semibold">{{ turn.error_code }}</code>
              {{ turn.error }}
            </div>

            <!-- Per-turn screenshot (browser transport) -->
            <div v-if="turn.screenshot_b64" class="mt-2">
              <img
                :src="turn.screenshot_b64"
                alt="Page after this turn"
                class="rounded-lg border border-slate-200 dark:border-slate-700 cursor-zoom-in transition-all"
                :class="zoomed[turn.index] ? 'max-w-full' : 'max-w-[240px] max-h-40 object-cover object-top'"
                @click="zoomed[turn.index] = !zoomed[turn.index]"
              />
            </div>

            <!-- Tool calls -->
            <div v-if="turn.tool_calls?.length" class="mt-2 space-y-1.5">
              <ToolCallRow v-for="(call, ci) in turn.tool_calls" :key="ci" :call="call" />
            </div>
            <p
              v-else-if="turn.screenshot_b64 && !turn.tool_calls_reported && !turn.error"
              class="mt-1.5 text-[11px] text-slate-400 inline-flex items-center gap-1"
            >
              <ComputerDesktopIcon class="h-3.5 w-3.5" /> Captured from UI — tool telemetry not observable through a browser
            </p>
            <p
              v-else-if="turn.tool_calls_reported === false && !turn.error"
              class="mt-1.5 text-[11px] text-amber-600 dark:text-amber-400 inline-flex items-center gap-1"
            >
              <EyeSlashIcon class="h-3.5 w-3.5" /> Tool calls not reported by this agent
            </p>

            <!-- Sources -->
            <div v-if="turn.sources?.length" class="mt-2 flex flex-wrap gap-1.5">
              <span
                v-for="src in turn.sources"
                :key="src"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
              >
                <DocumentTextIcon class="h-3 w-3" />{{ src }}
              </span>
            </div>

            <!-- Meta line -->
            <p class="mt-1 text-[11px] text-slate-400 flex items-center gap-2">
              <span>Agent</span>
              <span v-if="turn.latency_ms" class="inline-flex items-center gap-0.5">
                <ClockIcon class="h-3 w-3" />{{ formatDuration(turn.latency_ms) }}
              </span>
              <span v-if="turn.usage?.total_tokens" class="inline-flex items-center gap-0.5">
                <BoltIcon class="h-3 w-3" />{{ turn.usage.total_tokens }} tok
              </span>
            </p>

            <!-- Evals judging this turn -->
            <div v-if="evalsForTurn(turn.index).length" class="mt-2 flex flex-wrap gap-1.5 items-start">
              <EvalChip v-for="(res, ei) in evalsForTurn(turn.index)" :key="ei" :result="res" />
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive } from 'vue'
import {
  BoltIcon,
  ClockIcon,
  ComputerDesktopIcon,
  CpuChipIcon,
  DocumentTextIcon,
  EyeSlashIcon,
  ForwardIcon,
} from '@heroicons/vue/24/outline'
import EvalChip from './EvalChip.vue'
import ToolCallRow from './ToolCallRow.vue'
import { formatDuration } from './display'

const props = defineProps({
  trace: { type: Object, default: null },
  evals: { type: Array, default: () => [] },
})

const turns = computed(() => props.trace?.turns || [])
const zoomed = reactive({})

function evalsForTurn(index) {
  return props.evals.filter((e) => e.turn_index === index)
}
</script>
