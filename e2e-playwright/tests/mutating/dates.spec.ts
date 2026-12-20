import { Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { capture, openPrivate } from '../private';
import { reseedAndLogin } from './session';
import { expectStatuses, expectWrites, recordWrites } from './writes';

// "AmbLeMonedas" of the first lapse (PECA): the two datepickers that use the manual
// day/month/year inputs of `texts-buttons-set-block` save a date through `UpdateAmblecoins`.
// Both writes go to the same PUT; the body tells which date changed. The tests run in order:
// the first saves the teachers' meeting date and the second the piggy-bank elaboration date,
// so the second also checks that the first date survived a reload.

/** Dates are in the future relative to the frozen clock of `openPrivate` (2026-12-01). */
const MEETING = { day: '15', month: '8', year: '2027', value: '15/08/2027', sent: '2027-08-15T00:00:00.000Z' };
const ELABORATION = { day: '20', month: '9', year: '2027', value: '20/09/2027', sent: '2027-09-20T00:00:00.000Z' };

/**
 * Open the AmbLeMonedas page and select one of its date tabs by its title.
 *
 * :param page: Page under test.
 * :param tab: Tab title ("Charla con los docentes" or "Elaboración de alcancía").
 * :param label: Label of the date field, used as the readiness check.
 */
async function openDateTab(page: Page, tab: string, label: string): Promise<void> {
  await openPrivate(page, '/peca/lapso/1/amblemoneda-page', page.getByText('AmbLeMonedas', { exact: true }).first());
  await page.getByText(tab, { exact: true }).click();
  await expect(page.getByText(label, { exact: true })).toBeVisible();
  await expect(page.locator('input.day:visible')).toHaveCount(1);
}

/**
 * Fill the three split inputs of the active datepicker and check the assembled value.
 * Blurring the year triggers `dateOnBlur`, which builds the value and enables "Guardar".
 *
 * :param page: Page under test.
 * :param date: Day, month, year, displayed value and ISO string sent to the backend.
 */
async function fillDate(page: Page, date: { day: string; month: string; year: string; value: string; sent: string }): Promise<void> {
  await page.locator('input.day:visible').fill(date.day);
  await page.locator('input.month:visible').fill(date.month);
  await page.locator('input.year:visible').fill(date.year);
  await page.locator('input.year:visible').blur();
  await expect(page.locator('#inputDate:visible')).toHaveValue(date.value);
}

test.describe.serial('dates: writes', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test('meeting date: save', async ({ page }) => {
    const log = recordWrites(page);
    await openDateTab(page, 'Charla con los docentes', 'Fecha de la reunión:');
    await fillDate(page, MEETING);
    await capture(page, 'dates-meeting.png', { fullPage: false });

    const save = page.getByRole('button', { name: 'Guardar' });
    await expect(save).toBeEnabled();
    await save.click();
    // An info toast ("Guardando...") stays next to the success one: select the latter.
    // Attached, not visible: with the installed clock, ngx-toastr's flyInOut animation can report hidden.
    await expect(
      page.locator('#toast-container .ngx-toastr').filter({ hasText: 'Guardado satisfactoriamente' }),
    ).toBeAttached();
    await expectStatuses(log, [200]);
    expectWrites(log, 'dates-meeting');

    await page.reload();
    await expect(page.getByText('Charla con los docentes', { exact: true })).toBeVisible();
    await expect(page.locator('#inputDate:visible')).toHaveValue(MEETING.value);
  });

  test('elaboration date: save', async ({ page }) => {
    const log = recordWrites(page);
    await openDateTab(page, 'Elaboración de alcancía', 'Fecha de la actividad:');
    // The meeting date of the previous test is read back from the backend after the reload.
    await page.getByText('Charla con los docentes', { exact: true }).click();
    await expect(page.locator('#inputDate:visible')).toHaveValue(MEETING.value);
    await page.getByText('Elaboración de alcancía', { exact: true }).click();
    await fillDate(page, ELABORATION);
    await capture(page, 'dates-elaboration.png', { fullPage: false });

    const save = page.getByRole('button', { name: 'Guardar' });
    await expect(save).toBeEnabled();
    await save.click();
    // An info toast ("Guardando...") stays next to the success one: select the latter.
    // Attached, not visible: with the installed clock, ngx-toastr's flyInOut animation can report hidden.
    await expect(
      page.locator('#toast-container .ngx-toastr').filter({ hasText: 'Guardado satisfactoriamente' }),
    ).toBeAttached();
    await expectStatuses(log, [200]);
    expectWrites(log, 'dates-elaboration');

    await page.reload();
    await expect(page.getByText('Elaboración de alcancía', { exact: true })).toBeVisible();
    await expect(page.locator('#inputDate:visible')).toHaveValue(ELABORATION.value);
  });
});
