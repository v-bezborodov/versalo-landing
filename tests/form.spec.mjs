import { test, expect } from '@playwright/test';

const LEAD = { event: 'generate_lead', plan: 'starter' };
const dataLayer = (page) => page.evaluate(() => window.dataLayer);

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  // Marker survives only if the page never reloads or navigates.
  await page.evaluate(() => { window.__marker = 'alive'; });
});

async function fill(page, name, email) {
  await page.locator('#name').fill(name);
  await page.locator('#email').fill(email);
}
const submit = (page) => page.locator('#signup-form button[type="submit"]').click();

async function expectFieldError(page, field) {
  const input = page.locator(`#${field}`);
  const error = page.locator(`#${field}-error`);
  await expect(error).toBeVisible();
  expect((await error.textContent()).trim().length).toBeGreaterThan(5);
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  expect((await input.getAttribute('aria-describedby')).split(/\s+/)).toContain(`${field}-error`);
  // the error lives inside the same field group as its input
  expect(await error.evaluate((el, id) => el.closest('.field').contains(document.getElementById(id)), field)).toBe(true);
}

test('form has novalidate, visible labels, autocomplete and email type', async ({ page }) => {
  const form = page.locator('#signup-form');
  await expect(form).toHaveAttribute('novalidate', '');
  await expect(page.getByLabel('Name', { exact: false }).first()).toHaveAttribute('autocomplete', 'name');
  await expect(page.locator('label[for="name"]')).toBeVisible();
  await expect(page.locator('label[for="email"]')).toBeVisible();
  await expect(page.locator('#email')).toHaveAttribute('type', 'email');
  await expect(page.locator('#email')).toHaveAttribute('autocomplete', 'email');
  await expect(page.locator('#form-status')).toHaveAttribute('aria-live', 'polite');
});

test('no errors shown before the first submit', async ({ page }) => {
  await expect(page.locator('#name-error')).toBeHidden();
  await expect(page.locator('#email-error')).toBeHidden();
  await page.locator('#name').focus();
  await page.locator('#email').focus();
  await expect(page.locator('#name-error')).toBeHidden();
});

for (const name of ['', '   ']) {
  test(`name ${JSON.stringify(name)} shows name error, focuses name, no push`, async ({ page }) => {
    await fill(page, name, 'jo@shop.com');
    await submit(page);
    await expectFieldError(page, 'name');
    await expect(page.locator('#name')).toBeFocused();
    await expect(page.locator('#email-error')).toBeHidden();
    expect(await dataLayer(page)).toEqual([]);
  });
}

for (const email of ['a', 'a@', 'a@b', '', 'a b@c.de']) {
  test(`email ${JSON.stringify(email)} shows email error, focuses email, no push`, async ({ page }) => {
    await fill(page, 'Jo', email);
    await submit(page);
    await expectFieldError(page, 'email');
    await expect(page.locator('#email')).toBeFocused();
    await expect(page.locator('#name-error')).toBeHidden();
    await expect(page.locator('#name')).not.toHaveAttribute('aria-invalid', 'true');
    expect(await dataLayer(page)).toEqual([]);
  });
}

test('both invalid: both errors, focus goes to name', async ({ page }) => {
  await fill(page, '', 'a@');
  await submit(page);
  await expectFieldError(page, 'name');
  await expectFieldError(page, 'email');
  await expect(page.locator('#name')).toBeFocused();
  expect(await dataLayer(page)).toEqual([]);
});

test('after a failed submit, fixing a field and leaving it clears its error', async ({ page }) => {
  await fill(page, '', 'a@');
  await submit(page);
  await page.locator('#name').fill('Jo');
  await page.locator('#name').blur();
  await expect(page.locator('#name-error')).toBeHidden();
  await expect(page.locator('#name')).toHaveAttribute('aria-invalid', 'false');
  await page.locator('#email').fill('jo@shop.com');
  await page.locator('#email').blur();
  await expect(page.locator('#email-error')).toBeHidden();
  // breaking it again on blur re-shows the error
  await page.locator('#email').fill('nope');
  await page.locator('#email').blur();
  await expect(page.locator('#email-error')).toBeVisible();
  expect(await dataLayer(page)).toEqual([]);
});

test('email with surrounding spaces is valid after trim', async ({ page }) => {
  await fill(page, 'Jo', ' a@b.co ');
  await submit(page);
  await expect(page.locator('#form-status')).toBeVisible();
  expect(await dataLayer(page)).toEqual([LEAD]);
});

test('valid submit: no navigation, success shown, form hidden, exactly one push', async ({ page }) => {
  const url = page.url();
  await fill(page, 'Jo Rivera', 'jo@shop.com');
  await submit(page);
  const status = page.locator('#form-status');
  await expect(status).toBeVisible();
  await expect(status).toContainText(/thanks/i);
  await expect(page.locator('#signup-form')).toBeHidden();
  expect(page.url()).toBe(url);
  expect(await page.evaluate(() => window.__marker)).toBe('alive');
  expect(await dataLayer(page)).toEqual([LEAD]);
  await expect(page.locator('#form-status')).toBeFocused();
});

test('double click on submit still pushes exactly once', async ({ page }) => {
  await fill(page, 'Jo', 'jo@shop.com');
  await page.locator('#signup-form button[type="submit"]').dblclick();
  await expect(page.locator('#form-status')).toBeVisible();
  expect(await dataLayer(page)).toEqual([LEAD]);
});

test('submitting twice programmatically still pushes exactly once', async ({ page }) => {
  await fill(page, 'Jo', 'jo@shop.com');
  await page.evaluate(() => {
    const f = document.getElementById('signup-form');
    f.requestSubmit(); f.requestSubmit();
  });
  expect(await dataLayer(page)).toEqual([LEAD]);
});

test('Enter in the email field submits the form', async ({ page }) => {
  await fill(page, 'Jo', 'jo@shop.com');
  await page.locator('#email').press('Enter');
  await expect(page.locator('#form-status')).toBeVisible();
  expect(await dataLayer(page)).toEqual([LEAD]);
  expect(await page.evaluate(() => window.__marker)).toBe('alive');
});

test('after a failed submit, fixing both fields and clicking submit succeeds in one click', async ({ page }) => {
  await submit(page);
  await page.locator('#name').fill('Jo');
  await page.locator('#email').fill('jo@shop.com');
  await submit(page);
  await expect(page.locator('#form-status')).toBeVisible();
  expect(await dataLayer(page)).toEqual([LEAD]);
});

test('failed submit announces errors in an assertive live region even if focus does not move', async ({ page }) => {
  const live = page.locator('#form-errors');
  await expect(live).toHaveAttribute('role', 'alert');
  await expect(live).toHaveText('');
  await page.locator('#name').focus();
  await page.locator('#name').press('Enter');
  await expect(page.locator('#name')).toBeFocused();
  await expect(live).toContainText('Enter your name.');
  await expect(live).toContainText('email');
  await page.locator('#name').fill('Jo');
  await page.locator('#email').fill('jo@shop.com');
  await page.locator('#email').press('Enter');
  await expect(live).toHaveText('');
});

test('pressing submit then dragging away does not leave a stale error', async ({ page }) => {
  await submit(page);
  await page.locator('#name').fill('Jo');
  const box = await page.locator('#signup-form button[type="submit"]').boundingBox();
  await page.mouse.move(box.x + 5, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(box.x + 5, box.y - 200);
  await page.mouse.up();
  await page.locator('h1').click();
  await expect(page.locator('#name-error')).toBeHidden();
  await expect(page.locator('#name')).toHaveAttribute('aria-invalid', 'false');
  expect(await dataLayer(page)).toEqual([]);
});
