import { test, expect } from '@playwright/test';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './helpers.mjs';

const FILES = ['index.html', 'robots.txt', 'sitemap.xml'];
const MARKER = 'https://BASE_URL.example/versalo-landing/';
const SCRIPT = join(ROOT, 'scripts', 'set-base-url.mjs');

function copy() {
  const dir = mkdtempSync(join(tmpdir(), 'versalo-'));
  for (const f of FILES) cpSync(join(ROOT, f), join(dir, f));
  return dir;
}
const run = (dir, url) => spawnSync(process.execPath, [SCRIPT, url, '--dir', dir], { encoding: 'utf8' });
const read = (dir, f) => readFileSync(join(dir, f), 'utf8');

test('repo ships with the documented BASE_URL marker', () => {
  for (const f of FILES) expect(read(ROOT, f), f).toContain(MARKER);
});

test('set-base-url replaces the marker everywhere and adds a trailing slash', () => {
  const dir = copy();
  expect(run(dir, 'https://me.github.io/repo').status).toBe(0);
  for (const f of FILES) {
    expect(read(dir, f), f).not.toContain('BASE_URL');
    expect(read(dir, f), f).toContain('https://me.github.io/repo/');
  }
  const html = read(dir, 'index.html');
  expect(html).toContain('<link rel="canonical" href="https://me.github.io/repo/">');
  expect(html).toContain('content="https://me.github.io/repo/og-image.png"');
});

test('set-base-url can be run again to change an already-set URL', () => {
  const dir = copy();
  run(dir, 'https://me.github.io/repo/');
  expect(run(dir, 'https://shop.example.com/').status).toBe(0);
  for (const f of FILES) {
    expect(read(dir, f), f).not.toContain('me.github.io');
    expect(read(dir, f), f).toContain('https://shop.example.com/');
  }
});

for (const bad of ['', 'me.github.io/repo', 'ftp://x.y/', 'javascript:alert(1)']) {
  test(`set-base-url rejects ${JSON.stringify(bad)} and changes nothing`, () => {
    const dir = copy();
    const before = read(dir, 'index.html');
    expect(run(dir, bad).status).not.toBe(0);
    expect(read(dir, 'index.html')).toBe(before);
  });
}
