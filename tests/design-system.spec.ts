import { expect, test } from '@playwright/test';

test('direct design-system route shares a working, isolated board and token override', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('pageerror', error => consoleErrors.push(error.message));
  page.on('console', message => {
    // Chromium requests a favicon on the baseline workspace too.
    if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) consoleErrors.push(message.text());
  });

  await page.goto('/design-system');
  await expect(page.getByRole('heading', { name: 'Recruiter Workspace Design System' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Engineering rules' })).toBeVisible();

  const sandbox = page.locator('#playground');
  const shortlisted = sandbox.getByRole('region', { name: 'Shortlisted', exact: true });
  const screening = sandbox.getByRole('region', { name: 'Screening', exact: true });
  const theo = shortlisted.getByRole('article').filter({ hasText: 'Theo Bennett' });
  await expect(theo.getByText('Surprise')).toBeVisible();
  await theo.getByLabel('Actions for Theo Bennett').click();
  await theo.getByRole('checkbox', { name: 'Select Theo Bennett' }).check();
  await expect(sandbox.getByText('1 selected')).toBeVisible();
  await theo.getByRole('button', { name: 'Prioritize', exact: true }).click();
  await expect(theo.getByRole('img', { name: 'Priority candidate' })).toBeVisible();
  await theo.getByRole('combobox', { name: 'Move Theo Bennett' }).click();
  await page.getByRole('option', { name: 'Screening', exact: true }).click();
  await expect(screening.getByRole('article').filter({ hasText: 'Theo Bennett' }).getByText('Surprise')).toBeVisible();
  await sandbox.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(theo).toBeVisible();
  await sandbox.getByRole('button', { name: 'Reset playground' }).click();
  await expect(theo.getByRole('img', { name: 'Priority candidate' })).toHaveCount(0);

  const demo = page.locator('.ds-token-demo');
  const gap = page.getByRole('slider', { name: 'Control gap' });
  await expect(demo.locator('.card-title')).toHaveCSS('column-gap', '4px');
  await expect(demo.locator('.stage-badge')).toHaveCSS('column-gap', '6px');
  await gap.focus();
  await page.keyboard.press('End');
  await expect(demo.locator('.card-title')).toHaveCSS('column-gap', '24px');
  await expect(demo.locator('.stage-badge')).toHaveCSS('column-gap', '26px');
  await expect(sandbox.locator('.card-title').first()).toHaveCSS('column-gap', '4px');
  await page.getByRole('button', { name: 'Reset gap' }).click();
  await expect(demo.locator('.stage-badge')).toHaveCSS('column-gap', '6px');

  await page.getByRole('link', { name: 'Back to workspace' }).click();
  await page.getByRole('button', { name: 'Review candidates' }).click();
  await page.getByLabel('Search candidates').fill('Theo Bennett');
  await page.getByRole('button', { name: /^Theo Bennett/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Awaiting recruiter review');
  expect(consoleErrors).toEqual([]);
});

for (const width of [1440, 768, 390]) {
  test(`design system at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/design-system');
    await expect(page.getByRole('heading', { name: 'Recruiter Workspace Design System' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: info.outputPath('design-system.png'), fullPage: true });
  });
}

test('playground provides a live drop target and moves a card with the shared drag logic', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/design-system');
  const board = page.locator('#playground');
  const source = board.getByRole('button', { name: 'Drag Theo Bennett' });
  await source.scrollIntoViewIfNeeded();
  const target = board.getByRole('region', { name: 'Screening', exact: true });
  const from = (await source.boundingBox())!;
  const to = (await target.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + 55, { steps: 14 });
  await expect(target).toHaveClass(/drop-target/);
  await page.mouse.up();
  await expect(target.getByRole('button', { name: 'Theo Bennett', exact: true })).toBeVisible();
  await expect(target.getByRole('article').filter({ hasText: 'Theo Bennett' }).getByText('Surprise')).toBeVisible();
});
