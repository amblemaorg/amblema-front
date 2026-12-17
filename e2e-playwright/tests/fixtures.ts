import { Page, Route, errors, test as base, expect } from '@playwright/test';
import { API_URL, BASE_URL } from '../playwright.config';

/** Hosts the front may request during the E2E run: the front itself and the local API. */
export const ALLOWED_HOSTS = new Set([new URL(BASE_URL).host, new URL(API_URL).host]);

/**
 * External hosts the public pages are known to request. They are aborted: the run never
 * reaches Google (reCAPTCHA, Analytics/GTM, Fonts, Maps), YouTube, geocoding, stock-photo
 * CDNs or the production site, so it is deterministic and offline-safe, and no quota or
 * statistic of the real services is touched. Text then renders with the fallback fonts,
 * identically on every run.
 */
export const ABORTED_HOSTS = new Set([
  // Analytics and tag manager (index.html).
  'www.googletagmanager.com',
  'www.google-analytics.com',
  'analytics.google.com',
  'stats.g.doubleclick.net',
  // Fonts (css and files).
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  // reCAPTCHA (www.google.com/recaptcha, www.gstatic.com/recaptcha) and Maps.
  'www.google.com',
  'www.gstatic.com',
  'maps.googleapis.com',
  'maps.gstatic.com',
  // Embedded video, geocoding and images referenced from the content.
  'www.youtube.com',
  'img.youtube.com',
  'nominatim.openstreetmap.org',
  'st.depositphotos.com',
  'image.freepik.com',
  'us.123rf.com',
  // Production site and legacy API server.
  'amblema.org',
  'www.amblema.org',
  '157.245.131.248',
]);

type Fixtures = {
  /** Backend responses with status >= 500, collected during the test. */
  apiServerErrors: string[];
};

/** Backend 5xx responses of each page, filled by the `page` fixture. */
const SERVER_ERRORS = new WeakMap<Page, string[]>();

/**
 * Init script, only a speed-up for Chart.js 2: sets its animation durations to 0 when the library
 * registers itself as `window.Chart`. Chart.js 3+ never assigns `window.Chart`, so this does
 * nothing there. The gate is `waitForStableCanvases` (called by `settle`), which works for any
 * chart library.
 */
const FREEZE_CHARTS_SCRIPT = `(() => {
  let chart;
  Object.defineProperty(window, 'Chart', {
    configurable: true,
    get: () => chart,
    set: (value) => {
      chart = value;
      const global = value && value.defaults && value.defaults.global;
      if (global) {
        global.animation = Object.assign({}, global.animation, { duration: 0 });
        global.responsiveAnimationDuration = 0;
        global.hover = Object.assign({}, global.hover, { animationDuration: 0 });
      }
    },
  });
})();`;

/** HTTP methods that never change data. */
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Requests to the backend API the `readonly` project may issue even though they are not safe
 * methods. None today: the session of the private area comes from the storage state of the
 * `setup` project (tests/auth.setup.ts, the only login), and no read-only page posts on load.
 * Add an entry (method + path regex, with the reason) only for a call that is proven to be a read.
 */
const READONLY_ALLOWED_WRITES: Array<{ method: string; path: RegExp }> = [];

/**
 * Abort a request to an external host.
 *
 * :param route: Intercepted request.
 */
async function abortExternal(route: Route): Promise<void> {
  await route.abort();
}

/**
 * Base test. Every test that opens a page:
 * - aborts the requests to the known external hosts (see ABORTED_HOSTS);
 * - fails if the page requests any other host outside the local stack;
 * - reports backend 5xx responses as `api-5xx` annotations; `apiServerErrors` exposes them
 *   so a test can require none.
 *
 * The guard lives in the `page` fixture rather than in an `{ auto: true }` fixture: an
 * automatic fixture would need a browser context for tests that do not use a page.
 */
export const test = base.extend<Fixtures>({
  page: async ({ page }, use, testInfo) => {
    const foreign: string[] = [];
    const serverErrors: string[] = [];
    const writes: string[] = [];
    const isReadonly = testInfo.project.name === 'readonly';
    SERVER_ERRORS.set(page, serverErrors);
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && !ALLOWED_HOSTS.has(url.host) && !ABORTED_HOSTS.has(url.host)) {
        foreign.push(request.url());
      }
    });
    if (isReadonly) {
      // A modal that saves on close, or a page that PUTs on load, changes existing documents
      // without changing the collection counts that verify.sh compares.
      page.on('request', (request) => {
        const method = request.method();
        if (!request.url().startsWith(API_URL) || SAFE_METHODS.has(method)) return;
        const { pathname } = new URL(request.url());
        if (READONLY_ALLOWED_WRITES.some((rule) => rule.method === method && rule.path.test(pathname))) return;
        writes.push(`${method} ${request.url()}`);
      });
    }
    page.on('response', (response) => {
      if (response.url().startsWith(API_URL) && response.status() >= 500) {
        serverErrors.push(`${response.status()} ${response.request().method()} ${response.url()}`);
      }
    });
    // Chart.js 2 draws with an animation the quiet-polls check of settle() cannot see: switch it
    // off as soon as the library assigns `window.Chart` (before any chart is created).
    await page.addInitScript(FREEZE_CHARTS_SCRIPT);
    // Every host outside the local stack is aborted; unknown ones are also reported above.
    await page.route(
      (url) => url.protocol.startsWith('http') && !ALLOWED_HOSTS.has(url.host),
      abortExternal,
    );
    await use(page);
    for (const error of serverErrors) {
      testInfo.annotations.push({ type: 'api-5xx', description: error });
    }
    expect(foreign, 'requests outside the local stack').toEqual([]);
    expect(writes, 'write requests to the API in the readonly project').toEqual([]);
  },
  apiServerErrors: async ({ page }, use) => {
    await use(SERVER_ERRORS.get(page) ?? []);
  },
});

export { expect };

/**
 * Wait until the page is visually settled before a screenshot: no pending requests (best effort), web
 * fonts resolved, layout rebuilt from scratch and two animation frames. The document height
 * and the number of loaded resources must stay the same for three polls in a row (~1.2 s)
 * so late API-driven growth does not change the full-page decision. Every visible canvas
 * (charts, whatever the library) must also stop changing (see `waitForStableCanvases`).
 *
 * :param page: Page to settle.
 */
export async function settle(page: Page): Promise<void> {
  // With the fixed clock installed Chromium sometimes never reports "networkidle" although the
  // page is idle, so the wait is bounded and the quiet-polls check below is the real guard.
  try {
    await page.waitForLoadState('networkidle', { timeout: 3_000 });
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) {
      throw error;
    }
  }
  let last = '';
  let quietPolls = 0;
  await expect
    .poll(
      async () => {
        const current = await page.evaluate(
          () => `${document.scrollingElement!.scrollHeight}/${performance.getEntriesByType('resource').length}`,
        );
        quietPolls = current === last ? quietPolls + 1 : 0;
        last = current;
        return quietPolls;
      },
      { intervals: [400], timeout: 20_000 },
    )
    .toBeGreaterThanOrEqual(3);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const body = document.body;
    const display = body.style.display;
    body.style.display = 'none';
    void body.offsetHeight; // drop the layout tree
    body.style.display = display;
    void body.offsetHeight; // rebuild it with the loaded fonts
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await waitForStableCanvases(page);
}

/**
 * Wait until every visible `<canvas>` stops changing: its pixels (`toDataURL`) must be identical
 * on six consecutive animation frames. Library-agnostic: it covers the draw-in animation of
 * Chart.js 2, 3 and 4 alike without knowing the library. It fails, instead of passing, when a
 * canvas keeps changing for ~600 frames (or cannot be read, e.g. a tainted canvas). Needs
 * `requestAnimationFrame` to run, so it must not be used with a paused fake clock.
 *
 * :param page: Page to wait on.
 * :param minCount: Minimum number of visible canvases expected; a chart going missing fails here.
 */
export async function waitForStableCanvases(page: Page, minCount = 0): Promise<void> {
  const result = await page.evaluate(async () => {
    const canvases = [...document.querySelectorAll('canvas')].filter(
      (canvas) => canvas.width > 0 && canvas.height > 0 && canvas.getClientRects().length > 0,
    );
    if (!canvases.length) return { canvases: 0, stable: true };
    const snapshot = () => canvases.map((canvas) => canvas.toDataURL()).join('|');
    let previous = snapshot();
    let same = 0;
    for (let frame = 0; frame < 600 && same < 6; frame++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const current = snapshot();
      same = current === previous ? same + 1 : 0;
      previous = current;
    }
    return { canvases: canvases.length, stable: same >= 6 };
  });
  expect(result.canvases, `${result.canvases} visible canvas(es), expected at least ${minCount}`).toBeGreaterThanOrEqual(
    minCount,
  );
  expect(result.stable, `${result.canvases} canvas(es) never stopped changing`).toBe(true);
}
