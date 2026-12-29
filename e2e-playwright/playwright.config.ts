import { defineConfig, devices } from '@playwright/test';

/**
 * E2E baseline for the Angular 11 -> 21 upgrade of the public web and the PECA area.
 *
 * Runs only against the local stack: front dev server (container amblema-front-dev-qa)
 * and backend started with docker-compose.e2e.yml on the amblema_qa database.
 * See README.md.
 */
/**
 * Front under test:
 * - "serve" (default): `ng serve` of the dev container on :2007 (JIT);
 * - "dist": compiled AOT build of the default configuration (environment.ts, local API)
 *   served by tools/serve-dist.js on :2008. Never a production build: global-setup
 *   aborts if the bundle references the production API.
 */
export const FRONTEND = process.env.E2E_FRONTEND === 'dist' ? 'dist' : 'serve';
const SMOKE_PROD = process.env.SMOKE_PROD === '1';
const DIST_PORT = 2008;
const SMOKE_PORT = Number(process.env.SMOKE_PORT ?? 2108);
export const BASE_URL = SMOKE_PROD
  ? `http://127.0.0.1:${SMOKE_PORT}`
  : (process.env.E2E_BASE_URL ?? (FRONTEND === 'dist' ? `http://localhost:${DIST_PORT}` : 'http://localhost:2007'));
export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:10505';
/** Storage state of the QA coordinator, written by tests/auth.setup.ts. */
export const COORDINATOR_STATE = '.auth/coordinator.json';
/** Storage state of the "mutating" project, rewritten by `reseedAndLogin` (tests/mutating/session.ts). */
export const MUTATING_STATE = '.auth/mutating.json';

for (const url of [BASE_URL, API_URL]) {
  const { hostname } = new URL(url);
  if (!['localhost', '127.0.0.1'].includes(hostname)) {
    throw new Error(`E2E must run against the local stack, got ${url}`);
  }
}

/** Chromium flags for deterministic text rendering (see README, "Estabilidad"). */
const DETERMINISTIC_TEXT = ['--disable-font-subpixel-positioning', '--disable-lcd-text', '--font-render-hinting=none'];

const browser = {
  ...devices['Desktop Chrome'],
  viewport: { width: 1366, height: 800 },
  storageState: COORDINATOR_STATE,
  launchOptions: { args: DETERMINISTIC_TEXT },
};

export default defineConfig({
  testDir: './tests',
  // Read-only tests run in parallel. Mutating flows must run alone (`npm run verify:mutating`):
  // the "mutating" project is limited to one worker and reseedAndLogin refuses a run shared
  // with other projects (run guard).
  workers: Number(process.env.E2E_WORKERS ?? 4),
  // The private area pages (yearbook, diagnostics) take 15-20 s to render under four workers.
  timeout: 90_000,
  retries: 0,
  // The run guard prints nothing; it must stay registered (see tests/mutating/run-guard.ts).
  reporter: [['list'], ['html', { open: 'never' }], ['./tests/mutating/run-guard.ts']],
  globalSetup: SMOKE_PROD ? undefined : './global-setup.ts',
  webServer: !SMOKE_PROD && FRONTEND === 'dist'
    ? {
        command: `node tools/serve-dist.js .dist ${DIST_PORT}`,
        url: `http://localhost:${DIST_PORT}`,
        reuseExistingServer: true,
      }
    : undefined,
  snapshotPathTemplate: '{testDir}/{testFilePath}-snapshots/{arg}-{platform}{ext}',
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      // Absolute tolerance for anti-aliasing only. A ratio (e.g. 1%) is too loose on
      // full pages: a status label or a badge changing went unnoticed.
      maxDiffPixels: 50,
      animations: 'disabled',
    },
  },
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1366, height: 800 },
    locale: 'es-VE',
    timezoneId: 'America/Caracas',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      // Navigation only: no form is submitted, nothing is written to amblema_qa.
      name: 'readonly',
      fullyParallel: true,
      use: browser,
      dependencies: ['setup'],
      testIgnore: [/auth\.setup\.ts/, /mutating\//, /smoke\//],
    },
    ...(SMOKE_PROD
      ? [
          {
            name: 'smoke',
            fullyParallel: false,
            workers: 1,
            use: {
              ...devices['Desktop Chrome'],
              viewport: { width: 1366, height: 800 },
              storageState: { cookies: [], origins: [] },
              launchOptions: {
                args: [...DETERMINISTIC_TEXT, '--host-resolver-rules=MAP amblema.org 0.0.0.0, MAP *.amblema.org 0.0.0.0'],
              },
            },
            testMatch: /smoke\/.*\.spec\.ts/,
          },
        ]
      : []),
    {
      // Flows that write to amblema_qa: serial, after a fresh seed. Each spec calls reseedAndLogin()
      // in beforeAll, which writes MUTATING_STATE: the reseed invalidates the "setup" session, so the
      // project does not depend on it. One worker even without --workers=1: the specs share amblema_qa.
      name: 'mutating',
      fullyParallel: false,
      workers: 1,
      use: { ...browser, storageState: MUTATING_STATE },
      testMatch: /mutating\/.*\.spec\.ts/,
    },
  ],
});
