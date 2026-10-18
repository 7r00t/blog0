#!/bin/sh
# Container start-up: check the data volumes, apply database migrations, start the app.
set -e

for dir in /app/data /app/storage; do
    mkdir -p "$dir" 2>/dev/null || true
    if [ ! -w "$dir" ]; then
        echo "ERROR: $dir is not writable by uid $(id -u)." >&2
        echo "       On the server run:  sudo chown -R $(id -u):$(id -g) data storage" >&2
        exit 1
    fi
done
mkdir -p /app/storage/media

echo "Applying database migrations..."
node node_modules/prisma/build/index.js migrate deploy --schema prisma/schema.prisma

exec "$@"
