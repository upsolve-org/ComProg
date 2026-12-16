#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/srv/comprog"
CONTAINER="comprog-web"
IMAGE="node:24-alpine"
TARGET_REF="${1:-origin/main}"
STAMP="${APP_DIR}/node_modules/.comprog-lock-hash"

if [ -z "${TARGET_REF}" ] || [[ ! "${TARGET_REF}" =~ ^[A-Za-z0-9._/-]+$ ]] || [[ "${TARGET_REF}" == -* ]] || [[ "${TARGET_REF}" == *..* ]]; then
  echo "ERROR: invalid TARGET_REF: ${TARGET_REF}" >&2
  exit 1
fi

echo "==> Deploying ComProg (${TARGET_REF}) in ${APP_DIR}"

# Preserve pre-deploy commit for rollback (may be passed in by deploy.yml before checkout).
PREV_SHA="${PREV_SHA:-$(git -C "${APP_DIR}" rev-parse HEAD 2>/dev/null || true)}"
if [ -n "${PREV_SHA}" ] && [[ ! "${PREV_SHA}" =~ ^[0-9a-fA-F]{7,40}$ ]]; then
  PREV_SHA=""
fi

git -C "${APP_DIR}" fetch --prune origin
git -C "${APP_DIR}" reset --hard "${TARGET_REF}"
NEW_SHA="$(git -C "${APP_DIR}" rev-parse HEAD 2>/dev/null || true)"

install_and_build() {
  # Compare with the lockfile of the last install, not the previous checkout:
  # the workflow updates the checkout before this script starts.
  local lock_hash
  lock_hash="$(sha256sum "${APP_DIR}/package-lock.json" | awk '{print $1}')"

  if [ "$(cat "${STAMP}" 2>/dev/null || true)" != "${lock_hash}" ]; then
    echo "==> Dependencies changed: running npm ci"
    docker run --rm -v "${APP_DIR}:/app" -w /app "${IMAGE}" \
      sh -c 'npm ci --no-audit --no-fund && printf %s "$1" > node_modules/.comprog-lock-hash' sh "${lock_hash}"
  else
    echo "==> Dependencies unchanged: skipping npm ci"
  fi

  echo "==> Building dist/ bundle"
  docker run --rm -v "${APP_DIR}:/app" -w /app "${IMAGE}" npm run build
}

start_container() {
  mkdir -p "${APP_DIR}/data"
  chmod 775 "${APP_DIR}/data"

  # A restart keeps the old environment, so recreate the container to pick up .env changes.
  # Stop gracefully first so Node can flush leaderboard saves on SIGTERM.
  echo "==> Recreating ${CONTAINER}"
  docker stop -t 10 "${CONTAINER}" >/dev/null 2>&1 || true
  docker rm -f "${CONTAINER}" >/dev/null 2>&1 || true

  local env_flag=()
  if [ -f "${APP_DIR}/.env" ]; then
    env_flag=(--env-file "${APP_DIR}/.env")
  fi

  docker run -d \
    --name "${CONTAINER}" \
    --restart unless-stopped \
    --cap-drop ALL \
    --security-opt no-new-privileges:true \
    --read-only \
    --tmpfs /tmp:rw,noexec,nosuid,size=32m \
    --memory 512m \
    --pids-limit 128 \
    -p 127.0.0.1:8790:3000 \
    "${env_flag[@]+"${env_flag[@]}"}" \
    -e HOST=0.0.0.0 \
    -e PORT=3000 \
    -v "${APP_DIR}:/app:ro" \
    -v "${APP_DIR}/data:/app/data:rw" \
    -w /app \
    "${IMAGE}" \
    node site/server.mjs
}

wait_healthy() {
  for attempt in $(seq 1 15); do
    if curl -fsS http://127.0.0.1:8790/ >/dev/null \
      && curl -fsS http://127.0.0.1:8790/api/health >/dev/null \
      && curl -fsS http://127.0.0.1:8790/api/codeforces/leaderboard >/dev/null; then
      echo "==> Site healthy on attempt ${attempt}."
      return 0
    fi
    sleep 1
  done
  return 1
}

install_and_build
start_container

echo "==> Running local health checks on 127.0.0.1:8790"
if wait_healthy; then
  echo "==> Checking the judge"
  docker exec "${CONTAINER}" node site/judge-smoke.mjs || {
    echo "ERROR: the site is live, but the judge gave wrong or no verdicts." >&2
    exit 1
  }
  echo "==> Deploy complete"
  exit 0
fi

echo "ERROR: ${CONTAINER} failed health check!" >&2
docker logs --tail 30 "${CONTAINER}" >&2 || true

if [ -n "${PREV_SHA}" ] && [ "${PREV_SHA}" != "${NEW_SHA}" ]; then
  echo "==> Rolling back to previous commit ${PREV_SHA}" >&2
  git -C "${APP_DIR}" reset --hard "${PREV_SHA}"
  install_and_build
  start_container
  if wait_healthy; then
    echo "==> Rollback to ${PREV_SHA} succeeded; previous version is live." >&2
  else
    echo "ERROR: rollback container also failed health check!" >&2
    docker logs --tail 30 "${CONTAINER}" >&2 || true
  fi
fi

exit 1
