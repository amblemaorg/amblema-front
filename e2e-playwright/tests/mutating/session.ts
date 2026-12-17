import { execFileSync } from 'node:child_process';
import { Browser, expect, test } from '@playwright/test';
import { API_URL, MUTATING_STATE } from '../../playwright.config';
import { COORDINATOR } from '../data';
import { RUN_GUARD_ENV, RUN_ISOLATED } from './run-guard';

/** Answer of the backend test endpoint when Gmail and SMTP credentials are blank. */
const MAIL_BLOCKED = 'SMTP credenciales no configuradas';

/** Container of the QA backend, whose repository is mounted at `/home`. */
const BACKEND_CONTAINER = 'amblema_development_back';

/**
 * Throw unless the "mutating" project runs alone (see run-guard.ts). Readonly tests
 * running at the same time would see the reseed and lose their session.
 */
function assertIsolatedRun(): void {
  const run = process.env[RUN_GUARD_ENV];
  if (run === RUN_ISOLATED) {
    return;
  }
  throw new Error(
    run === undefined
      ? 'Run guard not active (a --reporter option replaces the configured reporters): ' +
          'add ./tests/mutating/run-guard.ts to it. Nothing was reseeded.'
      : `The mutating project must run alone, but this run also schedules other projects (${run}). ` +
          'Use --project=mutating (or npm run verify:mutating). Nothing was reseeded.',
  );
}

/**
 * Throw unless the backend runs with the e2e override (no Gmail or SMTP credentials):
 * some flows of the private area send email. `/test-email` answers MAIL_BLOCKED without
 * sending anything when the credentials are blank.
 */
async function assertMailBlocked(): Promise<void> {
  let answer: string;
  try {
    const response = await fetch(`${API_URL}/test-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: 'nobody@example.invalid' }),
    });
    answer = await response.text();
  } catch (error) {
    throw new Error(`Backend not reachable at ${API_URL}: ${error}. Nothing was reseeded.`);
  }
  if (!answer.includes(MAIL_BLOCKED)) {
    throw new Error(
      `The backend may send email (/test-email answered ${answer.slice(0, 200)}): start it with ` +
        'docker-compose.e2e.yml. Nothing was reseeded.',
    );
  }
}

/**
 * Run `scripts/seed_qa.py` in the backend container.
 *
 * :param args: Arguments of the script.
 */
function runSeed(args: string[]): void {
  // Throws on a non-zero exit code or on timeout.
  execFileSync('docker', ['exec', '-w', '/home', BACKEND_CONTAINER, 'python', 'scripts/seed_qa.py', ...args], {
    timeout: 120_000,
    stdio: 'pipe',
  });
}

/**
 * Reset amblema_qa with the full QA seed (web content and yearbook) and log in again as the
 * QA coordinator.
 *
 * The JWT carries the user id. `seed_qa.py --reset` recreates the users with new ids, so a
 * token issued before the reseed is rejected on writes even though reads may still work.
 * Every mutating spec calls this in `beforeAll` so it starts from the seed with a valid
 * session; the project reads the session from `MUTATING_STATE`.
 *
 * Before reseeding it checks that the run is isolated (`assertIsolatedRun`) and that the
 * backend cannot send email (`assertMailBlocked`); either failure throws first.
 *
 * Must be called inside a test or hook: the base URL comes from the project config.
 *
 * :param browser: Browser used to open a clean context for the login.
 */
export async function reseedAndLogin(browser: Browser): Promise<void> {
  assertIsolatedRun();
  await assertMailBlocked();
  // The reseed takes ~25 s, too close to the default hook timeout once the login is added:
  // extend the calling hook by the reseed timeout.
  test.info().setTimeout(test.info().timeout + 120_000);
  runSeed(['--reset', '--with-webcontent', '--with-yearbook', '--with-agenda']);
  await loginAsCoordinator(browser);
}

/**
 * Log in as the QA coordinator in a clean context and write the session to `MUTATING_STATE`.
 *
 * The app keeps the PECA content (students, olympics...) it received at login in localStorage and
 * some pages do not refetch it, so calling this again after a write gives the next test a state
 * that includes what the backend now holds.
 *
 * Must be called inside a test or hook: the base URL comes from the project config.
 *
 * :param browser: Browser used to open a clean context for the login.
 */
export async function loginAsCoordinator(browser: Browser): Promise<void> {
  // The fixture browser applies the project options to new contexts: an explicit empty
  // state avoids reading MUTATING_STATE (missing on the first run, stale after a reseed).
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  try {
    const page = await context.newPage();
    await page.goto('/auth/login');
    await page.locator('#input-email').fill(COORDINATOR.email);
    await page.locator('#input-password').fill(COORDINATOR.password);
    await page.getByRole('button', { name: /iniciar sesión/i }).click();
    await expect(page).toHaveURL(/\/(seleccion-escuela|peca)(\/|$|\?)/);
    // The NGXS storage plugin persists the selected project and the PECA content after the
    // redirect; the pages reload from that state, so wait for it (as tests/auth.setup.ts does).
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const peca = JSON.parse(localStorage.getItem('peca') ?? '{}');
            return Boolean(peca.selectedProject && peca.content && peca.user);
          }),
        { message: 'PECA state persisted in localStorage' },
      )
      .toBe(true);
    await context.storageState({ path: MUTATING_STATE });
  } finally {
    await context.close();
  }
}

/**
 * Approve the seeded yearbook of QA001 without going through the backoffice
 * (`seed_qa.py --approve-yearbook`). Used by the yearbook flows.
 */
export function approveYearbook(): void {
  runSeed(['--approve-yearbook']);
}
