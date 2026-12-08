import { expect, test } from '@playwright/test';

test('extracts built-in PDFs without Blob.text or Blob.arrayBuffer', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Blob.prototype, 'text', { value: undefined, configurable: true });
    Object.defineProperty(Blob.prototype, 'arrayBuffer', { value: undefined, configurable: true });
  });
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Selected job', exact: true }).getByRole('button', { name: 'Applications' }).click();
  await page.getByRole('button', { name: 'Import fictional samples' }).click();
  await expect(page.getByText('Ready · Text extracted from 1 page')).toHaveCount(3);
});

test('extracts PDFs when ReadableStream has no async iterator', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(ReadableStream.prototype, Symbol.asyncIterator, { value: undefined, configurable: true });
  });
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Selected job', exact: true }).getByRole('button', { name: 'Applications' }).click();
  await page.getByRole('button', { name: 'Import fictional samples' }).click();
  await expect(page.getByText('Ready · Text extracted from 1 page')).toHaveCount(3);
});

test('ordinary PDF text, failed retry, and document deletion remain local and persistent', async ({ page }) => {
  await page.goto('/');
  const applications = page.getByRole('navigation', { name: 'Selected job', exact: true }).getByRole('button', { name: 'Applications' });
  await applications.click();
  const upload = page.getByLabel('Upload PDFs');
  await upload.setInputFiles({ name: 'corrupt.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a PDF') });
  await expect(page.getByText('Failed · Choose a valid PDF file.')).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Successful PDF extractions' })).toHaveAttribute('value', '0');
  await page.getByRole('button', { name: 'Retry failed' }).click();
  await expect(page.getByText('1 / 1 processed')).toBeVisible();
  await upload.setInputFiles('tests/fixtures/synthetic-cv.pdf');
  await expect(page.getByText('Ready · Text extracted from 2 pages')).toBeVisible();
  await page.getByRole('article').filter({ hasText: 'synthetic-cv.pdf' }).getByRole('button', { name: 'Original PDF' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByText('Extracted text', { exact: true }).click();
  await expect(dialog.getByText(/card sorting and interviews/)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Remove synthetic-cv.pdf', exact: true }).click();
  await expect(dialog.getByText(/linked candidate/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Remove application' }).click();
  await expect(page.getByRole('article').filter({ hasText: 'synthetic-cv.pdf' })).toHaveCount(0);
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
  await page.reload();
  await applications.click();
  await expect(page.getByText('1 / 1 processed')).toBeVisible();
  await expect(page.getByRole('article').filter({ hasText: 'synthetic-cv.pdf' })).toHaveCount(0);
});

test('retry recovers a transient PDF intake failure without duplicating the candidate', async ({ page }) => {
  await page.addInitScript(() => {
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    let first = true;
    crypto.subtle.digest = async (...args: Parameters<SubtleCrypto['digest']>) => {
      if (first) { first = false; throw new DOMException('Temporary file check failure. Retry this document.', 'OperationError'); }
      return digest(...args);
    };
  });
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Selected job', exact: true });
  await navigation.getByRole('button', { name: 'Applications' }).click();
  await page.getByLabel('Upload PDFs').setInputFiles('tests/fixtures/synthetic-cv.pdf');
  await expect(page.getByText(/Failed · Temporary file check failure/)).toBeVisible();
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByText('Ready · Text extracted from 2 pages')).toBeVisible();
  await navigation.getByRole('button', { name: 'Candidates' }).click();
  await page.getByLabel('Search candidates').fill('synthetic-cv');
  await expect(page.getByRole('row').filter({ hasText: 'synthetic-cv' })).toHaveCount(1);
});
