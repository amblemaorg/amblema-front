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
  // The NGXS storage plugin persists the selected project and the PECA content asynchronously,
  // after the redirect. The private area suite reloads pages from this state (it is the only
  // source of the active PECA), so wait until both are stored before saving it.
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const peca = JSON.parse(localStorage.getItem('peca') ?? '{}');
          return Boolean(peca.selectedProject && peca.content && peca.user);
        }),
      { message: 'PECA state persisted in localStorage' },
    )
    .toBe(true);
  await page.context().storageState({ path: COORDINATOR_STATE });
});
