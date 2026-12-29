import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { openPrivate } from '../private';
import { reseedAndLogin } from './session';
import { expectStatuses, recordWrites } from './writes';

// Pins the exact HTML emitted by Quill 1 in `<quill-editor>` (`form-review`) and its live
// character counter before upgrading to Quill 2 (`ngx-quill@26+`) and Angular 21 (`ngx-quill@30`).

const FILLER =
  'Texto sintético de relleno para alcanzar el mínimo requerido de la reseña histórica del amblemario QA. ';

/**
 * Type text in a Quill editor with the real keyboard, toggling a format around a run.
 *
 * :param page: Page that shows the editor.
 * :param shortcut: Format shortcut (e.g. `ControlOrMeta+b`).
 * :param text: Text typed with the format on.
 */
async function typeFormatted(page: Page, shortcut: string, text: string): Promise<void> {
  await page.keyboard.press(shortcut);
  await page.keyboard.type(text);
  await page.keyboard.press(shortcut);
}

/**
 * Wait for a toast with the text and dismiss all toasts.
 *
 * :param page: Page under test.
 * :param text: Expected toast text.
 */
async function expectToast(page: Page, text: string): Promise<void> {
  const toasts = page.locator('#toast-container .ngx-toastr');
  await expect(toasts.filter({ hasText: text }).first()).toBeVisible({ timeout: 15_000 });
  await expect(async () => {
    await toasts.first().click({ timeout: 1_000 }).catch(() => undefined);
    await expect(toasts).toHaveCount(0, { timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

/**
 * Expand an accordion section of the yearbook page unless it is already open.
 *
 * :param page: Page under test.
 * :param title: Header text of the section.
 */
async function openSection(page: Page, title: string): Promise<Locator> {
  const header = page.locator('nb-accordion-item-header', { hasText: new RegExp(`^\\s*${title}\\s*$`) }).first();
  if ((await page.locator('nb-accordion-item:not(.collapsed) nb-accordion-item-header', { has: header }).count()) === 0) {
    await header.click();
  }
  const item = page.locator('nb-accordion-item:not(.collapsed)');
  await expect(item).toHaveCount(1);
  return item;
}

test.describe.serial('quill-editor: formatted HTML and character counter', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test('historical review: bold, italic, underline, empty line, lists and counter', async ({ page }) => {
    test.setTimeout(120_000);
    await openPrivate(page, '/peca/anuario-page', page.getByText('Nuestros docentes', { exact: true }));
    await expect(page.locator('body')).toContainText(/Estatus:\s*Aprobado/);

    const item = await openSection(page, 'Escuela');
    const form = item.locator('app-form-review').first();
    const editor = form.locator('quill-editor .ql-editor');
    await expect(editor).toBeVisible();

    await editor.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');

    // Formatted paragraph with inline styles and double space.
    await page.keyboard.type('Texto ');
    await typeFormatted(page, 'ControlOrMeta+b', 'negrita');
    await page.keyboard.type(' y ');
    await typeFormatted(page, 'ControlOrMeta+i', 'cursiva');
    await page.keyboard.type(' y ');
    await typeFormatted(page, 'ControlOrMeta+u', 'subrayado');
    await page.keyboard.type(' con  doble espacio.');

    // Empty line followed by second paragraph.
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Segundo parrafo tras linea vacia.');

    // Bullet list.
    await page.keyboard.press('Enter');
    await form.locator('button.ql-list[value="bullet"]').click();
    await page.keyboard.type('Viñeta uno');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Viñeta dos');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    // Ordered list.
    await form.locator('button.ql-list[value="ordered"]').click();
    await page.keyboard.type('Paso uno');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Paso dos');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    // Pad to >= 800 characters (historicalReview minLimit = 800, limit = 950).
    await page.keyboard.insertText(FILLER.repeat(7).trim());

    // Live character counter updates without tags and enables save (>= 800, <= 950).
    const counter = form.locator('p', { hasText: 'Cantidad de caracteres:' });
    await expect(counter).toHaveText(/Cantidad de caracteres:\s*8\d\d\/950\./);

    const log = recordWrites(page);
    const save = form.getByRole('button', { name: 'Guardar cambios' });
    await expect(save).toBeEnabled();
    await save.click();
    await expectToast(page, 'Solicitud enviada');
    await expectStatuses(log, [200]);

    const post = log.writes.find((entry) => entry.method === 'POST');
    expect(post?.body, 'yearbook POST recorded').toBeTruthy();
    const body = JSON.parse(post!.body!) as { historicalReview?: { content?: string } };
    const content = body.historicalReview?.content;
    expect(typeof content).toBe('string');
    expect(JSON.stringify({ content }, null, 2) + '\n').toMatchSnapshot('quill-formatted.json');
  });
});
