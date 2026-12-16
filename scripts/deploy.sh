#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/srv/comprog"
CONTAINER="comprog-web"
IMAGE="node:24-alpine"
TARGET_REF="${1:-origin/feat/course-site}"

echo "==> Deploying ComProg (${TARGET_REF}) in ${APP_DIR}"

git -C "${APP_DIR}" fetch --prune origin
git -C "${APP_DIR}" reset --hard "${TARGET_REF}"

# Compare with the lockfile of the last install, not the previous checkout:
# the workflow updates the checkout before this script starts.
LOCK_HASH="$(sha256sum "${APP_DIR}/package-lock.json" | awk '{print $1}')"
STAMP="${APP_DIR}/node_modules/.comprog-lock-hash"

if [ "$(cat "${STAMP}" 2>/dev/null || true)" != "${LOCK_HASH}" ]; then
  echo "==> Dependencies changed: running npm ci"
  docker run --rm -v "${APP_DIR}:/app" -w /app "${IMAGE}" \
    sh -c 'npm ci --no-audit --no-fund && printf %s "$1" > node_modules/.comprog-lock-hash' sh "${LOCK_HASH}"
else
  echo "==> Dependencies unchanged: skipping npm ci"
fi

echo "==> Building dist/ bundle"
docker run --rm -v "${APP_DIR}:/app" -w /app "${IMAGE}" npm run build

mkdir -p "${APP_DIR}/data"
chmod 775 "${APP_DIR}/data"

# A restart keeps the old environment, so recreate the container to pick up .env changes.
echo "==> Recreating ${CONTAINER}"
docker rm -f "${CONTAINER}" >/dev/null 2>&1 || true
ENV_FLAG=()
if [ -f "${APP_DIR}/.env" ]; then
  ENV_FLAG=(--env-file "${APP_DIR}/.env")
fi
docker run -d \
  --name "${CONTAINER}" \
  --restart unless-stopped \
  -p 127.0.0.1:8790:3000 \
  "${ENV_FLAG[@]}" \
  -e HOST=0.0.0.0 \
  -e PORT=3000 \
  -v "${APP_DIR}:/app:ro" \
  -v "${APP_DIR}/data:/app/data:rw" \
  -w /app \
  "${IMAGE}" \
  node site/server.mjs

echo "==> Running local health checks on 127.0.0.1:8790"
for attempt in $(seq 1 15); do
  if curl -fsS http://127.0.0.1:8790/ >/dev/null && curl -fsS http://127.0.0.1:8790/api/health >/dev/null && curl -fsS http://127.0.0.1:8790/api/codeforces/leaderboard >/dev/null; then
    echo "==> Site healthy on attempt ${attempt}. Checking the judge"
    docker exec "${CONTAINER}" node site/judge-smoke.mjs || {
      echo "ERROR: the site is live, but the judge gave wrong or no verdicts." >&2
      exit 1
    }
    echo "==> Deploy complete"
    exit 0
  fi
  sleep 1
done

echo "ERROR: ${CONTAINER} failed health check!" >&2
docker logs --tail 30 "${CONTAINER}" >&2 || true
exit 1
