import { defineConfig } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

// Optional: PW_CHANNEL=chrome runs against an installed Chrome instead of the bundled Chromium.
const channel = process.env.PW_CHANNEL || undefined;

// The window always starts maximized. Never add --window-size: it fights --start-maximized and pushes the
// window off the edges of the screen. (CI has no screen, so it gets an explicit viewport below.)

export default defineConfig({
  testDir: './tests',
  outputDir: './reports/artifacts',
  reporter: [['list'], ['html', { outputFolder: 'reports/html', open: 'never' }]],
  fullyParallel: false,
  workers: 1,
  // The test environment can be slow, so timeouts are deliberately generous.
  timeout: 360_000,
  expect: { timeout: 30_000 },
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: process.env.BASE_URL || 'https://qa-test.tenforce.info',
    channel,
    actionTimeout: 30_000,
    navigationTimeout: 120_000,
    screenshot: 'only-on-failure',
    video: process.env.PW_VIDEO ? 'retain-on-failure' : 'off', // needs ffmpeg: npx playwright install ffmpeg
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        // No fixed viewport: the page follows the (maximized) window size.
        viewport: process.env.CI ? { width: 1920, height: 1080 } : null,
        launchOptions: { args: ['--start-maximized'] },
      },
    },
  ],
});
