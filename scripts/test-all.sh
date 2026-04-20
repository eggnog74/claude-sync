#!/usr/bin/env bash
set -euo pipefail
npm test
echo "---- e2e tests: ----"
npm run test:e2e
