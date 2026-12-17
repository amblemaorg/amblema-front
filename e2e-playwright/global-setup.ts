import { API_URL, BASE_URL, FRONTEND } from './playwright.config';
import { COORDINATOR, WEB_ABOUT_US_TEXT, YEARBOOK_HISTORICAL_REVIEW } from './tests/data';
import { assertFreshBuild } from './tests/stamp';

/**
 * Abort the run unless the front talks to the local API, the local backend answers with
 * the QA seed and the seed includes the public web content and the approved yearbook.
 */
export default async function globalSetup(): Promise<void> {
  if (FRONTEND === 'dist') {
    await assertServedBuildIsFresh();
  }
  await assertFrontendUsesLocalApi();
  await assertBackendHasQaSeed();
  await assertBackendHasWebContent();
  await assertBackendHasApprovedYearbook();
}

/**
 * The build served on :2008 must come from the current tree. Reads the stamp through HTTP (not
 * from disk) so a server that was already running (`reuseExistingServer`) on another directory
 * or with an old build is caught too.
 */
async function assertServedBuildIsFresh(): Promise<void> {
  const response = await fetch(new URL('/.build-stamp', BASE_URL));
  const body = await response.text();
  // A server without the stamp falls back to index.html: treat anything but a stamp as missing.
  assertFreshBuild(body.startsWith('tree=') ? body : null, `The build served at ${BASE_URL}`, 'npm run build:dist');
}

/**
 * The served bundle must embed the local API and never the production one
 * (environment.prod.ts points to https://amblema.org/api/). Protects against
 * serving a production build or an edited environment.ts.
 */
async function assertFrontendUsesLocalApi(): Promise<void> {
  const index = await (await fetch(BASE_URL)).text();
  const scripts = [...index.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map((m) => m[1]);
  if (!scripts.length) {
    throw new Error(`No scripts found in ${BASE_URL}: is the front running?`);
  }
  const bundles = await fetchWithStaticImports(scripts.map((src) => new URL(src, BASE_URL).href));
  // Dev bundles keep comments: environment.ts has a commented-out production `api` line.
  const code = bundles
    .join('\n')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
  if (code.includes('amblema.org/api')) {
    throw new Error(`${BASE_URL} serves a bundle pointing to the production API. Aborting.`);
  }
  if (!code.includes(new URL(API_URL).host)) {
    throw new Error(`${BASE_URL} does not use the local API ${API_URL}. Aborting.`);
  }
}

/**
 * Fetch the entry scripts and every module they import statically, transitively. The
 * application builder (esbuild, Angular 17+) moves shared code such as environment.ts into
 * chunks that main imports, so the entry scripts alone may not contain the API URL.
 * Dynamic imports (lazy routes) are not followed.
 *
 * :param entries: Absolute URLs of the scripts listed in index.html.
 * :return: Source of every fetched module.
 */
async function fetchWithStaticImports(entries: string[]): Promise<string[]> {
  // Relative (`./chunk.js`, build output) or root-absolute (`/chunk.js`, Angular 21 dev server).
  const staticImport = /(?:\bfrom|\bimport)\s*["']((?:\.{1,2}\/|\/(?!\/))[^"']+\.js)["']/g;
  const seen = new Set<string>(entries);
  const queue = [...entries];
  const sources: string[] = [];
  while (queue.length) {
    const url = queue.shift() as string;
    const source = await (await fetch(url)).text();
    sources.push(source);
    for (const match of source.matchAll(staticImport)) {
      const next = new URL(match[1], url).href;
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return sources;
}

/**
 * The QA coordinator only exists in amblema_qa (scripts/seed_qa.py in the backend),
 * so a successful login proves the backend is not pointing to another database.
 */
async function assertBackendHasQaSeed(): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/login?site=peca`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: COORDINATOR.email, password: COORDINATOR.password }),
    });
  } catch (error) {
    throw new Error(`Backend not reachable at ${API_URL}: ${error}`);
  }
  if (response.status !== 200) {
    throw new Error(
      `QA coordinator login failed (${response.status}). Start the backend with ` +
        'docker-compose.e2e.yml and run scripts/seed_qa.py --reset --with-webcontent --with-yearbook --with-agenda.',
    );
  }
}

/**
 * The public web content only exists when the seed ran with --with-webcontent; the
 * homepage text is the marker.
 */
async function assertBackendHasWebContent(): Promise<void> {
  const response = await fetch(`${API_URL}/webcontent?page=homePage`);
  const body = response.ok ? await response.json() : null;
  if (body?.homePage?.aboutUsText !== WEB_ABOUT_US_TEXT) {
    throw new Error(
      'The seed has no public web content. Run ' +
        'scripts/seed_qa.py --reset --with-webcontent --with-yearbook --with-agenda in the backend.',
    );
  }
}

/**
 * The yearbook of the QA school (QA001) must be approved and have its seeded historical
 * review, which only exists when the seed ran with --with-yearbook. Logs in as the QA
 * coordinator, finds the PECA of QA001 and reads its detail.
 */
async function assertBackendHasApprovedYearbook(): Promise<void> {
  const hint =
    'Run scripts/seed_qa.py --reset --with-webcontent --with-yearbook --with-agenda in the backend.';
  const login = await fetch(`${API_URL}/auth/login?site=peca`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: COORDINATOR.email, password: COORDINATOR.password }),
  });
  const headers = { Authorization: `Bearer ${(await login.json()).token_access?.access_token}` };
  const list = await fetch(`${API_URL}/pecaprojects`, { headers });
  const records: Array<{ id: string; project?: { school?: { code?: string } } }> = list.ok
    ? ((await list.json()).records ?? [])
    : [];
  const peca = records.find((record) => record.project?.school?.code === 'QA001');
  if (!peca) {
    throw new Error(`Cannot find the PECA of QA001. ${hint}`);
  }
  const detail = await fetch(`${API_URL}/pecaprojects/${peca.id}`, { headers });
  const yearbook = detail.ok ? (await detail.json()).yearbook : null;
  const history: Array<{ status: string }> = yearbook?.approvalHistory ?? [];
  if (
    !yearbook ||
    yearbook.isInApproval ||
    history.at(-1)?.status !== '2' ||
    yearbook.historicalReview?.content !== YEARBOOK_HISTORICAL_REVIEW
  ) {
    throw new Error(`The yearbook of QA001 is not the approved seeded one. ${hint}`);
  }
}
