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
  await page.getByRole('listbox', { name: 'Move Theo Bennett' }).getByRole('option', { name: 'Screening', exact: true }).click();
  await expect(screening.getByRole('article').filter({ hasText: 'Theo Bennett' }).getByText('Surprise')).toBeVisible();
  await sandbox.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(theo).toBeVisible();
  await sandbox.getByRole('button', { name: 'Reset playground' }).click();
  await expect(theo.getByRole('img', { name: 'Priority candidate' })).toHaveCount(0);

  const demo = page.locator('.ds-token-demo');
  const original = page.locator('.ds-gap-panel').filter({ has: page.getByRole('heading', { name: /^Original/ }) });
  const gap = page.getByRole('slider', { name: 'Control gap' });
  await expect(demo.locator('.card-title')).toHaveCSS('column-gap', '4px');
  await expect(demo.locator('.stage-badge')).toHaveCSS('column-gap', '6px');
  await gap.focus();
  await page.keyboard.press('End');
  await expect(demo.locator('.card-title')).toHaveCSS('column-gap', '24px');
  await expect(demo.locator('.stage-badge')).toHaveCSS('column-gap', '26px');
  await expect(original.locator('.card-title')).toHaveCSS('column-gap', '4px');
  await expect(original.locator('.stage-badge')).toHaveCSS('column-gap', '6px');
  await expect(page.getByText('--board-control-gap: 24px;', { exact: false })).toBeVisible();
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

test('validates editable CSS, corrects the example and resets the sandbox', async ({ page }) => {
  await page.goto('/design-system#engineering-rules');
  const css = page.getByLabel('Example CSS');
  const run = page.getByRole('button', { name: 'Run validation' });
  const result = page.getByRole('status', { name: 'Validation results' });
  await run.click();
  await expect(result).toContainText('Line 2 · #f4f4f4');
  await page.getByRole('button', { name: 'Use surface token' }).click();
  await expect(css).toHaveValue(/var\(--board-card-surface\)/);
  await run.click();
  await expect(result).toContainText('Passed');
  await css.fill('/* #abc */\n#face {\n  color: #abc;\n}');
  await run.click();
  await expect(result).toContainText('Line 3 · #abc');
  await expect(result).toContainText('1 hard-coded color');
  await page.getByRole('button', { name: 'Reset example' }).click();
  await expect(result).toBeEmpty();
  await expect(css).toHaveValue(/#f4f4f4/);
});

test('component controls update distinct production previews and navigation tracks the anchor', async ({ page }) => {
  await page.goto('/design-system');
  const link = page.getByRole('link', { name: 'Components' });
  await link.click();
  await expect(link).toHaveAttribute('aria-current', 'location');
  const card = page.locator('[aria-label="CandidateCard preview"] .pipeline-card');
  const badge = page.locator('[aria-label="StageBadge preview"] .stage-badge');
  const pool = page.locator('[aria-label="PoolLabel preview"]');
  await page.getByLabel('Classification', { exact: true }).selectOption('Qualified');
  await page.getByRole('checkbox', { name: 'Selected', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Priority', exact: true }).uncheck();
  await expect(card).toHaveClass(/marked/);
  await expect(card.getByText('Qualified')).toBeVisible();
  await expect(card.getByRole('img', { name: 'Priority candidate' })).toHaveCount(0);
  await page.getByLabel('Stage palette').selectOption({ label: 'Shortlisted' });
  await expect(badge).toHaveClass(/stage-0/);
  await page.getByLabel('Custom stage label').fill('Portfolio review');
  await expect(badge).toHaveText('Portfolio review');
  await page.getByLabel('Pool variant').selectOption('Surprise');
  await expect(pool.getByText('Surprise')).toBeVisible();
  await expect(card.getByText('Qualified')).toBeVisible();
  await expect(badge).toHaveText('Portfolio review');
  const move = page.getByRole('combobox', { name: 'Move fictional example' });
  await move.focus();
  await move.scrollIntoViewIfNeeded();
  await move.press('ArrowDown');
  await move.press('ArrowDown');
  await move.press('ArrowDown');
  await move.press('ArrowDown');
  await move.press('Enter');
  await expect(page.locator('.ds-control-example').getByRole('status')).toHaveText('Screening');
  await expect(page.locator('#playground').getByRole('region', { name: 'Shortlisted', exact: true }).getByText('Theo Bennett')).toBeVisible();
});
