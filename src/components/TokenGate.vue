<template>
  <div v-if="!hasToken" class="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-purple-50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 p-4">
    <div class="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 rounded-2xl shadow-xl max-w-md w-full p-8 space-y-6 text-center">
      <!-- Logo -->
      <div class="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl shadow-lg">
        <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h1 class="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">Assure</h1>

      <!-- Waiting for the shell's token -->
      <div v-if="loading" class="flex items-center justify-center gap-3 py-2">
        <svg class="animate-spin h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span class="text-slate-700 dark:text-slate-300 font-medium">{{ loadingMessage }}</span>
      </div>

      <!-- No token arrived — assure runs embedded; the shell owns auth -->
      <p v-else class="text-slate-600 dark:text-slate-400 text-sm">
        Authentication is handled by the Plate shell. Open Assure from the shell to continue.
      </p>
    </div>
  </div>

  <slot v-else></slot>
</template>

<script setup>
// TokenGate holds rendering until the embedding Plate shell hands this MFE an
// auth token. The shell (cross-origin host) broadcasts the bearer token via
// postMessage; assure runs inside its iframe and never authenticates on its
// own. The standalone OAuth login that used to live here was removed — assure
// is only ever used embedded in the shell, and a framed login can't work
// (Authentik refuses to be iframed) and only raced the shell's token handoff.
import { ref, onMounted, onBeforeUnmount } from 'vue'

const loading = ref(false)
const loadingMessage = ref('')
const hasToken = ref(false)
// Interval handle used while waiting for the shell's token broadcast.
let tokenPoll = null

const emit = defineEmits(['token-set'])

const getConfig = () => window.__ASSURE_CONFIG__ || {}

onMounted(() => {
  window.addEventListener('message', handleTokenMessage)
  checkExistingToken()
})

onBeforeUnmount(() => {
  window.removeEventListener('message', handleTokenMessage)
  if (tokenPoll) { clearInterval(tokenPoll); tokenPoll = null }
})

function handleTokenMessage(event) {
  // Only trust messages from the shell / sibling MFE origins.
  const allowedOrigins = [
    'http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002',
    'http://localhost:3003', 'http://localhost:3004', 'http://localhost:3005',
  ]
  if (!allowedOrigins.includes(event.origin)) {
    console.warn('[TokenGate] Rejected message from unknown origin:', event.origin)
    return
  }

  if (event.data?.type === 'plate:auth:token' && event.data?.token) {
    console.log('[TokenGate] Received token from shell via postMessage')
    openGate(event.data.token)
  }

  // OSS / auth-disabled: the shell tells us no token is coming and the backend
  // isn't enforcing auth — render without one.
  if (event.data?.type === 'plate:auth:disabled') {
    console.log('[TokenGate] Shell signalled auth disabled — rendering')
    if (tokenPoll) { clearInterval(tokenPoll); tokenPoll = null }
    loading.value = false
    hasToken.value = true
  }

  // Theme changes from the shell.
  if (event.data?.type === 'plate:theme:changed' && event.data?.theme) {
    document.documentElement.classList.toggle('dark', event.data.theme === 'dark')
  }
}

// openGate records the token where assureApi.getAuthToken() reads it and lets
// the app render. Idempotent — safe whether the token arrived via the
// postMessage listener or the global poll.
function openGate(token) {
  if (tokenPoll) { clearInterval(tokenPoll); tokenPoll = null }
  loading.value = false
  hasToken.value = true
  window.__PLATE_AUTH_TOKEN__ = token
  localStorage.setItem('plate_auth_token', token)
  emit('token-set', token)
}

function checkExistingToken() {
  const config = getConfig()

  // Auth fully disabled → render immediately, no token needed.
  if (config.AUTH_ENABLED === false) {
    console.log('[TokenGate] Auth disabled — rendering without a token')
    hasToken.value = true
    return
  }

  // Token already present (set by the early main.js listener or a prior mount).
  const existing = window.__PLATE_AUTH_TOKEN__ || localStorage.getItem('plate_auth_token')
  if (existing) {
    console.log('[TokenGate] Token already present, opening gate')
    openGate(existing)
    return
  }

  // No token yet: ask the shell for it and wait. Requesting (rather than only
  // passively listening for the shell's load-time broadcast) closes the race
  // where the iframe finishes booting after the shell already broadcast.
  console.log('[TokenGate] Requesting token from shell')
  loading.value = true
  loadingMessage.value = 'Authenticating…'
  requestTokenFromShell()
  waitForShellToken()
}

function requestTokenFromShell() {
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'plate:auth:request-token' }, '*')
    }
  } catch {
    // Not embedded / parent unreachable — the poll + timeout handle it.
  }
}

// Poll the global as a safety net (covers a token captured by the early
// main.js listener before our own listener attached). After the timeout, stop
// the spinner and show the "open via shell" message — the postMessage listener
// stays active, so a token that arrives later (e.g. the user logs into the
// shell afterwards) still opens the gate.
function waitForShellToken() {
  const started = Date.now()
  tokenPoll = setInterval(() => {
    const t = window.__PLATE_AUTH_TOKEN__ || localStorage.getItem('plate_auth_token')
    if (t) {
      openGate(t)
    } else if (Date.now() - started > 8000) {
      // Fail OPEN: render anyway rather than trapping the user behind a
      // spinner. If auth is genuinely required and absent, child API calls
      // surface a 401 normally; in OSS/auth-disabled mode they just succeed.
      clearInterval(tokenPoll); tokenPoll = null
      console.warn('[TokenGate] No token from shell after 8s — rendering anyway')
      loading.value = false
      hasToken.value = true
    }
  }, 100)
}

// Exposed for the standalone-nav logout button (only rendered when not embedded).
defineExpose({
  clearToken() {
    localStorage.removeItem('plate_auth_token')
    delete window.__PLATE_AUTH_TOKEN__
    hasToken.value = false
  },
})
</script>
