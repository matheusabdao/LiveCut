import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// pywebview opens the bundle straight from disk (file://), where CORS blocks
// module scripts and every request that carries a `crossorigin` attribute. The
// build therefore emits a single classic IIFE script, and this hook rewrites
// the tag Vite injects to match: no `crossorigin`, and `defer` in place of
// `type="module"` so the bundle still runs after the DOM is parsed.
function fileProtocolSafe(): Plugin {
  return {
    name: 'livecut:file-protocol-safe',
    // Build only: the dev server must keep the real ES module entry.
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html) =>
        html
          .replace(/\s+crossorigin(?=[\s>])/g, '')
          .replace(/(<script[^>]*?)\s+type="module"/g, '$1 defer'),
    },
  }
}

// The build output lands in ../web so the pywebview shell (run_gui.py) and the
// PyInstaller spec keep loading a single "web/index.html" entry point.
// `base: './'` keeps asset URLs relative, which is required when the file is
// opened from disk instead of an HTTP server.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), fileProtocolSafe()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: fileURLToPath(new URL('../web', import.meta.url)),
    emptyOutDir: true,
    assetsDir: 'assets',
    target: 'chrome110',
    modulePreload: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
})
