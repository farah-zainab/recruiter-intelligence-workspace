import { expect, test } from '@playwright/test';
import { classify, poolCounts, seedWorkspace } from '../src/domain';

test('seeded pools derive from job evidence', () => {
  const job = seedWorkspace().jobs[0];
  expect(job.candidates).toHaveLength(350);
  expect(new Set(job.candidates.map(item => item.name)).size).toBe(350);
  expect(poolCounts(job)).toEqual({ Qualified: 108, Surprise: 42, 'Needs clarification': 76, 'Low alignment': 124 });
  const surprise = job.candidates.find(candidate => classify(candidate, job.criteria) === 'Surprise')!;
  expect(classify({ ...surprise, evidence: { ...surprise.evidence, figma: { state: 'Unknown', source: 'Claimed', excerpt: '' } } }, job.criteria)).toBe('Needs clarification');
});

test('filter, inspect, shortlist, preview criteria and retain a decision after reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Job Overview' })).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '1');
  await page.getByRole('button', { name: 'View Surprise candidates, 42' }).click();
  await expect(page.getByRole('button', { name: 'Surprise', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByLabel('Search candidates').fill('Theo');
  await expect(page.getByRole('button', { name: /^Theo Bennett/ })).toBeVisible();
  await page.getByRole('button', { name: /^Theo Bennett/ }).click();
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByRole('heading', { name: 'Theo Bennett' })).toBeVisible();
  await drawer.getByRole('button', { name: 'Evidence' }).click();
  await expect(drawer.getByText('Figma', { exact: true })).toBeVisible();
  await drawer.getByRole('button', { name: 'CV' }).click();
  await expect(drawer.getByText(/Synthetic CV extract/)).toBeVisible();
  await drawer.getByRole('button', { name: 'Shortlist candidate' }).click();
  await expect(drawer.getByRole('button', { name: 'Shortlisted' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(page.getByRole('button', { name: /^Theo Bennett/ })).toBeFocused();
  await page.getByRole('navigation', { name: 'Selected job', exact: true }).getByRole('button', { name: 'Hiring Criteria' }).click();
  await page.getByRole('combobox', { name: 'Priority 2' }).click();
  await page.getByRole('option', { name: 'Optional', exact: true }).click();
  await page.getByRole('button', { name: 'Preview impact' }).click();
  await expect(page.getByRole('dialog')).toContainText('change pools');
  await page.getByRole('button', { name: 'Back to draft' }).click();
  await expect(page.getByRole('combobox', { name: 'Priority 2' })).toContainText('Optional');
  await page.getByRole('button', { name: 'Preview impact' }).click();
  await page.getByRole('button', { name: 'Apply criteria' }).click();
  await expect(page.getByRole('status')).toContainText('Hiring criteria applied');
  await expect.poll(() => page.evaluate(async () => {
    return await new Promise(resolve => {
      const open = indexedDB.open('recruiter-intelligence-workspace', 1);
      open.onsuccess = () => {
        const db = open.result;
        const read = db.transaction('workspace').objectStore('workspace').get('current');
        read.onsuccess = () => { resolve(read.result.jobs[0].criteria[1].priority); db.close(); };
      };
    });
  })).toBe('Optional');
  await page.reload();
  await page.getByRole('button', { name: 'Review candidates' }).click();
  await page.getByLabel('Search candidates').fill('Theo Bennett');
  await expect(page.getByRole('button', { name: /^Theo Bennett/ })).toContainText('Shortlisted');
});

test('create isolated role, navigate pass 02 screens and reset', async ({ page }) => {
  await page.goto('/');
  const workspace = page.getByRole('navigation', { name: 'Workspace', exact: true });
  const jobNav = page.getByRole('navigation', { name: 'Selected job', exact: true });
  await workspace.getByRole('button', { name: 'Create Job' }).click();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await page.getByLabel('Job title').fill('Research Engineer');
  await page.getByLabel('Open positions').fill('2');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Add criterion' }).click();
  await page.getByLabel('Criterion 1', { exact: true }).fill('Experimental methods');
  await page.getByRole('combobox', { name: 'Priority 1' }).click();
  await page.getByRole('option', { name: 'Essential', exact: true }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('main').getByRole('button', { name: 'Create job' }).click();
  await expect(page.getByRole('heading', { name: 'Research Engineer' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'View Qualified candidates, 0' })).toBeVisible();
  await jobNav.getByRole('button', { name: 'Hiring Criteria' }).click();
  await expect(page.getByLabel('Criterion 1', { exact: true })).toHaveValue('Experimental methods');
  await jobNav.getByRole('button', { name: 'Applications' }).click();
  await expect(page.getByRole('heading', { name: 'Processing queue' })).toBeVisible();
  await jobNav.getByRole('button', { name: 'Hiring Pipeline' }).click();
  await expect(page.getByRole('region', { name: 'Shortlisted', exact: true })).toBeVisible();
  await jobNav.getByRole('button', { name: 'Interviews' }).click();
  await expect(page.getByRole('heading', { name: 'Interview Planning' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Selected job', exact: true }).click();
  await page.getByRole('option', { name: 'Senior Product Designer', exact: true }).click();
  await expect(page.getByRole('button', { name: 'View Qualified candidates, 108' })).toBeVisible();
  await workspace.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await page.getByRole('button', { name: 'Restore original demo' }).click();
  await workspace.getByRole('button', { name: 'All Jobs' }).click();
  await expect(page.getByRole('button', { name: /Research Engineer/ })).toHaveCount(0);
});

for (const width of [1440, 768, 390]) {
  test(`viewport ${width}: overview, menu and candidate details`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'View Qualified candidates, 108' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: info.outputPath('overview.png'), fullPage: true });
    if (width < 861) {
      await page.getByRole('button', { name: 'Open navigation' }).click();
      await page.getByRole('navigation', { name: 'Selected job', exact: true }).getByRole('button', { name: 'Hiring Criteria' }).click();
      await expect(page.getByRole('heading', { name: 'Hiring Criteria' })).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.getByRole('navigation', { name: 'Mobile job navigation' }).getByRole('button', { name: 'Candidates' }).click();
    } else await page.getByRole('button', { name: 'Review candidates' }).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: info.outputPath('candidates.png'), fullPage: true });
    if (width === 390) {
      const row = page.getByRole('row').filter({ hasText: 'Maya Chen' });
      await row.getByText('Quick evidence', { exact: true }).click();
      await expect(row.getByText('6 years of experience')).toBeVisible();
    }
    await page.getByRole('button', { name: /^Maya Chen/ }).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.locator('.modal-body')).toHaveCSS('opacity', '1');
    await page.screenshot({ path: info.outputPath('drawer.png') });
    if (width === 390) expect((await drawer.boundingBox())?.width).toBe(width);
  });
}

test('bulk shortlist keeps candidates already in other stages', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Review candidates' }).click();
  await page.getByRole('checkbox', { name: 'Select all candidates on this page' }).check();
  await expect(page.getByText('12 selected')).toBeVisible();
  await page.getByRole('button', { name: 'Shortlist selected' }).click();
  await expect(page.getByRole('status')).toContainText('6 candidates shortlisted.');
  await expect(page.getByRole('button', { name: /^Theo Bennett/ })).toContainText('Shortlisted');
  await expect(page.getByRole('button', { name: /^Amara Okafor/ })).toContainText('Interview 1');
});
