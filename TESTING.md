# HOSHI browser and gameplay tests

The project uses Playwright to check the Boku no Hoshi game in Chromium, Firefox, and WebKit.

## Run locally

Requirements: Node.js 22+ and Python 3.

```sh
npm install
npx playwright install chromium firefox webkit
npm run test:e2e
```

Useful alternatives:

- `npm run test:e2e:headed` — watch the browser while tests run.
- `npm run test:e2e:ui` — use Playwright's interactive test runner.
- `npm run test:e2e:report` — open the most recent HTML report.

Playwright starts a local static server at `http://127.0.0.1:4173` automatically.

## What is covered

- Home page and stylesheet load.
- Home-to-difficulty navigation.
- A simulated chart starts, accepts a keyboard hit, updates score/accuracy, and reaches results.
- The leaderboard empty state renders.
- The home page does not overflow a 390px mobile viewport.

## Test isolation

Tests replace the Supabase client and OCO stream URL with deterministic test responses. A short generated WAV file is served locally for the audio request, and media playback time is controlled so gameplay assertions are repeatable. Tests do not write to the production Supabase project, count a real OCO stream, or use the production track audio.

The GitHub Actions workflow runs the same suite for pull requests into `main` and pushes to `main` or `test/**` branches. Reports and failure traces are uploaded as workflow artifacts.
