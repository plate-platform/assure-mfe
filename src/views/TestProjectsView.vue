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
