<template>
  <div class="space-y-6">
    <!-- Breadcrumb & Header -->
    <div class="flex items-center gap-2 text-sm text-slate-500 mb-4">
      <router-link to="/test-projects" class="hover:text-purple-600 transition-colors flex items-center gap-1">
        <ArrowLeftIcon class="h-4 w-4" />
        Test Automation
      </router-link>
      <ChevronRightIcon class="h-4 w-4" />
      <span class="text-slate-900 dark:text-white font-medium">{{ project?.name || 'Loading...' }}</span>
    </div>

    <LoadingSpinner v-if="loading" text="Loading project details..." />

    <template v-else-if="project">
      <!-- Project Header Card -->
      <Card :padding="false">
        <div class="bg-gradient-to-r from-purple-600 via-purple-500 to-blue-600 px-6 py-8">
          <div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div class="flex items-center gap-5">
              <div class="h-16 w-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                <BeakerIcon class="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 class="text-2xl font-bold text-white">{{ project.name }}</h1>
                <p class="mt-1 text-purple-100 max-w-xl">{{ project.description || 'No description provided' }}</p>
                <div class="mt-3 flex flex-wrap items-center gap-3">
                  <span class="inline-flex items-center rounded-full bg-white/20 backdrop-blur-sm px-3 py-1 text-sm font-medium text-white">
                    <CommandLineIcon class="h-4 w-4 mr-1.5" />
                    {{ project.framework }}
                  </span>
                  <span class="inline-flex items-center rounded-full bg-white/20 backdrop-blur-sm px-3 py-1 text-sm font-medium text-white">
                    <CodeBracketIcon class="h-4 w-4 mr-1.5" />
                    {{ project.language }}
                  </span>
                  <a
                    :href="project.base_url"
                    target="_blank"
                    class="inline-flex items-center text-sm text-purple-100 hover:text-white transition-colors"
                  >
                    <GlobeAltIcon class="h-4 w-4 mr-1.5" />
                    {{ project.base_url }}
                    <ArrowTopRightOnSquareIcon class="h-3 w-3 ml-1" />
                  </a>
                </div>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="flex flex-wrap gap-2">
              <!-- Browser Type Selector -->
              <select
                v-model="browserType"
                class="appearance-none bg-white/20 backdrop-blur-sm text-white border-0 rounded-lg px-4 py-2 pr-8 text-sm font-medium cursor-pointer hover:bg-white/30 focus:ring-2 focus:ring-white/50 focus:outline-none"
              >
                <option value="local" class="text-slate-900">💻 Local Chromium</option>
                <option value="headless" class="text-slate-900">🖥️ Remote Headless</option>
                <option value="cloud" class="text-slate-900">☁️ Browserbase Cloud</option>
              </select>

              <span class="inline-flex items-center rounded-lg bg-white/15 backdrop-blur-sm px-3 py-2 text-xs font-medium text-white/95">
                ⏱ Delay:
              </span>
              <select
                v-model="interStepDelayMs"
                class="appearance-none bg-white/20 backdrop-blur-sm text-white border-0 rounded-lg px-4 py-2 pr-8 text-sm font-medium cursor-pointer hover:bg-white/30 focus:ring-2 focus:ring-white/50 focus:outline-none"
              >
                <option :value="0" class="text-slate-900">No delay</option>
                <option :value="250" class="text-slate-900">0.25s</option>
                <option :value="500" class="text-slate-900">0.5s</option>
                <option :value="1000" class="text-slate-900">1s (default)</option>
                <option :value="2000" class="text-slate-900">2s</option>
                <option :value="3000" class="text-slate-900">3s</option>
              </select>

              <!--
                Enterprise-only AI actions (Analyze App, Generate Test).
                Plan 03 Phase 2e completion: the buttons formerly rendered
                here were leaking into OSS. The enterprise MFE registers
                AnalyzeAppButton + GenerateTestButton components against
                this slot. OSS-only deployments see the slot render empty.
              -->
              <ExtensionSlot
                name="assure.project-header.actions"
                :context="{ project, projectId, isEditor, canCreateTest, onRefresh: loadSuites }"
              />

              <Button
                v-if="canTriggerTestRun"
                variant="success"
                @click="runAllSuites"
                :loading="runningAllTests"
              >
                <template #icon v-if="!runningAllTests">
                  <PlayIcon class="h-4 w-4" />
                </template>
                {{ runningAllTests ? 'Running...' : 'Run All Tests' }}
              </Button>

              <Button
                v-if="activeTab === 'tests'"
                :variant="showRepoView ? 'primary' : 'secondary'"
                :class="showRepoView ? '!bg-white !text-purple-700 hover:!bg-purple-50 border-0' : '!bg-white/20 !text-white hover:!bg-white/30 border-0'"
                @click="showRepoView = !showRepoView"
              >
                <template #icon>
                  <CodeBracketSquareIcon v-if="!showRepoView" class="h-4 w-4" />
                  <FolderIcon v-else class="h-4 w-4" />
                </template>
                {{ showRepoView ? 'Native View' : 'Repo View' }}
              </Button>

              <Button
                v-if="canCreateTest"
                variant="secondary"
                class="!bg-white/20 !text-white hover:!bg-white/30 border-0"
                @click="showCreateSuiteModal = true"
              >
                <template #icon>
                  <PlusIcon class="h-4 w-4" />
                </template>
                New Suite
              </Button>

              <Button
                v-if="canCreateTest"
                variant="secondary"
                class="!bg-white/20 !text-white hover:!bg-white/30 border-0"
                @click="showManualCreateModal = true"
              >
                <template #icon>
                  <DocumentTextIcon class="h-4 w-4" />
                </template>
                Create Test
              </Button>

              <Button
                v-if="canCreateTest"
                variant="secondary"
                class="!bg-white/20 !text-white hover:!bg-white/30 border-0"
                @click="showImportModal = true"
              >
                <template #icon>
                  <ArrowUpTrayIcon class="h-4 w-4" />
                </template>
                Import Script
              </Button>
            </div>
          </div>
        </div>

        <!-- Stats Row -->
        <div class="grid grid-cols-4 divide-x divide-slate-200 dark:divide-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
          <div class="px-6 py-4 text-center">
            <p class="text-2xl font-bold text-slate-900 dark:text-white">{{ suites.length }}</p>
            <p class="text-sm text-slate-500 dark:text-slate-400">Test Suites</p>
          </div>
          <div class="px-6 py-4 text-center">
            <p class="text-2xl font-bold text-slate-900 dark:text-white">{{ totalTestCases }}</p>
            <p class="text-sm text-slate-500 dark:text-slate-400">Test Cases</p>
          </div>
          <div class="px-6 py-4 text-center">
            <p class="text-2xl font-bold text-emerald-600">{{ passedRuns }}</p>
            <p class="text-sm text-slate-500 dark:text-slate-400">Passed Runs</p>
          </div>
          <div class="px-6 py-4 text-center">
            <p class="text-2xl font-bold text-red-600">{{ failedRuns }}</p>
            <p class="text-sm text-slate-500 dark:text-slate-400">Failed Runs</p>
          </div>
        </div>
      </Card>

      <!-- Sub-tabs: Web Tests (browser/UI test automation) vs Agent Testing -->
      <div class="border-b border-slate-200 dark:border-slate-700">
        <nav class="-mb-px flex gap-1">
          <button
            v-for="tab in projectTabs"
            :key="tab.key"
            type="button"
            class="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors"
            :class="activeTab === tab.key
              ? 'border-purple-500 text-purple-600 dark:text-purple-400'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'"
            @click="switchTab(tab.key)"
          >
            <component :is="tab.icon" class="h-4 w-4" />
            {{ tab.label }}
            <SparklesIcon v-if="tab.sparkle" class="h-3.5 w-3.5 text-amber-400" />
          </button>
        </nav>
      </div>

      <template v-if="activeTab === 'tests'">
      <!-- AI Suggested Test Scenarios — enterprise feature. The overlay
           (assure-enterprise-mfe → SuggestedTests.vue) fills this slot and
           owns presentation; OSS keeps the suggestion data + accept/dismiss
           handlers and passes them through context. Empty in OSS-only. -->
      <ExtensionSlot
        name="assure.project.suggestions"
        :context="{ suggestions: aiSuggestions, onAccept: acceptSuggestion, onDismiss: dismissSuggestion }"
      />

      <!-- Code Workspace (inline, replaces Test Suites when repo view is active) -->
      <CodeWorkspace
        v-if="showRepoView"
        :project="project"
        :suites="suites"
        :inline="true"
        @close="showRepoView = false"
        @run-started="onWorkspaceRunStarted"
        @run-ended="onWorkspaceRunEnded"
        @run-progress="onWorkspaceRunProgress"
        @run-step="onWorkspaceRunStep"
      />

      <!-- Test Suites Section -->
      <Card v-else :padding="false">
        <template #header>
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-lg font-semibold text-slate-900 dark:text-white">Test Suites</h2>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Organize your tests into logical groups</p>
            </div>
            <Button size="sm" variant="secondary" @click="showCreateSuiteModal = true">
              <template #icon><PlusIcon class="h-4 w-4" /></template>
              Add Suite
            </Button>
          </div>
        </template>

        <EmptyState
          v-if="suites.length === 0"
          title="No test suites yet"
          description="Create a test suite to start organizing your Playwright tests."
          :icon="FolderIcon"
        >
          <template #actions>
            <Button variant="primary" @click="showCreateSuiteModal = true">
              <template #icon><PlusIcon class="h-4 w-4" /></template>
              Create First Suite
            </Button>
          </template>
        </EmptyState>

        <div v-else class="divide-y divide-slate-100 dark:divide-slate-700">
          <div v-for="suite in suites" :key="suite.id" class="group">
            <!-- Suite Header -->
            <div class="px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-4 flex-1 min-w-0">
                  <div class="h-10 w-10 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600 rounded-xl flex items-center justify-center group-hover:from-purple-100 group-hover:to-purple-200 dark:group-hover:from-purple-900/50 dark:group-hover:to-purple-800/50 transition-colors">
                    <FolderIcon class="h-5 w-5 text-slate-600 dark:text-slate-300 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors" />
                  </div>
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2">
                      <h3 class="text-base font-semibold text-slate-900 dark:text-white">{{ suite.name }}</h3>
                      <span v-if="suite.import_status === 'complete'" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
                        Runnable
                      </span>
                      <span v-else-if="suite.import_status === 'partial'" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>
                        Partial Import
                      </span>
                      <span v-else-if="suite.import_status === 'needs_review'" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
                        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/></svg>
                        Needs Review
                      </span>
                    </div>
                    <p class="text-sm text-slate-500 truncate mt-0.5">{{ suite.description || 'No description' }}</p>
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <Badge variant="secondary">{{ suite.test_count || 0 }} tests</Badge>
                  <Button size="sm" variant="ghost" @click="toggleSuiteExpand(suite)">
                    <template #icon>
                      <EyeIcon v-if="expandedSuite !== suite.id" class="h-4 w-4" />
                      <EyeSlashIcon v-else class="h-4 w-4" />
                    </template>
                    {{ expandedSuite === suite.id ? 'Hide' : 'View' }}
                  </Button>
                  <Button size="sm" variant="success" @click="runSuite(suite)" :loading="executingSuite === suite.id">
                    <template #icon v-if="executingSuite !== suite.id"><PlayIcon class="h-4 w-4" /></template>
                    Run
                  </Button>
                  <Button size="sm" variant="secondary" @click="exportSuite(suite.id)">
                    <template #icon><ArrowDownTrayIcon class="h-4 w-4" /></template>
                    Export
                  </Button>
                  <Button size="sm" variant="danger" @click="deleteTestSuite(suite)">
                    <template #icon><TrashIcon class="h-4 w-4" /></template>
                  </Button>
                </div>
              </div>
            </div>

            <!-- Test Cases (Expandable) -->
            <div v-if="expandedSuite === suite.id" class="px-5 pb-5">
              <div class="ml-14 bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4 border border-slate-200/50 dark:border-slate-700/50">
                <div class="flex items-center justify-between mb-4">
                  <h4 class="text-sm font-semibold text-slate-900 dark:text-white">Test Cases</h4>
                  <div class="flex items-center gap-2">
                    <button @click="prepareManualTest(suite)" class="text-sm text-slate-600 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300 font-medium flex items-center gap-1">
                      <DocumentTextIcon class="h-4 w-4" />
                      Create Test
                    </button>
                    <!-- Plan 03 Phase 2e — AI generation is an enterprise feature.
                         The inline OSS button is gated by INLINE_ENTERPRISE_UI; the
                         slot is filled by assure-enterprise-mfe. -->
                    <button v-if="INLINE_ENTERPRISE_UI" @click="prepareGenerateTest(suite)" class="text-sm text-purple-600 hover:text-purple-700 font-medium flex items-center gap-1">
                      <SparklesIcon class="h-4 w-4" />
                      Generate with AI
                    </button>
                    <ExtensionSlot name="assure.test-case.actions" :context="{ suite, projectId }" />
                  </div>
                </div>

                <LoadingSpinner v-if="loadingTestCases" text="Loading tests..." />

                <EmptyState
                  v-else-if="testCases.length === 0"
                  title="No test cases yet"
                  description="Generate your first test to get started."
                  :icon="DocumentTextIcon"
                >
                  <template #actions>
                    <span></span>
                  </template>
                </EmptyState>

                <ul v-else class="space-y-2">
                  <li
                    v-for="testCase in testCases"
                    :key="testCase.id"
                    class="bg-white dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-sm transition-all"
                  >
                    <div class="p-3 cursor-pointer" @click="toggleTestCaseExpand(testCase)">
                      <div class="flex items-center justify-between">
                        <div class="flex items-center gap-3 flex-1 min-w-0">
                          <div :class="[
                            'flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center',
                            testCase.status === 'passed' ? 'bg-emerald-100 dark:bg-emerald-900/40' :
                            testCase.status === 'failed' ? 'bg-red-100 dark:bg-red-900/40' :
                            'bg-slate-100 dark:bg-slate-700'
                          ]">
                            <CheckCircleIcon v-if="testCase.status === 'passed'" class="h-4 w-4 text-emerald-600" />
                            <XCircleIcon v-else-if="testCase.status === 'failed'" class="h-4 w-4 text-red-600" />
                            <MinusCircleIcon v-else class="h-4 w-4 text-slate-400" />
                          </div>
                          <div class="flex-1 min-w-0">
                            <p class="text-sm font-medium text-slate-900 dark:text-white truncate">{{ testCase.name }}</p>
                            <p class="text-xs text-slate-500 truncate">{{ testCase.description || testCase.prompt }}</p>
                          </div>
                        </div>
                        <div class="flex items-center gap-2 ml-4">
                          <Badge variant="purple" :leading-icon="BoltIcon">{{ testCase.steps?.filter(s => s.type !== 'setup_info').length || 0 }} steps</Badge>
                          <Badge :variant="getPriorityVariant(testCase.priority)">{{ testCase.priority }}</Badge>
                          <Badge v-if="testCase.test_type === 'component'" variant="warning" title="Reusable validation block — no navigation or actions. Cannot replay independently.">
                            component
                          </Badge>
                          <Badge v-else-if="testCase.test_type === 'api'" variant="info" title="API-only test — uses HTTP requests, not browser UI actions.">
                            api
                          </Badge>
                          <!-- Action buttons -->
                          <button
                            @click.stop="executeTestCase(testCase)"
                            :disabled="testCase.test_type === 'component' || executingAutonomous !== null || executingTestCase === testCase.id"
                            :class="[
                              'p-1.5 rounded-lg transition-colors',
                              executingTestCase === testCase.id ? 'bg-emerald-100 text-emerald-600 animate-pulse' :
                              testCase.test_type === 'component' ? 'text-slate-300 cursor-not-allowed' :
                              executingAutonomous !== null ? 'text-slate-300 cursor-not-allowed' :
                              'hover:bg-emerald-100 text-slate-500 hover:text-emerald-600'
                            ]"
                            :title="testCase.test_type === 'component' ? 'Cannot run — assertion-only component' : testCase.test_type === 'api' ? 'Run API test (headless)' : 'Run Test'"
                          >
                            <ArrowPathIcon v-if="executingTestCase === testCase.id" class="h-4 w-4 animate-spin" />
                            <PlayIcon v-else class="h-4 w-4" />
                          </button>
                          <!--
                            Run with AI Autopilot — enterprise-only AI feature.
                            Gated by INLINE_ENTERPRISE_UI (default false) so OSS
                            does not show it; the enterprise MFE registers a
                            replacement against assure.test-case.row-actions.
                          -->
                          <button
                            v-if="INLINE_ENTERPRISE_UI"
                            @click.stop="executingAutonomous === testCase.id ? stopExecution() : executeAutonomous(testCase)"
                            :disabled="executingAutonomous !== null && executingAutonomous !== testCase.id"
                            :class="[
                              'p-1.5 rounded-lg transition-colors',
                              executingAutonomous === testCase.id ? 'bg-red-100 text-red-600 hover:bg-red-200' :
                              executingAutonomous !== null ? 'text-slate-300 cursor-not-allowed' :
                              'hover:bg-purple-100 text-slate-500 hover:text-purple-600'
                            ]"
                            :title="executingAutonomous === testCase.id ? 'Stop AI Execution' : 'Run with AI Autopilot'"
                          >
                            <StopIcon v-if="executingAutonomous === testCase.id" class="h-4 w-4" />
                            <SparklesIcon v-else class="h-4 w-4" />
                          </button>
                          <ExtensionSlot
                            name="assure.test-case.row-actions"
                            :context="{ testCase, projectId, executingAutonomous, onExecute: executeAutonomous, onStop: stopExecution }"
                          />
                          <button
                            @click.stop="viewTestCode(testCase)"
                            class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors"
                            title="View Code"
                          >
                            <CodeBracketIcon class="h-4 w-4" />
                          </button>
                          <button
                            @click.stop="deleteTestCase(testCase)"
                            class="p-1.5 rounded-lg hover:bg-red-100 text-slate-500 hover:text-red-600 transition-colors"
                            title="Delete"
                          >
                            <TrashIcon class="h-4 w-4" />
                          </button>
                          <ChevronDownIcon :class="['h-4 w-4 text-slate-400 transition-transform', expandedTestCase === testCase.id ? 'rotate-180' : '']" />
                        </div>
                      </div>
                    </div>

                    <!-- Expanded Steps View -->
                    <div v-if="expandedTestCase === testCase.id" class="px-3 pb-3 border-t border-slate-100 dark:border-slate-700">
                      <div class="mt-3">
                        <StepEditor
                          :test-case="testCase"
                          :steps="testCase.steps || []"
                          :browser-type="browserType"
                          :project-id="projectId"
                          @steps-updated="(newSteps) => onStepsUpdated(testCase, newSteps)"
                        />
                      </div>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <!-- Live Browser View (BrowserBase Cloud only) -->
      <Card v-if="browserSession && !browserSession.is_local" :padding="false">
        <div class="bg-gradient-to-r from-slate-700 to-slate-800 px-5 py-3 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <ComputerDesktopIcon class="h-5 w-5 text-white" />
            <span class="text-white font-semibold">Live Browser Session</span>
            <span class="text-xs text-emerald-400 bg-emerald-900/30 px-2 py-1 rounded-full flex items-center gap-1">
              <span class="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
              {{ browserSession.status || 'Active' }}
            </span>
          </div>
          <div class="flex items-center gap-2">
            <a
              v-if="browserSession.stream_url"
              :href="browserSession.stream_url"
              target="_blank"
              class="px-3 py-1.5 bg-slate-600 hover:bg-slate-500 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
            >
              <ArrowTopRightOnSquareIcon class="h-4 w-4" />
              Open in New Tab
            </a>
            <Button size="sm" variant="danger" @click="stopBrowserSession">Stop</Button>
          </div>
        </div>
        <div class="relative aspect-video bg-slate-900">
          <iframe
            v-if="browserSession.stream_url"
            :src="browserSession.stream_url"
            class="w-full h-full"
            frameborder="0"
            allow="fullscreen; clipboard-read; clipboard-write"
          ></iframe>
          <div v-else class="absolute inset-0 flex items-center justify-center">
            <div class="text-center max-w-md px-8">
              <ComputerDesktopIcon class="h-20 w-20 text-purple-500 mx-auto mb-4" />
              <h3 class="text-lg font-semibold text-white mb-2">Connecting to Browser...</h3>
              <p class="text-slate-400 text-sm">Waiting for browser stream to become available.</p>
            </div>
          </div>
        </div>
        <!-- AI Reasoning Panel -->
        <div v-if="isThinking || latestReasoning" class="bg-slate-800 px-5 py-3 border-t border-slate-700">
          <div class="flex items-start gap-3">
            <SparklesIcon :class="['h-5 w-5', isThinking ? 'text-purple-400 animate-pulse' : 'text-slate-500']" />
            <div class="flex-1">
              <p class="text-xs font-semibold text-slate-400 mb-1">AI Reasoning</p>
              <p class="text-sm text-slate-300">{{ latestReasoning || 'Thinking...' }}</p>
            </div>
          </div>
        </div>
      </Card>



      <!-- Recent Test Runs -->
      <Card :padding="false">
        <template #header>
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-lg font-semibold text-slate-900 dark:text-white">Recent Test Runs</h2>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Track your test execution history</p>
            </div>
            <div class="flex items-center gap-3">
              <select
                v-model="testRunFilter"
                class="text-sm border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-purple-500"
              >
                <option value="all">All Runs</option>
                <!-- AI Autonomous filter — shown only when autonomous runs
                     actually exist. A <select> cannot host an <ExtensionSlot>
                     (it accepts only <option>/<optgroup>), so this is gated on
                     data: OSS-only deployments never produce autonomous runs,
                     so the option stays hidden without an enterprise flag. -->
                <option v-if="testRuns.some(r => r.execution_mode === 'autonomous')" value="autonomous">AI Autonomous</option>
                <option value="manual">Manual Execution</option>
              </select>
              <Button v-if="testRuns.length > 0" size="sm" variant="danger" @click="clearProjectHistory">
                <template #icon><TrashIcon class="h-4 w-4" /></template>
                Clear History
              </Button>
            </div>
          </div>
        </template>

        <!-- Live Test Run Panel (Shows at the top when running) -->
        <div v-if="executingAutonomous || executingTestCase || executingSuite || executingWorkspace" class="bg-blue-50/50 dark:bg-blue-900/20 border-b border-slate-200 dark:border-slate-700">
          <div class="px-5 py-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors" @click="isLiveRunExpanded = !isLiveRunExpanded">
            <div class="flex items-center justify-between group">
              <div class="flex items-center gap-4">
                <!-- Status Icon -->
                <div class="h-10 w-10 rounded-full flex items-center justify-center bg-blue-100 dark:bg-blue-900/40">
                   <ArrowPathIcon class="h-5 w-5 text-blue-600 animate-spin" />
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <p class="text-sm font-medium text-slate-900 dark:text-white">Live Test Run</p>
                    <span v-if="executingTestCaseName" class="text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                      {{ executingTestCaseName }}
                    </span>
                    <span class="text-xs text-blue-600 dark:text-blue-400 font-mono flex items-center gap-1">
                      <span class="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></span>
                      Running
                    </span>
                    <Badge :variant="executingAutonomous ? 'purple' : 'primary'">
                      {{ executingAutonomous ? '🤖 AI' : '👤 Manual' }}
                    </Badge>
                  </div>
                  <div class="flex items-center gap-3 mt-0.5">
                    <span class="text-xs text-slate-500">
                      <ClockIcon class="h-3 w-3 inline mr-0.5" />
                      {{ elapsedTime }}
                    </span>
                    <span v-if="latestReasoning" class="text-xs text-purple-600 dark:text-purple-400 truncate max-w-[300px]">
                      {{ latestReasoning }}
                    </span>
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-4">
                 <Button size="sm" variant="danger" @click.stop="stopExecution">Stop</Button>
                 <ChevronDownIcon :class="['h-5 w-5 text-slate-400 transition-transform', isLiveRunExpanded ? 'rotate-180' : '']" />
              </div>
            </div>
          </div>

          <!-- Expanded Live Details (styled like Recent Run details) -->
          <div v-show="isLiveRunExpanded" class="px-5 pb-5 pl-14">
             <!-- AI Reasoning Box if active -->
             <div v-if="isThinking || latestReasoning" class="mb-4 bg-slate-50 dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <div class="flex items-start gap-2">
                   <SparklesIcon :class="['h-4 w-4 mt-0.5', isThinking ? 'text-purple-500 animate-pulse' : 'text-slate-400']" />
                   <div>
                      <p class="text-xs font-semibold text-slate-500 mb-0.5">AI Reasoning</p>
                      <p class="text-sm text-slate-700 dark:text-slate-300">{{ latestReasoning || 'Thinking...' }}</p>
                   </div>
                </div>
             </div>

             <!-- Live Steps Table -->
             <div v-if="liveRunSteps.length > 0" class="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead class="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      <th class="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-16">Step #</th>
                      <th class="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-24">Action</th>
                      <th class="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Description</th>
                      <th class="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-28">Status</th>
                    </tr>
                  </thead>
                  <tbody class="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                    <template v-for="(step, index) in liveStepsOrdered" :key="index">
                      <!-- Setup info banner (beforeEach setup — not a numbered step) -->
                      <tr v-if="step.type === 'setup_info'">
                        <td colspan="4" class="px-3 py-2">
                          <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-800/60 rounded border border-dashed border-slate-300 dark:border-slate-600 px-3 py-1.5">
                            <InformationCircleIcon class="h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
                            {{ step.description }}
                          </div>
                        </td>
                      </tr>
                      <!-- Step Row -->
                      <tr v-else :class="['text-sm transition-colors', step.status === 'failed' ? 'bg-red-50/50 dark:bg-red-900/10 hover:bg-red-50 dark:hover:bg-red-900/20' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50']">
                        <td class="px-4 py-2.5 text-slate-400 dark:text-slate-500 text-center font-mono text-xs">{{ step.step_number || index + 1 }}</td>
                        <td class="px-4 py-2.5">
                          <span :class="[
                            'inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide',
                            step.type === 'test' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' :
                            step.action === 'click' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' :
                            step.action === 'type' || step.action === 'fill' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' :
                            step.action === 'navigate' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' :
                            step.action === 'scroll' ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300' :
                            step.action === 'wait' ? 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' :
                            step.action?.startsWith('api_') ? 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300' :
                            step.action?.startsWith('extract') ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300' :
                            step.action?.startsWith('assert') ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' :
                            (step.type === 'unresolved_helper' || step.type === 'helper_call') ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' :
                            step.type === 'network_route' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' :
                            'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
                          ]">{{ step.type === 'test' ? 'spec' : (step.action || step.type || '—') }}</span>
                          <span v-if="step.metadata?.ai_expanded" class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300" :title="'AI-expanded from ' + step.metadata.ai_source + ' (confidence: ' + step.metadata.ai_confidence + '%)'">AI</span>
                          <span v-if="step.metadata?.non_executable" class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" title="This step cannot be executed as a UI action">&#9888; Non-executable</span>
                        </td>
                        <td class="px-4 py-2.5 text-slate-700 dark:text-slate-300 text-sm">
                          <span>{{ formatStepAction(step) }}</span>
                          <div v-if="step.metadata?.source_file" class="mt-0.5 text-[10px] font-mono text-slate-400 dark:text-slate-500 truncate max-w-[300px]" :title="step.metadata.source_file + (step.metadata.class_name ? ' → ' + step.metadata.class_name + '.' + step.metadata.method_name + '()' : '')">
                            <template v-if="step.metadata.class_name">{{ step.metadata.source_file }} → {{ step.metadata.class_name }}.{{ step.metadata.method_name }}()</template>
                            <template v-else>{{ step.metadata.source_file }}</template>
                          </div>
                        </td>
                        <td class="px-4 py-2.5">
                          <div class="flex items-center gap-2">
                            <span v-if="step.status === 'passed' || step.status === 'healed'" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                              <CheckCircleIcon class="h-3.5 w-3.5" />
                              {{ step.status === 'healed' ? 'Healed' : 'Passed' }}
                            </span>
                            <span v-else-if="step.status === 'failed'" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                              <XCircleIcon class="h-3.5 w-3.5" />
                              Failed
                            </span>
                            <span v-else-if="step.status === 'running'" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                              <ArrowPathIcon class="h-3.5 w-3.5 animate-spin" />
                              Running
                            </span>
                            <span v-else class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                              Pending
                            </span>
                            <!-- View Details button for failed steps or API steps with response -->
                            <button v-if="step.status === 'failed' || step.output || step.response || step.request || step.api_error_message" @click="expandedStepIndex = expandedStepIndex === index ? null : index" class="ml-1 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-300 underline decoration-dotted cursor-pointer transition-colors">
                              {{ expandedStepIndex === index ? 'Hide' : 'Details' }}
                            </button>
                          </div>
                        </td>
                      </tr>
                      <!-- Expanded Details Row (errors + API request/response) -->
                      <tr v-if="expandedStepIndex === index">
                        <td colspan="4" :class="['px-4 py-3 border-l-4', step.status === 'failed' ? 'bg-red-50 dark:bg-red-900/15 border-red-400 dark:border-red-600' : 'bg-slate-50 dark:bg-slate-800/60 border-teal-400 dark:border-teal-600']">
                          <div class="space-y-3">
                            <!-- API Error hint (e.g. 401 Unauthorized) -->
                            <div v-if="step.api_error_message" class="flex items-start gap-2 p-2.5 rounded-md border" :class="step.error_type === 'assertion_error' ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'">
                              <ExclamationTriangleIcon :class="['h-4 w-4 flex-shrink-0 mt-0.5', step.error_type === 'assertion_error' ? 'text-red-500' : 'text-amber-500']" />
                              <div>
                                <p :class="['text-xs font-semibold uppercase tracking-wide mb-0.5', step.error_type === 'assertion_error' ? 'text-red-700 dark:text-red-400' : 'text-amber-700 dark:text-amber-400']">
                                  {{ step.error_type === 'assertion_error' ? 'Assertion Failed' : step.error_type === 'api_error' ? 'API Error' : 'Error' }}
                                </p>
                                <p :class="['text-xs', step.error_type === 'assertion_error' ? 'text-red-600 dark:text-red-300' : 'text-amber-600 dark:text-amber-300']">{{ step.api_error_message }}</p>
                              </div>
                            </div>
                            <!-- Error Trace -->
                            <div v-if="step.error && !step.api_error_message">
                              <p class="text-xs font-semibold text-red-700 dark:text-red-400 mb-1 uppercase tracking-wide">Error Trace</p>
                              <pre class="text-xs text-red-600 dark:text-red-300 bg-red-100 dark:bg-red-900/30 p-2.5 rounded-md overflow-x-auto font-mono whitespace-pre-wrap border border-red-200 dark:border-red-800">{{ step.error }}</pre>
                            </div>
                            <!-- Playwright CLI Output -->
                            <div v-if="step.output && !step.error">
                              <p class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 uppercase tracking-wide">Playwright Output</p>
                              <pre class="text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/50 p-2.5 rounded-md overflow-x-auto font-mono whitespace-pre-wrap border border-slate-200 dark:border-slate-700 max-h-60 overflow-y-auto">{{ step.output }}</pre>
                            </div>
                            <!-- API Request Details -->
                            <div v-if="step.request">
                              <p class="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-1 uppercase tracking-wide">Request</p>
                              <div class="bg-slate-100 dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-700 p-2.5 space-y-1">
                                <div class="flex items-center gap-2">
                                  <span class="inline-flex px-1.5 py-0.5 rounded text-xs font-bold uppercase bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">{{ step.request.method }}</span>
                                  <span class="text-xs font-mono text-slate-700 dark:text-slate-300 break-all">{{ step.request.url }}</span>
                                </div>
                                <div v-if="step.request.headers && Object.keys(step.request.headers).length" class="mt-1">
                                  <p class="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">Headers</p>
                                  <div v-for="(v, k) in step.request.headers" :key="k" class="flex text-xs font-mono">
                                    <span class="text-slate-500 dark:text-slate-400 mr-1">{{ k }}:</span>
                                    <span class="text-slate-700 dark:text-slate-300">{{ v }}</span>
                                  </div>
                                </div>
                                <div v-if="step.request.body" class="mt-1">
                                  <p class="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">Body</p>
                                  <pre class="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 overflow-x-auto font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">{{ formatJsonBody(step.request.body) }}</pre>
                                </div>
                              </div>
                            </div>
                            <!-- API Response Details -->
                            <div v-if="step.response">
                              <p class="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-1 uppercase tracking-wide">
                                Response
                                <span v-if="step.ref_step" class="ml-1 text-[10px] font-normal text-slate-400">(from step #{{ step.ref_step }})</span>
                              </p>
                              <div class="bg-slate-100 dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-700 p-2.5 space-y-1">
                                <div class="flex items-center gap-3">
                                  <span :class="[
                                    'inline-flex px-1.5 py-0.5 rounded text-xs font-bold',
                                    step.response.status_code >= 200 && step.response.status_code < 300 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' :
                                    step.response.status_code >= 400 ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' :
                                    'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                                  ]">{{ step.response.status_code }}</span>
                                  <span v-if="step.response.response_time_ms != null" class="text-xs text-slate-500 dark:text-slate-400">{{ step.response.response_time_ms }}ms</span>
                                </div>
                                <div v-if="step.response.headers && Object.keys(step.response.headers).length" class="mt-1">
                                  <p class="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">Headers</p>
                                  <div v-for="(v, k) in step.response.headers" :key="k" class="flex text-xs font-mono">
                                    <span class="text-slate-500 dark:text-slate-400 mr-1">{{ k }}:</span>
                                    <span class="text-slate-700 dark:text-slate-300">{{ v }}</span>
                                  </div>
                                </div>
                                <div v-if="step.response.body" class="mt-1">
                                  <p class="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">Body</p>
                                  <pre class="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 overflow-x-auto font-mono whitespace-pre-wrap max-h-60 overflow-y-auto">{{ formatJsonBody(step.response.body) }}</pre>
                                </div>
                              </div>
                            </div>
                            <!-- Screenshot -->
                            <div v-if="step.screenshot">
                              <p class="text-xs font-semibold text-red-700 dark:text-red-400 mb-1 uppercase tracking-wide">Failure Screenshot</p>
                              <img :src="step.screenshot" alt="Failure screenshot" class="max-w-full h-auto rounded-md border border-red-200 dark:border-red-800 shadow-sm max-h-80" />
                            </div>
                            <p v-if="!step.error && !step.screenshot && !step.request && !step.response" class="text-xs text-slate-500 dark:text-slate-400 italic">No additional debug information available.</p>
                          </div>
                        </td>
                      </tr>
                    </template>
                  </tbody>
                </table>
             </div>
             <div v-else class="flex items-center gap-2 text-sm text-slate-500 italic p-2 bg-slate-50 dark:bg-slate-800 rounded border border-dashed border-slate-300 dark:border-slate-700">
                <ArrowPathIcon class="h-4 w-4 animate-spin" />
                Waiting for steps...
             </div>
          </div>
        </div>

        <!-- Auth Blocked Warning Banner -->
        <div v-if="authBlockedWarning" class="mx-5 my-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 rounded-lg p-4">
          <div class="flex items-start gap-3">
            <ShieldExclamationIcon class="h-6 w-6 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <div class="flex-1 min-w-0">
              <h4 class="text-sm font-semibold text-amber-800 dark:text-amber-300">
                {{ authBlockedWarning.hasAuth ? 'Authentication required' : 'Missing variables' }}
              </h4>
              <p class="text-sm text-amber-700 dark:text-amber-400 mt-1">
                {{ authBlockedWarning.message || `Test "${authBlockedWarning.testCaseName}" was blocked because required variables are not configured.` }}
              </p>
              <div class="flex flex-wrap gap-1.5 mt-2">
                <span
                  v-for="mv in authBlockedWarning.missingVars"
                  :key="mv.name"
                  :class="[
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono font-medium',
                    mv.type === 'secret' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                  ]"
                >
                  <KeyIcon v-if="mv.type === 'secret'" class="h-3 w-3" />
                  {{ mv.name }}
                </span>
              </div>
              <p class="text-xs text-amber-600 dark:text-amber-500 mt-2">
                Configure these in the <strong>Variables</strong> tab of the test case, then retry.
              </p>
            </div>
            <button @click="authBlockedWarning = null" class="text-amber-500 hover:text-amber-700 dark:hover:text-amber-300 transition-colors">
              <XMarkIcon class="h-5 w-5" />
            </button>
          </div>
        </div>

        <EmptyState
          v-if="testRuns.length === 0"
          title="No test runs yet"
          description="Run your test suites to see results here."
          :icon="PlayIcon"
        />

        <ul v-else class="divide-y divide-slate-100 dark:divide-slate-700">
          <li v-for="run in filteredTestRuns" :key="run.id" class="px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
            <div @click="toggleRun(run.id)" class="flex items-center justify-between cursor-pointer group">
              <div class="flex items-center gap-4">
                <div :class="[
                  'h-10 w-10 rounded-full flex items-center justify-center transition-transform group-hover:scale-105',
                  run.status === 'passed' ? 'bg-emerald-100 dark:bg-emerald-900/40' :
                  run.status === 'failed' ? 'bg-red-100 dark:bg-red-900/40' :
                  run.status === 'running' ? 'bg-blue-100 dark:bg-blue-900/40' :
                  'bg-slate-100 dark:bg-slate-700'
                ]">
                  <CheckCircleIcon v-if="run.status === 'passed'" class="h-5 w-5 text-emerald-600" />
                  <XCircleIcon v-else-if="run.status === 'failed'" class="h-5 w-5 text-red-600" />
                  <ArrowPathIcon v-else-if="run.status === 'running'" class="h-5 w-5 text-blue-600 animate-spin" />
                  <MinusCircleIcon v-else class="h-5 w-5 text-slate-400" />
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <p class="text-sm font-medium text-slate-900 dark:text-white">Test Run</p>
                    <span class="text-xs text-slate-400 font-mono">#{{ run.id?.slice(-8) }}</span>
                    <Badge :variant="run.execution_mode === 'autonomous' ? 'purple' : run.execution_mode === 'repo_mode' ? 'secondary' : 'primary'">
                      {{ run.execution_mode === 'autonomous' ? '🤖 AI' : run.execution_mode === 'repo_mode' ? '⌨️ Repo' : '👤 Manual' }}
                    </Badge>
                  </div>
                  <div v-if="run.test_suite_name || run.test_case_name" class="flex items-center gap-1.5 mt-0.5">
                    <span v-if="run.test_suite_name" class="text-xs font-medium text-purple-600 dark:text-purple-400">{{ run.test_suite_name }}</span>
                    <span v-if="run.test_suite_name && run.test_case_name" class="text-xs text-slate-400">/</span>
                    <span v-if="run.test_case_name" class="text-xs font-medium text-slate-700 dark:text-slate-300">{{ run.test_case_name }}</span>
                  </div>
                  <div class="flex items-center gap-3 mt-0.5">
                    <span class="text-xs text-slate-500">
                      <CheckCircleIcon class="h-3 w-3 inline text-emerald-500 mr-0.5" />
                      {{ getRunStats(run).passed }} passed
                    </span>
                    <span class="text-xs text-slate-500">
                      <XCircleIcon class="h-3 w-3 inline text-red-500 mr-0.5" />
                      {{ getRunStats(run).failed }} failed
                    </span>
                    <span v-if="run.duration_ms" class="text-xs text-slate-500">
                      <ClockIcon class="h-3 w-3 inline mr-0.5" />
                      {{ (run.duration_ms / 1000).toFixed(1) }}s
                    </span>
                    <span v-if="run.started_at" class="text-xs text-slate-500">
                      <ClockIcon class="h-3 w-3 inline mr-0.5" />
                      Started {{ formatDateTime(run.started_at) }}
                    </span>
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-4">
                <Button v-if="run.status === 'running'" size="sm" variant="danger" @click.stop="stopRunningRun(run)">
                  <template #icon><StopIcon class="h-4 w-4" /></template>
                  Stop
                </Button>
                <StatusBadge :status="run.status" />
                <span class="text-xs text-slate-400 min-w-[120px] text-right">{{ formatRelativeTime(run.completed_at || run.started_at) }}</span>
                <ChevronDownIcon :class="['h-5 w-5 text-slate-400 transition-transform', expandedRun === run.id ? 'rotate-180' : '']" />
              </div>
            </div>

            <!-- Expanded Run Details -->
            <div v-if="expandedRun === run.id" class="mt-4 pl-14">
              <!-- Plan 03 Phase 2e — enterprise contributes run-detail tabs here
                   (e.g. the Cost tab driven by Browserbase + AI token spend).
                   Empty in an OSS deployment. -->
              <ExtensionSlot name="assure.test-run.tabs" :context="{ run, projectId }" />

              <!-- Failure Reason & Screenshot -->
              <div v-if="run.status === 'failed' && (run.error_message || run.results?.failure_reason)" class="mb-4 border border-red-200 dark:border-red-800 rounded-lg overflow-hidden bg-red-50 dark:bg-red-900/15">
                <div class="px-4 py-3 border-b border-red-200 dark:border-red-800">
                  <p class="text-sm font-semibold text-red-700 dark:text-red-400">Failure Reason</p>
                  <p class="text-sm text-red-600 dark:text-red-300 mt-1">{{ run.error_message || run.results?.failure_reason }}</p>
                </div>
                <div v-if="run.results?.failure_screenshot" class="px-4 py-3">
                  <p class="text-xs font-semibold text-red-700 dark:text-red-400 mb-2 uppercase tracking-wide">Failure Screenshot</p>
                  <img :src="run.results.failure_screenshot" alt="Failure screenshot" class="max-w-full h-auto rounded-md border border-red-200 dark:border-red-800 shadow-sm max-h-96" />
                </div>
              </div>

              <div v-if="loadingRunDetails === run.id" class="flex items-center gap-2 py-4 text-sm text-slate-500">
                <ArrowPathIcon class="h-4 w-4 animate-spin" />
                Loading run details...
              </div>
              <div v-else-if="run.results?.steps && run.results.steps.length > 0" class="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead class="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      <th class="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Step</th>
                      <th class="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Action</th>
                      <th class="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Description</th>
                      <th class="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody class="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-700">
                    <template v-for="(step, index) in run.results.steps" :key="index">
                      <!-- Setup info banner -->
                      <tr v-if="step.type === 'setup_info'">
                        <td colspan="4" class="px-3 py-2">
                          <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-800/60 rounded border border-dashed border-slate-300 dark:border-slate-600 px-3 py-1.5">
                            <InformationCircleIcon class="h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
                            {{ step.description }}
                          </div>
                        </td>
                      </tr>
                      <tr v-else class="text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td class="px-4 py-2 text-slate-500 w-12 text-center">{{ index + 1 }}</td>
                        <td class="px-4 py-2">
                          <span :class="[
                            'inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide',
                            step.type === 'test' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' :
                            step.action?.startsWith('api_') ? 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300' :
                            step.action?.startsWith('extract') ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300' :
                            step.action?.startsWith('assert') ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' :
                            (step.type === 'unresolved_helper' || step.type === 'helper_call') ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' :
                            step.type === 'network_route' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' :
                            'font-mono text-purple-600 dark:text-purple-400'
                          ]">{{ step.type === 'test' ? 'spec' : (step.action || step.type) }}</span>
                          <span v-if="step.metadata?.ai_expanded" class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300" :title="'AI-expanded from ' + step.metadata.ai_source + ' (confidence: ' + step.metadata.ai_confidence + '%)'">AI</span>
                          <span v-if="step.metadata?.non_executable" class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" title="This step cannot be executed as a UI action">&#9888; Non-executable</span>
                        </td>
                        <td class="px-4 py-2 text-slate-700 dark:text-slate-300">
                          {{ step.description || '-' }}
                          <div v-if="step.metadata?.source_file" class="mt-0.5 text-[10px] font-mono text-slate-400 dark:text-slate-500 truncate max-w-[300px]" :title="step.metadata.source_file + (step.metadata.class_name ? ' → ' + step.metadata.class_name + '.' + step.metadata.method_name + '()' : '')">
                            <template v-if="step.metadata.class_name">{{ step.metadata.source_file }} → {{ step.metadata.class_name }}.{{ step.metadata.method_name }}()</template>
                            <template v-else>{{ step.metadata.source_file }}</template>
                          </div>
                        </td>
                        <td class="px-4 py-2">
                          <div class="flex items-center gap-2">
                            <StatusBadge :status="step.status || 'pending'" :show-dot="false" />
                            <button v-if="step.status === 'failed' || step.output || step.response || step.request || step.api_error_message" @click="expandedRunStepKey = expandedRunStepKey === `${run.id}-${index}` ? null : `${run.id}-${index}`" class="ml-1 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-300 underline decoration-dotted cursor-pointer transition-colors">
                              {{ expandedRunStepKey === `${run.id}-${index}` ? 'Hide' : 'Details' }}
                            </button>
                          </div>
                        </td>
                      </tr>
                      <tr v-if="expandedRunStepKey === `${run.id}-${index}`">
                        <td colspan="4" :class="['px-4 py-3 border-l-4', step.status === 'failed' ? 'bg-red-50 dark:bg-red-900/15 border-red-400 dark:border-red-600' : 'bg-slate-50 dark:bg-slate-800/60 border-teal-400 dark:border-teal-600']">
                          <div class="space-y-3">
                            <!-- API Error hint -->
                            <div v-if="step.api_error_message" class="flex items-start gap-2 p-2.5 rounded-md border" :class="step.error_type === 'assertion_error' ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'">
                              <ExclamationTriangleIcon :class="['h-4 w-4 flex-shrink-0 mt-0.5', step.error_type === 'assertion_error' ? 'text-red-500' : 'text-amber-500']" />
                              <div>
                                <p :class="['text-xs font-semibold uppercase tracking-wide mb-0.5', step.error_type === 'assertion_error' ? 'text-red-700 dark:text-red-400' : 'text-amber-700 dark:text-amber-400']">
                                  {{ step.error_type === 'assertion_error' ? 'Assertion Failed' : step.error_type === 'api_error' ? 'API Error' : 'Error' }}
                                </p>
                                <p :class="['text-xs', step.error_type === 'assertion_error' ? 'text-red-600 dark:text-red-300' : 'text-amber-600 dark:text-amber-300']">{{ step.api_error_message }}</p>
                              </div>
                            </div>
                            <div v-if="step.error && !step.api_error_message">
                              <p class="text-xs font-semibold text-red-700 dark:text-red-400 mb-1 uppercase tracking-wide">Error Trace</p>
                              <pre class="text-xs text-red-600 dark:text-red-300 bg-red-100 dark:bg-red-900/30 p-2.5 rounded-md overflow-x-auto font-mono whitespace-pre-wrap border border-red-200 dark:border-red-800">{{ step.error }}</pre>
                            </div>
                            <!-- Playwright CLI Output -->
                            <div v-if="step.output && !step.error">
                              <p class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 uppercase tracking-wide">Playwright Output</p>
                              <pre class="text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/50 p-2.5 rounded-md overflow-x-auto font-mono whitespace-pre-wrap border border-slate-200 dark:border-slate-700 max-h-60 overflow-y-auto">{{ step.output }}</pre>
                            </div>
                            <!-- API Request Details -->
                            <div v-if="step.request">
                              <p class="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-1 uppercase tracking-wide">Request</p>
                              <div class="bg-slate-100 dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-700 p-2.5 space-y-1">
                                <div class="flex items-center gap-2">
                                  <span class="inline-flex px-1.5 py-0.5 rounded text-xs font-bold uppercase bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">{{ step.request.method }}</span>
                                  <span class="text-xs font-mono text-slate-700 dark:text-slate-300 break-all">{{ step.request.url }}</span>
                                </div>
                                <div v-if="step.request.headers && Object.keys(step.request.headers).length" class="mt-1">
                                  <p class="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">Headers</p>
                                  <div v-for="(v, k) in step.request.headers" :key="k" class="flex text-xs font-mono">
                                    <span class="text-slate-500 dark:text-slate-400 mr-1">{{ k }}:</span>
                                    <span class="text-slate-700 dark:text-slate-300">{{ v }}</span>
                                  </div>
                                </div>
                                <div v-if="step.request.body" class="mt-1">
                                  <p class="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">Body</p>
                                  <pre class="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 overflow-x-auto font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">{{ formatJsonBody(step.request.body) }}</pre>
                                </div>
                              </div>
                            </div>
                            <!-- API Response Details -->
                            <div v-if="step.response">
                              <p class="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-1 uppercase tracking-wide">
                                Response
                                <span v-if="step.ref_step" class="ml-1 text-[10px] font-normal text-slate-400">(from step #{{ step.ref_step }})</span>
                              </p>
                              <div class="bg-slate-100 dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-700 p-2.5 space-y-1">
                                <div class="flex items-center gap-3">
                                  <span :class="[
                                    'inline-flex px-1.5 py-0.5 rounded text-xs font-bold',
                                    step.response.status_code >= 200 && step.response.status_code < 300 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' :
                                    step.response.status_code >= 400 ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' :
                                    'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                                  ]">{{ step.response.status_code }}</span>
                                  <span v-if="step.response.response_time_ms != null" class="text-xs text-slate-500 dark:text-slate-400">{{ step.response.response_time_ms }}ms</span>
                                </div>
                                <div v-if="step.response.body" class="mt-1">
                                  <p class="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">Body</p>
                                  <pre class="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 overflow-x-auto font-mono whitespace-pre-wrap max-h-60 overflow-y-auto">{{ formatJsonBody(step.response.body) }}</pre>
                                </div>
                              </div>
                            </div>
                            <div v-if="step.screenshot">
                              <p class="text-xs font-semibold text-red-700 dark:text-red-400 mb-1 uppercase tracking-wide">Failure Screenshot</p>
                              <img :src="step.screenshot" alt="Failure screenshot" class="max-w-full h-auto rounded-md border border-red-200 dark:border-red-800 shadow-sm max-h-80" />
                            </div>
                          </div>
                        </td>
                      </tr>
                    </template>
                  </tbody>
                </table>
              </div>
              <p v-else class="text-sm text-slate-500 italic p-2">No step details available.</p>
            </div>
          </li>
        </ul>
      </Card>
      
      <!-- Pagination Controls for Test Runs -->
      <div v-if="testRuns.length > 0 || currentPage > 1" class="mt-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-5 py-3.5">
        <!-- Mobile pagination -->
        <div class="flex justify-between sm:hidden">
          <button
            :disabled="currentPage === 1"
            @click="changePage(currentPage - 1)"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            :class="currentPage === 1 ? 'text-slate-400 bg-slate-100 dark:bg-slate-800' : 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'"
          >
            <ChevronLeftIcon class="h-4 w-4" />
            Previous
          </button>
          <span class="inline-flex items-center px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white">
            Page {{ currentPage }}
          </span>
          <button
            :disabled="!hasMoreRuns"
            @click="changePage(currentPage + 1)"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            :class="!hasMoreRuns ? 'text-slate-400 bg-slate-100 dark:bg-slate-800' : 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'"
          >
            Next
            <ChevronRightIcon class="h-4 w-4" />
          </button>
        </div>

        <!-- Desktop pagination -->
        <div class="hidden sm:flex sm:items-center sm:justify-between">
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Page <span class="font-semibold text-slate-900 dark:text-white">{{ currentPage }}</span>
          </p>
          <div class="flex items-center gap-2">
            <button
              @click="changePage(currentPage - 1)"
              :disabled="currentPage === 1"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
              :class="currentPage === 1
                ? 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-600 bg-slate-50 dark:bg-slate-800/50'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:border-purple-300 dark:hover:border-purple-700 hover:text-purple-700 dark:hover:text-purple-400'"
            >
              <ChevronLeftIcon class="h-4 w-4" />
              Previous
            </button>
            <div class="flex items-center justify-center min-w-[2.5rem] h-9 px-3 rounded-lg bg-purple-50 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-800">
              <span class="text-sm font-bold text-purple-700 dark:text-purple-400">{{ currentPage }}</span>
            </div>
            <button
              @click="changePage(currentPage + 1)"
              :disabled="!hasMoreRuns"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
              :class="!hasMoreRuns
                ? 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-600 bg-slate-50 dark:bg-slate-800/50'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:border-purple-300 dark:hover:border-purple-700 hover:text-purple-700 dark:hover:text-purple-400'"
            >
              Next
              <ChevronRightIcon class="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      </template>

      <!-- Agent Testing tab (panel hides itself when the backend doesn't support it) -->
      <AgentQAPanel v-else-if="activeTab === 'agents'" :project-id="projectId" />

      <!-- Policy Hub tab (Track B; panel hides itself on non-Postgres backends) -->
      <PolicyHubPanel v-else-if="activeTab === 'policy'" :project-id="projectId" />
    </template>

    <!-- Create Suite Modal -->
    <TransitionRoot as="template" :show="showCreateSuiteModal">
      <Dialog as="div" class="relative z-50" @close="showCreateSuiteModal = false">
        <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0" enter-to="opacity-100" leave="ease-in duration-200" leave-from="opacity-100" leave-to="opacity-0">
          <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
        </TransitionChild>

        <div class="fixed inset-0 z-10 overflow-y-auto">
          <div class="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95" enter-to="opacity-100 translate-y-0 sm:scale-100" leave="ease-in duration-200" leave-from="opacity-100 translate-y-0 sm:scale-100" leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95">
              <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-lg">
                <div class="bg-gradient-to-r from-slate-700 to-slate-800 px-6 py-5">
                  <div class="flex items-center gap-4">
                    <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
                      <FolderIcon class="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <DialogTitle as="h3" class="text-lg font-semibold text-white">Create Test Suite</DialogTitle>
                      <p class="mt-0.5 text-sm text-slate-300">Organize related tests together</p>
                    </div>
                  </div>
                </div>

                <form @submit.prevent="createSuite" class="px-6 py-5">
                  <div class="space-y-4">
                    <div>
                      <label for="suiteName" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Suite Name <span class="text-red-500">*</span></label>
                      <input type="text" id="suiteName" v-model="newSuite.name" required class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500" placeholder="e.g., Authentication Tests" />
                    </div>
                    <div>
                      <label for="suiteDescription" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
                      <textarea id="suiteDescription" v-model="newSuite.description" rows="3" class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500 resize-none" placeholder="Describe what this test suite covers..."></textarea>
                    </div>
                  </div>
                  <div class="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <Button variant="secondary" @click="showCreateSuiteModal = false">Cancel</Button>
                    <Button variant="primary" type="submit" :loading="creatingSuite">{{ creatingSuite ? 'Creating...' : 'Create Suite' }}</Button>
                  </div>
                </form>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </TransitionRoot>

    <!-- Manual Create Test Modal -->
    <TransitionRoot as="template" :show="showManualCreateModal">
      <Dialog as="div" class="relative z-50" @close="showManualCreateModal = false">
        <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0" enter-to="opacity-100" leave="ease-in duration-200" leave-from="opacity-100" leave-to="opacity-0">
          <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
        </TransitionChild>

        <div class="fixed inset-0 z-10 overflow-y-auto">
          <div class="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95" enter-to="opacity-100 translate-y-0 sm:scale-100" leave="ease-in duration-200" leave-from="opacity-100 translate-y-0 sm:scale-100" leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95">
              <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-2xl">
                <div class="bg-gradient-to-r from-slate-700 to-slate-600 px-6 py-5">
                  <div class="flex items-center gap-4">
                    <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20">
                      <DocumentTextIcon class="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <DialogTitle as="h3" class="text-lg font-semibold text-white">Create Test Case</DialogTitle>
                      <p class="mt-0.5 text-sm text-slate-300">Create a blank test case — add steps manually or use recording</p>
                    </div>
                  </div>
                </div>

                <form @submit.prevent="createManualTest" class="px-6 py-5">
                  <div class="space-y-4">
                    <div class="grid grid-cols-2 gap-4">
                      <div>
                        <label for="manualTestSuite" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Test Suite <span class="text-red-500">*</span></label>
                        <select id="manualTestSuite" v-model="manualTestRequest.suite_id" required class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500">
                          <option value="">Select a suite...</option>
                          <option v-for="suite in suites" :key="suite.id" :value="suite.id">{{ suite.name }}</option>
                        </select>
                      </div>
                      <div>
                        <label for="manualPriority" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Priority</label>
                        <select id="manualPriority" v-model="manualTestRequest.priority" class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500">
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label for="manualTestName" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Test Name <span class="text-red-500">*</span></label>
                      <input type="text" id="manualTestName" v-model="manualTestRequest.test_name" required class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500" placeholder="e.g., Login with valid credentials" />
                    </div>
                    <div>
                      <label for="manualDescription" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
                      <textarea id="manualDescription" v-model="manualTestRequest.description" rows="3" class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500 resize-none" placeholder="Optional description of what this test covers..."></textarea>
                    </div>
                    <div class="rounded-lg bg-slate-50 dark:bg-slate-900/50 px-4 py-3">
                      <p class="text-xs text-slate-500 dark:text-slate-400">This will create a test case with no steps. You can then add steps manually or use the recorder to capture browser interactions.</p>
                    </div>
                  </div>
                  <div class="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <Button variant="secondary" @click="showManualCreateModal = false">Cancel</Button>
                    <Button variant="primary" type="submit" :loading="creatingManualTest" :disabled="!manualTestRequest.suite_id || !manualTestRequest.test_name">
                      <template #icon v-if="!creatingManualTest"><PlusIcon class="h-4 w-4" /></template>
                      {{ creatingManualTest ? 'Creating...' : 'Create Test' }}
                    </Button>
                  </div>
                </form>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </TransitionRoot>

    <!-- Generate Test Modal -->
    <TransitionRoot as="template" :show="showGenerateModal">
      <Dialog as="div" class="relative z-50" @close="showGenerateModal = false">
        <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0" enter-to="opacity-100" leave="ease-in duration-200" leave-from="opacity-100" leave-to="opacity-0">
          <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
        </TransitionChild>

        <div class="fixed inset-0 z-10 overflow-y-auto">
          <div class="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95" enter-to="opacity-100 translate-y-0 sm:scale-100" leave="ease-in duration-200" leave-from="opacity-100 translate-y-0 sm:scale-100" leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95">
              <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-2xl">
                <div class="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-5">
                  <div class="flex items-center gap-4">
                    <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20">
                      <SparklesIcon class="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <DialogTitle as="h3" class="text-lg font-semibold text-white">Generate Test with AI</DialogTitle>
                      <p class="mt-0.5 text-sm text-purple-100">Describe what you want to test and we'll create the code</p>
                    </div>
                  </div>
                </div>

                <form @submit.prevent="generateTest" class="px-6 py-5">
                  <div class="space-y-4">
                    <div class="grid grid-cols-2 gap-4">
                      <div>
                        <label for="testSuite" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Test Suite <span class="text-red-500">*</span></label>
                        <select id="testSuite" v-model="generateRequest.suite_id" required class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500">
                          <option value="">Select a suite...</option>
                          <option v-for="suite in suites" :key="suite.id" :value="suite.id">{{ suite.name }}</option>
                        </select>
                      </div>
                      <div>
                        <label for="priority" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Priority</label>
                        <select id="priority" v-model="generateRequest.priority" class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500">
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label for="testName" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Test Name</label>
                      <input type="text" id="testName" v-model="generateRequest.test_name" class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500" placeholder="e.g., should login successfully with valid credentials" />
                    </div>
                    <div>
                      <label for="prompt" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Describe the Test <span class="text-red-500">*</span></label>
                      <textarea id="prompt" v-model="generateRequest.prompt" required rows="4" class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500 resize-none" placeholder="e.g., Test that a user can log in with a valid email and password..."></textarea>
                      <p class="mt-1.5 text-xs text-slate-500">Be specific about user actions, expected results, and any assertions</p>
                    </div>
                  </div>
                  <div class="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <Button variant="secondary" @click="showGenerateModal = false">Cancel</Button>
                    <Button variant="purple" type="submit" :loading="generating" :disabled="!generateRequest.suite_id">
                      <template #icon v-if="!generating"><SparklesIcon class="h-4 w-4" /></template>
                      {{ generating ? 'Generating...' : 'Generate Test' }}
                    </Button>
                  </div>
                </form>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </TransitionRoot>


    <TransitionRoot as="template" :show="showCodeModal">
      <Dialog as="div" class="relative z-50" @close="showCodeModal = false">
        <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0" enter-to="opacity-100" leave="ease-in duration-200" leave-from="opacity-100" leave-to="opacity-0">
          <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
        </TransitionChild>
        <div class="fixed inset-0 z-10 overflow-y-auto">
          <div class="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95" enter-to="opacity-100 translate-y-0 sm:scale-100" leave="ease-in duration-200" leave-from="opacity-100 translate-y-0 sm:scale-100" leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95">
              <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-3xl">
                <div class="bg-slate-800 px-6 py-4 flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <div class="h-8 w-8 rounded-lg bg-slate-700 flex items-center justify-center">
                      <CodeBracketIcon class="h-4 w-4 text-slate-300" />
                    </div>
                    <div>
                      <DialogTitle as="h3" class="text-base font-semibold text-white">{{ selectedTestCase?.name }}</DialogTitle>
                      <p class="text-xs text-slate-400">Playwright Test Code</p>
                    </div>
                  </div>
                  <button @click="showCodeModal = false" class="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
                    <XMarkIcon class="h-5 w-5" />
                  </button>
                </div>
                <div class="bg-slate-900 p-5 overflow-x-auto max-h-[60vh]">
                  <pre class="text-sm text-slate-100 font-mono leading-relaxed"><code>{{ selectedTestCase?.generated_code || '// No code generated yet' }}</code></pre>
                </div>
                <div class="bg-slate-800 px-6 py-4 flex items-center justify-end gap-3">
                  <Button variant="secondary" @click="copyCode" class="!bg-slate-700 !text-slate-200 hover:!bg-slate-600">
                    <template #icon><ClipboardDocumentIcon class="h-4 w-4" /></template>
                    Copy Code
                  </Button>
                  <Button variant="primary" @click="showCodeModal = false">Close</Button>
                </div>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </TransitionRoot>
    <!-- Import Playwright Script Modal -->
    <TransitionRoot as="template" :show="showImportModal">
      <Dialog as="div" class="relative z-50" @close="showImportModal = false">
        <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0" enter-to="opacity-100" leave="ease-in duration-200" leave-from="opacity-100" leave-to="opacity-0">
          <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
        </TransitionChild>

        <div class="fixed inset-0 z-10 overflow-y-auto">
          <div class="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95" enter-to="opacity-100 translate-y-0 sm:scale-100" leave="ease-in duration-200" leave-from="opacity-100 translate-y-0 sm:scale-100" leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95">
              <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-2xl">
                <div class="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-5">
                  <div class="flex items-center gap-4">
                    <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
                      <ArrowUpTrayIcon class="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <DialogTitle as="h3" class="text-lg font-semibold text-white">Import Playwright Script</DialogTitle>
                      <p class="mt-0.5 text-sm text-blue-100">Upload a .spec.ts or .test.ts file to convert into test suites &amp; cases</p>
                    </div>
                  </div>
                </div>

                <div class="px-6 py-5">
                  <!-- File Upload Area -->
                  <div
                    class="relative border-2 border-dashed rounded-xl p-8 text-center transition-colors"
                    :class="importDragOver ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20' : 'border-slate-300 dark:border-slate-600 hover:border-purple-400'"
                    @dragover.prevent="importDragOver = true"
                    @dragleave.prevent="importDragOver = false"
                    @drop.prevent="handleImportDrop"
                  >
                    <ArrowUpTrayIcon class="h-10 w-10 mx-auto text-slate-400 dark:text-slate-500 mb-3" />
                    <p class="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Drag &amp; drop your Playwright test file here
                    </p>
                    <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">or</p>
                    <label class="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg cursor-pointer hover:bg-purple-700 transition-colors">
                      <ArrowUpTrayIcon class="h-4 w-4" />
                      Choose File
                      <input type="file" class="hidden" accept=".ts,.js,.spec.ts,.test.ts,.spec.js,.test.js" @change="handleImportFileSelect" />
                    </label>
                    <p class="text-xs text-slate-400 mt-3">Supports .spec.ts, .test.ts, .spec.js, .test.js files</p>
                  </div>

                  <!-- Selected File Info -->
                  <div v-if="importFile" class="mt-4 bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-3">
                        <div class="h-10 w-10 bg-blue-100 dark:bg-blue-900/40 rounded-lg flex items-center justify-center">
                          <DocumentTextIcon class="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                          <p class="text-sm font-medium text-slate-900 dark:text-white">{{ importFile.name }}</p>
                          <p class="text-xs text-slate-500">{{ (importFile.size / 1024).toFixed(1) }} KB</p>
                        </div>
                      </div>
                      <button @click="importFile = null; importFileContent = ''" class="text-slate-400 hover:text-red-500 transition-colors">
                        <XMarkIcon class="h-5 w-5" />
                      </button>
                    </div>

                    <!-- Preview -->
                    <div class="mt-3">
                      <p class="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Preview:</p>
                      <pre class="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 rounded-lg p-3 max-h-48 overflow-auto border border-slate-200 dark:border-slate-700 font-mono">{{ importFileContent.slice(0, 2000) }}{{ importFileContent.length > 2000 ? '\n...truncated' : '' }}</pre>
                    </div>
                  </div>

                  <!-- Or Paste Content -->
                  <div class="mt-4">
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Or paste script content directly</label>
                    <textarea
                      v-model="importPastedContent"
                      rows="6"
                      class="block w-full rounded-lg border-0 py-2.5 px-3 text-xs font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-purple-500 resize-none"
                      placeholder="import { test, expect } from '@playwright/test';&#10;&#10;test.describe('My Suite', () => {&#10;  test('my test', async ({ page }) => {&#10;    await page.goto('https://example.com');&#10;    ...&#10;  });&#10;});"
                    ></textarea>
                  </div>

                  <!-- Import Result -->
                  <div v-if="importResult" class="mt-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-4">
                    <div class="flex items-center gap-2 mb-2">
                      <CheckCircleIcon class="h-5 w-5 text-emerald-600" />
                      <p class="text-sm font-semibold text-emerald-800 dark:text-emerald-300">Import Successful!</p>
                    </div>
                    <div class="flex gap-4 text-sm text-emerald-700 dark:text-emerald-400">
                      <span>{{ importResult.suites?.length || 0 }} suite(s)</span>
                      <span>{{ importResult.test_cases || 0 }} test case(s)</span>
                      <span>{{ importResult.steps || 0 }} step(s)</span>
                    </div>
                  </div>

                  <!-- Import Error -->
                  <div v-if="importError" class="mt-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <div class="flex items-center gap-2">
                      <XCircleIcon class="h-5 w-5 text-red-600" />
                      <p class="text-sm text-red-800 dark:text-red-300">{{ importError }}</p>
                    </div>
                  </div>
                </div>

                <div class="px-6 py-4 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-700">
                  <Button variant="secondary" @click="closeImportModal">{{ importResult ? 'Done' : 'Cancel' }}</Button>
                  <Button
                    v-if="!importResult"
                    variant="primary"
                    :loading="importing"
                    :disabled="!importFileContent && !importPastedContent"
                    @click="doImport"
                  >
                    {{ importing ? 'Importing...' : 'Import Script' }}
                  </Button>
                </div>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </TransitionRoot>

    <!-- Confirmation Modal -->
    <ConfirmationModal
      :show="showConfirmationModal"
      :title="confirmationConfig.title"
      :message="confirmationConfig.message"
      :confirm-text="confirmationConfig.confirmText"
      :type="confirmationConfig.type"
      :loading="confirmationConfig.loading"
      @close="closeConfirmationModal"
      @confirm="handleConfirmation"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import {
  ArrowLeftIcon,
  PlusIcon,
  BeakerIcon,
  FolderIcon,
  DocumentTextIcon,
  SparklesIcon,
  ArrowDownTrayIcon,
  PlayIcon,
  CheckCircleIcon,
  XCircleIcon,
  MinusCircleIcon,
  XMarkIcon,
  ArrowPathIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  ChevronDownIcon,
  GlobeAltIcon,
  CommandLineIcon,
  CpuChipIcon,
  ShieldCheckIcon,
  CodeBracketIcon,
  CodeBracketSquareIcon,
  ArrowTopRightOnSquareIcon,
  EyeIcon,
  EyeSlashIcon,
  ClockIcon,
  ClipboardDocumentIcon,
  BoltIcon,
  CursorArrowRaysIcon,
  ComputerDesktopIcon,
  TrashIcon,
  StopIcon,
  ExclamationTriangleIcon,
  ArrowUpTrayIcon,
  ShieldExclamationIcon,
  KeyIcon,
  InformationCircleIcon,
} from '@heroicons/vue/24/outline'
import { PageHeader, Card, Button, Badge, StatusBadge, EmptyState, LoadingSpinner, ConfirmationModal } from '@/components/common'
import StepEditor from '@/components/StepEditor.vue'
import CodeWorkspace from '@/components/CodeWorkspace.vue'
import AgentQAPanel from '@/components/AgentQAPanel.vue'
import PolicyHubPanel from '@/components/PolicyHubPanel.vue'
import { assureApi } from '@/services/assureApi'
import { usePermissions } from '@/composables/usePermissions'
// Plan 03 Phase 2e — extension seam for enterprise overlays.
import { ExtensionSlot } from '@plate/shell-sdk'
import { INLINE_ENTERPRISE_UI } from '@/config/featureFlags'

// Setup permissions
const { canCreateTest, canUpdateTest, canDeleteTest, canTriggerTestRun, isEditor } = usePermissions()

const route = useRoute()
const router = useRouter()

// ── Sub-tabs: Web Tests / Agent Testing / Policy Hub (deep-linkable via ?tab=) ──
const projectTabs = [
  { key: 'tests', label: 'Web Tests', icon: CommandLineIcon },
  { key: 'agents', label: 'Agent Testing', icon: CpuChipIcon, sparkle: true },
  { key: 'policy', label: 'Policy Hub', icon: ShieldCheckIcon, sparkle: true },
]
const activeTab = ref(['agents', 'policy'].includes(route.query.tab) ? route.query.tab : 'tests')

function switchTab(key) {
  activeTab.value = key
  router.replace({ query: { ...route.query, tab: key === 'tests' ? undefined : key } })
}
const projectId = ref(route.params.id)

// Data
const project = ref(null)
const suites = ref([])
const testCases = ref([])
const testRuns = ref([])
const loading = ref(true)
const loadingTestCases = ref(false)
const creatingSuite = ref(false)
const generating = ref(false)

// UI State
const showCreateSuiteModal = ref(false)
const showGenerateModal = ref(false)
const showManualCreateModal = ref(false)
const showImportModal = ref(false)
const creatingManualTest = ref(false)
const showCodeModal = ref(false)
const showConfirmationModal = ref(false)

// ── Code Workspace ─────────────────────────────────────────────
const showRepoView = ref(false)
const confirmationConfig = ref({
  title: '',
  message: '',
  confirmText: 'Confirm',
  type: 'danger',
  loading: false,
  action: null
})
const expandedSuite = ref(null)
const expandedTestCase = ref(null)
const expandedRun = ref(null)
const expandedRunStepKey = ref(null)
const selectedTestCase = ref(null)

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(5)
const hasMoreRuns = ref(false)

// Execution state
const browserType = ref('local')
const interStepDelayMs = ref(1000)
const analyzing = ref(false)
const runningAllTests = ref(false)
const executingSuite = ref(null)
const executingTestCase = ref(null)
const executingAutonomous = ref(null)
const executingWorkspace = ref(false) // true while a Repo View (workspace) run streams live steps
const executingTestCaseName = ref('')
const browserSession = ref(null)
const latestReasoning = ref('')
const isThinking = ref(false)
const testRunFilter = ref('all')
const aiSuggestions = ref([])
const liveRunSteps = ref([])
// Live steps stream in completion order, interleaved across parallel specs.
// Group them by spec (the part of the description before " › ") so the live
// table matches the spec-grouped layout of the final result table. Group order
// follows first appearance; within a group, arrival (execution) order is kept.
const liveStepsOrdered = computed(() => {
  const groups = new Map()
  for (const s of liveRunSteps.value) {
    const desc = typeof s.description === 'string' ? s.description : ''
    const key = desc.includes(' › ') ? desc.split(' › ')[0] : desc
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(s)
  }
  return Array.from(groups.values()).flat()
})
const isLiveRunExpanded = ref(true)
const activeRunId = ref(null)
const expandedStepIndex = ref(null)
const authBlockedWarning = ref(null)
const executionStartTime = ref(null)
const elapsedTime = ref('0:00')
let pollTimer = null
let elapsedTimer = null
let workspacePollTimer = null
let autonomousAbortController = null
const workspaceLiveStats = ref({ passed: 0, failed: 0 })
let sseEventSource = null  // SSE connection for real-time updates

// Forms
const newSuite = ref({ name: '', description: '', status: 'draft' })
const generateRequest = ref({ suite_id: '', test_name: '', prompt: '', priority: 'medium' })
const manualTestRequest = ref({ suite_id: '', test_name: '', description: '', priority: 'medium' })

// Import state
const importFile = ref(null)
const importFileContent = ref('')
const importPastedContent = ref('')
const importDragOver = ref(false)
const importing = ref(false)
const importResult = ref(null)
const importError = ref(null)

// Computed
const totalTestCases = computed(() => suites.value.reduce((acc, s) => acc + (s.test_count || 0), 0))
const passedRuns = computed(() => testRuns.value.filter(r => r.status === 'passed').length)
const failedRuns = computed(() => testRuns.value.filter(r => r.status === 'failed').length)

const filteredTestRuns = computed(() => {
  let runs = testRuns.value
  // Hide the currently-active run from the history list while it's displayed in
  // the Live Test Run panel above — otherwise it appears twice.
  const isRunningLive = executingTestCase.value || executingAutonomous.value || executingSuite.value
  if (isRunningLive && activeRunId.value) {
    runs = runs.filter(r => r.id !== activeRunId.value)
  }
  if (testRunFilter.value === 'all') return runs
  return runs.filter(run => {
    if (testRunFilter.value === 'autonomous') return run.execution_mode === 'autonomous'
    if (testRunFilter.value === 'manual') return run.execution_mode === 'manual' || !run.execution_mode
    return true
  })
})

// API Calls
const fetchProject = async () => {
  try {
    project.value = await assureApi.getTestProject(projectId.value)
  } catch (error) {
    console.error('Failed to fetch project:', error)
  }
}

const fetchSuites = async () => {
  try {
    suites.value = await assureApi.listTestSuites(projectId.value)
  } catch (error) {
    console.error('Failed to fetch suites:', error)
  }
}

const fetchTestCases = async (suiteId) => {
  loadingTestCases.value = true
  try {
    testCases.value = await assureApi.listTestCases(suiteId)
  } catch (error) {
    console.error('Failed to fetch test cases:', error)
  } finally {
    loadingTestCases.value = false
  }
}

const changePage = (newPage) => {
  if (newPage < 1) return
  currentPage.value = newPage
  fetchTestRuns()
}

// ── Workspace run event handlers ──────────────────────────────────────────────
function onWorkspaceRunStarted() {
  workspaceLiveStats.value = { passed: 0, failed: 0 }
  // Drive the Live Run panel (it renders liveRunSteps) for the workspace run,
  // and clear any prior steps so this run starts fresh.
  executingWorkspace.value = true
  liveRunSteps.value = []
  fetchTestRuns()
  if (!workspacePollTimer) {
    workspacePollTimer = setInterval(fetchTestRuns, 4000)
  }
}

// Each per-action step the workspace run reporter emits (via the run's SSE
// step_complete events, forwarded by CodeWorkspace). Dedup by step_number; the
// liveStepsOrdered computed groups them by spec for display.
function onWorkspaceRunStep(step) {
  if (!step) return
  const idx = liveRunSteps.value.findIndex(s => s.step_number === step.step_number)
  if (idx >= 0) liveRunSteps.value[idx] = step
  else liveRunSteps.value.push(step)
}

function onWorkspaceRunEnded() {
  if (workspacePollTimer) {
    clearInterval(workspacePollTimer)
    workspacePollTimer = null
  }
  executingWorkspace.value = false
  workspaceLiveStats.value = { passed: 0, failed: 0 }
  setTimeout(fetchTestRuns, 500)
}

function onWorkspaceRunProgress(stats) {
  workspaceLiveStats.value = stats
  // Push live counts into the currently-running repo_mode record so the list
  // shows progress without waiting for the next poll.
  const live = testRuns.value.find(r => r.status === 'running' && r.execution_mode === 'repo_mode')
  if (live) {
    if (!live.results) live.results = {}
    live.results.passed_tests = stats.passed
    live.results.failed_tests = stats.failed
  }
}

const fetchTestRuns = async () => {
  try {
    const runs = await assureApi.listTestRuns(projectId.value, currentPage.value, itemsPerPage.value)
    // Check if we received full page, implying more results might exist
    // Note: To do this accurately, we ideally need total count or fetch limit+1
    // For now, assume if we got 'itemsPerPage' items, there might be more.
    hasMoreRuns.value = runs && runs.length === itemsPerPage.value
    
    testRuns.value = (Array.isArray(runs) ? runs : []).sort((a, b) => {
      const aRunning = a.status === 'running' ? 1 : 0
      const bRunning = b.status === 'running' ? 1 : 0
      if (aRunning !== bRunning) return bRunning - aRunning
      const timeA = new Date(a.completed_at || a.started_at || 0).getTime()
      const timeB = new Date(b.completed_at || b.started_at || 0).getTime()
      return timeB - timeA
    })

    // Reapply in-flight live counts so polls don't flash "0 passed / 0 failed"
    // while a workspace run is still streaming ✓/✗ lines.
    if (workspaceLiveStats.value.passed > 0 || workspaceLiveStats.value.failed > 0) {
      const live = testRuns.value.find(r => r.status === 'running' && r.execution_mode === 'repo_mode')
      if (live) {
        if (!live.results) live.results = {}
        live.results.passed_tests = workspaceLiveStats.value.passed
        live.results.failed_tests = workspaceLiveStats.value.failed
      }
    }

    // Check for any currently running test and restore UI state
    const activeRun = testRuns.value.find(r => r.status === 'running')
    if (activeRun && !activeRunId.value) {
      console.log('Restoring active test run state:', activeRun.id)
      activeRunId.value = activeRun.id
      
      // Restore execution mode state
      if (activeRun.execution_mode === 'autonomous') {
        executingAutonomous.value = activeRun.test_case_id
        isThinking.value = true
        latestReasoning.value = 'Resuming session surveillance...'
      } else {
        executingTestCase.value = activeRun.test_case_id
      }

      // Restore browser session placeholder (assumed local for now if not present)
      if (!browserSession.value) {
        browserSession.value = { 
          is_local: true, 
          status: 'running',
          id: activeRun.session_id 
        }
      }

      // Restore timer
      if (activeRun.started_at) {
        executionStartTime.value = new Date(activeRun.started_at).getTime()
        startElapsedTimer()
      }

      // Resume polling
      startRunPolling(activeRun.id)
    }
  } catch (error) {
    console.error('Failed to fetch test runs:', error)
  }
}

// Actions
const toggleSuiteExpand = async (suite) => {
  if (expandedSuite.value === suite.id) {
    expandedSuite.value = null
    testCases.value = []
  } else {
    expandedSuite.value = suite.id
    await fetchTestCases(suite.id)
  }
}

const toggleTestCaseExpand = (testCase) => {
  expandedTestCase.value = expandedTestCase.value === testCase.id ? null : testCase.id
}

const onStepsUpdated = (testCase, newSteps) => {
  testCase.steps = newSteps
}

const loadingRunDetails = ref(null)
const toggleRun = async (runId) => {
  if (expandedRun.value === runId) {
    expandedRun.value = null
    return
  }
  expandedRun.value = runId
  // Lazy-load full run details (results/steps) since list query excludes heavy columns.
  // For repo_mode runs the list response contains lightweight results (no steps), so we
  // must still fetch the full record whenever steps are absent.
  const run = testRuns.value.find(r => r.id === runId)
  if (run && (!run.results || !run.results.steps)) {
    loadingRunDetails.value = runId
    try {
      const fullRun = await assureApi.getTestRun(runId)
      if (fullRun) {
        // Merge full details into the existing run object
        Object.assign(run, fullRun)
      }
    } catch (e) {
      console.error('Failed to load run details:', e)
    } finally {
      loadingRunDetails.value = null
    }
  }
}

const createSuite = async () => {
  creatingSuite.value = true
  try {
    const created = await assureApi.createTestSuite({ ...newSuite.value, project_id: projectId.value })
    suites.value.unshift(created)
    showCreateSuiteModal.value = false
    newSuite.value = { name: '', description: '', status: 'draft' }
  } catch (error) {
    console.error('Failed to create suite:', error)
    alert('Failed to create suite: ' + error.message)
  } finally {
    creatingSuite.value = false
  }
}

const prepareGenerateTest = (suite) => {
  generateRequest.value.suite_id = suite.id
  showGenerateModal.value = true
}

const prepareManualTest = (suite) => {
  manualTestRequest.value.suite_id = suite.id
  showManualCreateModal.value = true
}

const createManualTest = async () => {
  creatingManualTest.value = true
  try {
    await assureApi.createTestCase({
      suite_id: manualTestRequest.value.suite_id,
      name: manualTestRequest.value.test_name || 'New Test Case',
      description: manualTestRequest.value.description || '',
      steps: [],
      status: 'draft',
      priority: manualTestRequest.value.priority || 'medium',
    })

    const savedSuiteId = manualTestRequest.value.suite_id
    showManualCreateModal.value = false
    manualTestRequest.value = { suite_id: '', test_name: '', description: '', priority: 'medium' }

    if (expandedSuite.value === savedSuiteId) {
      await fetchTestCases(savedSuiteId)
    }
    await fetchSuites()
  } catch (error) {
    console.error('Failed to create test case:', error)
    alert('Failed to create test case: ' + error.message)
  } finally {
    creatingManualTest.value = false
  }
}

const generateTest = async () => {
  generating.value = true
  try {
    const result = await assureApi.generateTest({
      prompt: generateRequest.value.prompt,
      base_url: project.value?.base_url || '',
      project_id: projectId.value,
    })

    const testCaseName = generateRequest.value.test_name || result.title || 'AI Generated Test'
    await assureApi.createTestCase({
      suite_id: generateRequest.value.suite_id,
      name: testCaseName,
      description: result.description || generateRequest.value.prompt,
      steps: result.steps || [],
      status: 'draft',
      priority: generateRequest.value.priority || 'medium',
    })

    showGenerateModal.value = false
    generateRequest.value = { suite_id: '', test_name: '', prompt: '', priority: 'medium' }

    if (expandedSuite.value === generateRequest.value.suite_id) {
      await fetchTestCases(generateRequest.value.suite_id)
    }
    await fetchSuites()
  } catch (error) {
    console.error('Failed to generate test:', error)
    alert('Failed to generate test: ' + error.message)
  } finally {
    generating.value = false
  }
}

const runSuite = async (suite) => {
  executingSuite.value = suite.id
  executingTestCaseName.value = suite.name || 'Test Suite'
  liveRunSteps.value = []
  expandedStepIndex.value = null
  browserSession.value = { is_local: browserType.value === 'local', status: 'running' }
  startElapsedTimer()
  try {
    const result = await assureApi.runTestSuite(suite.id, browserType.value, interStepDelayMs.value)
    if (result?.test_run_id) {
      // startRunPolling calls stopPolling() which resets activeRunId to null;
      // re-set it after so filteredTestRuns can exclude it from the history list.
      startRunPolling(result.test_run_id)
      activeRunId.value = result.test_run_id
      fetchTestRuns() // show the running suite in Recent Test Runs immediately
    }
  } catch (error) {
    console.error('Failed to run suite:', error)
    stopPolling()
    executingSuite.value = null
    alert('Failed to run suite: ' + error.message)
  }
  // executingSuite.value is cleared by handleRunComplete when the run finishes via SSE/poll
}

const runAllSuites = async () => {
  if (suites.value.length === 0) {
    alert('No test suites to run.')
    return
  }
  runningAllTests.value = true
  try {
    for (const suite of suites.value) {
      await runSuite(suite)
    }
  } finally {
    runningAllTests.value = false
  }
}

const executeTestCase = async (testCase) => {
  executingTestCase.value = testCase.id
  executingTestCaseName.value = testCase.name || 'Unnamed Test'
  authBlockedWarning.value = null
  liveRunSteps.value = []
  expandedStepIndex.value = null
  browserSession.value = { is_local: browserType.value === 'local', status: 'running' }
  startElapsedTimer()
  try {
    const result = await assureApi.executeTestCase(testCase.id, browserType.value, interStepDelayMs.value)
    if (result?.status === 'blocked' && result?.validation) {
      // Execution was blocked due to missing variables
      const v = result.validation
      const missingVars = (v.unresolved_vars || []).map(uv => ({ name: uv.name, type: uv.var_type || 'string' }))
      const hasAuth = missingVars.some(mv => mv.type === 'secret')
      authBlockedWarning.value = { testCaseName: testCase.name, missingVars, hasAuth, message: result.error_message || result.message }
      stopPolling()
      executingTestCase.value = null
      return
    }
    if (result?.browser_session?.stream_url) {
      browserSession.value = result.browser_session
    }
    // Backend returns immediately with test_run_id — subscribe to SSE + polling for live step updates
    if (result?.test_run_id) {
      // startRunPolling calls stopPolling() internally which resets activeRunId to null,
      // so we must set activeRunId AFTER startRunPolling to ensure filteredTestRuns can filter it out.
      startRunPolling(result.test_run_id)
      activeRunId.value = result.test_run_id
      fetchTestRuns() // show the running test in Recent Test Runs immediately
    }
  } catch (error) {
    console.error('Failed to execute test:', error)
    stopPolling()
    executingTestCase.value = null
    alert('Failed to execute test: ' + error.message)
  }
  // executingTestCase.value is cleared by handleRunComplete when the run finishes via SSE/poll
}

const executeAutonomous = async (testCase) => {
  executingAutonomous.value = testCase.id
  executingTestCaseName.value = testCase.name || 'Unnamed Test'
  isThinking.value = true
  latestReasoning.value = 'Starting AI agent...'
  liveRunSteps.value = []
  expandedStepIndex.value = null
  browserSession.value = { is_local: browserType.value === 'local', status: 'running' }
  startElapsedTimer()

  // Create AbortController so Stop button can cancel this request
  autonomousAbortController = new AbortController()

  try {
    const result = await assureApi.executeAutonomous({
      url: project.value?.base_url || '',
      goal: testCase.description || testCase.name,
      max_steps: 30,
      project_id: projectId.value,
      test_case_id: testCase.id,
      browser_type: browserType.value,
    }, { signal: autonomousAbortController.signal })

    if (result?.browser_session) {
      browserSession.value = { ...result.browser_session, is_local: !result.browser_session.stream_url }
    }

    // Start polling for live run updates immediately
    // The backend now returns right away, so polling drives live step updates
    if (result?.test_run?.id) {
      activeRunId.value = result.test_run.id
      startRunPolling(result.test_run.id)
    }

    if (result?.test_run?.results?.steps) {
      liveRunSteps.value = result.test_run.results.steps
    }

    if (result?.test_run?.results?.summary) {
      latestReasoning.value = result.test_run.results.summary
    }

  } catch (error) {
    if (error.name !== 'AbortError' && !error.message.includes('aborted')) {
      console.error('Failed to execute autonomous:', error)
      if (executingAutonomous.value) {
        alert('Failed to execute autonomous agent: ' + error.message)
      }
    }
    // Only clean up UI state on error/abort since polling handles normal completion
    stopPolling()
    autonomousAbortController = null
    executingAutonomous.value = null
    isThinking.value = false
    
    // Delay fetch to allow backend DB update to propagate
    setTimeout(() => {
      fetchTestRuns()
    }, 1000)
  }
}

// Live run updates — SSE (primary) + Polling (fallback)
const MAX_POLL_DURATION_MS = 20 * 60 * 1000 // 20 minutes max polling
let pollStartTime = null

// Handler for SSE-driven or poll-driven run completion
const handleRunComplete = async (finalStatus) => {
  console.log(`Run complete via SSE/poll: status=${finalStatus}`)
  stopPolling()
  autonomousAbortController = null
  executingAutonomous.value = null
  executingTestCase.value = null
  executingSuite.value = null
  isThinking.value = false

  // Immediately apply the confirmed final status from the SSE/poll event to the
  // local run list. The DB update can fail (e.g. Supabase 57014 statement timeout
  // when the results JSON is very large), leaving the run as "running" in the DB.
  // Without this local patch, fetchTestRuns() would return the stale "running"
  // status and the UI would appear stuck indefinitely.
  if (activeRunId.value) {
    const idx = testRuns.value.findIndex(r => r.id === activeRunId.value)
    if (idx >= 0) {
      testRuns.value[idx] = { ...testRuns.value[idx], status: finalStatus, completed_at: new Date().toISOString() }
    }
  }

  await fetchTestRuns()
  if (expandedSuite.value) await fetchTestCases(expandedSuite.value)
}

const startRunPolling = (runId) => {
  stopPolling()
  pollStartTime = Date.now()

  // 1. Start SSE connection for instant push updates
  try {
    sseEventSource = assureApi.subscribeToRunEvents(runId, {
      onStep: (data) => {
        // SSE step update — data is already parsed JSON: {step, total_steps, passed_steps, ...}
        if (data.step) {
          const step = data.step
          // Append to liveRunSteps if not already present
          const existingIdx = liveRunSteps.value.findIndex(s => s.step_number === step.step_number)
          if (existingIdx >= 0) {
            liveRunSteps.value[existingIdx] = step
          } else {
            liveRunSteps.value.push(step)
          }
          // Update reasoning
          if (step.reasoning) {
            latestReasoning.value = step.reasoning
          } else if (step.description) {
            latestReasoning.value = step.description
          }
        }
      },
      onComplete: (data) => handleRunComplete(data.status || 'passed'),
      onFailed: (data) => handleRunComplete(data.status || 'failed'),
      onCancelled: (data) => handleRunComplete(data.status || 'cancelled'),
      onError: () => {
        // SSE failed — polling will continue as fallback
        console.warn('SSE error — relying on polling fallback')
      }
    })
  } catch (e) {
    console.warn('SSE setup failed, using polling only:', e)
  }

  // 2. Keep polling as fallback (reduced frequency since SSE handles real-time)
  pollTimer = setInterval(async () => {
    // Safety: stop polling if we've been at it too long
    if (Date.now() - pollStartTime > MAX_POLL_DURATION_MS) {
      console.warn('Polling timed out after 20 minutes for run', runId)
      await handleRunComplete('cancelled')
      return
    }
    try {
      const run = await assureApi.getTestRun(runId)
      if (run?.results?.steps) {
        liveRunSteps.value = run.results.steps
        const steps = run.results.steps
        if (steps.length > 0) {
          const latestStep = steps[steps.length - 1]
          if (latestStep.reasoning) {
            latestReasoning.value = latestStep.reasoning
          } else if (latestStep.description) {
            latestReasoning.value = latestStep.description
          }
        }
      }
      if (run?.results?.summary) {
        latestReasoning.value = run.results.summary
      }
      // Mirror the freshly-fetched run into testRuns so the Recent Test Runs
      // panel — which iterates testRuns.value, not liveRunSteps — re-renders
      // new step results in-place. Without this, expanding a running run
      // shows only the steps present at the initial fetch and you have to
      // navigate away and back to see new ones land.
      if (run?.id) {
        const idx = testRuns.value.findIndex(r => r.id === run.id)
        if (idx >= 0) {
          testRuns.value[idx] = { ...testRuns.value[idx], ...run }
        }
      }
      // Stop polling if run is complete
      if (run?.status === 'passed' || run?.status === 'failed' || run?.status === 'cancelled') {
        await handleRunComplete(run.status)
      }
    } catch (e) {
      console.error('Poll error:', e)
    }
  }, 3000) // 3s interval (reduced from 2s since SSE handles real-time)
}

const stopPolling = () => {
  if (sseEventSource) {
    sseEventSource.close()
    sseEventSource = null
  }
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  if (elapsedTimer) {
    clearInterval(elapsedTimer)
    elapsedTimer = null
  }
  activeRunId.value = null
}

const stopRunningRun = async (run) => {
  try {
    await assureApi.stopTestRun(run.id)
  } catch (e) {
    console.error('Failed to stop test run:', e)
  }
  // If this is the currently executing run, clean up state
  if (executingAutonomous.value || executingTestCase.value) {
    await stopExecution()
  } else {
    await fetchTestRuns()
  }
}

const startElapsedTimer = () => {
  executionStartTime.value = Date.now()
  elapsedTime.value = '0:00'
  if (elapsedTimer) clearInterval(elapsedTimer)
  elapsedTimer = setInterval(() => {
    const diff = Math.floor((Date.now() - executionStartTime.value) / 1000)
    const mins = Math.floor(diff / 60)
    const secs = diff % 60
    elapsedTime.value = `${mins}:${secs.toString().padStart(2, '0')}`
  }, 1000)
}

const stopExecution = async () => {
  // 1. Abort the in-flight executeAutonomous fetch request
  //    This cancels the Go context on the backend, which triggers ChromeCancel()
  if (autonomousAbortController) {
    autonomousAbortController.abort()
    autonomousAbortController = null
  }

  // 2. Stop via API if we have an active run
  if (activeRunId.value) {
    try {
      await assureApi.stopTestRun(activeRunId.value)
    } catch (e) {
      console.error('Failed to stop test run:', e)
    }
  }

  // 3. Stop browser session if we have a session ID
  if (browserSession.value?.id) {
    try {
      await assureApi.stopBrowserSession(browserSession.value.id)
    } catch (e) {
      console.error('Failed to stop browser session:', e)
    }
  }

  // 4. Also call the generic stop endpoint as a fallback
  try {
    await assureApi.post('/browser-session/stop', {})
  } catch (e) {
    // Ignore - this is a best-effort fallback
  }

  stopPolling()
  browserSession.value = null
  executingTestCase.value = null
  executingAutonomous.value = null
  executingTestCaseName.value = ''
  isThinking.value = false
  latestReasoning.value = ''
  liveRunSteps.value = []
  await fetchTestRuns()

  // Schedule delayed re-fetches to catch stale run auto-recovery from backend
  // The GET handler will auto-fix any "running" run that has no active goroutine
  setTimeout(() => fetchTestRuns(), 3000)
  setTimeout(() => fetchTestRuns(), 8000)
}

// Import Playwright script handlers
const handleImportFileSelect = (e) => {
  const file = e.target.files[0]
  if (!file) return
  importFile.value = file
  importError.value = null
  importResult.value = null
  const reader = new FileReader()
  reader.onload = (evt) => {
    importFileContent.value = evt.target.result
  }
  reader.readAsText(file)
}

const handleImportDrop = (e) => {
  importDragOver.value = false
  const file = e.dataTransfer.files[0]
  if (!file) return
  importFile.value = file
  importError.value = null
  importResult.value = null
  const reader = new FileReader()
  reader.onload = (evt) => {
    importFileContent.value = evt.target.result
  }
  reader.readAsText(file)
}

const doImport = async () => {
  const content = importFileContent.value || importPastedContent.value
  if (!content) return
  importing.value = true
  importError.value = null
  importResult.value = null
  try {
    const result = await assureApi.importPlaywrightScript(
      projectId.value,
      importFile.value?.name || 'pasted-script.spec.ts',
      content
    )
    importResult.value = result
    await fetchSuites()
  } catch (error) {
    console.error('Import failed:', error)
    importError.value = error.message || 'Failed to import script'
  } finally {
    importing.value = false
  }
}

const closeImportModal = () => {
  showImportModal.value = false
  importFile.value = null
  importFileContent.value = ''
  importPastedContent.value = ''
  importResult.value = null
  importError.value = null
}

const analyzeApp = async () => {
  analyzing.value = true
  try {
    const result = await assureApi.analyzeApp(project.value?.base_url, projectId.value)
    aiSuggestions.value = result.suggestions || result.scenarios || []
  } catch (error) {
    console.error('Failed to analyze app:', error)
    alert('Failed to analyze app: ' + error.message)
  } finally {
    analyzing.value = false
  }
}

const acceptSuggestion = async (suggestion) => {
  try {
    let targetSuiteId = suites.value[0]?.id
    if (!targetSuiteId) {
      const created = await assureApi.createTestSuite({
        project_id: projectId.value,
        name: 'AI Generated Tests',
        description: 'Tests generated by AI analysis',
        status: 'active',
      })
      suites.value.unshift(created)
      targetSuiteId = created.id
    }

    await assureApi.createTestCase({
      suite_id: targetSuiteId,
      name: suggestion.name || suggestion.title || 'AI Suggested Test',
      description: suggestion.description,
      steps: suggestion.generated_steps || suggestion.steps || [],
      status: 'draft',
      priority: suggestion.priority || 'medium',
    })

    aiSuggestions.value = aiSuggestions.value.filter(s => s !== suggestion)
    await fetchSuites()
  } catch (error) {
    console.error('Failed to accept suggestion:', error)
    alert('Failed to accept suggestion: ' + error.message)
  }
}

const dismissSuggestion = (suggestion) => {
  aiSuggestions.value = aiSuggestions.value.filter(s => s !== suggestion)
}

const exportSuite = async (suiteId) => {
  try {
    const data = await assureApi.exportTestSuite(suiteId)
    const blob = new Blob([data.code || JSON.stringify(data, null, 2)], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'test-suite-export.spec.ts'
    a.click()
    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Failed to export suite:', error)
  }
}

const deleteTestSuite = (suite) => {
  confirmationConfig.value = {
    title: 'Delete Test Suite',
    message: `Are you sure you want to delete "${suite.name}"? This action cannot be undone and will delete all test cases in this suite.`,
    confirmText: 'Delete Suite',
    type: 'danger',
    loading: false,
    action: async () => {
      try {
        confirmationConfig.value.loading = true
        await assureApi.deleteTestSuite(suite.id)
        suites.value = suites.value.filter(s => s.id !== suite.id)
        if (expandedSuite.value === suite.id) {
          expandedSuite.value = null
          testCases.value = []
        }
        closeConfirmationModal()
      } catch (error) {
        console.error('Failed to delete suite:', error)
        alert('Failed to delete suite: ' + error.message) // Keep alert for error for now
        confirmationConfig.value.loading = false
      }
    }
  }
  showConfirmationModal.value = true
}

const deleteTestCase = (testCase) => {
  confirmationConfig.value = {
    title: 'Delete Test Case',
    message: `Are you sure you want to delete "${testCase.name}"? This action cannot be undone.`,
    confirmText: 'Delete',
    type: 'danger',
    loading: false,
    action: async () => {
      try {
        confirmationConfig.value.loading = true
        await assureApi.deleteTestCase(testCase.id)
        testCases.value = testCases.value.filter(tc => tc.id !== testCase.id)
        await fetchSuites()
        closeConfirmationModal()
      } catch (error) {
        console.error('Failed to delete test case:', error)
        alert('Failed to delete test case: ' + error.message)
        confirmationConfig.value.loading = false
      }
    }
  }
  showConfirmationModal.value = true
}

const viewTestCode = (testCase) => {
  selectedTestCase.value = testCase
  showCodeModal.value = true
}

const copyCode = () => {
  navigator.clipboard.writeText(selectedTestCase.value?.generated_code || '')
}

const stopBrowserSession = async () => {
  await stopExecution()
}

const clearProjectHistory = () => {
  confirmationConfig.value = {
    title: 'Clear History',
    message: 'Are you sure you want to clear all test run history for this project? This action cannot be undone.',
    confirmText: 'Clear History',
    type: 'danger',
    loading: false,
    action: async () => {
      try {
        confirmationConfig.value.loading = true
        await assureApi.deleteProjectTestRuns(projectId.value)
        testRuns.value = []
        closeConfirmationModal()
      } catch (error) {
        console.error('Failed to clear history:', error)
        alert('Failed to clear history: ' + error.message)
        confirmationConfig.value.loading = false
      }
    }
  }
  showConfirmationModal.value = true
}

const closeConfirmationModal = () => {
  showConfirmationModal.value = false
  setTimeout(() => {
    confirmationConfig.value = {
      title: '',
      message: '',
      confirmText: 'Confirm',
      type: 'danger',
      loading: false,
      action: null
    }
  }, 300)
}

const handleConfirmation = () => {
  if (confirmationConfig.value.action) {
    confirmationConfig.value.action()
  }
}

// Helpers
const getPriorityVariant = (priority) => {
  const variants = { critical: 'danger', high: 'warning', medium: 'primary', low: 'secondary' }
  return variants[priority] || 'secondary'
}

// Format step action into human-readable description
// e.g. Click "Submit Button", Type "user@gmail.com" into "Email Input"
const formatStepAction = (step) => {
  const action = step.action || step.type || ''
  const target = step.target || ''
  const value = step.value || ''
  const desc = step.description || ''

  // If we have a pre-formatted description from the AI, prefer it
  if (desc && desc !== '-') return desc

  switch (action.toLowerCase()) {
    case 'click':
      return target ? `Click "${target}"` : 'Click element'
    case 'type':
    case 'fill':
      if (target && value) return `Type "${value}" into "${target}"`
      if (value) return `Type "${value}"`
      if (target) return `Type into "${target}"`
      return 'Type text'
    case 'navigate':
      return target ? `Navigate to "${target}"` : 'Navigate'
    case 'scroll':
      return target ? `Scroll to "${target}"` : 'Scroll down'
    case 'wait':
      return target ? `Wait for "${target}"` : 'Wait'
    case 'done':
      return target || 'Test completed'
    default:
      return target || desc || action || '—'
  }
}

const formatJsonBody = (body) => {
  if (!body) return ''
  try {
    return JSON.stringify(JSON.parse(body), null, 2)
  } catch {
    return body
  }
}

const getRunStats = (run) => {
  const steps = run.results?.steps || run.steps || []
  if (steps.length > 0) {
    return {
      passed: steps.filter(s => s.status === 'passed' || s.status === 'healed').length,
      failed: steps.filter(s => s.status === 'failed').length,
    }
  }
  // Workspace runs store counts in results.passed_tests / results.failed_tests
  return {
    passed: run.passed_tests || run.results?.passed_tests || 0,
    failed: run.failed_tests || run.results?.failed_tests || 0,
  }
}

const formatDateTime = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleString(undefined, {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  })
}

const formatRelativeTime = (dateString) => {
  if (!dateString) return ''
  const now = new Date()
  const date = new Date(dateString)
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins} min ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  return date.toLocaleDateString()
}

onMounted(async () => {
  loading.value = true
  await Promise.all([fetchProject(), fetchSuites(), fetchTestRuns()])
  loading.value = false

  // Imported projects default to the repo view.
  // Signal: repository_url field (new imports) OR description starting with "Imported from" (legacy).
  const isImported = project.value?.repository_url ||
    project.value?.description?.startsWith('Imported from')
  if (isImported) {
    showRepoView.value = true
  }

  // When the tab regains focus, immediately poll the active run instead of
  // waiting for the 3-second (or browser-throttled 60-second) interval.
  // This prevents the UI appearing "stuck" when the user switches back to the tab.
  document.addEventListener('visibilitychange', onVisibilityChange)
})

const onVisibilityChange = async () => {
  if (document.visibilityState === 'visible' && activeRunId.value) {
    try {
      const run = await assureApi.getTestRun(activeRunId.value)
      if (run?.results?.steps) {
        liveRunSteps.value = run.results.steps
      }
      if (run?.status === 'passed' || run?.status === 'failed' || run?.status === 'cancelled') {
        await handleRunComplete(run.status)
      }
    } catch (e) {
      console.error('Visibility poll error:', e)
    }
  }
}

onUnmounted(() => {
  stopPolling()
  if (workspacePollTimer) { clearInterval(workspacePollTimer); workspacePollTimer = null }
  document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>
