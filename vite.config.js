import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // NEXT_PUBLIC_ permette di usare NEXT_PUBLIC_DONATION_URL come richiesto dal brief
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
})
