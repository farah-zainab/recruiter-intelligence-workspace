import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { classify, seedWorkspace } from '../src/domain';
import type { Evidence } from '../src/domain';
import { fictionalCv } from '../src/fictionalCv';

const roleNav = (page: Page) => page.getByRole('navigation', { name: 'Selected job', exact: true });
async function choose(page: Page, name: string, value: string) {
  await page.getByRole('combobox', { name, exact: true }).click();
  await page.getByRole('option', { name: value, exact: true }).click();
}

test('classification distinguishes essential, negotiable, unknown and optional evidence', () => {
  const job = seedWorkspace().jobs[0];
  const base = job.candidates[0];
  const notMet: Evidence = { state: 'Not met', source: 'Documented', excerpt: 'A documented non-match.' };
  expect(classify({ ...base, evidence: { ...base.evidence, figma: notMet } }, job.criteria)).toBe('Low alignment');
  expect(classify({ ...base, evidence: { ...base.evidence, figma: { ...notMet, source: 'Claimed' } } }, job.criteria)).toBe('Needs clarification');
  const thresholds = job.criteria.map(item => item.id === 'experience' ? { ...item, minYears: 10 } : item);
  expect(classify(base, thresholds)).toBe('Low alignment');
  expect(classify({ ...base, evidence: { ...base.evidence, experience: { ...base.evidence.experience, equivalent: 'Documented equivalent cross-functional ownership.' } } }, thresholds)).toBe('Surprise');
  expect(classify({ ...base, evidence: { ...base.evidence, saas: { ...notMet, state: 'Unknown' } } }, job.criteria)).toBe('Needs clarification');
  expect(classify({ ...base, evidence: { ...base.evidence, react: notMet, german: notMet } }, job.criteria)).toBe('Qualified');
});

test('compare across filters and correct candidate evidence without moving the candidate', async ({ page }, info) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Review candidates' }).click();
  await page.getByRole('checkbox', { name: 'Select Theo Bennett' }).check();
  await page.getByLabel('Search candidates').fill('Maya Chen');
  await expect(page.getByText(/1 hidden by filters/)).toBeVisible();
  await page.getByRole('checkbox', { name: 'Select Maya Chen' }).check();
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('columnheader', { name: /Theo Bennett/ })).toBeVisible();
  await expect(dialog.getByRole('rowheader', { name: /^Figma/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByLabel('Search candidates').fill('Theo Bennett');
  await page.getByRole('button', { name: /^Theo Bennett/ }).click();
  await expect(dialog.getByText(/comparable multi-role workflows/)).toBeVisible();
  await expect(dialog.getByText(/compare with direct experience in B2B SaaS/)).toBeVisible();
  await expect(dialog.locator('.modal-body')).toHaveCSS('opacity', '1');
  await page.screenshot({ path: info.outputPath('surprise-overview.png') });
  await dialog.getByRole('button', { name: 'Shortlist candidate' }).click();
  await dialog.getByRole('button', { name: 'Evidence' }).click();
  await page.screenshot({ path: info.outputPath('evidence.png') });
  await dialog.getByRole('button', { name: 'Correct B2B SaaS' }).click();
  await choose(page, 'Assessment state', 'Met');
  await dialog.getByLabel('Evidence', { exact: true }).fill('Fictional example dated and reviewed by the recruiter.');
  await dialog.getByLabel('Correction reason').fill('Portfolio demonstration correction');
  await dialog.getByRole('button', { name: 'Save correction' }).click();
  await dialog.getByText('Correction history').click();
  await expect(dialog.getByText(/Portfolio demonstration correction/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Overview' }).click();
  await expect(dialog.locator('.detail-pool')).toContainText('Qualified');
  await expect(dialog.getByRole('button', { name: 'Shortlisted' })).toBeDisabled();
});

test('pipeline handles pointer drag, keyboard menu movement, undo and custom stages', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await roleNav(page).getByRole('button', { name: 'Hiring Pipeline' }).click();
  const shortlisted = page.getByRole('region', { name: 'Shortlisted', exact: true });
  const screening = page.getByRole('region', { name: 'Screening', exact: true });
  await expect(shortlisted.getByRole('button', { name: 'Maya Chen', exact: true })).toBeVisible();
  const from = (await shortlisted.getByRole('button', { name: 'Drag Maya Chen' }).boundingBox())!;
  const to = (await screening.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + 30, to.y + 55, { steps: 14 });
  await page.mouse.up();
  await expect(screening.getByRole('button', { name: 'Maya Chen', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(shortlisted.getByRole('button', { name: 'Maya Chen', exact: true })).toBeVisible();
  await shortlisted.getByLabel('Actions for Maya Chen', { exact: true }).click();
  const move = shortlisted.getByRole('combobox', { name: 'Move Maya Chen' });
  await move.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(screening.getByRole('button', { name: 'Maya Chen', exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('pipeline.png') });
  await page.getByRole('button', { name: 'Manage stages' }).click();
  await page.getByLabel('New stage name').fill('Portfolio review');
  await page.getByRole('button', { name: 'Add stage' }).click();
  await page.getByRole('button', { name: 'Move Portfolio review earlier' }).click();
  const stage = page.getByLabel('Stage name: Portfolio review');
  await stage.fill('Portfolio screen');
  await stage.press('Enter');
  await expect(page.getByLabel('Stage name: Portfolio screen')).toBeVisible();
  await page.keyboard.press('Escape');
  await screening.getByLabel('Actions for Maya Chen', { exact: true }).click();
  await choose(page, 'Move Maya Chen', 'Portfolio screen');
  await page.getByRole('button', { name: 'Manage stages' }).click();
  await page.getByLabel('Stage name: Portfolio screen').locator('..').getByRole('button', { name: 'Remove' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', { name: 'Portfolio screen' })).toHaveCount(0);
  await roleNav(page).getByRole('button', { name: 'Candidates' }).click();
  await page.getByLabel('Search candidates').fill('Maya Chen');
  await expect(page.getByRole('button', { name: /^Maya Chen/ })).toContainText('Senior Product Designer');
  await expect(page.getByRole('button', { name: /^Maya Chen/ })).not.toContainText('Portfolio screen');
});

test('interview capacity, reserves and shared pipeline', async ({ page }, info) => {
  await page.goto('/');
  await roleNav(page).getByRole('button', { name: 'Interviews' }).click();
  await page.getByLabel('Maximum interviews').fill('1');
  await choose(page, 'Interview candidate', 'Theo Bennett');
  await page.getByRole('button', { name: 'Allocate interview' }).click();
  await expect(page.getByText(/Interview capacity reached/)).toBeVisible();
  await choose(page, 'Interview candidate', 'Maya Chen');
  await expect(page.getByRole('button', { name: 'Allocate interview' })).toBeDisabled();
  await page.getByRole('button', { name: 'Add to reserves' }).click();
  await expect(page.getByRole('button', { name: 'Maya Chen', exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('interviews.png') });
  await roleNav(page).getByRole('button', { name: 'Hiring Pipeline' }).click();
  await expect(page.getByRole('region', { name: 'Interview 1', exact: true }).getByRole('button', { name: 'Theo Bennett', exact: true })).toBeVisible();
  await page.getByLabel('Actions for Theo Bennett', { exact: true }).click();
  await choose(page, 'Move Theo Bennett', 'Screening');
  await roleNav(page).getByRole('button', { name: 'Interviews' }).click();
  await expect(page.getByText('No interviews allocated')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Maya Chen', exact: true })).toBeVisible();
});

test('PDF text extraction, canvas preview, duplicates, failures and persisted files', async ({ page }) => {
  await page.goto('/');
  await roleNav(page).getByRole('button', { name: 'Applications' }).click();
  await page.getByRole('button', { name: 'Import fictional samples' }).click();
  await expect(page.getByText('3 / 3 processed')).toBeVisible();
  const row = page.getByRole('article').filter({ hasText: 'rowan-vale.pdf' });
  await expect(row.getByText(/Ready · Text extracted from 1 page/)).toBeVisible();
  await row.getByRole('button', { name: 'Review candidate' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Rowan Vale' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Evidence' }).click();
  await expect(dialog.getByText('Designed checkout prototypes and component variants.')).toBeVisible();
  await dialog.getByRole('button', { name: 'CV' }).click();
  await expect(dialog.getByText('Page 1 of 1')).toBeVisible();
  await expect.poll(() => dialog.locator('canvas').evaluate(canvas => (canvas as HTMLCanvasElement).width)).toBeGreaterThan(300);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Import fictional samples' }).click();
  await expect(page.getByText('6 / 6 processed')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Import anyway' })).toHaveCount(3);
  await page.getByLabel('Upload PDFs').setInputFiles({ name: 'invalid.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a PDF') });
  await expect(page.getByText(/Failed · Choose a valid PDF/)).toBeVisible();
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
  await page.reload();
  await roleNav(page).getByRole('button', { name: 'Applications' }).click();
  await expect(page.getByText('7 / 7 processed')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry', exact: true })).toHaveCount(1);
});

test('mobile board and reduced-motion review', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Mobile job navigation' }).getByRole('button', { name: 'Pipeline' }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: info.outputPath('mobile-board.png') });
  await page.getByRole('button', { name: 'Maya Chen', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.modal-body')).toHaveCSS('transform', 'none');
  await expect(dialog.locator('.modal-body')).toHaveCSS('opacity', '1');
  expect((await dialog.boundingBox())?.width).toBe(390);
});

test('a PDF without extractable text is queued for manual review', async ({ page }) => {
  const fixture = await fictionalCv('Blank Sample', []).text();
  const blank = fixture.replace(/stream\n([\s\S]*?)\nendstream/, (_, stream: string) => 'stream\n' + ' '.repeat(stream.length) + '\nendstream');
  await page.goto('/');
  await roleNav(page).getByRole('button', { name: 'Applications' }).click();
  await page.getByLabel('Upload PDFs').setInputFiles({ name: 'blank-sample.pdf', mimeType: 'application/pdf', buffer: Buffer.from(blank) });
  await expect(page.getByText(/No extractable text. Manual review or OCR required./)).toBeVisible();
  await page.getByRole('button', { name: 'Review candidate' }).click();
  await expect(page.getByRole('dialog').locator('.detail-pool')).toContainText('Needs clarification');
});
