import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:4176',
    launchOptions: { executablePath: process.env.RECRUITER_CHROMIUM_PATH },
  },
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4176 --strictPort',
    url: 'http://127.0.0.1:4176',
  },
});
