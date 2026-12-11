#!/usr/bin/env bash
# Runs both test suites with coverage and writes docs/TEST_REPORT.md.
set -euo pipefail
cd "$(dirname "$0")/.."

strip() { sed -r 's/\x1B\[[0-9;]*[A-Za-z]//g'; }

{
  echo "# Test Report"
  echo
  echo "Generated on $(date -u '+%Y-%m-%d %H:%M UTC') by \`scripts/test-report.sh\`."
  echo
  for part in backend frontend; do
    echo "## ${part^}"
    echo
    echo '```text'
    (cd "$part" && npx vitest run --coverage --reporter=verbose 2>&1 | strip | grep -vE '^\s*$|Coverage enabled|^ RUN ')
    echo '```'
    echo
  done
} > docs/TEST_REPORT.md

echo "Wrote docs/TEST_REPORT.md"
