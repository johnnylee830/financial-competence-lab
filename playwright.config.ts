import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  timeout: 60000,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.FINLAB_URL || 'http://127.0.0.1:45791/financial-competence-lab/',
    viewport: { width: 1440, height: 960 },
    locale: 'zh-TW',
    channel: process.env.PW_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
    screenshot: 'only-on-failure',
    actionTimeout: 7500,
  },
  globalSetup: process.env.FINLAB_URL ? undefined : './e2e/preview.ts',
})
