#!/usr/bin/env bash
# Smoke test of the PRODUCTION build with prerender behind the production nginx image and
# vhost-template.conf, including cache transition from the versioned Angular 11 bundle and
# rollback back to Angular 11 on the same origin.
#
# 1. Copies /app (no node_modules, dist, e2e-playwright, .angular, .git) to /tmp/smoke INSIDE
#    amblema-front-dev-qa and, only in that copy, points the `production` fileReplacements to
#    environment.smoke.ts (production: true, local API http://localhost:10505/) and prerender
#    routesFile to QA routes fetched from localhost:10505. The repo is never modified.
# 2. Builds `ng build --configuration=production,prerender` into /tmp/smoke-dist and copies
#    browser/ to $WORK/new. Aborts if the bundle references amblema.org/api.
# 3. Extracts the versioned Angular 11 bundle from git (OLD_REF:dist/browser) to $WORK/old.
# 4. Starts devbinaural/nginx-angular:latest with vhost-template.conf mounted on SMOKE_PORT,
#    serving $WORK/dist/browser (atomic symlink swapped between old/ and new/ on the same origin).
# 5. Runs the `smoke` Playwright project (SMOKE_PROD=1).
#
# Cleanup (trap, also on failure): nginx container, /tmp/smoke and /tmp/smoke-dist inside the
# dev container, and $WORK on host. Never touches dist/, e2e-playwright/.dist, or vhost-template.conf.
set -euo pipefail
cd "$(dirname "$0")/.."
E2E_DIR="$PWD"
REPO="$(cd .. && pwd)"
CONTAINER="${FRONT_CONTAINER:-amblema-front-dev-qa}"
API_URL="${E2E_API_URL:-http://localhost:10505}"
IMAGE="${SMOKE_IMAGE:-devbinaural/nginx-angular:latest}"
OLD_REF="${SMOKE_OLD_REF:-HEAD}"
export SMOKE_PORT="${SMOKE_PORT:-2108}"
NGINX_NAME="amblema-front-smoke-nginx"
WORK="$(mktemp -d /tmp/smoke-front-prod.XXXXXX)"
chmod 755 "$WORK"
export SMOKE_DIR="$WORK"

cleanup() {
  local status=$?
  if [ "${SMOKE_KEEP:-0}" = "1" ]; then
    echo "== SMOKE_KEEP=1: left $WORK, container $NGINX_NAME and $CONTAINER:/tmp/smoke*"
  else
    docker rm -f "$NGINX_NAME" >/dev/null 2>&1 || true
    docker exec "$CONTAINER" rm -rf /tmp/smoke /tmp/smoke-dist >/dev/null 2>&1 || true
    rm -rf "$WORK"
  fi
  exit $status
}
trap cleanup EXIT INT TERM

if (exec 3<>"/dev/tcp/127.0.0.1/$SMOKE_PORT") 2>/dev/null; then
  echo "!! Port $SMOKE_PORT is in use (set SMOKE_PORT)." >&2
  exit 1
fi
docker image inspect "$IMAGE" >/dev/null 2>&1 || { echo "!! Image $IMAGE not present locally." >&2; exit 1; }
docker rm -f "$NGINX_NAME" >/dev/null 2>&1 || true

# Seed QA so the prerender and SPA smoke run against deterministic data.
echo "== seed_qa.py --reset --with-webcontent --with-yearbook --with-agenda"
docker exec -w /home amblema_development_back python scripts/seed_qa.py --reset --with-webcontent --with-yearbook --with-agenda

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

export SMOKE_SCHOOL_SLUG="$(lookup schoolspage name 'U.E. Los Samanes' slug)"
export SMOKE_POST_ID="$(lookup webcontent/posts title 'Olimpíadas de matemática con Quill 2' id)"
[ -n "$SMOKE_SCHOOL_SLUG" ] && [ -n "$SMOKE_POST_ID" ] || { echo "!! Empty slug or post id" >&2; exit 1; }

cat > "$WORK/smoke-routes.txt" <<ROUTES
/
/nosotros
/padrinos
/coordinadores
/escuelas
/escuelas/$SMOKE_SCHOOL_SLUG
/blog
/blog/post/$SMOKE_POST_ID
ROUTES

echo "== copy /app to $CONTAINER:/tmp/smoke and point production to local API"
docker exec "$CONTAINER" sh -c '
  set -e
  rm -rf /tmp/smoke /tmp/smoke-dist && mkdir /tmp/smoke
  cd /app
  tar cf - --exclude=./node_modules --exclude=./dist --exclude=./e2e-playwright --exclude=./.angular --exclude=./.git --exclude=./.superpowers . | tar xf - -C /tmp/smoke
  ln -s /app/node_modules /tmp/smoke/node_modules
  cd /tmp/smoke
  sed -e "s#https://amblema.org/api/#http://localhost:10505/#" \
    src/environments/environment.prod.ts > src/environments/environment.smoke.ts
  grep -q "localhost:10505" src/environments/environment.smoke.ts
  ! grep -q "amblema.org/api" src/environments/environment.smoke.ts
  node -e "
    const fs = require(\"fs\");
    const cfg = JSON.parse(fs.readFileSync(\"angular.json\", \"utf8\"));
    const build = cfg.projects[\"amblema-web\"].architect.build.configurations;
    build.production.fileReplacements = [{ replace: \"src/environments/environment.ts\", with: \"src/environments/environment.smoke.ts\" }];
    build.prerender.prerender.routesFile = \"smoke-routes.txt\";
    fs.writeFileSync(\"angular.json\", JSON.stringify(cfg, null, 2));
  "
'
docker cp "$WORK/smoke-routes.txt" "$CONTAINER:/tmp/smoke/smoke-routes.txt"

echo "== ng build --configuration=production,prerender (in /tmp/smoke)"
docker exec -e NG_BUILD_MAX_WORKERS=12 -e NODE_OPTIONS=--max-old-space-size=12288 "$CONTAINER" \
  sh -c 'cd /tmp/smoke && ./node_modules/.bin/ng build --configuration=production,prerender --output-path=/tmp/smoke-dist' \
  | { grep -vE "CommonJS|configuring-commonjs|^$" || true; }

docker cp "$CONTAINER:/tmp/smoke-dist/browser" "$WORK/new" >/dev/null
if grep -rlq 'amblema.org/api' "$WORK/new" --include='*.js'; then
  echo "!! The new production bundle references the real API (amblema.org/api)." >&2
  exit 1
fi
grep -rlq 'localhost:10505' "$WORK/new" --include='*.js' || { echo "!! The new production bundle does not use the local API." >&2; exit 1; }
while read -r route; do
  file="$WORK/new${route%/}/index.html"
  [ -s "$file" ] || { echo "!! Route $route was not prerendered ($file)" >&2; exit 1; }
done < "$WORK/smoke-routes.txt"

echo "== extract Angular 11 bundle from git ($OLD_REF:dist/browser)"
mkdir "$WORK/old-extract"
git -C "$REPO" archive "$OLD_REF" dist/browser | tar -x -C "$WORK/old-extract"
mv "$WORK/old-extract/dist/browser" "$WORK/old"
rm -rf "$WORK/old-extract"

mkdir -p "$WORK/dist"
ln -s ../new "$WORK/dist/browser"
chmod -R a+rX "$WORK"

echo "== start $IMAGE with vhost-template.conf on :$SMOKE_PORT"
docker run -d --name "$NGINX_NAME" \
  -p "127.0.0.1:${SMOKE_PORT}:80" \
  -v "$WORK:/home/amblema:ro" \
  -v "$REPO/vhost-template.conf:/etc/nginx/conf.d/default.conf:ro" \
  "$IMAGE" nginx -g 'daemon off;' >/dev/null

for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${SMOKE_PORT}/" >/dev/null 2>&1; then
    break
  fi
  sleep 0.2
done
curl -fsS "http://127.0.0.1:${SMOKE_PORT}/" >/dev/null

if [ -n "$(git -C "$REPO" status --short dist/ vhost-template.conf)" ]; then
  echo "!! smoke-prod touched dist/ or vhost-template.conf!" >&2
  exit 1
fi

echo "== run Playwright smoke suite"
SMOKE_PROD=1 npx playwright test --project=smoke "$@"
