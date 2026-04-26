#!/usr/bin/env bash
set -euo pipefail

if ! command -v supabase >/dev/null 2>&1; then
  echo "Supabase CLI is not installed. Install it first: https://supabase.com/docs/guides/cli"
  exit 1
fi

if [ -z "${SUPABASE_DB_PASSWORD:-}" ]; then
  echo "Missing SUPABASE_DB_PASSWORD."
  echo "Run: SUPABASE_DB_PASSWORD='your-password' scripts/apply-supabase-migration.sh"
  exit 1
fi

ENCODED_PASSWORD="${SUPABASE_DB_PASSWORD//\!/%21}"
DB_URL="postgresql://postgres.nyihxmtjdigsmngobiox:${ENCODED_PASSWORD}@aws-1-us-east-1.pooler.supabase.com:5432/postgres"

supabase db push --db-url "${DB_URL}" --yes
