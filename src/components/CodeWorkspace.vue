<template>
  <Teleport to="body" :disabled="inline">
    <!-- ── Minimized taskbar strip (full-screen mode only) ───────── -->
    <div v-if="minimized && !inline"
      class="fixed bottom-0 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 bg-[#323233] border border-[#3c3c3c] rounded-t-lg shadow-2xl cursor-pointer select-none hover:bg-[#3c3c3c] transition-colors"
      @click="minimized = false">
      <div class="flex gap-1.5">
        <span class="w-3 h-3 rounded-full bg-[#ff5f57]"></span>
        <span @click.stop="minimized = false" class="w-3 h-3 rounded-full bg-[#ffbd2e]"></span>
        <span class="w-3 h-3 rounded-full bg-[#27c93f]"></span>
      </div>
      <span class="text-[#cccccc] text-xs font-sans font-semibold">{{ project?.name }} — Code Workspace</span>
      <span v-if="isRunning" class="inline-flex items-center gap-1.5 text-[11px] text-amber-300 font-medium">
        <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>Running…
      </span>
      <span v-else-if="runStatus" class="inline-flex items-center gap-1.5 text-[11px] font-medium"
        :class="runStatus.passed ? 'text-green-300' : runStatus.cancelled ? 'text-slate-400' : 'text-red-300'">
        <span class="w-2 h-2 rounded-full"
          :class="runStatus.passed ? 'bg-green-400' : runStatus.cancelled ? 'bg-slate-400' : 'bg-red-400'"></span>
        {{ runStatus.passed ? 'Passed' : runStatus.cancelled ? 'Cancelled' : 'Failed' }}
      </span>
      <span class="text-[11px] text-[#858585]">Click to restore</span>
    </div>

    <div v-if="!minimized || inline" :class="inline ? 'flex flex-col bg-[#1e1e1e] select-none rounded-lg overflow-hidden border border-[#3c3c3c] h-[680px]' : 'fixed inset-0 z-50 flex flex-col bg-[#1e1e1e] select-none'">

      <!-- ── Top bar ──────────────────────────────────────────── -->
      <div class="flex items-center justify-between bg-[#323233] px-4 py-2 border-b border-[#3c3c3c] flex-shrink-0">
        <div class="flex items-center gap-3">
          <div v-if="!inline" class="flex gap-1.5">
            <span class="w-3 h-3 rounded-full bg-[#ff5f57]"></span>
            <span @click="minimized = true" title="Minimize" class="w-3 h-3 rounded-full bg-[#ffbd2e] cursor-pointer hover:brightness-110"></span>
            <span class="w-3 h-3 rounded-full bg-[#27c93f]"></span>
          </div>
          <span class="text-[#cccccc] text-xs font-sans font-semibold">{{ project?.name }} — Code Workspace</span>
          <!-- Workspace status badge -->
          <span v-if="workspace" class="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-sans font-semibold border"
            :class="workspace.status === 'ready' ? 'bg-green-600/20 text-green-300 border-green-500/30' : 'bg-yellow-600/20 text-yellow-300 border-yellow-500/30'">
            <span class="w-1.5 h-1.5 rounded-full" :class="workspace.status === 'ready' ? 'bg-green-400' : 'bg-yellow-400'"></span>
            {{ workspace.status === 'ready' ? 'Workspace Ready' : 'Stale' }}
          </span>
          <!-- Workspace metadata -->
          <span v-if="workspace?.branch" class="text-[11px] font-mono text-[#858585]">
            {{ workspace.branch }}<span v-if="workspace.commit_sha"> · {{ workspace.commit_sha.slice(0,7) }}</span>
          </span>
        </div>
        <div class="flex items-center gap-2">
          <button @click="copyActiveCode" :disabled="!activeTab?.content"
            class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-sans font-medium rounded bg-[#3c3c3c] text-[#cccccc] hover:bg-[#4c4c4c] disabled:opacity-40 transition-colors">
            <ClipboardDocumentIcon class="h-3.5 w-3.5" />Copy
          </button>
          <button @click="downloadActive" :disabled="!activeTab"
            class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-sans font-medium rounded bg-[#3c3c3c] text-[#cccccc] hover:bg-[#4c4c4c] disabled:opacity-40 transition-colors">
            <ArrowDownTrayIcon class="h-3.5 w-3.5" />Download
          </button>
          <!-- Browser mode selector (disabled during run, not hidden) -->
          <select v-model="browserMode"
              :disabled="isRunning"
              title="Headless: no visible browser; recommended default for most environments. Visible Browser: opens Chrome on the backend/runner host — only works when the backend is running locally with a display; may fail on remote servers."
              class="px-2 py-1 text-xs rounded bg-[#3c3c3c] text-[#cccccc] border border-[#555] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed">
            <option value="headless">Headless</option>
            <option value="visible">Visible Browser</option>
          </select>

          <!-- Run / Stop button -->
          <button @click="isRunning ? stopRun() : startRun()"
            :disabled="workspace?.status === 'stale'"
            :title="isRunning ? 'Stop run' : testFileTarget ? `Run ${testFileTarget.label}` : 'Run all tests'"
            class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-sans font-medium rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            :class="isRunning ? 'bg-red-700 hover:bg-red-600 text-white' : 'bg-[#16a34a] hover:bg-[#15803d] text-white'">
            <!-- Stop square -->
            <svg v-if="isRunning" class="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
              <rect x="4" y="4" width="12" height="12" rx="1"/>
            </svg>
            <!-- Play triangle -->
            <svg v-else class="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.344-5.891a1.5 1.5 0 000-2.538L6.3 2.84z"/>
            </svg>
            <span>{{ isRunning ? 'Stop' : testFileTarget ? `Run ${testFileTarget.label}` : 'Run All' }}</span>
          </button>

          <button @click="requestClose"
            class="p-1.5 rounded hover:bg-[#4c4c4c] text-[#858585] hover:text-[#cccccc] transition-colors">
            <XMarkIcon class="h-4 w-4" />
          </button>
        </div>
      </div>

      <!-- ── Stale workspace banner ────────────────────────────── -->
      <div v-if="workspace?.status === 'stale'"
        class="flex items-center gap-3 px-4 py-2 bg-yellow-900/30 border-b border-yellow-600/30 flex-shrink-0">
        <ExclamationTriangleIcon class="h-4 w-4 text-yellow-400 flex-shrink-0" />
        <span class="text-xs font-sans text-yellow-300">
          Workspace is stale — the cloned repo directory no longer exists. Re-import the project to restore it.
        </span>
      </div>

      <!-- ── Body: sidebar + editor ────────────────────────────── -->
      <div class="flex flex-1 overflow-hidden">

        <!-- File tree sidebar -->
        <div class="w-64 flex-shrink-0 bg-[#252526] border-r border-[#3c3c3c] flex flex-col overflow-hidden">
          <div class="px-3 py-2 text-[10px] font-sans font-semibold uppercase tracking-widest text-[#bbbbbf] flex-shrink-0">Explorer</div>

          <div class="flex-1 overflow-y-auto">
            <div class="px-2 py-0.5">

              <!-- Project root label -->
              <div class="flex items-center gap-1.5 px-1 py-0.5 rounded text-[#cccccc]">
                <ChevronDownIcon class="h-3 w-3 text-[#858585]" />
                <FolderIcon class="h-3.5 w-3.5 text-[#e6a817]" />
                <span class="text-xs font-sans truncate">{{ project?.name }}</span>
              </div>

              <!-- REPO section -->
              <div class="ml-3 mt-1">
                <div class="flex items-center gap-1.5 px-1 py-0.5 cursor-pointer hover:bg-[#2a2d2e] rounded" @click="repoExpanded = !repoExpanded">
                  <ChevronRightIcon class="h-3 w-3 text-[#858585] transition-transform flex-shrink-0" :class="repoExpanded ? 'rotate-90' : ''" />
                  <span class="text-[10px] font-sans font-semibold uppercase tracking-widest text-[#7dc4e4]">Repo</span>
                  <span v-if="repoTreeLoading" class="ml-auto text-[9px] font-sans text-[#858585]">loading…</span>
                  <span v-else-if="!repoTree && !repoTreeError" class="ml-auto text-[9px] font-sans text-[#555] cursor-pointer hover:text-[#858585]" @click.stop="loadRepoTree">load</span>
                  <span v-else-if="repoTreeError" class="ml-auto text-[9px] font-sans text-red-400" :title="repoTreeError">error</span>
                </div>

                <template v-if="repoExpanded && repoTree">
                  <div class="ml-3">
                    <FileTreeNode
                      v-for="child in repoTree.children"
                      :key="child.path"
                      :node="child"
                      :activeTabId="activeTabId"
                      :expandedDirs="expandedRepoDirs"
                      @open="openRepoFileTab"
                      @toggleDir="toggleRepoDir"
                    />
                  </div>
                </template>

                <!-- No workspace yet -->
                <div v-if="repoTreeLoaded && !repoTree && !repoTreeError && repoExpanded"
                  class="ml-5 mt-1 text-[10px] font-sans text-[#555]">
                  No workspace — import a project from GitHub first.
                </div>
              </div>

            </div>
          </div>
        </div>

        <!-- Editor area -->
        <div class="flex-1 flex flex-col overflow-hidden">

          <!-- Tab bar -->
          <div class="flex items-center bg-[#2d2d2d] border-b border-[#3c3c3c] flex-shrink-0 overflow-x-auto min-h-[35px]">
            <span v-if="!tabs.length" class="px-4 py-2 text-xs font-sans text-[#858585]">No file open</span>
            <div v-for="tab in tabs" :key="tab.id"
              class="flex items-center gap-1.5 px-4 py-2 border-r border-[#3c3c3c] cursor-pointer flex-shrink-0 group"
              :class="tab.id === activeTabId ? 'bg-[#1e1e1e] border-b-2 border-b-[#007acc]' : 'bg-[#2d2d2d] hover:bg-[#3c3c3c]'"
              @click="switchTab(tab.id)">
              <DocumentTextIcon class="h-3.5 w-3.5 flex-shrink-0 text-[#7dc4e4]" />
              <span class="text-xs font-sans whitespace-nowrap" :class="tab.id === activeTabId ? 'text-[#cccccc]' : 'text-[#858585]'">{{ tab.filename }}</span>
              <button class="ml-1 p-0.5 rounded text-[#858585] opacity-0 group-hover:opacity-100 hover:bg-[#4c4c4c] hover:text-[#cccccc] transition-all"
                :class="{ 'opacity-100': tab.id === activeTabId }"
                @click.stop="closeTab(tab.id)">
                <XMarkIcon class="h-3 w-3" />
              </button>
            </div>
          </div>

          <!-- Monaco + Analysis panel area -->
          <div class="flex-1 flex flex-col overflow-hidden">

            <!-- Monaco editor -->
            <div class="flex-1 overflow-hidden relative bg-[#1e1e1e]">

              <!-- Monaco editor (always mounted, shown/hidden) -->
              <div v-show="showMonaco" class="absolute inset-0">
                <MonacoEditor :readOnly="true" theme="vs-dark"
                  @ready="onEditorReady" @cursorChange="onCursorChange" class="w-full h-full" />
              </div>

              <!-- Welcome screen -->
              <div v-if="!activeTabId" class="absolute inset-0 flex flex-col items-center justify-center text-center gap-3 px-8">
                <CodeBracketSquareIcon class="h-16 w-16 text-[#3c3c3c]" />
                <p class="text-[#858585] font-sans text-sm">Select a file from the explorer to view its code.</p>
                <p v-if="!repoTree" class="text-[#555555] font-sans text-xs">Import a project from GitHub to populate the repo tree.</p>
              </div>

              <!-- Loading a file -->
              <div v-else-if="activeTab?.loading" class="absolute inset-0 flex items-center justify-center gap-3">
                <ArrowPathIcon class="h-5 w-5 text-[#858585] animate-spin" />
                <span class="font-sans text-[#858585] text-sm">Loading…</span>
              </div>

              <!-- Error / binary / too large placeholder -->
              <div v-else-if="activeTab?.error" class="absolute inset-0 flex items-center justify-center px-8">
                <div class="w-full max-w-md rounded-lg border border-[#3c3c3c] bg-[#252526] px-6 py-5 font-sans">
                  <div class="flex items-center gap-2 mb-2">
                    <ExclamationTriangleIcon class="h-4 w-4 text-yellow-400 flex-shrink-0" />
                    <span class="text-sm font-semibold text-[#cccccc]">Cannot preview file</span>
                  </div>
                  <p class="text-xs text-[#858585]">{{ activeTab.error }}</p>
                </div>
              </div>

            </div>

          </div>
        </div>
      </div>

      <!-- ── CLI Run output panel ─────────────────────────────────── -->
      <div v-if="showOutput"
        class="border-t border-[#3c3c3c] bg-[#0d0d0d] flex flex-col flex-shrink-0"
        style="height: 220px">
        <!-- Panel header -->
        <div class="flex items-center justify-between px-3 py-1.5 bg-[#252526] border-b border-[#3c3c3c] flex-shrink-0">
          <div class="flex items-center gap-2 text-[11px] font-sans">
            <template v-if="runStatus">
              <span v-if="runStatus.cancelled" class="text-[#858585] font-semibold">⏹ Cancelled</span>
              <span v-else-if="runStatus.error" class="text-red-400 font-semibold">✗ Error</span>
              <span v-else :class="runStatus.passed ? 'text-green-400 font-semibold' : 'text-red-400 font-semibold'">
                {{ runStatus.passed ? '✓ Passed' : '✗ Failed' }}
              </span>
            </template>
            <span v-else-if="isRunning" class="text-yellow-400">● Running…</span>
            <span v-if="runStatus?.target_class" class="text-[#858585]">{{ runStatus.target_class }}</span>
            <span v-if="runStatus?.build_tool" class="text-[#555555]">via {{ runStatus.build_tool }}</span>
            <span v-if="runStatus?.duration_ms" class="text-[#555555]">({{ (runStatus.duration_ms / 1000).toFixed(1) }}s)</span>
            <span v-if="runStatus?.error && !runStatus.cancelled" class="text-red-400 text-[10px]">{{ runStatus.error }}</span>
          </div>
          <div class="flex items-center gap-1">
            <button @click="copyOutput" title="Copy selection or all output" class="text-[#555555] hover:text-[#cccccc] text-xs px-1.5 py-0.5 leading-none transition-colors rounded hover:bg-[#3c3c3c]">
              {{ copyLabel }}
            </button>
            <button @click="showOutput = false" class="text-[#555555] hover:text-[#cccccc] text-xs px-1 leading-none transition-colors">✕</button>
          </div>
        </div>
        <!-- Scrolling output -->
        <pre ref="outputEl"
          class="flex-1 overflow-auto p-3 text-[11px] font-mono leading-relaxed whitespace-pre-wrap text-[#cccccc] select-text cursor-text"
        >{{ outputLines.length ? outputLines.join('\n') : 'Waiting for output…' }}</pre>
      </div>

      <!-- ── Status bar ─────────────────────────────────────────── -->
      <div class="flex items-center justify-between bg-[#007acc] px-4 py-0.5 flex-shrink-0">
        <div class="flex items-center gap-3">
          <span class="text-[11px] font-sans text-white opacity-90">{{ activeTab ? activeTab.filename : 'Plate Assure' }}</span>
          <span v-if="activeTab" class="text-[10px] font-sans rounded px-1.5 py-0.5 bg-[#7dc4e4]/20 text-[#7dc4e4]">REPO FILE</span>
          <span v-if="activeTab?.truncated" class="text-[10px] font-sans text-yellow-300">⚠ truncated at 1 MB</span>
        </div>
        <div class="flex items-center gap-4">
          <span v-if="activeTab?.content" class="text-[11px] font-sans text-white opacity-70">Ln {{ cursorPos.line }}, Col {{ cursorPos.col }}</span>
          <span class="text-[11px] font-sans text-white opacity-80">{{ activeTab?.language || 'plaintext' }}</span>
        </div>
      </div>

      <!-- ── Close dialog ──────────────────────────────────────── -->
      <div v-if="closeWarning" class="absolute inset-0 z-10 flex items-center justify-center bg-black/60">
        <div class="bg-[#252526] border border-[#3c3c3c] rounded-lg p-6 max-w-sm w-full mx-4 shadow-2xl font-sans">
          <h3 class="text-sm font-semibold text-white mb-2">Close Workspace</h3>
          <p class="text-xs text-[#858585] mb-4">Close the code workspace?</p>
          <div class="flex justify-end gap-2">
            <button @click="closeWarning = false" class="px-3 py-1.5 text-xs font-medium rounded bg-[#3c3c3c] text-[#cccccc] hover:bg-[#4c4c4c]">Cancel</button>
            <button @click="forceClose" class="px-3 py-1.5 text-xs font-medium rounded bg-[#007acc] text-white hover:bg-[#005f9e]">Close</button>
          </div>
        </div>
      </div>

    </div>
  </Teleport>
</template>


<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import {
  XMarkIcon, FolderIcon, DocumentTextIcon, ChevronRightIcon, ChevronDownIcon,
  ArrowDownTrayIcon, ArrowPathIcon, ClipboardDocumentIcon, CodeBracketSquareIcon,
  ExclamationTriangleIcon,
} from '@heroicons/vue/24/outline'
import MonacoEditor from '@/components/MonacoEditor.vue'
import FileTreeNode from '@/components/FileTreeNode.vue'
import { assureApi } from '@/services/assureApi'

const props = defineProps({
  project: { type: Object,   default: null },
  suites:  { type: Array,    default: () => [] },
  inline:  { type: Boolean,  default: false },
})
const emit = defineEmits(['close', 'run-started', 'run-ended', 'run-progress'])

// ── Monaco instances (NOT reactive — avoids proxy/dispose bugs) ───────────────
let editorInstance = null
let monacoInstance = null

const monacoModelMap = new Map()  // tabId → ITextModel
const viewStateMap   = new Map()  // tabId → ICodeEditorViewState

// ── Reactive state ────────────────────────────────────────────────────────────
const tabs            = ref([])
const activeTabId     = ref(null)
const repoExpanded    = ref(true)
const repoTree        = ref(null)
const repoTreeLoading = ref(false)
const repoTreeLoaded  = ref(false)   // true after first successful fetch attempt
const repoTreeError   = ref(null)
const expandedRepoDirs = ref({})
const workspace        = ref(null)
const cursorPos        = ref({ line: 1, col: 1 })
const closeWarning     = ref(false)
const minimized        = ref(false)

// ── Workspace CLI run ─────────────────────────────────────────────────────────
const browserMode = ref('headless') // 'headless' | 'visible'
const isRunning        = ref(false)
const activeRunId      = ref(null)
const outputLines      = ref([])
const runStatus        = ref(null)  // null | { passed, cancelled, error, buildTool, durationMs, targetClass }
const livePassed       = ref(0)
const liveFailed       = ref(0)
const showOutput  = ref(false)
const outputEl    = ref(null)
const copyLabel   = ref('Copy')
let   activeEventSource = null

// ── Computed ──────────────────────────────────────────────────────────────────
const activeTab = computed(() => tabs.value.find(t => t.id === activeTabId.value) ?? null)

const showMonaco = computed(() =>
  !!(activeTab.value && !activeTab.value.loading && !activeTab.value.error && activeTab.value.content)
)

// Derives a runnable test target from the currently open file.
// Returns { label, filePath } only for files that match test-file naming conventions.
// Non-test files and non-Java/Python files return null → Run button shows "Run All".
const testFileTarget = computed(() => {
  const path = activeTab.value?.id  // tab ID is the relative file path
  if (!path) return null
  const name = path.split('/').pop() ?? ''
  const javaTestSuffixes = ['Test.java', 'Tests.java', 'IT.java', 'Spec.java']
  for (const suf of javaTestSuffixes) {
    if (name.endsWith(suf)) return { label: name.slice(0, -'.java'.length), filePath: path }
  }
  if (name.startsWith('test_') || name.endsWith('_test.py')) {
    return { label: name.slice(0, -'.py'.length), filePath: path }
  }
  return null
})

// ── Lifecycle ─────────────────────────────────────────────────────────────────
// ── Run state persistence (survives tab navigation) ───────────────────────────
function runKey(projectId) { return `assure_run_${projectId}` }
function saveRun(projectId, runId) { localStorage.setItem(runKey(projectId), runId) }
function clearRun(projectId) { localStorage.removeItem(runKey(projectId)) }
function savedRun(projectId) { return localStorage.getItem(runKey(projectId)) }

async function reconnectRun(runId) {
  try {
    const status = await assureApi.getWorkspaceRun(props.project.id, runId)
    outputLines.value = status.tail || []
    showOutput.value = true
    if (status.status === 'running') {
      isRunning.value = true
      activeRunId.value = runId
      activeEventSource = assureApi.subscribeToWorkspaceRun(props.project.id, runId, {
        onLine: (line) => {
          outputLines.value.push(line)
          nextTick(() => { if (outputEl.value) outputEl.value.scrollTop = outputEl.value.scrollHeight })
        },
        onDone: (payload) => {
          runStatus.value = payload
          isRunning.value = false
          activeRunId.value = null
          activeEventSource = null
          clearRun(props.project.id)
        },
        onError: () => {
          runStatus.value = { passed: false, error: 'Connection to run stream lost' }
          isRunning.value = false
          activeRunId.value = null
          activeEventSource = null
          clearRun(props.project.id)
        },
      })
    } else {
      runStatus.value = {
        passed: status.status === 'passed',
        cancelled: status.status === 'cancelled',
        error: status.error || null,
        durationMs: status.duration_ms,
      }
      isRunning.value = false
      clearRun(props.project.id)
    }
  } catch {
    clearRun(props.project.id)
  }
}

onMounted(async () => {
  loadRepoTree()
  const runId = savedRun(props.project?.id)
  if (runId) await reconnectRun(runId)
})

async function loadRepoTree() {
  if (!props.project?.id) return
  repoTreeLoading.value = true
  repoTreeError.value = null
  try {
    const data = await assureApi.getWorkspaceTree(props.project.id)
    if (data?.workspace) workspace.value = data.workspace
    repoTree.value = data?.tree ?? null
  } catch (e) {
    repoTreeError.value = e.message || 'Failed to load repo tree'
    repoTree.value = null
  } finally {
    repoTreeLoading.value = false
    repoTreeLoaded.value = true
  }
}

// ── File tree helpers ─────────────────────────────────────────────────────────
function toggleRepoDir(path) {
  expandedRepoDirs.value = { ...expandedRepoDirs.value, [path]: !expandedRepoDirs.value[path] }
}

async function openRepoFileTab(node) {
  if (node.type === 'directory') { toggleRepoDir(node.path); return }
  const tabId = 'repo_' + node.path
  if (tabs.value.find(t => t.id === tabId)) { switchTab(tabId); return }

  const tab = {
    id: tabId, kind: 'repo',
    filename: node.name, path: node.path, language: node.language || 'plaintext',
    content: '', loading: true, error: null, truncated: false,
  }
  tabs.value = [...tabs.value, tab]
  switchTab(tabId)

  try {
    const data = await assureApi.readWorkspaceFile(props.project.id, node.path)
    updateTab(tabId, {
      content: data.content || '',
      truncated: data.truncated || false,
      language: data.language || node.language || 'plaintext',
      loading: false,
    })
    ensureModel(tabId, data.content || '', data.language || node.language)
    if (activeTabId.value === tabId) applyModel(tabId)
  } catch (e) {
    updateTab(tabId, { loading: false, error: e.message || 'Failed to load file' })
    if (activeTabId.value === tabId) editorInstance?.setModel(null)
  }
}

// ── Tab management ────────────────────────────────────────────────────────────
function switchTab(tabId) {
  if (activeTabId.value && editorInstance) {
    viewStateMap.set(activeTabId.value, editorInstance.saveViewState())
  }
  activeTabId.value = tabId
  applyModel(tabId)
}

function applyModel(tabId) {
  if (!editorInstance || !monacoInstance) return
  const tab = tabs.value.find(t => t.id === tabId)
  if (!tab || tab.loading || tab.error || !tab.content) { editorInstance.setModel(null); return }

  const model = monacoModelMap.get(tabId)
  if (!model) return

  editorInstance.setModel(model)
  const vs = viewStateMap.get(tabId)
  if (vs) editorInstance.restoreViewState(vs)
  editorInstance.focus()
}

function closeTab(tabId) {
  const idx = tabs.value.findIndex(t => t.id === tabId)
  tabs.value = tabs.value.filter(t => t.id !== tabId)
  monacoModelMap.get(tabId)?.dispose()
  monacoModelMap.delete(tabId)
  viewStateMap.delete(tabId)

  if (activeTabId.value === tabId) {
    const next = tabs.value[idx] ?? tabs.value[idx - 1] ?? null
    activeTabId.value = next?.id ?? null
    if (next) {
      applyModel(next.id)
    } else {
      editorInstance?.setModel(null)
    }
  }
}

function ensureModel(tabId, code, language) {
  if (monacoModelMap.has(tabId) || !monacoInstance) return
  const uri = monacoInstance.Uri.parse(`assure://${tabId}`)
  const model = monacoInstance.editor.createModel(code, language || 'plaintext', uri)
  monacoModelMap.set(tabId, model)
}

function updateTab(tabId, patch) {
  tabs.value = tabs.value.map(t => t.id === tabId ? { ...t, ...patch } : t)
}

// ── Monaco lifecycle ──────────────────────────────────────────────────────────
function onEditorReady(editor, monaco) {
  editorInstance = editor
  monacoInstance = monaco
  if (activeTabId.value) applyModel(activeTabId.value)
}

function onCursorChange(pos) {
  cursorPos.value = pos
}

// Re-create model when async content arrives
watch(() => tabs.value.map(t => ({ id: t.id, content: t.content, loading: t.loading, language: t.language })), () => {
  if (!monacoInstance) return
  for (const tab of tabs.value) {
    if (tab.content && !tab.loading && !monacoModelMap.has(tab.id)) {
      ensureModel(tab.id, tab.content, tab.language || 'plaintext')
      if (activeTabId.value === tab.id) applyModel(tab.id)
    }
  }
}, { deep: true })

// ── Toolbar actions ───────────────────────────────────────────────────────────
function copyOutput() {
  const selected = window.getSelection()?.toString()
  const text = selected || outputLines.value.join('\n')
  if (!text) return
  const finish = () => {
    copyLabel.value = 'Copied!'
    setTimeout(() => { copyLabel.value = 'Copy' }, 2000)
  }
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(finish).catch(() => fallbackCopy(text, finish))
  } else {
    fallbackCopy(text, finish)
  }
}

function fallbackCopy(text, done) {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.cssText = 'position:fixed;opacity:0'
  document.body.appendChild(ta)
  ta.focus()
  ta.select()
  try { document.execCommand('copy'); done() } catch {}
  document.body.removeChild(ta)
}

function copyActiveCode() {
  const tab = activeTab.value
  if (!tab) return
  const model = monacoModelMap.get(tab.id)
  const text = model ? model.getValue() : tab.content
  if (text) navigator.clipboard.writeText(text)
}

function downloadActive() {
  const tab = activeTab.value
  if (!tab) return
  const model = monacoModelMap.get(tab.id)
  const content = model ? model.getValue() : (tab.content || '')
  const blob = new Blob([content], { type: 'text/plain' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url; a.download = tab.filename; a.click()
  URL.revokeObjectURL(url)
}

// ── Close handling ────────────────────────────────────────────────────────────
function requestClose() {
  closeWarning.value = true
}

function forceClose() {
  closeWarning.value = false
  emit('close')
}

// ── Workspace CLI run ─────────────────────────────────────────────────────────

async function startRun() {
  isRunning.value = true
  showOutput.value = true
  outputLines.value = []
  runStatus.value = null
  livePassed.value = 0
  liveFailed.value = 0
  try {
    const target = testFileTarget.value
    const result = await assureApi.startWorkspaceRun(props.project.id, {
      filePath: target?.filePath,
      browserMode: browserMode.value,
    })
    activeRunId.value = result.run_id
    saveRun(props.project.id, result.run_id)
    emit('run-started', result.run_id)

    activeEventSource = assureApi.subscribeToWorkspaceRun(props.project.id, result.run_id, {
      onLine: (line) => {
        outputLines.value.push(line)
        // Parse Playwright ✓/✗ lines for live pass/fail counts
        const t = line.trimStart()
        if (t.startsWith('✓') || t.startsWith('✔')) {
          livePassed.value++
          emit('run-progress', { passed: livePassed.value, failed: liveFailed.value })
        } else if (t.startsWith('✗') || t.startsWith('✘') || t.startsWith('×')) {
          liveFailed.value++
          emit('run-progress', { passed: livePassed.value, failed: liveFailed.value })
        }
        nextTick(() => {
          if (outputEl.value) outputEl.value.scrollTop = outputEl.value.scrollHeight
        })
      },
      onDone: (payload) => {
        runStatus.value = payload
        isRunning.value = false
        activeRunId.value = null
        activeEventSource = null
        clearRun(props.project.id)
        emit('run-ended', payload)
      },
      onError: () => {
        runStatus.value = { passed: false, error: 'Connection to run stream lost' }
        isRunning.value = false
        activeRunId.value = null
        activeEventSource = null
        clearRun(props.project.id)
        emit('run-ended', { passed: false, error: 'Connection lost' })
      },
    })
  } catch (e) {
    runStatus.value = { passed: false, error: e.message }
    isRunning.value = false
    activeRunId.value = null
    clearRun(props.project.id)
    emit('run-ended', { passed: false, error: e.message })
  }
}

async function stopRun() {
  if (!activeRunId.value) return
  const runId = activeRunId.value
  activeEventSource?.close()
  activeEventSource = null
  isRunning.value = false
  activeRunId.value = null
  runStatus.value = { passed: false, cancelled: true, durationMs: 0 }
  clearRun(props.project.id)
  try {
    await assureApi.cancelWorkspaceRun(props.project.id, runId)
  } catch { /* best-effort */ }
}

</script>
