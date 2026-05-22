<template>
  <div v-if="!hasToken" class="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-purple-50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 p-4">
    <div class="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 rounded-2xl shadow-xl max-w-md w-full p-8 space-y-6">
      <!-- Logo -->
      <div class="text-center">
        <div class="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl shadow-lg mb-4">
          <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h1 class="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent mb-2">Assure</h1>
        <p class="text-slate-600 dark:text-slate-400">Standalone Mode - Authentication Required</p>
      </div>

      <!-- Error Message -->
      <div v-if="error" class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
        <p class="text-sm text-red-800 dark:text-red-300">{{ error }}</p>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="text-center py-8">
        <div class="inline-flex items-center gap-3">
          <svg class="animate-spin h-8 w-8 text-purple-600" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span class="text-slate-700 dark:text-slate-300 font-medium">{{ loadingMessage }}</span>
        </div>
      </div>

      <!-- Login Button -->
      <div v-else>
        <button
          @click="handleOAuthLogin"
          class="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all duration-200 flex items-center justify-center gap-3 text-lg"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
          </svg>
          <span>Login with Authentik</span>
        </button>
      </div>

      <!-- Help Text -->
      <div class="pt-4 border-t border-slate-200 dark:border-slate-700">
        <p class="text-xs text-slate-500 dark:text-slate-400 text-center">
          When embedded in the Shell, authentication is automatic
        </p>
      </div>
    </div>
  </div>
  
  <slot v-else></slot>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const error = ref('')
const loading = ref(false)
const loadingMessage = ref('')
const hasToken = ref(false)

const emit = defineEmits(['token-set'])

// OAuth2 configuration
const getConfig = () => window.__ASSURE_CONFIG__ || {
  AUTH_AUTHORITY: 'http://localhost:9000/application/o/',
  AUTH_CLIENT_ID: 'plate-ui',
  AUTH_REDIRECT_URI: window.location.origin + '/',
  AUTH_SCOPE: 'openid profile email'
}

// Check for existing token on mount
onMounted(() => {
  // Listen for token from parent window (shell) via postMessage
  window.addEventListener('message', handleTokenMessage)
  
  // Check if running embedded in shell first
  if (checkExistingToken()) {
    // Token found (either from shell or localStorage), skip login
    return
  }
  
  // Only handle OAuth callback in standalone mode
  handleOAuthCallback()
})

function handleTokenMessage(event) {
  // Verify origin for security
  const allowedOrigins = ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002', 'http://localhost:3003', 'http://localhost:3004', 'http://localhost:3005']
  
  if (!allowedOrigins.includes(event.origin)) {
    console.warn('[TokenGate] Rejected message from unknown origin:', event.origin)
    return
  }
  
  if (event.data?.type === 'plate:auth:token' && event.data?.token) {
    console.log('[TokenGate] Received token from parent window via postMessage')
    hasToken.value = true
    window.__PLATE_AUTH_TOKEN__ = event.data.token
    // Update localStorage so API calls get the fresh token
    localStorage.setItem('plate_auth_token', event.data.token)
    emit('token-set', event.data.token)
  }
  
  // Handle theme changes from shell
  if (event.data?.type === 'plate:theme:changed' && event.data?.theme) {
    console.log('[TokenGate] Received theme change from shell:', event.data.theme)
    if (event.data.theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }
}

function checkExistingToken() {
  const config = getConfig()
  // Embedded in the shell (running inside an iframe) → the shell owns
  // authentication and broadcasts the token via postMessage; an embedded
  // MFE must never show its own login card (it can't anyway — Authentik
  // refuses to load framed). Standalone (window.self === window.top) gates.
  if (config.AUTH_ENABLED === false || window.self !== window.top) {
    console.log('[TokenGate] Auth handled by shell / disabled — bypassing local gate')
    hasToken.value = true
    return true
  }

  // Priority 1: Check if running in shell (has global token)
  if (window.__PLATE_AUTH_TOKEN__) {
    console.log('[TokenGate] Running in shell context, using shell authentication')
    console.log('[TokenGate] Token found:', window.__PLATE_AUTH_TOKEN__.substring(0, 20) + '...')
    hasToken.value = true
    emit('token-set', window.__PLATE_AUTH_TOKEN__)
    return true
  }
  
  // Priority 2: Check localStorage (for standalone mode)
  const storedToken = localStorage.getItem('plate_auth_token')
  if (storedToken) {
    console.log('[TokenGate] Running in standalone mode, using stored token')
    hasToken.value = true
    window.__PLATE_AUTH_TOKEN__ = storedToken
    emit('token-set', storedToken)
    return true
  }
  
  console.log('[TokenGate] Running in standalone mode, authentication required')
  return false
}

// Generate PKCE code verifier and challenge
function generateCodeVerifier() {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

async function generateCodeChallenge(verifier) {
  const encoder = new TextEncoder()
  const data = encoder.encode(verifier)
  const hash = await crypto.subtle.digest('SHA-256', data)
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

async function handleOAuthLogin() {
  try {
    error.value = ''
    const config = getConfig()
    
    // Generate PKCE parameters
    const codeVerifier = generateCodeVerifier()
    const codeChallenge = await generateCodeChallenge(codeVerifier)
    const state = Math.random().toString(36).substring(7)
    
    // Store PKCE parameters
    sessionStorage.setItem('oauth_code_verifier', codeVerifier)
    sessionStorage.setItem('oauth_state', state)
    
    // Build authorization URL
    const authUrl = new URL(`${config.AUTH_AUTHORITY}authorize/`)
    authUrl.searchParams.set('client_id', config.AUTH_CLIENT_ID)
    authUrl.searchParams.set('redirect_uri', config.AUTH_REDIRECT_URI)
    authUrl.searchParams.set('response_type', 'code')
    authUrl.searchParams.set('scope', config.AUTH_SCOPE)
    authUrl.searchParams.set('state', state)
    authUrl.searchParams.set('code_challenge', codeChallenge)
    authUrl.searchParams.set('code_challenge_method', 'S256')
    
    // Redirect to Authentik
    window.location.href = authUrl.toString()
    
  } catch (err) {
    error.value = 'Failed to initiate login: ' + err.message
    console.error('OAuth login error:', err)
  }
}

async function handleOAuthCallback() {
  // Check if this is an OAuth callback
  const code = route.query.code
  const state = route.query.state
  
  if (!code || !state) return
  
  try {
    loading.value = true
    loadingMessage.value = 'Completing login...'
    
    const config = getConfig()
    
    // Verify state
    const savedState = sessionStorage.getItem('oauth_state')
    if (state !== savedState) {
      throw new Error('Invalid state parameter')
    }
    
    // Get code verifier
    const codeVerifier = sessionStorage.getItem('oauth_code_verifier')
    if (!codeVerifier) {
      throw new Error('Missing code verifier')
    }
    
    // Exchange code for token
    const tokenUrl = `${config.AUTH_AUTHORITY}token/`
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: config.AUTH_REDIRECT_URI,
        client_id: config.AUTH_CLIENT_ID,
        code_verifier: codeVerifier,
      })
    })
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error_description || errorData.error || 'Token exchange failed')
    }
    
    const tokenData = await response.json()
    
    // Store token
    localStorage.setItem('plate_auth_token', tokenData.access_token)
    if (tokenData.refresh_token) {
      localStorage.setItem('plate_refresh_token', tokenData.refresh_token)
    }
    
    // Clean up OAuth session data
    sessionStorage.removeItem('oauth_code_verifier')
    sessionStorage.removeItem('oauth_state')
    
    // Remove query params and reload
    router.replace({ query: {} })
    
    hasToken.value = true
    emit('token-set', tokenData.access_token)
    
  } catch (err) {
    error.value = 'Login failed: ' + err.message
    console.error('OAuth callback error:', err)
    
    // Clean up
    sessionStorage.removeItem('oauth_code_verifier')
    sessionStorage.removeItem('oauth_state')
    router.replace({ query: {} })
  } finally {
    loading.value = false
    loadingMessage.value = ''
  }
}

// Expose method to clear token (for logout)
defineExpose({
  clearToken() {
    localStorage.removeItem('plate_auth_token')
    localStorage.removeItem('plate_refresh_token')
    hasToken.value = false
    error.value = ''
  }
})
</script>
