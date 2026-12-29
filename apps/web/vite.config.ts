import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    {
      // Lista de recursos con hash para que el service worker los guarde al instalarse y la
      // app funcione sin red tambien en pantallas que aun no se visitaron.
      name: 'lista-precache',
      apply: 'build',
      generateBundle(_, bundle) {
        const archivos = Object.keys(bundle)
          .filter((f) => f.startsWith('assets/') && /\.(js|css)$/.test(f))
          .map((f) => '/' + f)
        this.emitFile({
          type: 'asset',
          fileName: 'precache.json',
          source: JSON.stringify(archivos),
        })
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Grupos de librerias grandes. React (y el ayudante de precarga de Vite) va en su propio
        // grupo con mas prioridad: con el antiguo manualChunks quedaba dentro de three o de mapas,
        // y todas las pantallas descargaban three.js (unos 1 MB comprimido) y Google Maps al abrir.
        // Cada grupo arrastra sus dependencias (valor por defecto); sin eso se formaban ciclos
        // entre chunks y el de mapas fallaba al cargar.
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(react|react-dom|scheduler)[\\/]|preload-helper/,
              priority: 30,
            },
            { name: 'maplibre', test: /maplibre-gl/, priority: 20 },
            {
              name: 'three',
              test: /node_modules[\\/](\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(three|@react-three)[\\/]/,
              priority: 20,
            },
            { name: 'supabase', test: /@supabase[\\/]/, priority: 20 },
            {
              name: 'mapas',
              test: /@vis\.gl[\\/]react-google-maps|@googlemaps[\\/]/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
})
