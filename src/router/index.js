import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('../views/DashboardView.vue'),
  },
  {
    path: '/test-projects',
    name: 'TestProjects',
    component: () => import('../views/TestProjectsView.vue'),
  },
  {
    path: '/test-projects/:id',
    name: 'TestProjectDetail',
    component: () => import('../views/TestProjectDetailView.vue'),
    props: true,
  },
  // Catch-all redirect
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

// Detect if running inside shell (embedded mode)
// When embedded, shell mounts at /assure, so we need base path
const isEmbedded = window.self !== window.top || window.__PLATE_SHELL__ === true
const base = isEmbedded ? '/assure' : '/'

console.log('[Assure Router] Configuration:', { isEmbedded, base })

const router = createRouter({
  history: createWebHistory(base),
  routes,
})

// Debug routing
router.beforeEach((to, from) => {
  console.log('[Assure Router] Navigating:', { from: from.fullPath, to: to.fullPath, base })
  return true
})

// Update document title on route change
router.afterEach((to) => {
  console.log('[Assure Router] Route changed to:', to.fullPath)
  document.title = to.meta.title 
    ? `${to.meta.title} - Assure` 
    : 'Assure Management'
  
  // When embedded in shell, notify parent of route changes so browser URL updates
  if (isEmbedded && window.parent !== window) {
    const fullPath = base + to.fullPath
    console.log('[Assure Router] Notifying parent of route change:', fullPath)
    window.parent.postMessage({
      type: 'plate:mfe:route-change',
      mfe: 'assure',
      path: fullPath
    }, '*')
  }
})

export default router
