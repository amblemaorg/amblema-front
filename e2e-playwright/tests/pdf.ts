import { readFile } from 'node:fs/promises';
import { Page } from '@playwright/test';

/** A PDF opened or downloaded by the front. */
export type PdfFile = { name: string; buffer: Buffer };

/** Placeholder written in place of the generation date of a report. */
export const DATE_PLACEHOLDER = '<date>';

/**
 * Text lines of every page of a PDF, in reading order (top to bottom, then left to right). Items on
 * the same baseline (rounded to 1 pt) form one line, joined with a space; the lines of a page are
 * joined with a line feed.
 *
 * :param buffer: PDF file contents.
 * :return: One string per page.
 */
export async function extractPdfText(buffer: Buffer): Promise<string[]> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loading = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    disableFontFace: true,
    isEvalSupported: false,
    useSystemFonts: false,
  });
  const document = await loading.promise;
  const pages: string[] = [];
  for (let number = 1; number <= document.numPages; number++) {
    const content = await (await document.getPage(number)).getTextContent();
    const lines = new Map<number, { x: number; text: string }[]>();
    for (const item of content.items) {
      if (!('str' in item) || item.str.trim() === '') continue;
      const y = Math.round(item.transform[5]);
      const line = lines.get(y) ?? [];
      line.push({ x: item.transform[4], text: item.str.trim() });
      lines.set(y, line);
    }
    pages.push(
      [...lines.entries()]
        .sort(([a], [b]) => b - a)
        .map(([, items]) => items.sort((a, b) => a.x - b.x).map((item) => item.text).join(' '))
        .join('\n'),
    );
  }
  await loading.destroy();
  return pages;
}

/**
 * Replace the generation date of the report with a placeholder, so the snapshot does not change
 * from one day to the next. The front writes it in Spanish (`8 diciembre 2026`, `8 de diciembre
 * de 2026`) or as a numeric date with a time (`08/12/2026 10:30`). Plain numeric dates are kept:
 * the seed fixes them (diagnostic dates).
 *
 * :param pages: Text of each page, as returned by `extractPdfText`.
 * :return: The same pages with the generation date replaced by `<date>`.
 */
export function normalizePdfText(pages: string[]): string[] {
  const months = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre';
  const spanish = new RegExp(`\\b\\d{1,2}\\s+(?:de\\s+)?(?:${months})\\s+(?:de\\s+)?\\d{4}\\b`, 'gi');
  const withTime = /\b\d{1,2}[/-]\d{1,2}[/-]\d{4}[ T,]+\d{1,2}:\d{2}(?::\d{2})?(?:\s?[ap]\.?\s?m\.?)?/gi;
  return pages.map((text) => text.replace(spanish, DATE_PLACEHOLDER).replace(withTime, DATE_PLACEHOLDER));
}

/**
 * Click a trigger and return the PDF it produces: a download (pdfmake `download()`) or, when
 * the front opens the file in a new tab, the response of that popup.
 *
 * :param page: Page under test.
 * :param trigger: Function that clicks the button that generates the PDF.
 * :return: The PDF name and contents.
 */
export async function capturePdf(page: Page, trigger: () => Promise<void>): Promise<PdfFile> {
  const download = page.waitForEvent('download', { timeout: 360_000 });
  const popup = page.waitForEvent('popup', { timeout: 360_000 });
  // Whichever does not happen rejects when its timeout expires: swallow it.
  download.catch(() => undefined);
  popup.catch(() => undefined);
  await trigger();
  const opened = await Promise.race([
    download.then((value) => ({ kind: 'download' as const, value })),
    popup.then((value) => ({ kind: 'popup' as const, value })),
  ]);
  if (opened.kind === 'download') {
    const path = await opened.value.path();
    return { name: opened.value.suggestedFilename(), buffer: await readFile(path) };
  }
  const response = await opened.value.waitForResponse((r) => r.url().startsWith('blob:') || r.ok());
  const buffer = await response.body();
  await opened.value.close();
  return { name: opened.value.url(), buffer };
}

/**
 * Answer the Google Fonts stylesheet with an empty one instead of aborting it. The yearbook
 * generator keeps retrying that request when it fails and never produces the file; with an empty
 * stylesheet the PDF is built (its text uses the fonts embedded by pdfmake) and still no request
 * reaches Google.
 *
 * :param page: Page under test.
 */
export async function stubGoogleFonts(page: Page): Promise<void> {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
}

/**
 * Structure of a PDF without text (the yearbook is rasterised page by page): number of pages and
 * size of each one in points.
 *
 * :param buffer: PDF file contents.
 * :return: Page count and one `<width>x<height>` entry per page.
 */
export async function pdfStructure(buffer: Buffer): Promise<{ pageCount: number; pageSizes: string[] }> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loading = pdfjs.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false });
  const document = await loading.promise;
  const pageSizes: string[] = [];
  for (let number = 1; number <= document.numPages; number++) {
    const [x0, y0, x1, y1] = (await document.getPage(number)).view;
    pageSizes.push(`${Math.round(x1 - x0)}x${Math.round(y1 - y0)}`);
  }
  const pageCount = document.numPages;
  await loading.destroy();
  return { pageCount, pageSizes };
}
