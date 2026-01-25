<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import assureApi from '../services/assureApi'
import { usePermissions } from '../composables/usePermissions'
import { PageHeader, Card, Button, LoadingSpinner, EmptyState, StatusBadge, SearchInput } from '../components/common'
import { BeakerIcon, PlusIcon, ArrowPathIcon, GlobeAltIcon } from '@heroicons/vue/24/outline'
import { Dialog, DialogPanel, DialogTitle, TransitionRoot, TransitionChild } from '@headlessui/vue'

const router = useRouter()
const route = useRoute()
const { canCreateTest } = usePermissions()

const projects = ref([])
const loading = ref(true)
const error = ref(null)
const searchQuery = ref('')
const showCreateModal = ref(false)

const newProject = ref({
  name: '',
  description: '',
  base_url: '',
  repository_url: ''
})
const creating = ref(false)

const filteredProjects = computed(() => {
  if (!searchQuery.value) return projects.value
  const query = searchQuery.value.toLowerCase()
  return projects.value.filter(p => 
    p.name?.toLowerCase().includes(query) ||
    p.description?.toLowerCase().includes(query)
  )
})

async function fetchProjects() {
  try {
    loading.value = true
    error.value = null
    const data = await assureApi.listTestProjects()
    projects.value = data
  } catch (err) {
    error.value = err.message
    console.error('Failed to fetch projects:', err)
  } finally {
    loading.value = false
  }
}

async function createProject() {
  if (!newProject.value.name.trim()) return
  
  try {
    creating.value = true
    await assureApi.createTestProject(newProject.value)
    showCreateModal.value = false
    newProject.value = { name: '', description: '', base_url: '', repository_url: '' }
    await fetchProjects()
  } catch (err) {
    console.error('Failed to create project:', err)
    alert('Failed to create project: ' + err.message)
  } finally {
    creating.value = false
  }
}

function getProjectStatusClass(status) {
  switch (status?.toLowerCase()) {
    case 'active':
    case 'passing':
      return 'bg-gradient-to-br from-emerald-500 to-green-600'
    case 'failing':
    case 'failed':
      return 'bg-gradient-to-br from-red-500 to-rose-600'
    case 'running':
      return 'bg-gradient-to-br from-blue-500 to-indigo-600'
    default:
      return 'bg-gradient-to-br from-purple-500 to-violet-600'
  }
}

onMounted(() => {
  fetchProjects()
  
  // Check for create query param
  if (route.query.create === 'true') {
    showCreateModal.value = true
    router.replace({ query: {} })
  }
})
</script>

<template>
  <div class="page-container">
    <!-- Page Header -->
    <PageHeader
      title="Test Projects"
      subtitle="AI-powered test automation with Playwright"
    >
      <template #actions>
        <SearchInput
          v-model="searchQuery"
          placeholder="Search projects..."
          class="w-64"
        />
        <Button variant="secondary" size="md" @click="fetchProjects">
          <template #icon>
            <ArrowPathIcon class="h-4 w-4" />
          </template>
          Refresh
        </Button>
        <Button v-if="canCreateTest" variant="primary" size="md" glow @click="showCreateModal = true">
          <template #icon>
            <PlusIcon class="h-4 w-4" />
          </template>
          New Test Project
        </Button>
      </template>
    </PageHeader>

    <!-- Error State -->
    <div v-if="error" class="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4 mb-6">
      <div class="flex items-start gap-3">
        <svg class="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <div class="flex-1">
          <p class="font-medium text-red-800 dark:text-red-200">Failed to load projects</p>
          <p class="text-sm text-red-700 dark:text-red-300 mt-0.5">{{ error }}</p>
        </div>
        <button @click="fetchProjects" class="text-sm text-red-600 dark:text-red-400 hover:underline">Retry</button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex items-center justify-center py-16">
      <LoadingSpinner text="Loading projects..." />
    </div>

    <!-- Projects Grid -->
    <template v-if="!loading">
      <EmptyState
        v-if="filteredProjects.length === 0 && !searchQuery"
        title="No test projects yet"
        description="Get started by creating your first test automation project with AI-powered Playwright tests."
      >
        <template #icon>
          <BeakerIcon class="w-12 h-12 text-slate-400" />
        </template>
        <template #action>
          <Button v-if="canCreateTest" variant="primary" @click="showCreateModal = true">
            <template #icon>
              <PlusIcon class="h-4 w-4" />
            </template>
            Create Your First Project
          </Button>
        </template>
      </EmptyState>

      <EmptyState
        v-else-if="filteredProjects.length === 0 && searchQuery"
        title="No matching projects"
        :description="'No projects found matching \'' + searchQuery + '\''"
      >
        <template #icon>
          <BeakerIcon class="w-12 h-12 text-slate-400" />
        </template>
        <template #action>
          <Button variant="secondary" @click="searchQuery = ''">
            Clear Search
          </Button>
        </template>
      </EmptyState>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <router-link
          v-for="project in filteredProjects"
          :key="project.id"
          :to="'/test-projects/' + project.id"
          class="group"
        >
          <Card hover class="h-full transition-all duration-200 group-hover:border-purple-300 dark:group-hover:border-purple-700">
            <div class="flex items-start justify-between mb-4">
              <div :class="['h-12 w-12 rounded-xl flex items-center justify-center shadow-lg', getProjectStatusClass(project.status)]">
                <BeakerIcon class="h-6 w-6 text-white" />
              </div>
              <StatusBadge :status="project.status || 'active'" />
            </div>
            
            <h3 class="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
              {{ project.name }}
            </h3>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
              {{ project.description || 'No description' }}
            </p>
            
            <div class="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <GlobeAltIcon class="h-4 w-4 text-slate-400 shrink-0" />
              <span class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ project.base_url || 'No URL configured' }}</span>
            </div>
          </Card>
        </router-link>
      </div>
    </template>

    <!-- Create Project Modal -->
    <TransitionRoot appear :show="showCreateModal" as="template">
      <Dialog as="div" class="relative z-50" @close="showCreateModal = false">
        <TransitionChild
          as="template"
          enter="duration-200 ease-out"
          enter-from="opacity-0"
          enter-to="opacity-100"
          leave="duration-150 ease-in"
          leave-from="opacity-100"
          leave-to="opacity-0"
        >
          <div class="fixed inset-0 bg-black/40 backdrop-blur-sm" />
        </TransitionChild>

        <div class="fixed inset-0 overflow-y-auto">
          <div class="flex min-h-full items-center justify-center p-4">
            <TransitionChild
              as="template"
              enter="duration-200 ease-out"
              enter-from="opacity-0 scale-95"
              enter-to="opacity-100 scale-100"
              leave="duration-150 ease-in"
              leave-from="opacity-100 scale-100"
              leave-to="opacity-0 scale-95"
            >
              <DialogPanel class="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-800 shadow-xl">
                <div class="p-6 border-b border-slate-200 dark:border-slate-700">
                  <DialogTitle class="text-lg font-semibold text-slate-900 dark:text-white">
                    Create Test Project
                  </DialogTitle>
                  <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Set up a new Playwright test automation project
                  </p>
                </div>
                
                <form @submit.prevent="createProject" class="p-6 space-y-4">
                  <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Project Name *</label>
                    <input
                      v-model="newProject.name"
                      type="text"
                      placeholder="e.g., my-web-app-tests"
                      required
                      class="input w-full"
                    />
                  </div>
                  
                  <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
                    <textarea
                      v-model="newProject.description"
                      rows="2"
                      placeholder="Describe your test project..."
                      class="input w-full resize-none"
                    />
                  </div>
                  
                  <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Base URL</label>
                    <input
                      v-model="newProject.base_url"
                      type="url"
                      placeholder="https://example.com"
                      class="input w-full"
                    />
                    <p class="mt-1 text-xs text-slate-500">The base URL of the application to test</p>
                  </div>
                  
                  <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Repository URL</label>
                    <input
                      v-model="newProject.repository_url"
                      type="url"
                      placeholder="https://github.com/org/repo"
                      class="input w-full"
                    />
                  </div>
                  
                  <div class="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <Button type="button" variant="secondary" @click="showCreateModal = false">
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" :disabled="creating || !newProject.name.trim()">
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
  </div>
</template>
