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

const app = createApp(App)
app.use(router)
app.mount('#app')
