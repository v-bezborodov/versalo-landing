// Lighthouse CI: default (mobile) form factor and throttling, Playwright's Chromium.
const { chromium } = require('playwright-core');

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'node scripts/serve.mjs 4173',
      startServerReadyPattern: 'Serving on',
      url: ['http://localhost:4173/versalo-landing/'],
      numberOfRuns: 3,
      chromePath: process.env.CHROME_PATH || chromium.executablePath(),
      settings: { chromeFlags: '--no-sandbox --headless=new' },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
        'categories:accessibility': ['error', { minScore: 1, aggregationMethod: 'median-run' }],
        'categories:best-practices': ['error', { minScore: 1, aggregationMethod: 'median-run' }],
        'categories:seo': ['error', { minScore: 1, aggregationMethod: 'median-run' }],
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci/reports' },
  },
};
