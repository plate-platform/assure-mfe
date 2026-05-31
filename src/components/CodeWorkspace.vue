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
          <!-- Origin chip: Imported / Generated / Detached -->
          <span v-if="originLabel" class="inline-flex items-center rounded px-2 py-0.5 text-[10px] font-sans font-semibold border"
            :class="isImported ? 'bg-blue-600/20 text-blue-300 border-blue-500/30'
                    : isGenerated ? 'bg-purple-600/20 text-purple-300 border-purple-500/30'
                    : 'bg-orange-600/20 text-orange-300 border-orange-500/30'"
            :title="isGenerated ? 'Generated from native test cases. Edit in Native View.'
                    : isDetached ? 'Detached workspace. Assure no longer regenerates this code from Native View.'
                    : 'Imported from a GitHub repository.'">
            {{ originLabel }}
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
            :disabled="workspace?.status === 'stale' || isGenerating || isGenerateError"
            :title="isGenerating ? 'Workspace generation is in progress'
                     : isGenerateError ? 'Workspace generation failed; regenerate before running'
                     : isRunning ? 'Stop run' : testFileTarget ? `Run ${testFileTarget.label}` : 'Run all tests'"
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

      <!-- ── Stale workspace banner (imported workspaces) ─────── -->
      <div v-if="workspace?.status === 'stale' && !isGenerated"
        class="flex items-center gap-3 px-4 py-2 bg-yellow-900/30 border-b border-yellow-600/30 flex-shrink-0">
        <ExclamationTriangleIcon class="h-4 w-4 text-yellow-400 flex-shrink-0" />
        <span class="text-xs font-sans text-yellow-300">
          Workspace is stale — the cloned repo directory no longer exists. Re-import the project to restore it.
        </span>
      </div>

      <!-- ── Native-project empty state (no workspace yet) ────── -->
      <div v-if="!workspaceView?.workspace && canGenerate"
        class="flex items-center justify-between gap-3 px-4 py-2 bg-purple-900/20 border-b border-purple-600/30 flex-shrink-0">
        <div class="flex items-center gap-3">
          <CodeBracketSquareIcon class="h-4 w-4 text-purple-300 flex-shrink-0" />
          <span class="text-xs font-sans text-purple-200">
            This project was created natively in Assure. Generate a Playwright TypeScript workspace to view and run the test code.
          </span>
        </div>
        <button @click="runGenerate" :disabled="generateBusy"
          class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-sans font-medium rounded bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-50 disabled:cursor-not-allowed">
          <span v-if="generateBusy">Generating…</span>
          <span v-else>Generate Workspace</span>
        </button>
      </div>

      <!-- ── Native project with no Base URL set (cannot generate) ── -->
      <div v-if="!workspaceView?.workspace && !canGenerate && workspaceView && !isImported"
        class="flex items-center gap-3 px-4 py-2 bg-yellow-900/30 border-b border-yellow-600/30 flex-shrink-0">
        <ExclamationTriangleIcon class="h-4 w-4 text-yellow-400 flex-shrink-0" />
        <span class="text-xs font-sans text-yellow-300">
          Set a Base URL in project settings, then generate the workspace.
        </span>
      </div>

      <!-- ── Generation in progress ────────────────────────────── -->
      <div v-if="isGenerating"
        class="flex items-center gap-3 px-4 py-2 bg-purple-900/30 border-b border-purple-600/30 flex-shrink-0">
        <ArrowPathIcon class="h-4 w-4 text-purple-300 flex-shrink-0 animate-spin" />
        <span class="text-xs font-sans text-purple-200">Generating workspace…</span>
      </div>

      <!-- ── Generated workspace banner (fresh) ────────────────── -->
      <div v-if="isGenerated && !isStaleGenerated && !isGenerateError && !isGenerating"
        class="flex items-center justify-between gap-3 px-4 py-2 bg-purple-900/20 border-b border-purple-600/30 flex-shrink-0">
        <div class="flex items-center gap-3">
          <CodeBracketSquareIcon class="h-4 w-4 text-purple-300 flex-shrink-0" />
          <span class="text-xs font-sans text-purple-200">
            Generated from native test cases. Edit in Native View.
          </span>
        </div>
        <div class="flex items-center gap-2">
          <button v-if="canRegenerate" @click="runRegenerate()" :disabled="generateBusy"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-sans font-medium rounded bg-[#3c3c3c] hover:bg-[#4c4c4c] text-[#cccccc] disabled:opacity-50">
            <ArrowPathIcon class="h-3 w-3" />Regenerate
          </button>
          <button v-if="canDetach" @click="openDetachModal" :disabled="generateBusy"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-sans font-medium rounded bg-[#3c3c3c] hover:bg-[#4c4c4c] text-[#cccccc] disabled:opacity-50">
            Edit code (detach)
          </button>
        </div>
      </div>

      <!-- ── Stale generated workspace banner ──────────────────── -->
      <div v-if="isStaleGenerated && !isGenerateError && !isGenerating"
        class="flex items-center justify-between gap-3 px-4 py-2 bg-amber-900/30 border-b border-amber-600/30 flex-shrink-0">
        <div class="flex items-center gap-3">
          <ExclamationTriangleIcon class="h-4 w-4 text-amber-300 flex-shrink-0" />
          <span class="text-xs font-sans text-amber-200">
            Native test cases changed after this workspace was generated.
          </span>
        </div>
        <button v-if="canRegenerate" @click="runRegenerate()" :disabled="generateBusy"
          class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-sans font-medium rounded bg-amber-600 hover:bg-amber-500 text-white disabled:opacity-50">
          <ArrowPathIcon class="h-3.5 w-3.5" />Regenerate Workspace
        </button>
      </div>

      <!-- ── Generation error banner ───────────────────────────── -->
      <div v-if="isGenerateError"
        class="flex items-center justify-between gap-3 px-4 py-2 bg-red-900/30 border-b border-red-600/30 flex-shrink-0">
        <div class="flex items-center gap-3">
          <ExclamationTriangleIcon class="h-4 w-4 text-red-300 flex-shrink-0" />
          <span class="text-xs font-sans text-red-200">
            Workspace generation failed{{ lastError ? `: ${lastError}` : '' }}
          </span>
        </div>
        <button v-if="canRegenerate" @click="runRegenerate()" :disabled="generateBusy"
          class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-sans font-medium rounded bg-red-600 hover:bg-red-500 text-white disabled:opacity-50">
          <ArrowPathIcon class="h-3.5 w-3.5" />Retry
        </button>
      </div>

      <!-- ── Detached workspace banner ─────────────────────────── -->
      <div v-if="isDetached"
        class="flex items-center gap-3 px-4 py-2 bg-orange-900/20 border-b border-orange-600/30 flex-shrink-0">
        <ExclamationTriangleIcon class="h-4 w-4 text-orange-300 flex-shrink-0" />
        <span class="text-xs font-sans text-orange-200">
          Detached workspace. Assure no longer regenerates this code from Native View.
        </span>
      </div>

      <!-- ── Inline generate / detach errors ───────────────────── -->
      <div v-if="generateError"
        class="flex items-center justify-between gap-3 px-4 py-2 bg-red-900/30 border-b border-red-600/30 flex-shrink-0">
        <span class="text-xs font-sans text-red-200">{{ generateError }}</span>
        <button @click="generateError = null" class="text-[#858585] hover:text-[#cccccc] text-xs">✕</button>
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

                <!-- No workspace yet — message depends on origin / capability. -->
                <template v-if="repoTreeLoaded && !repoTree && !repoTreeError && repoExpanded">
                  <!-- Generation in progress (re-stated in the sidebar so it
                       remains visible even when the banner is scrolled off). -->
                  <div v-if="isGenerating"
                    class="ml-5 mt-1 text-[10px] font-sans text-purple-300">
                    Generating workspace…
                  </div>

                  <!-- Native project ready to generate. -->
                  <div v-else-if="canGenerate"
                    class="ml-5 mt-1 space-y-1">
                    <p class="text-[10px] font-sans text-[#858585] leading-snug">
                      Native project — no workspace yet. Generate to view tests as code.
                    </p>
                    <button @click="runGenerate" :disabled="generateBusy"
                      class="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-sans font-medium rounded bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-50 disabled:cursor-not-allowed">
                      {{ generateBusy ? 'Generating…' : 'Generate Workspace' }}
                    </button>
                  </div>

                  <!-- Native project missing Base URL — generation blocked. -->
                  <div v-else-if="workspaceView && !workspaceView.workspace && !isImported"
                    class="ml-5 mt-1 text-[10px] font-sans text-[#858585] leading-snug">
                    Set a Base URL in project settings, then generate the workspace.
                  </div>

                  <!-- Imported workspace lost its directory, or legacy fallback. -->
                  <div v-else class="ml-5 mt-1 text-[10px] font-sans text-[#555]">
                    No workspace — import a project from GitHub first.
                  </div>
                </template>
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

      <!-- ── Detach dialog ─────────────────────────────────────── -->
      <div v-if="detachWarning" class="absolute inset-0 z-10 flex items-center justify-center bg-black/60">
        <div class="bg-[#252526] border border-[#3c3c3c] rounded-lg p-6 max-w-md w-full mx-4 shadow-2xl font-sans">
          <h3 class="text-sm font-semibold text-white mb-2">Detach workspace?</h3>
          <p class="text-xs text-[#cccccc] mb-3">
            This workspace was generated from native test cases. If you detach it, Assure will stop regenerating it from Native View, and you can edit the code directly.
          </p>
          <p class="text-xs text-[#858585] mb-4">
            You can keep editing Native View, but those changes will no longer affect this code unless you re-generate (which will overwrite your edits).
          </p>
          <div class="flex justify-end gap-2">
            <button @click="detachWarning = false" :disabled="detachBusy" class="px-3 py-1.5 text-xs font-medium rounded bg-[#3c3c3c] text-[#cccccc] hover:bg-[#4c4c4c] disabled:opacity-50">Cancel</button>
            <button @click="confirmDetach" :disabled="detachBusy" class="px-3 py-1.5 text-xs font-medium rounded bg-orange-600 hover:bg-orange-500 text-white disabled:opacity-50">
              {{ detachBusy ? 'Detaching…' : 'Detach and Edit' }}
            </button>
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
const emit = defineEmits(['close', 'run-started', 'run-ended', 'run-progress', 'run-step'])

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
const workspaceView    = ref(null)  // { workspace, current_generator, is_stale, can_generate, can_regenerate, can_detach, can_write }
const generateBusy     = ref(false)
const generateError    = ref(null)
const detachWarning    = ref(false)
const detachBusy       = ref(false)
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

// Workspace origin/state helpers. All driven by the server-computed flags on
// WorkspaceView so the rules stay in one place.
const wsOrigin = computed(() => workspaceView.value?.workspace?.origin || '')
const wsStatus = computed(() => workspaceView.value?.workspace?.status || '')
const isGenerating = computed(() => wsStatus.value === 'generating')
const isGenerated  = computed(() => wsOrigin.value === 'generated')
const isImported   = computed(() => wsOrigin.value === 'imported')
const isDetached   = computed(() => wsOrigin.value === 'detached')
const isGenerateError = computed(() => isGenerated.value && wsStatus.value === 'error')
const isStaleGenerated = computed(() => isGenerated.value && !!workspaceView.value?.is_stale)
const canGenerate = computed(() => !!workspaceView.value?.can_generate)
const canRegenerate = computed(() => !!workspaceView.value?.can_regenerate)
const canDetach = computed(() => !!workspaceView.value?.can_detach)
const lastError = computed(() => workspaceView.value?.workspace?.last_error || '')
const originLabel = computed(() => {
  if (isImported.value) return 'Imported'
  if (isGenerated.value) return 'Generated'
  if (isDetached.value) return 'Detached'
  return ''
})

const showMonaco = computed(() =>
  !!(activeTab.value && !activeTab.value.loading && !activeTab.value.error && activeTab.value.content)
)

// Derives a runnable test target from the currently open file.
// Returns { label, filePath } only for files that match test-file naming conventions.
// Non-test files return null → Run button shows "Run All".
const testFileTarget = computed(() => {
  const path = activeTab.value?.id  // tab ID is the relative file path
  if (!path) return null
  const name = path.split('/').pop() ?? ''
  // Playwright/TS-JS specs: foo.spec.ts, foo.test.ts (and .js/.mjs/.cjs).
  const tsSpec = name.match(/^(.+)\.(spec|test)\.(ts|js|mjs|cjs)$/)
  if (tsSpec) return { label: tsSpec[1], filePath: path }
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
        onStep: (data) => { if (data?.step) emit('run-step', data.step) },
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
  loadWorkspaceMeta()
  loadRepoTree()
  const runId = savedRun(props.project?.id)
  if (runId) await reconnectRun(runId)
})

// ── Workspace metadata + generator actions ────────────────────────────────────
async function loadWorkspaceMeta() {
  if (!props.project?.id) return
  try {
    const data = await assureApi.getWorkspaceMeta(props.project.id)
    workspaceView.value = data || null
    if (data?.workspace) workspace.value = data.workspace
  } catch (e) {
    // Soft fail — the legacy /workspace/tree response below will populate
    // a minimum workspace shape for imported repos.
    workspaceView.value = null
  }
}

async function runGenerate() {
  if (!props.project?.id || generateBusy.value) return
  generateBusy.value = true
  generateError.value = null
  try {
    const data = await assureApi.generateWorkspace(props.project.id)
    workspaceView.value = data || workspaceView.value
    if (data?.workspace) workspace.value = data.workspace
    await loadRepoTree()
  } catch (e) {
    generateError.value = e.message || 'Failed to generate workspace'
  } finally {
    generateBusy.value = false
  }
}

async function runRegenerate({ force = false } = {}) {
  if (!props.project?.id || generateBusy.value) return
  generateBusy.value = true
  generateError.value = null
  try {
    const data = await assureApi.regenerateWorkspace(props.project.id, { force })
    workspaceView.value = data || workspaceView.value
    if (data?.workspace) workspace.value = data.workspace
    await loadRepoTree()
  } catch (e) {
    generateError.value = e.message || 'Failed to regenerate workspace'
  } finally {
    generateBusy.value = false
  }
}

function openDetachModal() { detachWarning.value = true }

async function confirmDetach() {
  if (!props.project?.id || detachBusy.value) return
  detachBusy.value = true
  try {
    const data = await assureApi.detachWorkspace(props.project.id)
    workspaceView.value = data || workspaceView.value
    if (data?.workspace) workspace.value = data.workspace
    detachWarning.value = false
  } catch (e) {
    generateError.value = e.message || 'Failed to detach workspace'
  } finally {
    detachBusy.value = false
  }
}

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
      onStep: (data) => { if (data?.step) emit('run-step', data.step) },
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
