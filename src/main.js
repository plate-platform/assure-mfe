import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'

// Set up postMessage listener EARLY to capture permissions before app mounts
// This handles the race condition where shell sends permissions before Vue components mount
window.addEventListener('message', (event) => {
  // Verify origin for security (localhost for dev)
  if (!event.origin.includes('localhost')) return
  
  if (event.data?.type === 'plate:permissions:changed') {
    console.log('[Assure Main] Received permissions via postMessage:', event.data.permissions)
    window.__PLATE_USER_PERMISSIONS__ = event.data.permissions
    // Dispatch a custom event for components that are already mounted
    window.dispatchEvent(new CustomEvent('plate:permissions:updated', { 
      detail: event.data.permissions 
    }))
  }
  
  if (event.data?.type === 'plate:auth:token') {
    console.log('[Assure Main] Received token via postMessage')
    window.__PLATE_AUTH_TOKEN__ = event.data.token
    localStorage.setItem('plate_auth_token', event.data.token)
  }
})

// Load the enterprise overlay (if its federation remote is reachable) and run
// its manifest setup() so it can registerExtension() into this MFE's
// <ExtensionSlot>s. Must happen before mount — ExtensionSlot reads the registry
// when it renders. If :3103 isn't running (OSS mode) the import rejects and we
// mount the plain OSS UI.
async function bootstrapEnterpriseOverlay() {
  try {
    const mod = await import('assureEnterpriseMfe/manifest')
    const manifest = mod?.default ?? mod
    if (typeof manifest?.setup === 'function') {
      manifest.setup()
      console.log('[assure-mfe] enterprise overlay registered:', manifest.name)
    }
  } catch (e) {
    console.warn('[assure-mfe] enterprise overlay not loaded (OSS mode or :3103 down):', e?.message ?? e)
  }
}

bootstrapEnterpriseOverlay().finally(() => {
  const app = createApp(App)
  app.use(router)
  app.mount('#app')
})
