import { test, expect } from './fixtures';
import { ACME, ACME_SLUG, LEGAL_VERSION } from './mock-api';

test('a write blocked by updated terms accepts them and retries once', async ({ page, api }) => {
  api.requireConsent = true;
  await page.goto(`/w/${ACME_SLUG}/settings`);
  await page.getByTestId('settings-name').fill('Renamed Co');
  await page.getByTestId('settings-save').click();

  await expect(page.getByTestId('consent-dialog')).toBeVisible();
  await expect(page.getByTestId('consent-document-terms')).toHaveAttribute('data-version', LEGAL_VERSION);
  await expect(page.getByTestId('consent-document-privacy')).toHaveAttribute('data-version', LEGAL_VERSION);
  await expect(page.getByTestId('consent-link-terms')).toHaveAttribute('href', '/legal/terms');
  await expect(page.getByTestId('consent-link-privacy')).toHaveAttribute('href', '/legal/privacy');
  await expect(page.getByTestId('consent-confirm')).toBeDisabled();

  await page.getByTestId('consent-accept-terms').click();
  await expect(page.getByTestId('consent-confirm')).toBeDisabled();
  await page.getByTestId('consent-accept-privacy').click();
  await expect(page.getByTestId('consent-confirm')).toBeEnabled();
  await page.getByTestId('consent-confirm').click();

  await expect(page.getByTestId('consent-dialog')).toHaveCount(0);
  await expect.poll(() => api.workspaces[0].name).toBe('Renamed Co');
  expect(api.requireConsent).toBe(false);
  expect(api.tenantConsents[ACME]).toEqual([
    { kind: 'terms', version: LEGAL_VERSION },
    { kind: 'privacy', version: LEGAL_VERSION },
  ]);
});
