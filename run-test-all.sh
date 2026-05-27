#!/usr/bin/env bash
# Do not exit on non‑zero status for the Newman commands (we want both V1 and V2 to run)
set -e
# Timestamp for the report files
TIMESTAMP=$(date +"%Y%m%d-%H%M%S")
# Base directory (workspace root)
BASE_DIR=$(pwd)
RESULT_DIR="$BASE_DIR/result-test"
# Ensure result subfolders exist
mkdir -p "$RESULT_DIR/v1" "$RESULT_DIR/v2"
# Change to API directory where package.json resides
cd OpenJob/api
# Start API server in background
npm start &
API_PID=$!
# Simple wait for server to be ready (adjust if needed)
sleep 5
# ---------- V1 Tests ----------
V1_TXT="$RESULT_DIR/v1/result-${TIMESTAMP}.txt"
V1_JSON="$RESULT_DIR/v1/result-${TIMESTAMP}.json"
V1_OUTPUT=$(npx newman run postman-test/v1/*.json -r cli,json \
  --reporter-cli-no-banner \
  --reporter-json-export "$V1_JSON" 2>&1) || true
# Save full output and summary
printf "%s" "$V1_OUTPUT" > "$V1_TXT"
echo -e "\n--- Summary ---" >> "$V1_TXT"
echo "$V1_OUTPUT" | grep -E "failed|passed" >> "$V1_TXT"
# Print summary to console
echo "V1 test summary:"
echo "$V1_OUTPUT" | grep -E "failed|passed"
# ---------- V2 Tests ----------
V2_TXT="$RESULT_DIR/v2/result-${TIMESTAMP}.txt"
V2_JSON="$RESULT_DIR/v2/result-${TIMESTAMP}.json"
V2_OUTPUT=$(npx newman run postman-test/v2/*.json -r cli,json \
  --reporter-cli-no-banner \
  --reporter-json-export "$V2_JSON" 2>&1) || true
# Save full output and summary
printf "%s" "$V2_OUTPUT" > "$V2_TXT"
echo -e "\n--- Summary ---" >> "$V2_TXT"
echo "$V2_OUTPUT" | grep -E "failed|passed" >> "$V2_TXT"
# Print summary to console
echo "V2 test summary:"
echo "$V2_OUTPUT" | grep -E "failed|passed"
# Return to original directory and stop API server
cd "$BASE_DIR" > /dev/null
kill $API_PID || true
