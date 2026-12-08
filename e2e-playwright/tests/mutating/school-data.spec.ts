import path from 'node:path';
import { Locator, Page } from '@playwright/test';
import { API_URL } from '../../playwright.config';
import { COORDINATOR } from '../data';
import { expect, test } from '../fixtures';
import { capture, openPrivate } from '../private';
import { reseedAndLogin } from './session';
import { expectStatuses, expectWrites, recordWrites } from './writes';

// "Datos de la Escuela" of the coordinator (PECA): real writes against amblema_qa through the UI.
// Tests run in order and each one starts from the state the previous one left: the teacher created
// by the first is edited by the second and deleted by the third; the section by its own trio; the
// student is created in that section, edited, moved to 3er Grado "A" and deleted. Imports and the
// school form close the spec. Out of scope: "copiar enlace de coevaluación" (sends e-mail).

const FILES = path.join(__dirname, 'files');

// Synthetic records, ids 4xxxxxxx (the seed uses 3xxxxxxx for teachers).
const TEACHER = { name: 'Docentenuevo', editedName: 'Docenteeditado', lastName: 'Prueba', cardId: '40000001' };
const STUDENT = { name: 'Estudiantenuevo', editedName: 'Estudianteeditado', lastName: 'Prueba', cardId: '41000001' };

/** Catalogs the teacher form requires and the seed does not create. */
const CATALOGS: Array<{ resource: string; name: string }> = [
  { resource: 'specialty', name: 'Licenciado' },
  { resource: 'work-position', name: 'Docente de aula' },
];

/**
 * Create the "Grado de instrucción" and "Cargo" catalogs through the API: both selects of the
 * teacher form are required and `seed_qa.py` leaves them empty, so no teacher could be created.
 * Done in the spec (not in the seed) to keep the backend untouched.
 */
async function createTeacherCatalogs(): Promise<void> {
  const login = await fetch(`${API_URL}/auth/login?site=peca`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: COORDINATOR.email, password: COORDINATOR.password }),
  });
  const token = (await login.json()).token_access?.access_token;
  for (const { resource, name } of CATALOGS) {
    const response = await fetch(`${API_URL}/${resource}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name }),
    });
    expect(response.status, `POST /${resource}`).toBe(201);
  }
}

/**
 * Open "Datos de la Escuela" with the seeded school filled in, on the tab with the given title.
 *
 * :param page: Page under test.
 * :param tab: Tab to activate; the page opens on "Docentes".
 */
async function openSchoolData(page: Page, tab?: 'Grados y secciones' | 'Estudiantes'): Promise<void> {
  await openPrivate(page, '/peca/datos-escuela', page.getByPlaceholder('Nombre de la escuela'));
  await expect(page.getByPlaceholder('Código del plantel')).toHaveValue('QA001');
  if (tab) {
    await page.getByText(tab, { exact: true }).click();
  }
}

/** Form of the active tab (teacher, section or student form). */
const tabForm = (page: Page): Locator => page.locator('nb-tab.content-active form').first();

/** Table of the active tab. */
const tabTable = (page: Page): Locator => page.locator('nb-tab.content-active table').first();

/**
 * Screenshot of an element with the pointer parked outside it: a hovered table row is painted
 * darker, and the last click leaves the pointer over some row.
 *
 * :param page: Page under test.
 * :param name: Reference file name.
 * :param options: `target` limits the capture to an element.
 */
async function shot(page: Page, name: string, options: { target: Locator }): Promise<void> {
  await page.mouse.move(0, 0);
  await capture(page, name, options);
}

/**
 * Pick an option of the `ng-select` of a form group.
 *
 * :param page: Page under test.
 * :param scope: Form or modal that contains the field.
 * :param label: Text of the field label.
 * :param option: Visible text of the option; the first one when omitted.
 */
async function pick(page: Page, scope: Locator, label: string, option?: string): Promise<void> {
  await scope.locator('.form-group', { hasText: label }).locator('ng-select').first().click();
  const options = page.locator('.ng-dropdown-panel .ng-option');
  await (option ? options.filter({ hasText: option }).first() : options.first()).click();
}

/**
 * Wait for a toast with the text and then dismiss all toasts (a click closes a toast; some stay
 * for longer than the page needs), so the screenshot that follows never shows one.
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
 * Pick the grade and section of the students tab; the table below shows that section.
 *
 * :param page: Page under test.
 * :param grade: Grade option text.
 * :param section: Section option text.
 */
async function selectSection(page: Page, grade: string, section: string): Promise<void> {
  const form = tabForm(page);
  await pick(page, form, 'Seleccione el grado', grade);
  await pick(page, form, 'Seleccione la sección', section);
  await expect(page.getByText(`Estudiantes de ${grade}, sección ${section}`)).toBeVisible();
}

test.describe.serial('school data: writes', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
    await createTeacherCatalogs();
  });

  test('teacher: create', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page);
    const form = tabForm(page);
    await form.getByPlaceholder('Nombre', { exact: true }).fill(TEACHER.name);
    await form.getByPlaceholder('Apellido', { exact: true }).fill(TEACHER.lastName);
    await form.getByPlaceholder('Cédula').fill(TEACHER.cardId);
    await pick(page, form, 'Género', 'Femenino');
    await form.getByPlaceholder('Teléfono', { exact: true }).fill('04141234567');
    await form.getByPlaceholder('Correo', { exact: true }).fill('docente.nuevo@example.test');
    await pick(page, form, 'Seleccione el estado', 'Lara');
    await pick(page, form, 'Seleccione el municipio', 'Iribarren');
    await form.getByPlaceholder('Calles / carreras').fill('Calle 2');
    await form.getByPlaceholder('Ciudad').fill('Barquisimeto');
    await pick(page, form, 'Grado de instrucción', 'Licenciado');
    await pick(page, form, 'Cargo', 'Docente de aula');
    await pick(page, form, 'Estatus', 'Activo');
    await form.getByRole('button', { name: 'Guardar' }).click();
    await expectToast(page, 'Suministrado con éxito');
    await expect(page.locator('tr', { hasText: TEACHER.name })).toHaveCount(1);
    await expectStatuses(log, [200]);
    expectWrites(log, 'teacher-create');
    await shot(page, 'teacher-create.png', { target: tabTable(page) });
  });

  test('teacher: edit', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page);
    await page.locator('tr', { hasText: TEACHER.name }).locator('.icon-pencil').click();
    const modal = page.locator('.modal:visible');
    await expect(modal.getByPlaceholder('Cédula')).toHaveValue(TEACHER.cardId);
    await modal.getByPlaceholder('Nombre', { exact: true }).fill(TEACHER.editedName);
    await modal.getByRole('button', { name: 'Guardar' }).click();
    await expectToast(page, 'Suministrado con éxito');
    await expect(page.locator('.modal:visible')).toHaveCount(0);
    await expect(page.locator('tr', { hasText: TEACHER.editedName })).toHaveCount(1);
    await expect(page.locator('tr', { hasText: TEACHER.name })).toHaveCount(0);
    await expectStatuses(log, [200]);
    expectWrites(log, 'teacher-edit');
    await shot(page, 'teacher-edit.png', { target: tabTable(page) });
  });

  test('teacher: delete', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page);
    await page.locator('tr', { hasText: TEACHER.editedName }).locator('.icon-trash').click();
    await expect(page.locator('.modal:visible')).toContainText('¿Desea eliminar este ítem?');
    await page.locator('.modal:visible').getByRole('button', { name: 'Si' }).click();
    await expectToast(page, 'Eliminado exitosamente');
    await expect(page.locator('tr', { hasText: TEACHER.editedName })).toHaveCount(0);
    await expectStatuses(log, [200]);
    expectWrites(log, 'teacher-delete');
    await shot(page, 'teacher-delete.png', { target: tabTable(page) });
  });

  test('section: create', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page, 'Grados y secciones');
    const form = tabForm(page);
    await pick(page, form, 'Seleccione el grado', '4to Grado');
    await form.getByPlaceholder('Sección').fill('B');
    await pick(page, form, 'Seleccione el docente', 'Docente2');
    await form.getByRole('button', { name: 'Guardar' }).click();
    await expectToast(page, 'Suministrado con éxito');
    const row = page.locator('tr', { hasText: '4to Grado' });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Docente2 Escuela1');
    await expectStatuses(log, [200]);
    expectWrites(log, 'section-create');
    await shot(page, 'section-create.png', { target: tabTable(page) });
  });

  test('section: edit', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page, 'Grados y secciones');
    await page.locator('tr', { hasText: '4to Grado' }).locator('.icon-pencil').click();
    const modal = page.locator('.modal:visible');
    await pick(page, modal, 'Seleccione el docente', 'Docente3');
    await modal.getByRole('button', { name: 'Guardar' }).click();
    await expectToast(page, 'Suministrado con éxito');
    await expect(page.locator('.modal:visible')).toHaveCount(0);
    await expect(page.locator('tr', { hasText: '4to Grado' })).toContainText('Docente3 Escuela1');
    await expectStatuses(log, [200]);
    expectWrites(log, 'section-edit');
    await shot(page, 'section-edit.png', { target: tabTable(page) });
  });

  test('student: create in the new section', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page, 'Estudiantes');
    const form = tabForm(page);
    await pick(page, form, 'Seleccione el grado', '4to Grado');
    await pick(page, form, 'Seleccione la sección', 'B');
    await form.getByPlaceholder('Nombre', { exact: true }).fill(STUDENT.name);
    await form.getByPlaceholder('Apellido', { exact: true }).fill(STUDENT.lastName);
    await form.getByPlaceholder('Cédula').fill(STUDENT.cardId);
    await form.getByPlaceholder('Día').fill('15');
    await form.getByPlaceholder('Mes').fill('3');
    await form.getByPlaceholder('Año').fill('2016');
    await pick(page, form, 'Género', 'Femenino');
    await form.getByRole('button', { name: 'Agregar' }).click();
    await expectToast(page, 'Suministrado con éxito');
    // The form resets after saving, including the section: pick it again to see the table.
    await selectSection(page, '4to Grado', 'B');
    await expect(page.locator('tr', { hasText: STUDENT.name })).toHaveCount(1);
    await expectStatuses(log, [200]);
    expectWrites(log, 'student-create');
    await shot(page, 'student-create.png', { target: tabTable(page) });
  });

  test('student: edit', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page, 'Estudiantes');
    await selectSection(page, '4to Grado', 'B');
    await page.locator('tr', { hasText: STUDENT.name }).locator('.icon-pencil').click();
    const modal = page.locator('.modal:visible');
    await expect(modal.getByPlaceholder('Nombre', { exact: true })).toHaveValue(STUDENT.name);
    await modal.getByPlaceholder('Nombre', { exact: true }).fill(STUDENT.editedName);
    await modal.getByRole('button', { name: 'Guardar' }).click();
    await expectToast(page, 'Suministrado con éxito');
    await expect(page.locator('.modal:visible')).toHaveCount(0);
    // As after creating, the page drops the selected section when the PECA content reloads
    // and shows an empty table: pick the section again.
    await selectSection(page, '4to Grado', 'B');
    await expect(page.locator('tr', { hasText: STUDENT.editedName })).toHaveCount(1);
    await expectStatuses(log, [200]);
    expectWrites(log, 'student-edit');
    await shot(page, 'student-edit.png', { target: tabTable(page) });
  });

  test('student: change section', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page, 'Estudiantes');
    await selectSection(page, '4to Grado', 'B');
    await page.locator('tr', { hasText: STUDENT.editedName }).locator('input[type=checkbox]').check();
    const tab = page.locator('nb-tab.content-active');
    await pick(page, tab, 'grado a promover', '3er Grado');
    await pick(page, tab, 'sección a promover', 'A');
    await page.getByRole('button', { name: 'Cambiar' }).click();
    await expectToast(page, 'Estudiante cambiado exitosamente');
    await expect(page.locator('tr', { hasText: STUDENT.editedName })).toHaveCount(0);
    await expectStatuses(log, [201]);
    expectWrites(log, 'student-change-section');
    await shot(page, 'student-change-section-source.png', { target: tabTable(page) });
    await selectSection(page, '3er Grado', 'A');
    await expect(page.locator('tr', { hasText: STUDENT.editedName })).toHaveCount(1);
    await shot(page, 'student-change-section-target.png', { target: tabTable(page) });
  });

  test('student: delete', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page, 'Estudiantes');
    await selectSection(page, '3er Grado', 'A');
    await page.locator('tr', { hasText: STUDENT.editedName }).locator('.icon-trash').click();
    await expect(page.locator('.modal:visible')).toContainText('¿Desea eliminar este ítem?');
    await page.locator('.modal:visible').getByRole('button', { name: 'Si' }).click();
    await expectToast(page, 'Eliminado exitosamente');
    await expect(page.locator('tr', { hasText: STUDENT.editedName })).toHaveCount(0);
    await expectStatuses(log, [200]);
    expectWrites(log, 'student-delete');
    await shot(page, 'student-delete.png', { target: tabTable(page) });
  });

  test('section: delete', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page, 'Grados y secciones');
    await page.locator('tr', { hasText: '4to Grado' }).locator('.icon-trash').click();
    await expect(page.locator('.modal:visible')).toContainText('¿Desea eliminar este ítem?');
    await page.locator('.modal:visible').getByRole('button', { name: 'Si' }).click();
    await expectToast(page, 'Eliminado exitosamente');
    await expect(page.locator('tr', { hasText: '4to Grado' })).toHaveCount(0);
    await expectStatuses(log, [200]);
    expectWrites(log, 'section-delete');
    await shot(page, 'section-delete.png', { target: tabTable(page) });
  });

  test('students: import into one section', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page, 'Estudiantes');
    await selectSection(page, '1er Grado', 'A');
    await page.getByRole('button', { name: 'Importar', exact: true }).click();
    const modal = page.locator('.modal:visible');
    await modal.locator('input[type=file]').setInputFiles(path.join(FILES, 'students-single.xlsx'));
    await expect(modal).toContainText('Estudiantes a importar: 2 estudiante(s) en 1er grado - Sección A');
    await modal.getByRole('button', { name: 'Importar data' }).click();
    await expectToast(page, 'Estudiantes importados con éxito');
    await expect(page.locator('.modal:visible')).toHaveCount(0);
    // The section selection is lost when the PECA content reloads: pick it again.
    await selectSection(page, '1er Grado', 'A');
    await expect(page.locator('tr', { hasText: 'Importadoa' })).toHaveCount(1);
    await expect(page.locator('tr', { hasText: 'Importadob' })).toHaveCount(1);
    await expect(page.locator('tr', { hasText: 'Luis' })).toHaveCount(1);
    await expectStatuses(log, [201]);
    expectWrites(log, 'import-single');
    await shot(page, 'import-single.png', { target: tabTable(page) });
  });

  test('students: import several sections', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page, 'Estudiantes');
    await selectSection(page, '2do Grado', 'A');
    await page.getByRole('button', { name: 'Importar múltiple' }).click();
    const modal = page.locator('.modal:visible');
    await modal.locator('input[type=file]').setInputFiles(path.join(FILES, 'students-multiple.xlsx'));
    await expect(modal).toContainText('2do grado - Sección A');
    await expect(modal).toContainText('3er grado - Sección A');
    await modal.getByRole('button', { name: /Importar/ }).last().click();
    await expectToast(page, 'Estudiantes importados con éxito');
    await expect(page.locator('.modal:visible')).toHaveCount(0);
    await selectSection(page, '2do Grado', 'A');
    await expect(page.locator('tr', { hasText: 'Multiplea' })).toHaveCount(1);
    await expect(page.locator('tr', { hasText: 'Multipleb' })).toHaveCount(1);
    await expect(page.locator('tr', { hasText: 'Multiplec' })).toHaveCount(0);
    await expectStatuses(log, [201]);
    expectWrites(log, 'import-multiple');
    await shot(page, 'import-multiple-2do.png', { target: tabTable(page) });
    await selectSection(page, '3er Grado', 'A');
    await expect(page.locator('tr', { hasText: 'Multiplec' })).toHaveCount(1);
    await expect(page.locator('tr', { hasText: 'Multipled' })).toHaveCount(1);
    await shot(page, 'import-multiple-3er.png', { target: tabTable(page) });
  });

  test('school form: send a change for approval', async ({ page }) => {
    const log = recordWrites(page);
    await openSchoolData(page);
    const form = page.locator('form').first();
    const lastName = form.getByPlaceholder('Apellido').first();
    const email = form.getByPlaceholder('Correo electrónico del director');
    // The seed leaves the form invalid (director last name "Escuela 1" has a digit and the e-mail
    // TLD ".invalid" is too long for the pattern), so "Enviar Solicitud" stays disabled until
    // both are fixed: they are the change that goes to approval.
    await expect(page.getByRole('button', { name: 'Enviar Solicitud' })).toBeDisabled();
    await lastName.fill('Escuela');
    await email.fill('qa-directora1@example.test');
    await page.getByRole('button', { name: 'Enviar Solicitud' }).click();
    await expectToast(page, 'Solicitud enviada');
    await expectStatuses(log, [200]);
    expectWrites(log, 'school-form-request');
    await shot(page, 'school-form-request.png', { target: form });
    // The PUT creates an approval request: the reloaded page shows the requested values and the
    // form is read-only while the request is pending.
    await openSchoolData(page);
    const reloadedEmail = page.getByPlaceholder('Correo electrónico del director');
    await expect(reloadedEmail).toHaveValue('qa-directora1@example.test');
    await expect(reloadedEmail).toHaveAttribute('readonly', '');
  });
});
