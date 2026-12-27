#!/usr/bin/env bash
# rollback.sh — رجوع فوري لنسخة سابقة. الاستخدام: bash tools/rollback.sh deploy-2026-12-08-1930
set -euo pipefail
TAG="${1:?استخدم: rollback.sh <tag>}"
BRANCH="${BRANCH:-main}"
git rev-parse "$TAG" >/dev/null 2>&1 || { echo "التاج $TAG مش موجود"; exit 1; }
SAFE="backup-$(date +%Y%m%d-%H%M%S)"
git tag "$SAFE" "$BRANCH" && git push origin "$SAFE" >/dev/null
echo "احتياطي للحالة الحالية: $SAFE"
git push --force origin "$TAG^{commit}:refs/heads/$BRANCH"
echo "تم الرجوع للنسخة $TAG على $BRANCH"
