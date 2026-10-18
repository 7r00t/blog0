#!/usr/bin/env bash
# Backs up the database (consistent snapshot) and uploaded images.
# Run from the project folder on the server:   ./scripts/backup.sh
# Cron (daily 03:30, keep 14 days):
#   30 3 * * * cd /opt/blog0 && ./scripts/backup.sh >> backups/backup.log 2>&1
set -euo pipefail

cd "$(dirname "$0")/.."
KEEP_DAYS="${KEEP_DAYS:-14}"
STAMP="$(date +%Y%m%d-%H%M%S)"
DEST="backups/$STAMP"
mkdir -p "$DEST"

# SQLite online backup — safe while the app is running (needs: sudo apt install sqlite3).
sqlite3 data/blog.db ".backup '$DEST/blog.db'"
sqlite3 "$DEST/blog.db" "PRAGMA integrity_check;" | grep -q '^ok$' || { echo "integrity check failed" >&2; exit 1; }

tar -czf "$DEST/storage.tar.gz" storage

# Optional: keep the server's .env too (contains secrets — backups/ must stay private).
cp .env "$DEST/env.backup" && chmod 600 "$DEST/env.backup"

find backups -mindepth 1 -maxdepth 1 -type d -mtime +"$KEEP_DAYS" -exec rm -rf {} +
echo "$(date -Is) backup ok -> $DEST ($(du -sh "$DEST" | cut -f1))"
