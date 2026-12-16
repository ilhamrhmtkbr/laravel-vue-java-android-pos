import {
  describe,
  it,
  expect,
  beforeEach,
  beforeAll,
  vi
} from 'vitest'

const { mockAuth } = vi.hoisted(() => ({
  mockAuth: {
    initialized: true,
    isAuthenticated: false,
    role: null,
    checkSession: vi.fn()
  }
}))

vi.mock('@/stores/auth', () => ({
  useAuthStore: () => mockAuth
}))

import router, { scrollBehavior } from './index'

describe('Router', () => {
  beforeAll(() => {
    router.addRoute({
      path: '/test-guest',
      name: 'TestGuest',
      component: { template: '<div>Guest</div>' },
      meta: { guest: true }
    })

    router.addRoute({
      path: '/test-admin',
      name: 'TestAdmin',
      component: { template: '<div>Admin</div>' },
      meta: {
        requiresAuth: true,
        role: 'admin'
      }
    })

    router.addRoute({
      path: '/test-user',
      name: 'TestUser',
      component: { template: '<div>User</div>' },
      meta: {
        requiresAuth: true,
        role: 'user'
      }
    })
  })

  beforeEach(async () => {
    mockAuth.initialized = true
    mockAuth.isAuthenticated = false
    mockAuth.role = null

    mockAuth.checkSession.mockReset()

    await router.push('/test-guest')
  })

  // =========================================
  // NAVIGATION GUARD
  // =========================================

  describe('Navigation Guard', () => {
    it('should redirect unauthenticated user to login', async () => {
      await router.push('/test-admin')

      expect(router.currentRoute.value.fullPath).toBe('/auth/login')
    })

    it('should allow authenticated user with correct role', async () => {
      mockAuth.isAuthenticated = true
      mockAuth.role = 'admin'

      await router.push('/test-admin')

      expect(router.currentRoute.value.fullPath).toBe('/test-admin')
    })

    it('should redirect authenticated user with wrong role', async () => {
      mockAuth.isAuthenticated = true
      mockAuth.role = 'user'

      await router.push('/test-admin')

      expect(router.currentRoute.value.fullPath).toBe('/user/dashboard')
    })

    it('should allow unauthenticated user to access guest page', async () => {
      await router.push('/test-guest')

      expect(router.currentRoute.value.fullPath).toBe('/test-guest')
    })

    it('should check session when store is not initialized', async () => {
      mockAuth.initialized = false

      mockAuth.checkSession.mockImplementation(async () => {
        mockAuth.initialized = true
        mockAuth.isAuthenticated = true
        mockAuth.role = 'admin'
      })

      await router.push('/test-admin')

      expect(mockAuth.checkSession).toHaveBeenCalledOnce()
      expect(router.currentRoute.value.fullPath).toBe('/test-admin')
    })

    it('should not check session when store is already initialized', async () => {
      mockAuth.initialized = true

      await router.push('/test-guest')

      expect(mockAuth.checkSession).not.toHaveBeenCalled()
    })
  })

  // =========================================
  // SCROLL BEHAVIOR
  // =========================================

  describe('Scroll Behavior', () => {
    it('should scroll to hash element with smooth behavior', () => {
      const to = { hash: '#products' }

      const result = scrollBehavior(to, {}, null)

      expect(result).toEqual({
        el: '#products',
        behavior: 'smooth'
      })
    })

    it('should scroll to top when there is no hash', () => {
      const to = { hash: '' }

      const result = scrollBehavior(to, {}, null)

      expect(result).toEqual({ top: 0 })
    })
  })
})