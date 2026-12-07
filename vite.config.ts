import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'fs'
import path from 'path'

// pdf.js loads these by name from one folder, so they cannot get hashed file names.
const PDF_DECODERS = ['jbig2_nowasm_fallback.js', 'openjpeg_nowasm_fallback.js']
const readDecoder = (name: string) => readFileSync(path.resolve(__dirname, 'node_modules/pdfjs-dist/wasm', name))

function pdfDecoders(): Plugin {
  return {
    name: 'pdf-decoders',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = PDF_DECODERS.find((n) => req.url?.split('?')[0].endsWith(`/pdfjs/${n}`))
        if (!name) return next()
        res.setHeader('Content-Type', 'text/javascript')
        res.end(readDecoder(name))
      })
    },
    generateBundle() {
      for (const name of PDF_DECODERS) {
        this.emitFile({ type: 'asset', fileName: `pdfjs/${name}`, source: readDecoder(name) })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), pdfDecoders()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
