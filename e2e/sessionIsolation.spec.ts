import { expect, test } from '@playwright/test';

test('A successful response from the previous account is discarded', async ({
  page,
}) => {
  await page.goto('/');
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/session-probe', async (route) => {
    await pending;
    await route.fulfill({ json: { ok: true } });
  });
  const sent = page.waitForRequest('**/session-probe');
  const result = page.evaluate(async () => {
    const path = '/src/apis/client.ts';
    const { apiClient, startSession } = await import(path);
    startSession('first');
    try {
      await apiClient.get('/session-probe');
      return 'delivered';
    } catch (error) {
      return error instanceof Error ? error.name : 'unknown';
    }
  });
  await sent;
  await page.evaluate(async () => {
    const path = '/src/apis/client.ts';
    (await import(path)).startSession('second');
  });
  release();
  expect(await result).toBe('CanceledError');
});
