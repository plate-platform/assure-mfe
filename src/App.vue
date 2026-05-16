<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import TokenGate from './components/TokenGate.vue'
import {
  BeakerIcon,
  HomeIcon,
  FolderIcon,
  ArrowLeftOnRectangleIcon,
} from '@heroicons/vue/24/outline'
// Plan 03 Phase 2e — extension seam for enterprise overlays.
import { ExtensionSlot } from '@plate/shell-sdk'

const route = useRoute()
const tokenGate = ref(null)
const isEmbeddedInShell = ref(false)

// Check if running embedded in shell
onMounted(() => {
  const isInIframe = window.self !== window.top
  const hasToken = !!window.__PLATE_AUTH_TOKEN__
  
  isEmbeddedInShell.value = isInIframe || hasToken
  
  console.log('[Assure MFE] Checking if embedded:', { isInIframe, hasToken, isEmbeddedInShell: isEmbeddedInShell.value })
  
  // Listen for postMessage from parent shell
  window.addEventListener('message', (event) => {
    if (event.data?.type === 'plate:auth:token' && event.data?.token) {
      console.log('[Assure MFE] Received token from parent')
      isEmbeddedInShell.value = true
    }
  })
  
  // Listen for shell token updates
  window.addEventListener('plate:auth:token-changed', () => {
    isEmbeddedInShell.value = !!window.__PLATE_AUTH_TOKEN__
  })
})

const isStandalone = computed(() => !isEmbeddedInShell.value)

const navigation = [
  { name: 'Test Projects', path: '/test-projects', icon: FolderIcon },
]

function handleTokenSet(token) {
  console.log('[Assure MFE] Token set successfully')
  const isInIframe = window.self !== window.top
  if (isInIframe) {
    isEmbeddedInShell.value = true
  }
}

function handleLogout() {
  if (confirm('Clear authentication token?')) {
    tokenGate.value?.clearToken()
  }
}
</script>

<template>
  <TokenGate ref="tokenGate" @token-set="handleTokenSet">
    <div class="min-h-screen bg-slate-50 dark:bg-slate-950">
      <!-- Navigation Bar (only in standalone mode) -->
      <nav v-if="isStandalone" class="bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-200/60 dark:border-slate-800/60 sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex justify-between h-14">
            <div class="flex items-center">
              <!-- Logo -->
              <div class="flex items-center gap-3 mr-8">
                <div class="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center shadow-sm">
                  <BeakerIcon class="w-4 h-4 text-white" />
                </div>
                <span class="text-base font-semibold text-slate-900 dark:text-white tracking-tight">Assure</span>
              </div>
              
              <!-- Navigation Links -->
              <div class="hidden sm:flex sm:items-center sm:gap-1">
                <RouterLink
                  v-for="item in navigation"
                  :key="item.path"
                  :to="item.path"
                  :class="[
                    'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                    route.path === item.path || (item.path !== '/' && route.path.startsWith(item.path))
                      ? 'bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  ]"
                >
                  <component :is="item.icon" class="w-4 h-4" />
                  {{ item.name }}
                </RouterLink>
                <!-- Plan 03 Phase 2e — enterprise nav entries (e.g. the
                     Knowledge Base section) are injected here. Empty in OSS. -->
                <ExtensionSlot name="assure.sidebar.sections" :context="{ currentPath: route.path }" />
              </div>
            </div>

            <!-- Right side -->
            <div class="flex items-center gap-2">
              <button
                @click="handleLogout"
                class="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Clear Token"
              >
                <ArrowLeftOnRectangleIcon class="w-4 h-4" />
                <span class="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <!-- Main Content -->
      <main :class="[isStandalone ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6' : 'px-2 py-2']">
        <RouterView />
      </main>
    </div>
  </TokenGate>
</template>

<style>
/* Custom scrollbar */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

.dark ::-webkit-scrollbar-thumb {
  background: #475569;
}

::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}

.dark ::-webkit-scrollbar-thumb:hover {
  background: #64748b;
}

/* Animations */
@keyframes fade-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.fade-in {
  animation: fade-in 0.3s ease-out forwards;
}
</style>
