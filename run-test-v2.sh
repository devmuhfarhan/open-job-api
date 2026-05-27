#!/usr/bin/env bash
set -e
# Timestamp for the report files
TIMESTAMP=$(date +"%Y%m%d-%H%M%S")
RESULT_DIR="result-test"
# Ensure subfolder exists
mkdir -p "$RESULT_DIR/v2"
# Run V2 Postman collection and generate JSON & TXT reports
npx newman run OpenJob/api/postman-test/v2/*.json -r cli,json \
  --reporter-cli-no-banner \
  --reporter-json-export "$RESULT_DIR/v2/result-${TIMESTAMP}.json" \
  > "$RESULT_DIR/v2/result-${TIMESTAMP}.txt"
