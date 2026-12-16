import { expect, test } from './fixtures';
import { ACME_SLUG, PROJECT, SIDE_SLUG } from './mock-api';

test('owner opens the audit log and pages through entries', async ({ page, api }) => {
  api.pageSize = 2;
  await page.goto(`/w/${ACME_SLUG}`);
  await page.getByTestId('shell-nav-audit').click();
  await expect(page).toHaveURL(new RegExp(`/w/${ACME_SLUG}/audit$`));
  await expect(page.getByTestId('audit-row')).toHaveCount(2);

  const first = page.getByTestId('audit-row').nth(0);
  await expect(first).toHaveAttribute('data-action', 'invite');
  await expect(first).toHaveAttribute('data-entity', 'tenant_invitation');
  await expect(first).toHaveAttribute('data-actor', 'me');
  await expect(first).toHaveAttribute('data-project', '');

  await page.getByTestId('audit-load-more').click();
  await expect(page.getByTestId('audit-row')).toHaveCount(3);
  await expect(page.getByTestId('audit-load-more')).toHaveCount(0);
  const second = page.getByTestId('audit-row').nth(1);
  await expect(second).toHaveAttribute('data-action', 'import_committed');
  await expect(second).toHaveAttribute('data-entity', 'dataset_import');
  await expect(second).toHaveAttribute('data-actor', 'system');
  await expect(second).toHaveAttribute('data-project', PROJECT);
});

test('an empty workspace shows the audit empty state', async ({ page, api }) => {
  api.audit = [];
  await page.goto(`/w/${ACME_SLUG}/audit`);
  await expect(page.getByTestId('audit-empty')).toBeVisible();
  await expect(page.getByTestId('audit-row')).toHaveCount(0);
});

test('audit read failure shows an error and retry recovers', async ({ page, api }) => {
  api.failAudit = true;
  await page.goto(`/w/${ACME_SLUG}/audit`);
  await expect(page.getByTestId('audit-error')).toBeVisible();
  api.failAudit = false;
  await page.getByTestId('audit-error').getByRole('button').click();
  await expect(page.getByTestId('audit-row')).toHaveCount(3);
});

test('members cannot open the audit log', async ({ page }) => {
  await page.goto(`/w/${SIDE_SLUG}`);
  await expect(page.getByTestId('shell-nav-audit')).toHaveCount(0);
  await page.goto(`/w/${SIDE_SLUG}/audit`);
  await expect(page.getByTestId('state-screen')).toBeVisible();
  await expect(page.getByTestId('audit-page')).toHaveCount(0);
});
