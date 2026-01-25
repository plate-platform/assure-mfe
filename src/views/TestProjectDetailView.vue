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

              <Button
                v-if="isEditor"
                variant="purple"
                @click="analyzeApp"
                :loading="analyzing"
                class="!bg-purple-700 hover:!bg-purple-800"
              >
                <template #icon v-if="!analyzing">
                  <BoltIcon class="h-4 w-4" />
                </template>
                {{ analyzing ? 'Analyzing...' : 'Analyze App' }}
              </Button>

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
                variant="primary"
                class="!bg-white !text-purple-600 hover:!bg-purple-50"
                @click="showGenerateModal = true"
              >
                <template #icon>
                  <SparklesIcon class="h-4 w-4" />
                </template>
                Generate Test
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

      <!-- AI Suggested Test Cases Section -->
      <Card v-if="aiSuggestions.length > 0" variant="gradient" :padding="false">
        <template #header>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="p-2 bg-purple-600 rounded-lg">
                <BoltIcon class="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 class="text-lg font-semibold text-slate-900 dark:text-white">AI Suggested Test Scenarios</h2>
                <p class="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Review and accept AI-generated test suggestions</p>
              </div>
            </div>
            <Badge variant="purple">{{ aiSuggestions.length }} suggestions</Badge>
          </div>
        </template>

        <div class="p-5 space-y-3 max-h-96 overflow-y-auto">
          <div
            v-for="(suggestion, idx) in aiSuggestions"
            :key="suggestion.id || idx"
            class="bg-white dark:bg-slate-800 rounded-xl p-4 border border-purple-100 dark:border-purple-800 hover:border-purple-300 dark:hover:border-purple-600 transition-colors group"
          >
            <div class="flex items-start justify-between">
              <div class="flex-1">
                <div class="flex items-center gap-2 mb-2">
                  <Badge :variant="getPriorityVariant(suggestion.priority)">{{ suggestion.priority || 'medium' }}</Badge>
                  <h4 class="font-semibold text-slate-900 dark:text-white">{{ suggestion.name || suggestion.title || 'Untitled Scenario' }}</h4>
                </div>
                <p class="text-sm text-slate-600 dark:text-slate-400">{{ suggestion.description }}</p>
                <div class="flex items-center gap-3 mt-2">
                  <span class="text-xs text-slate-500">{{ suggestion.steps?.length || 0 }} steps</span>
                  <span v-if="suggestion.confidence" class="text-xs text-purple-600 dark:text-purple-400 font-medium">{{ suggestion.confidence }}% confidence</span>
                </div>
              </div>
              <div class="flex items-center gap-2 flex-shrink-0 ml-3">
                <Button size="sm" variant="purple" @click="acceptSuggestion(suggestion)" class="opacity-0 group-hover:opacity-100">
                  <template #icon><PlusIcon class="h-3 w-3" /></template>
                  Accept
                </Button>
                <button
                  @click="dismissSuggestion(suggestion)"
                  class="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/40 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                >
                  <XMarkIcon class="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <!-- Test Suites Section -->
      <Card :padding="false">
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
                      <StatusBadge :status="suite.status || 'draft'" />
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
                  <button @click="prepareGenerateTest(suite)" class="text-sm text-purple-600 hover:text-purple-700 font-medium flex items-center gap-1">
                    <PlusIcon class="h-4 w-4" />
                    Add Test
                  </button>
                </div>

                <LoadingSpinner v-if="loadingTestCases" text="Loading tests..." />

                <EmptyState
                  v-else-if="testCases.length === 0"
                  title="No test cases yet"
                  description="Generate your first test to get started."
                  :icon="DocumentTextIcon"
                >
                  <template #actions>
                    <Button size="sm" variant="primary" @click="prepareGenerateTest(suite)">Generate First Test</Button>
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
                          <Badge variant="purple" :leading-icon="BoltIcon">{{ testCase.steps?.length || 0 }} steps</Badge>
                          <Badge :variant="getPriorityVariant(testCase.priority)">{{ testCase.priority }}</Badge>
                          <!-- Action buttons -->
                          <button
                            v-if="executingTestCase !== testCase.id"
                            @click.stop="executeTestCase(testCase)"
                            class="p-1.5 rounded-lg hover:bg-emerald-100 text-slate-500 hover:text-emerald-600 transition-colors"
                            title="Run Test"
                          >
                            <PlayIcon class="h-4 w-4" />
                          </button>
                          <button
                            v-if="executingAutonomous !== testCase.id"
                            @click.stop="executeAutonomous(testCase)"
                            class="p-1.5 rounded-lg hover:bg-purple-100 text-slate-500 hover:text-purple-600 transition-colors"
                            title="Run with AI Autopilot"
                          >
                            <SparklesIcon class="h-4 w-4" />
                          </button>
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
                    <div v-if="expandedTestCase === testCase.id && testCase.steps?.length > 0" class="px-3 pb-3 border-t border-slate-100 dark:border-slate-700">
                      <div class="mt-3 space-y-2">
                        <div
                          v-for="(step, idx) in testCase.steps"
                          :key="step.id || idx"
                          class="flex items-start gap-3 p-2 rounded-lg bg-slate-50/50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700"
                        >
                          <div class="flex-shrink-0 w-6 h-6 rounded-md bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 font-bold text-xs flex items-center justify-center">
                            {{ idx + 1 }}
                          </div>
                          <div class="flex-1 min-w-0">
                            <p class="text-sm font-medium text-slate-900 dark:text-white">{{ step.description || step.action || 'Step ' + (idx + 1) }}</p>
                            <div class="flex flex-wrap items-center gap-2 mt-1">
                              <span v-if="step.type" class="inline-flex items-center rounded px-1.5 py-0.5 text-xs font-mono font-medium bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 uppercase">
                                {{ step.type }}
                              </span>
                              <span v-if="step.selector" class="inline-flex items-center gap-1 text-xs text-slate-500 font-mono truncate max-w-[200px]" :title="step.selector">
                                <CursorArrowRaysIcon class="h-3 w-3 flex-shrink-0" />
                                {{ step.selector }}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <!-- Live Browser View -->
      <Card v-if="browserSession" :padding="false">
        <div class="bg-gradient-to-r from-slate-700 to-slate-800 px-5 py-3 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <ComputerDesktopIcon class="h-5 w-5 text-white" />
            <span class="text-white font-semibold">{{ browserSession.is_local ? 'Local Browser' : 'Live Browser Session' }}</span>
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
              <h3 class="text-lg font-semibold text-white mb-2">
                {{ isThinking ? 'AI Agent Running' : 'Local Browser Active' }}
              </h3>
              <p class="text-slate-400 text-sm">
                {{ browserSession.is_local ? 'The browser is running in a separate window on your machine.' : 'Connecting to browser stream...' }}
              </p>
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
                <option value="autonomous">AI Autonomous</option>
                <option value="manual">Manual Execution</option>
              </select>
              <Button v-if="testRuns.length > 0" size="sm" variant="danger" @click="clearProjectHistory">
                <template #icon><TrashIcon class="h-4 w-4" /></template>
                Clear History
              </Button>
            </div>
          </div>
        </template>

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
                    <Badge :variant="run.execution_mode === 'autonomous' ? 'purple' : 'primary'">
                      {{ run.execution_mode === 'autonomous' ? '🤖 AI' : '👤 Manual' }}
                    </Badge>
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
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-4">
                <StatusBadge :status="run.status" />
                <span class="text-xs text-slate-400 min-w-[120px] text-right">{{ formatRelativeTime(run.completed_at || run.started_at) }}</span>
                <ChevronDownIcon :class="['h-5 w-5 text-slate-400 transition-transform', expandedRun === run.id ? 'rotate-180' : '']" />
              </div>
            </div>

            <!-- Expanded Run Details -->
            <div v-if="expandedRun === run.id" class="mt-4 pl-14">
              <div v-if="run.results?.steps && run.results.steps.length > 0" class="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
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
                    <tr v-for="(step, index) in run.results.steps" :key="index" class="text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td class="px-4 py-2 text-slate-500 w-12 text-center">{{ index + 1 }}</td>
                      <td class="px-4 py-2 font-mono text-xs text-purple-600 dark:text-purple-400">{{ step.action || step.type }}</td>
                      <td class="px-4 py-2 text-slate-700 dark:text-slate-300">{{ step.description || '-' }}</td>
                      <td class="px-4 py-2">
                        <StatusBadge :status="step.status || 'pending'" :show-dot="false" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-else class="text-sm text-slate-500 italic p-2">No step details available.</p>
            </div>
          </li>
        </ul>
      </Card>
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

    <!-- View Code Modal -->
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
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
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
  ChevronDownIcon,
  GlobeAltIcon,
  CommandLineIcon,
  CodeBracketIcon,
  ArrowTopRightOnSquareIcon,
  EyeIcon,
  EyeSlashIcon,
  ClockIcon,
  ClipboardDocumentIcon,
  BoltIcon,
  CursorArrowRaysIcon,
  ComputerDesktopIcon,
  TrashIcon,
} from '@heroicons/vue/24/outline'
import { PageHeader, Card, Button, Badge, StatusBadge, EmptyState, LoadingSpinner } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import { usePermissions } from '@/composables/usePermissions'

// Setup permissions
const { canCreateTest, canUpdateTest, canDeleteTest, canTriggerTestRun, isEditor } = usePermissions()

const route = useRoute()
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
const showCodeModal = ref(false)
const expandedSuite = ref(null)
const expandedTestCase = ref(null)
const expandedRun = ref(null)
const selectedTestCase = ref(null)

// Execution state
const browserType = ref('local')
const analyzing = ref(false)
const runningAllTests = ref(false)
const executingSuite = ref(null)
const executingTestCase = ref(null)
const executingAutonomous = ref(null)
const browserSession = ref(null)
const latestReasoning = ref('')
const isThinking = ref(false)
const testRunFilter = ref('all')
const aiSuggestions = ref([])

// Forms
const newSuite = ref({ name: '', description: '', status: 'draft' })
const generateRequest = ref({ suite_id: '', test_name: '', prompt: '', priority: 'medium' })

// Computed
const totalTestCases = computed(() => suites.value.reduce((acc, s) => acc + (s.test_count || 0), 0))
const passedRuns = computed(() => testRuns.value.filter(r => r.status === 'passed').length)
const failedRuns = computed(() => testRuns.value.filter(r => r.status === 'failed').length)

const filteredTestRuns = computed(() => {
  if (testRunFilter.value === 'all') return testRuns.value
  return testRuns.value.filter(run => {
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

const fetchTestRuns = async () => {
  try {
    const runs = await assureApi.listTestRuns(projectId.value)
    testRuns.value = (Array.isArray(runs) ? runs : []).sort((a, b) => {
      const aRunning = a.status === 'running' ? 1 : 0
      const bRunning = b.status === 'running' ? 1 : 0
      if (aRunning !== bRunning) return bRunning - aRunning
      const timeA = new Date(a.completed_at || a.started_at || 0).getTime()
      const timeB = new Date(b.completed_at || b.started_at || 0).getTime()
      return timeB - timeA
    })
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

const toggleRun = (runId) => {
  expandedRun.value = expandedRun.value === runId ? null : runId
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
  try {
    await assureApi.runTestSuite(suite.id, browserType.value)
    await fetchTestRuns()
  } catch (error) {
    console.error('Failed to run suite:', error)
    alert('Failed to run suite: ' + error.message)
  } finally {
    executingSuite.value = null
  }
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
  try {
    const result = await assureApi.executeTestCase(testCase.id, browserType.value)
    if (result?.browser_session?.stream_url) {
      browserSession.value = result.browser_session
    }
    await fetchTestRuns()
  } catch (error) {
    console.error('Failed to execute test:', error)
    alert('Failed to execute test: ' + error.message)
  } finally {
    executingTestCase.value = null
  }
}

const executeAutonomous = async (testCase) => {
  executingAutonomous.value = testCase.id
  isThinking.value = true
  latestReasoning.value = 'Starting AI agent...'
  browserSession.value = { is_local: browserType.value === 'local', status: 'running' }

  try {
    const result = await assureApi.executeAutonomous({
      url: project.value?.base_url || '',
      goal: testCase.description || testCase.name,
      max_steps: 30,
      project_id: projectId.value,
      test_case_id: testCase.id,
      browser_type: browserType.value,
    })

    if (result?.browser_session) {
      browserSession.value = { ...result.browser_session, is_local: !result.browser_session.stream_url }
    }

    if (result?.test_run?.results?.summary) {
      latestReasoning.value = result.test_run.results.summary
    }

    await fetchTestRuns()
    if (expandedSuite.value) await fetchTestCases(expandedSuite.value)
  } catch (error) {
    console.error('Failed to execute autonomous:', error)
    alert('Failed to execute autonomous agent: ' + error.message)
  } finally {
    executingAutonomous.value = null
    isThinking.value = false
  }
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

const deleteTestSuite = async (suite) => {
  if (!confirm(`Delete "${suite.name}"? This will also delete all test cases.`)) return
  try {
    await assureApi.deleteTestSuite(suite.id)
    suites.value = suites.value.filter(s => s.id !== suite.id)
    if (expandedSuite.value === suite.id) {
      expandedSuite.value = null
      testCases.value = []
    }
  } catch (error) {
    console.error('Failed to delete suite:', error)
    alert('Failed to delete suite: ' + error.message)
  }
}

const deleteTestCase = async (testCase) => {
  if (!confirm(`Delete "${testCase.name}"?`)) return
  try {
    await assureApi.deleteTestCase(testCase.id)
    testCases.value = testCases.value.filter(tc => tc.id !== testCase.id)
    await fetchSuites()
  } catch (error) {
    console.error('Failed to delete test case:', error)
    alert('Failed to delete test case: ' + error.message)
  }
}

const viewTestCode = (testCase) => {
  selectedTestCase.value = testCase
  showCodeModal.value = true
}

const copyCode = () => {
  navigator.clipboard.writeText(selectedTestCase.value?.generated_code || '')
}

const stopBrowserSession = async () => {
  if (browserSession.value?.id) {
    try {
      await assureApi.stopBrowserSession(browserSession.value.id)
    } catch (e) {
      console.error('Failed to stop session:', e)
    }
  }
  browserSession.value = null
  executingTestCase.value = null
  executingAutonomous.value = null
}

const clearProjectHistory = async () => {
  if (!confirm('Clear all test run history for this project?')) return
  try {
    await assureApi.deleteProjectTestRuns(projectId.value)
    testRuns.value = []
  } catch (error) {
    console.error('Failed to clear history:', error)
    alert('Failed to clear history: ' + error.message)
  }
}

// Helpers
const getPriorityVariant = (priority) => {
  const variants = { critical: 'danger', high: 'warning', medium: 'primary', low: 'secondary' }
  return variants[priority] || 'secondary'
}

const getRunStats = (run) => {
  const steps = run.results?.steps || run.steps || []
  if (steps.length > 0) {
    return {
      passed: steps.filter(s => s.status === 'passed' || s.status === 'healed').length,
      failed: steps.filter(s => s.status === 'failed').length,
    }
  }
  return { passed: run.passed_tests || 0, failed: run.failed_tests || 0 }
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
})
</script>
