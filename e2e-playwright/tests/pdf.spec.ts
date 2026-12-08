import { YEARBOOK_ACTIVITY_DESCRIPTIONS, YEARBOOK_HISTORICAL_REVIEW } from './data';
import { expect, test } from './fixtures';
import { capturePdf, extractPdfText, normalizePdfText, pdfStructure, stubGoogleFonts } from './pdf';
import { openPrivate } from './private';

// PDFs generated in the browser by the private area (pdfmake): the text of each page is
// compared with a JSON snapshot. Read-only: the buttons only build and download the file.

test.describe('private area: PDF', () => {
  test('initial diagnostic report', async ({ page }) => {
    await openPrivate(page, '/peca/lapso/1/diagnostico-inicial', page.getByText('Ambiente', { exact: true }));
    const pdf = await capturePdf(page, () => page.getByRole('button', { name: 'Descargar reporte' }).click());
    const pages = normalizePdfText(await extractPdfText(pdf.buffer));
    const text = pages.join('\n');
    expect(text).toContain('U.E. Los Samanes');
    expect(text).toMatch(/\b(40|45|52|35|48|55)\b/);
    expect(JSON.stringify(pages, null, 2)).toMatchSnapshot('diagnostic-report.json');
  });

  test('yearbook', async ({ page }) => {
    // html2canvas draws every page of the preview: generating the file takes a minute or more.
    test.setTimeout(420_000);
    await stubGoogleFonts(page);
    await openPrivate(page, '/peca/anuario-page', page.getByText('Nuestros docentes', { exact: true }), false);
    await expect(page.getByRole('button', { name: 'Vista previa' })).toBeEnabled();
    await page.getByRole('button', { name: 'Vista previa' }).click();
    await expect(page).toHaveURL(/\/pdf-template\/yearbook$/);
    const download = page.getByRole('button', { name: /Descargar PDF/ });
    await expect(download).toBeVisible();
    await expect(page.locator('body')).toContainText(YEARBOOK_HISTORICAL_REVIEW);
    // Text of the pages of the preview: the source the PDF is drawn from.
    const previewPages = normalizePdfText(
      await page
        .locator('.yearbook-pdf .page:not(.print-only-page)')
        .evaluateAll((pages) => pages.map((element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim())),
    );
    const previewText = previewPages.join('\n');
    expect(previewText).toContain('U.E. Los Samanes');
    expect(previewText).toContain(YEARBOOK_HISTORICAL_REVIEW);
    expect(previewText).toContain(YEARBOOK_ACTIVITY_DESCRIPTIONS['Huerto escolar']);
    // html2canvas + jsPDF draw every page as an image: the file has no text layer, so the PDF is
    // checked by structure (one page per preview page) and the preview text is the snapshot.
    const pdf = await capturePdf(page, () => download.click());
    expect(pdf.buffer.subarray(0, 5).toString()).toBe('%PDF-');
    const structure = await pdfStructure(pdf.buffer);
    expect(structure.pageCount).toBe(previewPages.length);
    expect(JSON.stringify({ pdf: structure, previewPages }, null, 2)).toMatchSnapshot('yearbook.json');
  });
});
