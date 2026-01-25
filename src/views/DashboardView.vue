<template>
  <div class="space-y-6">
    <PageHeader
      title="Assure - Test Automation"
      subtitle="AI-powered test automation and quality assurance"
    />

    <!-- Quick Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">Test Projects</p>
            <p class="text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ stats.projects }}</p>
          </div>
          <div class="h-12 w-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
            <BeakerIcon class="h-6 w-6 text-purple-600 dark:text-purple-400" />
          </div>
        </div>
      </Card>

      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">Test Suites</p>
            <p class="text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ stats.suites }}</p>
          </div>
          <div class="h-12 w-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
            <FolderIcon class="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
      </Card>

      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">Tests Passed</p>
            <p class="text-2xl font-bold text-emerald-600 mt-1">{{ stats.passed }}</p>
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
            <p class="text-2xl font-bold text-red-600 mt-1">{{ stats.failed }}</p>
          </div>
          <div class="h-12 w-12 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
            <XCircleIcon class="h-6 w-6 text-red-600 dark:text-red-400" />
          </div>
        </div>
      </Card>
    </div>

    <!-- Quick Actions -->
    <Card>
      <template #header>
        <h3 class="text-lg font-semibold text-slate-900 dark:text-white">Quick Actions</h3>
      </template>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <router-link
          to="/test-projects"
          class="flex items-center gap-4 p-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-700 hover:bg-purple-50/50 dark:hover:bg-purple-900/10 transition-all group"
        >
          <div class="h-10 w-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
            <BeakerIcon class="h-5 w-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h4 class="font-medium text-slate-900 dark:text-white">View Projects</h4>
            <p class="text-sm text-slate-500 dark:text-slate-400">Manage test automation projects</p>
          </div>
        </router-link>

        <button
          @click="showCreateProject = true"
          class="flex items-center gap-4 p-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/50 dark:hover:bg-blue-900/10 transition-all group text-left"
        >
          <div class="h-10 w-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
            <PlusIcon class="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h4 class="font-medium text-slate-900 dark:text-white">New Project</h4>
            <p class="text-sm text-slate-500 dark:text-slate-400">Create a new test project</p>
          </div>
        </button>

        <a
          href="http://localhost:8085/docs"
          target="_blank"
          class="flex items-center gap-4 p-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10 transition-all group"
        >
          <div class="h-10 w-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
            <DocumentTextIcon class="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <h4 class="font-medium text-slate-900 dark:text-white">API Docs</h4>
            <p class="text-sm text-slate-500 dark:text-slate-400">View API documentation</p>
          </div>
        </a>
      </div>
    </Card>

    <!-- Recent Projects -->
    <Card :padding="false">
      <template #header>
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-semibold text-slate-900 dark:text-white">Recent Projects</h3>
          <router-link to="/test-projects" class="text-sm text-blue-600 dark:text-blue-400 hover:underline">
            View all →
          </router-link>
        </div>
      </template>

      <LoadingSpinner v-if="loading" text="Loading projects..." />

      <EmptyState
        v-else-if="projects.length === 0"
        title="No test projects yet"
        description="Create your first test project to get started with automated testing."
        :icon="BeakerIcon"
      >
        <template #actions>
          <Button variant="primary" @click="showCreateProject = true">
            <template #icon>
              <PlusIcon class="h-4 w-4" />
            </template>
            Create First Project
          </Button>
        </template>
      </EmptyState>

      <ul v-else class="divide-y divide-slate-100 dark:divide-slate-700">
        <li v-for="project in projects.slice(0, 5)" :key="project.id">
          <router-link
            :to="`/test-projects/${project.id}`"
            class="flex items-center justify-between px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group"
          >
            <div class="flex items-center gap-4">
              <div class="h-10 w-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center shadow-sm">
                <BeakerIcon class="h-5 w-5 text-white" />
              </div>
              <div>
                <h4 class="font-medium text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  {{ project.name }}
                </h4>
                <p class="text-sm text-slate-500 dark:text-slate-400 truncate max-w-md">
                  {{ project.description || 'No description' }}
                </p>
              </div>
            </div>
            <div class="flex items-center gap-4">
              <StatusBadge :status="project.status || 'active'" />
              <ChevronRightIcon class="h-5 w-5 text-slate-400 group-hover:text-purple-500 group-hover:translate-x-1 transition-all" />
            </div>
          </router-link>
        </li>
      </ul>
    </Card>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import {
  BeakerIcon,
  FolderIcon,
  CheckCircleIcon,
  XCircleIcon,
  PlusIcon,
  DocumentTextIcon,
  ChevronRightIcon,
} from '@heroicons/vue/24/outline'
import { PageHeader, Card, Button, EmptyState, StatusBadge, LoadingSpinner } from '@/components/common'
import { assureApi } from '@/services/assureApi'

const projects = ref([])
const loading = ref(true)
const showCreateProject = ref(false)

const stats = computed(() => ({
  projects: projects.value.length,
  suites: projects.value.reduce((acc, p) => acc + (p.test_suites?.length || 0), 0),
  passed: 0,
  failed: 0,
}))

const fetchProjects = async () => {
  loading.value = true
  try {
    projects.value = await assureApi.listTestProjects()
  } catch (error) {
    console.error('Failed to fetch projects:', error)
    projects.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchProjects()
})
</script>
