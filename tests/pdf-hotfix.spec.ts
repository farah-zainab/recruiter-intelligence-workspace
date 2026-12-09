import { expect, test } from '@playwright/test';

const knownText = [
  ['rowan-vale.pdf', 'Designed checkout prototypes and component variants.'],
  ['morgan-reed.pdf', 'Built an interactive prototype for user research.'],
  ['drew-hale.pdf', 'Fictional candidate: Drew Hale'],
] as const;

test('retried persisted sample PDFs contain real text and do not duplicate candidates', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('simulate-pdf-failures')) return;
    sessionStorage.setItem('simulate-pdf-failures', '1');
    crypto.subtle.digest = async () => { throw new DOMException('Simulated failure from the previous session.', 'OperationError'); };
  });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Selected job', exact: true });
  await nav.getByRole('button', { name: 'Applications' }).click();
  await page.getByRole('button', { name: 'Import fictional samples' }).click();
  await expect(page.getByText('Failed · Simulated failure from the previous session.')).toHaveCount(3);
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
  await page.reload();
  await nav.getByRole('button', { name: 'Applications' }).click();
  await expect(page.getByText('Failed · Simulated failure from the previous session.')).toHaveCount(3);
  await page.getByRole('button', { name: 'Retry failed' }).click();

  for (const [file, text] of knownText) {
    const row = page.getByRole('article').filter({ hasText: file });
    await expect(row.getByText('Ready · Text extracted from 1 page')).toBeVisible();
    await row.getByRole('button', { name: 'Original PDF' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('Extracted text', { exact: true }).click();
    await expect(dialog.getByText(text, { exact: false })).toBeVisible();
    await page.keyboard.press('Escape');
  }

  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
  await page.reload();
  await nav.getByRole('button', { name: 'Applications' }).click();
  await expect(page.getByRole('article')).toHaveCount(3);
  await page.getByRole('button', { name: 'Import fictional samples' }).click();
  await expect(page.getByRole('button', { name: 'Import anyway' })).toHaveCount(3);
  await nav.getByRole('button', { name: 'Candidates' }).click();
  for (const name of ['Rowan Vale', 'Morgan Reed', 'Drew Hale']) {
    await page.getByLabel('Search candidates').fill(name);
    await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(1);
  }
});

test('extracts actual sample text after a TypeError returned by the dedicated worker', async ({ page }) => {
  await page.addInitScript(() => {
    const listen = Worker.prototype.addEventListener;
    Worker.prototype.addEventListener = function (this: Worker, type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) {
      if (type !== 'message' || typeof listener !== 'function' || !(this instanceof Worker)) {
        return listen.call(this, type, listener, options);
      }
      return listen.call(this, type, event => {
        if (event instanceof MessageEvent && event.data?.action === 'GetDoc') {
          listener.call(this, new MessageEvent('message', { data: {
            ...event.data, action: 'DocException',
            data: { name: 'UnknownErrorException', message: 'undefined is not a function', details: 'TypeError: undefined is not a function' },
          } }));
        } else listener.call(this, event);
      }, options);
    };
  });

  await page.goto('/?pdfDiagnostics=1');
  const workerFailure = page.waitForEvent('console', { predicate: event => event.text().includes('[PDF] Extraction') });
  await page.getByRole('navigation', { name: 'Selected job', exact: true }).getByRole('button', { name: 'Applications' }).click();
  await page.getByRole('button', { name: 'Import fictional samples' }).click();
  expect((await workerFailure).text()).toContain('undefined is not a function');
  for (const [file, text] of knownText) {
    const row = page.getByRole('article').filter({ hasText: file });
    await expect(row.getByText('Ready · Text extracted from 1 page')).toBeVisible();
    await row.getByRole('button', { name: 'Original PDF' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('Extracted text', { exact: true }).click();
    await expect(dialog.getByText(text, { exact: false })).toBeVisible();
    await page.keyboard.press('Escape');
  }
});
