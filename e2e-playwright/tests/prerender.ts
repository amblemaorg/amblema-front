import { Page } from '@playwright/test';

/** Stable view of a prerendered page: no hashes, `_ngcontent-*` attributes or `ng-version`. */
export type PrerenderSnapshot = {
  title: string;
  /** `<html lang>`. */
  lang: string;
  /** `description`, `robots`, `og:*` and `twitter:*` tags, by name/property. */
  meta: Record<string, string>;
  canonical: string | null;
  /** Visible text of the `<body>` without `<script>`/`<style>`, whitespace collapsed. */
  text: string;
};

/**
 * Parse prerendered HTML with the browser DOM (`DOMParser` in an inert document: its scripts
 * never run and nothing is fetched) and reduce it to a `PrerenderSnapshot`.
 *
 * :param page: Page used only to reach the browser DOM (no navigation needed).
 * :param html: Contents of a prerendered `index.html`.
 */
export async function normalizePrerendered(page: Page, html: string): Promise<PrerenderSnapshot> {
  return page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    const meta: Record<string, string> = {};
    doc.querySelectorAll('meta').forEach((tag) => {
      const key = tag.getAttribute('name') ?? tag.getAttribute('property') ?? '';
      if (key === 'description' || key === 'robots' || key.startsWith('og:') || key.startsWith('twitter:')) {
        meta[key] = tag.getAttribute('content') ?? '';
      }
    });
    const body = doc.body.cloneNode(true) as HTMLElement;
    body.querySelectorAll('script, style, noscript').forEach((node) => node.remove());
    return {
      title: doc.title.trim(),
      lang: doc.documentElement.lang,
      meta: Object.fromEntries(Object.entries(meta).sort(([a], [b]) => a.localeCompare(b))),
      canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
      text: (body.textContent ?? '').replace(/\s+/g, ' ').trim(),
    };
  }, html);
}
