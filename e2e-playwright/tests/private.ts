import path from 'node:path';
import { Locator, Page } from '@playwright/test';
import { expect, settle } from './fixtures';

/** Style sheet applied to every private area screenshot (see web-screenshots.css). */
export const STYLE_PATH = path.join(__dirname, 'web-screenshots.css');

/**
 * Init script: swallow the window `resize` events. A full-page screenshot resizes the viewport, and
 * the Nebular responsive sidebar of the PECA then switches from its 12 rem width to the expanded
 * 16 rem one only in some of the shots Playwright compares, so the layout flips between runs.
 * With the events swallowed the sidebar keeps the layout of the page load. CSS media queries are
 * not affected (the viewport is fixed at 1366x800).
 */
const IGNORE_RESIZE_SCRIPT = `window.addEventListener('resize', (event) => event.stopImmediatePropagation(), true);`;

/** Day the private area is frozen at: ages and date pickers depend on it. */
export const FIXED_TIME = '2026-12-01T10:00:00-04:00';

/**
 * Open a private area route with the fixed clock and wait until `ready` is visible and the
 * layout is settled. The session comes from the storage state of the `setup` project.
 *
 * :param page: Page under test.
 * :param url: Route to open.
 * :param ready: Locator (or text) that proves the page content has been rendered.
 * :param fixedClock: Freeze the clock at `FIXED_TIME` (default). The yearbook PDF generator
 *     never finishes with a frozen `Date`, so its test runs with the real clock.
 */
export async function openPrivate(
  page: Page,
  url: string,
  ready: Locator | string,
  fixedClock = true,
): Promise<void> {
  await page.addInitScript(IGNORE_RESIZE_SCRIPT);
  if (fixedClock) {
    await page.clock.install({ time: new Date(FIXED_TIME) });
  }
  await page.goto(url);
  const target = typeof ready === 'string' ? page.getByText(ready, { exact: false }).first() : ready;
  await expect(target).toBeVisible({ timeout: 30_000 });
  await settle(page);
}

/**
 * Wait for the images of the page to finish loading (the rendered ones; hidden images never
 * load) so a screenshot never shows a broken or half-painted picture.
 *
 * :param page: Page under test.
 */
export async function waitForImages(page: Page): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.images]
            .filter((img) => !img.complete && img.getClientRects().length > 0)
            .map((img) => img.currentSrc || img.src),
        ),
      { timeout: 20_000 },
    )
    .toEqual([]);
}

/**
 * Screenshot of a settled page, scrolled to the top first (the sticky header and sidebar are
 * painted where the page is scrolled to in a full-page capture).
 *
 * :param page: Page under test.
 * :param name: Reference file name.
 * :param options: `target` limits the capture to an element, `fullPage` captures only the
 *     viewport when false, `mask` hides non-deterministic zones.
 */
export async function capture(
  page: Page,
  name: string,
  options: { target?: Locator; fullPage?: boolean; mask?: Locator[] } = {},
): Promise<void> {
  await waitForImages(page);
  await settle(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  const { target, fullPage = true, mask = [] } = options;
  await expect(target ?? page).toHaveScreenshot(name, {
    stylePath: STYLE_PATH,
    mask,
    // Tall pages (the yearbook is ~10000 px) take longer than the default 10 s when the other workers are busy.
    timeout: 90_000,
    ...(target ? {} : { fullPage }),
  });
}

/**
 * Close the open Bootstrap modal with its "x" button, without saving, and wait until it is gone.
 *
 * :param page: Page under test.
 */
export async function closeModal(page: Page): Promise<void> {
  await page.locator('.modal button.close:visible, .modal [data-dismiss="modal"]:visible').first().click();
  await expect(page.locator('.modal:visible')).toHaveCount(0);
}

/**
 * Pick an option of an `ng-select` field identified by the label of its form group.
 *
 * :param page: Page under test.
 * :param label: Label text of the field.
 * :param option: Visible text of the option to pick.
 */
export async function pickOption(page: Page, label: string, option: string): Promise<void> {
  await page.locator('.form-group', { hasText: label }).locator('ng-select:visible').first().click();
  await page.locator('.ng-dropdown-panel .ng-option', { hasText: option }).first().click();
}
