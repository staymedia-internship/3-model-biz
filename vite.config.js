import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // The admin dashboard is always available while developing (npm run dev).
  // A production build leaves it OUT of the files unless you build with VITE_ENABLE_ADMIN=true.
  const adminEnabled = mode !== 'production' || env.VITE_ENABLE_ADMIN === 'true'
  return {
    plugins: [react(), tailwindcss()],
    define: { __ADMIN_ENABLED__: JSON.stringify(adminEnabled) },
  }
})
