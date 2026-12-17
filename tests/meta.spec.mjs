import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, H1 } from './helpers.mjs';

const ABS = /^https?:\/\/[^/]+\/.*/;

test.beforeEach(async ({ page }) => { await page.goto('./'); });

const meta = (page, sel) => page.locator(sel).first().getAttribute('content');

test('title and description', async ({ page }) => {
  expect((await page.title()).length).toBeGreaterThan(10);
  expect((await meta(page, 'meta[name="description"]'))?.length).toBeGreaterThan(50);
});

test('Open Graph and Twitter tags are present', async ({ page }) => {
  for (const p of ['og:title', 'og:description', 'og:image:alt']) {
    expect((await meta(page, `meta[property="${p}"]`))?.trim().length, p).toBeGreaterThan(5);
  }
  expect(await meta(page, 'meta[property="og:type"]')).toBe('website');
  expect(await meta(page, 'meta[property="og:image:width"]')).toBe('1200');
  expect(await meta(page, 'meta[property="og:image:height"]')).toBe('630');
  expect(await meta(page, 'meta[name="twitter:card"]')).toBe('summary_large_image');
  expect(await meta(page, 'meta[property="og:title"]')).toContain(H1);
});

test('og:image, og:url and canonical are absolute and share one base', async ({ page }) => {
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  const ogUrl = await meta(page, 'meta[property="og:url"]');
  const ogImage = await meta(page, 'meta[property="og:image"]');
  for (const u of [canonical, ogUrl, ogImage]) expect(u).toMatch(ABS);
  expect(canonical.endsWith('/')).toBe(true);
  expect(ogUrl).toBe(canonical);
  expect(ogImage).toBe(`${canonical}og-image.png`);
});

test('viewport allows zoom', async ({ page }) => {
  const vp = await meta(page, 'meta[name="viewport"]');
  expect(vp).toContain('width=device-width');
  expect(vp).not.toMatch(/maximum-scale|user-scalable\s*=\s*no/);
});

test('og-image.png exists in repo and is a 1200x630 PNG', () => {
  const file = join(ROOT, 'og-image.png');
  expect(existsSync(file)).toBe(true);
  const buf = readFileSync(file);
  expect(buf.subarray(1, 4).toString()).toBe('PNG');
  expect(buf.readUInt32BE(16)).toBe(1200);
  expect(buf.readUInt32BE(20)).toBe(630);
});

test('robots.txt and favicon are served', async ({ request }) => {
  expect((await request.get('robots.txt')).ok()).toBe(true);
  expect((await request.get('favicon.svg')).ok()).toBe(true);
});

test('PNG touch icon is linked and is a 180x180 PNG', async ({ page, request }) => {
  const href = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect(href).toBe('favicon.png');
  const res = await request.get(href);
  expect(res.ok()).toBe(true);
  const buf = await res.body();
  expect(buf.readUInt32BE(16)).toBe(180);
  expect(buf.readUInt32BE(20)).toBe(180);
});
