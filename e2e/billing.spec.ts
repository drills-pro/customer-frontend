import { ACME_SLUG, SIDE_SLUG } from './mock-api';
import { expect, test } from './fixtures';

const BILLING_PAGE = `/w/${ACME_SLUG}/billing`;

test.beforeEach(async ({ page }) => {
  await page.route('https://billing.test/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>billing</title>' }),
  );
});

test('free workspace shows remaining GPU minutes, meter estimates and starts checkout', async ({ page, api }) => {
  await page.goto(BILLING_PAGE);
  await expect(page.getByTestId('billing-page')).toBeVisible();
  await expect(page.getByTestId('billing-plan')).toHaveAttribute('data-plan', 'free');
  await expect(page.getByTestId('billing-state')).toHaveAttribute('data-state', 'free');
  await expect(page.getByTestId('billing-gpu-remaining')).toHaveAttribute('data-minutes', '90');
  await expect(page.getByTestId('billing-meter-train_gpu_seconds')).toHaveAttribute('data-quantity', '600');
  await expect(page.getByTestId('billing-meter-train_gpu_seconds')).toHaveAttribute('data-reported', 'true');
  await expect(page.getByTestId('billing-meter-predictions')).toHaveAttribute('data-reported', 'false');
  await expect(page.getByTestId('shell-nav-billing')).toBeVisible();

  await page.getByTestId('billing-upgrade').click();
  await expect.poll(() => api.checkoutCalls).toBe(1);
  expect(api.portalCalls).toBe(0);
});

test('active Pro workspace shows the platform fee and opens the portal', async ({ page, api }) => {
  api.billing = {
    ...api.billing,
    plan_tier: 'pro',
    state: 'active',
    active_members: 2,
    platform_fee_usd: '18',
    gpu_minutes_remaining: null,
    estimated_total_usd: '18.7193',
  };
  await page.goto(BILLING_PAGE);
  await expect(page.getByTestId('billing-plan')).toHaveAttribute('data-plan', 'pro');
  await expect(page.getByTestId('billing-state')).toHaveAttribute('data-state', 'active');
  await expect(page.getByTestId('billing-platform-fee')).toHaveAttribute('data-usd', '18');
  await expect(page.getByTestId('billing-manage')).toBeVisible();
  await expect(page.getByTestId('billing-upgrade')).toHaveCount(0);

  await page.getByTestId('billing-manage').click();
  await expect.poll(() => api.portalCalls).toBe(1);
  expect(api.checkoutCalls).toBe(0);
});

test('past due Pro workspace shows the shell banner', async ({ page, api }) => {
  api.billing = {
    ...api.billing,
    plan_tier: 'pro',
    state: 'past_due',
    active_members: 1,
    platform_fee_usd: '9',
    gpu_minutes_remaining: null,
  };
  await page.goto(`/w/${ACME_SLUG}`);
  await expect(page.getByTestId('billing-past-due-banner')).toBeVisible();
  await page.goto(BILLING_PAGE);
  await expect(page.getByTestId('billing-state')).toHaveAttribute('data-state', 'past_due');
  await expect(page.getByTestId('billing-past-due-banner')).toBeVisible();
});

test('a member cannot open the billing screen', async ({ page }) => {
  await page.goto(`/w/${SIDE_SLUG}/billing`);
  await expect(page.getByTestId('state-screen')).toBeVisible();
  await expect(page.getByTestId('shell-nav-billing')).toHaveCount(0);
  await expect(page.getByTestId('billing-page')).toHaveCount(0);
});
