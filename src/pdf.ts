import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = worker;

export function loadPdf(data: ArrayBuffer) {
  return getDocument({ data, useSystemFonts: true, disableFontFace: true });
}

let sameThreadWorker: Promise<unknown> | undefined;

function enableSameThreadWorker() {
  // The legacy worker module registers its handler on globalThis when loaded.
  // PDF.js recognizes that handler and selects its local loopback port.
  sameThreadWorker ??= import(/* @vite-ignore */ new URL(worker, location.href).href).catch(error => {
    sameThreadWorker = undefined;
    throw error;
  });
  return sameThreadWorker;
}

export async function extractPdf(bytes: ArrayBuffer) {
  const fallback = sameThreadWorker;
  try {
    await fallback;
    return await readText(bytes);
  } catch (error) {
    logPdfFailure('Extraction', error);
    if (fallback || !(error instanceof Error) ||
      error.name !== 'UnknownErrorException' ||
      !('details' in error && typeof error.details === 'string' && /^TypeError\b/.test(error.details))) throw error;

    try {
      await enableSameThreadWorker();
      return await readText(bytes);
    } catch (retryError) {
      logPdfFailure('Same-thread retry', retryError);
      throw new Error('PDF extraction failed in both local processing modes.', { cause: retryError });
    }
  }
}

function logPdfFailure(phase: string, error: unknown) {
  if (new URLSearchParams(location.search).get('pdfDiagnostics') === '1') {
    // Log the original Error object, including its stack and PDF.js worker details.
    console.error(`[PDF] ${phase}`, error, error instanceof Error && 'details' in error ? error.details : undefined);
  }
}

async function readText(bytes: ArrayBuffer) {
  // PDF.js transfers the input to its worker. Retain the original for retries and viewing.
  const task = loadPdf(bytes.slice(0));
  try {
    const document = await task.promise;
    if (document.numPages > 40) throw new Error('Use a PDF with 40 pages or fewer.');
    const pages = [];
    for (let index = 1; index <= document.numPages; index++) {
      const page = await document.getPage(index);
      // PDF.js getTextContent uses stream async iteration, absent in some Safari versions.
      // getReader uses the same worker extraction stream without requiring that iterator.
      const reader = page.streamTextContent().getReader();
      const parts: string[] = [];
      try {
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          for (const item of chunk.value.items) {
            if ('str' in item) parts.push(item.str + (item.hasEOL ? '\n' : ' '));
          }
        }
      } finally { reader.releaseLock(); }
      const text = parts.join('');
      if (text.trim()) pages.push({ index, text });
    }
    return pages;
  } finally { await task.destroy(); }
}
