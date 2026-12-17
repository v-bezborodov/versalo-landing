// Renders og-image.png (1200x630) and favicon.png (180x180) with Playwright's Chromium.
// Run: node scripts/make-og-image.mjs   (outputs are committed; rerun only to change the design)
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const out = (f) => fileURLToPath(new URL(`../${f}`, import.meta.url));
const MARK = '<svg viewBox="0 0 32 32" width="100%" height="100%"><rect width="32" height="32" rx="8" fill="#4f2bd6"/><path d="M9 10l7 13 7-13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LANGS = ['Deutsch', 'Français', 'Español', 'Italiano', '日本語', 'Português', 'Nederlands', 'Polski', '한국어', 'Svenska'];

const og = `<!DOCTYPE html><html><body style="margin:0">
<div style="width:1200px;height:630px;box-sizing:border-box;padding:72px 80px;background:#121120;color:#eceaf5;
  font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;display:flex;flex-direction:column;justify-content:space-between">
  <div style="display:flex;align-items:center;gap:18px;font-size:40px;font-weight:700">
    <div style="width:64px;height:64px">${MARK}</div>Versalo</div>
  <div>
    <div style="font-size:92px;font-weight:800;line-height:1.02;letter-spacing:-2px;max-width:900px">Sell in 30 languages by Friday</div>
    <div style="margin-top:28px;font-size:34px;color:#bbb8ce">One-click translation for Shopify stores · Starter $19/month</div>
  </div>
  <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:24px">
    ${LANGS.map((l) => `<span style="padding:8px 18px;border:2px solid #a796ff;border-radius:999px;color:#d9d2ff">${l}</span>`).join('')}
    <span style="padding:8px 18px;border-radius:999px;background:#a796ff;color:#121120;font-weight:700">+20 more</span>
  </div>
</div></body></html>`;

const icon = `<!DOCTYPE html><html><body style="margin:0;background:#4f2bd6"><div style="width:180px;height:180px">${MARK.replace('rx="8"', 'rx="0"')}</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(og);
await page.screenshot({ path: out('og-image.png'), clip: { x: 0, y: 0, width: 1200, height: 630 } });
await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(icon);
await page.screenshot({ path: out('favicon.png'), clip: { x: 0, y: 0, width: 180, height: 180 } });
await browser.close();
console.log('wrote og-image.png and favicon.png');
