import { ABORTED_HOSTS, ALLOWED_HOSTS, expect, test } from './fixtures';

// Infrastructure smoke test: the home page loads against the local stack and requests no
// host outside the allowed list (external hosts may only be requested to be aborted).
test('home loads without requests to unlisted hosts', async ({ page, apiServerErrors }) => {
  const unlisted = new Set<string>();
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && !ALLOWED_HOSTS.has(url.host) && !ABORTED_HOSTS.has(url.host)) {
      unlisted.add(url.host);
    }
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('app-root')).not.toBeEmpty();
  expect([...unlisted]).toEqual([]);
  expect(apiServerErrors).toEqual([]);
});
