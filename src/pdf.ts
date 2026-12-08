import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = worker;

export function loadPdf(data: ArrayBuffer) {
  return getDocument({ data, useSystemFonts: true, disableFontFace: true });
}

export async function extractPdf(bytes: ArrayBuffer) {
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
