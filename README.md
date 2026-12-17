# Versalo – landing page

One-page landing for **Versalo**, a fictional Shopify app that translates a store into 30 languages in one click. It's for Shopify store owners. It's a static site: plain HTML, inline CSS, and about 2 KB of deferred vanilla JS. No framework, web fonts, CDN, or third-party scripts.

| File | Purpose |
| --- | --- |
| `index.html` | The page, with critical CSS inline |
| `main.js` | Signup form validation and the `generate_lead` dataLayer push |
| `og-image.png` | 1200×630 social preview image (regenerate with `npm run make-images`) |
| `favicon.svg`, `favicon.png` | SVG favicon and a 180×180 PNG touch icon |
| `robots.txt`, `sitemap.xml` | Crawl hints |
| `scripts/serve.mjs` | Local static server that mounts the site at `/versalo-landing/`, like GitHub Pages |
| `scripts/set-base-url.mjs` | Sets the absolute site URL (see below) |
| `tests/` | Playwright + axe tests |
| `lighthouserc.cjs` | Lighthouse CI config (mobile) |

## Run it locally

```bash
npm ci
npx playwright install chromium
npm run serve          # http://localhost:4173/versalo-landing/
```

## Tests

```bash
npm test               # Playwright + @axe-core/playwright (starts the server itself)
npm run lhci           # Lighthouse CI, mobile preset, 3 runs
```

The Playwright tests cover:

- **Content:** the exact h1, the 3 benefit blocks, Starter at $19/month, and the pricing button scrolling to the form.
- **Form:** field errors for an empty or whitespace-only name and for invalid emails. The ARIA attributes are set and focus moves to the first invalid field. A valid submit doesn't reload the page and pushes exactly one `generate_lead` entry, even on a double click or double submit.
- **Head:** all meta tags are present, the og image is a real 1200×630 PNG, and the absolute URLs share one base.
- **Layout:** no horizontal scroll at 320, 390 and 1440 px, including at 320 px with 200% text size.
- **Accessibility:** axe finds zero violations in light and dark themes and in the error and success states.
- **Keyboard and touch:** the tab order, Enter to submit, the skip link, visible focus outlines and 44 px touch targets.
- **Budget:** the page weighs under 100 KB, excluding the og image.

Lighthouse fails the run if the mobile Performance score is below 95, or if Accessibility, Best Practices or SEO is below 100.

## Setting BASE_URL

The canonical link, `og:url`, `og:image`, `twitter:image`, `robots.txt` and `sitemap.xml` need absolute URLs. The repo ships with one placeholder base in all of them:

```
https://BASE_URL.example/versalo-landing/
```

Set it to your GitHub Pages URL with:

```bash
npm run set-base-url -- https://<user>.github.io/<repo>/
```

The script replaces the current base in all three files and adds the trailing slash if it's missing. It reads the current base from the canonical link, so you can run it again to change the URL. Commit the result if you want the real URL in the repo.

You don't have to run it by hand, though. The deploy workflow sets it automatically when it builds the site. It uses the repository variable `BASE_URL` if you set one (Settings → Secrets and variables → Actions → Variables). Otherwise it uses the repo's own Pages URL.

## Deploy to GitHub Pages

1. Push the repo to GitHub with `main` as the default branch.
2. In Settings → Pages, set Source to **GitHub Actions**.
3. Optional: set the `BASE_URL` repository variable, for example `https://<user>.github.io/<repo>/`.
4. Push to `main`.

`.github/workflows/deploy.yml` first runs the full CI (tests and Lighthouse). It then copies the public files into `_site/`, sets the base URL, checks that no placeholder is left, and publishes to Pages.

All asset paths in the page are relative, so it works under a project subpath like `/<repo>/`.

`.github/workflows/ci.yml` runs on pull requests and on pushes to any other branch.

## Assumptions

- **Email validation:** the email is trimmed first, then checked against `^[^\s@]+@[^\s@]+\.[^\s@]+$`. A name is valid if it has any non-whitespace character.
- **No backend:** the form sends nothing anywhere. On a valid submit it runs `window.dataLayer.push({event: "generate_lead", plan: "starter"})` once, hides the form and shows a thank-you message. `window.dataLayer` is created in an inline script at the top of `<head>`, and no tag manager is loaded.
- **Copy:** the copy is in English only. The product, its numbers (2,000 products in about 40 minutes, new products translated within 10 minutes) and the company are fictional.
- **robots.txt:** crawlers only read `robots.txt` at the domain root. On a project site (`user.github.io/repo/`) the file is there for completeness. It takes effect only if the site is served from a domain root.
- **og-image.png:** the image is generated from HTML by `scripts/make-og-image.mjs` and committed. Its text uses the system font of the machine that generated it.
