import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

interface HeaderRule {
  source: string
  headers: { key: string; value: string }[]
}

const vercel = JSON.parse(readFileSync('./vercel.json', 'utf8')) as {
  headers: HeaderRule[]
}

// `npm run preview` uses the production security headers, so a policy mistake
// shows up before deployment. HTTPS-only rules are dropped for localhost.
const previewHeaders = Object.fromEntries(
  (vercel.headers.find((rule) => rule.source === '/(.*)')?.headers ?? [])
    .filter(({ key }) => key !== 'Strict-Transport-Security')
    .map(({ key, value }) => [key, value.replace('; upgrade-insecure-requests', '')]),
)

// Set CONTENT_FUNCTION_ORIGIN to test a locally running content function.
const localFunction = process.env.CONTENT_FUNCTION_ORIGIN
const proxy = {
  '/api/content': {
    target: localFunction ?? 'https://avzelvtxavhuhoudpxjk.supabase.co',
    changeOrigin: true,
    rewrite: (path: string) =>
      path.replace(/^\/api/, localFunction ? '' : '/functions/v1'),
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  preview: { proxy, headers: previewHeaders },
  test: { include: ['src/**/*.test.ts', 'supabase/functions/**/*.test.ts'] },
})
