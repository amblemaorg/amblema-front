import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { capture, closeModal, openPrivate } from '../private';
import { reseedAndLogin } from './session';
import { expectStatuses, expectWrites, recordWrites } from './writes';

// Initial diagnostic of the first lapse ("Diagnóstico inicial"): real writes against amblema_qa through
// the UI. The seed leaves the students of the third section without diagnostics; the tests work on one of
// them (3er grado, Luis Pérez) and run in order: reading registered, math registered (multiplication and
// logic), reading edited and reading deleted. After each step the table row and the statistics chart are
// captured. The date the backend stamps (`utcnow()`) is masked in the screenshots. Out of scope: the
// environmental evaluators of the "Ambiente" tab (they send e-mail).

const GRADE = '3er grado';
const STUDENT = 'Luis';

/**
 * Open the initial diagnostic of the first lapse on a tab.
 *
 * :param page: Page under test.
 * :param tab: Tab to activate ("Lectura" or "Matemática").
 */
async function openDiagnostic(page: Page, tab: 'Lectura' | 'Matemática'): Promise<void> {
  await openPrivate(page, '/peca/lapso/1/diagnostico-inicial', page.getByText('Ambiente', { exact: true }));
  await page.getByText(tab, { exact: true }).click();
  await expect(page.getByText(`Diagnóstico de ${tab === 'Lectura' ? 'lectura' : 'matemática'}`, { exact: true })).toBeVisible();
}

/**
 * Row of the student under test in the active tab (names repeat in every section).
 *
 * :param page: Page under test.
 */
function studentRow(page: Page): Locator {
  return page.locator('nb-tab.content-active tr', { hasText: GRADE }).filter({ hasText: STUDENT });
}

/**
 * Wait for a toast with the text and then dismiss all toasts, so the screenshots never show one.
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
 * Full page screenshot of the active diagnostic tab with the pointer parked at the corner (a hovered
 * row is darker). The cells of the student under test that hold a date are masked: the backend stamps them with
 * `utcnow()`; the dates of the seeded rows are fixed.
 *
 * :param page: Page under test.
 * :param name: Reference file name.
 */
async function shotTable(page: Page, name: string): Promise<void> {
  await page.mouse.move(0, 0);
  const dates = studentRow(page).locator('td', { hasText: /^\s*\d{2}[-/]\d{2}[-/]\d{4}\s*$/ });
  await capture(page, name, { mask: [dates] });
}

/**
 * Screenshot of the statistics chart modal of the active tab; the modal is closed afterwards.
 *
 * :param page: Page under test.
 * :param name: Reference file name.
 */
async function shotChart(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Ver estadísticas' }).click();
  const modal = page.locator('.modal:visible');
  await expect(modal.locator('canvas').first()).toBeVisible();
  // Chart.js animates the bars in: wait for the animation to finish before the capture.
  await page.waitForTimeout(1_500);
  await page.mouse.move(0, 0);
  await capture(page, name, { fullPage: false });
  await closeModal(page);
}

/**
 * Open the edit modal of the student under test, fill the given fields and save.
 *
 * :param page: Page under test.
 * :param fields: Placeholder of each input and the value to type.
 */
async function saveResults(page: Page, fields: Record<string, string>): Promise<void> {
  await studentRow(page).locator('.icon-pencil').click();
  const modal = page.locator('.modal:visible');
  await expect(modal.getByPlaceholder('Nombre')).toHaveValue(STUDENT);
  for (const [placeholder, value] of Object.entries(fields)) {
    await modal.getByPlaceholder(placeholder).fill(value);
  }
  await modal.getByRole('button', { name: 'Guardar' }).click();
}

test.describe.serial('initial diagnostic: writes', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test('reading: register', async ({ page }) => {
    const log = recordWrites(page);
    await openDiagnostic(page, 'Lectura');
    await expect(studentRow(page)).not.toContainText('33');
    await saveResults(page, { Resultado: '33' });
    await expectToast(page, 'Suministrado con éxito');
    await expect(page.locator('.modal:visible')).toHaveCount(0);
    await expect(studentRow(page)).toContainText('33');
    await expectStatuses(log, [200]);
    expectWrites(log, 'reading-register');
    await shotTable(page, 'reading-register-table.png');
    await shotChart(page, 'reading-register-chart.png');
  });

  test('math: register multiplication and logic', async ({ page }) => {
    const log = recordWrites(page);
    await openDiagnostic(page, 'Matemática');
    // The form rejects results above the goal of the grade, and the seeded school year has a goal of 1.
    await saveResults(page, { 'Resultado de multiplicación': '1', 'Resultado de lógica matemática': '1' });
    await expectToast(page, 'Suministrado con éxito');
    await expect(page.locator('.modal:visible')).toHaveCount(0);
    // Result 1 over a goal of 1: index 100.00 for both (the multiplication and the logic index).
    await expect(studentRow(page)).toContainText('100.00');
    await expectStatuses(log, [200]);
    expectWrites(log, 'math-register');
    await shotTable(page, 'math-register-table.png');
    await shotChart(page, 'math-register-chart.png');
  });

  test('reading: edit', async ({ page }) => {
    const log = recordWrites(page);
    await openDiagnostic(page, 'Lectura');
    await studentRow(page).locator('.icon-pencil').click();
    await expect(page.locator('.modal:visible').getByPlaceholder('Resultado')).toHaveValue('33');
    await closeModal(page);
    await saveResults(page, { Resultado: '41' });
    await expectToast(page, 'Suministrado con éxito');
    await expect(page.locator('.modal:visible')).toHaveCount(0);
    await expect(studentRow(page)).toContainText('41');
    await expect(studentRow(page)).not.toContainText('33');
    await expectStatuses(log, [200]);
    expectWrites(log, 'reading-edit');
    await shotTable(page, 'reading-edit-table.png');
    await shotChart(page, 'reading-edit-chart.png');
  });

  test('reading: delete', async ({ page }) => {
    const log = recordWrites(page);
    await openDiagnostic(page, 'Lectura');
    await studentRow(page).locator('.icon-trash').click();
    await expect(page.locator('.modal:visible')).toContainText('¿Desea eliminar este ítem?');
    await page.locator('.modal:visible').getByRole('button', { name: 'Si' }).click();
    await expectToast(page, 'Eliminado exitosamente');
    await expect(page.locator('.modal:visible')).toHaveCount(0);
    await expect(studentRow(page)).not.toContainText('41');
    await expectStatuses(log, [200]);
    expectWrites(log, 'reading-delete');
    await shotTable(page, 'reading-delete-table.png');
    await shotChart(page, 'reading-delete-chart.png');
  });
});
