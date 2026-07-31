<template>
  <div class="space-y-6">
    <!-- Assure sub-tabs: Web Testing vs Agent Testing -->
    <div class="border-b border-slate-200 dark:border-slate-700">
      <nav class="-mb-px flex gap-1">
        <button
          v-for="tab in assureTabs"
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

    <template v-if="activeTab === 'projects'">
    <!-- Page Header -->
    <PageHeader
      title="Test Automation"
      subtitle="Create and manage Playwright test suites for your applications"
    >
      <template #actions>
        <SearchInput
          v-model="searchQuery"
          placeholder="Search projects..."
          class="w-64"
        />
        <Button v-if="canCreateTest" variant="secondary" @click="showGitHubImportModal = true">
          <template #icon>
            <ArrowDownTrayIcon class="h-4 w-4" />
          </template>
          Import from GitHub
        </Button>
        <Button v-if="canCreateTest" variant="primary" @click="showCreateModal = true">
          <template #icon>
            <PlusIcon class="h-4 w-4" />
          </template>
          New Test Project
        </Button>
      </template>
    </PageHeader>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">Test Projects</p>
            <p class="text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ stats.totalProjects }}</p>
            <p class="text-xs text-slate-400 mt-1">Active automation projects</p>
          </div>
          <div class="h-12 w-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
            <FolderIcon class="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
      </Card>

      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">Test Suites</p>
            <p class="text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ stats.totalSuites }}</p>
            <p class="text-xs text-slate-400 mt-1">Organized test collections</p>
          </div>
          <div class="h-12 w-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
            <BeakerIcon class="h-6 w-6 text-purple-600 dark:text-purple-400" />
          </div>
        </div>
      </Card>

      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">Tests Passed</p>
            <p class="text-2xl font-bold text-emerald-600 mt-1">{{ stats.passedTests }}</p>
            <p class="text-xs text-emerald-500 mt-1">
              <ArrowTrendingUpIcon class="h-3 w-3 inline mr-1" />
              All tests passing
            </p>
          </div>
          <div class="h-12 w-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center">
            <CheckCircleIcon class="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          </div>
        </div>
      </Card>

      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">Tests Failed</p>
            <p class="text-2xl font-bold text-red-600 mt-1">{{ stats.failedTests }}</p>
            <p class="text-xs text-slate-400 mt-1">Needs attention</p>
          </div>
          <div class="h-12 w-12 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
            <XCircleIcon class="h-6 w-6 text-red-600 dark:text-red-400" />
          </div>
        </div>
      </Card>
    </div>

    <!-- Projects List -->
    <Card :padding="false">
      <template #header>
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-lg font-semibold text-slate-900 dark:text-white">Test Projects</h2>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Manage your Playwright test automation projects</p>
          </div>
          <Badge variant="primary">{{ filteredProjects.length }} projects</Badge>
        </div>
      </template>

      <LoadingSpinner v-if="loading" text="Loading projects..." />

      <EmptyState
        v-else-if="filteredProjects.length === 0"
        title="No test projects yet"
        description="Get started by creating a new test project to organize your Playwright automation tests."
        :icon="BeakerIcon"
      >
        <template #actions>
          <Button v-if="canCreateTest" variant="primary" @click="showCreateModal = true">
            <template #icon>
              <PlusIcon class="h-4 w-4" />
            </template>
            Create Your First Project
          </Button>
        </template>
      </EmptyState>

      <ul v-else class="divide-y divide-slate-100 dark:divide-slate-700">
        <li v-for="project in filteredProjects" :key="project.id" class="group">
          <router-link
            :to="`/test-projects/${project.id}`"
            class="flex items-center justify-between px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all"
          >
            <div class="flex items-center min-w-0 gap-4">
              <!-- Project Icon -->
              <div class="relative">
                <div class="h-12 w-12 bg-gradient-to-br from-purple-500 via-purple-600 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20 group-hover:shadow-purple-500/30 transition-shadow">
                  <BeakerIcon class="h-6 w-6 text-white" />
                </div>
                <div class="absolute -bottom-1 -right-1 h-5 w-5 bg-white dark:bg-slate-700 rounded-full flex items-center justify-center shadow-sm">
                  <CommandLineIcon class="h-3 w-3 text-slate-600 dark:text-slate-400" />
                </div>
              </div>

              <!-- Project Info -->
              <div class="min-w-0 flex-auto">
                <div class="flex items-center gap-2">
                  <p class="text-base font-semibold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                    {{ project.name }}
                  </p>
                </div>
                <p class="mt-1 text-sm text-slate-500 truncate">
                  {{ project.description || 'No description provided' }}
                </p>
                <div class="mt-2 flex items-center gap-3">
                  <span class="inline-flex items-center text-xs text-slate-400">
                    <GlobeAltIcon class="h-3.5 w-3.5 mr-1" />
                    {{ project.base_url || 'No URL configured' }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Right Side -->
            <div class="flex items-center gap-6">
              <div class="hidden lg:flex lg:flex-col lg:items-end gap-1">
                <div class="flex items-center gap-2">
                  <Badge variant="purple">{{ project.framework }}</Badge>
                  <Badge variant="secondary">{{ project.language }}</Badge>
                </div>
                <p class="text-xs text-slate-400">
                  {{ project.suite_count || 0 }} test suites
                </p>
              </div>
              <div class="flex items-center gap-3">
                <div class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 group-hover:bg-slate-100 dark:group-hover:bg-slate-700 transition-colors">
                  <DocumentTextIcon class="h-4 w-4 text-slate-400" />
                  <span class="text-sm font-medium text-slate-600 dark:text-slate-400">{{ project.suite_count || 0 }}</span>
                </div>
                <button
                  v-if="canDeleteTest"
                  @click.prevent="confirmDeleteProject(project)"
                  class="p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-all"
                  title="Delete Project"
                >
                  <TrashIcon class="h-4 w-4" />
                </button>
                <ChevronRightIcon class="h-5 w-5 text-slate-400 group-hover:text-purple-500 group-hover:translate-x-1 transition-all" />
              </div>
            </div>
          </router-link>
        </li>
      </ul>
    </Card>
    </template>

    <!-- Agent Testing tab: pick a project; toggle between agent tests and its Policy Hub -->
    <template v-else-if="activeTab === 'agents'">
      <PageHeader
        :title="agentSubView === 'policy' ? 'Policy Hub' : 'Agent Testing'"
        :subtitle="agentSubView === 'policy'
          ? 'Ingest an authoritative policy → compile rules → detect change impact'
          : 'Conversation tests for AI agents — tool checks, ground-truth state, safety gates'"
      >
        <template #actions>
          <div class="flex items-center gap-2">
            <select
              v-if="projects.length"
              v-model="agentProjectId"
              class="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
            >
              <option value="" disabled>Select a project…</option>
              <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
            <!-- Sub-view toggle: agent tests vs Policy Hub (next to the project dropdown) -->
            <div class="inline-flex rounded-lg border border-slate-300 dark:border-slate-600 overflow-hidden shrink-0">
              <button
                type="button"
                class="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium transition-colors"
                :class="agentSubView === 'tests'
                  ? 'bg-purple-600 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'"
                @click="agentSubView = 'tests'"
              >
                <CpuChipIcon class="h-4 w-4" /> Tests
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium border-l border-slate-300 dark:border-slate-600 transition-colors"
                :class="agentSubView === 'policy'
                  ? 'bg-purple-600 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'"
                @click="agentSubView = 'policy'"
              >
                <ShieldCheckIcon class="h-4 w-4" /> Policy Hub
              </button>
            </div>
          </div>
        </template>
      </PageHeader>

      <EmptyState
        v-if="!loading && !projects.length"
        title="Create a project first"
        description="Agent tests and policy live inside a project. Create one under Web Testing, then come back here."
        :icon="FolderIcon"
      />
      <AgentQAPanel
        v-else-if="agentProjectId && agentSubView === 'tests'"
        :key="agentProjectId"
        :project-id="agentProjectId"
      />
      <PolicyHubPanel
        v-else-if="agentProjectId && agentSubView === 'policy'"
        :key="'policy-' + agentProjectId"
        :project-id="agentProjectId"
      />
    </template>

    <!-- Create Project Modal -->
    <TransitionRoot as="template" :show="showCreateModal">
      <Dialog as="div" class="relative z-50" @close="showCreateModal = false">
        <TransitionChild
          as="template"
          enter="ease-out duration-300"
          enter-from="opacity-0"
          enter-to="opacity-100"
          leave="ease-in duration-200"
          leave-from="opacity-100"
          leave-to="opacity-0"
        >
          <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
        </TransitionChild>

        <div class="fixed inset-0 z-10 overflow-y-auto">
          <div class="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <TransitionChild
              as="template"
              enter="ease-out duration-300"
              enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
              enter-to="opacity-100 translate-y-0 sm:scale-100"
              leave="ease-in duration-200"
              leave-from="opacity-100 translate-y-0 sm:scale-100"
              leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            >
              <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-xl">
                <!-- Modal Header -->
                <div class="bg-gradient-to-r from-purple-600 via-purple-500 to-blue-600 px-6 py-8">
                  <div class="flex items-center gap-4">
                    <div class="flex h-14 w-14 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                      <BeakerIcon class="h-7 w-7 text-white" />
                    </div>
                    <div>
                      <DialogTitle as="h3" class="text-xl font-semibold text-white">
                        Create Test Project
                      </DialogTitle>
                      <p class="mt-1 text-sm text-purple-100">
                        Set up a new Playwright test automation project
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Modal Body -->
                <form @submit.prevent="createProject" class="px-6 py-6">
                  <div class="space-y-5">
                    <!-- Project Name -->
                    <div>
                      <label for="name" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Project Name <span class="text-red-500">*</span>
                      </label>
                      <div class="relative">
                        <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <FolderIcon class="h-4 w-4 text-slate-400" />
                        </div>
                        <input
                          type="text"
                          id="name"
                          v-model="newProject.name"
                          required
                          class="block w-full rounded-lg border-0 py-2.5 pl-10 pr-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-purple-500"
                          placeholder="e.g., My App E2E Tests"
                        />
                      </div>
                    </div>

                    <!-- Base URL -->
                    <div>
                      <label for="baseUrl" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Base URL <span class="text-red-500">*</span>
                      </label>
                      <div class="relative">
                        <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <GlobeAltIcon class="h-4 w-4 text-slate-400" />
                        </div>
                        <input
                          type="url"
                          id="baseUrl"
                          v-model="newProject.base_url"
                          required
                          class="block w-full rounded-lg border-0 py-2.5 pl-10 pr-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-purple-500"
                          placeholder="https://myapp.example.com"
                        />
                      </div>
                      <p class="mt-1.5 text-xs text-slate-500">The base URL for your application under test</p>
                    </div>

                    <!-- Description -->
                    <div>
                      <label for="description" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Description
                      </label>
                      <textarea
                        id="description"
                        v-model="newProject.description"
                        rows="3"
                        class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-purple-500 resize-none"
                        placeholder="Brief description of what this project tests..."
                      ></textarea>
                    </div>

                    <!-- Framework & Language -->
                    <div class="grid grid-cols-2 gap-4">
                      <div>
                        <label for="framework" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Framework</label>
                        <select
                          id="framework"
                          v-model="newProject.framework"
                          class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-inset focus:ring-purple-500"
                        >
                          <option value="playwright">Playwright</option>
                          <option value="cypress" disabled>Cypress (Coming Soon)</option>
                          <option value="selenium" disabled>Selenium (Coming Soon)</option>
                        </select>
                      </div>

                      <div>
                        <label for="language" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Language</label>
                        <select
                          id="language"
                          v-model="newProject.language"
                          class="block w-full rounded-lg border-0 py-2.5 px-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 focus:ring-2 focus:ring-inset focus:ring-purple-500"
                        >
                          <option value="typescript">TypeScript</option>
                          <option value="javascript">JavaScript</option>
                          <option value="python" disabled>Python (Coming Soon)</option>
                        </select>
                      </div>
                    </div>

                    <!-- Features Preview -->
                    <div class="rounded-xl bg-gradient-to-br from-slate-50 to-purple-50 dark:from-slate-900 dark:to-purple-900/20 p-4 border border-slate-200/50 dark:border-slate-700">
                      <h4 class="text-sm font-medium text-slate-900 dark:text-white mb-3">Project Features</h4>
                      <div class="grid grid-cols-2 gap-2">
                        <div class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <CheckCircleIcon class="h-4 w-4 text-emerald-500" />
                          AI Test Generation
                        </div>
                        <div class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <CheckCircleIcon class="h-4 w-4 text-emerald-500" />
                          Export to Playwright
                        </div>
                        <div class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <CheckCircleIcon class="h-4 w-4 text-emerald-500" />
                          Test Suite Organization
                        </div>
                        <div class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <CheckCircleIcon class="h-4 w-4 text-emerald-500" />
                          Run History & Reports
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Modal Footer -->
                  <div class="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <Button variant="secondary" @click="showCreateModal = false">
                      Cancel
                    </Button>
                    <Button variant="purple" type="submit" :loading="creating">
                      <template #icon v-if="!creating">
                        <SparklesIcon class="h-4 w-4" />
                      </template>
                      {{ creating ? 'Creating...' : 'Create Project' }}
                    </Button>
                  </div>
                </form>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </TransitionRoot>

    <!-- Delete Confirmation Modal -->
    <TransitionRoot as="template" :show="showDeleteModal">
      <Dialog as="div" class="relative z-50" @close="showDeleteModal = false">
        <TransitionChild
          as="template"
          enter="ease-out duration-300"
          enter-from="opacity-0"
          enter-to="opacity-100"
          leave="ease-in duration-200"
          leave-from="opacity-100"
          leave-to="opacity-0"
        >
          <div class="fixed inset-0 bg-black/75" />
        </TransitionChild>

        <div class="fixed inset-0 z-10 overflow-y-auto">
          <div class="flex min-h-full items-center justify-center p-4 text-center">
            <TransitionChild
              as="template"
              enter="ease-out duration-300"
              enter-from="opacity-0 scale-95"
              enter-to="opacity-100 scale-100"
              leave="ease-in duration-200"
              leave-from="opacity-100 scale-100"
              leave-to="opacity-0 scale-95"
            >
              <DialogPanel class="w-full max-w-md transform overflow-hidden rounded-lg bg-slate-800 text-left align-middle shadow-xl transition-all">
                <div class="bg-slate-800 px-6 py-4 border-b border-slate-700">
                  <DialogTitle as="h3" class="text-lg font-medium text-white flex items-center gap-2">
                    <ExclamationTriangleIcon class="h-6 w-6 text-red-500" />
                    Delete Project
                  </DialogTitle>
                </div>
                <div class="p-6">
                  <p class="text-slate-300">
                    Are you sure you want to delete "<span class="text-white font-medium">{{ projectToDelete?.name }}</span>"?
                    This will permanently delete all test suites, test cases, and test run history.
                  </p>
                  <p class="text-red-400 text-sm mt-3">This action cannot be undone.</p>
                </div>
                <div class="bg-slate-800 px-6 py-4 border-t border-slate-700 flex justify-end gap-3">
                  <Button variant="secondary" @click="showDeleteModal = false" :disabled="deleting">
                    Cancel
                  </Button>
                  <Button variant="danger" @click="deleteProject" :loading="deleting">
                    <template #icon v-if="!deleting">
                      <TrashIcon class="h-4 w-4" />
                    </template>
                    {{ deleting ? 'Deleting...' : 'Delete Project' }}
                  </Button>
                </div>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </TransitionRoot>

    <!-- GitHub Import Modal -->
    <TransitionRoot as="template" :show="showGitHubImportModal">
      <Dialog as="div" class="relative z-50" @close="showGitHubImportModal = false">
        <TransitionChild
          as="template"
          enter="ease-out duration-300"
          enter-from="opacity-0"
          enter-to="opacity-100"
          leave="ease-in duration-200"
          leave-from="opacity-100"
          leave-to="opacity-0"
        >
          <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
        </TransitionChild>

        <div class="fixed inset-0 z-10 overflow-y-auto">
          <div class="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <TransitionChild
              as="template"
              enter="ease-out duration-300"
              enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
              enter-to="opacity-100 translate-y-0 sm:scale-100"
              leave="ease-in duration-200"
              leave-from="opacity-100 translate-y-0 sm:scale-100"
              leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            >
              <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-xl">
                <!-- Modal Header -->
                <div class="bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 px-6 py-8">
                  <div class="flex items-center gap-4">
                    <div class="flex h-14 w-14 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm">
                      <svg class="h-7 w-7 text-white" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
                      </svg>
                    </div>
                    <div>
                      <DialogTitle as="h3" class="text-xl font-semibold text-white">
                        {{ importStep === 'configure' ? 'Import Health Report' : 'Import from GitHub' }}
                      </DialogTitle>
                      <p class="mt-1 text-sm text-slate-300">
                        {{ importStep === 'configure' ? 'Set up detected variables for your imported tests' : 'Paste a GitHub repo link to import Playwright tests' }}
                      </p>
                      <!-- Step indicator for configure step -->
                      <div v-if="importStep === 'configure'" class="mt-3 flex items-center gap-2 text-xs">
                        <span class="flex items-center gap-1 text-white/60">
                          <CheckCircleIcon class="h-3.5 w-3.5 text-emerald-400" /> Import Complete
                        </span>
                        <span class="text-white/30">&rarr;</span>
                        <span class="flex items-center gap-1 text-white font-medium">
                          <span class="flex h-4 w-4 items-center justify-center rounded-full bg-purple-500 text-[10px] font-bold">2</span>
                          Import Health Report
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Modal Body -->
                <form @submit.prevent="importFromGitHub" class="px-6 py-6">
                  <div class="space-y-5">
                    <template v-if="importStep === 'form'">
                    <!-- Repository URL -->
                    <div>
                      <label for="repoUrl" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Repository URL <span class="text-red-500">*</span>
                      </label>
                      <div class="relative">
                        <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <LinkIcon class="h-4 w-4 text-slate-400" />
                        </div>
                        <input
                          type="text"
                          id="repoUrl"
                          v-model="githubImport.repoUrl"
                          required
                          class="block w-full rounded-lg border-0 py-2.5 pl-10 pr-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-purple-500"
                          placeholder="https://github.com/user/playwright-tests"
                        />
                      </div>
                      <p class="mt-1.5 text-xs text-slate-500">Supports public repositories. Paste the full GitHub URL.</p>
                    </div>

                    <!-- Project Name (optional) -->
                    <div>
                      <label for="ghProjectName" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Project Name
                        <span class="text-xs text-slate-400 ml-1">(optional, defaults to repo name)</span>
                      </label>
                      <div class="relative">
                        <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <FolderIcon class="h-4 w-4 text-slate-400" />
                        </div>
                        <input
                          type="text"
                          id="ghProjectName"
                          v-model="githubImport.projectName"
                          class="block w-full rounded-lg border-0 py-2.5 pl-10 pr-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-purple-500"
                          placeholder="My Playwright Tests"
                        />
                      </div>
                    </div>

                    <!-- Base URL (optional) -->
                    <div>
                      <label for="ghBaseUrl" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Base URL
                        <span class="text-xs text-slate-400 ml-1">(optional, auto-detected from config)</span>
                      </label>
                      <div class="relative">
                        <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <GlobeAltIcon class="h-4 w-4 text-slate-400" />
                        </div>
                        <input
                          type="text"
                          id="ghBaseUrl"
                          v-model="githubImport.baseUrl"
                          class="block w-full rounded-lg border-0 py-2.5 pl-10 pr-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-purple-500"
                          placeholder="https://example.com"
                        />
                      </div>
                    </div>

                    <!-- Import Status -->
                    <div v-if="githubImporting" class="rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4">
                      <div class="flex items-center gap-3">
                        <svg class="animate-spin h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <div>
                          <p class="text-sm font-medium text-blue-700 dark:text-blue-300">{{ githubImportStatus }}</p>
                          <p class="text-xs text-blue-600/70 dark:text-blue-400/70 mt-0.5">This may take a moment for large repositories</p>
                        </div>
                      </div>
                    </div>

                    <!-- Import Result -->
                    <div v-if="githubImportResult" class="space-y-4">
                      <!-- Summary Banner -->
                      <div class="rounded-xl border p-4"
                        :class="{
                          'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800': importOverallStatus === 'Import Successful',
                          'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800': importOverallStatus === 'Runnable with Framework Support',
                          'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800': importOverallStatus === 'Import Completed with Warnings' || importOverallStatus === 'Partial Import',
                          'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800': importOverallStatus === 'Needs Review',
                        }"
                      >
                        <div class="flex items-center gap-2 mb-3">
                          <CheckCircleIcon v-if="importOverallStatus === 'Import Successful'" class="h-5 w-5 text-emerald-600" />
                          <CheckCircleIcon v-else-if="importOverallStatus === 'Runnable with Framework Support'" class="h-5 w-5 text-blue-600" />
                          <ExclamationTriangleIcon v-else-if="importOverallStatus === 'Import Completed with Warnings' || importOverallStatus === 'Partial Import'" class="h-5 w-5 text-amber-600" />
                          <XCircleIcon v-else class="h-5 w-5 text-red-600" />
                          <p class="text-sm font-semibold"
                            :class="{
                              'text-emerald-800 dark:text-emerald-300': importOverallStatus === 'Import Successful',
                              'text-blue-800 dark:text-blue-300': importOverallStatus === 'Runnable with Framework Support',
                              'text-amber-800 dark:text-amber-300': importOverallStatus === 'Import Completed with Warnings' || importOverallStatus === 'Partial Import',
                              'text-red-800 dark:text-red-300': importOverallStatus === 'Needs Review',
                            }"
                          >{{ importOverallStatus }}</p>
                        </div>
                        <div class="grid grid-cols-2 gap-2 text-sm">
                          <div class="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                            <FolderIcon class="h-3.5 w-3.5" />
                            <span>{{ githubImportResult.files }} files scanned</span>
                          </div>
                          <div class="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                            <BeakerIcon class="h-3.5 w-3.5" />
                            <span>{{ githubImportResult.suites }} test suites</span>
                          </div>
                          <div class="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                            <DocumentTextIcon class="h-3.5 w-3.5" />
                            <span>{{ githubImportResult.test_cases }} test cases</span>
                          </div>
                          <div class="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                            <CommandLineIcon class="h-3.5 w-3.5" />
                            <span>{{ githubImportResult.steps }} test steps</span>
                          </div>
                        </div>
                        <div v-if="githubImportResult.config_found" class="mt-2 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                          <CheckCircleIcon class="h-3.5 w-3.5" />
                          Playwright config detected ({{ githubImportResult.language }})
                        </div>
                        <div v-if="frameworkRuntimeCount > 0" class="mt-2 flex items-center gap-1.5 text-xs text-blue-700 dark:text-blue-300">
                          <InformationCircleIcon class="h-3.5 w-3.5" />
                          {{ frameworkRuntimeCount }} test{{ frameworkRuntimeCount > 1 ? 's' : '' }} run via {{ importedFramework }} CLI (not native replay)
                        </div>
                        <div v-if="partialImportCount > 0" class="mt-1 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                          <ExclamationTriangleIcon class="h-3.5 w-3.5" />
                          {{ partialImportCount }} test{{ partialImportCount > 1 ? 's' : '' }} need attention
                        </div>
                        <div v-if="githubImportResult.replayability_summary" class="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                          <ClockIcon class="h-3.5 w-3.5" />
                          {{ githubImportResult.replayability_summary }}
                          <span v-if="githubImportResult.tests_require_review">&middot; {{ githubImportResult.tests_require_review }} tests require review</span>
                        </div>
                        <div v-if="githubImportResult.detected_base_url" class="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                          <GlobeAltIcon class="h-3.5 w-3.5" />
                          Base URL: <span class="font-mono">{{ githubImportResult.detected_base_url }}</span>
                          <span v-if="githubImportResult.base_url_auto_detected" class="text-emerald-600 dark:text-emerald-400">(auto-detected)</span>
                        </div>
                        <!-- Enterprise: Project confidence & state -->
                        <div class="mt-2 flex items-center gap-3">
                          <span v-if="githubImportResult.project_confidence != null"
                            class="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
                            :class="{
                              'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300': githubImportResult.project_confidence >= 80,
                              'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300': githubImportResult.project_confidence >= 50 && githubImportResult.project_confidence < 80,
                              'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300': githubImportResult.project_confidence < 50,
                            }"
                          >
                            Confidence: {{ githubImportResult.project_confidence }}%
                          </span>
                          <span v-if="githubImportResult.project_state"
                            class="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
                            :class="{
                              'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300': githubImportResult.project_state === 'fully_imported',
                              'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300': githubImportResult.project_state === 'needs_configuration' || githubImportResult.project_state === 'repo_runtime',
                              'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300': githubImportResult.project_state === 'partially_imported',
                              'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300': githubImportResult.project_state === 'source_linked_only',
                            }"
                          >
                            {{ formatImportState(githubImportResult.project_state) }}
                          </span>
                          <span v-if="githubImportResult.pipeline_version" class="text-[10px] text-slate-400">
                            v{{ githubImportResult.pipeline_version }}
                          </span>
                        </div>
                      </div>

                      <!-- Runtime Requirements (framework-runtime Playwright APIs — blue info, not warnings) -->
                      <div v-if="partialDetails.framework_runtime_patterns?.length" class="rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4">
                        <div class="flex items-center gap-2 mb-2">
                          <InformationCircleIcon class="h-5 w-5 text-blue-600" />
                          <p class="text-sm font-medium text-blue-800 dark:text-blue-300">Runtime Requirements</p>
                        </div>
                        <p class="text-xs text-blue-700 dark:text-blue-300 mb-2">
                          These tests use {{ importedFramework }} APIs that run via <span class="font-mono font-semibold">{{ frameworkRuntimeCmd }}</span> and are not natively replayed step-by-step. They are fully runnable.
                        </p>
                        <div class="flex flex-wrap gap-1">
                          <span
                            v-for="pat in partialDetails.framework_runtime_patterns"
                            :key="pat"
                            class="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-800/40 text-blue-700 dark:text-blue-300 font-mono"
                          >{{ pat }}</span>
                        </div>
                      </div>

                      <!-- Partial Import Details (genuine gaps that need attention) -->
                      <div v-if="hasPartialDetails && (partialDetails.unresolved_helpers?.length || partialDetails.missing_fixtures?.length || partialDetails.missing_env_vars?.length || partialDetails.retry_wrappers?.length || partialDetails.unsupported_patterns?.length || partialDetails.auth_setup_dependencies?.length || partialDetails.unresolved_assertions?.length)"
                        class="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4">
                        <div class="flex items-center gap-2 mb-2">
                          <ExclamationTriangleIcon class="h-5 w-5 text-amber-600" />
                          <p class="text-sm font-medium text-amber-800 dark:text-amber-300">Partial Import Details</p>
                        </div>
                        <div class="space-y-2 text-xs text-amber-800 dark:text-amber-200">
                          <p v-if="partialDetails.unresolved_helpers?.length"><span class="font-semibold">Unresolved helpers:</span> {{ partialDetails.unresolved_helpers.join(', ') }}</p>
                          <p v-if="partialDetails.missing_fixtures?.length"><span class="font-semibold">Missing fixtures:</span> {{ partialDetails.missing_fixtures.join(', ') }}</p>
                          <p v-if="partialDetails.missing_env_vars?.length"><span class="font-semibold">Missing env vars:</span> {{ partialDetails.missing_env_vars.join(', ') }}</p>
                          <p v-if="partialDetails.retry_wrappers?.length"><span class="font-semibold">Retry/wrapper patterns:</span> {{ partialDetails.retry_wrappers.join(', ') }}</p>
                          <p v-if="partialDetails.unsupported_patterns?.length"><span class="font-semibold">Unsupported patterns:</span> {{ partialDetails.unsupported_patterns.join(', ') }}</p>
                          <p v-if="partialDetails.auth_setup_dependencies?.length"><span class="font-semibold">Auth/setup dependencies:</span> {{ partialDetails.auth_setup_dependencies.join(', ') }}</p>
                          <p v-if="partialDetails.unresolved_assertions?.length"><span class="font-semibold">Unresolved assertions:</span> {{ partialDetails.unresolved_assertions.join(', ') }}</p>
                        </div>
                      </div>

                      <!-- Enterprise: Pre-run Validation -->
                      <div v-if="githubImportResult.validation && !githubImportResult.validation.is_runnable" class="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4">
                        <div class="flex items-center gap-2 mb-2">
                          <ExclamationTriangleIcon class="h-5 w-5 text-red-600" />
                          <p class="text-sm font-medium text-red-700 dark:text-red-300">Pre-run Validation Issues</p>
                        </div>
                        <ul class="space-y-1 text-xs text-red-600 dark:text-red-400 ml-7 list-disc">
                          <li v-for="reason in githubImportResult.validation.blocking_reasons" :key="reason">{{ reason }}</li>
                        </ul>
                      </div>

                      <!-- Enterprise: Pipeline Trace (collapsible) -->
                      <div v-if="githubImportResult.trace" class="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <button
                          @click="showPipelineTrace = !showPipelineTrace"
                          class="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                          <div class="flex items-center gap-2">
                            <ClockIcon class="h-4 w-4 text-slate-400" />
                            <p class="text-sm font-medium text-slate-900 dark:text-white">Pipeline Trace</p>
                            <span class="text-[10px] text-slate-400">{{ Math.round(githubImportResult.trace.total_duration_ms / 1000000) }}ms total</span>
                          </div>
                          <ChevronDownIcon class="h-4 w-4 text-slate-400 transition-transform" :class="{ '-rotate-90': !showPipelineTrace }" />
                        </button>
                        <div v-if="showPipelineTrace" class="px-4 pb-3 space-y-1">
                          <div v-for="stage in githubImportResult.trace.stages" :key="stage.name"
                            class="flex items-center justify-between py-1 text-xs"
                          >
                            <div class="flex items-center gap-2">
                              <span class="h-2 w-2 rounded-full flex-shrink-0"
                                :class="{
                                  'bg-emerald-500': stage.status === 'success',
                                  'bg-amber-500': stage.status === 'warning',
                                  'bg-red-500': stage.status === 'error',
                                  'bg-slate-400': stage.status === 'skipped',
                                }"
                              ></span>
                              <span class="text-slate-700 dark:text-slate-300">{{ stage.name }}</span>
                            </div>
                            <span class="text-slate-400">{{ Math.round(stage.duration_ms / 1000000) }}ms</span>
                          </div>
                        </div>
                      </div>

                      <!-- Auth Flow Detection -->
                      <div v-if="githubImportResult.auth_flows && (githubImportResult.auth_flows.has_login_flow || githubImportResult.auth_flows.has_token_auth || githubImportResult.auth_flows.has_storage_state)" class="rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4">
                        <div class="flex items-center gap-2 mb-2">
                          <ShieldCheckIcon class="h-4 w-4 text-blue-600" />
                          <p class="text-sm font-medium text-blue-700 dark:text-blue-300">Authentication Detected</p>
                        </div>
                        <div class="space-y-1 text-xs text-blue-600 dark:text-blue-400">
                          <p v-if="githubImportResult.auth_flows.has_login_flow" class="flex items-center gap-1.5">
                            <LockClosedIcon class="h-3 w-3" /> Login flow detected
                            <span v-if="githubImportResult.auth_flows.login_urls?.length" class="text-blue-500">({{ githubImportResult.auth_flows.login_urls.join(', ') }})</span>
                          </p>
                          <p v-if="githubImportResult.auth_flows.has_token_auth" class="flex items-center gap-1.5">
                            <KeyIcon class="h-3 w-3" /> Token-based auth headers found
                          </p>
                          <p v-if="githubImportResult.auth_flows.has_storage_state" class="flex items-center gap-1.5">
                            <CircleStackIcon class="h-3 w-3" /> Storage state: {{ githubImportResult.auth_flows.storage_state_path }}
                          </p>
                        </div>
                      </div>

                      <!-- Tag Summary -->
                      <div v-if="githubImportResult.tag_summary && Object.keys(githubImportResult.tag_summary).length" class="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4">
                        <div class="flex items-center gap-2 mb-3">
                          <TagIcon class="h-4 w-4 text-purple-500" />
                          <p class="text-sm font-medium text-slate-900 dark:text-white">Auto-detected Tags</p>
                        </div>
                        <div class="flex flex-wrap gap-1.5">
                          <span
                            v-for="(count, tag) in githubImportResult.tag_summary"
                            :key="tag"
                            :class="tagColor(tag)"
                            class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                          >
                            {{ tag }}
                            <span class="opacity-60">&times;{{ count }}</span>
                          </span>
                        </div>
                      </div>

                      <!-- Suite Breakdown -->
                      <div v-if="githubImportResult.suite_details?.length" class="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                          <p class="text-sm font-medium text-slate-900 dark:text-white">Suite Breakdown</p>
                        </div>
                        <div class="divide-y divide-slate-100 dark:divide-slate-700 max-h-60 overflow-y-auto">
                          <div v-for="(suite, si) in githubImportResult.suite_details" :key="si">
                            <button
                              class="w-full flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors text-left"
                              @click="toggleSuite(si)"
                            >
                              <div class="flex items-center gap-2 min-w-0">
                                <ChevronDownIcon
                                  class="h-3.5 w-3.5 text-slate-400 transition-transform flex-shrink-0"
                                  :class="{ '-rotate-90': !expandedSuites.has(si) }"
                                />
                                <BeakerIcon class="h-3.5 w-3.5 text-purple-500 flex-shrink-0" />
                                <span class="text-sm text-slate-900 dark:text-white truncate">{{ suite.name }}</span>
                                <span v-if="suite.suite_health"
                                  class="inline-flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                                  :class="{
                                    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300': suite.suite_health === 'fully_imported',
                                    'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300': suite.suite_health === 'partial',
                                    'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300': suite.suite_health === 'needs_review',
                                  }"
                                >{{ formatSuiteHealth(suite.suite_health) }}</span>
                              </div>
                              <div class="flex items-center gap-3 flex-shrink-0 ml-2">
                                <span class="text-xs text-slate-500">{{ suite.test_count }} tests</span>
                                <span class="text-xs text-slate-400">{{ suite.step_count }} steps</span>
                              </div>
                            </button>
                            <!-- Expanded test list -->
                            <div v-if="expandedSuites.has(si)" class="bg-slate-50/50 dark:bg-slate-900/30 px-4 pb-2">
                              <div v-for="(test, ti) in suite.tests" :key="ti" class="py-1.5 pl-6 border-l-2 border-slate-200 dark:border-slate-600 ml-1">
                                <div class="flex items-start justify-between gap-2">
                                  <div class="min-w-0">
                                    <p class="text-xs text-slate-700 dark:text-slate-300 truncate">{{ test.name }}</p>
                                    <div class="flex items-center gap-1 mt-0.5">
                                      <span v-if="test.classification" class="text-[10px] px-1.5 py-0 rounded font-medium"
                                        :class="classificationStyle(test.classification)"
                                      >{{ formatClassification(test.classification) }}</span>
                                      <span v-if="test.test_type" class="text-[10px] px-1.5 py-0 rounded bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-300 font-medium">{{ test.test_type }}</span>
                                      <span v-if="test.priority" class="text-[10px] px-1.5 py-0 rounded font-medium"
                                        :class="{
                                          'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300': test.priority === 'critical',
                                          'bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300': test.priority === 'high',
                                          'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300': test.priority === 'medium',
                                        }"
                                      >{{ test.priority }}</span>
                                      <span
                                        v-for="tag in (test.tags || []).slice(0, 3)"
                                        :key="tag"
                                        :class="tagColor(tag)"
                                        class="text-[10px] px-1.5 py-0 rounded-full font-medium"
                                      >{{ tag }}</span>
                                      <span v-if="(test.tags || []).length > 3" class="text-[10px] text-slate-400">+{{ test.tags.length - 3 }}</span>
                                    </div>
                                  </div>
                                  <div class="flex items-center gap-2 flex-shrink-0 text-[10px] text-slate-400">
                                    <span v-if="test.import_state"
                                      class="px-1.5 py-0 rounded font-medium"
                                      :class="{
                                        'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300': test.import_state === 'fully_imported',
                                        'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300': test.import_state === 'needs_configuration' || test.import_state === 'repo_runtime',
                                        'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300': test.import_state === 'partially_imported',
                                        'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300': test.import_state === 'source_linked_only',
                                      }"
                                      :title="test.import_state === 'repo_runtime' ? `Runs via ${importedFramework} CLI` : test.unresolved_deps?.length ? 'Unresolved: ' + test.unresolved_deps.map(d => d.name).join(', ') : ''"
                                    >{{ formatImportState(test.import_state) }}</span>
                                    <span v-else-if="test.import_status"
                                      class="px-1.5 py-0 rounded font-medium"
                                      :class="{
                                        'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300': test.import_status === 'complete',
                                        'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300': test.import_status === 'framework_runtime',
                                        'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300': test.import_status === 'partial',
                                        'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300': test.import_status === 'needs_review',
                                      }"
                                      :title="test.import_status === 'framework_runtime' ? `Runs via ${importedFramework} CLI` : test.unresolved_helpers?.length ? 'Unresolved: ' + test.unresolved_helpers.join(', ') : ''"
                                    >{{ test.import_status === 'complete' ? 'Fully Imported' : test.import_status === 'framework_runtime' ? 'CLI Runnable' : test.import_status === 'partial' ? 'Partially Imported' : 'Needs Review' }}</span>
                                    <span v-else-if="test.confidence != null && test.confidence < 100"
                                      class="px-1.5 py-0 rounded font-medium"
                                      :class="{
                                        'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300': test.confidence >= 80,
                                        'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300': test.confidence >= 50 && test.confidence < 80,
                                        'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300': test.confidence < 50,
                                      }"
                                      :title="test.unresolved_helpers?.length ? 'Unresolved: ' + test.unresolved_helpers.join(', ') : ''"
                                    >{{ test.confidence }}%</span>
                                    <span>{{ test.step_count }} steps</span>
                                    <span v-if="test.source_line" class="flex items-center gap-0.5">
                                      <CodeBracketIcon class="h-2.5 w-2.5" />L{{ test.source_line }}
                                    </span>
                                  </div>
                                  <!-- Confidence Explanation (collapsible) -->
                                  <div v-if="test.confidence_explanation" class="mt-1.5">
                                    <button
                                      @click="toggleConfidencePanel(suite.name + '-' + tIdx)"
                                      class="inline-flex items-center gap-1 text-[10px] font-medium transition-colors"
                                      :class="{
                                        'text-emerald-600 hover:text-emerald-700 dark:text-emerald-400': test.confidence_explanation.level === 'high',
                                        'text-amber-600 hover:text-amber-700 dark:text-amber-400': test.confidence_explanation.level === 'medium',
                                        'text-red-600 hover:text-red-700 dark:text-red-400': test.confidence_explanation.level === 'low',
                                      }"
                                    >
                                      <ChevronDownIcon class="h-3 w-3 transition-transform" :class="{ '-rotate-90': !expandedConfidence[suite.name + '-' + tIdx] }" />
                                      Confidence: {{ test.confidence_explanation.level.charAt(0).toUpperCase() + test.confidence_explanation.level.slice(1) }}
                                    </button>
                                    <div v-if="expandedConfidence[suite.name + '-' + tIdx]" class="mt-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 space-y-1">
                                      <div
                                        v-for="(factor, fi) in test.confidence_explanation.factors"
                                        :key="fi"
                                        class="flex items-start gap-1.5 text-[11px]"
                                      >
                                        <span v-if="factor.status === 'pass'" class="text-emerald-500 mt-px flex-shrink-0">&#10003;</span>
                                        <span v-else-if="factor.status === 'warn'" class="text-amber-500 mt-px flex-shrink-0">&#9888;</span>
                                        <span v-else class="text-red-500 mt-px flex-shrink-0">&#10007;</span>
                                        <span :class="{
                                          'text-slate-700 dark:text-slate-300': factor.status === 'pass',
                                          'text-amber-700 dark:text-amber-300': factor.status === 'warn',
                                          'text-red-700 dark:text-red-300': factor.status === 'fail',
                                        }">{{ factor.label }}</span>
                                      </div>
                                    </div>
                                  </div>
                                  <!-- Runtime Requirements Banner (framework-runtime Playwright APIs) -->
                                  <div v-if="test.import_state === 'repo_runtime' || test.import_status === 'framework_runtime'" class="mt-1.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700/50 rounded-lg px-3 py-2">
                                    <div class="flex items-start gap-1.5">
                                      <InformationCircleIcon class="h-3.5 w-3.5 text-blue-500 mt-0.5 flex-shrink-0" />
                                      <div class="min-w-0">
                                        <p class="text-[11px] font-semibold text-blue-800 dark:text-blue-300">
                                          Runs via {{ importedFramework }} CLI
                                        </p>
                                        <p class="text-[10px] text-blue-700 dark:text-blue-400 mt-0.5">
                                          This test uses {{ importedFramework }} APIs not natively replayed step-by-step. It runs via <span class="font-mono">{{ frameworkRuntimeCmd }}</span> and is fully runnable.
                                        </p>
                                        <div v-if="test.unsupported_patterns?.length" class="flex flex-wrap gap-1 mt-1">
                                          <span
                                            v-for="pat in test.unsupported_patterns"
                                            :key="pat"
                                            class="text-[9px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-800/40 text-blue-700 dark:text-blue-300 font-mono"
                                          >{{ pat }}</span>
                                        </div>
                                        <!-- Route Details -->
                                        <div v-if="test.route_details?.length" class="mt-1.5 space-y-1">
                                          <div v-for="(rd, ri) in test.route_details" :key="ri"
                                            class="text-[10px] bg-white/60 dark:bg-slate-800/40 border border-blue-100 dark:border-blue-800/30 rounded px-2 py-1"
                                          >
                                            <div class="flex items-center gap-1.5 flex-wrap">
                                              <span class="font-semibold text-blue-800 dark:text-blue-200">
                                                {{ rd.alias || 'Route' }}
                                              </span>
                                              <span v-if="rd.http_method" class="px-1 rounded bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-mono text-[9px]">{{ rd.http_method }}</span>
                                              <span v-if="rd.behavior && rd.behavior !== 'unknown'" class="px-1 rounded bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 text-[9px]">{{ formatRouteBehavior(rd.behavior) }}</span>
                                              <span :class="rd.is_resolved ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'" class="text-[9px] font-medium">
                                                {{ rd.is_resolved ? '✓ resolved' : '⚠ unresolved' }}
                                              </span>
                                            </div>
                                            <div class="font-mono text-[9px] text-slate-600 dark:text-slate-400 mt-0.5 truncate" :title="rd.url_pattern">
                                              {{ rd.url_pattern }}
                                            </div>
                                            <div v-if="rd.variable && !rd.is_resolved" class="text-[9px] text-red-600 dark:text-red-400 mt-0.5">
                                              Variable: <span class="font-mono">{{ rd.variable }}</span> — {{ rd.source_file || 'unknown source' }}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  <!-- Step Source Provenance -->
                                  <div v-if="test.source_file" class="mt-1 text-[10px] text-slate-400 dark:text-slate-500 font-mono truncate">
                                    {{ test.source_file }}{{ test.source_line ? ':' + test.source_line : '' }}
                                  </div>
                                  <!-- Debuggability: link to test in project view -->
                                  <div v-if="githubImportResult?.project?.id" class="mt-1">
                                    <router-link
                                      :to="`/test-projects/${githubImportResult.project.id}`"
                                      class="inline-flex items-center gap-1 text-[10px] text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-medium"
                                    >
                                      <ArrowTopRightOnSquareIcon class="h-2.5 w-2.5" />
                                      View in project
                                    </router-link>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <!-- Configure Variables -->
                      <div v-if="detectedVars.length" class="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                          <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2">
                              <CodeBracketIcon class="h-4 w-4 text-amber-500" />
                              <p class="text-sm font-medium text-slate-900 dark:text-white">Import Health Report</p>
                              <span v-if="unresolvedVarCount > 0" class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                                {{ unresolvedVarCount }} required
                              </span>
                              <span v-else class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                All configured
                              </span>
                            </div>
                            <button
                              v-if="unresolvedVarCount > 0"
                              @click="autoFillSampleValues"
                              class="text-[11px] text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-medium transition-colors"
                            >
                              Auto-fill samples
                            </button>
                          </div>
                          <!-- Run Readiness Summary -->
                          <div v-if="githubImportResult?.run_readiness" class="mt-2.5 flex items-center gap-3 flex-wrap">
                            <div class="flex items-center gap-1.5">
                              <div class="w-24 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                <div class="h-full rounded-full transition-all"
                                  :class="{
                                    'bg-emerald-500': githubImportResult.run_readiness.percent_runnable >= 80,
                                    'bg-amber-500': githubImportResult.run_readiness.percent_runnable >= 50 && githubImportResult.run_readiness.percent_runnable < 80,
                                    'bg-red-500': githubImportResult.run_readiness.percent_runnable < 50,
                                  }"
                                  :style="{ width: (githubImportResult.run_readiness.percent_runnable ?? githubImportResult.run_readiness.percent_ready) + '%' }"
                                ></div>
                              </div>
                              <span class="text-[11px] font-medium"
                                :class="{
                                  'text-emerald-600 dark:text-emerald-400': githubImportResult.run_readiness.percent_runnable >= 80,
                                  'text-amber-600 dark:text-amber-400': githubImportResult.run_readiness.percent_runnable >= 50 && githubImportResult.run_readiness.percent_runnable < 80,
                                  'text-red-600 dark:text-red-400': githubImportResult.run_readiness.percent_runnable < 50,
                                }"
                              >{{ githubImportResult.run_readiness.percent_runnable ?? githubImportResult.run_readiness.percent_ready }}% runnable</span>
                            </div>
                            <span class="text-[10px] text-slate-500 dark:text-slate-400">
                              {{ githubImportResult.run_readiness.tests_ready }} native
                              <template v-if="githubImportResult.run_readiness.tests_framework_runtime"> &middot; {{ githubImportResult.run_readiness.tests_framework_runtime }} via CLI</template>
                              <template v-if="githubImportResult.run_readiness.tests_need_config"> &middot; {{ githubImportResult.run_readiness.tests_need_config }} need config</template>
                              <template v-if="githubImportResult.run_readiness.tests_partial"> &middot; {{ githubImportResult.run_readiness.tests_partial }} partial</template>
                            </span>
                          </div>
                        </div>

                        <div class="divide-y divide-slate-100 dark:divide-slate-700">
                          <div
                            v-for="(v, vi) in detectedVars"
                            :key="v.name"
                            class="px-4 py-3"
                          >
                            <div class="flex items-center gap-3">
                              <!-- Variable name -->
                              <div class="flex items-center gap-1.5 min-w-[120px] flex-shrink-0">
                                <LockClosedIcon v-if="v.var_type === 'secret'" class="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                                <GlobeAltIcon v-else-if="v.var_type === 'url'" class="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
                                <CodeBracketIcon v-else class="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                                <code class="text-xs font-mono font-medium text-slate-900 dark:text-white">${{ v.name }}</code>
                                <span v-if="v.source" class="inline-flex items-center px-1 py-0 rounded text-[9px] font-medium bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                                  {{ v.source.replace('_', ' ') }}
                                </span>
                              </div>

                              <!-- Value input -->
                              <div class="flex-1 relative">
                                <input
                                  v-if="v.var_type === 'secret'"
                                  :type="varVisibility[v.name] ? 'text' : 'password'"
                                  v-model="varValues[v.name]"
                                  :placeholder="v.editValue ? '' : 'Enter secret value...'"
                                  class="block w-full rounded-md border-0 py-1.5 px-2.5 pr-8 text-xs bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-purple-500 font-mono"
                                />
                                <input
                                  v-else
                                  type="text"
                                  v-model="varValues[v.name]"
                                  :placeholder="v.editValue ? '' : 'Enter value...'"
                                  class="block w-full rounded-md border-0 py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-purple-500 font-mono"
                                />
                                <!-- Toggle visibility for secrets -->
                                <button
                                  v-if="v.var_type === 'secret'"
                                  @click="varVisibility[v.name] = !varVisibility[v.name]"
                                  class="absolute inset-y-0 right-0 flex items-center pr-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                                >
                                  <EyeIcon v-if="!varVisibility[v.name]" class="h-3.5 w-3.5" />
                                  <EyeSlashIcon v-else class="h-3.5 w-3.5" />
                                </button>
                              </div>

                              <!-- Status badge -->
                              <div class="flex-shrink-0 w-28 text-right">
                                <span v-if="varValues[v.name]" class="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                  <CheckCircleIcon class="h-3.5 w-3.5" />
                                  {{ v.default ? 'Auto-resolved' : 'Configured' }}
                                </span>
                                <span v-else class="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                                  <ExclamationTriangleIcon class="h-3.5 w-3.5" />
                                  Required
                                </span>
                              </div>
                            </div>

                            <!-- Used by tests -->
                            <div v-if="v.used_by?.length" class="mt-1.5 pl-5">
                              <p class="text-[10px] text-slate-400 dark:text-slate-500 mb-0.5">Used in:</p>
                              <div class="flex flex-wrap gap-1">
                                <span
                                  v-for="testName in v.used_by.slice(0, 4)"
                                  :key="testName"
                                  class="inline-flex items-center gap-0.5 px-1.5 py-0 rounded text-[10px] bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400"
                                >
                                  <BeakerIcon class="h-2.5 w-2.5" />
                                  {{ testName }}
                                </span>
                                <span v-if="v.used_by.length > 4" class="text-[10px] text-slate-400">+{{ v.used_by.length - 4 }} more</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <!-- Save / Run footer -->
                        <div class="px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                          <div v-if="unresolvedVarCount > 0" class="flex items-center gap-2 mb-3 px-2 py-1.5 rounded-md bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                            <ExclamationTriangleIcon class="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                            <p class="text-[11px] text-amber-700 dark:text-amber-300">
                              Cannot run tests &mdash; {{ unresolvedVarCount }} variable{{ unresolvedVarCount > 1 ? 's' : '' }} missing
                            </p>
                          </div>
                          <div class="flex items-center justify-end gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              :loading="savingVars"
                              @click="saveVariables"
                            >
                              Save Configuration
                            </Button>
                          </div>
                        </div>
                      </div>

                      <!-- Detected Test Data -->
                      <div v-if="detectedTestDataItems.length" class="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                          <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2">
                              <CircleStackIcon class="h-4 w-4 text-cyan-500" />
                              <p class="text-sm font-medium text-slate-900 dark:text-white">Detected Test Data</p>
                              <span class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300">
                                {{ detectedTestDataItems.length }} items
                              </span>
                            </div>
                            <button
                              @click="showTestDataExpanded = !showTestDataExpanded"
                              class="text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-medium transition-colors"
                            >
                              {{ showTestDataExpanded ? 'Collapse' : 'Expand' }}
                            </button>
                          </div>
                          <!-- Summary row -->
                          <div v-if="testDataSummary" class="flex flex-wrap gap-2 mt-2">
                            <span v-if="testDataSummary.runtime_config" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                              <CogIcon class="h-2.5 w-2.5" /> {{ testDataSummary.runtime_config }} config
                            </span>
                            <span v-if="testDataSummary.test_inputs" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                              <DocumentTextIcon class="h-2.5 w-2.5" /> {{ testDataSummary.test_inputs }} API inputs
                            </span>
                            <span v-if="testDataSummary.ui_inputs" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                              <CursorArrowRaysIcon class="h-2.5 w-2.5" /> {{ testDataSummary.ui_inputs }} UI inputs
                            </span>
                            <span v-if="testDataSummary.expected_values" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                              <CheckCircleIcon class="h-2.5 w-2.5" /> {{ testDataSummary.expected_values }} assertions
                            </span>
                            <span v-if="testDataSummary.unresolved" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                              <ExclamationTriangleIcon class="h-2.5 w-2.5" /> {{ testDataSummary.unresolved }} unresolved
                            </span>
                          </div>
                        </div>

                        <div v-if="showTestDataExpanded" class="divide-y divide-slate-100 dark:divide-slate-700 max-h-80 overflow-y-auto">
                          <div
                            v-for="(item, idx) in detectedTestDataItems"
                            :key="idx"
                            class="px-4 py-2.5"
                          >
                            <div class="flex items-center gap-2">
                              <!-- Category badge -->
                              <span
                                class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium flex-shrink-0"
                                :class="testDataCategoryClass(item.category)"
                              >
                                {{ testDataCategoryLabel(item.category) }}
                              </span>
                              <!-- Name -->
                              <code class="text-xs font-mono font-medium text-slate-900 dark:text-white truncate">{{ item.name }}</code>
                              <!-- Confidence dot -->
                              <span
                                class="h-1.5 w-1.5 rounded-full flex-shrink-0"
                                :class="{
                                  'bg-emerald-500': item.confidence === 'high',
                                  'bg-amber-500': item.confidence === 'medium',
                                  'bg-red-400': item.confidence === 'low'
                                }"
                                :title="item.confidence + ' confidence'"
                              ></span>
                              <!-- Unresolved badge -->
                              <span v-if="!item.resolved" class="text-[10px] text-red-500 dark:text-red-400 flex-shrink-0">unresolved</span>
                            </div>
                            <div class="mt-1 pl-0 flex items-center gap-2">
                              <span v-if="item.value" class="text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate max-w-[300px]" :title="item.value">{{ item.value }}</span>
                              <span v-else-if="item.expression" class="text-[11px] font-mono text-amber-600 dark:text-amber-400 italic truncate max-w-[300px]" :title="item.expression">{{ item.expression }}</span>
                              <span class="text-[10px] text-slate-400 dark:text-slate-500 flex-shrink-0">{{ item.usage.replace('_', ' ') }}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <!-- Warnings -->
                      <div v-if="githubImportResult.errors?.length" class="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4">
                        <p class="text-xs font-medium text-amber-600 dark:text-amber-400 mb-1">Warnings:</p>
                        <ul class="text-xs text-amber-600/80 dark:text-amber-400/80 space-y-0.5">
                          <li v-for="(err, i) in githubImportResult.errors.slice(0, 5)" :key="i">• {{ err }}</li>
                          <li v-if="githubImportResult.errors.length > 5">...and {{ githubImportResult.errors.length - 5 }} more</li>
                        </ul>
                      </div>
                    </div>

                    <!-- Import Error -->
                    <div v-if="githubImportError" class="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4">
                      <div class="flex items-center gap-2">
                        <XCircleIcon class="h-5 w-5 text-red-600" />
                        <p class="text-sm font-medium text-red-700 dark:text-red-300">{{ githubImportError }}</p>
                      </div>
                    </div>

                    <!-- How it works -->
                    <div v-if="!githubImportResult && !githubImporting" class="rounded-xl bg-gradient-to-br from-slate-50 to-purple-50 dark:from-slate-900 dark:to-purple-900/20 p-4 border border-slate-200/50 dark:border-slate-700">
                      <h4 class="text-sm font-medium text-slate-900 dark:text-white mb-3">How it works</h4>
                      <div class="space-y-2">
                        <div class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <span class="flex h-5 w-5 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900/50 text-xs font-medium text-purple-600 dark:text-purple-400">1</span>
                          Clones the repository and detects Playwright config
                        </div>
                        <div class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <span class="flex h-5 w-5 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900/50 text-xs font-medium text-purple-600 dark:text-purple-400">2</span>
                          Scans for test files (.spec.ts, .test.ts, .spec.js, .test.js)
                        </div>
                        <div class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <span class="flex h-5 w-5 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900/50 text-xs font-medium text-purple-600 dark:text-purple-400">3</span>
                          Parses test suites, cases, and steps into Assure format
                        </div>
                        <div class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <span class="flex h-5 w-5 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900/50 text-xs font-medium text-purple-600 dark:text-purple-400">4</span>
                          Creates a fully configured Assure project automatically
                        </div>
                      </div>
                    </div>
                    </template>

                    <!-- STEP 2: Guided Variable Configuration -->
                    <template v-if="importStep === 'configure'">
                      <!-- Mini Import Summary -->
                      <div class="rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 p-3">
                        <div class="flex items-center gap-2">
                          <CheckCircleIcon class="h-4 w-4 text-emerald-600" />
                          <p class="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                            Imported {{ githubImportResult?.suites }} suites, {{ githubImportResult?.test_cases }} test cases, {{ githubImportResult?.steps }} steps
                          </p>
                        </div>
                      </div>

                      <!-- Auth Guidance Banner (Issue 5: enhanced with purpose + scopes) -->
                      <div v-if="groupedVars.secrets.length" class="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4">
                        <div class="flex items-start gap-3">
                          <ShieldCheckIcon class="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                          <div class="flex-1 space-y-2">
                            <p class="text-sm font-medium text-amber-800 dark:text-amber-200">Authentication Required</p>
                            <!-- Show specific auth purpose from backend guidance -->
                            <div v-if="authGuidanceList.length" class="space-y-2">
                              <div v-for="ag in authGuidanceList" :key="ag.var_name" class="text-xs text-amber-700/90 dark:text-amber-300/90">
                                <p>{{ ag.purpose }}</p>
                                <div v-if="ag.create_steps" class="mt-1.5 pl-3 border-l-2 border-amber-300 dark:border-amber-700 space-y-1">
                                  <p class="font-medium text-amber-800 dark:text-amber-200">Create token:</p>
                                  <p>{{ ag.create_steps }}</p>
                                  <div v-if="ag.scopes?.length" class="flex items-center gap-1 flex-wrap mt-1">
                                    <span class="text-[10px] text-amber-600 dark:text-amber-400 font-medium">Required scopes:</span>
                                    <span
                                      v-for="scope in ag.scopes"
                                      :key="scope"
                                      class="inline-flex items-center px-1.5 py-0 rounded text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 font-mono"
                                    >{{ scope }}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                            <p v-else class="text-xs text-amber-700/80 dark:text-amber-300/80">
                              We detected {{ groupedVars.secrets.length }} authentication variable{{ groupedVars.secrets.length > 1 ? 's' : '' }} in your tests.
                              Configure them below to run tests successfully, or skip and set them up later.
                            </p>
                          </div>
                        </div>
                      </div>

                      <!-- Import Health Report -->
                      <div v-if="replayability" class="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <!-- Header -->
                        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                          <div class="flex items-center gap-2">
                            <ShieldCheckIcon class="h-4 w-4 text-purple-500" />
                            <p class="text-sm font-medium text-slate-900 dark:text-white">Import Health Report</p>
                            <span class="text-[11px] text-slate-400 dark:text-slate-500">{{ replayability.total }} tests</span>
                          </div>
                          <!-- Overall readiness pill -->
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium"
                            :class="replayabilityReadinessPillClass">
                            {{ replayabilityReadinessLabel }}
                          </span>
                        </div>

                        <!-- Segmented progress bar -->
                        <div class="px-4 pt-3 pb-1">
                          <div class="w-full h-2 rounded-full overflow-hidden flex gap-px bg-slate-100 dark:bg-slate-700">
                            <div v-if="replayability.fully_replayable"
                              class="bg-emerald-500 h-full transition-all rounded-l-full"
                              :class="{ 'rounded-r-full': !replayability.skipped_advanced && !replayability.needs_config && !replayability.unsupported }"
                              :style="{ width: pct(replayability.fully_replayable) }"
                              :title="`${replayability.fully_replayable} fully replayable`"
                            ></div>
                            <div v-if="replayability.skipped_advanced"
                              class="bg-blue-400 h-full transition-all"
                              :class="{ 'rounded-l-full': !replayability.fully_replayable, 'rounded-r-full': !replayability.needs_config && !replayability.unsupported }"
                              :style="{ width: pct(replayability.skipped_advanced) }"
                              :title="`${replayability.skipped_advanced} skipped advanced checks`"
                            ></div>
                            <div v-if="replayability.needs_config"
                              class="bg-amber-400 h-full transition-all"
                              :class="{ 'rounded-l-full': !replayability.fully_replayable && !replayability.skipped_advanced, 'rounded-r-full': !replayability.unsupported }"
                              :style="{ width: pct(replayability.needs_config) }"
                              :title="`${replayability.needs_config} need configuration`"
                            ></div>
                            <div v-if="replayability.unsupported"
                              class="bg-slate-400 dark:bg-slate-500 h-full transition-all rounded-r-full"
                              :class="{ 'rounded-l-full': !replayability.fully_replayable && !replayability.skipped_advanced && !replayability.needs_config }"
                              :style="{ width: pct(replayability.unsupported) }"
                              :title="`${replayability.unsupported} unsupported`"
                            ></div>
                          </div>
                        </div>

                        <!-- 4-category legend row -->
                        <div class="px-4 py-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
                          <!-- Fully replayable -->
                          <div class="flex items-center gap-1.5 text-xs">
                            <span class="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0"></span>
                            <span class="font-semibold text-slate-900 dark:text-white">{{ replayability.fully_replayable }}</span>
                            <span class="text-slate-500 dark:text-slate-400">Fully replayable</span>
                          </div>
                          <!-- Skipped advanced checks -->
                          <div class="flex items-center gap-1.5 text-xs">
                            <span class="w-2 h-2 rounded-full bg-blue-400 flex-shrink-0"></span>
                            <span class="font-semibold text-slate-900 dark:text-white">{{ replayability.skipped_advanced ?? 0 }}</span>
                            <span class="text-slate-500 dark:text-slate-400">Skipped advanced checks</span>
                          </div>
                          <!-- Needs config -->
                          <div class="flex items-center gap-1.5 text-xs">
                            <span class="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0"></span>
                            <span class="font-semibold text-slate-900 dark:text-white">{{ replayability.needs_config }}</span>
                            <span class="text-slate-500 dark:text-slate-400">Needs manual configuration</span>
                          </div>
                          <!-- Unsupported -->
                          <div class="flex items-center gap-1.5 text-xs">
                            <span class="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500 flex-shrink-0"></span>
                            <span class="font-semibold text-slate-900 dark:text-white">{{ replayability.unsupported ?? 0 }}</span>
                            <span class="text-slate-500 dark:text-slate-400">Unsupported</span>
                          </div>
                        </div>

                        <!-- Legend explanations (collapsed, only show when non-zero) -->
                        <div class="border-t border-slate-100 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700 text-[11px]">
                          <div v-if="replayability.fully_replayable" class="px-4 py-2 flex items-start gap-2.5">
                            <CheckCircleIcon class="h-3.5 w-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />
                            <div>
                              <span class="font-medium text-slate-700 dark:text-slate-300">Fully replayable</span>
                              <span class="text-slate-400 dark:text-slate-500"> — All steps are captured and can run without changes.</span>
                            </div>
                          </div>
                          <div v-if="replayability.skipped_advanced" class="px-4 py-2 flex items-start gap-2.5">
                            <BoltIcon class="h-3.5 w-3.5 text-blue-400 flex-shrink-0 mt-0.5" />
                            <div>
                              <span class="font-medium text-slate-700 dark:text-slate-300">Replayable with skipped advanced checks</span>
                              <span class="text-slate-400 dark:text-slate-500"> — All browser interactions run normally. Network interception steps (mocks / route handlers) are skipped since they require a proxy layer.</span>
                            </div>
                          </div>
                          <div v-if="replayability.needs_config" class="px-4 py-2 flex items-start gap-2.5">
                            <CogIcon class="h-3.5 w-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                            <div>
                              <span class="font-medium text-slate-700 dark:text-slate-300">Needs manual configuration</span>
                              <span class="text-slate-400 dark:text-slate-500"> — Missing secrets, env vars, or helper implementations. Configure the variables above and re-run to activate these tests.</span>
                            </div>
                          </div>
                          <div v-if="replayability.unsupported" class="px-4 py-2 flex items-start gap-2.5">
                            <NoSymbolIcon class="h-3.5 w-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                            <div>
                              <span class="font-medium text-slate-700 dark:text-slate-300">Unsupported</span>
                              <span class="text-slate-400 dark:text-slate-500"> — Tests rely entirely on network mocking or have no importable steps. These cannot be converted to browser-based replays.</span>
                            </div>
                          </div>
                        </div>

                        <!-- Per-test detail rows (non-replayable only) -->
                        <div v-if="nonReplayableDetails.length" class="border-t border-slate-100 dark:border-slate-700">
                          <div class="px-4 py-2 flex items-center justify-between">
                            <p class="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Affected tests</p>
                            <button v-if="nonReplayableDetails.length > 5" @click="showAllHealthDetails = !showAllHealthDetails"
                              class="text-[10px] text-purple-600 dark:text-purple-400 hover:underline">
                              {{ showAllHealthDetails ? 'Show less' : `Show all ${nonReplayableDetails.length}` }}
                            </button>
                          </div>
                          <div class="divide-y divide-slate-50 dark:divide-slate-700/50">
                            <div v-for="(d, idx) in (showAllHealthDetails ? nonReplayableDetails : nonReplayableDetails.slice(0, 5))"
                              :key="idx" class="px-4 py-2 flex items-center gap-2">
                              <!-- Status dot + badge -->
                              <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wide flex-shrink-0"
                                :class="{
                                  'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300': d.status === 'skipped_advanced',
                                  'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300': d.status === 'needs_config',
                                  'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400': d.status === 'unsupported',
                                }"
                              >
                                <component :is="healthStatusIcon(d.status)" class="h-2.5 w-2.5" />
                                {{ healthStatusLabel(d.status) }}
                              </span>
                              <span class="text-[11px] text-slate-700 dark:text-slate-300 truncate flex-1 min-w-0">{{ d.test_name }}</span>
                              <span v-if="d.reason" class="text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-[180px] flex-shrink-0"
                                :title="d.reason">&mdash; {{ d.reason }}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <!-- Grouped Variable Configuration -->
                      <div class="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                          <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2">
                              <CodeBracketIcon class="h-4 w-4 text-purple-500" />
                              <p class="text-sm font-medium text-slate-900 dark:text-white">Detected Variables</p>
                              <span class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                                {{ detectedVars.length }} found
                              </span>
                            </div>
                            <button
                              type="button"
                              v-if="unresolvedVarCount > 0"
                              @click="autoFillSampleValues"
                              class="text-[11px] text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-medium transition-colors"
                            >
                              Auto-fill samples
                            </button>
                          </div>
                        </div>

                        <div class="divide-y divide-slate-100 dark:divide-slate-700">
                          <!-- Auth / Secret Variables Group -->
                          <template v-if="groupedVars.secrets.length">
                            <div class="px-4 py-2 bg-amber-50/50 dark:bg-amber-900/10">
                              <p class="text-[11px] font-medium text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                                <LockClosedIcon class="h-3 w-3" /> Authentication &amp; Secrets
                              </p>
                            </div>
                            <div
                              v-for="v in groupedVars.secrets"
                              :key="v.name"
                              class="px-4 py-3"
                            >
                              <div class="flex items-center gap-3">
                                <div class="flex items-center gap-1.5 min-w-[120px] flex-shrink-0">
                                  <LockClosedIcon class="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                                  <code class="text-xs font-mono font-medium text-slate-900 dark:text-white">${{ v.name }}</code>
                                  <!-- Alias badge (Issue 1) -->
                                  <span v-if="getAliasFor(v.name)" class="inline-flex items-center px-1 py-0 rounded text-[9px] font-medium bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300">alias</span>
                                </div>
                                <!-- Alias: show "use primary" selector instead of input -->
                                <template v-if="getAliasFor(v.name)">
                                  <div class="flex-1">
                                    <div class="flex items-center gap-2">
                                      <label class="flex items-center gap-1.5 cursor-pointer">
                                        <input type="checkbox" v-model="aliasMapping[v.name]" class="rounded border-slate-300 text-purple-600 focus:ring-purple-500 h-3.5 w-3.5" />
                                        <span class="text-xs text-slate-600 dark:text-slate-300">
                                          Use <code class="font-mono text-purple-600 dark:text-purple-400">${{ getAliasFor(v.name).alias_of }}</code>
                                        </span>
                                      </label>
                                    </div>
                                    <p class="text-[10px] text-slate-400 mt-0.5">{{ getAliasFor(v.name).reason }}</p>
                                  </div>
                                </template>
                                <!-- Normal secret input -->
                                <template v-else>
                                  <div class="flex-1 relative">
                                    <input
                                      :type="varVisibility[v.name] ? 'text' : 'password'"
                                      v-model="varValues[v.name]"
                                      placeholder="Enter secret value..."
                                      class="block w-full rounded-md border-0 py-1.5 px-2.5 pr-8 text-xs bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-purple-500 font-mono"
                                    />
                                    <button
                                      type="button"
                                      @click="varVisibility[v.name] = !varVisibility[v.name]"
                                      class="absolute inset-y-0 right-0 flex items-center pr-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                                    >
                                      <EyeIcon v-if="!varVisibility[v.name]" class="h-3.5 w-3.5" />
                                      <EyeSlashIcon v-else class="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </template>
                                <div class="flex-shrink-0 w-24 text-right">
                                  <span v-if="varValues[v.name] || aliasMapping[v.name]" class="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                    <CheckCircleIcon class="h-3.5 w-3.5" /> {{ aliasMapping[v.name] ? 'Mapped' : 'Configured' }}
                                  </span>
                                  <span v-else class="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                                    <ExclamationTriangleIcon class="h-3.5 w-3.5" /> Required
                                  </span>
                                </div>
                              </div>
                              <p v-if="!getAliasFor(v.name) && varGuidanceText(v)" class="mt-1 pl-5 text-[11px] text-slate-500 dark:text-slate-400 italic">
                                {{ varGuidanceText(v) }}
                              </p>
                              <div v-if="v.used_by?.length" class="mt-1.5 pl-5">
                                <div class="flex flex-wrap gap-1">
                                  <span class="text-[10px] text-slate-400">Used in:</span>
                                  <span
                                    v-for="testName in v.used_by.slice(0, 3)"
                                    :key="testName"
                                    class="inline-flex items-center gap-0.5 px-1.5 py-0 rounded text-[10px] bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400"
                                  >
                                    <BeakerIcon class="h-2.5 w-2.5" />
                                    {{ testName }}
                                  </span>
                                  <span v-if="v.used_by.length > 3" class="text-[10px] text-slate-400">+{{ v.used_by.length - 3 }} more</span>
                                </div>
                              </div>
                            </div>
                          </template>

                          <!-- URL Variables Group -->
                          <template v-if="groupedVars.urls.length">
                            <div class="px-4 py-2 bg-blue-50/50 dark:bg-blue-900/10">
                              <p class="text-[11px] font-medium text-blue-700 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                                <GlobeAltIcon class="h-3 w-3" /> URLs &amp; Endpoints
                              </p>
                            </div>
                            <div
                              v-for="v in groupedVars.urls"
                              :key="v.name"
                              class="px-4 py-3"
                            >
                              <div class="flex items-center gap-3">
                                <div class="flex items-center gap-1.5 min-w-[120px] flex-shrink-0">
                                  <GlobeAltIcon class="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
                                  <code class="text-xs font-mono font-medium text-slate-900 dark:text-white">${{ v.name }}</code>
                                </div>
                                <div class="flex-1">
                                  <input
                                    type="text"
                                    v-model="varValues[v.name]"
                                    placeholder="Enter URL..."
                                    class="block w-full rounded-md border-0 py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-purple-500 font-mono"
                                  />
                                </div>
                                <div class="flex-shrink-0 w-24 text-right">
                                  <span v-if="varValues[v.name]" class="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                    <CheckCircleIcon class="h-3.5 w-3.5" /> Configured
                                  </span>
                                  <span v-else class="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                    Optional
                                  </span>
                                </div>
                              </div>
                              <p v-if="varGuidanceText(v)" class="mt-1 pl-5 text-[11px] text-slate-500 dark:text-slate-400 italic">
                                {{ varGuidanceText(v) }}
                              </p>
                            </div>
                          </template>

                          <!-- String / Other Variables Group -->
                          <template v-if="groupedVars.strings.length">
                            <div class="px-4 py-2 bg-slate-50/50 dark:bg-slate-800/50">
                              <p class="text-[11px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                <CodeBracketIcon class="h-3 w-3" /> Other Variables
                              </p>
                            </div>
                            <div
                              v-for="v in groupedVars.strings"
                              :key="v.name"
                              class="px-4 py-3"
                            >
                              <div class="flex items-center gap-3">
                                <div class="flex items-center gap-1.5 min-w-[120px] flex-shrink-0">
                                  <CodeBracketIcon class="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                                  <code class="text-xs font-mono font-medium text-slate-900 dark:text-white">${{ v.name }}</code>
                                </div>
                                <div class="flex-1">
                                  <input
                                    type="text"
                                    v-model="varValues[v.name]"
                                    :placeholder="v.default ? '' : 'Enter value...'"
                                    class="block w-full rounded-md border-0 py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-purple-500 font-mono"
                                  />
                                </div>
                                <div class="flex-shrink-0 w-24 text-right">
                                  <span v-if="varValues[v.name]" class="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                    <CheckCircleIcon class="h-3.5 w-3.5" /> {{ v.default ? 'Auto-resolved' : 'Configured' }}
                                  </span>
                                  <span v-else class="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                    Optional
                                  </span>
                                </div>
                              </div>
                              <p v-if="varGuidanceText(v)" class="mt-1 pl-5 text-[11px] text-slate-500 dark:text-slate-400 italic">
                                {{ varGuidanceText(v) }}
                              </p>
                              <div v-if="v.used_by?.length" class="mt-1.5 pl-5">
                                <div class="flex flex-wrap gap-1">
                                  <span class="text-[10px] text-slate-400">Used in:</span>
                                  <span
                                    v-for="testName in v.used_by.slice(0, 3)"
                                    :key="testName"
                                    class="inline-flex items-center gap-0.5 px-1.5 py-0 rounded text-[10px] bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400"
                                  >
                                    <BeakerIcon class="h-2.5 w-2.5" />
                                    {{ testName }}
                                  </span>
                                  <span v-if="v.used_by.length > 3" class="text-[10px] text-slate-400">+{{ v.used_by.length - 3 }} more</span>
                                </div>
                              </div>
                            </div>
                          </template>
                        </div>
                      </div>

                      <!-- Derived Headers Info (auto-generated, read-only) -->
                      <div v-if="derivedHeaders.length" class="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div class="px-4 py-2.5 border-b border-slate-200 dark:border-slate-700">
                          <div class="flex items-center gap-2">
                            <ShieldCheckIcon class="h-3.5 w-3.5 text-slate-400" />
                            <p class="text-[11px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">Auto-generated Headers</p>
                          </div>
                        </div>
                        <div class="px-4 py-3 space-y-2">
                          <div
                            v-for="dh in derivedHeaders"
                            :key="dh.name"
                            class="flex items-center gap-2 text-xs"
                          >
                            <code class="font-mono text-slate-500 dark:text-slate-400">{{ dh.name }}:</code>
                            <code class="font-mono text-slate-700 dark:text-slate-300">{{ dh.value }}</code>
                            <span class="text-[10px] text-slate-400">← from ${{ dh.depends_on }}</span>
                          </div>
                          <p class="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                            These headers are auto-generated at runtime from the secrets above.
                          </p>
                        </div>
                      </div>

                      <!-- Test Data (Issue 3: enhanced with values) -->
                      <div v-if="classifiedTestData.length || detectedTestDataItems.length" class="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div class="px-4 py-2.5 border-b border-slate-200 dark:border-slate-700">
                          <div class="flex items-center gap-2">
                            <CircleStackIcon class="h-3.5 w-3.5 text-blue-400" />
                            <p class="text-[11px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">Test Data</p>
                            <span class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                              {{ mergedTestData.length }}
                            </span>
                          </div>
                        </div>
                        <div class="px-4 py-3 space-y-1.5">
                          <div
                            v-for="td in mergedTestData.slice(0, 10)"
                            :key="td.name"
                            class="text-xs"
                          >
                            <div class="flex items-start gap-2">
                              <code class="font-mono text-slate-600 dark:text-slate-300 flex-shrink-0">{{ td.name }}</code>
                              <template v-if="td.values?.length">
                                <div class="flex flex-wrap gap-1">
                                  <span
                                    v-for="(val, vi) in td.values.slice(0, 4)"
                                    :key="vi"
                                    class="inline-flex items-center px-1.5 py-0 rounded text-[10px] bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 font-mono truncate max-w-[180px]"
                                  >{{ val }}</span>
                                  <span v-if="td.values.length > 4" class="text-[10px] text-slate-400">+{{ td.values.length - 4 }} more</span>
                                </div>
                              </template>
                              <template v-else-if="td.default">
                                <span class="text-slate-400">=</span>
                                <span class="text-slate-500 dark:text-slate-400 truncate max-w-[200px] font-mono">{{ td.default }}</span>
                              </template>
                            </div>
                            <div v-if="td.used_in?.length" class="mt-0.5 pl-4">
                              <span class="text-[10px] text-slate-400">Used in: {{ td.used_in.slice(0, 2).join(', ') }}{{ td.used_in.length > 2 ? ` +${td.used_in.length - 2} more` : '' }}</span>
                            </div>
                          </div>
                          <p v-if="mergedTestData.length > 10" class="text-[10px] text-slate-400">+{{ mergedTestData.length - 10 }} more</p>
                        </div>
                      </div>

                      <!-- Dynamic Data Patterns (AST-detected) -->
                      <div v-if="dynamicPatterns.length" class="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 overflow-hidden">
                        <div class="px-4 py-2.5 border-b border-amber-200 dark:border-amber-800/50">
                          <div class="flex items-center gap-2">
                            <BoltIcon class="h-3.5 w-3.5 text-amber-500" />
                            <p class="text-[11px] font-medium text-amber-700 dark:text-amber-400 uppercase tracking-wider">Dynamic Data Patterns</p>
                            <span class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                              {{ dynamicPatterns.length }}
                            </span>
                          </div>
                        </div>
                        <div class="px-4 py-3 space-y-2">
                          <div
                            v-for="(dp, i) in dynamicPatterns"
                            :key="i"
                            class="flex items-center gap-2 text-xs"
                          >
                            <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium"
                              :class="{
                                'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300': dp.type === 'faker',
                                'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300': dp.type === 'uuid' || dp.type === 'nanoid',
                                'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300': dp.type === 'timestamp',
                                'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300': dp.type === 'random',
                              }"
                            >{{ dp.type }}</span>
                            <code class="font-mono text-slate-600 dark:text-slate-300">{{ dp.expression }}</code>
                            <span v-if="dp.example_value" class="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">&rarr; {{ dp.example_value }}</span>
                            <span v-else class="text-[10px] text-amber-500 dark:text-amber-400">&rarr; generated at runtime</span>
                          </div>
                          <p class="text-[10px] text-amber-600 dark:text-amber-400 mt-1">
                            These values are generated dynamically during execution — they are not frozen at import time.
                          </p>
                        </div>
                      </div>

                      <!-- Framework Constructs (Issue 2: reclassified from unresolved) -->
                      <div v-if="frameworkConstructs.length" class="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div class="px-4 py-2.5 border-b border-slate-200 dark:border-slate-700">
                          <div class="flex items-center gap-2">
                            <CodeBracketIcon class="h-3.5 w-3.5 text-indigo-400" />
                            <p class="text-[11px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">Framework Expressions Detected</p>
                          </div>
                        </div>
                        <div class="px-4 py-3 space-y-1.5">
                          <p class="text-[10px] text-slate-500 dark:text-slate-400 mb-2">
                            Playwright matchers and locators are preserved in assertions:
                          </p>
                          <div
                            v-for="(fc, i) in frameworkConstructs.slice(0, 8)"
                            :key="i"
                            class="flex items-center gap-2 text-xs"
                          >
                            <span class="inline-flex items-center px-1.5 py-0 rounded text-[10px] font-medium"
                              :class="{
                                'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300': fc.kind === 'matcher',
                                'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300': fc.kind === 'locator',
                                'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300': fc.kind === 'assertion',
                              }"
                            >{{ fc.kind }}</span>
                            <code class="font-mono text-slate-600 dark:text-slate-300">{{ fc.expression }}</code>
                            <span v-if="fc.count > 1" class="inline-flex items-center px-1 py-0 rounded text-[9px] font-medium bg-slate-200 text-slate-600 dark:bg-slate-600 dark:text-slate-300">&times;{{ fc.count }}</span>
                          </div>
                          <p v-if="frameworkConstructs.length > 8" class="text-[10px] text-slate-400">+{{ frameworkConstructs.length - 8 }} more</p>
                          <p class="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                            These are evaluated during test execution.
                          </p>
                        </div>
                      </div>

                      <!-- True Unresolved Expressions (only if any remain after framework construct filtering) -->
                      <div v-if="unresolvedExpressions.length" class="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 overflow-hidden">
                        <div class="px-4 py-2.5 border-b border-red-200 dark:border-red-800/50">
                          <div class="flex items-center gap-2">
                            <ExclamationTriangleIcon class="h-3.5 w-3.5 text-red-500" />
                            <p class="text-[11px] font-medium text-red-700 dark:text-red-400 uppercase tracking-wider">Unresolved Expressions</p>
                            <span class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                              {{ unresolvedExpressions.length }}
                            </span>
                            <!-- Severity summary badges -->
                            <span v-if="unresolvedBySeverity.blocking" class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-red-200 text-red-800 dark:bg-red-800/40 dark:text-red-200">{{ unresolvedBySeverity.blocking }} blocking</span>
                            <span v-if="unresolvedBySeverity['execution-risk']" class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-orange-200 text-orange-800 dark:bg-orange-800/40 dark:text-orange-200">{{ unresolvedBySeverity['execution-risk'] }} exec-risk</span>
                          </div>
                        </div>
                        <div class="px-4 py-3 space-y-2">
                          <div
                            v-for="(ue, i) in unresolvedExpressions.slice(0, 10)"
                            :key="i"
                            class="space-y-0.5"
                          >
                            <div class="flex items-center gap-2 text-xs">
                              <!-- Severity badge -->
                              <span class="inline-flex items-center px-1.5 py-0 rounded text-[9px] font-medium flex-shrink-0"
                                :class="{
                                  'bg-red-200 text-red-800 dark:bg-red-800/40 dark:text-red-200': ue.severity === 'blocking',
                                  'bg-orange-200 text-orange-800 dark:bg-orange-800/40 dark:text-orange-200': ue.severity === 'execution-risk',
                                  'bg-amber-200 text-amber-800 dark:bg-amber-800/40 dark:text-amber-200': ue.severity === 'assertion-risk',
                                  'bg-slate-200 text-slate-600 dark:bg-slate-600/40 dark:text-slate-300': ue.severity === 'low-impact' || !ue.severity,
                                }"
                              >{{ ue.severity || 'unknown' }}</span>
                              <code class="font-mono text-red-600 dark:text-red-400 truncate max-w-[280px]">{{ ue.expression }}</code>
                              <span class="text-[10px] text-slate-400 flex-shrink-0">({{ ue.context }})</span>
                            </div>
                            <!-- Source file -->
                            <div v-if="ue.source_file" class="pl-[70px] text-[10px] text-slate-400 dark:text-slate-500 font-mono truncate">
                              {{ ue.source_file }}
                            </div>
                            <!-- Suggested fix -->
                            <div v-if="ue.suggested_fix" class="pl-[70px] flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400">
                              <span class="font-medium">Fix:</span> {{ ue.suggested_fix }}
                            </div>
                          </div>
                          <p v-if="unresolvedExpressions.length > 10" class="text-[10px] text-slate-400">+{{ unresolvedExpressions.length - 10 }} more</p>
                        </div>
                      </div>

                      <!-- Import Details (collapsible) -->
                      <details class="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <summary class="px-4 py-3 cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors flex items-center gap-2 list-none">
                          <ChevronRightIcon class="h-3.5 w-3.5 text-slate-400 transition-transform" />
                          View Import Details
                        </summary>
                        <div class="border-t border-slate-200 dark:border-slate-700 p-4 space-y-4">
                          <!-- Tag Summary -->
                          <div v-if="githubImportResult?.tag_summary && Object.keys(githubImportResult.tag_summary).length">
                            <div class="flex items-center gap-2 mb-2">
                              <TagIcon class="h-3.5 w-3.5 text-purple-500" />
                              <p class="text-xs font-medium text-slate-900 dark:text-white">Auto-detected Tags</p>
                            </div>
                            <div class="flex flex-wrap gap-1.5">
                              <span
                                v-for="(count, tag) in githubImportResult.tag_summary"
                                :key="tag"
                                :class="tagColor(tag)"
                                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                              >
                                {{ tag }}
                                <span class="opacity-60">&times;{{ count }}</span>
                              </span>
                            </div>
                          </div>

                          <!-- Suite Breakdown -->
                          <div v-if="githubImportResult?.suite_details?.length">
                            <div class="flex items-center gap-2 mb-2">
                              <BeakerIcon class="h-3.5 w-3.5 text-purple-500" />
                              <p class="text-xs font-medium text-slate-900 dark:text-white">Suite Breakdown</p>
                            </div>
                            <div class="divide-y divide-slate-100 dark:divide-slate-700 max-h-40 overflow-y-auto rounded-lg border border-slate-100 dark:border-slate-700">
                              <div v-for="(suite, si) in githubImportResult.suite_details" :key="si" class="flex items-center justify-between px-3 py-2 text-xs">
                                <span class="text-slate-700 dark:text-slate-300 truncate">{{ suite.name }}</span>
                                <span class="text-slate-400 flex-shrink-0 ml-2">{{ suite.test_count }} tests</span>
                              </div>
                            </div>
                          </div>

                          <!-- Detected Test Data -->
                          <div v-if="detectedTestDataItems.length">
                            <div class="flex items-center gap-2 mb-2">
                              <CircleStackIcon class="h-3.5 w-3.5 text-cyan-500" />
                              <p class="text-xs font-medium text-slate-900 dark:text-white">Detected Test Data</p>
                              <span class="text-[10px] text-slate-400">{{ detectedTestDataItems.length }} items</span>
                            </div>
                            <div v-if="testDataSummary" class="flex flex-wrap gap-1.5">
                              <span v-if="testDataSummary.runtime_config" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                                {{ testDataSummary.runtime_config }} config
                              </span>
                              <span v-if="testDataSummary.test_inputs" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                                {{ testDataSummary.test_inputs }} API inputs
                              </span>
                              <span v-if="testDataSummary.ui_inputs" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                                {{ testDataSummary.ui_inputs }} UI inputs
                              </span>
                            </div>
                          </div>

                          <!-- Warnings -->
                          <div v-if="githubImportResult?.errors?.length">
                            <p class="text-xs font-medium text-amber-600 dark:text-amber-400 mb-1">Warnings:</p>
                            <ul class="text-xs text-amber-600/80 dark:text-amber-400/80 space-y-0.5">
                              <li v-for="(err, i) in githubImportResult.errors.slice(0, 5)" :key="i">&bull; {{ err }}</li>
                            </ul>
                          </div>
                        </div>
                      </details>
                    </template>
                  </div>

                  <!-- Modal Footer -->
                  <div class="mt-6 flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-700">
                    <!-- Left side: Skip option on configure step -->
                    <div>
                      <button
                        v-if="importStep === 'configure'"
                        type="button"
                        @click="skipVariableConfig"
                        class="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 underline underline-offset-2 transition-colors"
                      >
                        Skip, I'll configure later
                      </button>
                    </div>
                    <!-- Right side: Action buttons -->
                    <div class="flex items-center gap-3">
                    <Button variant="secondary" @click="closeGitHubImportModal">
                      {{ githubImportResult ? 'Close' : 'Cancel' }}
                    </Button>
                    <Button
                      v-if="importStep === 'configure' && !varsSaved"
                      variant="purple"
                      :loading="savingVars"
                      @click="saveAndOpenProject"
                    >
                      <template #icon>
                        <ShieldCheckIcon class="h-4 w-4" />
                      </template>
                      Save &amp; Open Project
                    </Button>
                    <Button
                      v-else-if="githubImportResult && detectedVars.length && !varsSaved"
                      variant="purple"
                      :loading="savingVars"
                      :disabled="unresolvedVarCount > 0"
                      @click="saveAndOpenProject"
                    >
                      Save &amp; Open Project
                    </Button>
                    <Button
                      v-else-if="githubImportResult"
                      variant="purple"
                      @click="goToImportedProject"
                    >
                      <template #icon>
                        <ArrowRightIcon class="h-4 w-4" />
                      </template>
                      Open Project
                    </Button>
                    <Button
                      v-else
                      variant="purple"
                      type="submit"
                      :loading="githubImporting"
                      :disabled="!githubImport.repoUrl"
                    >
                      <template #icon v-if="!githubImporting">
                        <ArrowDownTrayIcon class="h-4 w-4" />
                      </template>
                      {{ githubImporting ? 'Importing...' : 'Import Repository' }}
                    </Button>
                    </div>
                  </div>
                </form>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </TransitionRoot>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import {
  PlusIcon,
  FolderIcon,
  BeakerIcon,
  CheckCircleIcon,
  XCircleIcon,
  ChevronRightIcon,
  GlobeAltIcon,
  DocumentTextIcon,
  CommandLineIcon,
  CpuChipIcon,
  SparklesIcon,
  ArrowTrendingUpIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  ArrowDownTrayIcon,
  LinkIcon,
  ArrowRightIcon,
  TagIcon,
  CodeBracketIcon,
  ChevronDownIcon,
  KeyIcon,
  EyeIcon,
  EyeSlashIcon,
  LockClosedIcon,
  ExclamationCircleIcon,
  ShieldCheckIcon,
  CircleStackIcon,
  CogIcon,
  CursorArrowRaysIcon,
  BoltIcon,
  PlayIcon,
  ClockIcon,
  ArrowTopRightOnSquareIcon,
  NoSymbolIcon,
  InformationCircleIcon,
} from '@heroicons/vue/24/outline'
import { PageHeader, Card, Button, Badge, StatusBadge, SearchInput, EmptyState, LoadingSpinner } from '@/components/common'
import AgentQAPanel from '@/components/AgentQAPanel.vue'
import PolicyHubPanel from '@/components/PolicyHubPanel.vue'
import { assureApi } from '@/services/assureApi'
import { usePermissions } from '@/composables/usePermissions'
import { useRoute, useRouter } from 'vue-router'

// Setup permissions
const { canCreateTest, canDeleteTest, canUpdateTest, isAdmin } = usePermissions()

// Router for handling query params
const route = useRoute()
const router = useRouter()

// ── Assure sub-tabs. Agent Testing is the default landing tab; Web
// Testing deep-links as ?tab=web (legacy ?tab=agents still lands on agents).
const assureTabs = [
  { key: 'agents', label: 'Agent Testing', icon: CpuChipIcon, sparkle: true },
  { key: 'projects', label: 'Web Testing', icon: CommandLineIcon },
]
const activeTab = ref(route.query.tab === 'web' ? 'projects' : 'agents')
const agentProjectId = ref(localStorage.getItem('agentqa_project') || '')
// Sub-view inside the Agent Testing tab: agent tests vs this project's Policy Hub.
const agentSubView = ref(route.query.view === 'policy' ? 'policy' : 'tests')

function switchTab(key) {
  activeTab.value = key
  router.replace({ query: { ...route.query, tab: key === 'projects' ? 'web' : undefined } })
}

watch(agentProjectId, (id) => {
  if (id) localStorage.setItem('agentqa_project', id)
})

const projects = ref([])

// Default the agent-testing project to a real one once projects load (the
// remembered id may point at a deleted project).
watch(projects, (list) => {
  if (!list.length) return
  if (!agentProjectId.value || !list.some((p) => p.id === agentProjectId.value)) {
    agentProjectId.value = list[0].id
  }
})
const loading = ref(true)
const showCreateModal = ref(false)
const showDeleteModal = ref(false)
const creating = ref(false)
const deleting = ref(false)
const searchQuery = ref('')
const projectToDelete = ref(null)

// GitHub import state
const showGitHubImportModal = ref(false)
const githubImporting = ref(false)
const githubImportStatus = ref('')
const githubImportResult = ref(null)
const githubImportError = ref('')
const expandedSuites = ref(new Set())
const showPipelineTrace = ref(false)
const expandedConfidence = ref({})

const toggleConfidencePanel = (key) => {
  expandedConfidence.value = { ...expandedConfidence.value, [key]: !expandedConfidence.value[key] }
}
const githubImport = ref({
  repoUrl: '',
  projectName: '',
  baseUrl: '',
})

// Variables configuration state
const varValues = ref({})
const varVisibility = ref({})
const savingVars = ref(false)
const varsSaved = ref(false)
const showTestDataExpanded = ref(false)

// Import wizard step: 'form' (input) | 'configure' (variable setup after import)
const importStep = ref('form')

// Computed: detected variables from import result (backward compat flat list)
const detectedVars = computed(() => {
  if (!githubImportResult.value?.detected_variables) return []
  return githubImportResult.value.detected_variables
})

// Computed: classified variables from import result (new pipeline)
const classifiedVars = computed(() => {
  return githubImportResult.value?.classified_variables || null
})

// Computed: count of variables still needing values
const unresolvedVarCount = computed(() => {
  return detectedVars.value.filter(v => !varValues.value[v.name]).length
})

// Computed: whether all required vars are configured
const allVarsConfigured = computed(() => unresolvedVarCount.value === 0 && detectedVars.value.length > 0)

// Computed: count of tests with unresolved helpers (partial imports)
const partialImportCount = computed(() => {
  if (githubImportResult.value?.tests_require_review != null) {
    return githubImportResult.value.tests_require_review
  }
  const suites = githubImportResult.value?.suite_details || []
  let count = 0
  for (const suite of suites) {
    for (const test of (suite.tests || [])) {
      if (
        test.import_state === 'partially_imported' ||
        test.import_state === 'needs_configuration' ||
        test.import_state === 'source_linked_only' ||
        test.unresolved_helpers?.length > 0
      ) count++
    }
  }
  return count
})

// Computed: detected test data items from import result
const detectedTestDataItems = computed(() => {
  return githubImportResult.value?.detected_test_data?.items || []
})

// Computed: test data summary from import result
const testDataSummary = computed(() => {
  return githubImportResult.value?.detected_test_data?.summary || null
})

// Computed: variables grouped by priority (secrets > urls > strings)
// Uses the new classified_variables if available, falls back to flat detected_variables
const groupedVars = computed(() => {
  const cv = classifiedVars.value
  if (cv) {
    return {
      secrets: cv.secrets || [],
      urls: (cv.runtime_variables || []).filter(v => v.var_type === 'url'),
      strings: (cv.runtime_variables || []).filter(v => v.var_type !== 'url'),
    }
  }
  // Fallback to flat list
  const secrets = []
  const urls = []
  const strings = []
  for (const v of detectedVars.value) {
    if (v.var_type === 'secret') secrets.push(v)
    else if (v.var_type === 'url') urls.push(v)
    else strings.push(v)
  }
  return { secrets, urls, strings }
})

// Computed: derived headers (auto-generated, not shown as user variables)
const derivedHeaders = computed(() => {
  return classifiedVars.value?.derived_headers || []
})

// Computed: classified test data items
const classifiedTestData = computed(() => {
  return classifiedVars.value?.test_data || []
})

// Computed: dynamic patterns detected by AST parser (Date.now, faker, uuid, etc.)
const dynamicPatterns = computed(() => {
  return classifiedVars.value?.dynamic_patterns || []
})

// Computed: unresolved expressions from AST parser
const unresolvedExpressions = computed(() => {
  return classifiedVars.value?.unresolved || []
})

// Computed: unresolved expression counts grouped by severity
const unresolvedBySeverity = computed(() => {
  const counts = {}
  for (const ue of unresolvedExpressions.value) {
    const sev = ue.severity || 'unknown'
    counts[sev] = (counts[sev] || 0) + 1
  }
  return counts
})

// Computed: framework constructs (reclassified from unresolved — Issue 2)
const frameworkConstructs = computed(() => {
  return classifiedVars.value?.framework_constructs || []
})

// Computed: auth guidance from backend (Issue 5)
const authGuidanceList = computed(() => {
  return classifiedVars.value?.auth_guidance || []
})

// Computed: replayability status (Issue 4)
const replayability = computed(() => {
  return githubImportResult.value?.replayability || null
})

// Details for tests that are not fully replayable, sorted by severity
const nonReplayableDetails = computed(() => {
  const details = replayability.value?.details || []
  const order = { needs_config: 0, skipped_advanced: 1, unsupported: 2 }
  return details
    .filter(d => d.status !== 'replayable')
    .sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9))
})

const showAllHealthDetails = ref(false)

// Percentage helper for the segmented progress bar
const pct = (count) => {
  const total = replayability.value?.total || 1
  return (count / total * 100).toFixed(1) + '%'
}

// Overall readiness pill label + colour
const replayabilityReadinessLabel = computed(() => {
  const r = replayability.value
  if (!r || r.total === 0) return 'No tests'
  const runnable = (r.fully_replayable || 0) + (r.skipped_advanced || 0)
  const pct = Math.round(runnable / r.total * 100)
  if (pct === 100) return '100% ready'
  if (pct >= 80) return `${pct}% ready`
  if (pct >= 50) return `${pct}% ready`
  return `${pct}% ready`
})

const replayabilityReadinessPillClass = computed(() => {
  const r = replayability.value
  if (!r || r.total === 0) return 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
  const runnable = (r.fully_replayable || 0) + (r.skipped_advanced || 0)
  const pct = runnable / r.total * 100
  if (pct >= 80) return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
  if (pct >= 50) return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
  return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
})

// Per-row icon + label for health detail rows
const healthStatusIcon = (status) => {
  if (status === 'skipped_advanced') return BoltIcon
  if (status === 'needs_config') return CogIcon
  return NoSymbolIcon
}
const healthStatusLabel = (status) => {
  if (status === 'skipped_advanced') return 'Skipped'
  if (status === 'needs_config') return 'Config'
  return 'Unsupported'
}

const importOverallStatus = computed(() => {
  return githubImportResult.value?.overall_status || 'Import Completed with Warnings'
})

const partialDetails = computed(() => {
  return githubImportResult.value?.partial_import_details || {}
})

const hasPartialDetails = computed(() => {
  const pd = partialDetails.value
  return Boolean(
    pd.unresolved_helpers?.length ||
    pd.missing_fixtures?.length ||
    pd.missing_env_vars?.length ||
    pd.retry_wrappers?.length ||
    pd.unsupported_patterns?.length ||
    pd.framework_runtime_patterns?.length ||
    pd.auth_setup_dependencies?.length ||
    pd.unresolved_assertions?.length
  )
})

const frameworkRuntimeCount = computed(() => {
  return githubImportResult.value?.run_readiness?.tests_framework_runtime ?? 0
})

const importedFramework = computed(() => githubImportResult.value?.framework || 'playwright')

const frameworkRuntimeCmd = computed(() => {
  if (githubImportResult.value?.fallback_runtime_cmd) return githubImportResult.value.fallback_runtime_cmd
  return importedFramework.value === 'selenium' ? 'mvn test' : 'npx playwright test'
})

// Alias mapping state (Issue 1)
const aliasMapping = ref({})

// Helper: get alias info for a secret name (Issue 1)
const getAliasFor = (name) => {
  return (classifiedVars.value?.secret_aliases || []).find(a => a.name === name) || null
}

// Computed: merged test data from classified + detected sources (Issue 3)
const mergedTestData = computed(() => {
  const classified = classifiedTestData.value || []
  const detected = detectedTestDataItems.value || []
  const byName = {}
  for (const item of classified) {
    byName[item.name] = { ...item, values: item.values || (item.value ? [item.value] : []) }
  }
  for (const item of detected) {
    if (byName[item.name]) {
      const existing = byName[item.name]
      if (item.value && !existing.values.includes(item.value)) {
        existing.values.push(item.value)
      }
      if (item.used_in && !existing.used_in) existing.used_in = item.used_in
    } else {
      byName[item.name] = { ...item, values: item.values || (item.value ? [item.value] : []) }
    }
  }
  return Object.values(byName)
})

// Count of secret/auth variables needing values
const authVarCount = computed(() => {
  return groupedVars.value.secrets.filter(v => !varValues.value[v.name]).length
})

// Helper: generate guidance text for a variable
const varGuidanceText = (v) => {
  const lower = v.name.toLowerCase()
  if (v.var_type === 'secret') {
    if (lower.includes('github') || lower.includes('gh_')) return 'GitHub Personal Access Token (Settings \u2192 Developer settings \u2192 Tokens)'
    if (lower.includes('api_key') || lower.includes('apikey')) return 'API key for authentication'
    if (lower.includes('token')) return 'Authentication token or API key'
    if (lower.includes('password') || lower.includes('pass')) return 'Password or secret credential'
    return 'Secret value \u2014 will be stored securely'
  }
  if (v.var_type === 'url') {
    if (lower.includes('base')) return 'Base URL for the application under test'
    if (lower.includes('api')) return 'API endpoint URL'
    return 'URL value'
  }
  if (lower.includes('user') || lower.includes('owner')) return 'Username or account identifier'
  if (lower.includes('repo')) return 'Repository name'
  if (lower.includes('email')) return 'Email address'
  return ''
}

// Helper: category badge classes
const testDataCategoryClass = (category) => {
  const classes = {
    runtime_config: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    test_input: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    ui_input: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
    expected_output: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    constant: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
  }
  return classes[category] || 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
}

// Helper: category display labels
const testDataCategoryLabel = (category) => {
  const labels = {
    runtime_config: 'Config',
    test_input: 'API Input',
    ui_input: 'UI Input',
    expected_output: 'Expected',
    constant: 'Constant',
  }
  return labels[category] || category
}

// Initialize variable values when import result arrives
watch(githubImportResult, (result) => {
  if (result?.detected_variables) {
    const vals = {}
    const vis = {}
    for (const v of result.detected_variables) {
      vals[v.name] = v.default || ''
      vis[v.name] = false
    }
    varValues.value = vals
    varVisibility.value = vis
    varsSaved.value = false
  }
})

const newProject = ref({
  name: '',
  description: '',
  base_url: '',
  framework: 'playwright',
  language: 'typescript',
})

const stats = computed(() => ({
  totalProjects: projects.value.length,
  totalSuites: projects.value.reduce((acc, p) => acc + (p.suite_count || 0), 0),
  passedTests: projects.value.reduce((acc, p) => acc + (p.passed_runs || 0), 0),
  failedTests: projects.value.reduce((acc, p) => acc + (p.failed_runs || 0), 0),
}))

const filteredProjects = computed(() => {
  if (!searchQuery.value) return projects.value
  const query = searchQuery.value.toLowerCase()
  return projects.value.filter(p =>
    p.name.toLowerCase().includes(query) ||
    p.description?.toLowerCase().includes(query) ||
    p.base_url?.toLowerCase().includes(query)
  )
})

const fetchProjects = async () => {
  loading.value = true
  try {
    projects.value = await assureApi.listTestProjects()
  } catch (error) {
    console.error('Failed to fetch test projects:', error)
    projects.value = []
  } finally {
    loading.value = false
  }
}

const createProject = async () => {
  creating.value = true
  try {
    const created = await assureApi.createTestProject(newProject.value)
    projects.value.unshift(created)
    showCreateModal.value = false
    newProject.value = {
      name: '',
      description: '',
      base_url: '',
      framework: 'playwright',
      language: 'typescript',
    }
  } catch (error) {
    console.error('Failed to create project:', error)
    alert('Failed to create project: ' + error.message)
  } finally {
    creating.value = false
  }
}

const confirmDeleteProject = (project) => {
  projectToDelete.value = project
  showDeleteModal.value = true
}

const deleteProject = async () => {
  if (!projectToDelete.value) return

  deleting.value = true
  try {
    await assureApi.deleteTestProject(projectToDelete.value.id)
    projects.value = projects.value.filter(p => p.id !== projectToDelete.value.id)
    showDeleteModal.value = false
    projectToDelete.value = null
  } catch (error) {
    console.error('Failed to delete project:', error)
    alert('Failed to delete project: ' + error.message)
  } finally {
    deleting.value = false
  }
}

// GitHub import methods
const importFromGitHub = async () => {
  if (!githubImport.value.repoUrl) return

  githubImporting.value = true
  githubImportError.value = ''
  githubImportResult.value = null
  githubImportStatus.value = 'Cloning repository and scanning for Playwright tests...'

  try {
    const result = await assureApi.importFromGitHub(
      githubImport.value.repoUrl,
      githubImport.value.projectName,
      githubImport.value.baseUrl
    )
    githubImportResult.value = result
    // If variables detected, show guided configure step
    if (result.detected_variables?.length > 0) {
      importStep.value = 'configure'
    }
    // Refresh projects list
    await fetchProjects()
  } catch (error) {
    console.error('GitHub import failed:', error)
    const message = error?.message || ''
    if (message.toLowerCase().includes('timed out')) {
      githubImportError.value = 'Request timed out'
    } else {
      githubImportError.value = message || 'Failed to import from GitHub'
    }
  } finally {
    githubImporting.value = false
    githubImportStatus.value = ''
  }
}

const closeGitHubImportModal = () => {
  showGitHubImportModal.value = false
  githubImportResult.value = null
  githubImportError.value = ''
  githubImport.value = { repoUrl: '', projectName: '', baseUrl: '' }
  expandedSuites.value = new Set()
  varValues.value = {}
  varVisibility.value = {}
  varsSaved.value = false
  importStep.value = 'form'
}

// Save variable configuration to the backend
const saveVariables = async () => {
  if (!githubImportResult.value?.project?.id) return
  savingVars.value = true
  try {
    // Build map of non-empty values
    const variables = {}
    for (const [name, value] of Object.entries(varValues.value)) {
      if (value) variables[name] = value
    }
    if (Object.keys(variables).length > 0) {
      await assureApi.bulkSetVariables(githubImportResult.value.project.id, variables)
    }
    varsSaved.value = true
  } catch (error) {
    console.error('Failed to save variables:', error)
    alert('Failed to save variables: ' + error.message)
  } finally {
    savingVars.value = false
  }
}

// Auto-fill sample/suggested values for unresolved variables
const autoFillSampleValues = () => {
  const vals = { ...varValues.value }
  for (const v of detectedVars.value) {
    if (!vals[v.name]) {
      // Smart suggestions based on variable type and name
      const lower = v.name.toLowerCase()
      if (v.var_type === 'secret') {
        vals[v.name] = '' // Don't auto-fill secrets
      } else if (lower.includes('user') || lower.includes('owner')) {
        // Try to extract owner from the repo URL
        const match = githubImport.value.repoUrl.match(/github\.com\/([^/]+)/)
        vals[v.name] = match ? match[1] : 'sample-user'
      } else if (lower.includes('repo')) {
        const match = githubImport.value.repoUrl.match(/github\.com\/[^/]+\/([^/?.]+)/)
        vals[v.name] = match ? match[1] : 'sample-repo'
      } else if (v.var_type === 'url') {
        vals[v.name] = 'https://example.com'
      } else {
        vals[v.name] = `sample-${v.name.toLowerCase()}`
      }
    }
  }
  varValues.value = vals
}

// Save variables then navigate to imported project
const saveAndOpenProject = async () => {
  await saveVariables()
  if (varsSaved.value) {
    goToImportedProject()
  }
}

// Skip variable configuration and go directly to project
const skipVariableConfig = () => {
  goToImportedProject()
}

const goToImportedProject = () => {
  if (githubImportResult.value?.project?.id) {
    router.push(`/test-projects/${githubImportResult.value.project.id}`)
  }
  closeGitHubImportModal()
}

const toggleSuite = (index) => {
  if (expandedSuites.value.has(index)) {
    expandedSuites.value.delete(index)
  } else {
    expandedSuites.value.add(index)
  }
}

const formatImportState = (state) => {
  const labels = {
    fully_imported: 'Fully Imported',
    needs_configuration: 'Needs Config',
    partially_imported: 'Partial',
    source_linked_only: 'Source Only',
    repo_runtime: 'CLI Runnable',
  }
  return labels[state] || state || 'Unknown'
}

const formatSuiteHealth = (health) => {
  const labels = {
    fully_imported: 'Fully Imported',
    partial: 'Partial',
    needs_review: 'Needs Review',
  }
  return labels[health] || health || 'Unknown'
}

const formatRouteBehavior = (behavior) => {
  const labels = {
    fetch_and_continue: 'Intercept & Continue',
    fulfill: 'Mock Response',
    abort: 'Block Request',
    continue: 'Passthrough',
    fetch: 'Fetch Original',
    fallback: 'Fallback',
  }
  return labels[behavior] || behavior || 'Unknown'
}

const formatClassification = (classification) => {
  const labels = {
    ui_flow: 'UI Flow',
    api_test: 'API Test',
    network_routing: 'Network Routing',
    framework_behavior: 'Framework Behavior',
    hybrid: 'Hybrid',
  }
  return labels[classification] || classification || ''
}

const classificationStyle = (classification) => {
  const styles = {
    ui_flow: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
    api_test: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    network_routing: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    framework_behavior: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
    hybrid: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  }
  return styles[classification] || 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
}

const tagColor = (tag) => {
  const colors = {
    auth: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    checkout: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    cart: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    search: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
    navigation: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
    form: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
    api: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    negative: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    smoke: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
    critical: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
    crud: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
    ui: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/40 dark:text-fuchsia-300',
    e2e: 'bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300',
  }
  return colors[tag] || 'bg-gray-100 text-gray-700 dark:bg-gray-900/40 dark:text-gray-300'
}

onMounted(() => {
  fetchProjects()
  
  // Check if we should open the create modal (from dashboard)
  if (route.query.create === 'true') {
    showCreateModal.value = true
    // Remove the query param to clean up the URL
    router.replace({ path: route.path })
  }
})
</script>
