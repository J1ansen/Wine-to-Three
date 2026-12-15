import { defineConfig } from '@playwright/test'

const origin = 'http://127.0.0.1:4317'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  use: {
    baseURL: origin,
    channel: 'chrome',
  },
  webServer: {
    command: 'npm run preview -- --ignore-lock --host 127.0.0.1 --port 4317',
    url: origin,
    env: { ASTRO_TELEMETRY_DISABLED: '1' },
  },
})
