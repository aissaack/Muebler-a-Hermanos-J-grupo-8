import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 10000,
  expect: { timeout: 3000 },
  use: { baseURL: 'http://127.0.0.1:4179', browserName: 'chromium', actionTimeout: 3000 },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4179 --strictPort',
    url: 'http://127.0.0.1:4179',
    reuseExistingServer: false,
    env: { VITE_API_URL: '' },
  },
});
