import path from 'node:path';
import { Locator, Page } from '@playwright/test';
import { YEARBOOK_ACTIVITY_DESCRIPTIONS, YEARBOOK_HISTORICAL_REVIEW } from '../data';
import { expect, test } from '../fixtures';
import { capturePdf, normalizePdfText, pdfStructure, stubGoogleFonts } from '../pdf';
import { capture, openPrivate } from '../private';
import { approveYearbook, loginAsCoordinator, reseedAndLogin } from './session';
import { expectStatuses, expectWrites, recordWrites } from './writes';

// Yearbook ("AmbLeMario") of the coordinator, end to end up to the PDF: edit the approved yearbook of
// the seed (historical review, one school section and two lapse 1 activities: the standard
// "Olimpíada Recreativas de Matemática" and the custom "Huerto escolar"), save every form, turn the
// print options of one activity on, approve the request with the seed (never through the backoffice:
// `approveYearbook`), reload, open the preview and download the PDF.
//
// Every "Guardar cambios" button saves its own form and posts the whole yearbook
// (`POST pecaprojects/yearbook/<id>?userId=<id>`), so the flow sends four POSTs, one per form. The
// "Añadir al PDF" and "Galería ampliada" switches PATCH `pecaprojects/<id>/printoptions`. The oracle
// pins the real requests as the front sends them; image payloads are normalized to `<image>`.
//
// The yearbook PDF is rasterised (html2canvas + jsPDF), so it has no text layer. The new descriptions
// are asserted in the text of the `/pdf-template/yearbook` preview page, the source the PDF is drawn
// from, and the downloaded file is pinned by its structure (page count and sizes) in
// `yearbook-updated.json`. "[object Object]" appears in the diagnostic pages of the preview (a
// pre-existing front bug): it stays in the baseline.
//
// The yearbook forms require long descriptions (800 characters for the historical review, 1000 for an
// activity), so the new texts are padded to that length with a synthetic filler.

const FILES = path.join(__dirname, 'files');

/** Synthetic filler sentence used to reach the minimum length of a description. */
const FILLER = 'Texto sintético de relleno que solo sirve para las pruebas del amblemario. ';

/**
 * Build a synthetic description that starts with a fixed sentence and is padded to a length.
 *
 * :param lead: First sentence; the specs look for it in the pages.
 * :param length: Total number of characters of the text.
 */
function description(lead: string, length: number): string {
  return (lead + ' ' + FILLER.repeat(Math.ceil(length / FILLER.length))).slice(0, length).trim();
}

const NEW = {
  historical: {
    lead: 'Reseña histórica nueva del amblemario QA.',
    text: description('Reseña histórica nueva del amblemario QA.', 850),
    file: 'yearbook-historical.png',
  },
  section: { file: 'yearbook-section.png' },
  standard: {
    title: 'Olimpíada Recreativas de Matemática',
    lead: 'Descripción nueva de la olimpíada de matemática del amblemario QA.',
    text: description('Descripción nueva de la olimpíada de matemática del amblemario QA.', 1050),
    file: 'yearbook-activity-standard.png',
  },
  custom: {
    title: 'Huerto escolar',
    lead: 'Descripción nueva del huerto escolar del amblemario QA.',
    text: description('Descripción nueva del huerto escolar del amblemario QA.', 1050),
    file: 'yearbook-activity-garden.png',
  },
};

/**
 * Open the yearbook page and wait for the accordion to be built.
 *
 * :param page: Page under test.
 * :param fixedClock: Freeze the clock (default); the PDF generator needs the real one.
 */
async function openYearbook(page: Page, fixedClock = true): Promise<void> {
  await openPrivate(page, '/peca/anuario-page', page.getByText('Nuestros docentes', { exact: true }), fixedClock);
  await expect(page.getByText('Estatus:')).toBeVisible();
}

/**
 * Open the yearbook, click "Vista previa" and wait for the preview. The data travels in memory
 * (PdfYearbookService.pdfData), so the route is never opened by URL.
 *
 * :param page: Page under test.
 * :param fixedClock: Freeze the clock (default); the PDF generator needs the real one.
 */
async function openPreview(page: Page, fixedClock = true): Promise<void> {
  await openYearbook(page, fixedClock);
  await expect(page.getByRole('button', { name: 'Vista previa' })).toBeEnabled();
  await page.getByRole('button', { name: 'Vista previa' }).click();
  await expect(page).toHaveURL(/\/pdf-template\/yearbook$/);
  await expect(page.getByRole('button', { name: /Descargar PDF/ })).toBeVisible();
  // The preview draws its pages progressively: the text of the new content can take a while.
  await expect(page.locator('body')).toContainText(NEW.historical.lead, { timeout: 60_000 });
  await expect(page.locator('body')).not.toContainText(YEARBOOK_HISTORICAL_REVIEW);
}

/**
 * Expand an accordion section (one open at a time) unless it is already open.
 *
 * :param page: Page under test.
 * :param title: Header text of the section.
 * :return: The expanded section.
 */
async function openSection(page: Page, title: string): Promise<Locator> {
  const header = page.locator('nb-accordion-item-header', { hasText: new RegExp(`^\\s*${title}\\s*$`) }).first();
  if ((await page.locator('nb-accordion-item:not(.collapsed) nb-accordion-item-header', { has: header }).count()) === 0) {
    await header.click();
  }
  const item = page.locator('nb-accordion-item:not(.collapsed)');
  await expect(item).toHaveCount(1);
  await expect(item.locator('nb-accordion-item-header')).toContainText(title);
  return item;
}

/**
 * Form block of an activity of the open lapse section.
 *
 * :param item: Expanded section.
 * :param title: Activity name as the yearbook shows it.
 */
function activityForm(item: Locator, title: string): Locator {
  return item.locator('app-form-review', { hasText: `Cargar de imágenes de ${title}` });
}

/**
 * Wait for the text of the status line of the page.
 *
 * :param page: Page under test.
 * :param status: Status label.
 */
async function expectStatus(page: Page, status: string): Promise<void> {
  await expect(page.locator('body')).toContainText(new RegExp(`Estatus:\\s*${status}`));
}

/**
 * Wait for a toast with the text and then dismiss all toasts, so a screenshot never shows one.
 *
 * :param page: Page under test.
 * :param text: Toast message.
 */
async function expectToast(page: Page, text: string): Promise<void> {
  const toasts = page.locator('#toast-container .ngx-toastr');
  await expect(toasts.filter({ hasText: text }).first()).toBeVisible({ timeout: 15_000 });
  // A toast may leave on its own while it is being clicked: ignore a failed click and re-check.
  await expect(async () => {
    await toasts.first().click({ timeout: 1_000 }).catch(() => undefined);
    await expect(toasts).toHaveCount(0, { timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

/**
 * Attach an image to a form, fill its description (if it has one), click "Guardar cambios" and wait
 * until the save is over: the toast shows and the page has rebuilt its accordion (collapsed), which
 * discards whatever was open or typed meanwhile. The caller checks the POST (`expectStatuses`).
 *
 * :param page: Page under test.
 * :param form: Form block.
 * :param file: Image of `tests/mutating/files`.
 * :param text: New description, if the form has one.
 */
async function fillAndSave(page: Page, form: Locator, file: string, text?: string): Promise<void> {
  await form.locator('input[type=file]').setInputFiles(path.join(FILES, file));
  if (text !== undefined) {
    await form.locator('.ql-editor').fill(text);
  }
  const save = form.getByRole('button', { name: 'Guardar cambios' });
  await expect(save).toBeEnabled();
  await save.click();
  await expectToast(page, 'Solicitud enviada');
  await expect(page.locator('nb-accordion-item:not(.collapsed)')).toHaveCount(0);
}

test.describe.serial('yearbook: edit, approve, preview and PDF', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test('edit and save the yearbook', async ({ page }) => {
    // Four saves, each followed by a rebuild of the page, and four print option changes.
    test.setTimeout(240_000);
    const log = recordWrites(page);
    await openYearbook(page);
    await expectStatus(page, 'Aprobado');

    // Historical review.
    let item = await openSection(page, 'Escuela');
    await fillAndSave(page, item.locator('app-form-review').first(), NEW.historical.file, NEW.historical.text);
    await expectStatuses(log, [200]);
    await expectStatus(page, 'Pendiente');

    // One school section: image only.
    item = await openSection(page, 'Nuestros docentes');
    const sectionForm = item.locator('app-form-review').filter({ has: page.locator('input[name="grade1-sectionA-image"]') });
    await fillAndSave(page, sectionForm, NEW.section.file);
    await expectStatuses(log, [200, 200]);

    // Two activities of lapse 1.
    item = await openSection(page, 'Lapso 1');
    await fillAndSave(page, activityForm(item, NEW.standard.title), NEW.standard.file, NEW.standard.text);
    await expectStatuses(log, [200, 200, 200]);
    item = await openSection(page, 'Lapso 1');
    await fillAndSave(page, activityForm(item, NEW.custom.title), NEW.custom.file, NEW.custom.text);
    await expectStatuses(log, [200, 200, 200, 200]);

    // Print options of the custom activity: both switches are on in the seed. Turn each off and on
    // again, so the PATCHes are sent and the activity ends with "Añadir al PDF" and "Galería ampliada" on.
    item = await openSection(page, 'Lapso 1');
    const options = activityForm(item, NEW.custom.title).locator('xpath=following-sibling::*[1]');
    let patches = 4;
    for (const name of ['expandGallery', 'print']) {
      const option = options.locator(`input[name=${name}]`);
      await expect(option).toBeChecked();
      await option.uncheck();
      await expectStatuses(log, [...Array(patches).fill(200), 200]);
      await option.check();
      await expectStatuses(log, [...Array(patches).fill(200), 200, 200]);
      patches += 2;
    }
    expectWrites(log, 'yearbook-save');
    await expect(options.locator('input[name=expandGallery]')).toBeChecked();
    await expect(options.locator('input[name=print]')).toBeChecked();

    // The page now shows the request as pending approval.
    await expectStatus(page, 'Pendiente');
    await openSection(page, 'Escuela');
    await capture(page, 'yearbook-pending.png');
  });

  test('approve the request with the seed', async ({ browser }) => {
    // `seed_qa.py --approve-yearbook`, never the backoffice. The app caches the PECA content in
    // localStorage: log in again so the next tests start from what the backend now holds.
    approveYearbook();
    await loginAsCoordinator(browser);
  });

  test('approved page shows the new texts and photos', async ({ page }) => {
    await openYearbook(page);
    await expectStatus(page, 'Aprobado');
    let item = await openSection(page, 'Escuela');
    await expect(item).toContainText(NEW.historical.lead);
    await expect(item).not.toContainText(YEARBOOK_HISTORICAL_REVIEW);
    await expect(item.locator('img').first()).toBeVisible();
    await capture(page, 'yearbook-approved-school.png');

    item = await openSection(page, 'Lapso 1');
    await expect(item).toContainText(NEW.standard.lead);
    await expect(item).toContainText(NEW.custom.lead);
    await expect(item).not.toContainText(YEARBOOK_ACTIVITY_DESCRIPTIONS['Huerto escolar']);
    // The upload adds to the images of the seed (two in the standard activity, one in the custom one).
    await expect(activityForm(item, NEW.standard.title).locator('tbody img')).toHaveCount(3);
    await expect(activityForm(item, NEW.custom.title).locator('tbody img')).toHaveCount(2);
    await capture(page, 'yearbook-approved-lapse1.png');
  });

  test('preview shows the new content', async ({ page }) => {
    await openPreview(page);
    for (const lead of [NEW.historical.lead, NEW.standard.lead, NEW.custom.lead]) {
      await expect(page.locator('body')).toContainText(lead);
    }
    await capture(page, 'yearbook-preview-updated.png');
  });

  test('download the PDF', async ({ page }) => {
    // html2canvas draws every page of the preview: generating the file takes a minute or more.
    test.setTimeout(420_000);
    await stubGoogleFonts(page);
    // The PDF generator never finishes with a frozen clock (see openPrivate).
    await openPreview(page, false);
    const previewPages = normalizePdfText(
      await page
        .locator('.yearbook-pdf .page:not(.print-only-page)')
        .evaluateAll((pages) => pages.map((element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim())),
    );
    const previewText = previewPages.join('\n');
    for (const lead of [NEW.historical.lead, NEW.standard.lead, NEW.custom.lead]) {
      expect(previewText).toContain(lead);
    }
    // Rasterised pages: no text layer, so the PDF is pinned by structure (see the header comment).
    const pdf = await capturePdf(page, () => page.getByRole('button', { name: /Descargar PDF/ }).click());
    expect(pdf.buffer.subarray(0, 5).toString()).toBe('%PDF-');
    const structure = await pdfStructure(pdf.buffer);
    expect(structure.pageCount).toBe(previewPages.length);
    expect(JSON.stringify({ pdf: structure, previewPages }, null, 2)).toMatchSnapshot('yearbook-updated.json');
  });
});
