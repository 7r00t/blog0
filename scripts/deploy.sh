#!/usr/bin/env bash
# Updates the running site to the code in this folder: back up, rebuild, restart,
# then wait until the app reports healthy. GitHub Actions runs it after every push
# to main (see .github/workflows/docker.yml); you can also run it by hand:
#   cd /opt/blog0 && git pull && ./scripts/deploy.sh
#
# The image is built here, not pulled from GHCR, because the server is ARM (aarch64)
# and the CI image is x86.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "== Backup"
./scripts/backup.sh

echo "== Build and restart ($(git log --oneline -1))"
docker compose up -d --build

echo "== Waiting for the app to be healthy"
status=starting
for _ in $(seq 1 60); do
    status="$(docker inspect -f '{{.State.Health.Status}}' "$(docker compose ps -q app)" 2>/dev/null || echo starting)"
    [ "$status" = healthy ] && break
    [ "$status" = unhealthy ] && break
    sleep 5
done
if [ "$status" != healthy ]; then
    echo "App is '$status' after deploy. Last logs:" >&2
    docker compose logs --tail 60 app >&2
    exit 1
fi

docker image prune -f >/dev/null
echo "== Deployed $(git log --oneline -1)"
