#!/usr/bin/env bash
# @family. — tools/merge-green.sh N: merge PR N only when the latest `checks` run on its current head SHA concluded success (CLAUDE.md
# Shipping: never merge red). Any other state (pending, failure, missing, a head that moved) exits non-zero and merges nothing.
set -euo pipefail
N="${1:?usage: tools/merge-green.sh <pr number>}"
REPO="${REPO:-halexdias31-pixel/family}"
SHA=$(gh api "repos/$REPO/pulls/$N" --jq .head.sha)
RUN=$(gh api "repos/$REPO/commits/$SHA/check-runs?check_name=checks" --jq '[.check_runs[]] | sort_by(.started_at) | last | (.status + "/" + (.conclusion // ""))')
if [ "$RUN" != "completed/success" ]; then echo "merge-green: PR $N head $SHA checks is '${RUN:-missing}', not completed/success: not merged" >&2; exit 1; fi
gh api -X PUT "repos/$REPO/pulls/$N/merge" -f merge_method=merge -f sha="$SHA" --jq .merged
