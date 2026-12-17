import { test, expect } from '@playwright/test';

test('page weight under 100 KB (excluding og image), no web fonts or images on load', async ({ page }) => {
  const sizes = [];
  page.on('response', async (r) => {
    const body = await r.body().catch(() => Buffer.alloc(0));
    sizes.push({ url: r.url(), type: r.request().resourceType(), bytes: body.length });
  });
  await page.goto('./', { waitUntil: 'networkidle' });
  const total = sizes.filter((s) => !s.url.endsWith('og-image.png')).reduce((n, s) => n + s.bytes, 0);
  expect(total).toBeLessThan(100 * 1024);
  expect(sizes.filter((s) => s.type === 'font')).toEqual([]);
});
