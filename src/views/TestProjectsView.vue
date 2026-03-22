<template>
  <div class="space-y-6">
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
                        Import from GitHub
                      </DialogTitle>
                      <p class="mt-1 text-sm text-slate-300">
                        Paste a GitHub repo link to import Playwright tests
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Modal Body -->
                <form @submit.prevent="importFromGitHub" class="px-6 py-6">
                  <div class="space-y-5">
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
                      <div class="rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 p-4">
                        <div class="flex items-center gap-2 mb-3">
                          <CheckCircleIcon class="h-5 w-5 text-emerald-600" />
                          <p class="text-sm font-medium text-emerald-700 dark:text-emerald-300">Import Successful!</p>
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
                                    <span>{{ test.step_count }} steps</span>
                                    <span v-if="test.source_line" class="flex items-center gap-0.5">
                                      <CodeBracketIcon class="h-2.5 w-2.5" />L{{ test.source_line }}
                                    </span>
                                  </div>
                                </div>
                              </div>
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
                  </div>

                  <!-- Modal Footer -->
                  <div class="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <Button variant="secondary" @click="closeGitHubImportModal">
                      {{ githubImportResult ? 'Close' : 'Cancel' }}
                    </Button>
                    <Button
                      v-if="githubImportResult"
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
import { ref, onMounted, computed } from 'vue'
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
} from '@heroicons/vue/24/outline'
import { PageHeader, Card, Button, Badge, StatusBadge, SearchInput, EmptyState, LoadingSpinner } from '@/components/common'
import { assureApi } from '@/services/assureApi'
import { usePermissions } from '@/composables/usePermissions'
import { useRoute, useRouter } from 'vue-router'

// Setup permissions
const { canCreateTest, canDeleteTest, canUpdateTest, isAdmin } = usePermissions()

// Router for handling query params
const route = useRoute()
const router = useRouter()

const projects = ref([])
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
const githubImport = ref({
  repoUrl: '',
  projectName: '',
  baseUrl: '',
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
    // Refresh projects list
    await fetchProjects()
  } catch (error) {
    console.error('GitHub import failed:', error)
    githubImportError.value = error.message || 'Failed to import from GitHub'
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
