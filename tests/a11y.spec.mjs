import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const axe = (page) => new AxeBuilder({ page }).withTags(TAGS).analyze();
const fmt = (v) => v.map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(' ')).join(', ')}`);

for (const colorScheme of ['light', 'dark']) {
  test(`axe: zero violations (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('./');
    expect(fmt((await axe(page)).violations)).toEqual([]);
  });

  test(`axe: zero violations in error and success states (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('./');
    await page.locator('#signup-form button[type="submit"]').click();
    expect(fmt((await axe(page)).violations)).toEqual([]);
    await page.locator('#name').fill('Jo');
    await page.locator('#email').fill('jo@shop.com');
    await page.locator('#signup-form button[type="submit"]').click();
    await expect(page.locator('#form-status')).toBeVisible();
    expect(fmt((await axe(page)).violations)).toEqual([]);
  });
}

for (const width of [320, 390, 1440]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('no horizontal scroll at 320px with 200% text size, including error state', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('./');
  await page.addStyleTag({ content: 'html{font-size:200% !important}' });
  await page.locator('#signup-form button[type="submit"]').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('Tab reaches skip link, CTAs, inputs and submit in order', async ({ page }) => {
  await page.goto('./');
  const seen = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => {
      const el = document.activeElement;
      return el.id || el.className || el.tagName;
    }));
  }
  expect(seen[0]).toBe('skip-link');
  const iName = seen.indexOf('name');
  const iEmail = seen.indexOf('email');
  expect(iName).toBeGreaterThan(0);
  expect(iEmail).toBe(iName + 1);
  expect(seen[iEmail + 1]).toBe('button');
  expect(await page.evaluate(() => document.activeElement.type)).toBeDefined();
});

test('keyboard only: fill and press Enter submits', async ({ page }) => {
  await page.goto('./');
  await page.locator('#name').focus();
  await page.keyboard.type('Jo');
  await page.keyboard.press('Tab');
  await page.keyboard.type('jo@shop.com');
  await page.keyboard.press('Enter');
  await expect(page.locator('#form-status')).toBeVisible();
  expect(await page.evaluate(() => window.dataLayer)).toEqual([{ event: 'generate_lead', plan: 'starter' }]);
});

test('skip link becomes visible on focus and moves focus to main', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  const skip = page.locator('.skip-link');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('focused controls show a visible outline', async ({ page }) => {
  await page.goto('./');
  for (const sel of ['.skip-link', '.hero .button', '#name', '#email', '#signup-form button']) {
    await page.locator(sel).focus();
    // keyboard-initiated focus for :focus-visible on links/buttons
    await page.keyboard.press('Shift');
    const o = await page.locator(sel).evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
    });
    expect(o.style, sel).not.toBe('none');
    expect(o.width, sel).toBeGreaterThanOrEqual(2);
  }
});

test('touch targets are at least 44x44 px on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('a, button, input')]
      .filter((el) => !el.classList.contains('skip-link'))
      .map((el) => ({ el: el.id || el.className || el.textContent.trim(), r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width < 44 || r.height < 44)
      .map(({ el, r }) => `${el} ${Math.round(r.width)}x${Math.round(r.height)}`));
  expect(small).toEqual([]);
});

test('reduced motion disables smooth scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('smooth');
});
