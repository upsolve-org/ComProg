#!/usr/bin/env bash
# Runs on the judge server. Use scripts/deploy-judge.sh to copy and start it.
set -euo pipefail
JUDGE_IP="${1:?usage: install.sh JUDGE_IP WEB_IP}"
WEB_IP="${2:?usage: install.sh JUDGE_IP WEB_IP}"
SRC=/root/judge-src
CONF=/etc/comprog-judge

if [[ ! "${JUDGE_IP}" =~ ^[0-9A-Fa-f:.]+$ ]] || [[ "${JUDGE_IP}" != *.* && "${JUDGE_IP}" != *:* ]]; then
  echo "ERROR: invalid JUDGE_IP (expected IPv4 or IPv6 address): ${JUDGE_IP}" >&2
  exit 1
fi
if [[ ! "${WEB_IP}" =~ ^[0-9A-Fa-f:.]+$ ]] || [[ "${WEB_IP}" != *.* && "${WEB_IP}" != *:* ]]; then
  echo "ERROR: invalid WEB_IP (expected IPv4 or IPv6 address): ${WEB_IP}" >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive

if ! swapon --show=NAME --noheadings | grep -qx /swapfile; then
  echo "==> Adding 2 GB of swap"
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> Installing Docker and Node"
if ! command -v docker >/dev/null || ! command -v node >/dev/null; then
  dpkg --configure -a
  apt-get update -q
  apt-get install -yq --no-install-recommends docker.io docker-buildx nodejs openssl
fi

# Root inside a container is an unprivileged user on this server.
if [ ! -f /etc/docker/daemon.json ]; then
  mkdir -p /etc/docker
  echo '{ "userns-remap": "default", "live-restore": true }' > /etc/docker/daemon.json
  systemctl restart docker
fi

echo "==> Building the sandbox image"
docker build -q -t comprog-sandbox "${SRC}"
docker image prune -f >/dev/null

echo "==> Installing the service"
id judge >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin judge
mkdir -p "${CONF}" /opt/comprog-judge
[ -s "${CONF}/token" ] || openssl rand -hex 32 > "${CONF}/token"
[ -s "${CONF}/cert.pem" ] || openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 3650 \
  -subj "/CN=comprog-judge" -addext "subjectAltName=IP:${JUDGE_IP}" \
  -keyout "${CONF}/key.pem" -out "${CONF}/cert.pem" 2>/dev/null
chown -R root:judge "${CONF}"; chmod 750 "${CONF}"; chmod 640 "${CONF}"/*
install -m 644 "${SRC}/server.mjs" "${SRC}/sandbox.mjs" /opt/comprog-judge/
sed "s/@WEB_IP@/${WEB_IP}/" "${SRC}/comprog-judge.service" > /etc/systemd/system/comprog-judge.service
systemctl daemon-reload
systemctl enable -q comprog-judge
systemctl restart comprog-judge
sleep 2
systemctl is-active comprog-judge
