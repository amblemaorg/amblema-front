import { expect, test } from './fixtures';

// Migrated from src/app/web/shared/forms/form-wizard/form-wizard.component.spec.ts (Karma).
// Exercises client-side validation messages and disabled Next button on the real public request
// wizards without ever submitting a form.
test.use({ storageState: { cookies: [], origins: [] } });

const MESSAGES = {
  REQUIRED: 'Campo requerido',
  ONLY_LETTERS: 'Campo inválido, ingrese sólo letras',
  NATURAL_NUMBER: 'Campo inválido, ingrese sólo números positivos',
  EMAIL: 'Correo electrónico inválido, ingrese formato correcto',
  PHONE: 'Número telefónico inválido, ingrese sólo números',
};

async function openRequestWizard(page: Parameters<typeof test>[1] extends (args: { page: infer P }) => unknown ? P : never, buttonText: string, wizardSelector: string) {
  await page.goto('/');
  await expect(page.locator('.page-loader--hidden')).toHaveCount(1);
  await page.locator('footer .footer-btn').filter({ has: page.locator('strong', { hasText: buttonText }) }).click();
  const wizard = page.locator(`.offcanvas.opened ${wizardSelector}`);
  await expect(wizard.locator('input:visible').first()).toBeVisible();
  return wizard;
}

test.describe('public request form validations', () => {
  test('sponsor form: blocks Next while required fields are empty and validates RIF, email, phone and required state', async ({ page }) => {
    const wizard = await openRequestWizard(page, 'Padrino', '.sponsor-form-wizard');

    // Initial state: step 0 active, Next disabled, cannot advance to step 1.
    await expect(wizard.locator('.form-step-0')).toBeVisible();
    await expect(wizard.locator('#next-button')).toBeDisabled();
    await expect(wizard.locator('.form-step-1')).toHaveCount(0);

    // RIF: letters and negative number -> NATURAL_NUMBER_MESSAGE
    const rif = wizard.locator('input#rif');
    const rifError = wizard.locator('input#rif ~ web-form-validation .error-message');
    await rif.fill('abdc');
    await expect(rifError).toHaveText(MESSAGES.NATURAL_NUMBER);
    await rif.fill('-100');
    await expect(rifError).toHaveText(MESSAGES.NATURAL_NUMBER);

    // Email: invalid format -> EMAIL_MESSAGE; emptied -> REQUIRED_MESSAGE
    const email = wizard.locator('input#email');
    const emailError = wizard.locator('input#email ~ web-form-validation .error-message');
    await email.fill('abdc@gmail');
    await expect(emailError).toHaveText(MESSAGES.EMAIL);
    await email.fill('');
    await expect(emailError).toHaveText(MESSAGES.REQUIRED);

    // Phone: letters -> PHONE_MESSAGE
    const phone = wizard.locator('input#companyPhone');
    const phoneError = wizard.locator('input#companyPhone ~ web-form-validation .error-message');
    await phone.fill('vngjhn');
    await expect(phoneError).toHaveText(MESSAGES.PHONE);

    // Next button remains disabled and step 1 still absent.
    await expect(wizard.locator('#next-button')).toBeDisabled();
    await expect(wizard.locator('.form-step-1')).toHaveCount(0);
  });

  test('coordinator form: validates firstName and lastName against special characters and digits', async ({ page }) => {
    const wizard = await openRequestWizard(page, 'Coordinador', '.coordinator-form-wizard');

    const firstName = wizard.locator('input#firstName');
    const firstNameError = wizard.locator('input#firstName ~ web-form-validation .error-message');
    await firstName.fill('-|@~!"#$%&/');
    await expect(firstNameError).toHaveText(MESSAGES.ONLY_LETTERS);

    const lastName = wizard.locator('input#lastName');
    const lastNameError = wizard.locator('input#lastName ~ web-form-validation .error-message');
    await lastName.fill('3445');
    await expect(lastNameError).toHaveText(MESSAGES.ONLY_LETTERS);
  });
});
