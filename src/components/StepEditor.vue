<template>
  <div class="space-y-3">
    <!-- Toolbar -->
    <div class="flex items-center justify-between bg-slate-100 dark:bg-slate-800 rounded-lg px-3 py-2">
      <div class="flex items-center gap-2">
        <span class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Steps Editor</span>
        <span class="text-xs text-slate-400">({{ localSteps.length }} steps)</span>
        <!-- View Mode Toggle -->
        <div class="flex items-center rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden ml-1">
          <button
            @click="viewMode = 'ui'"
            :class="['px-2.5 py-1 text-xs font-medium transition-colors flex items-center gap-1', viewMode === 'ui' ? 'bg-purple-600 text-white' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200']"
            title="UI steps view"
          >
            <Bars3Icon class="h-3 w-3" />
            UI
          </button>
          <button
            @click="switchToCodeMode"
            :class="['px-2.5 py-1 text-xs font-medium transition-colors flex items-center gap-1 border-l border-slate-200 dark:border-slate-700', viewMode === 'code' ? 'bg-purple-600 text-white' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200']"
            title="Inline code editor"
          >
            <CodeBracketIcon class="h-3 w-3" />
            Code
          </button>
        </div>
      </div>
      <div class="flex items-center gap-1.5">
        <button
          v-if="browserType !== 'headless' || isAPITestCase"
          @click="replayNextStep"
          :disabled="replaying || localSteps.length === 0"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:hover:bg-emerald-900/60 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          :title="stepByStepIdx === null ? 'Replay step by step' : `Play step ${stepByStepIdx + 1} of ${localSteps.length}`"
        >
          <PlayIcon class="h-3.5 w-3.5" />
          {{ stepByStepLabel }}
        </button>
        <button
          v-if="stepByStepIdx !== null && (browserType !== 'headless' || isAPITestCase)"
          @click="resetStepByStep"
          class="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md bg-slate-200 text-slate-600 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600 transition-colors"
          title="Reset step-by-step replay"
        >
          <ArrowPathIcon class="h-3.5 w-3.5" />
        </button>
        <button
          @click="openInsertModal(-1)"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-purple-100 text-purple-700 hover:bg-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:hover:bg-purple-900/60 transition-colors"
          title="Add new step"
        >
          <PlusIcon class="h-3.5 w-3.5" />
          Add Step
        </button>
        <!-- Plan 03 Phase 2e — the browser recorder is an enterprise feature.
             The inline OSS button is gated by INLINE_ENTERPRISE_UI; the slot is
             filled by assure-enterprise-mfe (context.scope distinguishes the
             toolbar placement from the failed-step one below). -->
        <button
          v-if="INLINE_ENTERPRISE_UI"
          @click="recording ? stopRecording() : (replaySessionId ? startRecordingOnExistingSession() : openRecordModal())"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors"
          :class="recording
            ? 'bg-red-600 text-white hover:bg-red-700 animate-pulse'
            : 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/40 dark:text-red-300 dark:hover:bg-red-900/60'"
          :title="replaySessionId && !recording ? 'Record from current browser page' : 'Record a step by interacting with the browser'"
        >
          <template v-if="recording">
            <span class="w-2 h-2 bg-white rounded-full"></span>
            Stop Recording
          </template>
          <template v-else>
            <VideoCameraIcon class="h-3.5 w-3.5" />
            Record
          </template>
        </button>
        <ExtensionSlot
          name="assure.test-step.actions"
          :context="{ scope: 'toolbar', testCase: props.testCase, replaySessionId }"
        />
      </div>
    </div>

    <!-- Replay Progress -->
    <div v-if="replaying" class="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg px-4 py-3">
      <div class="flex items-center gap-3">
        <ArrowPathIcon class="h-4 w-4 text-blue-600 animate-spin" />
        <div class="flex-1">
          <p class="text-sm font-medium text-blue-700 dark:text-blue-300">Replaying step {{ replayingStepIdx !== null ? replayingStepIdx + 1 : replayFromStep + 1 }} of {{ localSteps.length }}...</p>
          <div class="mt-1 h-1.5 bg-blue-200 dark:bg-blue-800 rounded-full overflow-hidden">
            <div class="h-full bg-blue-600 rounded-full transition-all" :style="{ width: ((stepByStepIdx || 0) / localSteps.length) * 100 + '%' }"></div>
          </div>
        </div>
        <button @click="cancelStepByStep" class="text-xs text-blue-600 hover:text-blue-800">Cancel</button>
      </div>
    </div>

    <!-- Unsaved Changes Banner -->
    <div v-if="unsavedStepChanges && !replaying" class="bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-800 rounded-lg px-4 py-2">
      <div class="flex items-center gap-3">
        <ExclamationTriangleIcon class="h-4 w-4 text-amber-500 flex-shrink-0" />
        <span class="text-xs font-medium text-amber-700 dark:text-amber-300">Steps have been modified</span>
        <div class="ml-auto flex items-center gap-2">
          <button
            @click="saveAndRetry"
            class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-amber-600 text-white hover:bg-amber-700 transition-colors"
          >
            <CheckIcon class="h-3.5 w-3.5" />
            Save & Retry
          </button>
          <button
            @click="saveChangesOnly"
            class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
          >
            <CheckIcon class="h-3.5 w-3.5" />
            Save
          </button>
        </div>
      </div>
    </div>

    <!-- Auth / Missing Variables Warning Banner -->
    <div v-if="authWarning" class="bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 rounded-lg px-4 py-3">
      <div class="flex items-start gap-3">
        <ShieldExclamationIcon class="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <div class="flex-1 min-w-0">
          <p class="text-sm font-semibold text-amber-700 dark:text-amber-300">
            {{ authWarning.hasAuth ? 'Authentication required for this API test' : 'Missing variables for this API test' }}
          </p>
          <p class="text-xs text-amber-600 dark:text-amber-400 mt-1">
            The following runtime variables must be configured before execution:
          </p>
          <div class="flex flex-wrap gap-1.5 mt-2">
            <span v-for="v in authWarning.missingVars" :key="v" class="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono font-medium rounded-md"
              :class="authWarning.varTypes[v] === 'secret' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'">
              <KeyIcon v-if="authWarning.varTypes[v] === 'secret'" class="h-3 w-3" />
              {{ v }}
            </span>
          </div>
          <p class="text-xs text-amber-500 dark:text-amber-500 mt-2">
            Configure these in the Variables &amp; Environments panel, then retry.
          </p>
        </div>
        <button @click="authWarning = null" class="text-amber-400 hover:text-amber-600 p-1">
          <XMarkIcon class="h-4 w-4" />
        </button>
      </div>
    </div>

    <!-- Step-by-Step Paused Indicator -->
    <div v-if="stepByStepIdx !== null && !replaying && failedStepIdx === null && !unsavedStepChanges" class="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg px-4 py-2">
      <div class="flex items-center gap-3">
        <span class="text-xs font-medium text-emerald-700 dark:text-emerald-300">
          Step {{ stepByStepIdx }} of {{ localSteps.length }} completed — click "Next Step" to continue
        </span>
        <button @click="resetStepByStep" class="ml-auto text-xs text-emerald-600 hover:text-emerald-800">Reset</button>
      </div>
    </div>

    <!-- Variables & Auth Panel -->
    <VariablesPanel
      v-if="isAPITestCase"
      :project-id="projectId || testCase?.project_id || ''"
      :test-case-id="testCase?.id || ''"
    />

    <!-- Step Failed Indicator -->
    <div v-if="failedStepIdx !== null && !replaying" class="bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-800 rounded-lg px-4 py-3">
      <div class="flex items-start gap-3">
        <ExclamationTriangleIcon class="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
        <div class="flex-1 min-w-0">
          <p class="text-sm font-semibold text-red-700 dark:text-red-300">
            Step {{ failedStepIdx + 1 }} failed
          </p>
          <p class="text-xs text-red-600 dark:text-red-400 mt-0.5 break-words">
            {{ failedStepError }}
          </p>
          <!-- Picking mode indicator -->
          <div v-if="pickingElement" class="mt-2 flex items-center gap-2 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-md px-3 py-2">
            <CursorArrowRaysIcon class="h-4 w-4 text-purple-600 animate-pulse" />
            <span class="text-xs font-medium text-purple-700 dark:text-purple-300">Click on the correct element in the browser...</span>
            <button
              @click="cancelPickElement"
              class="ml-auto text-xs text-purple-600 hover:text-purple-800 underline"
            >Cancel</button>
          </div>
          <div v-else class="flex items-center gap-2 mt-2">
            <!-- Plan 03 Phase 2e — the element picker is an enterprise feature.
                 Gated inline button + slot (scope: 'failed-step'). -->
            <button
              v-if="INLINE_ENTERPRISE_UI && replaySessionId"
              @click="startPickElement"
              class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-purple-600 text-white hover:bg-purple-700 transition-colors"
            >
              <CursorArrowRaysIcon class="h-3.5 w-3.5" />
              Pick Element
            </button>
            <ExtensionSlot
              name="assure.test-step.actions"
              :context="{ scope: 'failed-step', stepIdx: failedStepIdx, replaySessionId }"
            />
            <button
              @click="startEditStep(failedStepIdx)"
              class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-red-600 text-white hover:bg-red-700 transition-colors"
            >
              <PencilSquareIcon class="h-3.5 w-3.5" />
              Edit Step
            </button>
            <button
              @click="deleteStep(failedStepIdx); failedStepIdx = null; failedStepError = ''"
              class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/40 dark:text-red-300 transition-colors"
            >
              <TrashIcon class="h-3.5 w-3.5" />
              Delete Step
            </button>
            <button
              @click="retryFailedStep"
              class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-300 transition-colors"
            >
              <ArrowPathIcon class="h-3.5 w-3.5" />
              Retry
            </button>
            <button
              @click="skipFailedStep"
              class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-slate-200 text-slate-600 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300 transition-colors"
            >
              Skip
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Recording Live Panel -->
    <div v-if="recording" class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 space-y-3">
      <div class="flex items-center gap-3">
        <span class="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
        <div class="flex-1">
          <p class="text-sm font-medium text-red-700 dark:text-red-300">Recording — interact with the browser, then click "Stop Recording"</p>
          <p class="text-xs text-red-500 dark:text-red-400 mt-0.5">{{ recordedActions.length }} action{{ recordedActions.length !== 1 ? 's' : '' }} captured</p>
        </div>
      </div>
      <!-- Live captured actions preview -->
      <div v-if="recordedActions.length > 0" class="max-h-40 overflow-y-auto space-y-1">
        <div
          v-for="(act, i) in recordedActions"
          :key="i"
          class="flex items-center gap-2 px-2 py-1 bg-white dark:bg-slate-800 rounded text-xs border border-red-100 dark:border-red-900/40"
        >
          <span :class="[
            'inline-flex items-center px-1.5 py-0.5 rounded font-bold uppercase tracking-wide',
            actionBadgeClass(act.action)
          ]">{{ act.action }}</span>
          <span class="text-slate-700 dark:text-slate-300 truncate">{{ act.description || act.selector }}</span>
        </div>
      </div>
    </div>

    <!-- Steps List -->
    <template v-if="viewMode === 'ui'">
    <div class="space-y-1.5">
      <template v-for="(step, idx) in localSteps" :key="step._key || idx">
      <!-- Phase group header -->
      <div v-if="phaseHeader(idx)" class="flex items-center gap-2 px-1 py-1.5">
        <div class="h-px flex-1 bg-slate-200 dark:bg-slate-700"></div>
        <span class="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">{{ phaseHeader(idx) }}</span>
        <div class="h-px flex-1 bg-slate-200 dark:bg-slate-700"></div>
      </div>
      <!-- Setup info banner — beforeEach context, not an editable step -->
      <div v-if="step.type === 'setup_info'" class="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400 italic">
        <InformationCircleIcon class="h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
        {{ step.description }}
      </div>
      <div
        v-else
        draggable="true"
        @dragstart="onDragStart(idx, $event)"
        @dragover.prevent="onDragOver(idx, $event)"
        @dragenter.prevent="dropTargetIdx = idx"
        @dragleave="onDragLeave(idx, $event)"
        @drop.prevent="onDrop(idx)"
        @dragend="onDragEnd"
        :class="[
          'group relative flex items-start gap-2.5 p-3 rounded-lg border transition-all',
          dragIdx === idx
            ? 'opacity-40 border-dashed border-purple-400'
            : dropTargetIdx === idx && dragIdx !== null && dragIdx !== idx
            ? 'border-purple-500 dark:border-purple-400 ring-2 ring-purple-300 dark:ring-purple-600'
            : editingStep === idx
            ? 'border-purple-300 dark:border-purple-700 bg-purple-50/50 dark:bg-purple-900/20 ring-1 ring-purple-200 dark:ring-purple-800'
            : failedStepIdx === idx
            ? 'border-red-400 dark:border-red-700 bg-red-50/50 dark:bg-red-900/20 ring-1 ring-red-300 dark:ring-red-800'
            : replayingStepIdx === idx
            ? 'border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-900/20'
            : stepByStepIdx !== null && idx < stepByStepIdx
            ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-900/20'
            : stepByStepIdx !== null && idx === stepByStepIdx
            ? 'border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-900/20 ring-1 ring-amber-200 dark:ring-amber-800'
            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
        ]"
      >
        <!-- Drag Handle + Step Number -->
        <div class="flex-shrink-0 flex items-center gap-1 mt-0.5">
          <Bars3Icon class="h-4 w-4 text-slate-300 dark:text-slate-600 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity" />
          <div class="w-7 h-7 rounded-md bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 font-bold text-xs flex items-center justify-center">
            {{ idx + 1 }}
          </div>
        </div>

        <!-- Step Content -->
        <div class="flex-1 min-w-0">
          <!-- View Mode -->
          <template v-if="editingStep !== idx">
            <p class="text-sm font-medium" :class="step.type === 'unresolved_helper' || step.type === 'helper_call' || step.type === 'unresolved_locator' ? 'text-red-600 dark:text-red-400' : step.metadata?.ai_expanded ? 'text-violet-600 dark:text-violet-400' : 'text-slate-900 dark:text-white'">{{ step.description || step.action || 'Step ' + (idx + 1) }}</p>
            <!-- Plan 03 Phase 2e — enterprise step badges (AI-healed, confidence,
                 etc.) are injected here. Empty in OSS. Placed before the
                 metadata-banner v-if/v-else-if chain so it does not break it. -->
            <ExtensionSlot name="assure.test-step.badges" :context="{ step, stepIdx: idx }" />
            <!-- Unresolved locator variable warning banner -->
            <div v-if="step.type === 'unresolved_locator'" class="mt-1 flex items-start gap-1.5 text-[11px] text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded px-2 py-1.5">
              <ExclamationTriangleIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div>
                <p class="font-medium">Unresolved Locator Reference: {{ step.action }}</p>
                <p class="text-red-500 dark:text-red-400/80 mt-0.5">{{ step.metadata?.import_note || 'Locator variable reference could not be resolved. Edit this step to replace it with a concrete action.' }}</p>
              </div>
            </div>
            <!-- Framework-runtime POM step — selector executed by framework runtime, not natively replayed -->
            <div v-else-if="step.metadata?.pom_unresolved" class="mt-1 flex items-start gap-1.5 text-[11px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded px-2 py-1.5">
              <InformationCircleIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div>
                <p class="font-medium">Runs via {{ step.metadata?.runtime_framework || step.metadata?.framework || 'framework' }} runtime</p>
                <p class="text-blue-500 dark:text-blue-400/80 mt-0.5">{{ step.metadata?.import_note || 'Selector is a POM method call executed by the framework runtime.' }}</p>
              </div>
            </div>
            <!-- Unresolved helper warning banner -->
            <div v-else-if="step.type === 'unresolved_helper' || step.type === 'helper_call'" class="mt-1 flex items-start gap-1.5 text-[11px] text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded px-2 py-1.5">
              <ExclamationTriangleIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div>
                <p class="font-medium">{{ idx === 0 ? 'Cannot run this test yet' : 'Helper unresolved: ' + step.action + '()' }}</p>
                <p class="text-red-500 dark:text-red-400/80 mt-0.5">{{ idx === 0 ? 'The first step is an unresolved helper (' + step.action + '). This test cannot execute until this step is replaced with concrete actions or API configuration.' : (step.metadata?.import_note || 'Edit this step to replace it with concrete actions (fill, click, etc.).') }}</p>
              </div>
            </div>
            <!-- AI-expanded step info banner — enterprise feature (gated). -->
            <div v-else-if="INLINE_ENTERPRISE_UI && step.metadata?.ai_expanded" class="mt-1 flex items-start gap-1.5 text-[11px] text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20 border border-violet-200 dark:border-violet-800 rounded px-2 py-1.5">
              <SparklesIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div>
                <p class="font-medium">AI-expanded from {{ step.metadata.ai_source }}</p>
                <p class="text-violet-500 dark:text-violet-400/80 mt-0.5">Confidence: {{ step.metadata.ai_confidence }}% — Review this step to verify correctness.</p>
              </div>
            </div>
            <!-- Agent Bridge: pending suggestion banner — enterprise feature (gated). -->
            <div v-else-if="INLINE_ENTERPRISE_UI && step.metadata?.agent_suggestion_pending" class="mt-1 flex items-start gap-1.5 text-[11px] text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded px-2 py-1.5">
              <SparklesIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div class="flex-1 min-w-0">
                <p class="font-medium">AI suggestion available — review required</p>
                <p class="text-amber-500 dark:text-amber-400/80 mt-0.5">
                  Confidence: {{ Math.round((step.metadata.agent_confidence || 0) * 100) }}%
                  <span v-if="step.metadata.agent_repaired_selector"> · Suggested: <span class="font-mono">{{ step.metadata.agent_repaired_selector }}</span></span>
                  <span v-if="step.metadata.agent_strategy"> · Strategy: {{ step.metadata.agent_strategy }}</span>
                </p>
                <div class="flex gap-2 mt-1.5">
                  <button
                    @click="$emit('accept-agent-suggestion', idx)"
                    class="px-2 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/40 dark:text-green-300 dark:hover:bg-green-900/70 transition-colors"
                  >Accept</button>
                  <button
                    @click="$emit('reject-agent-suggestion', idx)"
                    class="px-2 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/40 dark:text-red-300 dark:hover:bg-red-900/70 transition-colors"
                  >Reject</button>
                </div>
              </div>
            </div>
            <!-- Agent Bridge: auto-healed step banner — Plan 03 Phase 2e: this is
                 an enterprise badge, gated by INLINE_ENTERPRISE_UI. When the
                 flag is off the chain falls through (no healed step matches the
                 remaining branches) and the assure.test-step.badges slot above
                 carries the enterprise rendering instead. -->
            <div v-else-if="INLINE_ENTERPRISE_UI && step.metadata?.agent_healed" class="mt-1 flex items-start gap-1.5 text-[11px] text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded px-2 py-1.5">
              <SparklesIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div>
                <p class="font-medium">AI Healed<span v-if="step.metadata.auto_applied"> — auto-applied</span></p>
                <p class="text-green-500 dark:text-green-400/80 mt-0.5">
                  Confidence: {{ Math.round((step.metadata.agent_confidence || 0) * 100) }}%
                  <span v-if="step.metadata.original_selector"> · <span class="font-mono line-through opacity-60">{{ step.metadata.original_selector }}</span> → <span class="font-mono">{{ step.selector }}</span></span>
                  <span v-if="step.metadata.agent_strategy"> · {{ step.metadata.agent_strategy }}</span>
                </p>
              </div>
            </div>
            <!-- Network route step metadata banner -->
            <div v-else-if="step.type === 'network_route' && step.metadata?.route_url" class="mt-1 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded px-2 py-1.5">
              <div class="flex items-center gap-2 flex-wrap">
                <span v-if="step.metadata.route_alias" class="font-semibold">{{ step.metadata.route_alias }}</span>
                <span v-if="step.metadata.http_method" class="px-1 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-200 text-amber-800 dark:bg-amber-800 dark:text-amber-200">{{ step.metadata.http_method }}</span>
                <span v-if="step.metadata.route_behavior" class="px-1 py-0.5 rounded text-[9px] font-medium bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400">{{ step.metadata.route_behavior.replace(/_/g, ' ') }}</span>
                <span v-if="step.metadata.route_url_resolved === false" class="px-1 py-0.5 rounded text-[9px] font-medium bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400">unresolved</span>
              </div>
              <p class="mt-0.5 font-mono text-[10px] text-amber-600 dark:text-amber-400 truncate" :title="step.metadata.route_url">{{ step.metadata.route_url }}</p>
              <p v-if="step.metadata.route_variable && !step.metadata.route_url_resolved" class="mt-0.5 text-[10px] text-amber-500 dark:text-amber-500">Variable: <span class="font-mono">{{ step.metadata.route_variable }}</span></p>
            </div>
            <!-- js_eval: DOM-context execution of locator.evaluate(inline fn) -->
            <div v-else-if="step.type === 'js_eval'" class="mt-1 flex items-start gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded px-2 py-1.5">
              <CodeBracketIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div>
                <p class="font-medium">JS Evaluation — Executes in browser (DOM context)</p>
                <p class="mt-0.5 font-mono text-emerald-600 dark:text-emerald-400 truncate" :title="step.metadata?.fn_source">{{ step.metadata?.fn_source }}</p>
                <p class="mt-0.5">Element: <span class="font-mono">{{ step.selector }}</span></p>
              </div>
            </div>
            <!-- page_eval: page-context execution of page.evaluate(() => fn) -->
            <div v-else-if="step.type === 'page_eval'" class="mt-1 flex items-start gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded px-2 py-1.5">
              <CodeBracketIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div>
                <p class="font-medium">JS Evaluation — Executes in page context</p>
                <p class="mt-0.5 font-mono text-emerald-600 dark:text-emerald-400 truncate" :title="step.metadata?.fn_source">{{ step.metadata?.fn_source }}</p>
              </div>
            </div>
            <!-- code_exec: self-contained raw Playwright source run via PlaywrightNodeAdapter -->
            <div v-else-if="step.type === 'code_exec'" class="mt-1 flex items-start gap-1.5 text-[11px] text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded px-2 py-1.5">
              <CodeBracketIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div>
                <p class="font-medium">Executed as Code — Self-contained Playwright step</p>
                <p class="mt-0.5 font-mono text-teal-600 dark:text-teal-400 truncate" :title="step.metadata?.raw_source">{{ step.metadata?.raw_source }}</p>
              </div>
            </div>
            <!-- repo_runtime_required: runs via framework CLI from original repo -->
            <div v-else-if="step.type === 'framework_runtime_required' && step.metadata?.capability === 'repo_runtime_required'" class="mt-1 flex items-start gap-1.5 text-[11px] text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded px-2 py-1.5">
              <CodeBracketIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div>
                <p class="font-medium">Runs via {{ step.metadata?.runtime_framework || step.metadata?.framework || 'framework' }} runtime</p>
                <p class="mt-0.5">{{ step.metadata?.helper_label || step.target || step.action }} — native translation not available. This test runs through <span class="font-mono">{{ step.metadata?.fallback_cmd || (step.metadata?.runtime_framework || 'framework') + ' test runner' }}</span> from the original repo.</p>
                <p v-if="step.metadata?.raw_source" class="mt-0.5 font-mono text-indigo-600 dark:text-indigo-400 truncate" :title="step.metadata.raw_source">{{ step.metadata.raw_source }}</p>
              </div>
            </div>
            <!-- framework_runtime_required: needs Assure's framework compatibility runtime -->
            <div v-else-if="step.type === 'framework_runtime_required'" class="mt-1 flex items-start gap-1.5 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded px-2 py-1.5">
              <ExclamationTriangleIcon class="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <div>
                <p class="font-medium">{{ `Requires Assure's ${step.metadata?.runtime_framework || step.metadata?.framework || 'framework'} Compatibility Runtime` }}</p>
                <p class="mt-0.5">{{
                  step.metadata?.capability === 'selenium_unresolved_assert' ? 'Assertion target could not be resolved — will run via Selenium runtime.' :
                  step.metadata?.capability === 'selenium_explicit_wait'    ? 'Explicit wait (WebDriverWait) — handled by Selenium runtime.' :
                  step.metadata?.capability === 'selenium_execute_script'   ? 'JavaScript execution via driver.executeScript() — handled by Selenium runtime.' :
                  step.metadata?.capability === 'selenium_fluent_wait'      ? 'Fluent wait — handled by Selenium runtime.' :
                  step.metadata?.capability === 'selenium_switch_context'   ? 'Context switch (frame/window/alert) — handled by Selenium runtime.' :
                  step.metadata?.capability === 'selenium_composite_action' ? 'Composite mouse/keyboard action (Actions API) — handled by Selenium runtime.' :
                  step.metadata?.capability === 'multi_context' ? 'Creates a separate browser context (e.g. a second logged-in user). Requires the Playwright runtime adapter.' :
                  step.metadata?.capability === 'browser_context_control' ? 'Controls browser-level context lifecycle. Requires the Playwright runtime adapter.' :
                  step.metadata?.capability === 'evaluate_complex' ? 'locator.evaluate() with complex function or XPath-resolved selector. Requires the Playwright runtime adapter.' :
                  'Requires the framework runtime adapter.'
                }}</p>
                <p v-if="step.metadata?.raw_source" class="mt-0.5 font-mono text-amber-600 dark:text-amber-400 truncate" :title="step.metadata.raw_source">{{ step.metadata.raw_source }}</p>
              </div>
            </div>
            <div v-else class="flex flex-wrap items-center gap-2 mt-1">
              <span :class="[
                'inline-flex items-center px-1.5 py-0.5 rounded text-xs font-bold uppercase tracking-wide',
                actionBadgeClass(step.action || step.type)
              ]">{{ step.action || step.type || '—' }}</span>
              <span v-if="step.url" class="inline-flex items-center gap-1 text-xs text-blue-500 font-mono truncate max-w-[280px] cursor-pointer hover:text-blue-600" :title="step.url" @click="startEditStep(idx)">
                <LinkIcon class="h-3 w-3 flex-shrink-0" />
                {{ step.url }}
              </span>
              <!-- Never show POM method calls or unresolved locator selectors in the main row —
                   these are import artifacts, not real DOM selectors. They appear in the debug
                   provenance section below instead. -->
              <span v-if="step.selector && step.type !== 'unresolved_locator' && !step.metadata?.pom_unresolved" class="inline-flex items-center gap-1 text-xs text-slate-500 font-mono truncate max-w-[280px] cursor-pointer hover:text-purple-600" :title="step.selector" @click="startEditStep(idx)">
                <CursorArrowRaysIcon class="h-3 w-3 flex-shrink-0" />
                {{ step.selector }}
              </span>
              <span v-if="step.value" class="text-xs text-slate-400 truncate max-w-[200px]" :title="step.value">
                = "{{ step.value }}"
              </span>
            </div>
            <!-- Assertion metadata: expandable matcher expression -->
            <div v-if="step.metadata?.matcher_expression" class="mt-1">
              <button
                @click="step._showMatcher = !step._showMatcher"
                class="inline-flex items-center gap-1 text-[10px] text-orange-500 hover:text-orange-600 dark:text-orange-400 dark:hover:text-orange-300 font-medium transition-colors"
              >
                <ChevronRightIcon class="h-3 w-3 transition-transform" :class="{ 'rotate-90': step._showMatcher }" />
                Playwright expression
              </button>
              <p v-if="step._showMatcher" class="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded px-2 py-1 break-all">
                {{ step.metadata.matcher_expression }}
              </p>
            </div>
            <!-- Step Provenance — inline source line (always visible) -->
            <div v-if="step.metadata?.source_file || step.metadata?.class_name" class="mt-1 flex items-center gap-2 flex-wrap">
              <span class="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                <template v-if="step.metadata.class_name && step.metadata.method_name">
                  {{ step.metadata.source_file }} → {{ step.metadata.class_name }}.{{ step.metadata.method_name }}()
                </template>
                <template v-else>
                  {{ step.metadata.source_file }}
                </template>
              </span>
              <span v-if="step.metadata?.confidence" class="px-1 rounded text-[9px] font-medium"
                :class="step.metadata.confidence >= 80 ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : step.metadata.confidence >= 50 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'"
              >{{ step.metadata.confidence }}%</span>
              <!-- Expandable detail -->
              <button
                v-if="step.metadata?.extraction_path || step.metadata?.confidence_reason || step.metadata?.pom_original_selector"
                @click="step._showProvenance = !step._showProvenance"
                class="text-[9px] text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors"
              >
                <ChevronRightIcon class="h-2.5 w-2.5 inline transition-transform" :class="{ 'rotate-90': step._showProvenance }" />
                details
              </button>
            </div>
            <div v-if="step._showProvenance && step.metadata" class="mt-1 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 space-y-0.5">
              <p v-if="step.metadata.extraction_path"><span class="font-medium text-slate-600 dark:text-slate-300">Path:</span> {{ step.metadata.extraction_path }}</p>
              <p v-if="step.metadata.stage"><span class="font-medium text-slate-600 dark:text-slate-300">Stage:</span> {{ step.metadata.stage }}</p>
              <p v-if="step.metadata.confidence_reason"><span class="font-medium text-slate-600 dark:text-slate-300">Confidence:</span> {{ step.metadata.confidence }}% — {{ step.metadata.confidence_reason }}</p>
              <p v-if="step.metadata.route_url"><span class="font-medium text-slate-600 dark:text-slate-300">Route URL:</span> {{ step.metadata.route_url }}</p>
              <p v-if="step.metadata.route_alias"><span class="font-medium text-slate-600 dark:text-slate-300">Route alias:</span> {{ step.metadata.route_alias }}</p>
              <p v-if="step.metadata.route_behavior"><span class="font-medium text-slate-600 dark:text-slate-300">Behavior:</span> {{ step.metadata.route_behavior }}</p>
              <p v-if="step.metadata.execution_order"><span class="font-medium text-slate-600 dark:text-slate-300">Execution order:</span> {{ step.metadata.execution_order }}</p>
              <p v-if="step.metadata.pom_original_selector"><span class="font-medium text-slate-600 dark:text-slate-300">Original POM selector:</span> <span class="font-mono">{{ step.metadata.pom_original_selector }}</span></p>
              <p v-if="step.metadata.import_note && (step.metadata.pom_unresolved || step.metadata.unresolved)"><span class="font-medium text-slate-600 dark:text-slate-300">Import note:</span> {{ step.metadata.import_note }}</p>
            </div>
          </template>

          <!-- Edit Mode -->
          <template v-else>
            <div class="space-y-2">
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block text-xs font-medium text-slate-500 mb-1">Action</label>
                  <select v-model="editForm.action" class="w-full text-sm border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                    <option value="click">click</option>
                    <option value="type">type</option>
                    <option value="navigate">navigate</option>
                    <option value="scroll">scroll</option>
                    <option value="wait">wait</option>
                    <option value="select">select</option>
                    <option value="assert">assert</option>
                    <option value="press_key">press_key</option>
                    <option value="hover">hover</option>
                    <option value="screenshot">screenshot</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-500 mb-1">Value</label>
                  <input v-model="editForm.value" type="text" placeholder="Value (text, wait ms...)" class="w-full text-sm border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
                </div>
              </div>
              <div v-if="editForm.action === 'navigate'">
                <label class="block text-xs font-medium text-slate-500 mb-1">URL</label>
                <input v-model="editForm.url" type="text" placeholder="https://example.com or /path" class="w-full text-sm font-mono border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-500 mb-1">Selector</label>
                <input v-model="editForm.selector" type="text" placeholder="CSS selector or XPath" class="w-full text-sm font-mono border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-500 mb-1">Description</label>
                <input v-model="editForm.description" type="text" placeholder="Human-readable description" class="w-full text-sm border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
              </div>
              <div class="flex items-center gap-2 pt-1">
                <button @click="saveEditStep" class="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-purple-600 text-white hover:bg-purple-700 transition-colors">
                  <CheckIcon class="h-3.5 w-3.5" />
                  Save
                </button>
                <button @click="cancelEdit" class="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          </template>
        </div>

        <!-- Action Buttons (visible on hover, or always when replay results exist) -->
        <div v-if="editingStep !== idx" :class="['flex-shrink-0 flex items-center gap-0.5 transition-opacity', stepReplayResults[idx] ? 'opacity-100' : 'opacity-0 group-hover:opacity-100']">
          <button v-if="stepReplayResults[idx]" @click="expandedReplayStep = expandedReplayStep === idx ? null : idx" class="p-1.5 rounded-md hover:bg-teal-100 dark:hover:bg-teal-900/40 text-teal-500 hover:text-teal-700 transition-colors" :title="expandedReplayStep === idx ? 'Hide response' : 'Show response'">
            <EyeIcon class="h-3.5 w-3.5" />
          </button>
          <button @click="startEditStep(idx)" class="p-1.5 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/40 text-slate-400 hover:text-blue-600 transition-colors" title="Edit step">
            <PencilSquareIcon class="h-3.5 w-3.5" />
          </button>
          <button @click="deleteStep(idx)" class="p-1.5 rounded-md hover:bg-red-100 dark:hover:bg-red-900/40 text-slate-400 hover:text-red-600 transition-colors" title="Delete step">
            <TrashIcon class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <!-- API Replay Response Panel -->
      <div v-if="expandedReplayStep === idx && stepReplayResults[idx]" class="ml-10 mt-1 mb-1 border border-teal-200 dark:border-teal-800 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-800/60 p-3 space-y-2">
        <!-- API Error Banner -->
        <div v-if="stepReplayResults[idx].api_error_message" class="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-md px-3 py-2">
          <p class="text-xs font-medium text-amber-700 dark:text-amber-300">{{ stepReplayResults[idx].api_error_message }}</p>
        </div>
        <!-- Assertion Error Banner -->
        <div v-if="stepReplayResults[idx].error && stepReplayResults[idx].error_type === 'assertion_error'" class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-md px-3 py-2">
          <p class="text-xs font-medium text-red-700 dark:text-red-300">{{ stepReplayResults[idx].error }}</p>
        </div>
        <div v-if="stepReplayResults[idx].request" class="space-y-1">
          <p class="text-[10px] font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider">Request</p>
          <div class="flex items-center gap-2">
            <span class="inline-flex px-1.5 py-0.5 rounded text-xs font-bold uppercase bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">{{ stepReplayResults[idx].request.method }}</span>
            <span class="text-xs font-mono text-slate-700 dark:text-slate-300 break-all">{{ stepReplayResults[idx].request.url }}</span>
          </div>
          <div v-if="stepReplayResults[idx].request.headers && Object.keys(stepReplayResults[idx].request.headers).length > 0" class="mt-1">
            <p class="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">Headers</p>
            <div class="text-xs font-mono text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-700 max-h-24 overflow-y-auto">
              <div v-for="(val, key) in stepReplayResults[idx].request.headers" :key="key" class="flex gap-2">
                <span class="text-slate-500 dark:text-slate-500">{{ key }}:</span>
                <span class="break-all">{{ val }}</span>
              </div>
            </div>
          </div>
          <pre v-if="stepReplayResults[idx].request.body" class="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-700 overflow-x-auto font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">{{ formatJsonBody(stepReplayResults[idx].request.body) }}</pre>
        </div>
        <div v-if="stepReplayResults[idx].response" class="space-y-1">
          <p class="text-[10px] font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider">Response</p>
          <div class="flex items-center gap-3">
            <span :class="[
              'inline-flex px-1.5 py-0.5 rounded text-xs font-bold',
              stepReplayResults[idx].response.status_code >= 200 && stepReplayResults[idx].response.status_code < 300 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' :
              stepReplayResults[idx].response.status_code >= 400 ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' :
              'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
            ]">{{ stepReplayResults[idx].response.status_code }}</span>
            <span v-if="stepReplayResults[idx].response.response_time_ms != null" class="text-xs text-slate-500">{{ stepReplayResults[idx].response.response_time_ms }}ms</span>
          </div>
          <pre v-if="stepReplayResults[idx].response.body" class="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-700 overflow-x-auto font-mono whitespace-pre-wrap max-h-48 overflow-y-auto">{{ formatJsonBody(stepReplayResults[idx].response.body) }}</pre>
        </div>
      </div>
      </template>
    </div>

    <!-- Empty State -->
    <div v-if="localSteps.length === 0" class="text-center py-8 text-sm text-slate-500">
      <p>No steps yet. Click "Add Step" or "Record" to get started.</p>
    </div>
    </template>

    <!-- Code Editor Mode -->
    <div v-if="viewMode === 'code'" class="space-y-2">
      <textarea
        v-model="codeContent"
        spellcheck="false"
        class="w-full h-96 font-mono text-xs text-slate-200 bg-slate-900 dark:bg-slate-950 border border-slate-700 dark:border-slate-600 rounded-lg p-4 resize-y focus:outline-none focus:ring-2 focus:ring-purple-500 leading-relaxed"
        placeholder="[]"
      ></textarea>
      <div v-if="codeError" class="flex items-center gap-2 px-3 py-2 bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-700 rounded-lg">
        <ExclamationTriangleIcon class="h-4 w-4 text-red-500 flex-shrink-0" />
        <p class="text-xs text-red-700 dark:text-red-300 font-mono">{{ codeError }}</p>
      </div>
      <div class="flex items-center gap-3">
        <button
          @click="applyCodeChanges"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-purple-600 text-white hover:bg-purple-700 transition-colors"
        >
          <CheckIcon class="h-3.5 w-3.5" />
          Apply Changes
        </button>
        <button
          @click="viewMode = 'ui'"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600 transition-colors"
        >
          Discard
        </button>
        <span class="text-xs text-slate-400">Edit the JSON directly, then click "Apply Changes".</span>
      </div>
    </div>

    <!-- Insert Step Modal -->
    <TransitionRoot appear :show="showInsertModal" as="template">
      <Dialog as="div" class="relative z-50" @close="showInsertModal = false">
        <TransitionChild
          enter="ease-out duration-200" enter-from="opacity-0" enter-to="opacity-100"
          leave="ease-in duration-150" leave-from="opacity-100" leave-to="opacity-0"
        >
          <div class="fixed inset-0 bg-black/30 backdrop-blur-sm" />
        </TransitionChild>
        <div class="fixed inset-0 flex items-center justify-center p-4">
          <TransitionChild
            enter="ease-out duration-200" enter-from="opacity-0 scale-95" enter-to="opacity-100 scale-100"
            leave="ease-in duration-150" leave-from="opacity-100 scale-100" leave-to="opacity-0 scale-95"
          >
            <DialogPanel class="w-full max-w-md bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700">
              <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-700">
                <DialogTitle class="text-base font-semibold text-slate-900 dark:text-white">
                  Insert Step
                </DialogTitle>
              </div>
              <div class="px-5 py-4 space-y-3">
                <!-- Position selector (only when steps exist) -->
                <div v-if="localSteps.length > 0" class="space-y-2">
                  <label class="block text-xs font-medium text-slate-500 mb-1">Position</label>
                  <div class="flex flex-wrap items-center gap-3">
                    <label class="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" v-model="insertPosition" value="beginning" class="text-purple-600 focus:ring-purple-500" />
                      <span class="text-sm text-slate-700 dark:text-slate-300">Beginning</span>
                    </label>
                    <label class="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" v-model="insertPosition" value="before" class="text-purple-600 focus:ring-purple-500" />
                      <span class="text-sm text-slate-700 dark:text-slate-300">Before step</span>
                    </label>
                    <label class="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" v-model="insertPosition" value="after" class="text-purple-600 focus:ring-purple-500" />
                      <span class="text-sm text-slate-700 dark:text-slate-300">After step</span>
                    </label>
                    <label class="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" v-model="insertPosition" value="end" class="text-purple-600 focus:ring-purple-500" />
                      <span class="text-sm text-slate-700 dark:text-slate-300">End</span>
                    </label>
                  </div>
                  <div v-if="insertPosition === 'before' || insertPosition === 'after'">
                    <label class="block text-xs font-medium text-slate-500 mb-1">Step</label>
                    <select
                      v-model="insertStepIdx"
                      class="w-full text-sm border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    >
                      <option v-for="(step, idx) in localSteps" :key="idx" :value="idx">
                        Step {{ idx + 1 }}: {{ step.description || step.action || 'Untitled' }}
                      </option>
                    </select>
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-medium text-slate-500 mb-1">Action *</label>
                    <select v-model="insertForm.action" class="w-full text-sm border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500">
                      <option value="click">click</option>
                      <option value="type">type</option>
                      <option value="navigate">navigate</option>
                      <option value="scroll">scroll</option>
                      <option value="wait">wait</option>
                      <option value="select">select</option>
                      <option value="assert">assert</option>
                      <option value="press_key">press_key</option>
                      <option value="hover">hover</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-slate-500 mb-1">Value</label>
                    <input v-model="insertForm.value" type="text" placeholder="URL, text, ms..." class="w-full text-sm border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500" />
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-500 mb-1">Selector</label>
                  <input v-model="insertForm.selector" type="text" placeholder="CSS selector or XPath" class="w-full text-sm font-mono border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500" />
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-500 mb-1">Description *</label>
                  <input v-model="insertForm.description" type="text" placeholder="e.g. Click the login button" class="w-full text-sm border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500" />
                </div>
              </div>
              <div class="px-5 py-3 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-2">
                <button @click="showInsertModal = false" class="px-3 py-1.5 text-sm font-medium rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600 transition-colors">
                  Cancel
                </button>
                <button @click="confirmInsert" :disabled="!insertForm.action || !insertForm.description" class="px-3 py-1.5 text-sm font-medium rounded-md bg-purple-600 text-white hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  Insert Step
                </button>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </TransitionRoot>

    <!-- Record URL Modal -->
    <TransitionRoot appear :show="showRecordModal" as="template">
      <Dialog as="div" class="relative z-50" @close="showRecordModal = false">
        <TransitionChild
          enter="ease-out duration-200" enter-from="opacity-0" enter-to="opacity-100"
          leave="ease-in duration-150" leave-from="opacity-100" leave-to="opacity-0"
        >
          <div class="fixed inset-0 bg-black/30 backdrop-blur-sm" />
        </TransitionChild>
        <div class="fixed inset-0 flex items-center justify-center p-4">
          <TransitionChild
            enter="ease-out duration-200" enter-from="opacity-0 scale-95" enter-to="opacity-100 scale-100"
            leave="ease-in duration-150" leave-from="opacity-100 scale-100" leave-to="opacity-0 scale-95"
          >
            <DialogPanel class="w-full max-w-md bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700">
              <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-700">
                <DialogTitle class="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <VideoCameraIcon class="h-5 w-5 text-red-500" />
                  Record Browser Actions
                </DialogTitle>
              </div>
              <div class="px-5 py-4 space-y-3">
                <p class="text-sm text-slate-600 dark:text-slate-400">A Chrome browser will open. Perform your actions and captured clicks, typing, and navigation will appear as test steps.</p>
                <div>
                  <label class="block text-xs font-medium text-slate-500 mb-1">Starting URL *</label>
                  <input
                    v-model="recordUrl"
                    type="url"
                    placeholder="https://example.com"
                    class="w-full text-sm border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    @keyup.enter="startRecording"
                  />
                </div>
                <!-- Insert position: only shown when existing steps are present -->
                <div v-if="localSteps.length > 0" class="space-y-2">
                  <label class="block text-xs font-medium text-slate-500 mb-1">Insert recorded steps</label>
                  <div class="flex items-center gap-3">
                    <label class="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" v-model="recordInsertPosition" value="before" class="text-red-600 focus:ring-red-500" />
                      <span class="text-sm text-slate-700 dark:text-slate-300">Before step</span>
                    </label>
                    <label class="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" v-model="recordInsertPosition" value="after" class="text-red-600 focus:ring-red-500" />
                      <span class="text-sm text-slate-700 dark:text-slate-300">After step</span>
                    </label>
                    <label class="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" v-model="recordInsertPosition" value="end" class="text-red-600 focus:ring-red-500" />
                      <span class="text-sm text-slate-700 dark:text-slate-300">At end</span>
                    </label>
                  </div>
                  <div v-if="recordInsertPosition === 'before' || recordInsertPosition === 'after'">
                    <label class="block text-xs font-medium text-slate-500 mb-1">Step</label>
                    <select
                      v-model="recordInsertStepIdx"
                      class="w-full text-sm border border-slate-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    >
                      <option v-for="(step, idx) in localSteps" :key="idx" :value="idx">
                        Step {{ idx + 1 }}: {{ step.description || step.action || 'Untitled' }}
                      </option>
                    </select>
                  </div>
                </div>
              </div>
              <div class="px-5 py-3 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-2">
                <button @click="showRecordModal = false" class="px-3 py-1.5 text-sm font-medium rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600 transition-colors">
                  Cancel
                </button>
                <button @click="startRecording" :disabled="!recordUrl" class="px-3 py-1.5 text-sm font-medium rounded-md bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5">
                  <VideoCameraIcon class="h-4 w-4" />
                  Start Recording
                </button>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </TransitionRoot>

    <!-- Save indicator -->
    <div v-if="saving" class="flex items-center gap-2 text-xs text-slate-500">
      <ArrowPathIcon class="h-3.5 w-3.5 animate-spin" />
      Saving changes...
    </div>
    <div v-if="saveError" class="text-xs text-red-600">{{ saveError }}</div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import {
  PlayIcon,
  PlusIcon,
  PlusCircleIcon,
  PencilSquareIcon,
  TrashIcon,
  CheckIcon,
  ArrowPathIcon,
  CursorArrowRaysIcon,
  LinkIcon,
  VideoCameraIcon,
  ExclamationTriangleIcon,
  CodeBracketIcon,
  Bars3Icon,
  EyeIcon,
  ShieldExclamationIcon,
  KeyIcon,
  XMarkIcon,
  ChevronRightIcon,
  SparklesIcon,
  InformationCircleIcon,
} from '@heroicons/vue/24/outline'
import { assureApi } from '@/services/assureApi'
import VariablesPanel from '@/components/VariablesPanel.vue'
// Plan 03 Phase 2e — extension seam for enterprise overlays.
import { ExtensionSlot } from '@plate/shell-sdk'
import { INLINE_ENTERPRISE_UI } from '@/config/featureFlags'

const props = defineProps({
  testCase: { type: Object, required: true },
  steps: { type: Array, required: true },
  browserType: { type: String, default: 'local' },
  projectId: { type: String, default: '' },
})

const emit = defineEmits(['steps-updated', 'accept-agent-suggestion', 'reject-agent-suggestion'])

// Check if the test case is an API test (steps have api_* actions or test_type is 'api')
const isAPITestCase = computed(() => {
  if (props.testCase?.test_type === 'api') return true
  return localSteps.value.some(s => s.action?.startsWith('api_'))
})

// Drag-and-drop state
const dragIdx = ref(null)
const dropTargetIdx = ref(null)

// Local copy of steps for editing
let keyCounter = 0
const localSteps = ref(props.steps.map(s => ({ ...s, _key: ++keyCounter })))

watch(() => props.steps, (newSteps) => {
  localSteps.value = newSteps.map(s => ({ ...s, _key: ++keyCounter }))
})

// Code editor mode
const viewMode = ref('ui') // 'ui' | 'code'
const codeContent = ref('')
const codeError = ref('')

function switchToCodeMode() {
  const steps = localSteps.value.map(({ _key, ...rest }) => rest)
  codeContent.value = JSON.stringify(steps, null, 2)
  codeError.value = ''
  viewMode.value = 'code'
}

function applyCodeChanges() {
  codeError.value = ''
  try {
    const parsed = JSON.parse(codeContent.value)
    if (!Array.isArray(parsed)) {
      codeError.value = 'Steps must be a JSON array.'
      return
    }
    localSteps.value = parsed.map(s => ({ ...s, _key: ++keyCounter }))
    unsavedStepChanges.value = true
    viewMode.value = 'ui'
  } catch (e) {
    codeError.value = `Invalid JSON: ${e.message}`
  }
}


// Cleanup poll timer on unmount
onUnmounted(() => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  if (pickPollTimer) {
    clearInterval(pickPollTimer)
    pickPollTimer = null
  }
})

// Edit state
const editingStep = ref(null)
const editForm = ref({ action: '', selector: '', value: '', url: '', description: '' })
const saving = ref(false)
const saveError = ref('')

// Insert state
const showInsertModal = ref(false)
const insertAfterIdx = ref(-1)
const insertPosition = ref('end') // 'beginning' | 'before' | 'after' | 'end'
const insertStepIdx = ref(0)
const insertForm = ref({ action: 'click', selector: '', value: '', description: '' })

// Replay state
const replaying = ref(false)
const replayFromStep = ref(0)
const replayToStep = ref(0)
const replayProgress = ref(0)
const replayingStepIdx = ref(null)

// Step-by-step replay state
const stepByStepIdx = ref(null) // null = not started, 0..n-1 = next step index to play
const replaySessionId = ref(null) // browser session ID for step-by-step reuse
const failedStepIdx = ref(null)   // index of the step that failed during replay
const failedStepError = ref('')   // error message for the failed step
const stepReplayResults = ref({}) // map of step index → replay result (request/response)
const expandedReplayStep = ref(null) // index of step showing expanded API details
const authWarning = ref(null) // { missingVars: [...], hasAuth: bool, varTypes: {name: type} }
const pickingElement = ref(false) // true when element picker is active
const unsavedStepChanges = ref(false) // true when a step was modified (pick/edit) but not saved yet
let pickPollTimer = null

const stepByStepLabel = computed(() => {
  if (stepByStepIdx.value === null) return 'Replay Step by Step'
  if (stepByStepIdx.value >= localSteps.value.length) return 'All Steps Done'
  return `Next Step (${stepByStepIdx.value + 1}/${localSteps.value.length})`
})

// Record state
const recording = ref(false)
const recordingSessionId = ref(null)
const recordedActions = ref([])
const recordUrl = ref('')
const showRecordModal = ref(false)
const recordInsertPosition = ref('end') // 'end' | 'before' | 'after'
const recordInsertStepIdx = ref(0)
const recordingOnExistingSession = ref(false) // true when recording on a replay session
let pollTimer = null

// Persist steps to backend
async function persistSteps() {
  saving.value = true
  saveError.value = ''
  try {
    // Strip internal _key before sending
    const stepsPayload = localSteps.value.map(({ _key, ...rest }) => rest)
    await assureApi.updateTestCaseSteps(props.testCase.id, stepsPayload)
    emit('steps-updated', stepsPayload)
  } catch (err) {
    saveError.value = 'Failed to save: ' + err.message
  } finally {
    saving.value = false
  }
}

// ===== Edit Step =====
function startEditStep(idx) {
  const step = localSteps.value[idx]
  editForm.value = {
    action: step.action || step.type || 'click',
    selector: step.selector || '',
    value: step.value || '',
    url: step.url || '',
    description: step.description || '',
  }
  editingStep.value = idx
}

function cancelEdit() {
  editingStep.value = null
}

function saveEditStep() {
  const idx = editingStep.value
  if (idx == null) return
  const step = localSteps.value[idx]
  step.action = editForm.value.action
  step.type = editForm.value.action
  step.selector = editForm.value.selector
  step.value = editForm.value.value
  step.url = editForm.value.url
  step.description = editForm.value.description
  editingStep.value = null
  // During step-by-step replay, mark as unsaved for explicit save
  if (stepByStepIdx.value !== null || failedStepIdx.value !== null) {
    unsavedStepChanges.value = true
  } else {
    persistSteps()
  }
}

async function saveChangesOnly() {
  await persistSteps()
  unsavedStepChanges.value = false
}

async function saveAndRetry() {
  await persistSteps()
  unsavedStepChanges.value = false
  if (failedStepIdx.value !== null) {
    retryFailedStep()
  }
}

// ===== Delete Step =====
function deleteStep(idx) {
  localSteps.value.splice(idx, 1)
  persistSteps()
}

// ===== Drag and Drop =====
function onDragStart(idx, e) {
  dragIdx.value = idx
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('text/plain', String(idx))
}

function onDragOver(idx, e) {
  if (dragIdx.value === null || dragIdx.value === idx) return
  e.dataTransfer.dropEffect = 'move'
  dropTargetIdx.value = idx
}

function onDragLeave(idx, e) {
  // Only clear if we're actually leaving the element (not entering a child)
  if (!e.currentTarget.contains(e.relatedTarget)) {
    if (dropTargetIdx.value === idx) dropTargetIdx.value = null
  }
}

function onDrop(targetIdx) {
  const fromIdx = dragIdx.value
  if (fromIdx === null || fromIdx === targetIdx) {
    dragIdx.value = null
    dropTargetIdx.value = null
    return
  }
  // Move the step
  const [moved] = localSteps.value.splice(fromIdx, 1)
  localSteps.value.splice(targetIdx, 0, moved)
  // Re-number steps
  let n = 0; localSteps.value.forEach(s => { if (s.type !== 'setup_info') s.step_number = ++n })
  dragIdx.value = null
  dropTargetIdx.value = null
  persistSteps()
}

function onDragEnd() {
  dragIdx.value = null
  dropTargetIdx.value = null
}

// ===== Insert Step =====
function openInsertModal(afterIdx) {
  insertAfterIdx.value = afterIdx
  insertForm.value = { action: 'click', selector: '', value: '', description: '' }
  insertPosition.value = localSteps.value.length === 0 ? 'end' : 'end'
  insertStepIdx.value = localSteps.value.length > 0 ? localSteps.value.length - 1 : 0
  showInsertModal.value = true
}

function confirmInsert() {
  const newStep = {
    action: insertForm.value.action,
    type: insertForm.value.action,
    selector: insertForm.value.selector,
    value: insertForm.value.value,
    description: insertForm.value.description,
    step_number: 0,
    _key: ++keyCounter,
  }

  let idx
  if (insertPosition.value === 'beginning') {
    idx = 0
  } else if (insertPosition.value === 'before') {
    idx = insertStepIdx.value
  } else if (insertPosition.value === 'after') {
    idx = insertStepIdx.value + 1
  } else {
    idx = localSteps.value.length
  }
  localSteps.value.splice(idx, 0, newStep)

  // Re-number steps
  let n = 0; localSteps.value.forEach(s => { if (s.type !== 'setup_info') s.step_number = ++n })
  showInsertModal.value = false
  persistSteps()
}

// ===== Replay =====
async function replaySingleStep(idx) {
  replayFromStep.value = idx
  replayToStep.value = idx
  replaying.value = true
  replayProgress.value = 0
  replayingStepIdx.value = idx
  authWarning.value = null
  try {
    const result = await assureApi.replayTestSteps(props.testCase.id, idx, idx, props.browserType)
    // Handle blocked status (missing variables)
    if (result?.status === 'blocked' && result?.validation) {
      showAuthWarning(result.validation)
      return
    }
    // Capture step result data (request/response) for API steps
    const stepData = result?.steps?.[0]
    if (stepData && (stepData.request || stepData.response)) {
      stepReplayResults.value = { ...stepReplayResults.value, [idx]: stepData }
      expandedReplayStep.value = idx
    }
    replayProgress.value = 100
  } catch (err) {
    saveError.value = 'Replay failed: ' + err.message
  } finally {
    setTimeout(() => {
      replaying.value = false
      replayingStepIdx.value = null
    }, 500)
  }
}

async function replayNextStep() {
  const total = localSteps.value.length
  if (total === 0) return

  // Determine which step to play
  const idx = stepByStepIdx.value === null ? 0 : stepByStepIdx.value
  if (idx >= total) {
    // All steps done, close session and reset
    await cleanupReplaySession()
    stepByStepIdx.value = null
    return
  }

  const isLastStep = idx === total - 1
  replayFromStep.value = idx
  replayToStep.value = idx
  replaying.value = true
  replayProgress.value = 0
  replayingStepIdx.value = idx
  // Clear previous failure state
  failedStepIdx.value = null
  failedStepError.value = ''
  authWarning.value = null
  try {
    const result = await assureApi.replayTestSteps(
      props.testCase.id, idx, idx, props.browserType,
      {
        sessionId: replaySessionId.value || undefined,
        keepSession: !isLastStep,  // keep session alive unless it's the last step
      }
    )
    // Handle blocked status (missing variables)
    if (result?.status === 'blocked' && result?.validation) {
      showAuthWarning(result.validation)
      return
    }
    // Store session ID for reuse in subsequent steps
    if (result?.session_id) {
      replaySessionId.value = result.session_id
    }
    // Capture step result data (request/response) for API steps
    const stepData = result?.steps?.[0]
    if (stepData && (stepData.request || stepData.response)) {
      stepReplayResults.value = { ...stepReplayResults.value, [idx]: stepData }
      // Auto-expand to show the response
      expandedReplayStep.value = idx
    }
    // Check if the step actually failed
    if (result?.status === 'failed' || result?.failed_steps > 0) {
      const stepError = result?.steps?.[0]?.error || 'Step execution failed'
      failedStepIdx.value = idx
      failedStepError.value = stepError
      // Don't advance — stay on the failed step so user can fix it
    } else {
      replayProgress.value = 100
      // Advance to next step
      stepByStepIdx.value = idx + 1
      // If last step, clear session reference
      if (isLastStep) {
        replaySessionId.value = null
      }
    }
  } catch (err) {
    failedStepIdx.value = idx
    failedStepError.value = err.message || 'Replay failed'
  } finally {
    setTimeout(() => {
      replaying.value = false
      replayingStepIdx.value = null
    }, 500)
  }
}

async function cleanupReplaySession() {
  if (replaySessionId.value) {
    try {
      await assureApi.stopBrowserSession(replaySessionId.value)
    } catch (e) {
      // Session may already be gone
    }
    replaySessionId.value = null
  }
}

async function resetStepByStep() {
  await cleanupReplaySession()
  stepByStepIdx.value = null
  replayingStepIdx.value = null
  replaying.value = false
  failedStepIdx.value = null
  failedStepError.value = ''
  unsavedStepChanges.value = false
}

async function cancelStepByStep() {
  replaying.value = false
  replayingStepIdx.value = null
  await cleanupReplaySession()
  stepByStepIdx.value = null
  failedStepIdx.value = null
  failedStepError.value = ''
  unsavedStepChanges.value = false
}

function retryFailedStep() {
  // Clear failure and retry the same step
  const idx = failedStepIdx.value
  failedStepIdx.value = null
  failedStepError.value = ''
  stepByStepIdx.value = idx
  replayNextStep()
}

function skipFailedStep() {
  // Skip the failed step and advance to the next
  const idx = failedStepIdx.value
  failedStepIdx.value = null
  failedStepError.value = ''
  stepByStepIdx.value = idx + 1
}

async function startPickElement() {
  if (!replaySessionId.value) return
  try {
    await assureApi.startPickElement(replaySessionId.value)
    pickingElement.value = true
    // Poll for picked element
    pickPollTimer = setInterval(async () => {
      try {
        const result = await assureApi.pollPickElement(replaySessionId.value)
        if (result?.status === 'picked') {
          clearInterval(pickPollTimer)
          pickPollTimer = null
          pickingElement.value = false
          const selector = result.selector || ''
          if (!selector) {
            console.warn('Element picked but no selector generated', result)
            return
          }
          // Update the failed step's selector
          const idx = failedStepIdx.value
          if (idx !== null && localSteps.value[idx]) {
            localSteps.value[idx].selector = selector
            if (result.text) {
              localSteps.value[idx].description = `${localSteps.value[idx].action || 'click'} on "${result.text.substring(0, 50)}"`
            }
            emit('update:steps', localSteps.value)
            // Mark as unsaved so user can review and save
            unsavedStepChanges.value = true
          }
        }
      } catch (e) {
        console.error('Pick element poll error:', e)
      }
    }, 500)
  } catch (e) {
    console.error('Failed to start element picker:', e)
  }
}

function cancelPickElement() {
  if (pickPollTimer) {
    clearInterval(pickPollTimer)
    pickPollTimer = null
  }
  pickingElement.value = false
  if (replaySessionId.value) {
    assureApi.stopPickElement(replaySessionId.value).catch(() => {})
  }
}

// ===== Record =====
function openRecordModal() {
  // Pre-fill URL from test case base_url or first navigate step
  const baseUrl = props.testCase?.base_url || props.testCase?.url || ''
  const firstNav = localSteps.value.find(s => (s.action || s.type) === 'navigate')
  recordUrl.value = baseUrl || firstNav?.url || firstNav?.value || 'https://'
  recordedActions.value = []
  recordInsertPosition.value = 'end'
  recordInsertStepIdx.value = localSteps.value.length > 0 ? localSteps.value.length - 1 : 0
  showRecordModal.value = true
}

async function startRecordingOnExistingSession() {
  if (!replaySessionId.value) return
  recording.value = true
  recordingOnExistingSession.value = true
  recordedActions.value = []
  saveError.value = ''
  // Insert recorded steps at the current step-by-step position
  recordInsertPosition.value = stepByStepIdx.value !== null ? 'before' : 'end'
  recordInsertStepIdx.value = stepByStepIdx.value !== null ? stepByStepIdx.value : localSteps.value.length - 1

  try {
    await assureApi.startRecordingOnSession(replaySessionId.value, props.testCase?.project_id || '')
    recordingSessionId.value = replaySessionId.value
    // Start polling for captured actions
    pollTimer = setInterval(pollActions, 1000)
  } catch (err) {
    saveError.value = 'Failed to start recording on session: ' + err.message
    recording.value = false
    recordingOnExistingSession.value = false
  }
}

async function startRecording() {
  if (!recordUrl.value) return
  recording.value = true
  showRecordModal.value = false
  recordedActions.value = []
  saveError.value = ''

  try {
    const result = await assureApi.startRecording(recordUrl.value, props.testCase?.project_id || '')
    recordingSessionId.value = result.session_id
    // Start polling for captured actions
    pollTimer = setInterval(pollActions, 1000)
  } catch (err) {
    saveError.value = 'Failed to start recording: ' + err.message
    recording.value = false
  }
}

async function pollActions() {
  if (!recordingSessionId.value) return
  try {
    const result = await assureApi.pollRecordingActions(recordingSessionId.value)
    if (result.actions && result.actions.length > 0) {
      recordedActions.value.push(...result.actions)
    }
  } catch (err) {
    console.warn('Poll error:', err)
  }
}

async function stopRecording() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  if (!recordingSessionId.value) {
    recording.value = false
    recordingOnExistingSession.value = false
    return
  }
  try {
    // Use the session-preserving stop when recording on an existing replay session
    const result = recordingOnExistingSession.value
      ? await assureApi.stopRecordingOnSession(recordingSessionId.value)
      : await assureApi.stopRecording(recordingSessionId.value)
    // Add captured steps to the step list at the chosen position
    if (result.steps && result.steps.length > 0) {
      const newSteps = result.steps.map(step => ({
        action: step.action || step.type || 'click',
        type: step.action || step.type || 'click',
        selector: step.selector || '',
        value: step.value || '',
        url: step.url || '',
        description: step.description || '',
        step_number: 0,
        _key: ++keyCounter,
      }))

      let insertIdx
      if (recordInsertPosition.value === 'before') {
        insertIdx = recordInsertStepIdx.value
      } else if (recordInsertPosition.value === 'after') {
        insertIdx = recordInsertStepIdx.value + 1
      } else {
        insertIdx = localSteps.value.length
      }
      localSteps.value.splice(insertIdx, 0, ...newSteps)
      // Re-number steps
      let n = 0; localSteps.value.forEach(s => { if (s.type !== 'setup_info') s.step_number = ++n })
      persistSteps()
    }
  } catch (err) {
    saveError.value = 'Failed to stop recording: ' + err.message
  } finally {
    recording.value = false
    recordingOnExistingSession.value = false
    recordingSessionId.value = null
    recordedActions.value = []
  }
}

// Style helper
function actionBadgeClass(action) {
  const a = (action || '').toLowerCase()
  if (a.startsWith('api_')) return 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300'
  if (a.startsWith('extract')) return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300'
  if (a.startsWith('assert')) return 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300'
  if (a === 'unresolved_helper' || a === 'helper_call') return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
  if (a === 'js_eval' || a === 'page_eval') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
  if (a === 'code_exec') return 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300'
  if (a === 'repo_runtime_required') return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
  if (a === 'framework_runtime_required') return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
  switch (a) {
    case 'click': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
    case 'type': case 'fill': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
    case 'navigate': return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
    case 'scroll': return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300'
    case 'wait': return 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
    default: return 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
  }
}

// Phase grouping: returns a phase header label when the current step
// starts a new execution phase compared to the previous step.
const phaseLabels = {
  api_setup: '⚡ Running API setup',
  browser: '🌐 Launching browser',
  verification: '✅ Verification',
}

function phaseHeader(idx) {
  const step = localSteps.value[idx]
  const phase = step?.metadata?.execution_phase
  if (!phase) return null
  // Show header for the first step or when phase changes
  if (idx === 0) return phaseLabels[phase] || null
  const prevPhase = localSteps.value[idx - 1]?.metadata?.execution_phase
  if (phase !== prevPhase) return phaseLabels[phase] || null
  return null
}

function formatJsonBody(body) {
  if (!body) return ''
  try {
    return JSON.stringify(JSON.parse(body), null, 2)
  } catch {
    return body
  }
}

function showAuthWarning(validation) {
  const varTypes = {}
  if (validation.unresolved_vars) {
    for (const v of validation.unresolved_vars) {
      varTypes[v.name] = v.var_type || 'string'
    }
  }
  const hasAuth = (validation.missing_vars || []).some(name => {
    const t = varTypes[name]
    return t === 'secret'
  })
  authWarning.value = {
    missingVars: validation.missing_vars || [],
    hasAuth,
    varTypes,
  }
}
</script>
