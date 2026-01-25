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

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
