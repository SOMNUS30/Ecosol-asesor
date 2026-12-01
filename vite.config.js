import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)/ },
            { name: 'vendor-supabase', test: /node_modules[\\/]@supabase/ },
            { name: 'vendor-pdf', test: /node_modules[\\/]pdf-lib/ },
            { name: 'vendor-xlsx', test: /node_modules[\\/]xlsx/ },
            { name: 'vendor-charts', test: /node_modules[\\/](recharts|d3-)/ },
            { name: 'data-catalogs', test: /src[\\/]data[\\/]/ },
          ],
        },
      },
    },
  },
})
