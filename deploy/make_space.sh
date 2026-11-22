#!/bin/sh
# Assemble the Hugging Face Space bundle in hf_stage/space (gitignored). Run from the repo root after building data/products.json.
set -e
OUT=hf_stage/space
rm -rf "$OUT" && mkdir -p "$OUT/data"
cp deploy/Dockerfile "$OUT/Dockerfile"
cp deploy/space_README.md "$OUT/README.md"
cp -r backend "$OUT/backend" && rm -rf "$OUT/backend/tests" "$OUT/backend/.pytest_cache" && find "$OUT" -name __pycache__ -prune -exec rm -rf {} +
cp -r knowledge "$OUT/knowledge"
cp data/products.json "$OUT/data/products.sqlite"
echo "Space bundle ready: $OUT"
