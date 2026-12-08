import { expect, test } from '@playwright/test';

test('comparison filter narrows assessment rows and retains candidate headers', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Review candidates' }).click();
  await page.getByRole('checkbox', { name: 'Select Theo Bennett' }).check();
  await page.getByRole('checkbox', { name: 'Select Maya Chen' }).check();
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('columnheader', { name: /Theo Bennett/ })).toContainText('Surprise');
  await expect(dialog.getByRole('columnheader', { name: /Maya Chen/ })).toContainText('6 years');
  await expect(dialog.getByRole('rowheader', { name: /Figma/ })).toBeVisible();
  await dialog.getByLabel('Show differences only').check();
  await expect(dialog.getByRole('rowheader', { name: /Figma/ })).toHaveCount(0);
  await expect(dialog.getByRole('rowheader', { name: /B2B SaaS/ })).toBeVisible();
  await expect(dialog.getByRole('columnheader', { name: /Theo Bennett/ })).toHaveCSS('position', 'sticky');
});

test('touch pipeline selection stays discoverable in the card menu', async ({ browser }, info) => {
  const page = await browser.newPage({ baseURL: String(info.project.use.baseURL), viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Mobile job navigation' }).getByRole('button', { name: 'Pipeline' }).tap();
    const card = page.getByRole('article').filter({ hasText: 'Maya Chen' });
    await expect(card.getByRole('combobox', { name: 'Move Maya Chen' })).toBeHidden();
    await card.getByLabel('Actions for Maya Chen', { exact: true }).tap();
    await card.getByRole('checkbox', { name: 'Select Maya Chen' }).tap();
    await expect(page.getByText('1 selected')).toBeVisible();
    await page.getByRole('combobox', { name: 'Move selected candidates' }).tap();
    await page.getByRole('option', { name: 'Screening', exact: true }).tap();
    await expect(page.getByRole('region', { name: 'Screening', exact: true }).getByRole('button', { name: 'Maya Chen', exact: true })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  } finally { await page.close(); }
});

test('dragging near the right board edge scrolls horizontally', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Selected job', exact: true }).getByRole('button', { name: 'Hiring Pipeline' }).click();
  const board = page.getByLabel('Recruitment board', { exact: true });
  const drag = page.getByRole('button', { name: 'Drag Maya Chen' });
  await expect(drag).toBeVisible();
  const from = (await drag.boundingBox())!;
  const bounds = (await board.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width - 18, bounds.y + 75, { steps: 20 });
  await expect.poll(() => board.evaluate(element => element.scrollLeft)).toBeGreaterThan(10);
  await page.keyboard.press('Escape');
  await page.mouse.up();
});
