import { defineConfig } from '@playwright/test';

const port = process.env.RECRUITER_TEST_PORT ?? '4176';
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL,
    browserName: process.env.RECRUITER_BROWSER === 'webkit' ? 'webkit' : 'chromium',
    launchOptions: process.env.RECRUITER_BROWSER === 'webkit' ? {} : { executablePath: process.env.RECRUITER_CHROMIUM_PATH },
  },
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
  },
});
