#!/usr/bin/env bash
# Installs or updates the judge on its own server. Safe to run again.
#   scripts/deploy-judge.sh root@JUDGE_IP WEBSITE_SERVER_IP
set -euo pipefail

TARGET="${1:?usage: deploy-judge.sh root@JUDGE_IP WEBSITE_SERVER_IP}"
WEB_IP="${2:?usage: deploy-judge.sh root@JUDGE_IP WEBSITE_SERVER_IP}"
JUDGE_IP="${TARGET#*@}"

if [[ "${TARGET}" == *"@"* ]]; then
  SSH_USER="${TARGET%@*}"
  if [[ ! "${SSH_USER}" =~ ^[A-Za-z0-9._-]+$ ]] || [[ "${SSH_USER}" == -* ]]; then
    echo "ERROR: invalid SSH user in TARGET: ${TARGET}" >&2
    exit 1
  fi
fi
if [[ ! "${JUDGE_IP}" =~ ^[0-9A-Fa-f:.]+$ ]] || [[ "${JUDGE_IP}" != *.* && "${JUDGE_IP}" != *:* ]]; then
  echo "ERROR: invalid JUDGE_IP (expected IPv4 or IPv6 address): ${JUDGE_IP}" >&2
  exit 1
fi
if [[ ! "${WEB_IP}" =~ ^[0-9A-Fa-f:.]+$ ]] || [[ "${WEB_IP}" != *.* && "${WEB_IP}" != *:* ]]; then
  echo "ERROR: invalid WEB_IP (expected IPv4 or IPv6 address): ${WEB_IP}" >&2
  exit 1
fi

cd "$(dirname "$0")/.."

# SSH servers refuse some logins at random while bots hammer the port, so retry.
# The installer is safe to repeat.
for attempt in 1 2 3 4 5 6; do
  if tar -cz judge | ssh -o ConnectTimeout=15 -o ServerAliveInterval=15 -- "${TARGET}" \
    "rm -rf /root/judge-src && mkdir -p /root/judge-src && tar -xz -C /root/judge-src --strip-components=1 && bash /root/judge-src/install.sh '${JUDGE_IP}' '${WEB_IP}'"; then
    echo "==> Judge installed. The website needs JUDGE_URL, JUDGE_TOKEN and JUDGE_CERT in its .env (see README)."
    exit 0
  elif [ "$?" -ne 255 ]; then
    exit 1
  fi
  sleep 3
done
echo "ERROR: could not reach ${TARGET}" >&2
exit 1
