import {
  describe,
  it,
  expect,
  beforeEach,
  vi
} from 'vitest'

import { createPinia, setActivePinia } from 'pinia'

const {
  mockLogin,
  mockRegister,
  mockMe,
  mockLogout
} = vi.hoisted(() => ({
  mockLogin: vi.fn(),
  mockRegister: vi.fn(),
  mockMe: vi.fn(),
  mockLogout: vi.fn()
}))

vi.mock('@/services/authService', () => ({
  login: mockLogin,
  register: mockRegister,
  me: mockMe,
  logout: mockLogout
}))

import { useAuthStore } from './auth'

describe('authStore', () => {
  let auth

  const mockUser = {
    id: 1,
    name: 'Admin',
    email: 'admin@example.com'
  }

  const mockResponse = {
    data: {
      message: 'Success',
      data: {
        user: mockUser,
        roles: ['admin']
      }
    }
  }

  beforeEach(() => {
    setActivePinia(createPinia())

    auth = useAuthStore()

    vi.clearAllMocks()
  })

  // =========================================
  // INITIAL STATE
  // =========================================

  describe('Initial State', () => {
    it('should have the correct initial state', () => {
      expect(auth.initialized).toBe(false)
      expect(auth.user).toBe(null)
      expect(auth.role).toBe(null)
      expect(auth.isAuthenticated).toBe(false)
      expect(auth.loading).toBe(false)
      expect(auth.message).toBe(null)
      expect(auth.errors).toBe(null)
    })
  })

  // =========================================
  // LOGIN
  // =========================================

  describe('login()', () => {
    it('should login successfully', async () => {
      mockLogin.mockResolvedValue(mockResponse)

      const result = await auth.login({
        email: mockUser.email,
        password: 'password123'
      })

      expect(result).toBe(true)
      expect(auth.user).toEqual(mockUser)
      expect(auth.role).toBe('admin')
      expect(auth.isAuthenticated).toBe(true)
      expect(auth.message).toBe('Success')
      expect(auth.loading).toBe(false)
    })

    it('should handle login failure', async () => {
      mockLogin.mockRejectedValue({
        response: {
          data: {
            message: 'Invalid credentials',
            errors: {
              email: ['Invalid email or password']
            }
          }
        }
      })

      const result = await auth.login({
        email: 'wrong@example.com',
        password: 'wrong'
      })

      expect(result).toBe(false)
      expect(auth.isAuthenticated).toBe(false)
      expect(auth.message).toBe('Invalid credentials')
      expect(auth.errors).toEqual({
        email: ['Invalid email or password']
      })
      expect(auth.loading).toBe(false)
    })

    it('should reset previous errors before login', async () => {
      auth.errors = { email: ['Old error'] }
      auth.message = 'Old message'

      mockLogin.mockResolvedValue(mockResponse)

      await auth.login({
        email: mockUser.email,
        password: 'password123'
      })

      expect(auth.errors).toBe(null)
      expect(auth.message).toBe('Success')
    })
  })

  // =========================================
  // REGISTER
  // =========================================

  describe('register()', () => {
    it('should register successfully', async () => {
      mockRegister.mockResolvedValue(mockResponse)

      const result = await auth.register({
        name: 'Admin',
        email: mockUser.email,
        password: 'password123'
      })

      expect(result).toBe(true)
      expect(auth.user).toEqual(mockUser)
      expect(auth.role).toBe('admin')
      expect(auth.isAuthenticated).toBe(true)
      expect(auth.message).toBe('Success')
      expect(auth.loading).toBe(false)
    })

    it('should handle register failure', async () => {
      mockRegister.mockRejectedValue({
        response: {
          data: {
            message: 'Validation failed',
            errors: {
              email: ['Email already exists']
            }
          }
        }
      })

      const result = await auth.register({
        email: mockUser.email
      })

      expect(result).toBe(false)
      expect(auth.isAuthenticated).toBe(false)
      expect(auth.message).toBe('Validation failed')
      expect(auth.errors.email).toContain('Email already exists')
      expect(auth.loading).toBe(false)
    })
  })

  // =========================================
  // CHECK SESSION
  // =========================================

  describe('checkSession()', () => {
    it('should initialize authenticated session', async () => {
      mockMe.mockResolvedValue(mockResponse)

      await auth.checkSession()

      expect(auth.user).toEqual(mockUser)
      expect(auth.role).toBe('admin')
      expect(auth.isAuthenticated).toBe(true)
      expect(auth.initialized).toBe(true)
    })

    it('should initialize unauthenticated session', async () => {
      mockMe.mockRejectedValue(new Error('Unauthorized'))

      await auth.checkSession()

      expect(auth.user).toBe(null)
      expect(auth.isAuthenticated).toBe(false)
      expect(auth.initialized).toBe(true)
    })

    it('should always initialize after request failure', async () => {
      mockMe.mockRejectedValue(new Error('Network error'))

      await auth.checkSession()

      expect(auth.initialized).toBe(true)
    })
  })

  // =========================================
  // LOGOUT
  // =========================================

  describe('logout()', () => {
    it('should logout successfully', async () => {
      auth.user = mockUser
      auth.role = 'admin'
      auth.isAuthenticated = true

      mockLogout.mockResolvedValue({
        data: {
          message: 'Logout successful'
        }
      })

      await auth.logout()

      expect(auth.user).toBe(null)
      expect(auth.role).toBe(null)
      expect(auth.isAuthenticated).toBe(false)
      expect(auth.message).toBe('Logout successful')
      expect(auth.loading).toBe(false)
    })

    it('should handle logout failure', async () => {
      mockLogout.mockRejectedValue({
        response: {
          data: {
            message: 'Logout failed'
          }
        }
      })

      await auth.logout()

      expect(auth.message).toBe('Logout failed')
      expect(auth.loading).toBe(false)
    })
  })
})