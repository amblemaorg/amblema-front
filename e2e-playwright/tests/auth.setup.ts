import { test as setup, expect } from './fixtures';
import { COORDINATOR_STATE } from '../playwright.config';
import { COORDINATOR } from './data';

setup('log in as QA coordinator', async ({ page }) => {
  await page.goto('/auth/login');
  await page.locator('#input-email').fill(COORDINATOR.email);
  await page.locator('#input-password').fill(COORDINATOR.password);
  await page.getByRole('button', { name: /iniciar sesión/i }).click();
  // auth.module.ts redirects a successful login to /seleccion-escuela, which forwards a
  // coordinator with a single school straight to /peca.
  await expect(page).toHaveURL(/\/(seleccion-escuela|peca)(\/|$|\?)/);
  await page.context().storageState({ path: COORDINATOR_STATE });
});
