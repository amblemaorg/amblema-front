import { expect, test } from './fixtures';
import { capture, closeModal, openPrivate, pickOption } from './private';

// Logged-in coordinator (storage state of the `setup` project): read-only navigation. Modals are
// opened and closed with their "x" button; no Guardar/Enviar/Eliminar is ever clicked.

const TEACHER_ROW = (page: import('@playwright/test').Page) => page.locator('tr', { hasText: 'Docente1' }).first();

/**
 * Open the "Datos de la Escuela" page and wait for the seeded school to be filled in.
 *
 * :param page: Page under test.
 */
async function openSchoolData(page: import('@playwright/test').Page): Promise<void> {
  await openPrivate(page, '/peca/datos-escuela', page.getByPlaceholder('Nombre de la escuela'));
  await expect(page.getByPlaceholder('Nombre de la escuela')).toHaveValue('U.E. Los Samanes');
  await expect(page.getByPlaceholder('Código del plantel')).toHaveValue('QA001');
}

test.describe('private area: entry', () => {
  test('school selection forwards to the PECA', async ({ page }) => {
    await openPrivate(page, '/seleccion-escuela', '¡Bienvenido al PECA de AmbLeMa!');
    // The coordinator has a single school, so the selection step forwards straight to /peca.
    await expect(page).toHaveURL(/\/peca$/);
    await expect(page.locator('body')).toContainText('Carla');
    await capture(page, 'school-selection.png');
  });

  test('previous steps', async ({ page }) => {
    await openPrivate(page, '/previous-steps', 'Conoce el método AmbLeMa');
    await expect(page.locator('body')).toContainText('Pasos para formar parte de AmbLeMa');
    await expect(page.getByText('Estatus: Aprobado').first()).toBeVisible();
    await expect(page.getByText('Estatus: Aprobado')).not.toHaveCount(0);
    await capture(page, 'previous-steps.png');
  });

  test('previous steps: a step with a form', async ({ page }) => {
    await openPrivate(page, '/previous-steps', 'Perfil del Coordinador AmbLeMa');
    await page.getByText('Perfil del Coordinador AmbLeMa', { exact: true }).click();
    await expect(page.locator('body')).toContainText('Perfil del Coordinador AmbLeMa');
    await capture(page, 'previous-steps-form.png');
  });
});

test.describe('private area: school data', () => {
  test('teachers', async ({ page }) => {
    await openSchoolData(page);
    await expect(page.getByPlaceholder('Número de teléfono del director')).toHaveValue('04160000001');
    for (const teacher of ['Docente1', 'Docente2', 'Docente3']) {
      await expect(page.locator('td', { hasText: new RegExp(`^${teacher}$`) })).toHaveCount(1);
    }
    await capture(page, 'school-data-teachers.png');
  });

  test('teacher modals, opened and closed without saving', async ({ page }) => {
    await openSchoolData(page);
    await TEACHER_ROW(page).locator('.icon-eye').click();
    await expect(page.locator('.modal:visible')).toContainText('Datos del docente');
    await expect(page.locator('.modal:visible').getByPlaceholder('Cédula')).toHaveValue('30000001');
    await capture(page, 'school-data-teacher-view.png', { fullPage: false });
    await closeModal(page);
    await TEACHER_ROW(page).locator('.icon-pencil').click();
    await expect(page.locator('.modal:visible')).toContainText('Datos del docente');
    await expect(page.locator('.modal:visible').getByPlaceholder('Cédula')).toHaveValue('30000001');
    await capture(page, 'school-data-teacher-edit.png', { fullPage: false });
    await closeModal(page);
  });

  test('grades and sections', async ({ page }) => {
    await openSchoolData(page);
    await page.getByText('Grados y secciones', { exact: true }).click();
    for (const grade of ['1er Grado', '2do Grado', '3er Grado']) {
      await expect(page.locator('tr', { hasText: grade })).toHaveCount(1);
    }
    await expect(page.locator('tr', { hasText: 'Docente1 Escuela1' })).toHaveCount(1);
    await capture(page, 'school-data-sections.png');
  });

  test('section modals, opened and closed without saving', async ({ page }) => {
    await openSchoolData(page);
    await page.getByText('Grados y secciones', { exact: true }).click();
    const row = page.locator('tr', { hasText: '1er Grado' });
    await row.locator('.icon-eye').click();
    await expect(page.locator('.modal:visible')).toContainText('1er Grado');
    await capture(page, 'school-data-section-view.png', { fullPage: false });
    await closeModal(page);
    await row.locator('.icon-pencil').click();
    await expect(page.locator('.modal:visible')).toContainText('1er Grado');
    await capture(page, 'school-data-section-edit.png', { fullPage: false });
    await closeModal(page);
  });

  test('students of a section', async ({ page }) => {
    await openSchoolData(page);
    await page.getByText('Estudiantes', { exact: true }).click();
    await pickOption(page, 'Seleccione el grado', '1er Grado');
    await pickOption(page, 'Seleccione la sección', 'A');
    for (const student of ['Luis', 'Ana', 'José', 'Valentina', 'Miguel']) {
      await expect(page.locator('tr', { hasText: student })).toHaveCount(1);
    }
    await capture(page, 'school-data-students.png');
  });

  test('student modals and imports, opened and closed without saving', async ({ page }) => {
    await openSchoolData(page);
    await page.getByText('Estudiantes', { exact: true }).click();
    await pickOption(page, 'Seleccione el grado', '1er Grado');
    await pickOption(page, 'Seleccione la sección', 'A');
    const row = page.locator('tr', { hasText: 'Valentina' });
    await expect(row).toHaveCount(1);
    await row.locator('.icon-eye').click();
    await expect(page.locator('.modal:visible').getByPlaceholder('Nombre')).toHaveValue('Valentina');
    await capture(page, 'school-data-student-view.png', { fullPage: false });
    await closeModal(page);
    await page.getByRole('button', { name: 'Importar múltiple' }).click();
    await expect(page.locator('.modal:visible')).toContainText('Importar');
    await capture(page, 'school-data-import-multiple.png', { fullPage: false });
    await closeModal(page);
    await page.getByRole('button', { name: 'Importar', exact: true }).click();
    await expect(page.locator('.modal:visible')).toContainText('Importar estudiantes');
    await capture(page, 'school-data-import.png', { fullPage: false });
    await closeModal(page);
  });
});

test.describe('private area: student formats', () => {
  test('student registration format', async ({ page }) => {
    await openPrivate(page, '/peca/formato-registro-estudiantes', page.getByRole('button', { name: 'DESCARGAR FORMATO' }));
    await expect(page.locator('body')).toContainText('Formato para registro de estudiantes');
    await capture(page, 'student-registration-format.png');
  });

  test('previous school year enrollment', async ({ page }) => {
    await openPrivate(page, '/peca/matricula-escolar-anterior', 'Matrícula de año escolar anterior');
    // The seed has no previous school year: `GET /init/promote/students/QA001` answers 400 and the
    // page keeps its loading text. The baseline fixes that state.
    await expect(page.locator('body')).toContainText('Cargando...');
    await capture(page, 'previous-enrollment.png');
  });
});
