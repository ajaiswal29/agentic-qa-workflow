import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.BASE_URL || 'https://juice-shop.herokuapp.com/';

const demoProjects =
  process.env.INCLUDE_DEMO_FAILURE === '1'
    ? [
        {
          name: 'demo',
          testMatch: '**/demo/**/*.spec.ts',
          use: { ...devices['Desktop Chrome'] },
        },
      ]
    : [];

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'test-results/playwright-results.json' }],
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'api',
      testMatch: '**/api/**/*.spec.ts',
    },
    {
      name: 'ui',
      testMatch: '**/ui/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    ...demoProjects,
  ],
});
