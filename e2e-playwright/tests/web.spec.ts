import path from 'node:path';
import { Locator, Page } from '@playwright/test';
import { API_URL } from '../playwright.config';
import { WEB_ABOUT_US_TEXT, WEB_POST_TITLES, WEB_QUILL2_POST_TITLE } from './data';
import { expect, settle, test } from './fixtures';

// Public pages: no session, fixed clock, read-only navigation (no form is submitted).
test.use({ storageState: { cookies: [], origins: [] } });

const MOBILE = { width: 390, height: 844 };
const STYLE_PATH = path.join(__dirname, 'web-screenshots.css');

/**
 * Carousels that advance on their own (cover slides every 5 s, testimonial cards of the
 * sponsors and coordinators pages) and cannot be stopped from outside: the page decides the
 * slide shown at capture time, so they are masked. Every other carousel has autoplay off.
 *
 * :param page: Page under test.
 */
function autoplayCarousels(page: Page): Locator[] {
  return [page.locator('web-cover owl-carousel-o'), page.locator('.testimonials-carousel')];
}

/**
 * Open a public route and wait until it is fully rendered: page loader hidden, lazy images
 * loaded (the page is scrolled to the bottom and back) and layout settled.
 *
 * :param page: Page under test.
 * :param url: Route to open.
 */
async function openPage(page: Page, url: string): Promise<void> {
  await page.clock.install({ time: new Date('2026-12-01T10:00:00-04:00') });
  await page.goto(url);
  // Under the esbuild application builder (<script type="module">), goto() can resolve before
  // WebComponent renders .page-loader; wait for the loader to be present and hidden (or 404).
  await expect(page.locator('.page-loader--hidden, app-error404')).toHaveCount(1);
  await expect(page.locator('.page-loader--visible')).toHaveCount(0);
  await loadLazyImages(page);
  await settle(page);
}

/**
 * Scroll through the page so `loading="lazy"` images are fetched, wait for the rendered ones (images hidden by the layout never load) and go back
 * to the top.
 *
 * :param page: Page under test.
 */
async function loadLazyImages(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const step = Math.max(window.innerHeight / 2, 300);
    for (let y = 0; y < document.scrollingElement!.scrollHeight + step; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    window.scrollTo(0, 0);
  });
  await expect
    .poll(() => page.evaluate(() => [...document.images].filter((img) => !img.complete && img.getClientRects().length > 0).map((img) => img.currentSrc || img.src)))
    .toEqual([]);
}

/**
 * Full-page screenshot of a settled page with the standard style (maps hidden).
 *
 * :param page: Page under test.
 * :param name: Reference file name.
 */
async function capture(page: Page, name: string): Promise<void> {
  await settle(page);
  await expect(page).toHaveScreenshot(name, {
    fullPage: true,
    stylePath: STYLE_PATH,
    mask: autoplayCarousels(page),
  });
}

/**
 * Id of the Quill 2 post of the seed, looked up by title (it changes on every seed run).
 *
 * :param request: Playwright API request context.
 */
async function quill2PostId(request: Page['request']): Promise<string> {
  const response = await request.get(`${API_URL}/webcontent/posts`);
  expect(response.ok()).toBe(true);
  const { records } = (await response.json()) as { records: { id: string; title: string }[] };
  const post = records.find((record) => record.title === WEB_QUILL2_POST_TITLE);
  expect(post, `post "${WEB_QUILL2_POST_TITLE}" in the seed`).toBeDefined();
  return post!.id;
}

/**
 * Home counters as the backend computes them (`refresh_home_statistics` on seed). Read from the
 * same endpoint `home.component.ts` uses, so the assertion follows the seed instead of hardcoding
 * numbers that change whenever the actors or projects change.
 *
 * :param request: Playwright API request context.
 */
async function homeStatistics(request: Page['request']): Promise<Record<string, number>> {
  const response = await request.get(`${API_URL}/webcontent?page=homePage`);
  expect(response.ok()).toBe(true);
  const { homePage } = (await response.json()) as {
    homePage: Record<'nSchools' | 'nTeachers' | 'nStudents' | 'nSponsors' | 'nCoordinators', number>;
  };
  return {
    'statistic-schools': homePage.nSchools,
    'statistic-teachers': homePage.nTeachers,
    'statistic-children': homePage.nStudents,
    'statistic-sponsors': homePage.nSponsors,
    'statistic-coordinators': homePage.nCoordinators,
  };
}

/**
 * Slug of the school with a PECA ("U.E. Los Samanes") from `GET /schoolspage`.
 *
 * :param request: Playwright API request context.
 */
async function schoolSlug(request: Page['request']): Promise<string> {
  const response = await request.get(`${API_URL}/schoolspage`);
  expect(response.ok()).toBe(true);
  const { records } = (await response.json()) as { records: { name: string; slug: string }[] };
  const school = records.find((record) => record.name === 'U.E. Los Samanes');
  expect(school, 'school "U.E. Los Samanes" in the seed').toBeDefined();
  return school!.slug;
}

test.describe('web desktop', () => {
  test('home', async ({ page }) => {
    await openPage(page, '/');
    await expect(page.locator('body')).toContainText(WEB_ABOUT_US_TEXT);
    await capture(page, 'home-desktop.png');
  });

  // The counters are animated by `counto` from 0 to the value of the statistics endpoint. Assert
  // each final value against that endpoint (auto-retry waits for the animation) so a library swap
  // that broke the count-up, or a seed that lost the statistics, both fail here.
  test('home indicators', async ({ page, request }) => {
    const expected = await homeStatistics(request);
    await openPage(page, '/');
    for (const [cssClass, total] of Object.entries(expected)) {
      const count = page.locator(`.statistic.${cssClass} .statistic-count`);
      await expect(count, `${cssClass} counter`).toHaveText(String(total));
    }
  });

  // The only unmasked capture of an autoplay carousel (cover of the home, 5 s per slide): every
  // other shot masks it, so a library swap (ngx-owl-carousel-o 5 -> 6+) that broke the slides but
  // kept the box would pass. Here the clock is installed and paused before the page loads and only
  // advanced by hand, in steps, for less than the 5 s autoplay timeout, so the first slide is shown
  // whatever the machine speed. `settle` is not used: it needs `requestAnimationFrame`, which the
  // paused clock holds back.
  test('home cover carousel, first slide, unmasked', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-01T10:00:00-04:00') });
    await page.clock.pauseAt(new Date('2026-12-01T10:00:01-04:00'));
    await page.goto('/');
    const cover = page.locator('web-cover');
    const slide = cover.locator('.owl-item.active').first();
    let advanced = 0;
    await expect
      .poll(
        async () => {
          if (advanced < 3_000) {
            await page.clock.runFor(100);
            advanced += 100;
          }
          return slide.locator('img').first().evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
        },
        { message: 'first cover slide rendered with a loaded image', timeout: 30_000, intervals: [100] },
      )
      .toBe(true);
    // The title and description of the first slide are rendered text, not part of the image.
    await expect(slide.locator('.web-cover__content-title').first()).not.toBeEmpty();
    await expect(page.locator('.page-loader--visible')).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    await expect(cover).toHaveScreenshot('home-cover-first-slide.png', { stylePath: STYLE_PATH });
  });

  test('about', async ({ page }) => {
    await openPage(page, '/nosotros');
    await expect(page.locator('body')).toContainText(WEB_ABOUT_US_TEXT);
    await expect(page.locator('body')).toContainText('Premio Escuela Verde de prueba');
    await capture(page, 'about.png');
  });

  test('about carousel navigation', async ({ page }) => {
    await openPage(page, '/nosotros');
    const carousel = page.locator('web-aula-activa .aula-activa-carousel');
    await expect(carousel.locator('.owl-item.active').first()).toContainText('Aula Activa uno');
    await carousel.locator('.owl-next').click();
    await expect(carousel.locator('.owl-item.active').first()).toContainText('Aula Activa dos');
    await settle(page);
    await expect(carousel).toHaveScreenshot('about-carousel-next.png', { stylePath: STYLE_PATH });
  });

  test('sponsors', async ({ page }) => {
    await openPage(page, '/padrinos');
    await expect(page.locator('body')).toContainText('El padrino AmbLeMa, es un grupo empresarial');
    await expect(page.locator('body')).toContainText('Primer paso de prueba');
    await capture(page, 'sponsors.png');
  });

  test('coordinators', async ({ page }) => {
    await openPage(page, '/coordinadores');
    await expect(page.locator('body')).toContainText('El coordinador AmbLeMa es la persona encargada');
    await expect(page.locator('body')).toContainText('Primer paso de prueba');
    await capture(page, 'coordinators.png');
  });

  test('schools', async ({ page }) => {
    await openPage(page, '/escuelas');
    await expect(page.locator('.school-list')).toContainText('U.E. Los Samanes');
    await capture(page, 'schools.png');
  });

  test('school detail', async ({ page, request }) => {
    await openPage(page, `/escuelas/${await schoolSlug(request)}`);
    await expect(page.locator('.school-name').first()).toHaveText('U.E. Los Samanes');
    await expect(page.locator('.school-enrollment')).toContainText(/Matrícula estudiantil:\s*[1-9]\d*/);
    await capture(page, 'school-detail.png');
  });

  test('school detail carousel navigation', async ({ page, request }) => {
    // ngx-owl-carousel-o 21 omits .owl-prev/.owl-next from the DOM when slides.length <= items.
    // The QA seed has 3 special activities (3 <= 3 at >=768px); use landscape <768px (items: 1) so
    // navigation arrows are active and exercised.
    await page.setViewportSize({ width: 700, height: 500 });
    await openPage(page, `/escuelas/${await schoolSlug(request)}`);
    const acceptButton = page.getByRole('button', { name: 'Aceptar' });
    if (await acceptButton.isVisible()) {
      await acceptButton.click();
    }
    const carousel = page.locator('owl-carousel-o.activities-index-carousel');
    const firstActiveBefore = await carousel.locator('.owl-item.active').first().innerText();
    await carousel.locator('.owl-next').click();
    await expect
      .poll(() => carousel.locator('.owl-item.active').first().innerText())
      .not.toBe(firstActiveBefore);
    await settle(page);
    await expect(carousel).toHaveScreenshot('school-detail-carousel-next.png', { stylePath: STYLE_PATH });
  });

  test('blog', async ({ page }) => {
    await openPage(page, '/blog');
    for (const title of WEB_POST_TITLES) {
      await expect(page.locator('body')).toContainText(title);
    }
    await capture(page, 'blog.png');
  });

  test('post quill2', async ({ page, request }) => {
    await openPage(page, `/blog/post/${await quill2PostId(request)}`);
    await expect(page.locator('body')).toContainText(WEB_QUILL2_POST_TITLE);
    await expect(page.locator('ol')).toHaveCount(2);
    await expect(page.locator('ol').filter({ hasText: 'Primera estación de juegos' })).toBeVisible();
    await expect(page.locator('ol').filter({ hasText: 'Inscripción de los grupos' })).toBeVisible();
    await capture(page, 'post-quill2-desktop.png');
  });

  test('not found', async ({ page }) => {
    await openPage(page, '/no-existe');
    await expect(page.getByRole('heading', { name: '¡Página no encontrada!' })).toBeVisible();
    await capture(page, 'not-found.png');
  });

  const forms = [
    { name: 'sponsor', button: 'Padrino', wizard: '.sponsor-form-wizard' },
    { name: 'coordinator', button: 'Coordinador', wizard: '.coordinator-form-wizard' },
    { name: 'school', button: 'AmbLeMa', wizard: '.school-form-wizard' },
  ];
  for (const { name, button, wizard } of forms) {
    // One test per form: each one opens the page and settles twice, which is slow on ng serve.
    test(`request form ${name}`, async ({ page }) => {
      await openPage(page, '/');
      // The form is drawn over the page: a mask would paint over it, so the autoplay carousels
      // behind the offcanvas are hidden instead (layout kept).
      await page.addStyleTag({ content: 'web-cover owl-carousel-o, .testimonials-carousel { visibility: hidden !important; }' });
      await page.locator('footer .footer-btn').filter({ has: page.locator('strong', { hasText: button }) }).click();
      await expect(page.locator('.offcanvas.opened')).toBeVisible();
      await expect(page.locator(`.offcanvas.opened ${wizard} input:visible`).first()).toBeVisible();
      await settle(page);
      await expect(page.locator('.offcanvas.opened')).toHaveScreenshot(`request-form-${name}.png`, {
        stylePath: STYLE_PATH,
      });
    });
  }
});

test.describe('web mobile', () => {
  test.use({ viewport: MOBILE });

  test('home', async ({ page }) => {
    await openPage(page, '/');
    await expect(page.locator('body')).toContainText(WEB_ABOUT_US_TEXT);
    await capture(page, 'home-mobile.png');
  });

  test('post quill2', async ({ page, request }) => {
    await openPage(page, `/blog/post/${await quill2PostId(request)}`);
    await expect(page.locator('body')).toContainText(WEB_QUILL2_POST_TITLE);
    await expect(page.locator('ol').filter({ hasText: 'Primera estación de juegos' })).toBeVisible();
    await expect(page.locator('ol').filter({ hasText: 'Inscripción de los grupos' })).toBeVisible();
    await capture(page, 'post-quill2-mobile.png');
  });

  test('menu', async ({ page }) => {
    await openPage(page, '/');
    await page.locator('button.menu-toggle').click();
    const menu = page.locator('#mobile-menu.open');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Sistema PECA' })).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot('menu-mobile.png', { stylePath: STYLE_PATH });
  });
});
