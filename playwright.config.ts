import { defineConfig } from '@playwright/test';

const localUrl = 'http://127.0.0.1:3211';
const externalUrl = process.env.GOLF_E2E_BASE_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  use: { baseURL: externalUrl ?? localUrl, browserName: 'chromium' },
  webServer: externalUrl ? undefined : {
    command: 'node tests/e2e/start.mjs',
    url: `${localUrl}/api/health`,
    timeout: 120_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
});
