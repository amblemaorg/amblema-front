import fs from 'node:fs';
import path from 'node:path';
import { WEB_ABOUT_US_TEXT } from './data';
import { expect, test } from './fixtures';
import { normalizePrerendered } from './prerender';
import { assertFreshBuild } from './stamp';

const ROOT = path.join(__dirname, '..');
const PRERENDER_DIR = path.join(ROOT, '.prerender');
const ROUTES_FILE = path.join(ROOT, '.prerender-routes.txt');
const MISSING = 'Prerender output not found: run npm run build:prerender (needs the backend seeded with --with-webcontent).';

/** Contents of the build stamp written by tools/build-prerender.sh, or null. */
function readStamp(): string | null {
  const file = path.join(PRERENDER_DIR, '.build-stamp');
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

/**
 * Prerendered routes written by tools/build-prerender.sh. A missing oracle fails the run on
 * purpose: skipping would hide it.
 */
function prerenderedRoutes(): string[] {
  if (!fs.existsSync(PRERENDER_DIR) || !fs.existsSync(ROUTES_FILE)) {
    throw new Error(MISSING);
  }
  assertFreshBuild(readStamp(), '.prerender', 'npm run build:prerender');
  return fs.readFileSync(ROUTES_FILE, 'utf8').split('\n').filter(Boolean);
}

/**
 * Reference file name of a route. The school slug and the Quill 2 post id are looked up at
 * build time (the post id changes on every seed run), so the detail routes get a fixed name.
 *
 * :param route: Prerendered route, e.g. `/blog/post/<id>`.
 */
function referenceName(route: string): string {
  if (route === '/') return 'home.json';
  if (route.startsWith('/blog/post/')) return 'blog-post.json';
  if (route.startsWith('/escuelas/')) return 'escuelas-detail.json';
  return `${route.slice(1).replace(/\//g, '-')}.json`;
}

/**
 * Read and normalize the prerendered HTML of a route.
 *
 * :param page: Page used as DOM parser.
 * :param route: Prerendered route.
 */
async function snapshotOf(page: Parameters<typeof normalizePrerendered>[0], route: string) {
  assertFreshBuild(readStamp(), '.prerender', 'npm run build:prerender');
  const file = path.join(PRERENDER_DIR, route, 'index.html');
  expect(fs.existsSync(file), `${file} exists`).toBe(true);
  return normalizePrerendered(page, fs.readFileSync(file, 'utf8'));
}

test.describe('prerendered HTML', () => {
  test('prerender output exists', () => {
    expect(prerenderedRoutes().length).toBeGreaterThan(0);
  });

  test('home has data', async ({ page }) => {
    prerenderedRoutes();
    const snapshot = await snapshotOf(page, '/');
    expect(snapshot.title).not.toBe('');
    expect(snapshot.text).toContain(WEB_ABOUT_US_TEXT);
  });

  // The routes file is read at collection time; when it is missing, the test above fails
  // and these are not generated, so the failure message is the one that matters.
  const routes = fs.existsSync(ROUTES_FILE) ? fs.readFileSync(ROUTES_FILE, 'utf8').split('\n').filter(Boolean) : [];
  for (const route of routes) {
    test(`route ${referenceName(route)}`, async ({ page }) => {
      const snapshot = await snapshotOf(page, route);
      // The post id (a 24-hex Mongo ObjectId) changes on every seed run: mask it only in its
      // `/blog/post/<id>` paths (og:url, canonical, links), never as a loose substring.
      const postId = route.startsWith('/blog/post/') ? route.split('/').pop()! : null;
      const json = JSON.stringify(snapshot, null, 2) + '\n';
      const masked = postId ? json.split(`/blog/post/${postId}`).join('/blog/post/<post-id>') : json;
      expect(masked).toMatchSnapshot(referenceName(route));
    });
  }
});
