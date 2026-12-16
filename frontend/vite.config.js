import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'node:path'
import Components from 'unplugin-vue-components/vite'
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const isProduction = mode === 'production'
  const isDevelopment = command === 'serve'

  // Determine base URL
  const getBaseUrl = () => {
    // github pages production
    // if (isProduction) return '/boilerplate-vue-plain/'
    // ngrok
    if (env.VITE_APP_FRONTEND_URL?.includes('ngrok')) return '/'
    return '/'
  }

  return {
    base: getBaseUrl(),

    plugins: [
      vue({

      }),
      tailwindcss(),
      Components({
        dirs: ['src/components'], // scan semua component
        deep: true,               // include subfolder
        dts: false                // optional
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      host: '0.0.0.0', // Penting agar Vite bisa diakses dari Docker network (oleh Nginx)
      port: 80, // Ini port Vite di dalam container frontend,
      strictPort: true,

      allowedHosts: [
        'localhost',
        '127.0.0.1',
        'pos-frontend',
        'pos-server',
        '.ngrok-free.app'
      ],

      hmr: {
        overlay: true,
        host: isDevelopment ? env.VITE_HMR : undefined,
        protocol: env.VITE_USE_HTTPS === 'true' ? 'wss' : 'ws',
        clientPort: env.VITE_USE_HTTPS === 'true' ? 443 : 80,
      },

      watch: {
        usePolling: !!env.VITE_USE_POLLING || process.env.NODE_ENV === 'docker',
        interval: 1000,
        ignored: ['**/node_modules/**', '**/.git/**']
      },
    },

    build: {
      outDir: 'dist',
      sourcemap: !isProduction,
      minify: isProduction,

      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('vue-router')) {
                return 'router'
              }

              if (id.includes('vue')) {
                return 'vendor'
              }
            }
          }
        }
      },

      chunkSizeWarningLimit: 1000
    },

    test:{
      globals: false, // explicit imports
      environment: 'jsdom', // Simulasi DOM
      clearMocks:true,
      css: true,
      restoreMocks: true
    },

    // Environment variables prefix
    envPrefix: ['VITE_'],

    // Dependency optimization
    optimizeDeps: {
      include: [
        'vue',
        'vue-router'
      ],
      exclude: []
    }
  }
})
