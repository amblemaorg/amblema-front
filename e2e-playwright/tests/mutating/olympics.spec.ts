import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { capture, openPrivate } from '../private';
import { loginAsCoordinator, reseedAndLogin } from './session';
import { expectStatuses, expectWrites, recordWrites } from './writes';

// Math (lapse 1) and reading (lapse 2) olympics of the coordinator: real writes against amblema_qa
// through the UI. The seed enrolls three students of the first grade; each flow enrolls the whole
// third grade (the page only offers the batch modal), edits one of the new students and removes
// him. The front sends different requests to remove a student: PATCH in math and
// `DELETE ...?type=reading` in reading; the oracle pins what the front sends, as it is. The math
// PATCH goes to `/pecaprojects/olympics/<peca>/1`, a route that only allows GET and POST, so the backend
// answers 405 (the PUT and DELETE route is the one with a studentId, which the front does not use for math): the front shows an error
// toast, yet the table drops the row locally. That broken state is the baseline and is pinned as it is. In math, enrolling
// also sends a second POST without student (the front registers an empty one after the batch); it is
// pinned too.
//
// The pages build their tables from the PECA state the app keeps in localStorage after the login and do
// not refetch it. After the batch enrollment of the math page that state also holds an empty student
// (the second POST), the page stops rendering its changes and reloading it leaves it blank. So each
// test ends by logging in again (`loginAsCoordinator`): the next one starts from the state the backend
// holds, with the students the previous steps enrolled or changed.

const STUDENT = { name: 'Luis Pérez', grade: '3er grado' };

const OLYMPICS = [
  { kind: 'math', url: '/peca/lapso/1/olimpiadas-matematicas', title: 'Olimpíada de Matemática', removeMethod: 'PATCH', enrollStatuses: [201, 200], removeStatus: 405, removeToast: 'Ha ocurrido un error', total: 8 },
  { kind: 'reading', url: '/peca/lapso/2/olimpiadas-lectura', title: 'Olimpíada de Lengua', removeMethod: 'DELETE', enrollStatuses: [201], removeStatus: 200, removeToast: 'Estudiante eliminado satisfactoriamente', total: 7 },
] as const;

/**
 * Open an olympics page on its "Resultados" tab.
 *
 * :param page: Page under test.
 * :param olympics: Olympics under test.
 */
async function openResults(page: Page, olympics: (typeof OLYMPICS)[number]): Promise<void> {
  await openPrivate(page, olympics.url, page.getByText(olympics.title, { exact: true }));
  await page.getByText('Resultados', { exact: true }).click();
  await expect(page.getByText('Total de estudiantes:')).toBeVisible();
}

/**
 * Row of the student under test (names repeat in every grade).
 *
 * :param page: Page under test.
 */
function studentRow(page: Page): Locator {
  return page.locator('tr', { hasText: STUDENT.grade }).filter({ hasText: STUDENT.name });
}

/**
 * Wait for a toast with the text and then dismiss all toasts, so the screenshot never shows one.
 *
 * :param page: Page under test.
 * :param text: Toast message.
 */
async function expectToast(page: Page, text: string): Promise<void> {
  const toasts = page.locator('#toast-container .ngx-toastr');
  // Attached, not visible: the error toast of the failed math removal is reported hidden by Playwright.
  await expect(toasts.filter({ hasText: text }).first()).toBeAttached({ timeout: 15_000 });
  // A toast may leave on its own while it is being clicked: ignore a failed click and re-check.
  await expect(async () => {
    await toasts.first().click({ timeout: 1_000 }).catch(() => undefined);
    await expect(toasts).toHaveCount(0, { timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

/**
 * Pick an option of an `ng-select` of the open modal.
 *
 * :param page: Page under test.
 * :param label: Exact text of the field label.
 * :param option: Visible text of the option.
 */
async function pickInModal(page: Page, label: string, option: string): Promise<void> {
  const group = page
    .locator('.modal:visible .form-group')
    .filter({ has: page.locator('label', { hasText: new RegExp(`^\\s*${label}\\s*$`) }) });
  await group.locator('ng-select').first().click();
  await page.locator('.ng-dropdown-panel .ng-option', { hasText: option }).first().click();
}

/**
 * Full page screenshot of the results tab with the pointer parked at the corner (a hovered row is darker).
 *
 * :param page: Page under test.
 * :param name: Reference file name.
 */
async function shot(page: Page, name: string): Promise<void> {
  await page.mouse.move(0, 0);
  await capture(page, name);
}

for (const olympics of OLYMPICS) {
  test.describe.serial(`${olympics.kind} olympics: writes`, () => {
    test.beforeAll(async ({ browser }) => {
      await reseedAndLogin(browser);
    });

    test('enroll the third grade', async ({ page, browser }) => {
      const log = recordWrites(page);
      await openResults(page, olympics);
      await expect(page.getByText('Total de estudiantes: 3')).toBeVisible();
      await page.getByRole('button', { name: 'Agregar en lote' }).click();
      const modal = page.locator('.modal:visible');
      await modal.getByText('3er Grado').click();
      await modal.getByRole('button', { name: 'Agregar en lote' }).click();
      await expectToast(page, 'Se registraron los estudiantes exitosamente');
      await expect(page.locator('.modal:visible')).toHaveCount(0);
      await expect(page.getByText('Total de estudiantes: 8')).toBeVisible();
      await expect(studentRow(page)).toContainText('Inscrito');
      await expectStatuses(log, olympics.enrollStatuses);
      expectWrites(log, `${olympics.kind}-enroll`);
      await shot(page, `${olympics.kind}-enroll.png`);
      await loginAsCoordinator(browser);
    });

    test('edit the result and the status', async ({ page, browser }) => {
      const log = recordWrites(page);
      await openResults(page, olympics);
      await studentRow(page).locator('.icon-pencil').click();
      await expect(page.locator('.modal:visible').getByPlaceholder('Nombre y Apellido')).toHaveValue(STUDENT.name);
      await pickInModal(page, 'Estatus Fase Preliminar', 'Clasificado');
      await pickInModal(page, 'Estatus Fase Regional', 'Participante');
      await pickInModal(page, 'Resultado', 'Bronce');
      await page.locator('.modal:visible').getByRole('button', { name: 'Guardar' }).click();
      await expectToast(page, 'Estudiante actualizado satisfactoriamente');
      await expect(page.locator('.modal:visible')).toHaveCount(0);
      await expect(studentRow(page)).toContainText('Clasificado');
      await expect(studentRow(page)).toContainText('Bronce');
      await expectStatuses(log, [200]);
      expectWrites(log, `${olympics.kind}-edit`);
      await shot(page, `${olympics.kind}-edit.png`);
      await loginAsCoordinator(browser);
    });

    test('remove the student', async ({ page }) => {
      const log = recordWrites(page);
      await openResults(page, olympics);
      await studentRow(page).locator('.icon-trash').click();
      await expect(page.locator('.modal:visible')).toContainText('¿Desea eliminar este estudiante?');
      await page.locator('.modal:visible').getByRole('button', { name: 'Si' }).click();
      await expectToast(page, olympics.removeToast);
      // The table drops the row in both cases, also in math where the request failed (405); there the
      // total still counts the student.
      await expect(studentRow(page)).toHaveCount(0);
      await expect(page.getByText(`Total de estudiantes: ${olympics.total}`)).toBeVisible();
      expect(log.writes.map((write) => write.method)).toEqual([olympics.removeMethod]);
      await expectStatuses(log, [olympics.removeStatus]);
      expectWrites(log, `${olympics.kind}-remove`);
      await shot(page, `${olympics.kind}-remove.png`);
    });
  });
}
