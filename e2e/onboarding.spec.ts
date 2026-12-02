import { test, expect } from './fixtures';
import { ACME_SLUG, PROJECT, dataset, deployment, run } from './mock-api';

const HOME = `/w/${ACME_SLUG}`;
const PROJECT_BASE = `${HOME}/projects/${PROJECT}`;

test('a workspace with no project starts the guide at creating one', async ({ page, api }) => {
  api.project.status = 'pending_delete';
  await page.goto(HOME);
  const guide = page.getByTestId('guide');
  await expect(guide).toHaveAttribute('data-current', 'project');
  await expect(page.getByTestId('guide-step-workspace')).toHaveAttribute('data-state', 'done');
  await expect(page.getByTestId('guide-progress')).toHaveAttribute('data-done', '1');
  await expect(guide.getByTestId('guide-step-action')).toHaveAttribute('href', `${HOME}/projects/new`);
});

test('the guide follows the project from data to a live model', async ({ page, api }) => {
  await page.goto(HOME);
  await expect(page.getByTestId('guide')).toHaveAttribute('data-current', 'data');
  await expect(page.getByTestId('guide-step-action')).toHaveAttribute('href', `${PROJECT_BASE}/datasets`);

  dataset(api);
  await page.reload();
  await expect(page.getByTestId('guide')).toHaveAttribute('data-current', 'train');
  await expect(page.getByTestId('guide-step-action')).toHaveAttribute('href', `${PROJECT_BASE}/training/new`);

  const succeeded = run(api, 'succeeded');
  await page.reload();
  await expect(page.getByTestId('guide')).toHaveAttribute('data-current', 'deploy');
  await expect(page.getByTestId('guide-step-action')).toHaveAttribute('data-action', 'deployRun');

  deployment(api, 'active', succeeded.id);
  await page.reload();
  await expect(page.getByTestId('guide')).toHaveAttribute('data-current', 'done');
  await expect(page.getByTestId('guide-progress')).toHaveAttribute('data-done', '5');
  await expect(page.getByTestId('guide-try')).toHaveAttribute('href', `${PROJECT_BASE}/deployments`);
});

test('a running training run shows as in progress', async ({ page, api }) => {
  dataset(api);
  run(api, 'running');
  await page.goto(HOME);
  await expect(page.getByTestId('guide-step-train')).toHaveAttribute('data-state', 'active');
  await expect(page.getByTestId('guide-step-action')).toHaveAttribute('data-action', 'watchTraining');
});

test('hiding the guide lasts across reloads and the user menu brings it back', async ({ page }) => {
  await page.goto(HOME);
  await page.getByTestId('guide-hide').click();
  await expect(page.getByTestId('guide')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('shell-nav-overview')).toBeVisible();
  await expect(page.getByTestId('guide')).toHaveCount(0);

  await page.goto(`${HOME}/projects`);
  await page.getByTestId('user-menu').click();
  await page.getByTestId('user-menu-guide').click();
  await expect(page).toHaveURL(HOME);
  await expect(page.getByTestId('guide')).toBeVisible();
});

test('the pipeline names the next step', async ({ page, api }) => {
  await page.goto(PROJECT_BASE);
  await expect(page.getByTestId('pipeline-next-step')).toHaveAttribute('data-action', 'addData');
  await expect(page.getByTestId('pipeline-next')).toHaveAttribute('href', `${PROJECT_BASE}/datasets`);

  dataset(api);
  await page.reload();
  await expect(page.getByTestId('pipeline-next-step')).toHaveAttribute('data-action', 'startTraining');
  await page.getByTestId('pipeline-next').click();
  await expect(page).toHaveURL(`${PROJECT_BASE}/training/new`);
});

test('an empty run list offers to start training', async ({ page }) => {
  await page.goto(`${PROJECT_BASE}/training`);
  await expect(page.getByTestId('training-list-empty-new')).toHaveAttribute('href', `${PROJECT_BASE}/training/new`);
});

test('show me walks to the datasets tab, then rings the import button and ends when it is pressed', async ({ page }) => {
  await page.goto(HOME);
  await page.getByTestId('guide-step-tour').click();
  const tour = page.getByTestId('tour');
  await expect(page).toHaveURL(PROJECT_BASE);
  await expect(tour).toHaveAttribute('data-step', 'data-where');
  await expect(page.getByTestId('tour-spotlight')).toBeVisible();

  await page.getByTestId('tour-next').click();
  await expect(page).toHaveURL(`${PROJECT_BASE}/datasets`);
  await expect(tour).toHaveAttribute('data-step', 'data-what');
  await page.getByTestId('tour-back').click();
  await expect(page).toHaveURL(PROJECT_BASE);
  await expect(tour).toHaveAttribute('data-step', 'data-where');

  // Pressing the ringed control itself moves on, and on the last stop it ends the tour and does its job.
  await page.getByTestId('project-tab-datasets').click();
  await expect(tour).toHaveAttribute('data-step', 'data-what');
  await page.getByTestId('datasets-import-empty').click();
  await expect(tour).toHaveCount(0);
  await expect(page).toHaveURL(`${PROJECT_BASE}/datasets/imports/new`);
});

test('show me for a first project starts at the sidebar, and Escape closes it', async ({ page, api }) => {
  api.project.status = 'pending_delete';
  await page.goto(HOME);
  await page.getByTestId('guide-step-tour').click();
  const tour = page.getByTestId('tour');
  await expect(tour).toHaveAttribute('data-step', 'project-where');
  await page.getByTestId('shell-nav-projects').click();
  await expect(page).toHaveURL(`${HOME}/projects`);
  await expect(tour).toHaveAttribute('data-step', 'project-what');
  await page.keyboard.press('Escape');
  await expect(tour).toHaveCount(0);
});
