# Location Check-in Automation

Playwright test that mocks geolocation, verifies the map marker, and submits a check-in.
Runs in GitHub Actions — no need to keep your laptop on.

## Local setup
1. `npm install`
2. `npx playwright install chromium`
3. Copy `.env.test.example` to `.env.test` and fill in values.
4. `npm run test:headed` to watch it run.

## First run tips
- Update `TEST_LOCATION` in `tests/location-checkin.spec.ts` to your Sensors menu coordinates.
- Update `#map-container` and `.map-marker` selectors to match your site's DOM.
- If your marker isn't a DOM element, expose coordinates via `window` or read them with `page.evaluate()`.

## GitHub setup
1. Push this repo to GitHub.
2. Add secrets in Settings → Secrets and variables → Actions:
   - `BASE_URL`
   - `TEST_EMAIL`
   - `TEST_PASSWORD`
3. The workflow runs on push to `main`, nightly at 03:00 UTC, and manually via "Run workflow".
