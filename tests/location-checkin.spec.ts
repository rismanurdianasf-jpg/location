import { test, expect } from '@playwright/test';

// ⚠️ CHANGE THESE to match the coordinates saved in your Sensors menu
const TEST_LOCATION = {
  latitude: 0.574082,   // ← your latitude
  longitude: 101.435080, // ← your longitude
};

test.describe('Pusaka location-based check-in automation', () => {
  test('sets geolocation, verifies map marker, submits presensi', async ({ page, context }) => {
    // 1. Grant geolocation permission and mock coordinates
    //    (this replaces the manual "Sensors tab" injection in DevTools)
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({
      latitude: TEST_LOCATION.latitude,
      longitude: TEST_LOCATION.longitude,
      accuracy: 100,
    });

    // 2. Go directly to the presence page — SSO will redirect to login
    await page.goto('https://pusaka-v3.kemenag.go.id/profile/presence');

    // 3. Wait for the login form and fill credentials
    //    PUSAKA uses NIP as the username
    const usernameInput = page.locator('input[name="email"]');
    const passwordInput = page.locator('input[name="password"]');

    await usernameInput.waitFor({ state: 'visible', timeout: 30_000 });
    await usernameInput.fill(process.env.TEST_USERNAME!); // NIP
    await passwordInput.fill(process.env.TEST_PASSWORD!);

    await page.locator('form button[type="submit"]').click();

    // 4. Wait for redirect back to the presence page after login
    await page.waitForURL(/\/profile\/presence/, { timeout: 60_000 });

    // 5. Wait for the Leaflet map to render
    const mapContainer = page.locator('.leaflet-container');
    await expect(mapContainer).toBeVisible({ timeout: 30_000 });

    // 6. Verify the marker is rendered on the map
    //    NOTE: Leaflet does NOT expose lat/lng in the DOM, so we can only
    //    assert visibility. The actual coordinate correctness is confirmed
    //    by the check-in result itself.
    const marker = page.locator('img.leaflet-marker-icon[alt="Marker"]');
    await expect(marker).toBeVisible({ timeout: 15_000 });

    // OPTIONAL: if your page exposes the Leaflet map instance globally
    // (e.g., window.map), uncomment the block below to verify exact coords.
    //
    // const latlng = await page.evaluate(() => {
    //   const map = (window as any).map;
    //   if (!map) return null;
    //   const ids = Object.keys(map._layers);
    //   for (const id of ids) {
    //     const layer = map._layers[id];
    //     if (layer.getLatLng) return layer.getLatLng();
    //   }
    //   return null;
    // });
    // expect(latlng).not.toBeNull();
    // expect(latlng.lat).toBeCloseTo(TEST_LOCATION.latitude, 3);
    // expect(latlng.lng).toBeCloseTo(TEST_LOCATION.longitude, 3);

    // 7. Determine current attendance state
    const alreadyCheckedInBtn = page.getByRole('button', { name: /sudah presensi hari ini/i });
    const attendanceButton = page.getByRole('button', { name: /presensi masuk|presensi|masuk/i });

    const alreadyCheckedIn = await alreadyCheckedInBtn.isVisible().catch(() => false);

    if (alreadyCheckedIn) {
      // Account has already checked in today — verify the state instead
      console.log('⚠️ Test account already checked in today — verifying state only.');
      await expect(alreadyCheckedInBtn).toBeDisabled();
    } else {
      // Submit the check-in
      await expect(attendanceButton).toBeEnabled({ timeout: 15_000 });
      await attendanceButton.click();

      // 8. Assert success — the button should switch to "already checked in"
      await expect(alreadyCheckedInBtn).toBeVisible({ timeout: 30_000 });
    }

    // 9. Optional: capture a screenshot for the report
    await page.screenshot({ path: 'test-results/presence-final.png', fullPage: true });
  });
});