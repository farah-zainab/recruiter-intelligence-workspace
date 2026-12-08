import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = worker;

export function loadPdf(data: ArrayBuffer) {
  return getDocument({ data, useSystemFonts: true, disableFontFace: true });
}

export async function extractPdf(file: Blob) {
  const task = loadPdf(await file.arrayBuffer());
  try {
    const document = await task.promise;
    if (document.numPages > 40) throw new Error('Use a PDF with 40 pages or fewer.');
    const pages = [];
    for (let index = 1; index <= document.numPages; index++) {
      const page = await document.getPage(index);
      const content = await page.getTextContent();
      const text = content.items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('');
      if (text.trim()) pages.push({ index, text });
    }
    return pages;
  } finally { await task.destroy(); }
}
