#!/usr/bin/env bash
# Prerender the public routes for E2E (Angular Universal, explicit `e2e` configuration: AOT,
# environment.ts, local API http://localhost:10505). `prerender:e2e` points to `build:e2e` and
# `server:e2e`, neither of which has fileReplacements, so a default configuration that becomes
# `production` (Angular 12 migration) cannot flip it. Never --configuration=production.
# 1. Writes .prerender-routes.txt with the public routes of the seed (the school slug and the
#    Quill 2 post id are looked up in the local API, like tests/web.spec.ts does).
# 2. Runs `ng run amblema-web:prerender:e2e` in the dev container, which renders into
#    /tmp/e2e-prerender (never into the repo's dist/, versioned and deployed).
# 3. Copies /tmp/e2e-prerender/browser to e2e-playwright/.prerender.
# The seed must be loaded (`seed_qa.py --reset --with-webcontent`) and the backend running:
# the server bundle inside the container reaches the API at localhost:10505 (host network).
# Never run it while the Playwright suite runs (7.8 GB of RAM).
# Writes `.prerender/.build-stamp` (tree hash, @angular/core version, git HEAD): tests/prerender.spec.ts
# fails with a "rebuild" message when it does not match the current tree.
# Regenerate it when src/, the dependencies or the seed change.
set -euo pipefail
cd "$(dirname "$0")/.."
CONTAINER="${FRONT_CONTAINER:-amblema-front-dev-qa}"
API_URL="${E2E_API_URL:-http://localhost:10505}"
SCHOOL_NAME='U.E. Los Samanes'
POST_TITLE='Olimpíadas de matemática con Quill 2' # WEB_QUILL2_POST_TITLE in tests/data.ts
# Stamp of the tree before the build: an edit made while it runs makes the stamp stale.
STAMP=$(node tools/tree-stamp.js --head)
REPO_FILES=(../dist ../src/sitemap.xml ../prerender-routes.txt)

# Look up one field of a record of a list endpoint: <endpoint> <match field> <match value> <field>.
lookup() {
  curl -fsS "$API_URL/$1" | node -e '
    const [field, value, out] = process.argv.slice(1);
    let raw = "";
    process.stdin.on("data", (chunk) => (raw += chunk)).on("end", () => {
      const record = JSON.parse(raw).records.find((r) => r[field] === value);
      if (!record) { console.error(`!! No record with ${field}="${value}" (seed loaded?)`); process.exit(1); }
      console.log(record[out]);
    });' "$2" "$3" "$4"
}

SCHOOL_SLUG=$(lookup schoolspage name "$SCHOOL_NAME" slug)
POST_ID=$(lookup webcontent/posts title "$POST_TITLE" id)
[ -n "$SCHOOL_SLUG" ] && [ -n "$POST_ID" ] || { echo "!! Empty slug or post id" >&2; exit 1; }
cat > .prerender-routes.txt <<ROUTES
/
/nosotros
/padrinos
/coordinadores
/escuelas
/escuelas/$SCHOOL_SLUG
/blog
/blog/post/$POST_ID
ROUTES
echo "== routes:"; cat .prerender-routes.txt

# NODE_PATH: the server bundle lives in /tmp, outside /app, and requires `domino` (the DOM
# polyfill of src/server-polyfills.ts) at runtime with a plain require: without it the
# polyfills fail to load and every route renders an empty body.
docker exec -e NODE_PATH=/app/node_modules -e NG_BUILD_MAX_WORKERS=12 -e NODE_OPTIONS=--max-old-space-size=12288 "$CONTAINER" sh -c 'cd /app && rm -rf /tmp/e2e-prerender && ng run amblema-web:prerender:e2e' | grep -vE "CommonJS|configuring-commonjs|^$"
rm -rf .prerender
docker cp "$CONTAINER:/tmp/e2e-prerender/browser" .prerender >/dev/null
if grep -rlq 'amblema.org/api' .prerender --include='*.js'; then
  rm -rf .prerender
  echo "!! The build references the production API. Removed." >&2
  exit 1
fi
grep -lq 'localhost:10505' .prerender/*.js || { rm -rf .prerender; echo "!! The build does not use the local API. Removed." >&2; exit 1; }
while read -r route; do
  file=".prerender${route%/}/index.html"
  [ -s "$file" ] || { echo "!! Route $route was not prerendered ($file)" >&2; exit 1; }
done < .prerender-routes.txt
if [ -n "$(git status --short "${REPO_FILES[@]}")" ]; then
  echo "!! The build touched the repo's dist/, sitemap or prerender-routes:" >&2
  git status --short "${REPO_FILES[@]}" >&2
  exit 1
fi
echo "$STAMP" > .prerender/.build-stamp
echo "== .prerender ready ($(du -sh .prerender | cut -f1)), local API only, dist/ untouched"
