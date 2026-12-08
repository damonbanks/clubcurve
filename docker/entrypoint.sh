#!/bin/sh
set -eu

if ! mkdir -p "${DATA_DIRECTORY}/db" "${DATA_DIRECTORY}/imports" ||
    [ ! -w "${DATA_DIRECTORY}/db" ] || [ ! -w "${DATA_DIRECTORY}/imports" ]; then
    printf '%s\n' '{"level":50,"event":"storage_unwritable","message":"The container user needs write access to /data/db and /data/imports."}' >&2
    exit 1
fi

printf '%s\n' '{"level":30,"event":"migration_started"}'
if /app/node_modules/.bin/prisma migrate deploy --config /app/prisma.config.ts; then
    printf '%s\n' '{"level":30,"event":"migration_completed"}'
else
    result=$?
    printf '%s\n' '{"level":50,"event":"migration_failed"}' >&2
    exit "$result"
fi

exec "$@"
