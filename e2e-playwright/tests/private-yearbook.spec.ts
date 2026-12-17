import { Page } from '@playwright/test';
import {
  YEARBOOK_ACTIVITY_DESCRIPTIONS,
  YEARBOOK_COORDINATOR_CONTENT,
  YEARBOOK_HISTORICAL_REVIEW,
  YEARBOOK_LOGIC_ANALYSIS,
  YEARBOOK_MATH_ANALYSIS,
  YEARBOOK_READING_ANALYSIS,
  YEARBOOK_SCHOOL_CONTENT,
  YEARBOOK_SPONSOR_CONTENT,
} from './data';
import { expect, test, waitForStableCanvases } from './fixtures';
import { capture, openPrivate } from './private';

// Yearbook ("AmbLeMario") of the PECA: every section of the accordion open and the print
// preview. Read-only: the "Añadir al PDF" / "Galería ampliada" switches PATCH the print options
// and "Guardar cambios" saves a text, so none of them is touched; "Versión Impresa" opens the
// print dialog and is not clicked either.

/**
 * Open the yearbook page and wait for the accordion to be built.
 *
 * :param page: Page under test.
 */
async function openYearbook(page: Page): Promise<void> {
  await openPrivate(page, '/peca/anuario-page', page.getByText('Nuestros docentes', { exact: true }));
  await expect(page.getByText('Estatus:')).toBeVisible();
}

/**
 * Expand an accordion section (the accordion keeps one section open at a time).
 *
 * :param page: Page under test.
 * :param title: Header text of the section.
 */
async function openSection(page: Page, title: string): Promise<void> {
  await page.locator('nb-accordion-item-header', { hasText: new RegExp(`^\\s*${title}\\s*$`) }).first().click();
  await expect(page.locator('nb-accordion-item:not(.collapsed)')).toHaveCount(1);
}

/**
 * The expanded accordion section.
 *
 * :param page: Page under test.
 */
function openItem(page: Page) {
  return page.locator('nb-accordion-item:not(.collapsed)');
}

/**
 * Full-page capture of the yearbook with one section open. (An element capture scrolls the
 * element into view, which changes the responsive layout between the two shots Playwright
 * compares, so the page is captured from the top.)
 *
 * :param page: Page under test.
 * :param name: Reference file name.
 */
async function captureYearbook(page: Page, name: string): Promise<void> {
  await capture(page, name);
}

test.describe('private area: yearbook', () => {
  test('accordion closed', async ({ page }) => {
    await openYearbook(page);
    await expect(page.getByText('Aprobado')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Vista previa' })).toBeVisible();
    await capture(page, 'yearbook-closed.png');
  });

  test('school: historical review', async ({ page }) => {
    await openYearbook(page);
    await openSection(page, 'Escuela');
    await expect(openItem(page)).toContainText(YEARBOOK_HISTORICAL_REVIEW);
    await expect(openItem(page).locator('img').first()).toBeVisible();
    await captureYearbook(page, 'yearbook-school.png');
  });

  test('sponsor', async ({ page }) => {
    await openYearbook(page);
    await openSection(page, 'Padrino');
    await expect(openItem(page)).toContainText(YEARBOOK_SPONSOR_CONTENT);
    await expect(openItem(page).locator('img').first()).toBeVisible();
    await captureYearbook(page, 'yearbook-sponsor.png');
  });

  test('coordinator', async ({ page }) => {
    await openYearbook(page);
    await openSection(page, 'Coordinador');
    await expect(openItem(page)).toContainText(YEARBOOK_COORDINATOR_CONTENT);
    await expect(openItem(page).locator('img').first()).toBeVisible();
    await captureYearbook(page, 'yearbook-coordinator.png');
  });

  test('teachers: school, group photo and sections', async ({ page }) => {
    await openYearbook(page);
    await openSection(page, 'Nuestros docentes');
    const item = openItem(page);
    await expect(item).toContainText(YEARBOOK_SCHOOL_CONTENT);
    await expect(item).toContainText('Foto grupal');
    for (const section of ['1er Grado, sección A', '2do Grado, sección A', '3er Grado, sección A']) {
      await expect(item).toContainText(section);
    }
    await expect(item.locator('tr', { hasText: 'Valentina Rivas' })).toHaveCount(3);
    await captureYearbook(page, 'yearbook-teachers.png');
  });

  test('lapse 1: diagnostics and activities', async ({ page }) => {
    await openYearbook(page);
    await openSection(page, 'Lapso 1');
    const body = openItem(page);
    for (const text of [YEARBOOK_READING_ANALYSIS, YEARBOOK_MATH_ANALYSIS, YEARBOOK_LOGIC_ANALYSIS]) {
      await expect(body).toContainText(text);
    }
    for (const description of Object.values(YEARBOOK_ACTIVITY_DESCRIPTIONS)) {
      await expect(body).toContainText(description);
    }
    await expect(body.locator('canvas').first()).toBeVisible();
    await waitForStableCanvases(page, 21);
    await captureYearbook(page, 'yearbook-lapse1.png');
  });

  for (const lapse of ['Lapso 2', 'Lapso 3']) {
    test(`${lapse.toLowerCase()}`, async ({ page }) => {
      await openYearbook(page);
      await openSection(page, lapse);
      await captureYearbook(page, `yearbook-lapse${lapse.slice(-1)}.png`);
    });
  }
});

test.describe('private area: yearbook preview', () => {
  /**
   * Open the yearbook, click "Vista previa" and wait for the preview. The data travels in
   * memory (PdfYearbookService.pdfData), so the route is never opened by URL.
   *
   * :param page: Page under test.
   */
  async function openPreview(page: Page): Promise<void> {
    await openYearbook(page);
    await expect(page.getByRole('button', { name: 'Vista previa' })).toBeEnabled();
    await page.getByRole('button', { name: 'Vista previa' }).click();
    await expect(page).toHaveURL(/\/pdf-template\/yearbook$/);
    await expect(page.getByRole('button', { name: /Descargar PDF/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Versión Impresa/i })).toBeVisible();
    await expect(page.locator('body')).toContainText(YEARBOOK_HISTORICAL_REVIEW);
  }

  test('preview', async ({ page }) => {
    await openPreview(page);
    await capture(page, 'yearbook-preview.png');
  });

  test('preview in grey scale', async ({ page }) => {
    await openPreview(page);
    await page.getByText(/escala de grises/i).first().click();
    await capture(page, 'yearbook-preview-grayscale.png');
  });
});
