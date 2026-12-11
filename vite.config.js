import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { companionApi } from './scripts/companion-api.mjs'

// `npm run dev`            -> app in locale (+ endpoint /api/companion se c'è ANTHROPIC_API_KEY)
// `npm run build:single`   -> un unico file HTML in dist-single/, pubblicabile ovunque
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const single = mode === 'single'
  return {
    plugins: [react(), tailwindcss(), single ? viteSingleFile() : companionApi(env.ANTHROPIC_API_KEY)],
    define: { __LLM_ENDPOINT__: JSON.stringify(!single) },
    build: single ? { outDir: 'dist-single' } : {},
    publicDir: single ? false : 'public', // nel file unico non servono copie a parte delle foto originali
  }
})
