import { test, expect } from '@playwright/test';
import { H1 } from './helpers.mjs';

test.beforeEach(async ({ page }) => { await page.goto('./'); });

test('h1 is exactly the headline, with no child elements', async ({ page }) => {
  const h1 = page.locator('h1');
  await expect(h1).toHaveCount(1);
  expect(await h1.evaluate((el) => el.textContent)).toBe(H1);
  expect(await h1.evaluate((el) => el.children.length)).toBe(0);
});

test('three benefit blocks with heading and text', async ({ page }) => {
  const blocks = page.locator('#benefits .benefit');
  await expect(blocks).toHaveCount(3);
  for (const b of await blocks.all()) {
    await expect(b.locator('h3')).toBeVisible();
    await expect(b.locator('p')).toBeVisible();
  }
});

test('pricing shows Starter at $19/month with a feature list', async ({ page }) => {
  const plan = page.locator('#pricing .plan');
  await expect(plan.getByText('Starter', { exact: true })).toBeVisible();
  await expect(plan.getByText('$19/month')).toBeVisible();
  expect(await plan.locator('li').count()).toBeGreaterThanOrEqual(3);
});

test('pricing CTA links to and scrolls to the signup form', async ({ page }) => {
  const cta = page.locator('#pricing .plan a[href="#signup"]');
  await expect(cta).toBeVisible();
  await cta.click();
  await expect(page.locator('#signup')).toBeInViewport();
});

test('landmarks, skip link and lang exist', async ({ page }) => {
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('header')).toHaveCount(1);
  await expect(page.locator('main#main')).toHaveCount(1);
  await expect(page.locator('footer')).toHaveCount(1);
  await expect(page.locator('a.skip-link[href="#main"]')).toHaveCount(1);
});

test('every same-origin request under the subpath succeeds', async ({ page }) => {
  const failures = [];
  page.on('response', (r) => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => failures.push(`failed ${r.url()}`));
  await page.goto('./', { waitUntil: 'networkidle' });
  expect(failures).toEqual([]);
});

test('no third-party scripts and dataLayer defined before any script', async ({ page }) => {
  const info = await page.evaluate(() => {
    const scripts = [...document.scripts];
    return {
      first: scripts[0]?.parentElement?.tagName,
      firstText: scripts[0]?.textContent || '',
      external: scripts.filter((s) => s.src && new URL(s.src).origin !== location.origin).map((s) => s.src),
      isArray: Array.isArray(window.dataLayer),
    };
  });
  expect(info.first).toBe('HEAD');
  expect(info.firstText).toContain('window.dataLayer = window.dataLayer || []');
  expect(info.external).toEqual([]);
  expect(info.isArray).toBe(true);
});

test('pricing CTA brings the form fields into view on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.locator('#pricing .plan a[href="#signup"]').click();
  await expect(page.locator('#name')).toBeInViewport();
  await expect(page.locator('#signup-form button[type="submit"]')).toBeInViewport();
});
