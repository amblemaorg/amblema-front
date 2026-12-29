import { mkdirSync, readFileSync, renameSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { COORDINATOR, WEB_ABOUT_US_TEXT, WEB_QUILL2_POST_TITLE } from '../data';

/**
 * Production build + prerender behind the production nginx image (`devbinaural/nginx-angular:latest`)
 * and `vhost-template.conf`. Started by `tools/smoke-prod.sh` (`npm run smoke:prod`), which exports
 * SMOKE_DIR (with `new/`, `old/` and the atomic `dist/browser` symlink served by nginx).
 *
 * Every test blocks `amblema.org` (and Chromium has `--host-resolver-rules` mapping it to 0.0.0.0)
 * because the versioned Angular 11 bundle (`old/`) points to the production API.
 */
const SMOKE_DIR = process.env.SMOKE_DIR ?? '';
const SCHOOL_SLUG = process.env.SMOKE_SCHOOL_SLUG ?? '';
const POST_ID = process.env.SMOKE_POST_ID ?? '';

test.skip(!SMOKE_DIR, 'Run through tools/smoke-prod.sh (npm run smoke:prod)');
test.describe.configure({ mode: 'serial' });

function serve(which: 'old' | 'new'): void {
  const dist = join(SMOKE_DIR, 'dist');
  mkdirSync(dist, { recursive: true });
  const tmp = join(dist, '.browser.tmp');
  symlinkSync(`../${which}`, tmp);
  renameSync(tmp, join(dist, 'browser'));
}

function entryScript(which: 'old' | 'new', pattern: RegExp): string {
  const html = readFileSync(join(SMOKE_DIR, which, 'index.html'), 'utf8');
  const match = html.match(pattern);
  if (!match) {
    throw new Error(`${which}/index.html has no script matching ${pattern}`);
  }
  return match[1];
}

const blocked: string[] = [];

async function blockExternal(page: Page): Promise<string[]> {
  const leaks: string[] = [];
  const context = page.context();
  const isLocal = (url: string): boolean => {
    try {
      return ['localhost', '127.0.0.1'].includes(new URL(url).hostname);
    } catch {
      return true;
    }
  };
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (!isLocal(url)) {
      blocked.push(url);
      return route.abort();
    }
    return route.continue();
  });
  context.on('response', (response) => {
    try {
      if (new URL(response.url()).hostname.endsWith('amblema.org')) {
        leaks.push(response.url());
      }
    } catch {
      // ignore non-http URLs
    }
  });
  return leaks;
}

function collectLocalErrors(page: Page): string[] {
  const errors: string[] = [];
  const isLocal = (url: string): boolean => {
    if (!url) return true;
    try {
      return ['localhost', '127.0.0.1'].includes(new URL(url).hostname);
    } catch {
      return true;
    }
  };
  page.on('console', (message) => {
    if (message.type() === 'error' && isLocal(message.location().url)) {
      errors.push(`${message.text()} @ ${message.location().url}`);
    }
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

test.describe('production nginx smoke', () => {
  test('prerendered HTML, static assets, content types and real 404s', async ({ request }) => {
    serve('new');

    const prerenderedChecks: Array<{ route: string; expectedText: string }> = [
      { route: '/', expectedText: WEB_ABOUT_US_TEXT },
      { route: '/nosotros', expectedText: 'Tenemos Tres Pilares Fundamentales' },
      { route: `/escuelas/${SCHOOL_SLUG}`, expectedText: 'U.E. Los Samanes' },
      { route: `/blog/post/${POST_ID}`, expectedText: WEB_QUILL2_POST_TITLE },
    ];

    for (const { route, expectedText } of prerenderedChecks) {
      const res = await request.get(route);
      expect(res.status(), `${route} status`).toBe(200);
      expect(res.headers()['content-type'] ?? '', `${route} content-type`).toContain('text/html');
      const body = await res.text();
      expect(body, `${route} prerendered text`).toContain(expectedText);
      expect(body, `${route} canonical`).toContain('rel="canonical"');
      expect(body, `${route} no escaped noscript`).not.toContain('&lt;style&gt;');
    }

    // Production entry scripts & styles served with proper content types
    const mainJs = entryScript('new', /src="(main-[A-Z0-9]+\.js)"/);
    const jsRes = await request.get(`/${mainJs}`);
    expect(jsRes.status()).toBe(200);
    expect(jsRes.headers()['content-type'] ?? '').toMatch(/javascript/);

    const stylesCss = entryScript('new', /href="(styles-[A-Z0-9]+\.css)"/);
    const cssRes = await request.get(`/${stylesCss}`);
    expect(cssRes.status()).toBe(200);
    expect(cssRes.headers()['content-type'] ?? '').toContain('text/css');

    // Discovery files must return 200 with non-HTML content
    for (const file of ['/robots.txt', '/sitemap.xml', '/llms.txt']) {
      const res = await request.get(file);
      expect(res.status(), file).toBe(200);
      expect(res.headers()['content-type'] ?? '', file).not.toContain('text/html');
    }

    // Missing static assets must return a real 404 (not a soft 200 index.html)
    for (const missing of ['/no-such-chunk.js', '/missing-image.webp', '/missing-doc.xml']) {
      const res = await request.get(missing);
      expect(res.status(), missing).toBe(404);
    }

    // Non-prerendered SPA route must fall back to index.html (200 text/html)
    const spaRes = await request.get('/auth/login');
    expect(spaRes.status()).toBe(200);
    expect(spaRes.headers()['content-type'] ?? '').toContain('text/html');
  });

  test('SPA bootstrap from prerendered route and private login behind nginx', async ({ page }) => {
    serve('new');
    const leaks = await blockExternal(page);
    const errors = collectLocalErrors(page);

    // Load prerendered home, wait for hydration/loader to hide, navigate via SPA to /nosotros
    await page.goto('/');
    await expect(page.locator('.page-loader--hidden')).toHaveCount(1);
    await expect(page.locator('body')).toContainText(WEB_ABOUT_US_TEXT);

    await page.locator('header a[href="/nosotros"]').first().click();
    await expect(page).toHaveURL(/\/nosotros$/);
    await expect(page.locator('body')).toContainText('Premio Escuela Verde de prueba');

    // Direct load of a non-prerendered route (/auth/login) and real QA login to PECA
    await page.goto('/auth/login');
    await page.locator('#input-email').fill(COORDINATOR.email);
    await page.locator('#input-password').fill(COORDINATOR.password);
    await page.getByRole('button', { name: /iniciar sesión/i }).click();
    await expect(page).toHaveURL(/\/peca(\/|$)/, { timeout: 30_000 });
    await expect(page.locator('nb-layout')).toBeVisible();

    expect(leaks).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('cache transition Angular 11 -> Angular 21 and rollback 21 -> 11 on the same origin', async ({ page }) => {
    const oldMain = entryScript('old', /src="(main-es2015\.[a-f0-9]+\.js)"/);
    const newMain = entryScript('new', /src="(main-[A-Z0-9]+\.js)"/);

    const leaks = await blockExternal(page);
    const localErrors = collectLocalErrors(page);
    const chunk404s: string[] = [];
    page.on('response', (res) => {
      if (res.status() === 404 && /\.(js|css)(\?|$)/.test(res.url())) {
        chunk404s.push(`${res.status()} ${res.url()}`);
      }
    });

    // 1. User visits the site while Angular 11 is deployed (browser caches Angular 11 assets)
    serve('old');
    const loadedOld = new Set<string>();
    page.on('response', (res) => {
      if (res.status() === 200 && res.url().endsWith(`/${oldMain}`)) loadedOld.add(oldMain);
      if (res.status() === 200 && res.url().endsWith(`/${newMain}`)) loadedOld.add(newMain);
    });
    await page.goto('/');
    await expect.poll(() => loadedOld.has(oldMain)).toBe(true);

    // 2. Deploy Angular 21 on the same nginx origin, reload prerendered route and non-prerendered SPA route
    serve('new');
    localErrors.length = 0;
    chunk404s.length = 0;

    await page.reload();
    await expect(page.locator('.page-loader--hidden')).toHaveCount(1);
    await expect(page.locator('body')).toContainText(WEB_ABOUT_US_TEXT);
    await expect.poll(() => loadedOld.has(newMain)).toBe(true);

    await page.goto('/auth/login');
    await expect(page.locator('#input-email')).toBeVisible();

    expect(chunk404s, 'no 404 chunks during 11 -> 21 transition').toEqual([]);
    expect(localErrors, 'no local console/page errors after 11 -> 21 transition').toEqual([]);

    // 3. Rollback to Angular 11 on the same origin: reload must serve the Angular 11 entry script cleanly
    serve('old');
    const rollbackScripts: string[] = [];
    page.on('response', (res) => {
      if (res.status() === 200 && res.url().endsWith(`/${oldMain}`)) {
        rollbackScripts.push(res.url());
      }
    });
    chunk404s.length = 0;

    await page.goto('/');
    await expect.poll(() => rollbackScripts.length).toBeGreaterThan(0);
    await page.goto('/auth/login');
    await expect(page.locator('#input-email')).toBeVisible();

    expect(chunk404s, 'no 404 chunks during 21 -> 11 rollback').toEqual([]);
    expect(leaks, 'no requests reached amblema.org').toEqual([]);
  });
});
