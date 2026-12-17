# Versalo Landing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Static one-page Versalo landing that passes a literal automated grader, with Playwright/axe tests and Lighthouse CI.

**Architecture:** Plain `index.html` (inline critical CSS) + deferred `main.js` at repo root, served under `/versalo-landing/` in tests to mimic GitHub Pages. Absolute URLs use one marker replaced by `scripts/set-base-url.mjs`.

**Tech Stack:** HTML/CSS/vanilla JS; dev: @playwright/test, @axe-core/playwright, @lhci/cli, Node ≥ 20.

**Spec:** `docs/superpowers/specs/2026-12-17-versalo-landing-design.md` (+ original requirements in the conversation brief).

## Global Constraints
- h1 text exactly `Sell in 30 languages by Friday`, no child elements.
- Plan `Starter`, price `$19/month`.
- Email regex `^[^\s@]+@[^\s@]+\.[^\s@]+$` on trimmed value.
- Success push exactly `{event: "generate_lead", plan: "starter"}`, once.
- `window.dataLayer = window.dataLayer || []` is the first script in head. No third-party scripts, no web fonts, no CDN.
- BASE_URL marker: `https://BASE_URL.example/versalo-landing/` (trailing slash).
- Relative asset paths only. Page weight < 100 KB excluding og image.
- Lighthouse mobile: perf ≥ 0.95, a11y/BP/SEO = 1.

## Review Focus
- Leading/trailing whitespace in email (" a@b.co ") must be valid → test in Task 2.
- Fixing a field after error: blur revalidation clears error + aria-invalid → test in Task 2.
- Rapid double click / Enter twice → one push → test in Task 2.
- Subpath hosting: a stray absolute `/asset` path 404s on Pages → Task 1 test asserts no failed requests under `/versalo-landing/`.
- 200% text zoom / 320px: long words overflow → Task 3 viewport test includes 320.

---

### Task 1: Scaffold, server, static content + content/meta tests

**Files:** Create `package.json`, `playwright.config.mjs`, `scripts/serve.mjs`, `index.html`, `favicon.svg`, `robots.txt`, `sitemap.xml`, `.gitignore`, `tests/content.spec.mjs`, `tests/meta.spec.mjs`.

**Interfaces — Produces:** server on `http://localhost:4173/versalo-landing/` (`node scripts/serve.mjs [port]`); section ids `#benefits`, `#pricing`, `#signup`; benefit blocks `.benefit` (3); pricing card `.plan`.

- [ ] Step 1: tests. content: h1 `textContent` === exact string and `h1 > *` count 0; `.benefit` count 3; text `Starter` and `$19/month` visible; pricing CTA `href="#signup"` and click scrolls `#signup` into viewport; no request returns ≥ 400. meta: title, description, og:title/description/type/url/image/image:width=1200/height=630/alt, twitter:card=summary_large_image, canonical — og:image, og:url, canonical match `^https?://`; og image file exists on disk and PNG IHDR is 1200×630; first script in head contains `window.dataLayer = window.dataLayer || []`; no `<script src>` pointing off-origin.
- [ ] Step 2: run `npx playwright test` → FAIL (no index.html).
- [ ] Step 3: implement page sections and head (og-image generated in Task 4; meta test for file passes after Task 4).
- [ ] Step 4: run → content PASS.
- [ ] Step 5: commit.

### Task 2: Form validation + dataLayer (main.js)

**Files:** Create `main.js`, `tests/form.spec.mjs`. Modify `index.html` (form markup).

**Interfaces:** form `#signup-form` (`novalidate`), inputs `#name`, `#email`, errors `#name-error`, `#email-error`, submit button `type=submit`, success `#form-status` (`role="status" aria-live="polite"`).

- [ ] Step 1: tests — empty name & `"   "` → `#name-error` visible non-empty, `#name` aria-invalid=true + aria-describedby contains `name-error`, focus on `#name`, dataLayer length 0; emails `a`, `a@`, `a@b` → email error, focus `#email` when name valid; `" a@b.co "` valid; valid submit → URL unchanged, `performance.navigation`-free check via `window.__marker` survives, status visible, `dataLayer` deep-equals `[{event:"generate_lead",plan:"starter"}]`; `dblclick` on submit → length 1; fixing field + blur after failed submit clears error.
- [ ] Step 2: run → FAIL.
- [ ] Step 3: implement `validateName(v): string`, `validateEmail(v): string` (return error message or ''), submit handler with `submitted` guard.
- [ ] Step 4: run → PASS. Step 5: commit.

### Task 3: Styling, a11y, viewport, keyboard tests

**Files:** Modify `index.html` (CSS). Create `tests/a11y.spec.mjs`.

- [ ] Step 1: tests — axe (wcag2a/aa/21aa/22aa) zero violations in light and dark (`emulateMedia colorScheme`), and after error state; viewports 320, 390, 1440: `scrollWidth <= innerWidth`; keyboard: Tab sequence reaches skip link, `#name`, `#email`, submit; Enter in `#email` with valid data submits; skip link moves focus to `main`; button/inputs bounding box height ≥ 44.
- [ ] Step 2: run → fix failures in CSS. Step 3: commit.

### Task 4: OG image, favicon PNG, base URL script

**Files:** Create `scripts/make-og-image.mjs`, `og-image.png`, `favicon.png`, `scripts/set-base-url.mjs`, `tests/base-url.spec.mjs`.

**Interfaces:** `node scripts/set-base-url.mjs <url> [--dir .]` replaces current base (read from canonical) in `index.html`, `robots.txt`, `sitemap.xml`; normalizes trailing slash; rejects non-http(s).

- [ ] Step 1: test — copy files into temp dir, run script with `https://me.github.io/repo` → all three files contain `https://me.github.io/repo/`, no marker left; rerun with another URL works (idempotent from canonical); invalid url exits non-zero.
- [ ] Step 2: FAIL → implement → PASS (incl. Task 1 meta og-file test). Commit.

### Task 5: Lighthouse CI, workflows, README

**Files:** `lighthouserc.cjs`, `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `README.md`.

- [ ] Step 1: lhci config: startServerCommand `node scripts/serve.mjs 4173`, url `http://localhost:4173/versalo-landing/`, 3 runs, assertions perf ≥ 0.95, a11y/BP/SEO ≥ 1 (minScore), chromePath from Playwright chromium.
- [ ] Step 2: run `npm run lhci` → record scores; fix and rerun until passing.
- [ ] Step 3: weight check: total of html+js+svg/png favicons < 100 KB.
- [ ] Step 4: README (what, tests, BASE_URL, deploy, assumptions). Commit.

### Task 6: Final verification
- [ ] `npm test` full output, `npm run lhci` scores, weight; report evidence.
