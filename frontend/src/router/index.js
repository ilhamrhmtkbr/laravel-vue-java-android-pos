import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppLayout from '@/components/layouts/AppLayout.vue'

const routes = [
  {
    path: '/',
    name: 'Index',
    component:() => import('@/features/Index.vue'),
    meta:{guest: true}
  }
]

export function scrollBehavior(to, from, savedPosition) {
  if (to.hash) {
    return {
      el: to.hash,
      behavior: 'smooth'
    }
  }

  return { top: 0 }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior
})

// ── Navigation Guard ─────────────────────────────────────────────────
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.initialized) {
    await auth.checkSession()
  }
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return '/auth/login'
  }
  if (to.meta.guest && auth.isAuthenticated) {
    return `/${auth.role}/dashboard`
  }
  if (to.meta.requiresAuth && to.meta.role !== auth.role) {
    return `/${auth.role}/dashboard`
  }
  return true
})

export default router
