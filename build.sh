#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

commit="$(git rev-parse --verify HEAD)"
short_commit="$(git rev-parse --short "$commit")"
image="clubcurve:$short_commit"
archive="dist/clubcurve-$short_commit-amd64.tar"

git archive --format=tar "$commit" | docker buildx build \
  --platform linux/amd64 \
  --provenance=false \
  --load \
  --tag "$image" \
  -

mkdir -p dist
temporary_archive="$(mktemp "$archive.XXXXXX")"
trap 'rm -f -- "$temporary_archive"' EXIT

docker image save --output "$temporary_archive" "$image"
mv -f -- "$temporary_archive" "$archive"

printf 'Image: %s\nNAS archive: %s/%s\n' "$image" "$PWD" "$archive"
