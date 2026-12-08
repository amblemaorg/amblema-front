#!/usr/bin/env bash
# Build the front for E2E: AOT + optimized with the `e2e` configuration of angular.json, which
# has no fileReplacements, so it uses environment.ts (local API http://localhost:10505). The
# configuration is explicit on purpose: Angular 12 adds `defaultConfiguration: production` to
# the build target, and a bare `ng build` would then use environment.prod.ts. Never
# --configuration=production: environment.prod.ts and scripts/generate-sitemap.js point to the
# real API (https://amblema.org/api/). The `e2e` outputPath is overridden by --output-path.
# Builds inside the dev container into /tmp/e2e-dist (never into the repo's dist/, which is
# versioned and deployed) and copies the result to e2e-playwright/.dist, with a `.build-stamp`
# (tree hash, @angular/core version, git HEAD) that global-setup compares with the current
# tree: a stale .dist fails the run with a "rebuild" message.
# Takes ~3 min with Angular 11 (webpack AOT, warm); rebuild whenever src/ or the dependencies change.
# `ng` directly (node_modules/.bin, on the container PATH), not `npx ng`: npx would try to
# resolve it through the npm cache (/tmp/.npm, ephemeral in the container) instead.
set -euo pipefail
cd "$(dirname "$0")/.."
CONTAINER="${FRONT_CONTAINER:-amblema-front-dev-qa}"
REPO_DIST="../dist"
# Stamp of the tree before the build: an edit made while it runs makes the stamp stale.
STAMP=$(node tools/tree-stamp.js --head)
docker exec "$CONTAINER" sh -c 'cd /app && rm -rf /tmp/e2e-dist && ng build --configuration=e2e --aot --optimization --output-hashing=all --source-map=false --output-path=/tmp/e2e-dist' | grep -vE "CommonJS|configuring-commonjs|^$"
rm -rf .dist
# Angular 11's browser builder writes straight into --output-path; the application builder
# (Angular 17+) writes the bundle to <output-path>/browser. Support both.
if docker exec "$CONTAINER" test -d /tmp/e2e-dist/browser; then
  docker cp "$CONTAINER:/tmp/e2e-dist/browser" .dist >/dev/null
else
  docker cp "$CONTAINER:/tmp/e2e-dist" .dist >/dev/null
fi
if grep -lq 'amblema.org/api' .dist/*.js; then
  rm -rf .dist
  echo "!! The build references the production API. Removed." >&2
  exit 1
fi
grep -lq 'localhost:10505' .dist/*.js || { rm -rf .dist; echo "!! The build does not use the local API. Removed." >&2; exit 1; }
if [ -n "$(git status --short "$REPO_DIST")" ]; then
  echo "!! The build touched the repo's dist/:" >&2
  git status --short "$REPO_DIST" >&2
  exit 1
fi
echo "$STAMP" > .dist/.build-stamp
echo "== .dist ready ($(du -sh .dist | cut -f1)), local API only, dist/ untouched"
