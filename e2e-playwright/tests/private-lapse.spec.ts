import { Page } from '@playwright/test';
import { expect, test, waitForStableCanvases } from './fixtures';
import { capture, closeModal, openPrivate } from './private';

// Lapse pages and the remaining sections of the PECA menu. Read-only: modals are opened and
// closed with their "x" button; nothing is saved, sent or deleted (the coevaluation "Enviar
// enlace" button sends an email and is never clicked).

/**
 * Open the initial diagnostic of a lapse and switch to a tab.
 *
 * :param page: Page under test.
 * :param tab: Tab name ("Ambiente", "Lectura" or "Matemática").
 */
async function openDiagnostic(page: Page, tab: string): Promise<void> {
  await openPrivate(page, '/peca/lapso/1/diagnostico-inicial', page.getByText('Ambiente', { exact: true }));
  await page.getByText(tab, { exact: true }).click();
}

/**
 * Row of a student of a grade in a diagnostic table (names repeat in every section).
 *
 * :param page: Page under test.
 * :param grade: Grade text of the row (for example "2do grado").
 * :param name: First name of the student.
 */
function studentRow(page: Page, grade: string, name: string) {
  return page.locator('nb-tab.content-active tr', { hasText: grade }).filter({ hasText: name });
}

test.describe('private area: initial diagnostic', () => {
  test('environment tab', async ({ page }) => {
    await openDiagnostic(page, 'Ambiente');
    await expect(page.getByText('Registro evaluador de Diagnóstico Ambiental')).toBeVisible();
    await expect(page.getByText('No hay registros')).toBeVisible();
    await capture(page, 'diagnostic-environment.png');
  });

  test('reading tab: sections 1 and 2', async ({ page }) => {
    await openDiagnostic(page, 'Lectura');
    await expect(page.getByText('Diagnóstico de lectura', { exact: true })).toBeVisible();
    // Lapse 1 results seeded for three students of the first and the second section.
    await expect(studentRow(page, '1er grado', 'Luis')).toContainText('40');
    await expect(studentRow(page, '1er grado', 'José')).toContainText('52');
    await expect(studentRow(page, '2do grado', 'Luis')).toContainText('35');
    await expect(studentRow(page, '2do grado', 'José')).toContainText('55');
    await capture(page, 'diagnostic-reading.png');
  });

  test('math tab: sections 1 and 2', async ({ page }) => {
    await openDiagnostic(page, 'Matemática');
    await expect(page.getByText('Diagnóstico de matemática', { exact: true })).toBeVisible();
    await expect(studentRow(page, '1er grado', 'Luis')).toContainText('12');
    await expect(studentRow(page, '1er grado', 'José')).toContainText('20');
    await expect(studentRow(page, '2do grado', 'Luis')).toContainText('15-10-2026');
    await capture(page, 'diagnostic-math.png');
  });

  test('reading statistics chart', async ({ page }) => {
    await openDiagnostic(page, 'Lectura');
    await page.getByRole('button', { name: 'Ver estadísticas' }).click();
    await expect(page.locator('.modal:visible canvas')).toBeVisible();
    await waitForStableCanvases(page, 1);
    await capture(page, 'diagnostic-reading-chart.png', { fullPage: false });
    await closeModal(page);
  });

  test('edit a student result, opened and closed without saving', async ({ page }) => {
    await openDiagnostic(page, 'Lectura');
    await studentRow(page, '1er grado', 'Luis').locator('.icon-pencil').click();
    await expect(page.locator('.modal:visible').getByPlaceholder('Nombre')).toHaveValue('Luis');
    await expect(page.locator('.modal:visible').getByPlaceholder('Resultado')).toHaveValue('40');
    await capture(page, 'diagnostic-edit-result.png', { fullPage: false });
    await closeModal(page);
  });
});

test.describe('private area: olympics', () => {
  for (const olympics of [
    { name: 'math', url: '/peca/lapso/1/olimpiadas-matematicas', title: 'Olimpíada de Matemática' },
    { name: 'reading', url: '/peca/lapso/2/olimpiadas-lectura', title: 'Olimpíada de Lengua' },
  ]) {
    test(`${olympics.name} olympics: enrollment and results`, async ({ page }) => {
      await openPrivate(page, olympics.url, page.getByText(olympics.title, { exact: true }));
      await expect(page.getByText('Fecha de la prueba:')).toBeVisible();
      await capture(page, `olympics-${olympics.name}-enrollment.png`);
      await page.getByText('Resultados', { exact: true }).click();
      for (const [student, result] of [['Ana Gómez', 'Plata'], ['José Díaz', 'Sin Resultado'], ['Luis Pérez', 'Oro']]) {
        await expect(page.locator('tr', { hasText: student })).toContainText(result);
      }
      await expect(page.getByText('Total de estudiantes: 3')).toBeVisible();
      await capture(page, `olympics-${olympics.name}-results.png`);
    });

    test(`${olympics.name} olympics: enroll students modal, closed without saving`, async ({ page }) => {
      await openPrivate(page, olympics.url, page.getByText(olympics.title, { exact: true }));
      await page.getByText('Resultados', { exact: true }).click();
      await page.getByRole('button', { name: 'Agregar en lote' }).click();
      await expect(page.locator('.modal:visible')).toBeVisible();
      await capture(page, `olympics-${olympics.name}-enroll-modal.png`, { fullPage: false });
      await closeModal(page);
    });
  }
});

test.describe('private area: activities and evaluations', () => {
  test('custom activity of the seed', async ({ page }) => {
    // The route carries the activity devName, not its id.
    await openPrivate(page, '/peca/lapso/1/actividad/huerto_escolar', page.getByText('Completa los siguientes ítems:'));
    await expect(page.getByText('Preparar terreno')).toBeVisible();
    await expect(page.getByText('Sembrar')).toBeVisible();
    await expect(page.locator('body')).toContainText(/50\s*%/);
    await capture(page, 'activity-huerto-escolar.png');
  });

  test('teacher coevaluation modal, closed without sending', async ({ page }) => {
    await openPrivate(page, '/peca/datos-escuela', page.getByPlaceholder('Nombre de la escuela'));
    await expect(page.getByPlaceholder('Nombre de la escuela')).toHaveValue('U.E. Los Samanes');
    await page.getByRole('button', { name: 'Coevaluar' }).first().click();
    const modal = page.locator('.modal:visible');
    await expect(modal).toContainText('Docente1 Escuela1');
    await expect(modal).toContainText('0 de 15 puntuadas');
    await capture(page, 'teacher-coevaluation.png', { fullPage: false });
    await closeModal(page);
  });

  test('school general evaluation', async ({ page }) => {
    await openPrivate(page, '/peca/valoracion-coordinador', page.getByRole('heading', { name: 'Valoración general de la escuela', exact: true }));
    await expect(page.getByText('Instrumento de Valoración general de la escuela')).toBeVisible();
    await expect(page.getByText('preguntas respondidas')).toContainText('0 de 4');
    await capture(page, 'school-evaluation.png');
  });
});

test.describe('private area: other sections', () => {
  test('activity schedule', async ({ page }) => {
    await openPrivate(page, '/peca/agenda-page', page.getByText('Diciembre 2026'));
    await expect(page.getByText('Agenda de actividades', { exact: true }).first()).toBeVisible();
    // The seed puts a punctual event on 10 December at 09:00 through the PECA schedule endpoint.
    const event = page.locator('.e-appointment', { hasText: 'Reunión de padrinos QA' });
    await expect(event).toHaveCount(1);
    await expect(event).toHaveAttribute('aria-label', /jueves, 10 de diciembre de 2026/);
    await expect(page.locator('td.e-work-cells', { has: event })).toHaveCount(1);
    // No mask on purpose: a Syncfusion trial/licence banner (shown by v20.1+ without a registered key)
    // is what real users would see, so it must break this capture and force a decision.
    await capture(page, 'schedule.png');
  });

  test('school pictures', async ({ page }) => {
    await openPrivate(page, '/peca/imagenes-escuela', page.getByText('Fotos de las actividades', { exact: true }).last());
    await expect(page.getByText('Estatus:')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Adjuntar foto' })).toBeVisible();
    await capture(page, 'school-pictures.png');
  });

  test('user profile', async ({ page }) => {
    await openPrivate(page, '/peca/perfil-usuario', page.getByText('Configuración de contraseña'));
    await expect(page.getByText('Seleccione el municipio').first()).toBeVisible();
    await capture(page, 'user-profile.png');
  });

  test('teacher testimony', async ({ page }) => {
    await openPrivate(page, '/peca/testimonio-docentes', page.getByText('Testimonio de docentes', { exact: true }));
    await expect(page.getByText('Seleccione el docente').first()).toBeVisible();
    await capture(page, 'teacher-testimony.png');
  });
});
