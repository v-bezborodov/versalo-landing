#!/usr/bin/env node
// Sets the site's absolute base URL (canonical, og:url, og:image, twitter:image,
// robots.txt sitemap, sitemap.xml). The current base is read from the canonical
// link, so the script can be run again to change it.
// Usage: node scripts/set-base-url.mjs https://<user>.github.io/<repo>/ [--dir <path>]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FILES = ['index.html', 'robots.txt', 'sitemap.xml'];

function fail(msg) {
  console.error(`set-base-url: ${msg}`);
  process.exit(1);
}

const args = process.argv.slice(2);
const dirFlag = args.indexOf('--dir');
const dir = dirFlag >= 0 ? resolve(args[dirFlag + 1] || '') : resolve(fileURLToPath(new URL('..', import.meta.url)));
const input = args.find((a, i) => i !== dirFlag && i !== dirFlag + 1);

let url;
try { url = new URL(input ?? ''); } catch { fail(`not a valid absolute URL: ${JSON.stringify(input ?? '')}`); }
if (url.protocol !== 'https:' && url.protocol !== 'http:') fail('URL must start with https:// or http://');
url.search = ''; url.hash = '';
const next = url.href.endsWith('/') ? url.href : `${url.href}/`;

const html = readFileSync(join(dir, 'index.html'), 'utf8');
const current = html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
if (!current) fail('could not find <link rel="canonical" href="..."> in index.html');

for (const f of FILES) {
  const path = join(dir, f);
  writeFileSync(path, readFileSync(path, 'utf8').split(current).join(next));
}
console.log(`set-base-url: ${current} -> ${next}`);
