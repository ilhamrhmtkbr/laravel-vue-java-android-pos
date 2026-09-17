import { defineStore } from 'pinia'
import { login, register, me, logout } from '@/services/authService'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    initialized: false,
    user: null,
    role: null,
    isAuthenticated: false,
    loading: false,
    message: null,
    errors: null
  }),
  actions: {
    async login(credentials) {
      this.loading=true
      this.message=null
      this.errors=null
      try{
        const {data} = await login(credentials);
        this.user = data?.data?.user
        this.role = data?.data?.roles?.[0]
        this.isAuthenticated = true
        this.message = data.message
        return true
      } catch ({response}) {
        this.isAuthenticated = false
        this.message = response.data.message
        this.errors = response.data.errors
        return false
      } finally {
        this.loading=false;
      }
    },
    async register(credentials) {
      this.loading=true
      this.message=null
      this.errors=null
      try{
        const {data} = await register(credentials);
        this.user = data?.data?.user
        this.role = data?.data?.roles?.[0]
        this.isAuthenticated = true
        this.message = data.message
        return true
      } catch ({response}) {
        this.isAuthenticated = false
        this.message = response.data.message
        this.errors = response.data.errors
        return false
      } finally {
        this.loading=false;
      }
    },
    async checkSession() {
      try {
        const {data} = await me()
        this.user = data?.data?.user
        this.role = data?.data?.roles?.[0]
        this.isAuthenticated = true
      } catch {
        this.user = null
        this.isAuthenticated = false
      } finally {
        this.initialized = true
      }
    },
    async logout() {
      this.loading=true
      this.message=null
      this.errors=null
      try{
        const {data} = await logout();
        this.user = null
        this.roles = null
        this.isAuthenticated = false
        this.message = data.message
      } catch ({response}) {
        this.message = response.data.message
      } finally {
        this.loading=false;
      }
    }
  }
})