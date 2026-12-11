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
  echo "## Backend (bun test)"
  echo
  echo '```text'
  (cd backend && bun test --coverage 2>&1 | strip | grep -vE '^\s*$')
  echo '```'
  echo
  echo "## Frontend (Vitest, run via bun)"
  echo
  echo '```text'
  (cd frontend && bun run test:coverage -- --reporter=verbose 2>&1 | strip | grep -vE '^\s*$|Coverage enabled|^ RUN |^\$ ')
  echo '```'
  echo
} > docs/TEST_REPORT.md

echo "Wrote docs/TEST_REPORT.md"
